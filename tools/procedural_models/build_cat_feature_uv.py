#!/usr/bin/env python3
"""Build a separate anatomy-aware UV set and brush-target masks for the Tabby GLB.

The builder appends TEXCOORD_6 and preserves the existing UV sets, geometry
positions, attributes, and morph targets. Anatomy regions are selected from
model-space bounds; eye and inner-ear targets are deliberate brush guides, not
artist-authored vertex groups.
"""

from __future__ import annotations

import argparse
import csv
import json
import math
import struct
from collections import Counter, defaultdict
from pathlib import Path


COMPONENTS = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}
FORMATS = {
    5120: ("b", 1), 5121: ("B", 1), 5122: ("h", 2), 5123: ("H", 2),
    5125: ("I", 4), 5126: ("f", 4),
}
REGION_ORDER = [
    "body", "head", "tail", "foreleg_L", "foreleg_R", "hindleg_L", "hindleg_R",
    "forepaw_L", "forepaw_R", "hindpaw_L", "hindpaw_R",
]
REGION_LABELS = {
    "body": "BODY / TORSO",
    "head": "HEAD / FACE",
    "tail": "TAIL",
    "foreleg_L": "FORELEG / L",
    "foreleg_R": "FORELEG / R",
    "hindleg_L": "HINDLEG / L",
    "hindleg_R": "HINDLEG / R",
    "forepaw_L": "FOREPAW / L",
    "forepaw_R": "FOREPAW / R",
    "hindpaw_L": "HINDPAW / L",
    "hindpaw_R": "HINDPAW / R",
}
REGION_COLORS = {
    "body": "#87b3d8", "head": "#e8b36e", "tail": "#d78f9d",
    "foreleg_L": "#86bf9d", "foreleg_R": "#82a9cf",
    "hindleg_L": "#8eb88c", "hindleg_R": "#b09bcc",
    "forepaw_L": "#f0cd68", "forepaw_R": "#e6a963",
    "hindpaw_L": "#73c5b6", "hindpaw_R": "#70a7ae",
}
AXIS_LABELS = {
    (0, 1): "SIDE +X", (0, -1): "SIDE -X",
    (1, 1): "TOP +Y", (1, -1): "UNDERSIDE -Y",
    (2, 1): "FRONT +Z", (2, -1): "REAR -Z",
}
AXIS_PROJECTION = {
    (0, 1): ((2, 1), (1, 1)), (0, -1): ((2, 1), (1, 1)),
    (1, 1): ((2, 1), (0, 1)), (1, -1): ((2, 1), (0, 1)),
    (2, 1): ((0, 1), (1, 1)), (2, -1): ((0, -1), (1, 1)),
}


def read_glb(path: Path) -> tuple[dict, bytearray]:
    data = path.read_bytes()
    if data[:4] != b"glTF" or struct.unpack_from("<I", data, 4)[0] != 2:
        raise ValueError(f"Not a glTF 2.0 binary: {path}")
    offset, document, binary = 12, None, None
    while offset < len(data):
        length, kind = struct.unpack_from("<II", data, offset)
        payload = data[offset + 8:offset + 8 + length]
        if kind == 0x4E4F534A:
            document = json.loads(payload.decode("utf-8"))
        elif kind == 0x004E4942:
            binary = bytearray(payload)
        offset += 8 + length
    if document is None or binary is None or len(document.get("buffers", [])) != 1:
        raise ValueError("Expected one embedded JSON/BIN GLB buffer")
    return document, binary


