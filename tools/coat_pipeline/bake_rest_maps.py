"""Bake 16-bit rest-space position and normal maps from tabby.glb."""
from pathlib import Path
import json
import struct
import zlib
import numpy as np

root = Path(__file__).resolve().parents[2]
art = root / "tools/coat_lab/art"
glb_path = art / "mesh/tabby.glb"

SIZE = 2048
POS_MIN = np.array([-0.25, -0.02, -0.52], dtype=np.float32)
POS_MAX = np.array([0.25, 0.85, 0.52], dtype=np.float32)


def read_glb(path: Path):
    data = path.read_bytes()
    clen, _ = struct.unpack_from("<II", data, 12)
    gltf = json.loads(data[20 : 20 + clen])
    bin_off = 20 + clen + 8
    prim = gltf["meshes"][0]["primitives"][0]

    def read_acc(idx: int):
        acc = gltf["accessors"][idx]
        bv = gltf["bufferViews"][acc["bufferView"]]
        off = bin_off + bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
        dt = {5126: np.float32, 5123: np.uint16, 5125: np.uint32}[acc["componentType"]]
        cnt = {"SCALAR": 1, "VEC2": 2, "VEC3": 3}[acc["type"]]
        return np.frombuffer(data, dtype=dt, count=acc["count"] * cnt, offset=off).reshape(-1, cnt)

    pos = read_acc(prim["attributes"]["POSITION"])
    nrm = read_acc(prim["attributes"]["NORMAL"])
    uv = read_acc(prim["attributes"]["TEXCOORD_0"])
    indices = read_acc(prim["indices"]).ravel().reshape(-1, 3)
    return pos, nrm, uv, indices


def write_png_rgb8(path: Path, arr: np.ndarray):
    h, w, c = arr.shape
    assert c == 3 and arr.dtype == np.uint8
    raw = b"".join(b"\0" + row.tobytes() for row in arr)

    def chunk(tag: bytes, payload: bytes) -> bytes:
        return struct.pack(">I", len(payload)) + tag + payload + struct.pack(">I", zlib.crc32(tag + payload))

    hdr = struct.pack(">2I5B", w, h, 8, 2, 0, 0, 0)
    path.write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", hdr) + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b""))


def write_png_rgba8(path: Path, arr: np.ndarray):
    h, w, c = arr.shape
    assert c == 4 and arr.dtype == np.uint8
    raw = b"".join(b"\0" + row.tobytes() for row in arr)

    def chunk(tag: bytes, payload: bytes) -> bytes:
        return struct.pack(">I", len(payload)) + tag + payload + struct.pack(">I", zlib.crc32(tag + payload))

    hdr = struct.pack(">2I5B", w, h, 8, 6, 0, 0, 0)
    path.write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", hdr) + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b""))


def write_import(path: Path, source_name: str):
    content = f"""[remap]

importer="texture"
type="CompressedTexture2D"
path=""

[deps]

source_file="res://art/rest/{source_name}"

[params]

compress/mode=0
compress/high_quality=false
compress/lossy_quality=0.7
compress/uastc_level=0
compress/rdo_quality_loss=0.0
compress/hdr_compression=1
compress/normal_map=0
compress/channel_pack=0
mipmaps/generate=false
mipmaps/limit=-1
roughness/mode=0
roughness/src_normal=""
process/channel_remap/red=0
process/channel_remap/green=1
process/channel_remap/blue=2
process/channel_remap/alpha=3
process/fix_alpha_border=false
process/premult_alpha=false
process/normal_map_invert_y=false
process/hdr_as_srgb=false
process/hdr_clamp_exposure=false
process/size_limit=0
detect_3d/compress_to=0
"""
    path.write_text(content)


