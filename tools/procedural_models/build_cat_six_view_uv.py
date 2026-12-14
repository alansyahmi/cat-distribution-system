#!/usr/bin/env python3
"""Append a readable six-view coat UV atlas to a cat GLB, preserving its other data.

The added TEXCOORD_5 layer is a view-based painting atlas: +X/-X side, +Y top,
-Y underside, +Z face/front, and -Z rear. Existing UV sets and morph targets are
copied unchanged. A matching SVG wireframe guide and chart-count CSV are emitted.
"""

from __future__ import annotations

import argparse
import csv
import json
import math
import struct
from collections import Counter
from pathlib import Path


COMPONENTS = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}
FORMATS = {
    5120: ("b", 1),
    5121: ("B", 1),
    5122: ("h", 2),
    5123: ("H", 2),
    5125: ("I", 4),
    5126: ("f", 4),
}
CHARTS = [
    {"id": 0, "name": "LEFT SIDE (+X)", "projection": (2, 1), "signs": (1, 1), "color": "#e8a9b6"},
    {"id": 1, "name": "RIGHT SIDE (-X)", "projection": (2, 1), "signs": (1, 1), "color": "#9bcbe3"},
    {"id": 2, "name": "TOP / BACK (+Y)", "projection": (2, 0), "signs": (1, 1), "color": "#e7d79c"},
    {"id": 3, "name": "BELLY / UNDER (-Y)", "projection": (2, 0), "signs": (1, 1), "color": "#c5b0d8"},
    {"id": 4, "name": "FACE / FRONT (+Z)", "projection": (0, 1), "signs": (1, 1), "color": "#a9d5c7"},
    {"id": 5, "name": "REAR (-Z)", "projection": (0, 1), "signs": (-1, 1), "color": "#d0d2d6"},
]


def read_glb(path: Path) -> tuple[dict, bytearray]:
    data = path.read_bytes()
    if data[:4] != b"glTF" or struct.unpack_from("<I", data, 4)[0] != 2:
        raise ValueError(f"Not a glTF 2.0 binary: {path}")
    offset = 12
    document = None
    binary = None
    while offset < len(data):
        length, kind = struct.unpack_from("<II", data, offset)
        payload = data[offset + 8 : offset + 8 + length]
        if kind == 0x4E4F534A:
            document = json.loads(payload.decode("utf-8"))
        elif kind == 0x004E4942:
            binary = bytearray(payload)
        offset += 8 + length
    if document is None or binary is None:
        raise ValueError("GLB must contain JSON and BIN chunks")
    if len(document.get("buffers", [])) != 1:
        raise ValueError("This utility expects one embedded GLB buffer")
    return document, binary


def accessor_item_bytes(document: dict, binary: bytearray, accessor_index: int) -> list[bytes]:
    accessor = document["accessors"][accessor_index]
    code, component_bytes = FORMATS[accessor["componentType"]]
    count = COMPONENTS[accessor["type"]]
    item_size = count * component_bytes
    items = [bytes(item_size) for _ in range(accessor["count"])]
    if "bufferView" in accessor:
        view = document["bufferViews"][accessor["bufferView"]]
        stride = view.get("byteStride", item_size)
        start = view.get("byteOffset", 0) + accessor.get("byteOffset", 0)
        items = [bytes(binary[start + i * stride : start + i * stride + item_size]) for i in range(accessor["count"])]
    sparse = accessor.get("sparse")
    if sparse:
        sparse_count = sparse["count"]
        index_info = sparse["indices"]
        index_view = document["bufferViews"][index_info["bufferView"]]
        index_code, index_size = FORMATS[index_info["componentType"]]
        index_start = index_view.get("byteOffset", 0) + index_info.get("byteOffset", 0)
        indices = [struct.unpack_from("<" + index_code, binary, index_start + i * index_size)[0] for i in range(sparse_count)]
        value_info = sparse["values"]
        value_view = document["bufferViews"][value_info["bufferView"]]
        value_start = value_view.get("byteOffset", 0) + value_info.get("byteOffset", 0)
        values = [bytes(binary[value_start + i * item_size : value_start + (i + 1) * item_size]) for i in range(sparse_count)]
        for index, value in zip(indices, values):
            items[index] = value
    return items


def decode_accessor(document: dict, binary: bytearray, accessor_index: int) -> list[tuple]:
    accessor = document["accessors"][accessor_index]
    code, component_bytes = FORMATS[accessor["componentType"]]
    count = COMPONENTS[accessor["type"]]
    fmt = "<" + code * count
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