def accessor_item_bytes(document: dict, binary: bytearray, accessor_index: int) -> list[bytes]:
    accessor = document["accessors"][accessor_index]
    code, component_bytes = FORMATS[accessor["componentType"]]
    component_count = COMPONENTS[accessor["type"]]
    item_size = component_count * component_bytes
    items = [bytes(item_size) for _ in range(accessor["count"])]
    if "bufferView" in accessor:
        view = document["bufferViews"][accessor["bufferView"]]
        stride = view.get("byteStride", item_size)
        start = view.get("byteOffset", 0) + accessor.get("byteOffset", 0)
        items = [bytes(binary[start + i * stride:start + i * stride + item_size]) for i in range(accessor["count"])]
    sparse = accessor.get("sparse")
    if sparse:
        index_info = sparse["indices"]
        index_view = document["bufferViews"][index_info["bufferView"]]
        index_code, index_size = FORMATS[index_info["componentType"]]
        index_start = index_view.get("byteOffset", 0) + index_info.get("byteOffset", 0)
        indices = [struct.unpack_from("<" + index_code, binary, index_start + i * index_size)[0]
                   for i in range(sparse["count"])]
        value_info = sparse["values"]
        value_view = document["bufferViews"][value_info["bufferView"]]
        value_start = value_view.get("byteOffset", 0) + value_info.get("byteOffset", 0)
        values = [bytes(binary[value_start + i * item_size:value_start + (i + 1) * item_size])
                  for i in range(sparse["count"])]
        for index, value in zip(indices, values):
            items[index] = value
    return items


def decode_accessor(document: dict, binary: bytearray, accessor_index: int) -> list[tuple]:
    accessor = document["accessors"][accessor_index]
    code, _ = FORMATS[accessor["componentType"]]
    component_count = COMPONENTS[accessor["type"]]
    fmt = "<" + code * component_count
    return [struct.unpack(fmt, item) for item in accessor_item_bytes(document, binary, accessor_index)]


def append_view(document: dict, binary: bytearray, payload: bytes, target: int | None) -> int:
    while len(binary) % 4:
        binary.append(0)
    offset = len(binary)
    binary.extend(payload)
    view = {"buffer": 0, "byteOffset": offset, "byteLength": len(payload)}
    if target is not None:
        view["target"] = target
    document.setdefault("bufferViews", []).append(view)
    return len(document["bufferViews"]) - 1


def append_accessor(document: dict, binary: bytearray, source_accessor: dict,
                    payload: bytes, target: int, count: int) -> int:
    view_index = append_view(document, binary, payload, target)
    copied = dict(source_accessor)
    copied["bufferView"] = view_index
    copied["byteOffset"] = 0
    copied["count"] = count
    copied.pop("sparse", None)
    document.setdefault("accessors", []).append(copied)
    return len(document["accessors"]) - 1


def sparse_accessor_entries(document: dict, binary: bytearray, accessor: dict) -> dict[int, bytes]:
    sparse = accessor.get("sparse")
    if not sparse:
        return {}
    code, component_bytes = FORMATS[accessor["componentType"]]
    item_size = COMPONENTS[accessor["type"]] * component_bytes
    index_info = sparse["indices"]
    index_view = document["bufferViews"][index_info["bufferView"]]
    index_code, index_size = FORMATS[index_info["componentType"]]
    index_start = index_view.get("byteOffset", 0) + index_info.get("byteOffset", 0)
    indices = [struct.unpack_from("<" + index_code, binary, index_start + i * index_size)[0]
               for i in range(sparse["count"])]
    value_info = sparse["values"]
    value_view = document["bufferViews"][value_info["bufferView"]]
    value_start = value_view.get("byteOffset", 0) + value_info.get("byteOffset", 0)
    values = [bytes(binary[value_start + i * item_size:value_start + (i + 1) * item_size])
              for i in range(sparse["count"])]
    return dict(zip(indices, values))


def append_sparse_duplicate_accessor(document: dict, binary: bytearray, accessor_index: int,
                                     new_vertex_order: list[int]) -> int:
    accessor = document["accessors"][accessor_index]
    source_entries = sparse_accessor_entries(document, binary, accessor)
    if "sparse" not in accessor:
        code, _ = FORMATS[accessor["componentType"]]
        components = COMPONENTS[accessor["type"]]
        fmt = "<" + code * components
        items = accessor_item_bytes(document, binary, accessor_index)
        source_entries = {index: item for index, item in enumerate(items)
                          if any(value != 0 for value in struct.unpack(fmt, item))}
    indices = [new_index for new_index, old_index in enumerate(new_vertex_order) if old_index in source_entries]
    values = [source_entries[new_vertex_order[new_index]] for new_index in indices]
    copied = {key: value for key, value in accessor.items() if key not in ("bufferView", "byteOffset", "sparse")}
    copied["count"] = len(new_vertex_order)
    if indices:
        component_type = 5121 if max(indices) <= 255 else 5123 if max(indices) <= 65535 else 5125
        index_code = FORMATS[component_type][0]
        index_view = append_view(document, binary, struct.pack("<" + index_code * len(indices), *indices), None)
        value_view = append_view(document, binary, b"".join(values), None)
        copied["sparse"] = {
            "count": len(indices),
            "indices": {"bufferView": index_view, "componentType": component_type},
            "values": {"bufferView": value_view},
        }
    document.setdefault("accessors", []).append(copied)
    return len(document["accessors"]) - 1


