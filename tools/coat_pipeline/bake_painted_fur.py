"""Bake 3 Nano Banana fur brushwork sheets into a signed neutral-0.5 RGBA pack (painted_fur.png)."""
from pathlib import Path
import numpy as np

from project_turnaround_mask import (
    C,
    ORTHO_SIZE,
    POS_MAX,
    POS_MIN,
    QSIZE,
    SIZE,
    align_quad_bbox,
    art,
    border_flood_fg,
    dilate_float,
    gaussian_blur_2d,
    inpaint_3d_nn,
    load_image_rgb,
    load_png_raw,
    mask_bbox,
    morph_open,
    poc,
    raster_depth,
    read_glb,
    sample_bilinear,
    silhouette_dist,
    smoothstep,
    strip_and_dilate_rgb,
    write_import,
    write_png_rgba8,
)


def main():
    clay = load_image_rgb(poc / "clay_turnaround.png")
    sheets = {
        "sleek": load_image_rgb(poc / "nano_fur_sleek.png"),
        "gouache": load_image_rgb(poc / "nano_fur_gouache.png"),
        "fluffy": load_image_rgb(poc / "nano_fur_fluffy.png"),
    }

    pos_glb, indices = read_glb(art / "mesh/tabby.glb")
    hi = load_png_raw(art / "rest/rest_pos_hi.png")
    lo = load_png_raw(art / "rest/rest_pos_lo.png")
    nrm_u8 = load_png_raw(art / "rest/rest_norm.png")[:, :, :3]
    if hi.shape[0] == 2048:
        hi = hi[::2, ::2]
        lo = lo[::2, ::2]
        nrm_u8 = nrm_u8[::2, ::2]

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
    keys = ["sleek", "gouache", "fluffy"]
    acc = {k: np.zeros(n_v, dtype=np.float32) for k in keys}
    w_acc = {k: np.zeros(n_v, dtype=np.float32) for k in keys}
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
        vis = (ndf > 0.04) & (u >= 0) & (u <= 1) & (v >= 0) & (v <= 1) & (depth >= zbuf[iy, ix] - 0.016)
        fx_base = u[vis] * QSIZE - 0.5
        fy_base = v[vis] * QSIZE - 0.5

        clay_lum_v = sample_bilinear(clay_lum_q, fx_base, fy_base)
        sil_w = 0.04 + 0.96 * smoothstep(1.0, 5.0, sample_bilinear(clay_d_sil, fx_base, fy_base))
        wt_18 = np.exp((ndf[vis] - 1.0) * 18.0) * sil_w

        for name in keys:
            sq = sheets[name][y0:y1, x0:x1]
            s_fg = morph_open(border_flood_fg(sq, 0.965), 2)
            sb, s_iou = align_quad_bbox(clay_fg, s_fg)
            sq_d, _ = strip_and_dilate_rgb(sq, s_fg, erode_px=2, dilate_px=10)

            tx = (fx_base - cb[0]) / max(1, cb[2] - cb[0]) * (sb[2] - sb[0]) + sb[0]
            ty = (fy_base - cb[1]) / max(1, cb[3] - cb[1]) * (sb[3] - sb[1]) + sb[1]
            rgb_s = sample_bilinear(sq_d, tx, ty)
            fg_s = sample_bilinear(s_fg.astype(np.float32), tx, ty) > 0.5

            # Clay de-lit luminance in quadrant space, then high-pass
            lum_raw = (sq_d @ luma_w)
            lum_v = (rgb_s @ luma_w) / np.clip(clay_lum_v, 0.50, 1.0)
            # Compute low-pass on de-lit sheet in quadrant space by sampling clay_lum_v?
            # Even cleaner: high-pass lum_raw in quadrant space, and divide by clay_lum_v!
            low_raw = gaussian_blur_2d(lum_raw, 16.0)
            hp_q = (lum_raw - low_raw) / np.clip(clay_lum_q, 0.50, 1.0)
            hp_v = sample_bilinear(hp_q, tx, ty)

            wt = wt_18 * fg_s
            acc[name][vis] += hp_v * wt
            w_acc[name][vis] += wt
            if qi == 0:
                print(f"  {name:8s} Q{qi} IoU={s_iou:.3f}")

    # Suppress anatomical facial outlines (eyeball rim, nose, mouth) so dedicated layers stay crisp
    ax = np.abs(Pv[:, 0])
    d_eye = np.linalg.norm(np.column_stack([ax, Pv[:, 1], Pv[:, 2]]) - np.array([0.07013, 0.60120, 0.39955], np.float32), axis=1) - 0.06388
    eye_clean = smoothstep(0.008, 0.016, d_eye)
    nm_x = smoothstep(0.026, 0.036, ax)
    nm_y = 1.0 - smoothstep(0.502, 0.512, Pv[:, 1]) * (1.0 - smoothstep(0.568, 0.578, Pv[:, 1]))
    nm_z = 1.0 - smoothstep(0.470, 0.480, Pv[:, 2])
    anat_clean = eye_clean * np.maximum(nm_x, np.maximum(nm_y, nm_z))

    pack = np.full((SIZE, SIZE, 4), 255, dtype=np.uint8)
    for ch_idx, k in enumerate(keys):
        nz = w_acc[k] >= 1e-4
        acc[k][nz] /= w_acc[k][nz]
        print(f"  {k:8s}: {100.0 * nz.mean():.1f}% confident -> 3D inpainting {int((~nz).sum())} texels")
        acc[k] = inpaint_3d_nn(acc[k], nz, Pv)
        acc[k] *= anat_clean

        p97 = float(np.percentile(np.abs(acc[k]), 97))
        norm_v = np.clip(0.5 + (acc[k] / max(p97, 1e-4)) * 0.42, 0.0, 1.0)
        g = np.full((SIZE, SIZE), 0.5, dtype=np.float32)
        g[valid] = norm_v
        g = dilate_float(g, valid, rings=8)
        pack[:, :, ch_idx] = np.rint(np.clip(g, 0.0, 1.0) * 255.0).astype(np.uint8)

    write_png_rgba8(art / "masks/painted_fur.png", pack)
    write_import(art / "masks/painted_fur.png.import", "painted_fur.png")
    print("Wrote", art / "masks/painted_fur.png")


if __name__ == "__main__":
    main()