def append_accessor(document: dict, accessor: dict, payload: bytes, target: int, count: int) -> int:
    view_index = append_view(document, _BINARY, payload, target)
    copied = dict(accessor)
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
    indices = [struct.unpack_from("<" + index_code, binary, index_start + i * index_size)[0] for i in range(sparse["count"])]
    value_info = sparse["values"]
    value_view = document["bufferViews"][value_info["bufferView"]]
    value_start = value_view.get("byteOffset", 0) + value_info.get("byteOffset", 0)
    values = [bytes(binary[value_start + i * item_size : value_start + (i + 1) * item_size]) for i in range(sparse["count"])]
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
        source_entries = {
            index: item for index, item in enumerate(items)
            if any(value != 0 for value in struct.unpack(fmt, item))
        }
    indices = [new_index for new_index, old_index in enumerate(new_vertex_order) if old_index in source_entries]
    values = [source_entries[new_vertex_order[new_index]] for new_index in indices]
    copied = {key: value for key, value in accessor.items() if key not in ("bufferView", "byteOffset", "sparse")}
    copied["count"] = len(new_vertex_order)
    if indices:
        component_type = 5121 if max(indices) <= 255 else 5123 if max(indices) <= 65535 else 5125
        index_code = FORMATS[component_type][0]
        index_payload = struct.pack("<" + index_code * len(indices), *indices)
        index_view = append_view(document, binary, index_payload, None)
        value_view = append_view(document, binary, b"".join(values), None)
        copied["sparse"] = {
            "count": len(indices),
            "indices": {"bufferView": index_view, "componentType": component_type},
            "values": {"bufferView": value_view},
        }
    document.setdefault("accessors", []).append(copied)
    return len(document["accessors"]) - 1


def triangle_chart(position_a: tuple, position_b: tuple, position_c: tuple,
                   normal_a: tuple, normal_b: tuple, normal_c: tuple) -> int:
    ab = tuple(position_b[i] - position_a[i] for i in range(3))
    ac = tuple(position_c[i] - position_a[i] for i in range(3))
    geometric = (
        ab[1] * ac[2] - ab[2] * ac[1],
        ab[2] * ac[0] - ab[0] * ac[2],
        ab[0] * ac[1] - ab[1] * ac[0],
    )
    averaged = tuple(normal_a[i] + normal_b[i] + normal_c[i] for i in range(3))
    if sum(v * v for v in averaged) > 1e-16:
        if sum(geometric[i] * averaged[i] for i in range(3)) < 0:
            geometric = tuple(-v for v in geometric)
    axis = max(range(3), key=lambda i: abs(geometric[i]))
    positive = geometric[axis] >= 0
    return axis * 2 + (0 if positive else 1)


def projected(chart_id: int, point: tuple) -> tuple[float, float]:
    chart = CHARTS[chart_id]
    a, b = chart["projection"]
    sign_a, sign_b = chart["signs"]
    return point[a] * sign_a, point[b] * sign_b


def panel_box(chart_id: int) -> tuple[float, float, float, float]:
    col = 0 if chart_id % 2 == 0 else 1
    row = chart_id // 2
    return col * 0.5 + 0.025, 1.0 - (row + 1) / 3.0 + 0.018, 0.45, 1 / 3 - 0.036