def compact_buffer(document: dict, binary: bytearray) -> tuple[dict, bytearray]:
    """Drop obsolete source views left behind by the append-only atlas builder."""
    used_accessors = set()
    for mesh in document.get("meshes", []):
        for primitive in mesh.get("primitives", []):
            used_accessors.update(primitive.get("attributes", {}).values())
            if "indices" in primitive:
                used_accessors.add(primitive["indices"])
            for target in primitive.get("targets", []):
                used_accessors.update(target.values())
    for skin in document.get("skins", []):
        if "inverseBindMatrices" in skin:
            used_accessors.add(skin["inverseBindMatrices"])
    for animation in document.get("animations", []):
        for sampler in animation.get("samplers", []):
            used_accessors.add(sampler["input"])
            used_accessors.add(sampler["output"])

    accessor_map = {old: new for new, old in enumerate(sorted(used_accessors))}
    used_views = set()
    for accessor_index in used_accessors:
        accessor = document["accessors"][accessor_index]
        if "bufferView" in accessor:
            used_views.add(accessor["bufferView"])
        sparse = accessor.get("sparse")
        if sparse:
            used_views.add(sparse["indices"]["bufferView"])
            used_views.add(sparse["values"]["bufferView"])
    for image in document.get("images", []):
        if "bufferView" in image:
            used_views.add(image["bufferView"])

    view_map = {}
    packed = bytearray()
    compact_views = []
    for old_view in sorted(used_views):
        source_view = document["bufferViews"][old_view]
        if source_view.get("buffer", 0) != 0:
            raise ValueError("Cannot compact a GLB with multiple buffers")
        while len(packed) % 4:
            packed.append(0)
        start = source_view.get("byteOffset", 0)
        end = start + source_view["byteLength"]
        view_copy = dict(source_view)
        view_copy["buffer"] = 0
        view_copy["byteOffset"] = len(packed)
        view_map[old_view] = len(compact_views)
        compact_views.append(view_copy)
        packed.extend(binary[start:end])

    compact_accessors = []
    for old_index in sorted(used_accessors):
        accessor = dict(document["accessors"][old_index])
        if "bufferView" in accessor:
            accessor["bufferView"] = view_map[accessor["bufferView"]]
        if accessor.get("sparse"):
            sparse = {key: value for key, value in accessor["sparse"].items()}
            sparse["indices"] = dict(sparse["indices"])
            sparse["values"] = dict(sparse["values"])
            sparse["indices"]["bufferView"] = view_map[sparse["indices"]["bufferView"]]
            sparse["values"]["bufferView"] = view_map[sparse["values"]["bufferView"]]
            accessor["sparse"] = sparse
        compact_accessors.append(accessor)

    for mesh in document.get("meshes", []):
        for primitive in mesh.get("primitives", []):
            primitive["attributes"] = {key: accessor_map[value] for key, value in primitive["attributes"].items()}
            if "indices" in primitive:
                primitive["indices"] = accessor_map[primitive["indices"]]
            for target in primitive.get("targets", []):
                for semantic in list(target):
                    target[semantic] = accessor_map[target[semantic]]
    for skin in document.get("skins", []):
        if "inverseBindMatrices" in skin:
            skin["inverseBindMatrices"] = accessor_map[skin["inverseBindMatrices"]]
    for animation in document.get("animations", []):
        for sampler in animation.get("samplers", []):
            sampler["input"] = accessor_map[sampler["input"]]
            sampler["output"] = accessor_map[sampler["output"]]
    for image in document.get("images", []):
        if "bufferView" in image:
            image["bufferView"] = view_map[image["bufferView"]]

    document["accessors"] = compact_accessors
    document["bufferViews"] = compact_views
    return document, packed


