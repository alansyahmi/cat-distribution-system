"""Transfer the 4096x4096 hand-painted stripe mask directly in 3D from cat_baseline_ref.glb."""
from collections import defaultdict
from pathlib import Path
import json
import struct
import subprocess
import tempfile
import numpy as np

from project_turnaround_mask import (
    POS_MAX,
    POS_MIN,
    SIZE,
    art,
    dilate_float,
    gaussian_blur_2d,
    load_png_raw,
    root,
    smoothstep,
    write_import,
    write_png_rgba8,
)


def load_baseline_glb(path: Path):
    data = path.read_bytes()
    clen, _ = struct.unpack_from("<II", data, 12)
    gltf = json.loads(data[20 : 20 + clen])
    bin_off = 20 + clen + 8

    bv0 = gltf["bufferViews"][0]
    jpg = data[bin_off + bv0.get("byteOffset", 0) : bin_off + bv0.get("byteOffset", 0) + bv0["byteLength"]]

    with tempfile.NamedTemporaryFile(suffix=".jpg", delete=False) as tf, tempfile.NamedTemporaryFile(suffix=".bmp", delete=False) as tb:
        p_jpg, p_bmp = Path(tf.name), Path(tb.name)
    try:
        p_jpg.write_bytes(jpg)
        subprocess.run(
            ["/usr/bin/sips", "-s", "format", "bmp", "-z", "2048", "2048", str(p_jpg), "--out", str(p_bmp)],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        b = p_bmp.read_bytes()
    finally:
        p_jpg.unlink(missing_ok=True)
        p_bmp.unlink(missing_ok=True)

    off = struct.unpack_from("<I", b, 10)[0]
    w, h = struct.unpack_from("<ii", b, 18)
    bpp = struct.unpack_from("<H", b, 28)[0]
    ch = bpp // 8
    stride = ((w * bpp + 31) // 32) * 4
    raw = np.frombuffer(b, dtype=np.uint8, count=stride * abs(h), offset=off).reshape(abs(h), stride)
    rgb = raw[:, : w * ch].reshape(abs(h), w, ch)[:, :, :3][:, :, ::-1]
    if h > 0:
        rgb = rgb[::-1]
    rgb_src = rgb.astype(np.float32) / 255.0

    prim = gltf["meshes"][0]["primitives"][0]

    def acc(i: int):
        a = gltf["accessors"][i]
        bv = gltf["bufferViews"][a["bufferView"]]
        o = bin_off + bv.get("byteOffset", 0) + a.get("byteOffset", 0)
        dt = {5126: np.float32, 5123: np.uint16, 5125: np.uint32}[a["componentType"]]
        cnt = {"SCALAR": 1, "VEC2": 2, "VEC3": 3}[a["type"]]
        return np.frombuffer(data, dtype=dt, count=a["count"] * cnt, offset=o).reshape(-1, cnt)

    pos = acc(prim["attributes"]["POSITION"])
    nrm = acc(prim["attributes"]["NORMAL"])
    uv = acc(prim["attributes"]["TEXCOORD_0"])
    idx = acc(prim["indices"]).ravel().reshape(-1, 3)
    return rgb_src, pos, nrm, uv, idx


def closest_bary_batch(pts: np.ndarray, a: np.ndarray, b: np.ndarray, c: np.ndarray):
    """Vectorized closest point & barycentric coords of M pts (M,3) to K tris (K,3)."""
    # pts: (M,1,3), a/b/c: (1,K,3)
    p = pts[:, None, :]
    ab = (b - a)[None, :, :]
    ac = (c - a)[None, :, :]
    ap = p - a[None, :, :]

    d1 = np.sum(ab * ap, axis=2)
    d2 = np.sum(ac * ap, axis=2)
    bp = p - b[None, :, :]
    d3 = np.sum(ab * bp, axis=2)
    d4 = np.sum(ac * bp, axis=2)
    cp = p - c[None, :, :]
    d5 = np.sum(ab * cp, axis=2)
    d6 = np.sum(ac * cp, axis=2)

    vc = d1 * d4 - d3 * d2
    vb = d5 * d2 - d1 * d6
    va = d3 * d6 - d5 * d4

    denom = np.maximum(va + vb + vc, 1e-12)
    v = vb / denom
    w = vc / denom
    u = 1.0 - v - w

    # Clamp edge/vertex regions
    r_a = (d1 <= 0.0) & (d2 <= 0.0)
    r_b = (d3 >= 0.0) & (d4 <= d3)
    r_c = (d6 >= 0.0) & (d5 <= d6)
    r_ab = (vc <= 0.0) & (d1 >= 0.0) & (d3 <= 0.0)
    r_ac = (vb <= 0.0) & (d2 >= 0.0) & (d6 <= 0.0)
    r_bc = (va <= 0.0) & ((d4 - d3) >= 0.0) & ((d5 - d6) >= 0.0)

    v_ab = np.clip(d1 / np.maximum(d1 - d3, 1e-12), 0.0, 1.0)
    w_ac = np.clip(d2 / np.maximum(d2 - d6, 1e-12), 0.0, 1.0)
    w_bc = np.clip((d4 - d3) / np.maximum((d4 - d3) + (d5 - d6), 1e-12), 0.0, 1.0)

    u = np.where(r_a, 1.0, np.where(r_b, 0.0, np.where(r_c, 0.0, np.where(r_ab, 1.0 - v_ab, np.where(r_ac, 1.0 - w_ac, np.where(r_bc, 0.0, u))))))
    v = np.where(r_a, 0.0, np.where(r_b, 1.0, np.where(r_c, 0.0, np.where(r_ab, v_ab, np.where(r_ac, 0.0, np.where(r_bc, 1.0 - w_bc, v))))))
    w = np.where(r_a, 0.0, np.where(r_b, 0.0, np.where(r_c, 1.0, np.where(r_ab, 0.0, np.where(r_ac, w_ac, np.where(r_bc, w_bc, w))))))

    closest = u[:, :, None] * a[None, :, :] + v[:, :, None] * b[None, :, :] + w[:, :, None] * c[None, :, :]
    d2_out = np.sum((p - closest) ** 2, axis=2)
    return d2_out, u, v, w


def sample_rgb_bilinear(img: np.ndarray, uv: np.ndarray) -> np.ndarray:
    h, w, _ = img.shape
    fx = np.clip(uv[:, 0], 0.0, 1.0) * (w - 1)
    fy = np.clip(uv[:, 1], 0.0, 1.0) * (h - 1)
    x0 = np.floor(fx).astype(int)
    y0 = np.floor(fy).astype(int)
    x1 = np.minimum(x0 + 1, w - 1)
    y1 = np.minimum(y0 + 1, h - 1)
    wx = (fx - x0)[:, None]
    wy = (fy - y0)[:, None]
    return (
        img[y0, x0] * (1.0 - wx) * (1.0 - wy)
        + img[y0, x1] * wx * (1.0 - wy)
        + img[y1, x0] * (1.0 - wx) * wy
        + img[y1, x1] * wx * wy
    )


def main():
    rgb_src, pos_b, nrm_b, uv_b, idx_b = load_baseline_glb(root / "assets/models/cat/cat_baseline_ref.glb")
    hi = load_png_raw(art / "rest/rest_pos_hi.png")
    lo = load_png_raw(art / "rest/rest_pos_lo.png")
    nrm_u8 = load_png_raw(art / "rest/rest_norm.png")[:, :, :3]
    reg0 = load_png_raw(art / "regions/regions_0.png")
    if hi.shape[0] == 2048:
        hi = hi[::2, ::2]
        lo = lo[::2, ::2]
        nrm_u8 = nrm_u8[::2, ::2]
    if reg0.shape[0] == 2048:
        reg0 = reg0[::2, ::2]

    p_norm = (hi.astype(np.float32) * 256.0 + lo.astype(np.float32)) / 65535.0
    P = POS_MIN + p_norm * (POS_MAX - POS_MIN)
    N = nrm_u8.astype(np.float32) / 255.0 * 2.0 - 1.0
    N = N / np.maximum(1e-6, np.linalg.norm(N, axis=2, keepdims=True))
    valid = (hi.sum(axis=2) + lo.sum(axis=2)) > 0

    Pv = P[valid]
    Nv = N[valid]
    n_v = len(Pv)

    # Spatial hash grid on baseline triangles
    cell_size = 0.028
    tri_a = pos_b[idx_b[:, 0]]
    tri_b = pos_b[idx_b[:, 1]]
    tri_c = pos_b[idx_b[:, 2]]
    tri_n = np.cross(tri_b - tri_a, tri_c - tri_a)
    tri_n /= np.maximum(np.linalg.norm(tri_n, axis=1, keepdims=True), 1e-8)

    tri_min = np.floor((np.minimum(np.minimum(tri_a, tri_b), tri_c) - POS_MIN) / cell_size).astype(int) - 1
    tri_max = np.floor((np.maximum(np.maximum(tri_a, tri_b), tri_c) - POS_MIN) / cell_size).astype(int) + 1

    grid_tris = defaultdict(list)
    for ti in range(len(idx_b)):
        x0, y0, z0 = tri_min[ti]
        x1, y1, z1 = tri_max[ti]
        for cx in range(x0, x1 + 1):
            for cy in range(y0, y1 + 1):
                for cz in range(z0, z1 + 1):
                    grid_tris[(cx, cy, cz)].append(ti)

    q_cells = np.floor((Pv - POS_MIN) / cell_size).astype(int)
    cell_queries = defaultdict(list)
    for qi in range(n_v):
        cell_queries[(int(q_cells[qi, 0]), int(q_cells[qi, 1]), int(q_cells[qi, 2]))].append(qi)

    uv_out = np.zeros((n_v, 2), dtype=np.float32)
    missed = []
    for key, q_list in cell_queries.items():
        t_list = grid_tris.get(key)
        if not t_list:
            missed.extend(q_list)
            continue
        qi_arr = np.array(q_list, dtype=np.int32)
        ti_arr = np.array(t_list, dtype=np.int32)
        d2, u, v, w = closest_bary_batch(Pv[qi_arr], tri_a[ti_arr], tri_b[ti_arr], tri_c[ti_arr])
        ndot = Nv[qi_arr] @ tri_n[ti_arr].T
        score = d2 + (ndot < -0.20).astype(np.float32) * 0.01
        best_k = np.argmin(score, axis=1)
        row_idx = np.arange(len(qi_arr))
        bt = ti_arr[best_k]
        bu = u[row_idx, best_k]
        bv = v[row_idx, best_k]
        bw = w[row_idx, best_k]
        uv_out[qi_arr] = (
            bu[:, None] * uv_b[idx_b[bt, 0]]
            + bv[:, None] * uv_b[idx_b[bt, 1]]
            + bw[:, None] * uv_b[idx_b[bt, 2]]
        )

    if missed:
        m_arr = np.array(missed, dtype=np.int32)
        for i0 in range(0, len(m_arr), 1024):
            sub = m_arr[i0 : i0 + 1024]
            d2 = np.sum((Pv[sub][:, None, :] - pos_b[None, :, :]) ** 2, axis=2)
            uv_out[sub] = uv_b[np.argmin(d2, axis=1)]

    rgb_t = sample_rgb_bilinear(rgb_src, uv_out)
    lum_v = rgb_t @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)

    L_grid = np.zeros((SIZE, SIZE), dtype=np.float32)
    L_grid[valid] = lum_v
    L_grid = dilate_float(L_grid, valid, rings=10)
    L_env_raw = gaussian_blur_2d(L_grid, 22.0)
    L_env = np.maximum(L_env_raw, 0.275)

    L_v = L_grid[valid]
    E_v = L_env[valid]
    E_raw = L_env_raw[valid]
    m_abs = smoothstep(0.245, 0.145, L_v)
    m_loc = smoothstep(0.032, 0.130, E_v - L_v)
    m_orig = np.clip(np.maximum(m_abs, m_loc), 0.0, 1.0)
    m_loc_pure = smoothstep(0.032, 0.130, E_raw - L_v)

    # Remove baked-AO shadow blob on rear/inner forelegs & under-sternum pocket while preserving front/outer stripes
    ax = np.abs(Pv[:, 0])
    ax_n = Nv[:, 0] * np.sign(Pv[:, 0])
    fl_y = 1.0 - smoothstep(0.21, 0.29, Pv[:, 1])
    fl_z = smoothstep(0.05, 0.10, Pv[:, 2]) * (1.0 - smoothstep(0.24, 0.29, Pv[:, 2]))
    w_rear = smoothstep(0.15, -0.25, Nv[:, 2])
    w_inner = smoothstep(0.10, -0.30, ax_n)
    w_under = smoothstep(-0.20, -0.55, Nv[:, 1]) * (1.0 - smoothstep(0.06, 0.12, ax))
    fl_fix = fl_y * fl_z * np.clip(np.maximum(np.maximum(w_rear, w_inner), w_under), 0.0, 1.0)
    m_stripe = m_orig * (1.0 - fl_fix) + m_loc_pure * fl_fix

    # Clean eyes, nose/mouth, and inner ears
    d_eye = np.linalg.norm(np.column_stack([ax, Pv[:, 1], Pv[:, 2]]) - np.array([0.07013, 0.60120, 0.39955], np.float32), axis=1) - 0.06388
    eye_clean = smoothstep(0.010, 0.018, d_eye)
    nm_x = smoothstep(0.026, 0.036, ax)
    nm_y = 1.0 - smoothstep(0.502, 0.512, Pv[:, 1]) * (1.0 - smoothstep(0.568, 0.578, Pv[:, 1]))
    nm_z = 1.0 - smoothstep(0.470, 0.480, Pv[:, 2])
    nm_clean = np.maximum(nm_x, np.maximum(nm_y, nm_z))
    ear_open = np.clip((reg0[valid, 2] + reg0[valid, 3]) / 255.0, 0.0, 1.0)
    m_stripe *= eye_clean * nm_clean * (1.0 - ear_open)

    print(
        f"original_tabby_mask (3D transfer, {len(missed)} fallback): "
        f"p50={np.percentile(m_stripe, 50):.3f}, p80={np.percentile(m_stripe, 80):.3f}, "
        f"p90={np.percentile(m_stripe, 90):.3f}, >0.5={(m_stripe > 0.5).mean() * 100:.1f}%"
    )

    g = np.zeros((SIZE, SIZE), dtype=np.float32)
    g[valid] = m_stripe
    g = dilate_float(g, valid, rings=8)
    m_u8 = np.rint(np.clip(g, 0.0, 1.0) * 255.0).astype(np.uint8)

    pack2 = load_png_raw(art / "masks/nano_masks_2.png").copy()
    pack2[:, :, 3] = m_u8
    write_png_rgba8(art / "masks/nano_masks_2.png", pack2)
    write_import(art / "masks/nano_masks_2.png.import", "nano_masks_2.png")
    print("Updated nano_masks_2.png alpha")


if __name__ == "__main__":
    main()