def build_atlas(input_path: Path, output_path: Path, svg_path: Path, csv_path: Path) -> None:
    document, binary = read_glb(input_path)
    global _BINARY
    _BINARY = binary
    triangles_by_primitive = []
    projected_extents = {chart["id"]: [math.inf, math.inf, -math.inf, -math.inf] for chart in CHARTS}
    chart_faces = Counter()

    for mesh in document.get("meshes", []):
        for primitive in mesh.get("primitives", []):
            attrs = primitive["attributes"]
            positions = decode_accessor(document, binary, attrs["POSITION"])
            normals = decode_accessor(document, binary, attrs["NORMAL"])
            indices = [item[0] for item in decode_accessor(document, binary, primitive["indices"])]
            faces = []
            for offset in range(0, len(indices), 3):
                face = indices[offset : offset + 3]
                chart_id = triangle_chart(*(positions[i] for i in face), *(normals[i] for i in face))
                faces.append((face, chart_id))
                chart_faces[chart_id] += 1
                for index in face:
                    px, py = projected(chart_id, positions[index])
                    extent = projected_extents[chart_id]
                    extent[0] = min(extent[0], px)
                    extent[1] = min(extent[1], py)
                    extent[2] = max(extent[2], px)
                    extent[3] = max(extent[3], py)
            triangles_by_primitive.append((primitive, positions, faces))

    uv_to_pixel = {}
    for chart in CHARTS:
        cid = chart["id"]
        extent = projected_extents[cid]
        if chart_faces[cid] == 0:
            uv_to_pixel[cid] = lambda point: (0.5, 0.5)
            continue
        x0, y0, width, height = panel_box(cid)
        pad = 0.045
        usable_w = width - 2 * pad
        usable_h = height - 2 * pad
        span_x = max(1e-8, extent[2] - extent[0])
        span_y = max(1e-8, extent[3] - extent[1])
        scale = min(usable_w / span_x, usable_h / span_y)
        fitted_w = span_x * scale
        fitted_h = span_y * scale
        offset_x = x0 + pad + (usable_w - fitted_w) * 0.5
        offset_y = y0 + pad + (usable_h - fitted_h) * 0.5

        def make_mapper(cid=cid, extent=tuple(extent), scale=scale, offset_x=offset_x, offset_y=offset_y):
            def mapper(point):
                px, py = projected(cid, point)
                return offset_x + (px - extent[0]) * scale, offset_y + (py - extent[1]) * scale
            return mapper
        uv_to_pixel[cid] = make_mapper()

    atlas_triangles = [[] for _ in CHARTS]
    for primitive, positions, faces in triangles_by_primitive:
        source_attributes = dict(primitive["attributes"])
        new_vertex_order = []
        new_indices = []
        uv_values = []
        vertex_by_chart = {}
        for face, chart_id in faces:
            for old_index in face:
                key = (old_index, chart_id)
                if key not in vertex_by_chart:
                    vertex_by_chart[key] = len(new_vertex_order)
                    new_vertex_order.append(old_index)
                    uv_values.append(uv_to_pixel[chart_id](positions[old_index]))
                new_indices.append(vertex_by_chart[key])
            atlas_triangles[chart_id].append([uv_to_pixel[chart_id](positions[i]) for i in face])

        for semantic, accessor_index in source_attributes.items():
            old_accessor = document["accessors"][accessor_index]
            items = accessor_item_bytes(document, binary, accessor_index)
            new_payload = b"".join(items[index] for index in new_vertex_order)
            primitive["attributes"][semantic] = append_accessor(
                document, old_accessor, new_payload, 34962, len(new_vertex_order)
            )

        for target in primitive.get("targets", []):
            for semantic, accessor_index in list(target.items()):
                target[semantic] = append_sparse_duplicate_accessor(document, binary, accessor_index, new_vertex_order)

        uv_payload = b"".join(struct.pack("<ff", *uv) for uv in uv_values)
        uv_view = append_view(document, binary, uv_payload, 34962)
        uv_accessor = {
            "bufferView": uv_view,
            "byteOffset": 0,
            "componentType": 5126,
            "count": len(uv_values),
            "type": "VEC2",
            "min": [min(uv[axis] for uv in uv_values) for axis in range(2)],
            "max": [max(uv[axis] for uv in uv_values) for axis in range(2)],
        }
        document.setdefault("accessors", []).append(uv_accessor)
        primitive["attributes"]["TEXCOORD_5"] = len(document["accessors"]) - 1

        old_indices_accessor = document["accessors"][primitive["indices"]]
        old_component_type = old_indices_accessor["componentType"]
        max_index = max(new_indices, default=0)
        component_type = 5121 if max_index <= 255 else 5123 if max_index <= 65535 else 5125
        fmt = FORMATS[component_type][0]
        index_payload = struct.pack("<" + fmt * len(new_indices), *new_indices)
        index_view = append_view(document, binary, index_payload, 34963)
        index_accessor = {
            "bufferView": index_view,
            "byteOffset": 0,
            "componentType": component_type,
            "count": len(new_indices),
            "type": "SCALAR",
            "min": [0],
            "max": [max_index],
        }
        document.setdefault("accessors", []).append(index_accessor)
        primitive["indices"] = len(document["accessors"]) - 1

    for mesh in document.get("meshes", []):
        extras = mesh.setdefault("extras", {})
        extras["coatMaskUvLayer"] = "TEXCOORD_5"
        extras["coatMaskUvLayout"] = "Six-view coat painting atlas"
        extras["coatMaskUvCharts"] = [chart["name"] for chart in CHARTS]
    document.setdefault("asset", {}).setdefault("extras", {})["coatMaskUvLayout"] = "Six-view coat painting atlas"
    document["buffers"][0]["byteLength"] = len(binary)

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

    write_svg(svg_path, atlas_triangles, chart_faces)
    with csv_path.open("w", newline="", encoding="utf-8") as file:
        writer = csv.DictWriter(file, fieldnames=["chart", "face_count", "projection"])
        writer.writeheader()
        for chart in CHARTS:
            writer.writerow({"chart": chart["name"], "face_count": chart_faces[chart["id"]], "projection": chart["projection"]})