def classify_region(point: tuple[float, float, float]) -> str:
    x, y, z = point
    side = "L" if x >= 0 else "R"
    if y < 0.12 and abs(x) > 0.025:
        if z > 0.08:
            return f"forepaw_{side}"
        if z < -0.08:
            return f"hindpaw_{side}"
    if z < -0.38 and y > 0.22:
        return "tail"
    if y < 0.38:
        if z > 0.08:
            return f"foreleg_{side}"
        if z < -0.08:
            return f"hindleg_{side}"
    if y > 0.42 and z > 0.20:
        return "head"
    return "body"


def triangle_data(positions: list[tuple], normals: list[tuple], face: list[int]):
    points = [positions[index] for index in face]
    point = tuple(sum(value[axis] for value in points) / 3.0 for axis in range(3))
    averaged = tuple(sum(normals[index][axis] for index in face) for axis in range(3))
    a, b, c = points
    ab = tuple(b[i] - a[i] for i in range(3))
    ac = tuple(c[i] - a[i] for i in range(3))
    geometric = (ab[1] * ac[2] - ab[2] * ac[1],
                 ab[2] * ac[0] - ab[0] * ac[2],
                 ab[0] * ac[1] - ab[1] * ac[0])
    if sum(value * value for value in geometric) < 1e-16:
        geometric = averaged
    if sum(value * averaged[i] for i, value in enumerate(geometric)) < 0:
        geometric = tuple(-value for value in geometric)
    axis = max(range(3), key=lambda i: abs(geometric[i]))
    sign = 1 if geometric[axis] >= 0 else -1
    return point, axis, sign


def mask_membership(point: tuple[float, float, float], normal: tuple[float, float, float]) -> tuple[bool, bool, bool]:
    x, y, z = point
    nz = normal[2]
    eyes = (nz > 0.20 and z > 0.32 and
            any(((x - cx) / 0.036) ** 2 + ((y - 0.605) / 0.036) ** 2 <= 1.0
                for cx in (-0.086, 0.086)))
    ear_abs_x = abs(x)
    ear_half_width = 0.034 * max(0.0, 1.0 - (y - 0.686) / 0.116)
    ears = (nz > 0.15 and z > 0.24 and y > 0.791 - 0.71 * ear_abs_x and 0.686 <= y <= 0.802 and
            abs(ear_abs_x - (0.142 + 0.23 * (y - 0.686))) <= ear_half_width)
    paws = (y < 0.052 and abs(x) > 0.025 and
            ((0.08 < z < 0.34) or (-0.42 < z < -0.08)))
    return eyes, ears, paws


def project(point: tuple[float, float, float], axis: int, sign: int) -> tuple[float, float]:
    (a, sign_a), (b, sign_b) = AXIS_PROJECTION[(axis, sign)]
    return point[a] * sign_a, point[b] * sign_b


def chart_label(key: tuple) -> str:
    region, axis, sign = key
    return f"{REGION_LABELS[region]} — {AXIS_LABELS[(axis, sign)]}"


def fmt_points(points: list[tuple[float, float]]) -> str:
    return " ".join(f"{x:.8f},{y:.8f}" for x, y in points)


def selected_mask_triangles(triangles: list[dict], mask_index: int) -> list[list[tuple[float, float]]]:
    return [item["uv"] for item in triangles if item["masks"][mask_index]]


