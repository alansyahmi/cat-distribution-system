"""Project the 9 breed/pattern Nano Banana turnaround sheets into:
- tools/coat_lab/art/masks/nano_masks_3.png  (Bengal Outer, Bengal Core, Toyger, Bullseye Marble)
- tools/coat_lab/art/masks/nano_masks_4.png  (Abyssinian Ticked, Ragdoll Bicolor, Mi-Ke Cov, Mi-Ke Split)
- tools/coat_lab/art/masks/painted_fur_2.png (Devon Curly, Sphynx Wrinkles, Plush Velvet, 255)
"""
from pathlib import Path
import sys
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
    inpaint_3d_nn,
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

turn = Path(__file__).resolve().parent / "turnarounds"


def gray_erode(arr: np.ndarray, r: int = 1) -> np.ndarray:
    out = arr
    for _ in range(r):
        p = np.pad(out, 1, mode="edge")
        out = np.minimum.reduce([
            p[0:-2, 0:-2], p[0:-2, 1:-1], p[0:-2, 2:],
            p[1:-1, 0:-2], p[1:-1, 1:-1], p[1:-1, 2:],
            p[2:, 0:-2],   p[2:, 1:-1],   p[2:, 2:],
        ])
    return out


def gray_dilate(arr: np.ndarray, r: int = 1) -> np.ndarray:
    out = arr
    for _ in range(r):
        p = np.pad(out, 1, mode="edge")
        out = np.maximum.reduce([
            p[0:-2, 0:-2], p[0:-2, 1:-1], p[0:-2, 2:],
            p[1:-1, 0:-2], p[1:-1, 1:-1], p[1:-1, 2:],
            p[2:, 0:-2],   p[2:, 1:-1],   p[2:, 2:],
        ])
    return out


def clean_mask_uv(g: np.ndarray, valid: np.ndarray, open_r: int = 1, close_r: int = 1, smooth_sigma: float = 0.9) -> np.ndarray:
    out = dilate_float(g, valid, rings=8)
    if open_r > 0:
        out = gray_dilate(gray_erode(out, open_r), open_r)
    if close_r > 0:
        out = gray_erode(gray_dilate(out, close_r), close_r)
    if smooth_sigma > 0.0:
        out = gaussian_blur_2d(out, smooth_sigma)
    return dilate_float(out, valid, rings=8)