def write_svg(path: Path, triangles: list[list[list[tuple[float, float]]]], chart_faces: Counter) -> None:
    width, height = 1800, 1860
    margin_x, margin_y, gap_x, gap_y = 60, 120, 38, 22
    cell_w = (width - 2 * margin_x - gap_x) / 2
    cell_h = (height - 2 * margin_y - 2 * gap_y) / 3
    svg = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}">',
        '<rect width="100%" height="100%" fill="#f5f3ee"/>',
        '<style>text{font-family:Arial,sans-serif;fill:#243044}.title{font-size:34px;font-weight:700}.subtitle{font-size:18px;fill:#596779}.label{font-size:21px;font-weight:700}.small{font-size:15px;fill:#566474}</style>',
        '<text x="60" y="52" class="title">Gray Tabby — Six-View Coat UV</text>',
        '<text x="60" y="82" class="subtitle">Added layer: TEXCOORD_5 · matching panels keep the two sides separate</text>',
    ]
    for chart in CHARTS:
        cid = chart["id"]
        col, row = cid % 2, cid // 2
        x = margin_x + col * (cell_w + gap_x)
        y = margin_y + row * (cell_h + gap_y)
        panel_w, panel_h = cell_w, cell_h
        svg.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{panel_w:.1f}" height="{panel_h:.1f}" rx="9" fill="#fff" stroke="#b9c2cb" stroke-width="2"/>')
        svg.append(f'<rect x="{x+1:.1f}" y="{y+1:.1f}" width="{panel_w-2:.1f}" height="38" rx="8" fill="{chart["color"]}" opacity="0.68"/>')
        svg.append(f'<text x="{x+18:.1f}" y="{y+26:.1f}" class="label">{chart["name"]}</text>')
        svg.append(f'<text x="{x+panel_w-18:.1f}" y="{y+26:.1f}" class="small" text-anchor="end">{chart_faces[cid]:,} triangles</text>')
        ix, iy = x + 20, y + 54
        iw, ih = panel_w - 40, panel_h - 74
        chart_u, chart_v, chart_w, chart_h = panel_box(cid)
        svg.append(f'<rect x="{ix:.1f}" y="{iy:.1f}" width="{iw:.1f}" height="{ih:.1f}" fill="#fbfcfd" stroke="#e1e5e9"/>')
        for t in (0.25, 0.5, 0.75):
            gx, gy = ix + iw * t, iy + ih * t
            svg.append(f'<path d="M{gx:.1f},{iy:.1f}V{iy+ih:.1f} M{ix:.1f},{gy:.1f}H{ix+iw:.1f}" stroke="#edf0f3" stroke-width="1"/>')
        if not triangles[cid]:
            svg.append(f'<text x="{ix+iw/2:.1f}" y="{iy+ih/2:.1f}" class="small" text-anchor="middle">No faces in this view</text>')
        else:
            for tri in triangles[cid]:
                coords = [
                    (ix + ((u - chart_u) / chart_w) * iw,
                     iy + (1.0 - (v - chart_v) / chart_h) * ih)
                    for u, v in tri
                ]
                d = "M" + " L".join(f"{px:.2f},{py:.2f}" for px, py in coords) + " Z"
                svg.append(f'<path d="{d}" fill="{chart["color"]}" fill-opacity="0.13" stroke="#677789" stroke-opacity="0.72" stroke-width="0.55"/>')
    svg.append('<text x="60" y="1818" class="small">Orthographic view charts are easy to read; projection can overlap hidden depth layers, so inspect before fine-detail painting.</text>')
    svg.append("</svg>")
    path.write_text("\n".join(svg), encoding="utf-8")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("svg", type=Path)
    parser.add_argument("csv", type=Path)
    args = parser.parse_args()
    for path in (args.output, args.svg, args.csv):
        path.parent.mkdir(parents=True, exist_ok=True)
    build_atlas(args.input, args.output, args.svg, args.csv)


if __name__ == "__main__":
    _BINARY = bytearray()
    main()