def build(input_path: Path, output_path: Path, atlas_svg: Path, csv_path: Path,
          masks_dir: Path, front_svg: Path, resolution: int = 2048) -> None:
    document, binary = read_glb(input_path)
    triangles_by_primitive = []
    chart_face_counts = Counter()
    projected_extents = defaultdict(lambda: [math.inf, math.inf, -math.inf, -math.inf])
    mask_triangle_counts = Counter()

    for mesh in document.get("meshes", []):
        for primitive in mesh.get("primitives", []):
            attrs = primitive["attributes"]
            positions = decode_accessor(document, binary, attrs["POSITION"])
            normals = decode_accessor(document, binary, attrs["NORMAL"])
            indices = [item[0] for item in decode_accessor(document, binary, primitive["indices"])]
            faces = []
            for offset in range(0, len(indices), 3):
                face = indices[offset:offset + 3]
                point, axis, sign = triangle_data(positions, normals, face)
                region = classify_region(point)
                key = (region, axis, sign)
                normal_sum = tuple(sum(normals[i][d] for i in face) / 3 for d in range(3))
                mask_flags = mask_membership(point, normal_sum)
                faces.append((face, key, point, normal_sum, mask_flags))
                chart_face_counts[key] += 1
                for mask_name, enabled in zip(("eyes", "inner_ears", "paws"), mask_flags):
                    if enabled:
                        mask_triangle_counts[mask_name] += 1
                for index in face:
                    px, py = project(positions[index], axis, sign)
                    ext = projected_extents[key]
                    ext[0] = min(ext[0], px)
                    ext[1] = min(ext[1], py)
                    ext[2] = max(ext[2], px)
                    ext[3] = max(ext[3], py)
            triangles_by_primitive.append((primitive, positions, normals, faces))

    keys = sorted(chart_face_counts, key=lambda key: (REGION_ORDER.index(key[0]), key[1], -key[2]))
    if len(keys) > 72:
        raise ValueError(f"Unexpected chart count {len(keys)}; atlas layout cap is 72")
    columns = 9
    rows = math.ceil(len(keys) / columns)
    cell_w, cell_h = 1.0 / columns, 1.0 / rows
    chart_uv = {}
    for chart_id, key in enumerate(keys):
        row, col = divmod(chart_id, columns)
        u0 = col * cell_w
        v0 = 1.0 - (row + 1) * cell_h
        pad_u, pad_v = cell_w * 0.12, cell_h * 0.16
        inner_w, inner_h = cell_w - 2 * pad_u, cell_h - 2 * pad_v
        ext = projected_extents[key]
        span_x = max(1e-8, ext[2] - ext[0])
        span_y = max(1e-8, ext[3] - ext[1])
        scale = min(inner_w / span_x, inner_h / span_y)
        fit_w, fit_h = span_x * scale, span_y * scale
        off_u = u0 + pad_u + (inner_w - fit_w) * 0.5
        off_v = v0 + pad_v + (inner_h - fit_h) * 0.5

        def mapper(point, key=key, ext=tuple(ext), scale=scale, off_u=off_u, off_v=off_v):
            px, py = project(point, key[1], key[2])
            return off_u + (px - ext[0]) * scale, off_v + (py - ext[1]) * scale

        chart_uv[key] = mapper

    chart_triangles = defaultdict(list)
    chart_mask_triangles = {"eyes": defaultdict(list), "inner_ears": defaultdict(list), "paws": defaultdict(list)}
    mask_uv_polys = {"eyes": [], "inner_ears": [], "paws": []}
    for primitive, positions, normals, faces in triangles_by_primitive:
        source_attributes = dict(primitive["attributes"])
        new_vertex_order, new_indices, uv_values = [], [], []
        vertex_by_chart = {}
        for face, key, point, normal, mask_flags in faces:
            uv_tri = [chart_uv[key](positions[index]) for index in face]
            for old_index in face:
                pair = (old_index, key)
                if pair not in vertex_by_chart:
                    vertex_by_chart[pair] = len(new_vertex_order)
                    new_vertex_order.append(old_index)
                    uv_values.append(chart_uv[key](positions[old_index]))
                new_indices.append(vertex_by_chart[pair])
            chart_triangles[key].append(uv_tri)
            for name, enabled in zip(("eyes", "inner_ears", "paws"), mask_flags):
                if enabled:
                    mask_uv_polys[name].append(uv_tri)
                    chart_mask_triangles[name][key].append(uv_tri)

        for semantic, accessor_index in source_attributes.items():
            old_accessor = document["accessors"][accessor_index]
            items = accessor_item_bytes(document, binary, accessor_index)
            payload = b"".join(items[index] for index in new_vertex_order)
            primitive["attributes"][semantic] = append_accessor(
                document, binary, old_accessor, payload, 34962, len(new_vertex_order)
            )
        for target in primitive.get("targets", []):
            for semantic, accessor_index in list(target.items()):
                target[semantic] = append_sparse_duplicate_accessor(document, binary, accessor_index, new_vertex_order)

        uv_payload = b"".join(struct.pack("<ff", *uv) for uv in uv_values)
        uv_view = append_view(document, binary, uv_payload, 34962)
        uv_accessor = {
            "bufferView": uv_view, "byteOffset": 0, "componentType": 5126,
            "count": len(uv_values), "type": "VEC2",
            "min": [min(uv[axis] for uv in uv_values) for axis in range(2)],
            "max": [max(uv[axis] for uv in uv_values) for axis in range(2)],
        }
        document.setdefault("accessors", []).append(uv_accessor)
        primitive["attributes"]["TEXCOORD_6"] = len(document["accessors"]) - 1

        old_indices_accessor = document["accessors"][primitive["indices"]]
        max_index = max(new_indices, default=0)
        component_type = 5121 if max_index <= 255 else 5123 if max_index <= 65535 else 5125
        code = FORMATS[component_type][0]
        index_payload = struct.pack("<" + code * len(new_indices), *new_indices)
        index_view = append_view(document, binary, index_payload, 34963)
        document.setdefault("accessors", []).append({
            "bufferView": index_view, "byteOffset": 0, "componentType": component_type,
            "count": len(new_indices), "type": "SCALAR", "min": [0], "max": [max_index],
        })
        primitive["indices"] = len(document["accessors"]) - 1

    chart_meta = []
    for chart_id, key in enumerate(keys):
        chart_meta.append({"id": chart_id, "key": key, "label": chart_label(key), "count": chart_face_counts[key]})
    for mesh in document.get("meshes", []):
        extras = mesh.setdefault("extras", {})
        extras["anatomyUvLayer"] = "TEXCOORD_6"
        extras["anatomyUvLayout"] = "Anatomy and surface direction charts; v2 brush mask study"
        extras["anatomyUvCharts"] = [item["label"] for item in chart_meta]
    document.setdefault("asset", {}).setdefault("extras", {})["anatomyUvLayout"] = "Anatomy and surface direction charts; v2 brush mask study"
    document, binary = compact_buffer(document, binary)
    document["buffers"][0]["byteLength"] = len(binary)

    output_path.parent.mkdir(parents=True, exist_ok=True)
    json_bytes = json.dumps(document, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    while len(json_bytes) % 4:
        json_bytes += b" "
    while len(binary) % 4:
        binary.append(0)
    total_length = 12 + 8 + len(json_bytes) + 8 + len(binary)
    with output_path.open("wb") as file:
        file.write(struct.pack("<4sII", b"glTF", 2, total_length))
        file.write(struct.pack("<II", len(json_bytes), 0x4E4F534A))
        file.write(json_bytes)
        file.write(struct.pack("<II", len(binary), 0x004E4942))
        file.write(binary)

    write_atlas(atlas_svg, chart_meta, chart_triangles, chart_mask_triangles, columns, rows, resolution)
    write_mask_svgs(masks_dir, mask_uv_polys, resolution)
    write_front_preview(front_svg, triangles_by_primitive, resolution)
    with csv_path.open("w", newline="", encoding="utf-8") as file:
        writer = csv.DictWriter(file, fieldnames=["chart_id", "chart", "part", "view", "triangle_count"])
        writer.writeheader()
        for item in chart_meta:
            writer.writerow({"chart_id": item["id"], "chart": item["label"], "part": item["key"][0],
                             "view": AXIS_LABELS[(item["key"][1], item["key"][2])], "triangle_count": item["count"]})

    print(f"Wrote {output_path}")
    print(f"Charts: {len(chart_meta)} in a {columns}x{rows} atlas; triangles: {sum(chart_face_counts.values()):,}")
    print("Selected mask triangles: " + ", ".join(f"{name}={mask_triangle_counts[name]:,}" for name in mask_triangle_counts))


def write_atlas(path: Path, chart_meta: list[dict], triangles: dict, mask_triangles: dict,
                columns: int, rows: int, resolution: int) -> None:
    width = 2700
    cell_w = width / columns
    cell_h = width / rows
    uv_cell_w, uv_cell_h = 1.0 / columns, 1.0 / rows
    height = 108 + width + 50
    svg = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{width:.0f}" height="{height:.0f}" viewBox="0 0 {width:.0f} {height:.0f}">',
        '<rect width="100%" height="100%" fill="#f5f2eb"/>',
        '<style>text{font-family:Arial,sans-serif;fill:#1d2937}.title{font-size:35px;font-weight:700}.sub{font-size:18px;fill:#536276}.label{font-size:14px;font-weight:700}.count{font-size:12px;fill:#566474}</style>',
        '<text x="36" y="45" class="title">Gray Tabby — Anatomy-Aware UV + Feature Masks</text>',
        f'<text x="36" y="76" class="sub">Added layer TEXCOORD_6 · {resolution}×{resolution} · each tile separates anatomy and facing direction · eye and ear colors are brush targets</text>',
    ]
    cell_top = 98
    for item in chart_meta:
        chart_id, key = item["id"], item["key"]
        row, col = divmod(chart_id, columns)
        x, y = col * cell_w + 5, cell_top + row * cell_h + 4
        w, h = cell_w - 10, cell_h - 9
        color = REGION_COLORS[key[0]]
        svg.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="5" fill="#fff" stroke="#9aa7b5" stroke-width="1.3"/>')
        svg.append(f'<rect x="{x+1:.1f}" y="{y+1:.1f}" width="{w-2:.1f}" height="23" rx="4" fill="{color}" opacity="0.68"/>')
        label = item["label"]
        svg.append(f'<text x="{x+7:.1f}" y="{y+16:.1f}" class="label">{label}</text>')
        svg.append(f'<text x="{x+w-7:.1f}" y="{y+16:.1f}" class="count" text-anchor="end">{item["count"]:,} tris</text>')
        gx0, gy0, gw, gh = x + 9, y + 31, w - 18, h - 39
        svg.append(f'<rect x="{gx0:.1f}" y="{gy0:.1f}" width="{gw:.1f}" height="{gh:.1f}" fill="#fbfcfd" stroke="#e0e5e9"/>')
        tile_u0, tile_v0 = col / columns, 1.0 - (row + 1) / rows
        def local_points(tri):
            return [(gx0 + ((u - tile_u0) / uv_cell_w) * gw,
                     gy0 + (1 - (v - tile_v0) / uv_cell_h) * gh) for u, v in tri]
        for tri in triangles[key]:
            coords = local_points(tri)
            svg.append(f'<polygon points="{fmt_points(coords)}" fill="{color}" fill-opacity="0.07" stroke="#4c5a69" stroke-opacity="0.67" stroke-width="0.46"/>')
        for mask_name, mask_color in (("paws", "#168dc3"), ("inner_ears", "#d9a51d"), ("eyes", "#db3357")):
            for tri in mask_triangles[mask_name].get(key, []):
                svg.append(f'<polygon points="{fmt_points(local_points(tri))}" fill="{mask_color}" fill-opacity="0.70" stroke="#17212d" stroke-opacity="0.28" stroke-width="0.28"/>')
    svg.append(f'<text x="36" y="{height-16:.1f}" class="sub">Paws, legs, head, body, and tail are split by surface direction. Eye and inner-ear brush targets are separate masks; paw region is a spatial selection.</text>')
    svg.append('</svg>')
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text("\n".join(svg), encoding="utf-8")