def main():
    pos, nrm, uv, indices = read_glb(glb_path)

    # Identify 6 disconnected 3D whisker shells via union-find over rounded vertex positions
    keys = [tuple(np.round(p, 4)) for p in pos]
    k2id = {}
    vid = []
    for k in keys:
        if k not in k2id:
            k2id[k] = len(k2id)
        vid.append(k2id[k])
    parent = list(range(len(k2id)))

    def find(x: int) -> int:
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    for a, b, c in indices:
        ra, rb, rc = find(vid[a]), find(vid[b]), find(vid[c])
        parent[rb] = ra
        parent[rc] = ra

    comps = {}
    for i, v in enumerate(vid):
        comps.setdefault(find(v), []).append(i)

    is_whisker = np.zeros(len(pos), dtype=np.float32)
    whisker_shells = 0
    for vs in comps.values():
        if 30 <= len(vs) <= 80:
            ps = pos[vs]
            if np.abs(ps[:, 0]).max() > 0.15 and ps[:, 1].min() >= 0.44 and ps[:, 1].max() <= 0.59:
                is_whisker[vs] = 1.0
                whisker_shells += 1
    print(f"Found {whisker_shells} whisker shells ({int(is_whisker.sum())} verts)")

    tri = np.full((SIZE, SIZE), -1, dtype=np.int32)
    bary = np.zeros((SIZE, SIZE, 3), dtype=np.float32)

    for ti, (i0, i1, i2) in enumerate(indices):
        a = uv[i0] * SIZE - 0.5
        b = uv[i1] * SIZE - 0.5
        c = uv[i2] * SIZE - 0.5
        lo = np.maximum(0, np.ceil(np.min([a, b, c], axis=0)).astype(int))
        hi = np.minimum(SIZE - 1, np.floor(np.max([a, b, c], axis=0)).astype(int))
        if np.any(hi < lo):
            continue
        yy, xx = np.ogrid[lo[1] : hi[1] + 1, lo[0] : hi[0] + 1]
        dx, dy = xx - a[0], yy - a[1]
        bx, by = b[0] - a[0], b[1] - a[1]
        cx, cy = c[0] - a[0], c[1] - a[1]
        det = bx * cy - by * cx
        if abs(det) < 1e-9:
            continue
        j = (dx * cy - dy * cx) / det
        k = (dy * bx - dx * by) / det
        y, x = np.nonzero((j >= 0) & (k >= 0) & (j + k <= 1))
        if len(y) == 0:
            continue
        w = np.stack([1.0 - j[y, x] - k[y, x], j[y, x], k[y, x]], axis=1)
        y += lo[1]
        x += lo[0]
        tri[y, x] = ti
        bary[y, x] = w

    valid = tri >= 0
    tri_ids = indices[tri[valid]]
    w = bary[valid]

    p_interp = sum(pos[tri_ids[:, i]] * w[:, i, None] for i in range(3))
    n_interp = sum(nrm[tri_ids[:, i]] * w[:, i, None] for i in range(3))
    n_len = np.maximum(1e-6, np.linalg.norm(n_interp, axis=1, keepdims=True))
    n_interp = n_interp / n_len
    w_interp = sum(is_whisker[tri_ids[:, i]] * w[:, i] for i in range(3))

    p_norm = np.clip((p_interp - POS_MIN) / (POS_MAX - POS_MIN), 0.0, 1.0)
    p_u16 = np.rint(p_norm * 65535.0).astype(np.uint16)
    n_u8 = np.rint(np.clip(n_interp * 0.5 + 0.5, 0.0, 1.0) * 255.0).astype(np.uint8)
    w_u8 = np.rint(np.clip(w_interp, 0.0, 1.0) * 255.0).astype(np.uint8)

    pos_grid = np.zeros((SIZE, SIZE, 3), dtype=np.uint16)
    pos_grid[valid] = p_u16
    nrm_grid = np.zeros((SIZE, SIZE, 4), dtype=np.uint8)
    nrm_grid[valid, :3] = n_u8
    nrm_grid[valid, 3] = w_u8

    # 10-ring gutter dilation on uint16 position grid (before hi/lo split) and uint8 RGBA normal+whisker grid.
    filled = valid.copy()
    flat_idx = np.arange(SIZE * SIZE, dtype=np.int32).reshape(SIZE, SIZE)
    pos_flat = pos_grid.reshape(-1, 3)
    nrm_flat = nrm_grid.reshape(-1, 4)
    for _ in range(10):
        source = np.full((SIZE, SIZE), -1, dtype=np.int32)
        for axis in (0, 1):
            for d in (-1, 1):
                take = np.roll(filled, d, axis) & ~filled
                if axis == 0:
                    take[0 if d == 1 else -1, :] = False
                else:
                    take[:, 0 if d == 1 else -1] = False
                source[take] = np.roll(flat_idx, d, axis)[take]
        dst = np.flatnonzero(source >= 0)
        src = source.flat[dst]
        pos_flat[dst] = pos_flat[src]
        nrm_flat[dst] = nrm_flat[src]
        filled.flat[dst] = True

    pos_hi = (pos_grid >> 8).astype(np.uint8)
    pos_lo = (pos_grid & 255).astype(np.uint8)

    (art / "rest").mkdir(exist_ok=True, parents=True)
    write_png_rgb8(art / "rest/rest_pos_hi.png", pos_hi)
    write_png_rgb8(art / "rest/rest_pos_lo.png", pos_lo)
    write_png_rgba8(art / "rest/rest_norm.png", nrm_grid)

    for fname in ("rest_pos_hi.png", "rest_pos_lo.png", "rest_norm.png"):
        write_import(art / "rest" / f"{fname}.import", fname)

    cov = valid.mean() * 100.0
    print(f"Baked rest maps at {SIZE}x{SIZE}: {valid.sum()} valid texels ({cov:.1f}%)")
    print(f"  pos_norm min={p_norm.min(0).round(4)} max={p_norm.max(0).round(4)}")


if __name__ == "__main__":
    main()