def main():
    pack3_only = "--pack3-only" in sys.argv
    pack4_only = "--pack4-only" in sys.argv
    clay = load_image_rgb(Path(__file__).resolve().parent / "clay_turnaround.png")
    sheets = {}
    if not pack4_only:
        sheets.update({
            "bengal": load_image_rgb(turn / "nano_bengal_rosette.jpg"),
            "toyger": load_image_rgb(turn / "nano_toyger.jpg"),
            "marble": load_image_rgb(turn / "nano_bullseye_marble.jpg"),
        })
    if not pack3_only:
        sheets.update({
            "ragdoll": load_image_rgb(turn / "nano_ragdoll_bicolor.jpg"),
            "mike": load_image_rgb(turn / "nano_mike_van.jpg"),
        })
    if not pack3_only and not pack4_only:
        sheets.update({
            "aby": load_image_rgb(turn / "nano_abyssinian_ticked.jpg"),
            "devon": load_image_rgb(turn / "nano_fur_devon_curly.jpg"),
            "sphynx": load_image_rgb(turn / "nano_fur_sphynx_wrinkles.jpg"),
            "plush": load_image_rgb(turn / "nano_fur_plush_velvet.jpg"),
        })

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
    pack3_keys = ["bengal_out", "bengal_core", "toyger", "marble"]
    pack4_keys = ["ragdoll", "mike_cov", "mike_dark"]
    if pack3_only:
        keys = list(pack3_keys)
    elif pack4_only:
        keys = ["aby"] + pack4_keys if "aby" in sheets else list(pack4_keys)
    else:
        keys = pack3_keys + ["aby"] + pack4_keys + ["devon", "sphynx", "plush"]
    acc = {k: np.zeros(n_v, dtype=np.float32) for k in keys}
    w_acc = {k: np.zeros(n_v, dtype=np.float32) for k in keys}
    luma_w = np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    blur_sigmas = {"devon": 14.0, "sphynx": 10.0, "plush": 16.0}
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
        wt_18 = np.exp((ndf[vis] - 1.0) * 18.0) * sil_w
        wt_12 = np.exp((ndf[vis] - 1.0) * 12.0) * sil_w
        wt_10 = np.exp((ndf[vis] - 1.0) * 10.0) * sil_w

        def sample_sheet_rgb(rgb_q, fg_q, target_b, fx_q=fx_base, fy_q=fy_base):
            tx = (fx_q - cb[0]) / max(1, cb[2] - cb[0]) * (target_b[2] - target_b[0]) + target_b[0]
            ty = (fy_q - cb[1]) / max(1, cb[3] - cb[1]) * (target_b[3] - target_b[1]) + target_b[1]
            return sample_bilinear(rgb_q, tx, ty), sample_bilinear(fg_q.astype(np.float32), tx, ty) > 0.5

        # Side-primary tail-inclusive visibility & weights for pack3 patterns
        if is_side:
            vis_p3 = vis | ((tail_blend_all > 0.05) & (u >= 0) & (u <= 1) & (v >= 0) & (v <= 1) & (depth >= zbuf[iy, ix] - 0.065))
            fx_p3 = u[vis_p3] * QSIZE - 0.5
            fy_p3 = v[vis_p3] * QSIZE - 0.5
            clay_lum_p3 = sample_bilinear(clay_lum_q, fx_p3, fy_p3)
            sil_p3 = np.maximum(0.04 + 0.96 * smoothstep(1.0, 5.0, sample_bilinear(clay_d_sil, fx_p3, fy_p3)), tail_blend_all[vis_p3])
            wt_p3 = np.maximum(np.exp((ndf[vis_p3] - 1.0) * 12.0) * sil_p3, 0.85 * tail_blend_all[vis_p3])
        else:
            vis_p3 = vis
            fx_p3 = fx_base
            fy_p3 = fy_base
            clay_lum_p3 = clay_lum_v
            wt_p3 = wt_12 * (1.0 - tail_blend_all[vis_p3])

        if not pack4_only:
            # 1. Bengal Rosette (outer dark ring + rich rusty-orange core)
            bq = sheets["bengal"][y0:y1, x0:x1]
            b_fg = morph_open(border_flood_fg(bq, 0.965), 2)
            bb, b_iou = align_quad_bbox(clay_fg, b_fg)
            bq_d, _ = strip_and_dilate_rgb(bq, b_fg, erode_px=2, dilate_px=10)
            rgb_b, fg_b = sample_sheet_rgb(bq_d, b_fg, bb, fx_p3, fy_p3)
            alb_b = np.clip(rgb_b / np.clip(clay_lum_p3[:, None], 0.50, 1.0), 0.0, 1.2)
            b_lum = alb_b @ luma_w
            mid_b = float(np.clip(np.percentile(b_lum[fg_b], 75), 0.58, 0.92)) if fg_b.any() else 0.75
            b_out = smoothstep(mid_b * 0.68, mid_b * 0.34, b_lum)
            b_warm = np.clip(alb_b[:, 0] - alb_b[:, 2], 0.0, 1.0)
            b_rg = np.clip(alb_b[:, 0] - alb_b[:, 1], 0.0, 1.0)
            b_core = smoothstep(0.16, 0.28, b_rg) * smoothstep(0.34, 0.50, b_warm) * (1.0 - b_out * 0.85)
            wt_b = wt_p3 * fg_b
            acc["bengal_out"][vis_p3] += b_out * wt_b
            w_acc["bengal_out"][vis_p3] += wt_b
            acc["bengal_core"][vis_p3] += b_core * wt_b
            w_acc["bengal_core"][vis_p3] += wt_b

            # 2. Toyger (side-extended upper flank to eliminate Q0/Q2 back stitching)
            if is_side:
                vis_toy = vis_p3 | ((torso_side_ext_all > 0.05) & (u >= 0) & (u <= 1) & (v >= 0) & (v <= 1) & (depth >= zbuf[iy, ix] - 0.045))
                fx_toy = u[vis_toy] * QSIZE - 0.5
                fy_toy = v[vis_toy] * QSIZE - 0.5
                clay_lum_toy = sample_bilinear(clay_lum_q, fx_toy, fy_toy)
                sil_toy = np.maximum(0.04 + 0.96 * smoothstep(1.0, 5.0, sample_bilinear(clay_d_sil, fx_toy, fy_toy)), np.maximum(tail_blend_all[vis_toy], torso_side_ext_all[vis_toy]))
                wt_toy = np.maximum(np.exp((ndf[vis_toy] - 1.0) * 12.0) * sil_toy, np.maximum(0.85 * tail_blend_all[vis_toy], 0.90 * torso_side_ext_all[vis_toy]))
            else:
                vis_toy = vis_p3
                fx_toy = fx_p3
                fy_toy = fy_p3
                clay_lum_toy = clay_lum_p3
                wt_toy = wt_p3 * (1.0 - torso_side_ext_all[vis_toy]) if qi == 2 else wt_p3

            tq = sheets["toyger"][y0:y1, x0:x1]
            t_fg = morph_open(border_flood_fg(tq, 0.965), 2)
            tb, _ = align_quad_bbox(clay_fg, t_fg)
            tq_d, _ = strip_and_dilate_rgb(tq, t_fg, erode_px=2, dilate_px=10)
            rgb_t, fg_t = sample_sheet_rgb(tq_d, t_fg, tb, fx_toy, fy_toy)
            lum_t = (rgb_t @ luma_w) / np.clip(clay_lum_toy, 0.50, 1.0)
            mid_t = float(np.clip(np.percentile(lum_t[fg_t], 72), 0.55, 0.92)) if fg_t.any() else 0.72
            val_t = smoothstep(mid_t * 0.80, mid_t * 0.36, lum_t)
            wt_t = wt_toy * fg_t
            acc["toyger"][vis_toy] += val_t * wt_t
            w_acc["toyger"][vis_toy] += wt_t

            # 3. Bullseye Marble (grayscale stripe mask)
            sq = sheets["marble"][y0:y1, x0:x1]
            s_fg = morph_open(border_flood_fg(sq, 0.965), 2)
            sb, _ = align_quad_bbox(clay_fg, s_fg)
            sq_d, _ = strip_and_dilate_rgb(sq, s_fg, erode_px=2, dilate_px=10)
            rgb_s, fg_s = sample_sheet_rgb(sq_d, s_fg, sb, fx_p3, fy_p3)
            lum_s = (rgb_s @ luma_w) / np.clip(clay_lum_p3, 0.50, 1.0)
            mid = float(np.clip(np.percentile(lum_s[fg_s], 72), 0.55, 0.92)) if fg_s.any() else 0.72
            val = smoothstep(mid * 0.80, mid * 0.36, lum_s)
            wt_s = wt_p3 * fg_s
            acc["marble"][vis_p3] += val * wt_s
            w_acc["marble"][vis_p3] += wt_s

        if pack3_only:
            print(f"Q{qi} IoU -> bengal={b_iou:.3f}")
            continue

        # 4. Abyssinian Ticked (soft continuous darkness gradient)
        if "aby" in sheets:
            aq = sheets["aby"][y0:y1, x0:x1]
            a_fg = morph_open(border_flood_fg(aq, 0.965), 2)
            ab, _ = align_quad_bbox(clay_fg, a_fg)
            aq_d, _ = strip_and_dilate_rgb(aq, a_fg, erode_px=2, dilate_px=10)
            rgb_a, fg_a = sample_sheet_rgb(aq_d, a_fg, ab)
            albedo_a = (rgb_a @ luma_w) / np.clip(clay_lum_v, 0.50, 1.0)
            tick_a = smoothstep(0.88, 0.24, albedo_a)
            wt_a = wt_10 * fg_a
            acc["aby"][vis] += tick_a * wt_a
            w_acc["aby"][vis] += wt_a

        # 5. Ragdoll Bicolor (side-primary tail wrap + white spotting mask)
        rq = sheets["ragdoll"][y0:y1, x0:x1]
        r_fg = morph_open(border_flood_fg(rq, 0.965), 2)
        rb, r_iou = align_quad_bbox(clay_fg, r_fg)
        rq_d, _ = strip_and_dilate_rgb(rq, r_fg, erode_px=1, dilate_px=10)
        rgb_r, fg_r = sample_sheet_rgb(rq_d, r_fg, rb, fx_p3, fy_p3)
        albedo_r = (rgb_r @ luma_w) / np.clip(clay_lum_p3, 0.50, 1.0)
        sr = smoothstep(0.40, 0.68, albedo_r)
        wt_r = wt_p3 * fg_r
        acc["ragdoll"][vis_p3] += sr * wt_r
        w_acc["ragdoll"][vis_p3] += wt_r

        # 6. Mi-Ke Van (side-primary tail wrap + coverage + black/orange split)
        kq = sheets["mike"][y0:y1, x0:x1]
        k_fg = morph_open(border_flood_fg(kq, 0.965), 2)
        kb, k_iou = align_quad_bbox(clay_fg, k_fg)
        kq_d, _ = strip_and_dilate_rgb(kq, k_fg, erode_px=1, dilate_px=10)
        rgb_k, fg_k = sample_sheet_rgb(kq_d, k_fg, kb, fx_p3, fy_p3)
        albedo_k = np.clip(rgb_k / np.clip(clay_lum_p3[:, None], 0.52, 1.0), 0.0, 1.2)
        k_lum = albedo_k @ luma_w
        k_warm = np.clip(albedo_k[:, 0] - albedo_k[:, 2], 0.0, 1.0)
        sc = np.clip(np.maximum(smoothstep(0.68, 0.38, k_lum), smoothstep(0.24, 0.40, k_warm)), 0.0, 1.0)
        darkness = np.clip((0.62 - k_lum) / 0.42, 0.0, 1.0)
        warmth = np.clip(k_warm * 1.5, 0.0, 1.0)
        sd = smoothstep(0.30, 0.70, darkness / np.maximum(darkness + warmth, 1e-4))
        wt_k = wt_p3 * fg_k
        if is_side:
            wt_k = wt_k * ((Pv[vis_p3, 0] >= -0.01) | (tail_blend_all[vis_p3] > 0.05))
        acc["mike_cov"][vis_p3] += sc * wt_k
        w_acc["mike_cov"][vis_p3] += wt_k
        acc["mike_dark"][vis_p3] += sd * sc * wt_k
        w_acc["mike_dark"][vis_p3] += sc * wt_k

        if pack4_only:
            print(f"Q{qi} IoUs -> ragdoll={r_iou:.3f}, mike={k_iou:.3f}")
            continue

        # 7. Surface fur/skin textures (Devon Curly, Sphynx Wrinkles, Plush Velvet)
        for name in ("devon", "sphynx", "plush"):
            fq = sheets[name][y0:y1, x0:x1]
            f_fg = morph_open(border_flood_fg(fq, 0.965), 2)
            fb, _ = align_quad_bbox(clay_fg, f_fg)
            fq_d, _ = strip_and_dilate_rgb(fq, f_fg, erode_px=2, dilate_px=10)
            lum_raw = fq_d @ luma_w
            low_raw = gaussian_blur_2d(lum_raw, blur_sigmas[name])
            hp_q = (lum_raw - low_raw) / np.clip(clay_lum_q, 0.50, 1.0)
            tx = (fx_base - cb[0]) / max(1, cb[2] - cb[0]) * (fb[2] - fb[0]) + fb[0]
            ty = (fy_base - cb[1]) / max(1, cb[3] - cb[1]) * (fb[3] - fb[1]) + fb[1]
            fg_f = sample_bilinear(f_fg.astype(np.float32), tx, ty) > 0.5
            hp_v = sample_bilinear(hp_q, tx, ty)
            wt_f = wt_18 * fg_f
            acc[name][vis] += hp_v * wt_f
            w_acc[name][vis] += wt_f

        print(f"Q{qi} IoUs -> bengal={b_iou:.3f}, ragdoll={r_iou:.3f}, mike={k_iou:.3f}")

    inner_leg = (Pv[:, 1] < 0.27) & ((Pv[:, 0] * Nv[:, 0]) < -0.18)
    under_belly = (Pv[:, 1] < 0.24) & (Nv[:, 1] < -0.45)
    nz_map = {}

    for k in keys:
        thresh = 1e-5 if k == "mike_dark" else 1e-4
        nz = w_acc[k] >= thresh
        acc[k][nz] /= w_acc[k][nz]
        if k in ("bengal_out", "toyger", "marble", "mike_cov"):
            suppress = (~nz) & (inner_leg | under_belly)
            acc[k][suppress] = 0.0
            nz = nz | suppress
        elif k == "ragdoll":
            suppress = (~nz) & (inner_leg | under_belly)
            acc[k][suppress] = 1.0
            nz = nz | suppress
        nz_map[k] = nz
        print(f"  {k:11s}: {100.0 * nz.mean():.1f}% confident")
        if k not in pack3_keys and k not in pack4_keys:
            acc[k] = inpaint_3d_nn(acc[k], nz, Pv)

    # Suppress stray anatomical ink on pattern and fur masks
    ax = np.abs(Pv[:, 0])
    d_eye = np.linalg.norm(np.column_stack([ax, Pv[:, 1], Pv[:, 2]]) - np.array([0.07013, 0.60120, 0.39955], np.float32), axis=1) - 0.06388
    eye_clean = smoothstep(0.008, 0.016, d_eye)
    nm_x = smoothstep(0.026, 0.036, ax)
    nm_y = 1.0 - smoothstep(0.502, 0.512, Pv[:, 1]) * (1.0 - smoothstep(0.568, 0.578, Pv[:, 1]))
    nm_z = 1.0 - smoothstep(0.470, 0.480, Pv[:, 2])
    anat_clean = eye_clean * np.maximum(nm_x, np.maximum(nm_y, nm_z))
    for name in keys:
        if name in ("bengal_out", "bengal_core", "toyger", "marble", "aby", "devon", "sphynx", "plush"):
            acc[name] *= anat_clean

    if not pack4_only:
        # Per-mask 3D pre-gates for pack3 (lateral-ear-only so crown/forehead stays intact)
        lat_ear = smoothstep(0.068, 0.095, np.abs(Pv[:, 0])) * smoothstep(0.67, 0.75, Pv[:, 1]) * smoothstep(0.12, 0.20, Pv[:, 2])
        acc["bengal_out"] *= 1.0 - 0.65 * lat_ear
        core_zone = smoothstep(0.16, 0.06, Pv[:, 2]) * smoothstep(-0.28, -0.20, Pv[:, 2]) * smoothstep(0.19, 0.27, Pv[:, 1])
        acc["bengal_core"] *= core_zone
        acc["toyger"] *= 1.0 - lat_ear

    def prep_pack3_uv(key: str) -> np.ndarray:
        g = np.zeros((SIZE, SIZE), dtype=np.float32)
        g[valid] = acc[key]
        conf_grid = np.zeros((SIZE, SIZE), dtype=bool)
        conf_grid[valid] = nz_map[key]
        g = diffuse_inpaint(g, conf_grid, valid, iters=48)
        inpaint_only = valid & ~conf_grid
        if inpaint_only.any():
            g_blur = gaussian_blur_2d(g, 1.5)
            g[inpaint_only] = g_blur[inpaint_only]
        return g

    if not pack4_only:
        g_bengal_raw = prep_pack3_uv("bengal_out")
        g_bengal = clean_mask_uv(g_bengal_raw, valid, open_r=1, close_r=1, smooth_sigma=0.9)
        g_bengal_sh = clean_mask_uv(g_bengal_raw, valid, open_r=2, close_r=1, smooth_sigma=1.2)
        shoulder_z = (
            smoothstep(0.06, 0.11, P[:, :, 2])
            * (1.0 - smoothstep(0.20, 0.26, P[:, :, 2]))
            * smoothstep(0.14, 0.22, P[:, :, 1])
            * (1.0 - smoothstep(0.38, 0.46, P[:, :, 1]))
        )
        g_bengal = g_bengal * (1.0 - shoulder_z) + g_bengal_sh * shoulder_z

        g_core = clean_mask_uv(prep_pack3_uv("bengal_core"), valid, open_r=1, close_r=1, smooth_sigma=1.0)
        near_ring = gaussian_blur_2d(gray_dilate(g_bengal, 10), 2.5)
        g_core *= smoothstep(0.15, 0.45, near_ring) * (1.0 - g_bengal * 0.92)

        g_toyger_raw = prep_pack3_uv("toyger")
        g_toyger = clean_mask_uv(g_toyger_raw, valid, open_r=1, close_r=1, smooth_sigma=0.9)
        g_toyger_crown = clean_mask_uv(g_toyger_raw, valid, open_r=0, close_r=1, smooth_sigma=0.8)
        crown_z = (1.0 - smoothstep(0.048, 0.068, np.abs(P[:, :, 0]))) * smoothstep(0.58, 0.64, P[:, :, 1]) * smoothstep(0.18, 0.25, P[:, :, 2])
        g_toyger = g_toyger * (1.0 - crown_z) + g_toyger_crown * crown_z

        g_marble_raw = prep_pack3_uv("marble")
        g_marble = clean_mask_uv(g_marble_raw, valid, open_r=1, close_r=2, smooth_sigma=0.95)
        g_marble_ear = clean_mask_uv(g_marble_raw, valid, open_r=1, close_r=3, smooth_sigma=0.95)
        ear_z = smoothstep(0.64, 0.69, P[:, :, 1]) * smoothstep(0.12, 0.18, P[:, :, 2])
        g_marble = g_marble * (1.0 - ear_z) + g_marble_ear * ear_z

        pack3 = np.stack([
            np.rint(np.clip(smoothstep(0.12, 0.88, g_bengal), 0.0, 1.0) * 255.0).astype(np.uint8),
            np.rint(np.clip(smoothstep(0.12, 0.88, g_core), 0.0, 1.0) * 255.0).astype(np.uint8),
            np.rint(np.clip(smoothstep(0.12, 0.88, g_toyger), 0.0, 1.0) * 255.0).astype(np.uint8),
            np.rint(np.clip(smoothstep(0.12, 0.88, g_marble), 0.0, 1.0) * 255.0).astype(np.uint8),
        ], axis=2)
        write_png_rgba8(art / "masks/nano_masks_3.png", pack3)
        write_import(art / "masks/nano_masks_3.png.import", "nano_masks_3.png")
    if pack3_only:
        print("Wrote nano_masks_3.png (--pack3-only)")
        return

    def prep_channel(key: str, sharpen=None, sigma: float = 0.0) -> np.ndarray:
        g = np.zeros((SIZE, SIZE), dtype=np.float32)
        g[valid] = smoothstep(sharpen[0], sharpen[1], acc[key]) if sharpen else acc[key]
        g = dilate_float(g, valid, rings=8)
        if sigma > 0.0:
            g = gaussian_blur_2d(g, sigma)
        return g

    if pack4_only:
        aby_u8 = load_png_raw(art / "masks/nano_masks_4.png")[:, :, 0]
    else:
        aby_u8 = np.rint(np.clip(prep_channel("aby", None, sigma=0.6), 0.0, 1.0) * 255.0).astype(np.uint8)

    g_rag = smoothstep(0.18, 0.82, clean_mask_uv(prep_pack3_uv("ragdoll"), valid, open_r=1, close_r=1, smooth_sigma=0.85))
    g_mcov = smoothstep(0.24, 0.76, clean_mask_uv(prep_pack3_uv("mike_cov"), valid, open_r=1, close_r=1, smooth_sigma=0.85))
    g_mdark = smoothstep(0.25, 0.75, clean_mask_uv(prep_pack3_uv("mike_dark"), valid, open_r=1, close_r=1, smooth_sigma=0.85))

    pack4 = np.stack([
        aby_u8,
        np.rint(np.clip(g_rag, 0.0, 1.0) * 255.0).astype(np.uint8),
        np.rint(np.clip(g_mcov, 0.0, 1.0) * 255.0).astype(np.uint8),
        np.rint(np.clip(g_mdark, 0.0, 1.0) * 255.0).astype(np.uint8),
    ], axis=2)
    write_png_rgba8(art / "masks/nano_masks_4.png", pack4)
    write_import(art / "masks/nano_masks_4.png.import", "nano_masks_4.png")
    if pack4_only:
        print("Wrote nano_masks_4.png (--pack4-only)")
        return

    pack_fur2 = np.full((SIZE, SIZE, 4), 255, dtype=np.uint8)
    for ci, key in enumerate(("devon", "sphynx", "plush")):
        p97 = float(np.percentile(np.abs(acc[key]), 97))
        norm_v = np.clip(0.5 + (acc[key] / max(p97, 1e-4)) * 0.42, 0.0, 1.0)
        g = np.full((SIZE, SIZE), 0.5, dtype=np.float32)
        g[valid] = norm_v
        g = dilate_float(g, valid, rings=8)
        pack_fur2[:, :, ci] = np.rint(np.clip(g, 0.0, 1.0) * 255.0).astype(np.uint8)
    write_png_rgba8(art / "masks/painted_fur_2.png", pack_fur2)
    write_import(art / "masks/painted_fur_2.png.import", "painted_fur_2.png")
    print("Wrote nano_masks_3.png, nano_masks_4.png, and painted_fur_2.png")


if __name__ == "__main__":
    main()