def write_mask_svgs(directory: Path, masks: dict[str, list], resolution: int) -> None:
    directory.mkdir(parents=True, exist_ok=True)
    names = {
        "eyes": "gray_tabby_cat_eye_brush_targets.svg",
        "inner_ears": "gray_tabby_cat_inner_ear_brush_targets.svg",
        "paws": "gray_tabby_cat_paw_region_spatial_mask.svg",
    }
    colors = {"eyes": "#ffffff", "inner_ears": "#ffffff", "paws": "#ffffff"}
    for name, polys in masks.items():
        svg = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{resolution}" height="{resolution}" shape-rendering="crispEdges" viewBox="0 0 1 1">',
               '<rect width="1" height="1" fill="#000000"/>']
        for tri in polys:
            pts = [(u, v) for u, v in tri]
            svg.append(f'<polygon points="{fmt_points(pts)}" fill="{colors[name]}"/>')
        svg.append('</svg>')
        path = directory / names[name]
        path.write_text("\n".join(svg), encoding="utf-8")

    preview = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{resolution}" height="{resolution}" shape-rendering="crispEdges" viewBox="0 0 1 1">',
               '<rect width="1" height="1" fill="#202b38"/>']
    preview_colors = {"eyes": "#ff4f70", "inner_ears": "#ffd04e", "paws": "#44b8ff"}
    for name in ("paws", "inner_ears", "eyes"):
        for tri in masks[name]:
            pts = [(u, v) for u, v in tri]
            preview.append(f'<polygon points="{fmt_points(pts)}" fill="{preview_colors[name]}" fill-opacity="0.72"/>')
    preview.append('</svg>')
    (directory / "gray_tabby_cat_feature_masks_preview.svg").write_text("\n".join(preview), encoding="utf-8")


