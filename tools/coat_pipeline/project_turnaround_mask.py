"""Project 6 orthographic Nano Banana coat sheets into 2 RGBA mask packs."""
from pathlib import Path
import json
import struct
import subprocess
import tempfile
import zlib
import numpy as np

root = Path(__file__).resolve().parents[2]
art = root / "tools/coat_lab/art"
poc = root / "docs/coat_review/_archive/nano_poc"

SIZE = 1024
QSIZE = 512
C = np.array([0.0, 0.415, 0.0], dtype=np.float32)
ORTHO_SIZE = 1.05
POS_MIN = np.array([-0.25, -0.02, -0.52], dtype=np.float32)
POS_MAX = np.array([0.25, 0.85, 0.52], dtype=np.float32)


def load_image_rgb(path: Path) -> np.ndarray:
    with tempfile.NamedTemporaryFile(suffix=".bmp", delete=False) as tmp:
        tmp_path = Path(tmp.name)
    try:
        subprocess.run(
            ["/usr/bin/sips", "-s", "format", "bmp", "-z", str(SIZE), str(SIZE), str(path), "--out", str(tmp_path)],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        data = tmp_path.read_bytes()
    finally:
        tmp_path.unlink(missing_ok=True)

    px_off = struct.unpack_from("<I", data, 10)[0]
    w, h = struct.unpack_from("<ii", data, 18)
    bpp = struct.unpack_from("<H", data, 28)[0]
    abs_h = abs(h)
    stride = ((w * bpp + 31) // 32) * 4
    ch = bpp // 8
    raw = np.frombuffer(data, dtype=np.uint8, count=stride * abs_h, offset=px_off).reshape(abs_h, stride)
    bgr = raw[:, : w * ch].reshape(abs_h, w, ch)[:, :, :3]
    rgb = bgr[:, :, ::-1]
    if h > 0:
        rgb = rgb[::-1]
    return rgb.astype(np.float32) / 255.0


def load_png_raw(path: Path) -> np.ndarray:
    d = path.read_bytes()
    pos = 8
    idat = b""
    w = h = ct = 0
    while pos < len(d):
        ln = struct.unpack_from(">I", d, pos)[0]
        tag = d[pos + 4 : pos + 8]
        chunk = d[pos + 8 : pos + 8 + ln]
        if tag == b"IHDR":
            w, h, _, ct = struct.unpack_from(">IIBB", chunk, 0)
        elif tag == b"IDAT":
            idat += chunk
        pos += 12 + ln
    raw = zlib.decompress(idat)
    ch = {0: 1, 2: 3, 6: 4}[ct]
    return np.frombuffer(raw, np.uint8).reshape(h, w * ch + 1)[:, 1:].reshape(h, w, ch)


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

source_file="res://art/masks/{source_name}"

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

    return read_acc(prim["attributes"]["POSITION"]), read_acc(prim["indices"]).ravel().reshape(-1, 3)


def smoothstep(lo: float, hi: float, x: np.ndarray) -> np.ndarray:
    t = np.clip((x - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def gaussian_blur_2d(arr: np.ndarray, sigma: float) -> np.ndarray:
    if sigma <= 0.0:
        return arr
    r = max(1, int(np.ceil(sigma * 3.0)))
    xs = np.arange(-r, r + 1, dtype=np.float32)
    k = np.exp(-0.5 * (xs / sigma) ** 2)
    k /= k.sum()

    px = np.pad(arr, ((0, 0), (r, r)), mode="edge")
    hx = np.zeros_like(arr, dtype=np.float32)
    for i, w in enumerate(k):
        hx += px[:, i : i + arr.shape[1]] * w

    py = np.pad(hx, ((r, r), (0, 0)), mode="edge")
    out = np.zeros_like(arr, dtype=np.float32)
    for i, w in enumerate(k):
        out += py[i : i + arr.shape[0], :] * w
    return out


def border_flood_fg(q: np.ndarray, bg_thresh: float = 0.965) -> np.ndarray:
    is_white = q.min(axis=2) >= bg_thresh
    bg = np.zeros((QSIZE, QSIZE), dtype=bool)
    bg[0, :] = is_white[0, :]
    bg[-1, :] = is_white[-1, :]
    bg[:, 0] = is_white[:, 0]
    bg[:, -1] = is_white[:, -1]
    for _ in range(8):
        prev = int(bg.sum())
        for y in range(1, QSIZE):
            bg[y] |= bg[y - 1] & is_white[y]
        for y in range(QSIZE - 2, -1, -1):
            bg[y] |= bg[y + 1] & is_white[y]
        for x in range(1, QSIZE):
            bg[:, x] |= bg[:, x - 1] & is_white[:, x]
        for x in range(QSIZE - 2, -1, -1):
            bg[:, x] |= bg[:, x + 1] & is_white[:, x]
        if int(bg.sum()) == prev:
            break
    return ~bg


def morph_open(m: np.ndarray, r: int = 2) -> np.ndarray:
    e = m.copy()
    for _ in range(r):
        n = e.copy()
        n[1:] &= e[:-1]
        n[:-1] &= e[1:]
        n[:, 1:] &= e[:, :-1]
        n[:, :-1] &= e[:, 1:]
        e = n
    d = e.copy()
    for _ in range(r):
        n = d.copy()
        n[1:] |= d[:-1]
        n[:-1] |= d[1:]
        n[:, 1:] |= d[:, :-1]
        n[:, :-1] |= d[:, 1:]
        d = n
    return d


def mask_bbox(m: np.ndarray):
    ys, xs = np.nonzero(m)
    if len(xs) == 0:
        return 0, 0, QSIZE - 1, QSIZE - 1
    return int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())


def silhouette_dist(fg: np.ndarray, max_d: int = 10) -> np.ndarray:
    cur = fg.copy()
    dist = np.zeros_like(fg, dtype=np.float32)
    for _ in range(max_d):
        nxt = cur.copy()
        nxt[1:] &= cur[:-1]
        nxt[:-1] &= cur[1:]
        nxt[:, 1:] &= cur[:, :-1]
        nxt[:, :-1] &= cur[:, 1:]
        cur = nxt
        dist += cur.astype(np.float32)
    return dist


def strip_and_dilate_rgb(rgb: np.ndarray, fg: np.ndarray, erode_px: int = 2, dilate_px: int = 10):
    core = fg.copy()
    for _ in range(erode_px):
        nxt = core.copy()
        nxt[1:] &= core[:-1]
        nxt[:-1] &= core[1:]
        nxt[:, 1:] &= core[:, :-1]
        nxt[:, :-1] &= core[:, 1:]
        core = nxt

    out = rgb.copy()
    filled = core.copy()
    offsets = [
        (-1, 0, 1.0), (1, 0, 1.0), (0, -1, 1.0), (0, 1, 1.0),
        (-1, -1, 0.7), (-1, 1, 0.7), (1, -1, 0.7), (1, 1, 0.7),
    ]
    for _ in range(dilate_px):
        acc = np.zeros_like(out)
        wt = np.zeros((QSIZE, QSIZE), dtype=np.float32)
        for dy, dx, w in offsets:
            f_shift = np.roll(np.roll(filled, dy, axis=0), dx, axis=1)
            v_shift = np.roll(np.roll(out, dy, axis=0), dx, axis=1)
            if dy == 1:
                f_shift[0, :] = False
            elif dy == -1:
                f_shift[-1, :] = False
            if dx == 1:
                f_shift[:, 0] = False
            elif dx == -1:
                f_shift[:, -1] = False
            acc += v_shift * (f_shift * w)[:, :, None]
            wt += f_shift * w
        new_px = ~filled & (wt > 0)
        if not new_px.any():
            break
        out[new_px] = acc[new_px] / wt[new_px][:, None]
        filled |= new_px
    return out, core


def align_quad_bbox(clay_fg: np.ndarray, sheet_fg: np.ndarray):
    cb = mask_bbox(clay_fg)
    sb = mask_bbox(sheet_fg)
    c_ds = clay_fg[::2, ::2]
    s_ds = sheet_fg[::2, ::2]
    h2, w2 = c_ds.shape
    yy, xx = np.mgrid[0:h2, 0:w2]
    cb2 = (cb[0] * 0.5, cb[1] * 0.5, cb[2] * 0.5, cb[3] * 0.5)
    cw = max(1.0, cb2[2] - cb2[0])
    ch = max(1.0, cb2[3] - cb2[1])

    best_iou = -1.0
    best_dx = 0
    best_dy = 0
    for dx in range(-3, 4):
        for dy in range(-3, 4):
            sb2 = ((sb[0] + dx) * 0.5, (sb[1] + dy) * 0.5, (sb[2] + dx) * 0.5, (sb[3] + dy) * 0.5)
            tx = np.clip(np.rint((xx - cb2[0]) / cw * (sb2[2] - sb2[0]) + sb2[0]).astype(int), 0, w2 - 1)
            ty = np.clip(np.rint((yy - cb2[1]) / ch * (sb2[3] - sb2[1]) + sb2[1]).astype(int), 0, h2 - 1)
            al = s_ds[ty, tx]
            inter = int((al & c_ds).sum())
            union = int((al | c_ds).sum())
            iou = inter / max(1, union)
            if iou > best_iou:
                best_iou = iou
                best_dx, best_dy = dx, dy
    return (sb[0] + best_dx, sb[1] + best_dy, sb[2] + best_dx, sb[3] + best_dy), best_iou


def sample_bilinear(arr: np.ndarray, fx: np.ndarray, fy: np.ndarray) -> np.ndarray:
    x0 = np.clip(np.floor(fx).astype(int), 0, QSIZE - 1)
    y0 = np.clip(np.floor(fy).astype(int), 0, QSIZE - 1)
    x1 = np.minimum(x0 + 1, QSIZE - 1)
    y1 = np.minimum(y0 + 1, QSIZE - 1)
    wx = np.clip(fx - x0, 0.0, 1.0)
    wy = np.clip(fy - y0, 0.0, 1.0)
    if arr.ndim == 3:
        wx = wx[:, None]
        wy = wy[:, None]
    return (
        arr[y0, x0] * (1.0 - wx) * (1.0 - wy)
        + arr[y0, x1] * wx * (1.0 - wy)
        + arr[y1, x0] * (1.0 - wx) * wy
        + arr[y1, x1] * wx * wy
    )


def raster_depth(pos: np.ndarray, indices: np.ndarray, R: np.ndarray, U: np.ndarray, F: np.ndarray) -> np.ndarray:
    zbuf = np.full((QSIZE, QSIZE), -1e9, dtype=np.float32)
    rel = pos - C
    sx = (rel @ R / ORTHO_SIZE + 0.5) * QSIZE - 0.5
    sy = (0.5 - rel @ U / ORTHO_SIZE) * QSIZE - 0.5
    sz = rel @ F

    for i0, i1, i2 in indices:
        a, b, c = (sx[i0], sy[i0]), (sx[i1], sy[i1]), (sx[i2], sy[i2])
        lo_x = max(0, int(np.ceil(min(a[0], b[0], c[0]))))
        hi_x = min(QSIZE - 1, int(np.floor(max(a[0], b[0], c[0]))))
        lo_y = max(0, int(np.ceil(min(a[1], b[1], c[1]))))
        hi_y = min(QSIZE - 1, int(np.floor(max(a[1], b[1], c[1]))))
        if hi_x < lo_x or hi_y < lo_y:
            continue
        yy, xx = np.ogrid[lo_y : hi_y + 1, lo_x : hi_x + 1]
        dx, dy = xx - a[0], yy - a[1]
        bx, by = b[0] - a[0], b[1] - a[1]
        cx, cy = c[0] - a[0], c[1] - a[1]
        det = bx * cy - by * cx
        if abs(det) < 1e-6:
            continue
        j = (dx * cy - dy * cx) / det
        k = (dy * bx - dx * by) / det
        y, x = np.nonzero((j >= 0) & (k >= 0) & (j + k <= 1))
        if len(y) == 0:
            continue
        w0 = 1.0 - j[y, x] - k[y, x]
        d = w0 * sz[i0] + j[y, x] * sz[i1] + k[y, x] * sz[i2]
        py, px = y + lo_y, x + lo_x
        zbuf[py, px] = np.maximum(zbuf[py, px], d)
    return zbuf


def inpaint_3d_nn(vals: np.ndarray, conf: np.ndarray, Pv: np.ndarray) -> np.ndarray:
    out = vals.copy()
    miss_idx = np.flatnonzero(~conf)
    conf_idx = np.flatnonzero(conf)
    if len(miss_idx) == 0 or len(conf_idx) == 0:
        return out
    stride = max(1, len(conf_idx) // 4000)
    c_sub = conf_idx[::stride]
    Pc = Pv[c_sub]
    Vc = vals[c_sub]
    xc_sign = Pc[:, 0] >= 0.0

    for i0 in range(0, len(miss_idx), 1024):
        qi = miss_idx[i0 : i0 + 1024]
        Pq = Pv[qi]
        xq_sign = Pq[:, 0] >= 0.0
        d2 = np.sum((Pq[:, None, :] - Pc[None, :, :]) ** 2, axis=2)
        d2 += (xq_sign[:, None] != xc_sign[None, :]).astype(np.float32) * 0.0225
        nn3 = np.argpartition(d2, 3, axis=1)[:, :3]
        nd = np.take_along_axis(d2, nn3, axis=1)
        w = 1.0 / np.maximum(nd, 1e-8)
        out[qi] = np.sum(Vc[nn3] * w, axis=1) / np.sum(w, axis=1)
    return out


def diffuse_inpaint(grid: np.ndarray, confident: np.ndarray, target_mask: np.ndarray, iters: int = 18) -> np.ndarray:
    out = grid.copy()
    filled = confident.copy()
    offsets = [
        (-1, 0, 1.0), (1, 0, 1.0), (0, -1, 1.0), (0, 1, 1.0),
        (-1, -1, 0.7), (-1, 1, 0.7), (1, -1, 0.7), (1, 1, 0.7),
    ]
    for _ in range(iters):
        acc = np.zeros_like(out)
        wt = np.zeros_like(out)
        for dy, dx, w in offsets:
            f_shift = np.roll(np.roll(filled, dy, axis=0), dx, axis=1)
            v_shift = np.roll(np.roll(out, dy, axis=0), dx, axis=1)
            if dy == 1:
                f_shift[0, :] = False
            elif dy == -1:
                f_shift[-1, :] = False
            if dx == 1:
                f_shift[:, 0] = False
            elif dx == -1:
                f_shift[:, -1] = False
            acc += v_shift * (f_shift * w)
            wt += f_shift * w
        new_px = target_mask & ~filled & (wt > 0)
        if not new_px.any():
            break
        out[new_px] = acc[new_px] / wt[new_px]
        filled |= new_px
    return out


def dilate_float(grid: np.ndarray, valid: np.ndarray, rings: int = 8) -> np.ndarray:
    return diffuse_inpaint(grid, valid, np.ones_like(valid, dtype=bool), iters=rings)


def main():
    import sys
    from bake_breed_masks import clean_mask_uv
    calico_only = "--calico-only" in sys.argv
    clay = load_image_rgb(poc / "clay_turnaround.png")
    if calico_only:
        sheets = {"calico": load_image_rgb(poc / "nano_calico.png")}
    else:
        sheets = {
            "tabby": load_image_rgb(poc / "nano_tiger_tabby.png"),
            "calico": load_image_rgb(poc / "nano_calico.png"),
            "classic": load_image_rgb(poc / "nano_classic_swirl.png"),
            "spotted": load_image_rgb(poc / "nano_spotted.png"),
            "mantle": load_image_rgb(poc / "nano_mantle.png"),
            "tortie": load_image_rgb(poc / "nano_tortie.png"),
        }

    pos_glb, indices = read_glb(art / "mesh/tabby.glb")
    hi = load_png_raw(art / "rest/rest_pos_hi.png")
    lo = load_png_raw(art / "rest/rest_pos_lo.png")
    nrm_u8 = load_png_raw(art / "rest/rest_norm.png")[:, :, :3]
    regions_0 = load_png_raw(art / "regions/regions_0.png")
    if hi.shape[0] == 2048:
        hi = hi[::2, ::2]
        lo = lo[::2, ::2]
        nrm_u8 = nrm_u8[::2, ::2]
    if regions_0.shape[0] == 2048:
        regions_0 = regions_0[::2, ::2]
    ear_in = ((regions_0[:, :, 2].astype(np.float32) + regions_0[:, :, 3].astype(np.float32)) / 255.0) > 0.05
    orig_tabby = load_png_raw(art / "masks/nano_masks_2.png")[:, :, 3]

    p_norm = (hi.astype(np.float32) * 256.0 + lo.astype(np.float32)) / 65535.0
    P = POS_MIN + p_norm * (POS_MAX - POS_MIN)
    N = nrm_u8.astype(np.float32) / 255.0 * 2.0 - 1.0
    N = N / np.maximum(1e-6, np.linalg.norm(N, axis=2, keepdims=True))
    valid = (hi.sum(axis=2) + lo.sum(axis=2)) > 0

    quads = [
        (0, 0, np.array([0, 0, -1], np.float32), np.array([0, 1, 0], np.float32), np.array([1, 0, 0], np.float32), True),
        (0, 1, np.array([1, 0, 0], np.float32), np.array([0, 1, 0], np.float32), np.array([0, 0, 1], np.float32), False),
        (1, 0, np.array([-1, 0, 0], np.float32), np.array([0, 0, 1], np.float32), np.array([0, 1, 0], np.float32), False),
        (1, 1, np.array([-1, 0, 0], np.float32), np.array([0, 1, 0], np.float32), np.array([0, 0, -1], np.float32), False),
    ]

    Pv = P[valid]
    Nv = N[valid]
    n_v = len(Pv)

    keys = ["cal_cov", "cal_dark"] if calico_only else ["tabby", "cal_cov", "cal_dark", "classic", "spotted", "mantle", "tortie"]
    acc = {k: np.zeros(n_v, dtype=np.float32) for k in keys}
    w_acc = {k: np.zeros(n_v, dtype=np.float32) for k in keys}
    tail_blend_all = smoothstep(0.23, 0.29, -Pv[:, 2]) * smoothstep(0.34, 0.42, Pv[:, 1])

    luma_w = np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)

    for qi, (qy, qx, R, U, F, is_side) in enumerate(quads):
        y0, y1 = qy * QSIZE, (qy + 1) * QSIZE
        x0, x1 = qx * QSIZE, (qx + 1) * QSIZE
        cq = clay[y0:y1, x0:x1]
        clay_fg = morph_open(border_flood_fg(cq, 0.985), 2)
        cb = mask_bbox(clay_fg)
        clay_rgb_d, _ = strip_and_dilate_rgb(cq, clay_fg, erode_px=1, dilate_px=10)
        clay_lum_q = np.clip(gaussian_blur_2d(clay_rgb_d @ luma_w, 1.5), 0.50, 1.0)
        clay_d_sil = silhouette_dist(clay_fg, max_d=10)

        zbuf = raster_depth(pos_glb, indices, R, U, F)
        P_eval = Pv.copy()
        N_eval = Nv.copy()
        if is_side:
            P_eval[:, 0] = np.abs(P_eval[:, 0])
            N_eval[:, 0] = np.abs(N_eval[:, 0])

        ndf = np.sum(N_eval * F, axis=1)
        rel = P_eval - C
        u = rel @ R / ORTHO_SIZE + 0.5
        v = 0.5 - rel @ U / ORTHO_SIZE
        depth = rel @ F

        ix = np.clip(np.rint(u * QSIZE - 0.5).astype(int), 0, QSIZE - 1)
        iy = np.clip(np.rint(v * QSIZE - 0.5).astype(int), 0, QSIZE - 1)
        vis = (ndf > 0.03) & (u >= 0) & (u <= 1) & (v >= 0) & (v <= 1) & (depth >= zbuf[iy, ix] - 0.016)
        fx_base = u[vis] * QSIZE - 0.5
        fy_base = v[vis] * QSIZE - 0.5

        clay_lum_v = sample_bilinear(clay_lum_q, fx_base, fy_base)
        sil_w = 0.04 + 0.96 * smoothstep(1.0, 5.0, sample_bilinear(clay_d_sil, fx_base, fy_base))

        def sample_sheet_rgb(rgb_q, fg_q, target_b):
            tx = (fx_base - cb[0]) / max(1, cb[2] - cb[0]) * (target_b[2] - target_b[0]) + target_b[0]
            ty = (fy_base - cb[1]) / max(1, cb[3] - cb[1]) * (target_b[3] - target_b[1]) + target_b[1]
            return sample_bilinear(rgb_q, tx, ty), sample_bilinear(fg_q.astype(np.float32), tx, ty) > 0.5

        wt_20 = np.exp((ndf[vis] - 1.0) * 20.0) * sil_w

        # 1. Tabby, Classic, Spotted (grayscale stripe masks, clay de-lit)
        for name in (() if calico_only else ("tabby", "classic", "spotted")):
            sq = sheets[name][y0:y1, x0:x1]
            s_fg = morph_open(border_flood_fg(sq, 0.965), 2)
            sb, s_iou = align_quad_bbox(clay_fg, s_fg)
            sq_d, _ = strip_and_dilate_rgb(sq, s_fg, erode_px=2, dilate_px=10)
            rgb_s, fg_s = sample_sheet_rgb(sq_d, s_fg, sb)
            lum_s = (rgb_s @ luma_w) / np.clip(clay_lum_v, 0.50, 1.0)
            mid = float(np.clip(np.percentile(lum_s[fg_s], 72), 0.55, 0.92)) if fg_s.any() else 0.72
            val = smoothstep(mid * 0.80, mid * 0.36, lum_s)
            wt = wt_20 * fg_s
            acc[name][vis] += val * wt
            w_acc[name][vis] += wt
            if qi == 0:
                print(f"  {name:8s} Q{qi} IoU={s_iou:.3f} mid={mid:.3f}")

        # 2. Calico (patch coverage + dark mix, clay de-lit)
        kq = sheets["calico"][y0:y1, x0:x1]
        k_fg = morph_open(border_flood_fg(kq, 0.965), 2)
        kb, k_iou = align_quad_bbox(clay_fg, k_fg)
        kq_d, _ = strip_and_dilate_rgb(kq, k_fg, erode_px=1, dilate_px=10)
        rgb_k, fg_k = sample_sheet_rgb(kq_d, k_fg, kb)
        albedo_k = np.clip(rgb_k / np.clip(clay_lum_v[:, None], 0.52, 1.0), 0.0, 1.2)
        k_lum = albedo_k @ luma_w
        k_warm = np.clip(albedo_k[:, 0] - albedo_k[:, 2], 0.0, 1.0)
        sc = np.clip(np.maximum(smoothstep(0.68, 0.38, k_lum), smoothstep(0.24, 0.40, k_warm)), 0.0, 1.0)
        darkness = np.clip((0.62 - k_lum) / 0.42, 0.0, 1.0)
        warmth = np.clip(k_warm * 1.5, 0.0, 1.0)
        sd = smoothstep(0.30, 0.70, darkness / np.maximum(darkness + warmth, 1e-4))
        if is_side:
            fg_tail_ok = fg_k | (tail_blend_all[vis] > 0.08)
            wt_k = wt_20 * fg_tail_ok
            wt_k = wt_k * ~((Pv[vis, 0] < -0.01) & (Pv[vis, 1] > 0.42) & (Pv[vis, 2] > 0.10))
        else:
            wt_k = wt_20 * fg_k * (1.0 - tail_blend_all[vis])
        acc["cal_cov"][vis] += sc * wt_k
        w_acc["cal_cov"][vis] += wt_k
        acc["cal_dark"][vis] += sd * sc * wt_k
        w_acc["cal_dark"][vis] += sc * wt_k

        if calico_only:
            print(f"Q{qi} IoUs -> calico={k_iou:.3f}")
            continue

        # 3. Mantle (white spotting coverage, clay de-lit, no leg/chin hacks)
        mq = sheets["mantle"][y0:y1, x0:x1]
        m_fg = morph_open(border_flood_fg(mq, 0.965), 2)
        mb, m_iou = align_quad_bbox(clay_fg, m_fg)
        mq_d, _ = strip_and_dilate_rgb(mq, m_fg, erode_px=1, dilate_px=10)
        rgb_m, fg_m = sample_sheet_rgb(mq_d, m_fg, mb)
        albedo_m = (rgb_m @ luma_w) / np.clip(clay_lum_v, 0.50, 1.0)
        sm = smoothstep(0.38, 0.64, albedo_m)
        wt_m = wt_20 * fg_m
        acc["mantle"][vis] += sm * wt_m
        w_acc["mantle"][vis] += wt_m

        # 4. Tortie (orange vs dark brindle, clay de-lit)
        tq = sheets["tortie"][y0:y1, x0:x1]
        t_fg = morph_open(border_flood_fg(tq, 0.965), 2)
        tb, t_iou = align_quad_bbox(clay_fg, t_fg)
        tq_d, _ = strip_and_dilate_rgb(tq, t_fg, erode_px=1, dilate_px=10)
        rgb_t, fg_t = sample_sheet_rgb(tq_d, t_fg, tb)
        albedo_t = np.clip(rgb_t / np.clip(clay_lum_v[:, None], 0.52, 1.0), 0.0, 1.2)
        t_lum = albedo_t @ luma_w
        t_warm = np.clip((albedo_t[:, 0] - albedo_t[:, 2]) * 1.5, 0.0, 1.0)
        t_dark = np.clip((0.62 - t_lum) / 0.42, 0.0, 1.0)
        st = smoothstep(0.30, 0.70, t_warm / np.maximum(t_warm + t_dark, 1e-4))
        wt_t = wt_20 * fg_t
        if is_side:
            wt_t = wt_t * ~((Pv[vis, 0] < -0.01) & (Pv[vis, 1] > 0.42) & (Pv[vis, 2] > 0.10))
        acc["tortie"][vis] += st * wt_t
        w_acc["tortie"][vis] += wt_t

        print(f"Q{qi} IoUs -> calico={k_iou:.3f}, mantle={m_iou:.3f}, tortie={t_iou:.3f}")

    ear_in_v = ear_in[valid]
    Pe = Pv[ear_in_v]
    ear_collar = ear_in_v.copy()
    cand = (~ear_in_v) & (np.abs(Pv[:, 0]) > 0.045) & (Pv[:, 1] > 0.63) & (Pv[:, 2] > 0.16) & (Pv[:, 2] < 0.43)
    if cand.any() and len(Pe) > 0:
        Pc = Pv[cand]
        Pe_sub = Pe[::4]
        d2_min = np.full(len(Pc), 1e9, dtype=np.float32)
        for i0 in range(0, len(Pc), 4096):
            diff = Pc[i0:i0 + 4096, None, :] - Pe_sub[None, :, :]
            d2_min[i0:i0 + 4096] = (diff * diff).sum(axis=2).min(axis=1)
        cand_idx = np.flatnonzero(cand)
        ear_collar[cand_idx[d2_min < (0.022 * 0.022)]] = True
    for ck in ("cal_cov", "cal_dark"):
        if ck in w_acc:
            w_acc[ck][ear_collar] = 0.0

    # Normalize & 3D nearest-neighbor inpaint occluded texels
    for k in keys:
        thresh = 1e-5 if k == "cal_dark" else 1e-4
        nz = w_acc[k] >= thresh
        acc[k][nz] /= w_acc[k][nz]
        print(f"  {k:8s}: {100.0 * nz.mean():.1f}% confident -> 3D inpainting {int((~nz).sum())} texels")
        acc[k] = inpaint_3d_nn(acc[k], nz, Pv)

    # Suppress stray anatomical ink (eyeball rim, nose, mouth) on grayscale pattern masks
    ax = np.abs(Pv[:, 0])
    d_eye = np.linalg.norm(np.column_stack([ax, Pv[:, 1], Pv[:, 2]]) - np.array([0.07013, 0.60120, 0.39955], np.float32), axis=1) - 0.06388
    eye_clean = smoothstep(0.008, 0.016, d_eye)
    nm_x = smoothstep(0.026, 0.036, ax)
    nm_y = 1.0 - smoothstep(0.502, 0.512, Pv[:, 1]) * (1.0 - smoothstep(0.568, 0.578, Pv[:, 1]))
    nm_z = 1.0 - smoothstep(0.470, 0.480, Pv[:, 2])
    nm_clean = np.maximum(nm_x, np.maximum(nm_y, nm_z))
    anat_clean = eye_clean * nm_clean
    for name in (() if calico_only else ("tabby", "classic", "spotted")):
        acc[name] *= anat_clean

    def prep_channel(key: str, sharpen=None, sigma: float = 0.0) -> np.ndarray:
        g = np.zeros((SIZE, SIZE), dtype=np.float32)
        g[valid] = smoothstep(sharpen[0], sharpen[1], acc[key]) if sharpen else acc[key]
        g = dilate_float(g, valid, rings=8)
        if sigma > 0.0:
            g = gaussian_blur_2d(g, sigma)
        return g

    g_cal_cov = clean_mask_uv(
        prep_channel("cal_cov", (0.18, 0.82), sigma=0.0),
        valid, open_r=1, close_r=2, smooth_sigma=0.85
    )
    g_cal_dark = clean_mask_uv(
        prep_channel("cal_dark", (0.25, 0.75), sigma=0.0),
        valid, open_r=0, close_r=1, smooth_sigma=0.65
    )

    if calico_only:
        pack1 = load_png_raw(art / "masks/nano_masks.png").copy()
        pack1[:, :, 1] = np.rint(np.clip(g_cal_cov, 0.0, 1.0) * 255.0).astype(np.uint8)
        pack1[:, :, 2] = np.rint(np.clip(g_cal_dark, 0.0, 1.0) * 255.0).astype(np.uint8)
        write_png_rgba8(art / "masks/nano_masks.png", pack1)
        write_import(art / "masks/nano_masks.png.import", "nano_masks.png")
        print("Updated calico channels in", art / "masks/nano_masks.png")
        return

    g_tabby = prep_channel("tabby", (0.06, 0.92), sigma=0.0)
    g_classic = prep_channel("classic", (0.06, 0.92), sigma=0.0)

    g_spotted = prep_channel("spotted", (0.06, 0.92), sigma=0.0)
    g_mantle = prep_channel("mantle", (0.18, 0.82), sigma=0.0)
    g_tortie = prep_channel("tortie", (0.18, 0.82), sigma=0.0)

    pack1 = np.zeros((SIZE, SIZE, 4), dtype=np.uint8)
    pack1[:, :, 0] = np.rint(np.clip(g_tabby, 0.0, 1.0) * 255.0).astype(np.uint8)
    pack1[:, :, 1] = np.rint(np.clip(g_cal_cov, 0.0, 1.0) * 255.0).astype(np.uint8)
    pack1[:, :, 2] = np.rint(np.clip(g_cal_dark, 0.0, 1.0) * 255.0).astype(np.uint8)
    pack1[:, :, 3] = np.rint(np.clip(g_classic, 0.0, 1.0) * 255.0).astype(np.uint8)
    write_png_rgba8(art / "masks/nano_masks.png", pack1)
    write_import(art / "masks/nano_masks.png.import", "nano_masks.png")

    pack2 = np.zeros((SIZE, SIZE, 4), dtype=np.uint8)
    pack2[:, :, 0] = np.rint(np.clip(g_spotted, 0.0, 1.0) * 255.0).astype(np.uint8)
    pack2[:, :, 1] = np.rint(np.clip(g_mantle, 0.0, 1.0) * 255.0).astype(np.uint8)
    pack2[:, :, 2] = np.rint(np.clip(g_tortie, 0.0, 1.0) * 255.0).astype(np.uint8)
    pack2[:, :, 3] = orig_tabby
    write_png_rgba8(art / "masks/nano_masks_2.png", pack2)
    write_import(art / "masks/nano_masks_2.png.import", "nano_masks_2.png")
    print("Wrote", art / "masks/nano_masks.png", "and", art / "masks/nano_masks_2.png")


if __name__ == "__main__":
    main()
