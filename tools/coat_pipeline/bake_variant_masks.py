"""Project new variant Nano Banana turnaround sheets into:
- tools/coat_lab/art/masks/nano_masks_5.png (Van White, Harlequin White, Broken Mackerel, Clouded Rosette)
- tools/coat_lab/art/masks/nano_masks_6.png (Harlequin Calico Cov, Harlequin Calico Dark, Cap & Saddle White, Dorsal Marble)
"""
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
    diffuse_inpaint,
    dilate_float,
    gaussian_blur_2d,
    load_image_rgb,
    load_png_raw,
    mask_bbox,
    morph_open,
    raster_depth,
    read_glb,
    sample_bilinear,
    silhouette_dist,
    smoothstep,
    strip_and_dilate_rgb,
    write_import,
    write_png_rgba8,
)
from bake_breed_masks import clean_mask_uv

turn = Path(__file__).resolve().parent / "turnarounds"


def main():
    clay = load_image_rgb(Path(__file__).resolve().parent / "clay_turnaround.png")
    sheet_paths = {
        "van_white": turn / "nano_van_white.jpg",
        "harlequin_white": turn / "nano_harlequin_white.jpg",
        "broken_mackerel": turn / "nano_broken_mackerel.jpg",
        "clouded_rosette": turn / "nano_clouded_rosette.jpg",
        "dorsal_marble": turn / "nano_dorsal_marble.jpg",
        "cap_saddle_white": turn / "nano_cap_saddle_white.jpg",
        "harlequin_calico": turn / "nano_harlequin_calico.jpg",
    }
    sheets = {k: load_image_rgb(p) for k, p in sheet_paths.items() if p.exists()}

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
    white_keys = [k for k in ("van_white", "harlequin_white", "cap_saddle_white") if k in sheets]
    pat_keys = [k for k in ("broken_mackerel", "clouded_rosette", "dorsal_marble") if k in sheets]
    cal_keys = ["harlequin_cal_cov", "harlequin_cal_dark"] if "harlequin_calico" in sheets else []
    keys = white_keys + pat_keys + cal_keys

    acc = {k: np.zeros(n_v, dtype=np.float32) for k in keys}
    w_acc = {k: np.zeros(n_v, dtype=np.float32) for k in keys}
    luma_w = np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    tail_blend_all = smoothstep(0.23, 0.29, -Pv[:, 2]) * smoothstep(0.34, 0.42, Pv[:, 1])
    torso_flank_all = smoothstep(-0.26, -0.20, Pv[:, 2]) * (1.0 - smoothstep(0.10, 0.16, Pv[:, 2])) * smoothstep(0.24, 0.32, Pv[:, 1])
    spine_center_all = 1.0 - smoothstep(0.020, 0.040, np.abs(Pv[:, 0]))
    torso_side_ext_all = torso_flank_all * (1.0 - spine_center_all)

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
        wt_20 = np.exp((ndf[vis] - 1.0) * 20.0) * sil_w
        wt_12 = np.exp((ndf[vis] - 1.0) * 12.0) * sil_w

        def sample_sheet_rgb(rgb_q, fg_q, target_b, fx_q=fx_base, fy_q=fy_base):
            tx = (fx_q - cb[0]) / max(1, cb[2] - cb[0]) * (target_b[2] - target_b[0]) + target_b[0]
            ty = (fy_q - cb[1]) / max(1, cb[3] - cb[1]) * (target_b[3] - target_b[1]) + target_b[1]
            return sample_bilinear(rgb_q, tx, ty), sample_bilinear(fg_q.astype(np.float32), tx, ty) > 0.5

        if is_side:
            vis_p3 = vis | ((tail_blend_all > 0.05) & (u >= 0) & (u <= 1) & (v >= 0) & (v <= 1) & (depth >= zbuf[iy, ix] - 0.065))
            fx_p3 = u[vis_p3] * QSIZE - 0.5
            fy_p3 = v[vis_p3] * QSIZE - 0.5
            clay_lum_p3 = sample_bilinear(clay_lum_q, fx_p3, fy_p3)
            sil_p3 = np.maximum(0.04 + 0.96 * smoothstep(1.0, 5.0, sample_bilinear(clay_d_sil, fx_p3, fy_p3)), tail_blend_all[vis_p3])
            wt_p3 = np.maximum(np.exp((ndf[vis_p3] - 1.0) * 12.0) * sil_p3, 0.85 * tail_blend_all[vis_p3])

            vis_se = vis_p3 | ((torso_side_ext_all > 0.05) & (u >= 0) & (u <= 1) & (v >= 0) & (v <= 1) & (depth >= zbuf[iy, ix] - 0.045))
            fx_se = u[vis_se] * QSIZE - 0.5
            fy_se = v[vis_se] * QSIZE - 0.5
            clay_lum_se = sample_bilinear(clay_lum_q, fx_se, fy_se)
            sil_se = np.maximum(0.04 + 0.96 * smoothstep(1.0, 5.0, sample_bilinear(clay_d_sil, fx_se, fy_se)), np.maximum(tail_blend_all[vis_se], torso_side_ext_all[vis_se]))
            wt_se = np.maximum(np.exp((ndf[vis_se] - 1.0) * 12.0) * sil_se, np.maximum(0.85 * tail_blend_all[vis_se], 0.90 * torso_side_ext_all[vis_se]))
        else:
            vis_p3 = vis
            fx_p3 = fx_base
            fy_p3 = fy_base
            clay_lum_p3 = clay_lum_v
            wt_p3 = wt_12 * (1.0 - tail_blend_all[vis_p3])

            vis_se = vis_p3
            fx_se = fx_p3
            fy_se = fy_p3
            clay_lum_se = clay_lum_p3
            wt_se = wt_p3 * (1.0 - torso_side_ext_all[vis_se]) if qi == 2 else wt_p3

        for name in white_keys:
            wq = sheets[name][y0:y1, x0:x1]
            w_fg = morph_open(border_flood_fg(wq, 0.965), 2)
            wb, _ = align_quad_bbox(clay_fg, w_fg)
            wq_d, _ = strip_and_dilate_rgb(wq, w_fg, erode_px=1, dilate_px=10)
            rgb_w, fg_w = sample_sheet_rgb(wq_d, w_fg, wb, fx_p3, fy_p3)
            albedo_w = (rgb_w @ luma_w) / np.clip(clay_lum_p3, 0.50, 1.0)
            sw = smoothstep(0.40, 0.68, albedo_w)
            wt_w = wt_p3 * fg_w
            acc[name][vis_p3] += sw * wt_w
            w_acc[name][vis_p3] += wt_w

        for name in pat_keys:
            sq = sheets[name][y0:y1, x0:x1]
            s_fg = morph_open(border_flood_fg(sq, 0.965), 2)
            sb, _ = align_quad_bbox(clay_fg, s_fg)
            sq_d, _ = strip_and_dilate_rgb(sq, s_fg, erode_px=2, dilate_px=10)
            use_se = name in ("broken_mackerel", "clouded_rosette")
            v_use, fx_u, fy_u, cl_u, wt_u = (vis_se, fx_se, fy_se, clay_lum_se, wt_se) if use_se else (vis_p3, fx_p3, fy_p3, clay_lum_p3, wt_p3)
            rgb_s, fg_s = sample_sheet_rgb(sq_d, s_fg, sb, fx_u, fy_u)
            lum_s = (rgb_s @ luma_w) / np.clip(cl_u, 0.50, 1.0)
            mid = float(np.clip(np.percentile(lum_s[fg_s], 72), 0.55, 0.92)) if fg_s.any() else 0.72
            val = smoothstep(mid * 0.80, mid * 0.36, lum_s)
            wt_s = wt_u * fg_s
            acc[name][v_use] += val * wt_s
            w_acc[name][v_use] += wt_s

        if "harlequin_calico" in sheets:
            kq = sheets["harlequin_calico"][y0:y1, x0:x1]
            k_fg = morph_open(border_flood_fg(kq, 0.965), 2)
            kb, _ = align_quad_bbox(clay_fg, k_fg)
            kq_d, _ = strip_and_dilate_rgb(kq, k_fg, erode_px=1, dilate_px=10)
            rgb_k, fg_k = sample_sheet_rgb(kq_d, k_fg, kb)
            albedo_k = np.clip(rgb_k / np.clip(clay_lum_v[:, None], 0.52, 1.0), 0.0, 1.2)
            k_lum = albedo_k @ luma_w
            k_warm = np.clip(albedo_k[:, 0] - albedo_k[:, 2], 0.0, 1.0)
            sc = np.clip(np.maximum(smoothstep(0.68, 0.38, k_lum), smoothstep(0.24, 0.40, k_warm)), 0.0, 1.0)
            darkness = np.clip((0.62 - k_lum) / 0.42, 0.0, 1.0)
            warmth = np.clip(k_warm * 1.5, 0.0, 1.0)
            sd = smoothstep(0.30, 0.70, darkness / np.maximum(darkness + warmth, 1e-4))
            wt_k = wt_20 * fg_k
            if is_side:
                wt_k = wt_k * (Pv[vis, 0] >= -0.01)
            acc["harlequin_cal_cov"][vis] += sc * wt_k
            w_acc["harlequin_cal_cov"][vis] += wt_k
            acc["harlequin_cal_dark"][vis] += sd * sc * wt_k
            w_acc["harlequin_cal_dark"][vis] += sc * wt_k

    inner_leg = (Pv[:, 1] < 0.27) & ((Pv[:, 0] * Nv[:, 0]) < -0.18)
    under_belly = (Pv[:, 1] < 0.24) & (Nv[:, 1] < -0.45)
    nz_map = {}

    ax = np.abs(Pv[:, 0])
    d_eye = np.linalg.norm(np.column_stack([ax, Pv[:, 1], Pv[:, 2]]) - np.array([0.07013, 0.60120, 0.39955], np.float32), axis=1) - 0.06388
    eye_clean = smoothstep(0.014, 0.024, d_eye)
    nm_x = smoothstep(0.026, 0.036, ax)
    nm_y = 1.0 - smoothstep(0.502, 0.512, Pv[:, 1]) * (1.0 - smoothstep(0.568, 0.578, Pv[:, 1]))
    nm_z = 1.0 - smoothstep(0.470, 0.480, Pv[:, 2])
    anat_clean = eye_clean * np.maximum(nm_x, np.maximum(nm_y, nm_z))
    lat_ear = smoothstep(0.062, 0.088, ax) * smoothstep(0.62, 0.70, Pv[:, 1]) * smoothstep(0.12, 0.20, Pv[:, 2])

    for k in keys:
        thresh = 1e-5 if k == "harlequin_cal_dark" else 1e-4
        nz = w_acc[k] >= thresh
        acc[k][nz] /= w_acc[k][nz]
        if k in white_keys:
            suppress = (~nz) & (inner_leg | under_belly)
            acc[k][suppress] = 1.0
            nz = nz | suppress
        elif k in pat_keys:
            suppress = (~nz) & (inner_leg | under_belly)
            acc[k][suppress] = 0.0
            nz = nz | suppress
            acc[k] *= anat_clean * (1.0 - lat_ear)
        nz_map[k] = nz
        print(f"  {k:18s}: {100.0 * nz.mean():.1f}% confident")

    outer_brow = smoothstep(0.052, 0.072, np.abs(P[:, :, 0])) * smoothstep(0.48, 0.56, P[:, :, 1]) * smoothstep(0.20, 0.28, P[:, :, 2])

    def prep_uv(key: str, open_r: int = 1, close_r: int = 1, sigma: float = 0.9) -> np.ndarray:
        if key not in acc:
            return np.zeros((SIZE, SIZE), dtype=np.float32)
        g = np.zeros((SIZE, SIZE), dtype=np.float32)
        g[valid] = acc[key]
        conf_grid = np.zeros((SIZE, SIZE), dtype=bool)
        conf_grid[valid] = nz_map[key]
        g = diffuse_inpaint(g, conf_grid, valid, iters=48)
        inpaint_only = valid & ~conf_grid
        if inpaint_only.any():
            g_blur = gaussian_blur_2d(g, 1.5)
            g[inpaint_only] = g_blur[inpaint_only]
        out = clean_mask_uv(g, valid, open_r=open_r, close_r=close_r, smooth_sigma=sigma)
        if key in pat_keys:
            out_brow = clean_mask_uv(g, valid, open_r=2, close_r=close_r, smooth_sigma=sigma)
            out = out * (1.0 - outer_brow) + out_brow * outer_brow
        return smoothstep(0.12, 0.88, out)

    pack5 = np.stack([
        np.rint(np.clip(prep_uv("van_white", 1, 1, 0.9), 0.0, 1.0) * 255.0).astype(np.uint8),
        np.rint(np.clip(prep_uv("harlequin_white", 1, 1, 0.9), 0.0, 1.0) * 255.0).astype(np.uint8),
        np.rint(np.clip(prep_uv("broken_mackerel", 1, 1, 0.9), 0.0, 1.0) * 255.0).astype(np.uint8),
        np.rint(np.clip(prep_uv("clouded_rosette", 1, 1, 0.9), 0.0, 1.0) * 255.0).astype(np.uint8),
    ], axis=2)
    write_png_rgba8(art / "masks/nano_masks_5.png", pack5)
    write_import(art / "masks/nano_masks_5.png.import", "nano_masks_5.png")

    pack6 = np.stack([
        np.rint(np.clip(prep_uv("harlequin_cal_cov", 1, 1, 0.9), 0.0, 1.0) * 255.0).astype(np.uint8),
        np.rint(np.clip(prep_uv("harlequin_cal_dark", 1, 1, 0.9), 0.0, 1.0) * 255.0).astype(np.uint8),
        np.rint(np.clip(prep_uv("cap_saddle_white", 1, 1, 0.9), 0.0, 1.0) * 255.0).astype(np.uint8),
        np.rint(np.clip(prep_uv("dorsal_marble", 1, 2, 0.95), 0.0, 1.0) * 255.0).astype(np.uint8),
    ], axis=2)
    write_png_rgba8(art / "masks/nano_masks_6.png", pack6)
    write_import(art / "masks/nano_masks_6.png.import", "nano_masks_6.png")
    print("Wrote nano_masks_5.png and nano_masks_6.png")


if __name__ == "__main__":
    main()