def write_front_preview(path: Path, triangles_by_primitive: list, resolution: int) -> None:
    width, height = 760, 900
    x_min, x_max, y_min, y_max = -0.24, 0.24, -0.02, 0.86
    pad = 32
    scale = 860
    def xy(point):
        return width/2 + point[0]*scale, 795-point[1]*scale
    faces = []
    for _, positions, normals, triangles in triangles_by_primitive:
        for face, _key, point, normal, flags in triangles:
            if normal[2] > 0.12:
                world = [positions[index] for index in face]
                faces.append((point[2], world, flags))
    faces.sort(key=lambda item: item[0])
    svg = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}">',
        '<rect width="100%" height="100%" fill="#f8f6f0"/>',
        '<style>text{font-family:Arial,sans-serif;fill:#263446}.title{font-size:25px;font-weight:700}.sub{font-size:15px;fill:#57677a}</style>',
        '<text x="24" y="34" class="title">Front-view mask placement check</text>',
        '<text x="24" y="58" class="sub">Approximate eye / inner-ear brush targets from mesh contours; paw area selected spatially.</text>',
    ]
    for depth, world, flags in faces:
        coords = [xy(point) for point in world]
        fill = "#c8d4df"
        if flags[0]: fill = "#f04468"
        elif flags[1]: fill = "#e5aa25"
        elif flags[2]: fill = "#31a6db"
        opacity = 0.88 if any(flags) else 0.13
        svg.append(f'<polygon points="{fmt_points(coords)}" fill="{fill}" fill-opacity="{opacity}" stroke="#516477" stroke-opacity="0.44" stroke-width="0.45"/>')
    svg.extend([
        '<rect x="24" y="820" width="14" height="14" fill="#f04468"/><text x="45" y="832" class="sub">eye brush targets</text>',
        '<rect x="204" y="820" width="14" height="14" fill="#e5aa25"/><text x="225" y="832" class="sub">inner-ear brush targets</text>',
        '<rect x="438" y="820" width="14" height="14" fill="#31a6db"/><text x="459" y="832" class="sub">paw region</text>',
        '<text x="24" y="868" class="sub">Target coordinates are model-specific starting guides; confirm placement in Blender before painting color.</text>',
        '</svg>',
    ])
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text("\n".join(svg), encoding="utf-8")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("atlas_svg", type=Path)
    parser.add_argument("csv", type=Path)
    parser.add_argument("masks_dir", type=Path)
    parser.add_argument("front_svg", type=Path)
    parser.add_argument("--resolution", type=int, default=2048)
    args = parser.parse_args()
    build(args.input, args.output, args.atlas_svg, args.csv, args.masks_dir, args.front_svg, args.resolution)


if __name__ == "__main__":
    main()
