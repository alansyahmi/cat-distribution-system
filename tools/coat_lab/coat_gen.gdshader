shader_type canvas_item;

uniform sampler2D rest_pos_hi : filter_nearest, repeat_disable;
uniform sampler2D rest_pos_lo : filter_nearest, repeat_disable;
uniform sampler2D rest_norm : filter_linear, repeat_disable;
uniform sampler2D nano_atlas : filter_linear, repeat_disable;
uniform sampler2D face_map : filter_linear, repeat_disable;
uniform sampler2D features : filter_linear, repeat_disable;
uniform sampler2D torso : filter_linear, repeat_disable;

uniform vec4 base : source_color = vec4(0.93, 0.60, 0.30, 1.0);
uniform vec4 dark : source_color = vec4(0.58, 0.25, 0.11, 1.0);
uniform vec4 accent : source_color = vec4(0.86, 0.47, 0.16, 1.0);
uniform vec4 white : source_color = vec4(1.0, 0.96, 0.91, 1.0);
uniform vec4 skin : source_color = vec4(0.93, 0.62, 0.62, 1.0);
uniform vec4 ear_fur_color : source_color = vec4(1.0, 0.96, 0.89, 1.0);
uniform vec4 nose_pad : source_color = vec4(0.71, 0.40, 0.41, 1.0);

// Nose Rim (outline & nostrils hugging h.r nose leather)
uniform int nose_rim_var = 2;
uniform float nose_rim_amt = 0.85;
uniform vec4 nose_rim_color : source_color = vec4(0.19, 0.10, 0.08, 1.0);
uniform float nose_rim_thick = 0.32;
uniform float nose_rim_soft = 0.16;

// Mouth & Muzzle Line (:3 philtrum, lip crease, muzzle contour)
uniform int mouth_var = 1;
uniform float mouth_amt = 0.85;
uniform vec4 mouth_color : source_color = vec4(0.16, 0.09, 0.07, 1.0);
uniform float mouth_thick = 0.34;
uniform float mouth_soft = 0.18;

// Paw Toe Creases (exact 3D toe-divider valleys on front & hind paws)
uniform int toe_var = 1;
uniform float toe_amt = 0.55;
uniform vec4 toe_color : source_color = vec4(0.16, 0.14, 0.16, 1.0);
uniform float toe_thick = 0.35;

// Reorderable 12-layer stack: 0=Pattern, 1=Patch, 2=Points, 3=White Spotting,
// 4=Eye Halo, 5=Eye Rim, 6=Ear Rims, 7=Chin/Muzzle, 8=Chest, 9=Paws, 10=Tail Tip, 11=Whisker Points
uniform int layer_order[12];

// Layer 0: Pattern
uniform int pattern = 1;
uniform float pattern_strength = 1.0;
uniform float pattern_cover = 0.0;
uniform float edge_soft = 0.08;
uniform bool mirror_pattern = false;
uniform int seg_pattern[9];
uniform float seg_strength[9];
uniform int seg_mirror[9];
uniform vec4 paw_legs = vec4(1.0, 1.0, 1.0, 1.0);

// Layer 1: Patch Overlay
uniform int patch_layer = 0;
uniform float patch_amount = 1.0;
uniform float patch_cover = 0.0;
uniform float tabby_bleed = 0.55;
uniform bool mirror_patch = false;
uniform int seg_patch[9];
uniform float seg_patch_amt[9];
uniform int seg_patch_mirror[9];

// Layer 2: Points
uniform float points = 0.0;

// Layer 3: White Spotting & Blaze
uniform int white_style = 0;
uniform bool mirror_white = false;
uniform float spotting = 0.0;
uniform float blaze = 0.0;

// Layer 4: Eye Halo (outer lighter glow / spectacles / mask)
uniform int eye_halo_var = 1;
uniform float eye_halo_amt = 0.65;
uniform vec4 eye_halo_color : source_color = vec4(1.0, 0.94, 0.83, 1.0);

// Layer 5: Eye Rim (tight eyelid / socket highlight hugging eyeball)
uniform int eye_rim_var = 1;
uniform float eye_rim_amt = 0.95;
uniform vec4 eye_rim_color : source_color = vec4(0.11, 0.08, 0.07, 1.0);
uniform float eye_rim_thick = 0.32;
uniform float eye_rim_upper = 0.45;
uniform float eye_rim_soft = 0.12;

// Layer 5: Ear Rims
uniform int ear_rim_var = 0;
uniform float ear_rim_amt = 1.0;
uniform vec4 ear_rim_color : source_color = vec4(0.18, 0.16, 0.20, 1.0);

// Layer 6: Chin & Muzzle
uniform int chin_var = 1;
uniform float chin_amt = 0.85;
uniform vec4 chin_color : source_color = vec4(1.0, 0.96, 0.91, 1.0);

// Layer 7: Chest & Belly
uniform int chest_var = 2;
uniform float chest_amt = 0.45;
uniform vec4 chest_color : source_color = vec4(1.0, 0.96, 0.91, 1.0);

// Layer 8: Paws & Socks
uniform int paw_var = 0;
uniform float paw_amt = 1.0;
uniform vec4 paw_color : source_color = vec4(1.0, 0.96, 0.91, 1.0);

// Layer 9: Tail Tip
uniform int tail_tip_var = 0;
uniform float tail_tip_amt = 1.0;
uniform vec4 tail_tip_color : source_color = vec4(1.0, 0.96, 0.91, 1.0);

// Layer 10: Whisker Points
uniform int whisker_pt_var = 0;
uniform float whisker_pt_amt = 0.85;
uniform vec4 whisker_pt_color : source_color = vec4(0.22, 0.17, 0.16, 1.0);

// 3D Whiskers
uniform int whisker_var = 0;
uniform vec4 whisker_color : source_color = vec4(1.0, 0.96, 0.91, 1.0);

// Inner Ear & Style
uniform float ear_depth = 0.55;
uniform int ear_fur_mask = 2;
uniform float ear_fur_amt = 0.85;
uniform float seed = 1.0;
uniform float painterly = 0.85;
uniform float belly_lift = 0.0;
uniform float dorsal_shade = 0.0;
uniform int inspect = 0;

vec3 hash33(vec3 p3) {
    p3 = fract(p3 * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yxz + 33.33);
    return fract((p3.xxy + p3.yxx) * p3.zyx);
}

float noise3(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float n000 = hash33(i + vec3(0.0, 0.0, 0.0)).x;
    float n100 = hash33(i + vec3(1.0, 0.0, 0.0)).x;
    float n010 = hash33(i + vec3(0.0, 1.0, 0.0)).x;
    float n110 = hash33(i + vec3(1.0, 1.0, 0.0)).x;
    float n001 = hash33(i + vec3(0.0, 0.0, 1.0)).x;
    float n101 = hash33(i + vec3(1.0, 0.0, 1.0)).x;
    float n011 = hash33(i + vec3(0.0, 1.0, 1.0)).x;
    float n111 = hash33(i + vec3(1.0, 1.0, 1.0)).x;
    float nx00 = mix(n000, n100, f.x);
    float nx10 = mix(n010, n110, f.x);
    float nx01 = mix(n001, n101, f.x);
    float nx11 = mix(n011, n111, f.x);
    return mix(mix(nx00, nx10, f.y), mix(nx01, nx11, f.y), f.z);
}

float fbm3(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 3; i++) {
        v += a * noise3(p);
        p = p * 2.03 + vec3(17.1, 31.7, 11.3);
        a *= 0.5;
    }
    return v;
}

vec2 worley3(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    float d1 = 8.0;
    float d2 = 8.0;
    for (int z = -1; z <= 1; z++) {
        for (int y = -1; y <= 1; y++) {
            for (int x = -1; x <= 1; x++) {
                vec3 g = vec3(float(x), float(y), float(z));
                vec3 o = hash33(i + g);
                vec3 r = g + o - f;
                float d = dot(r, r);
                if (d < d1) {
                    d2 = d1;
                    d1 = d;
                } else if (d < d2) {
                    d2 = d;
                }
            }
        }
    }
    return vec2(sqrt(d1), sqrt(d2) - sqrt(d1));
}

float reshape_mask(float m, float cover, float soft) {
    float t = clamp(0.5 - cover, 0.08, 0.92);
    return smoothstep(t - soft, t + soft, m);
}

float dist_seg3(vec3 q, vec3 a, vec3 b) {
    vec3 ab = b - a;
    float t = clamp(dot(q - a, ab) / max(dot(ab, ab), 1e-8), 0.0, 1.0);
    return length(q - (a + ab * t));
}

vec2 ear_strand_layer(float along, float across, float count, float base_len, float bend_amt, float seed_v) {
    float u = across * count;
    float id = floor(u);
    float f = fract(u) - 0.5;
    vec3 h = hash33(vec3(id, seed_v, 17.3));
    float len = base_len * (0.48 + 0.82 * h.x);
    float t = along / max(len, 0.001);
    float curve = (h.y - 0.5) * bend_amt * t * t;
    float half_w = 0.46 * pow(max(0.0, 1.0 - t), 0.72);
    float d = abs(f - curve);
    float m = (1.0 - smoothstep(half_w - 0.07, half_w + 0.05, d)) * smoothstep(1.02, 0.92, t);
    float shade = 0.84 + 0.30 * h.z;
    return vec2(m, shade);
}

vec2 ear_tuft_3(float along, float across, float reach, float s0) {
    vec2 l0 = ear_strand_layer(along, across, 13.0, reach * 1.05, 0.32, s0);
    vec2 l1 = ear_strand_layer(along, across + 0.17, 23.0, reach * 0.92, 0.28, s0 + 7.1);
    vec2 l2 = ear_strand_layer(along, across + 0.41, 38.0, reach * 0.78, 0.24, s0 + 19.7);
    float m = l0.x;
    float sh = l0.y * 0.85;
    sh = mix(sh, l1.y * 0.98, l1.x);
    m = max(m, l1.x);
    sh = mix(sh, l2.y * 1.08, l2.x);
    m = max(m, l2.x);
    return vec2(m, sh);
}

vec2 ear_minimal_tuft(float along, float across, float count, float reach, float s0) {
    vec2 l0 = ear_strand_layer(along, across, count, reach, 0.26, s0);
    vec2 l1 = ear_strand_layer(along, across + 0.37, count * 1.45, reach * 0.72, 0.22, s0 + 13.3);
    float m = max(l0.x, l1.x);
    float sh = mix(l0.y * 0.94, l1.y * 1.06, l1.x);
    return vec2(m, sh);
}

float sample_pat(int pid, vec4 m1, vec4 m2, vec4 m3, vec4 m4, vec4 m5, vec4 m6) {
    if (pid == 1) return m1.r;
    if (pid == 2) return m1.a;
    if (pid == 3) return m2.r;
    if (pid == 4) return m2.a;
    if (pid == 5) return m3.r;
    if (pid == 6) return m3.b;
    if (pid == 7) return m3.a;
    if (pid == 8) return m4.r;
    if (pid == 9) return m5.b;
    if (pid == 10) return m5.a;
    if (pid == 11) return m6.a;
    return 0.0;
}

vec4 sample_atlas(vec2 uv_raw, int slot) {
    vec2 tile = vec2(float(slot % 4), float(slot / 4));
    return texture(nano_atlas, (tile + clamp(uv_raw, vec2(0.0005), vec2(0.9995))) * 0.25);
}

float smax(float a, float b, float k) {
    float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
    return mix(a, b, h) + k * h * (1.0 - h);
}

float patch_blob(vec3 q, vec3 c, vec3 r) {
    return clamp(1.0 - smoothstep(0.52, 1.10, length((q - c) / r)), 0.0, 1.0);
}

float organic_patch(vec3 q, vec3 c, vec3 r, vec3 seed_off, float id) {
    float d0 = length((q - c) / r);
    vec3 off = (hash33(vec3(id * 3.7, 1.9, id * 0.7)) - 0.5) * r * vec3(0.95, 0.85, 0.95);
    vec3 r1 = r * mix(vec3(0.55), vec3(0.82), hash33(vec3(id * 1.3, 5.1, id * 2.3)));
    float d1 = length((q - (c + off)) / r1);
    float h = max(0.22 - abs(d0 - d1), 0.0);
    float d = min(d0, d1) - h * h * 0.65;
    float n_cont = (fbm3(q * 6.5 + seed_off + vec3(id * 2.1, id * 0.7, 1.3)) - 0.5) * 0.52;
    float n_med  = (fbm3(q * 15.0 + seed_off * 1.4 + vec3(3.7, id * 1.9, 5.2)) - 0.5) * 0.24;
    float n_tuft = (fbm3(q * vec3(52.0, 18.0, 52.0) + seed_off + vec3(1.1, 7.3, id)) - 0.5) * 0.16;
    return clamp(1.0 - smoothstep(0.68, 1.00, d + n_cont + n_med + n_tuft), 0.0, 1.0);
}

vec3 rand_pos(float sv, float id, vec3 lo, vec3 hi) {
    return mix(lo, hi, hash33(vec3(sv * 1.37 + id * 7.13, id * 3.91 + 2.3, sv * 0.73 + 5.1)));
}

vec2 eval_3d_calico(int style, vec3 p_in, vec3 seed_off, float painterly_v, float seed_v) {
    vec3 w_macro = vec3(
        fbm3(p_in * 4.2 + seed_off + vec3(1.1, 4.3, 2.7)) - 0.5,
        fbm3(p_in * 4.2 + seed_off + vec3(7.4, 2.1, 9.2)) - 0.5,
        fbm3(p_in * 4.2 + seed_off + vec3(3.8, 8.6, 5.4)) - 0.5
    ) * (0.115 * painterly_v);
    vec3 w_mid = vec3(
        fbm3(p_in * 11.5 + seed_off + vec3(5.2, 1.9, 6.4)) - 0.5,
        fbm3(p_in * 11.5 + seed_off + vec3(8.1, 4.7, 2.3)) - 0.5,
        fbm3(p_in * 11.5 + seed_off + vec3(2.9, 7.3, 9.1)) - 0.5
    ) * (0.040 * painterly_v);
    vec3 w_fur = vec3(
        fbm3(p_in * vec3(54.0, 18.0, 54.0) + seed_off + vec3(2.0, 5.0, 1.0)) - 0.5,
        fbm3(p_in * vec3(54.0, 18.0, 54.0) + seed_off + vec3(6.0, 1.0, 8.0)) - 0.5,
        fbm3(p_in * vec3(54.0, 18.0, 54.0) + seed_off + vec3(4.0, 9.0, 3.0)) - 0.5
    ) * (0.028 * painterly_v);
    vec3 q = p_in + w_macro + w_mid + w_fur;
    float ear_l_pinna = smoothstep(0.055, 0.085, p_in.x) * smoothstep(0.695, 0.735, p_in.y) * smoothstep(0.14, 0.22, p_in.z) * (1.0 - smoothstep(0.36, 0.42, p_in.z));
    float ear_r_pinna = smoothstep(0.055, 0.085, -p_in.x) * smoothstep(0.695, 0.735, p_in.y) * smoothstep(0.14, 0.22, p_in.z) * (1.0 - smoothstep(0.36, 0.42, p_in.z));

    bool seeded = seed_v > 1.5;
    float t_y = clamp((q.y - 0.51) / 0.21, 0.0, 1.0);
    float bw = mix(0.068, 0.016, pow(t_y, 0.85));
    float blaze_w = (1.0 - smoothstep(bw - 0.012, bw + 0.012, abs(q.x))) * smoothstep(0.32, 0.40, q.z) * (1.0 - smoothstep(0.68, 0.75, q.y));
    float muzzle_clear = smoothstep(0.34, 0.42, q.z) * (1.0 - smoothstep(0.545, 0.585, q.y));
    float face_clear = 1.0 - clamp(max(blaze_w, muzzle_clear), 0.0, 1.0);
    float tail_zone = smoothstep(-0.24, -0.30, q.z) * smoothstep(0.36, 0.44, q.y);

    float dark_f = 0.0;
    float orange_f = 0.0;

    // Head caps (cover full ears up to tips; seeded variations shift size/polarity)
    vec3 h_jit0 = seeded ? (hash33(vec3(seed_v, 1.3, 4.1)) - 0.5) * vec3(0.03, 0.05, 0.04) : vec3(0.0);
    vec3 h_jit1 = seeded ? (hash33(vec3(seed_v, 6.7, 2.9)) - 0.5) * vec3(0.03, 0.05, 0.04) : vec3(0.0);
    float hr0 = seeded ? mix(0.82, 1.16, hash33(vec3(seed_v, 3.3, 8.1)).x) : 1.0;
    float hr1 = seeded ? mix(0.82, 1.16, hash33(vec3(seed_v, 9.1, 1.7)).y) : 1.0;

    if (style == 3) {
        float head_d = max(patch_blob(q, vec3(0.095, 0.720, 0.290) + h_jit0, vec3(0.115, 0.205, 0.155) * hr0), ear_l_pinna) * face_clear;
        float head_o = max(patch_blob(q, vec3(-0.095, 0.725, 0.290) + h_jit1, vec3(0.115, 0.205, 0.155) * hr1), ear_r_pinna) * face_clear;
        float torso_gate = smoothstep(0.19, 0.27, q.y) * (1.0 - smoothstep(0.08, 0.16, q.z) * (1.0 - smoothstep(0.39, 0.46, q.y)));
        float d_body = 0.0;
        float o_body = 0.0;
        if (!seeded) {
            d_body = smax(
                organic_patch(q, vec3(0.125, 0.395, -0.085), vec3(0.145, 0.155, 0.145), seed_off, 1.0),
                smax(
                    organic_patch(q, vec3(-0.125, 0.375, -0.145), vec3(0.140, 0.150, 0.140), seed_off, 2.0),
                    organic_patch(q, vec3(0.025, 0.480, 0.045), vec3(0.125, 0.115, 0.115), seed_off, 3.0),
                    0.08
                ),
                0.08
            ) * torso_gate;
            o_body = smax(
                smax(
                    organic_patch(q, vec3(0.130, 0.355, 0.045), vec3(0.130, 0.135, 0.115), seed_off, 4.0),
                    organic_patch(q, vec3(0.125, 0.355, -0.215), vec3(0.125, 0.135, 0.115), seed_off, 5.0),
                    0.08
                ),
                smax(
                    organic_patch(q, vec3(0.030, 0.485, -0.075), vec3(0.115, 0.110, 0.095), seed_off, 6.0),
                    organic_patch(q, vec3(-0.130, 0.385, 0.015), vec3(0.145, 0.145, 0.145), seed_off, 7.0),
                    0.08
                ),
                0.08
            ) * torso_gate;
        } else {
            for (int bi = 0; bi < 4; bi++) {
                float fi = float(bi);
                vec3 dc = rand_pos(seed_v, 10.0 + fi, vec3(bi % 2 == 0 ? 0.06 : -0.15, 0.31, -0.23), vec3(bi % 2 == 0 ? 0.15 : -0.06, 0.48, 0.08));
                vec3 dr = rand_pos(seed_v, 20.0 + fi, vec3(0.105, 0.110, 0.100), vec3(0.145, 0.155, 0.145));
                d_body = smax(d_body, organic_patch(q, dc, dr, seed_off, 10.0 + fi), 0.08);
                vec3 oc = rand_pos(seed_v, 30.0 + fi, vec3(bi % 2 == 1 ? 0.06 : -0.15, 0.31, -0.23), vec3(bi % 2 == 1 ? 0.15 : -0.06, 0.48, 0.08));
                vec3 orad = rand_pos(seed_v, 40.0 + fi, vec3(0.105, 0.110, 0.100), vec3(0.145, 0.155, 0.145));
                o_body = smax(o_body, organic_patch(q, oc, orad, seed_off, 20.0 + fi), 0.08);
            }
            d_body *= torso_gate;
            o_body *= torso_gate;
        }
        float t_split = seeded ? mix(0.48, 0.68, hash33(vec3(seed_v, 11.3, 2.9)).x) : 0.63;
        float t_dark = max(1.0 - smoothstep(0.45, 0.49, q.y), smoothstep(t_split - 0.02, t_split + 0.02, q.y)) * tail_zone;
        float t_orange = smoothstep(0.44, 0.48, q.y) * (1.0 - smoothstep(t_split, t_split + 0.04, q.y)) * tail_zone;
        dark_f = max(max(head_d, d_body), t_dark);
        orange_f = max(max(head_o, o_body), t_orange);
    } else if (style == 4) {
        float head_d = max(patch_blob(q, vec3(0.095, 0.725, 0.290) + h_jit0, vec3(0.105, 0.195, 0.140) * hr0), ear_l_pinna) * face_clear;
        float head_o = max(patch_blob(q, vec3(-0.095, 0.725, 0.290) + h_jit1, vec3(0.105, 0.195, 0.140) * hr1), ear_r_pinna) * face_clear;
        float van_gate = smoothstep(0.26, 0.33, q.y) * (1.0 - smoothstep(0.08, 0.16, q.z));
        float d_body = 0.0;
        float o_body = 0.0;
        if (!seeded) {
            d_body = organic_patch(q, vec3(0.125, 0.400, -0.115), vec3(0.130, 0.125, 0.115), seed_off, 31.0) * van_gate;
            o_body = smax(
                organic_patch(q, vec3(0.120, 0.420, 0.030), vec3(0.105, 0.100, 0.090), seed_off, 32.0),
                smax(
                    organic_patch(q, vec3(-0.125, 0.405, -0.055), vec3(0.125, 0.115, 0.110), seed_off, 33.0),
                    organic_patch(q, vec3(0.0, 0.450, -0.240), vec3(0.115, 0.100, 0.095), seed_off, 34.0),
                    0.06
                ),
                0.06
            ) * van_gate;
        } else {
            for (int bi = 0; bi < 2; bi++) {
                float fi = float(bi);
                vec3 dc = rand_pos(seed_v, 50.0 + fi, vec3(bi == 0 ? 0.06 : -0.15, 0.36, -0.23), vec3(bi == 0 ? 0.15 : -0.06, 0.50, 0.05));
                vec3 dr = rand_pos(seed_v, 60.0 + fi, vec3(0.095, 0.095, 0.090), vec3(0.130, 0.130, 0.120));
                d_body = smax(d_body, organic_patch(q, dc, dr, seed_off, 40.0 + fi), 0.06);
                vec3 oc = rand_pos(seed_v, 70.0 + fi, vec3(bi == 1 ? 0.06 : -0.15, 0.36, -0.23), vec3(bi == 1 ? 0.15 : -0.06, 0.50, 0.05));
                vec3 orad = rand_pos(seed_v, 80.0 + fi, vec3(0.095, 0.095, 0.090), vec3(0.130, 0.130, 0.120));
                o_body = smax(o_body, organic_patch(q, oc, orad, seed_off, 50.0 + fi), 0.06);
            }
            d_body *= van_gate;
            o_body *= van_gate;
        }
        float t_split = seeded ? mix(0.50, 0.68, hash33(vec3(seed_v, 11.3, 2.9)).x) : 0.60;
        float t_dark = smoothstep(t_split - 0.02, t_split + 0.02, q.y) * tail_zone;
        float t_orange = (1.0 - smoothstep(t_split, t_split + 0.04, q.y)) * tail_zone;
        dark_f = max(max(head_d, d_body), t_dark);
        orange_f = max(max(head_o, o_body), t_orange);
    } else if (style == 5) {
        float head_d = max(patch_blob(q, vec3(0.090, 0.725, 0.290) + h_jit0, vec3(0.100, 0.195, 0.135) * hr0), ear_l_pinna) * face_clear;
        float head_o = max(patch_blob(q, vec3(-0.090, 0.715, 0.300) + h_jit1, vec3(0.105, 0.195, 0.135) * hr1), ear_r_pinna) * face_clear;
        float harl_gate = smoothstep(0.24, 0.31, q.y) * (1.0 - smoothstep(0.08, 0.16, q.z));
        float d_body = 0.0;
        float o_body = 0.0;
        if (!seeded) {
            d_body = smax(
                organic_patch(q, vec3(0.130, 0.390, -0.085), vec3(0.135, 0.130, 0.110), seed_off, 61.0),
                smax(
                    organic_patch(q, vec3(-0.125, 0.400, -0.155), vec3(0.135, 0.130, 0.115), seed_off, 62.0),
                    organic_patch(q, vec3(0.025, 0.485, 0.025), vec3(0.105, 0.095, 0.095), seed_off, 63.0),
                    0.06
                ),
                0.06
            ) * harl_gate;
            o_body = smax(
                organic_patch(q, vec3(0.120, 0.400, -0.220), vec3(0.140, 0.135, 0.115), seed_off, 64.0),
                smax(
                    organic_patch(q, vec3(-0.130, 0.400, 0.025), vec3(0.130, 0.125, 0.115), seed_off, 65.0),
                    organic_patch(q, vec3(0.125, 0.395, 0.055), vec3(0.110, 0.105, 0.095), seed_off, 66.0),
                    0.06
                ),
                0.06
            ) * harl_gate;
        } else {
            for (int bi = 0; bi < 3; bi++) {
                float fi = float(bi);
                vec3 dc = rand_pos(seed_v, 90.0 + fi, vec3(bi % 2 == 0 ? 0.06 : -0.15, 0.33, -0.23), vec3(bi % 2 == 0 ? 0.15 : -0.06, 0.49, 0.07));
                vec3 dr = rand_pos(seed_v, 100.0 + fi, vec3(0.100, 0.100, 0.095), vec3(0.140, 0.135, 0.120));
                d_body = smax(d_body, organic_patch(q, dc, dr, seed_off, 70.0 + fi), 0.06);
                vec3 oc = rand_pos(seed_v, 110.0 + fi, vec3(bi % 2 == 1 ? 0.06 : -0.15, 0.33, -0.23), vec3(bi % 2 == 1 ? 0.15 : -0.06, 0.49, 0.07));
                vec3 orad = rand_pos(seed_v, 120.0 + fi, vec3(0.100, 0.100, 0.095), vec3(0.140, 0.135, 0.120));
                o_body = smax(o_body, organic_patch(q, oc, orad, seed_off, 80.0 + fi), 0.06);
            }
            d_body *= harl_gate;
            o_body *= harl_gate;
        }
        float t_split = seeded ? mix(0.50, 0.68, hash33(vec3(seed_v, 11.3, 2.9)).x) : 0.64;
        float t_dark = max(1.0 - smoothstep(0.43, 0.47, q.y), smoothstep(t_split - 0.02, t_split + 0.02, q.y)) * tail_zone;
        float t_orange = smoothstep(0.42, 0.46, q.y) * (1.0 - smoothstep(t_split - 0.01, t_split + 0.03, q.y)) * tail_zone;
        dark_f = max(max(head_d, d_body), t_dark);
        orange_f = max(max(head_o, o_body), t_orange);
    }

    if (seeded && hash33(vec3(seed_v, 9.2, 4.7)).z > 0.5) {
        return vec2(orange_f, dark_f);
    }
    return vec2(dark_f, orange_f);
}

void fragment() {
    vec3 hi = texture(rest_pos_hi, UV).rgb;
    vec3 lo = texture(rest_pos_lo, UV).rgb;
    vec3 norm_p = (hi * 65280.0 + lo * 255.0) / 65535.0;
    vec3 p = mix(vec3(-0.25, -0.02, -0.52), vec3(0.25, 0.85, 0.52), norm_p);
    vec4 rn_sample = texture(rest_norm, UV);
    vec3 n = normalize(rn_sample.rgb * 2.0 - 1.0);
    float is_whisker = smoothstep(0.35, 0.65, rn_sample.a);

    vec4 f = texture(face_map, UV);
    vec4 h = texture(features, UV);
    vec4 t = texture(torso, UV);

    vec2 uv_flip = vec2(1.0 - UV.x, UV.y);
    vec2 uv_white = mirror_white ? uv_flip : UV;

    vec4 nm1_0 = sample_atlas(UV, 0);
    vec4 nm2_0 = sample_atlas(UV, 1);
    vec4 nm3_0 = sample_atlas(UV, 2);
    vec4 nm4_0 = sample_atlas(UV, 3);
    vec4 nm5_0 = sample_atlas(UV, 4);
    vec4 nm6_0 = sample_atlas(UV, 5);
    vec4 nm1_1 = sample_atlas(uv_flip, 0);
    vec4 nm2_1 = sample_atlas(uv_flip, 1);
    vec4 nm3_1 = sample_atlas(uv_flip, 2);
    vec4 nm4_1 = sample_atlas(uv_flip, 3);
    vec4 nm5_1 = sample_atlas(uv_flip, 4);
    vec4 nm6_1 = sample_atlas(uv_flip, 5);

    vec3 seed_off = hash33(vec3(seed * 1.37, seed * 0.71 + 13.7, seed * 2.13 + 5.1)) * 37.0;
    float bristle = (fbm3(p * 16.0 + seed_off) - 0.5) * 0.08 * painterly;
    vec3 asym = vec3(0.0, 0.0, sign(p.x) * 0.035 * hash33(vec3(seed, 9.1, 4.3)).x);
    vec3 flow_warp = vec3((fbm3(p * 8.5 + seed_off) - 0.5) * 0.018 * painterly);
    vec3 pw = p + flow_warp + asym;

    float ax = abs(p.x);
    float face = smoothstep(0.41, 0.53, p.y) * smoothstep(0.12, 0.28, p.z);
    float tail = smoothstep(-0.28, -0.36, p.z) * smoothstep(0.37, 0.51, p.y);
    float limbs = 1.0 - smoothstep(0.17, 0.31, p.y);
    float exclude = clamp(f.r + f.g + f.b + f.a + h.r + h.g, 0.0, 1.0);
    float ex_face = clamp(f.r + f.g + f.b + f.a + h.r, 0.0, 1.0);
    float ear_raw = clamp(f.b + f.a, 0.0, 1.0);
    float ear_open = smoothstep(0.18, 0.58, ear_raw);

    // --- 9-SEGMENT 3D REST-SPACE WEIGHTS ---
    float seg_n = ((fbm3(p * 18.0 + seed_off) - 0.5) * 0.030 + (fbm3(p * 48.0 + seed_off) - 0.5) * 0.014) * painterly;
    float head_w = smoothstep(0.155, 0.192, p.z + seg_n * 0.7) * smoothstep(0.415, 0.452, p.y + seg_n * 0.7);
    float head_front = smoothstep(0.265, 0.305, p.z + seg_n * 0.6);
    float brow_split = smoothstep(0.585, 0.625, p.y + seg_n * 0.6);
    float tail_w = (1.0 - head_w) * smoothstep(-0.275, -0.312, p.z + seg_n * 0.6) * smoothstep(0.385, 0.432, p.y + seg_n * 0.6);
    float body_rem = max(0.0, 1.0 - head_w - tail_w);
    float fl_zone = body_rem * (1.0 - smoothstep(0.245, 0.285, p.y + seg_n)) * smoothstep(0.055, 0.095, p.z + seg_n * 0.7);
    float hl_zone = body_rem * (1.0 - smoothstep(0.245, 0.285, p.y + seg_n)) * smoothstep(-0.045, -0.085, p.z + seg_n * 0.7);
    float side_l = smoothstep(-0.008, 0.008, p.x);
    float side_r = 1.0 - side_l;

    float seg_w[9];
    seg_w[0] = head_w * head_front * brow_split;             // Forehead
    seg_w[1] = head_w * head_front * (1.0 - brow_split);     // Cheeks
    seg_w[2] = head_w * (1.0 - head_front);                  // Head-Back / Nape
    seg_w[4] = fl_zone * side_l;                             // Foreleg L
    seg_w[5] = fl_zone * side_r;                             // Foreleg R
    seg_w[6] = hl_zone * side_l;                             // Hindleg L
    seg_w[7] = hl_zone * side_r;                             // Hindleg R
    seg_w[8] = tail_w;                                       // Tail
    seg_w[3] = max(0.0, 1.0 - (seg_w[0] + seg_w[1] + seg_w[2] + seg_w[4] + seg_w[5] + seg_w[6] + seg_w[7] + seg_w[8])); // Torso

    // --- 0: PATTERN MASK (9-segment Nano / Baseline masks) ---
    float raw_pat = 0.0;
    float raw_core = 0.0;
    float is_ticked_w = 0.0;
    float str_pat = 0.0;
    for (int si = 0; si < 9; si++) {
        float w = seg_w[si];
        if (w > 0.0001) {
            int sp = seg_pattern[si];
            int eff_pat = sp == 0 ? pattern : (sp - 1);
            bool eff_mir = (seg_mirror[si] == 1) ? !mirror_pattern : mirror_pattern;
            vec4 m1 = eff_mir ? nm1_1 : nm1_0;
            vec4 m2 = eff_mir ? nm2_1 : nm2_0;
            vec4 m3 = eff_mir ? nm3_1 : nm3_0;
            vec4 m4 = eff_mir ? nm4_1 : nm4_0;
            vec4 m5 = eff_mir ? nm5_1 : nm5_0;
            vec4 m6 = eff_mir ? nm6_1 : nm6_0;
            float sraw = sample_pat(eff_pat, m1, m2, m3, m4, m5, m6);
            raw_pat += w * sraw;
            if (eff_pat == 5) raw_core += w * m3.g;
            if (eff_pat == 8) is_ticked_w += w;
            str_pat += w * seg_strength[si];
        }
    }
    float pat_sharp = reshape_mask(raw_pat, pattern_cover, edge_soft);
    float pat_tick = clamp(raw_pat + pattern_cover, 0.0, 1.0);
    float pat_mask = mix(pat_sharp, pat_tick, is_ticked_w) * (1.0 - exclude) * pattern_strength * clamp(str_pat, 0.0, 1.0);
    float core_mask = reshape_mask(raw_core, pattern_cover, edge_soft) * (1.0 - exclude) * pattern_strength * clamp(str_pat, 0.0, 1.0);

    // --- 2: POINTS MASK (Siamese / Ragdoll / Himalayan diamond face, ears, stockings, tail) ---
    float pt_face_d = length(vec2(ax / 0.125, (p.y - 0.562) / 0.105));
    float pt_face = (1.0 - smoothstep(0.65, 1.08, pt_face_d)) * smoothstep(0.30, 0.42, p.z);
    float pt_ears = head_w * smoothstep(0.65, 0.77, p.y);
    float pt_legs = (fl_zone + hl_zone) * (1.0 - smoothstep(0.05, 0.25, p.y));
    float pt_tail = tail_w;
    float pt_mask = clamp(max(max(pt_face, pt_ears), max(pt_legs, pt_tail)), 0.0, 1.0) * points;

    // --- 3: WHITE SPOTTING (Nano Mantle / Ragdoll / Van / Harlequin / Cap & Saddle) + BLAZE ---
    float m_white = 0.0;
    if (white_style == 0) m_white = mirror_white ? nm2_1.g : nm2_0.g;
    else if (white_style == 1) m_white = mirror_white ? nm4_1.g : nm4_0.g;
    else if (white_style == 2) m_white = mirror_white ? nm5_1.r : nm5_0.r;
    else if (white_style == 3) m_white = mirror_white ? nm5_1.g : nm5_0.g;
    else if (white_style == 4) m_white = mirror_white ? nm6_1.b : nm6_0.b;
    float wt = clamp(1.0 - spotting, 0.05, 0.95);
    float spot_m = smoothstep(wt - edge_soft, wt + edge_soft, m_white) * step(0.001, spotting);
    float blaze_m = 0.0;
    if (blaze > 0.001) {
        float y_bot = mix(0.556, 0.520, blaze);
        float y_top = mix(0.625, 0.755, pow(blaze, 0.75));
        float t_y = clamp((p.y - y_bot) / max(0.02, y_top - y_bot), 0.0, 1.0);
        float base_flare = (1.0 - smoothstep(0.515, 0.578, p.y)) * mix(0.010, 0.042, blaze);
        float bridge_w = mix(0.011, 0.027, blaze) * (1.0 - 0.15 * smoothstep(0.56, 0.62, p.y));
        float bw = (bridge_w + base_flare) * pow(clamp(1.0 - t_y, 0.0, 1.0), 0.72);
        float b_noise = (fbm3(pw * vec3(28.0, 16.0, 22.0) + seed_off + vec3(5.2, 1.9, 3.7)) - 0.5) * 0.0085 * painterly;
        float b_edge = mix(0.0035, 0.011, edge_soft);
        float bx = 1.0 - smoothstep(bw - b_edge, bw + b_edge, ax + b_noise);
        float by = smoothstep(y_bot - 0.010, y_bot + 0.012, p.y) * (1.0 - smoothstep(y_top - 0.014, y_top + 0.006, p.y + b_noise * 1.4));
        float bz = smoothstep(0.32, 0.40, p.z);
        blaze_m = bx * by * bz * smoothstep(0.0, 0.12, blaze) * (1.0 - clamp(ex_face + is_whisker, 0.0, 1.0));
    }
    float white_m = max(spot_m, blaze_m);

    // Shared 3D eyeball-to-eyelid SDF (exact fitted eyeball sphere)
    vec3 eye_sc = vec3(0.07013, 0.60120, 0.39955);
    vec3 eye_dv = vec3(ax, p.y, p.z) - eye_sc;
    float eye_dist = length(eye_dv);
    float d_sph = eye_dist - 0.06388;
    vec3 rad_dir = eye_dv / max(eye_dist, 1e-5);
    vec3 n_sym = vec3(n.x * (p.x < 0.0 ? -1.0 : 1.0), n.y, n.z);
    float dot_rn = dot(rad_dir, n_sym);
    float surf_grad = clamp(sqrt(max(1.0 - dot_rn * dot_rn, 0.0)), 0.45, 1.0);
    float d_rim = d_sph <= 0.0 ? d_sph : d_sph / surf_grad;
    vec2 e_rel = vec2(ax - 0.0823, p.y - 0.6051);
    vec2 e_dir = normalize(e_rel + vec2(1e-5, 0.0));
    float eye_ex = (1.0 - clamp(f.r + f.g, 0.0, 1.0)) * smoothstep(0.32, 0.39, p.z);

    // --- 4: EYE HALO (outer lighter glow / spectacles / mask) ---
    float eye_halo_m = 0.0;
    if (eye_halo_var > 0) {
        if (eye_halo_var == 1) {
            // Soft Eye Halo: gentle luminous glow wrapping around the socket, softening over nose bridge
            float soft_glow = smoothstep(0.034, 0.005, d_sph);
            float bridge_fade = mix(0.45, 1.0, smoothstep(0.012, 0.034, ax));
            eye_halo_m = soft_glow * bridge_fade;
        } else if (eye_halo_var == 2) {
            // Crisp Spectacles: distinct tabby spectacle ring outside the eyelid rim
            eye_halo_m = smoothstep(0.024, 0.014, d_sph);
        } else if (eye_halo_var == 3) {
            // Under-Eye & Brow Glow: soft crescent beneath eye + twin pale eyebrow dots
            float under = smoothstep(0.028, 0.005, d_sph) * smoothstep(0.25, -0.35, e_dir.y);
            float brow_dot = 1.0 - smoothstep(0.65, 1.05, length(vec2((ax - 0.062) / 0.017, (p.y - 0.668) / 0.012)));
            eye_halo_m = max(under, brow_dot);
        } else if (eye_halo_var == 4) {
            // Bandit Mask: connected across both sockets & nose bridge
            float bridge = (1.0 - smoothstep(0.042, 0.062, ax)) * smoothstep(0.572, 0.590, p.y) * (1.0 - smoothstep(0.625, 0.642, p.y)) * smoothstep(0.40, 0.43, p.z);
            eye_halo_m = max(smoothstep(0.042, 0.024, d_sph), bridge);
        } else if (eye_halo_var == 5) {
            // Panda Patches: rounded oversized eye patches
            eye_halo_m = 1.0 - smoothstep(0.80, 1.04, length(vec2((ax - 0.082) / 0.068, (p.y - 0.592) / 0.072)));
        }
        eye_halo_m = clamp(eye_halo_m * eye_ex * eye_halo_amt, 0.0, 1.0);
    }

    // --- 5: EYE RIM (tight dark eyelid / socket contour literally hugging eyeball) ---
    float eye_rim_m = 0.0;
    if (eye_rim_var > 0) {
        float base_w = mix(0.0014, 0.0085, eye_rim_thick);
        float upper_add = mix(0.0, 0.0080, eye_rim_upper) * (0.40 + 0.85 * eye_rim_thick);
        float soft_w = mix(0.0008, 0.0075, eye_rim_soft);
        float top_arc = smoothstep(-0.12, 0.72, e_dir.y);

        if (eye_rim_var == 1) {
            // Lash Rim: crisp lower rim + user-tunable upper eyelid lash emphasis
            float w = base_w + upper_add * top_arc;
            eye_rim_m = smoothstep(w + soft_w, w - soft_w * 0.55, d_rim);
        } else if (eye_rim_var == 2) {
            // Even Tight Rim: uniform 360 deg ink outline around eyeball
            float w = base_w + upper_add * 0.25 * top_arc;
            eye_rim_m = smoothstep(w + soft_w, w - soft_w * 0.55, d_rim);
        } else if (eye_rim_var == 3) {
            // Cat-Eye Wing: Lash Rim + outer corner flick scaled by thickness & upper lash
            float w = base_w + upper_add * top_arc;
            float rim = smoothstep(w + soft_w, w - soft_w * 0.55, d_rim);
            float wing_len = mix(0.018, 0.042, clamp(eye_rim_thick * 0.65 + eye_rim_upper * 0.35, 0.0, 1.0));
            float wt = clamp((ax - 0.114) / max(wing_len, 0.005), 0.0, 1.0);
            float wing_y = 0.606 + wt * (0.006 + 0.008 * eye_rim_upper);
            float wing_hw = mix(base_w * 1.15 + upper_add * 0.45, 0.0008, wt);
            float wing = smoothstep(0.110, 0.118, ax) * (1.0 - smoothstep(0.114 + wing_len - 0.005, 0.114 + wing_len + 0.003, ax)) * (1.0 - smoothstep(wing_hw * 0.45, wing_hw + soft_w, abs(p.y - wing_y)));
            eye_rim_m = max(rim, wing);
        } else if (eye_rim_var == 4) {
            // Corner Accents: fine bottom center, accented inner tear-duct & outer corner + upper lid
            float corners = smoothstep(0.30, 0.90, abs(e_dir.x));
            float w = base_w * (0.65 + 0.55 * corners) + upper_add * max(top_arc, corners * 0.65);
            eye_rim_m = smoothstep(w + soft_w, w - soft_w * 0.55, d_rim);
        } else if (eye_rim_var == 5) {
            // Smokey Crease: crisp inner rim + wider soft outer shadow controlled by thickness & softness
            float w = base_w + upper_add * top_arc;
            float core = smoothstep(w + soft_w * 0.8, w - soft_w * 0.4, d_rim);
            float haze_w = w * 1.75 + 0.004;
            float haze = smoothstep(haze_w + soft_w * 2.2, w * 0.6, d_rim) * 0.55;
            eye_rim_m = max(core, haze);
        }
        eye_rim_m = clamp(eye_rim_m * eye_ex * eye_rim_amt, 0.0, 1.0);
    }

    // --- 5: EAR RIMS ---
    float ear_rim_m = 0.0;
    if (ear_rim_var > 0) {
        float ear_zone = smoothstep(0.655, 0.695, p.y) * smoothstep(0.072, 0.102, ax) * smoothstep(0.18, 0.24, p.z) * (1.0 - ear_open);
        float eh = clamp((p.y - 0.675) / 0.151, 0.0, 1.0);
        if (ear_rim_var == 1) {
            float rim_edge = smoothstep(0.02, 0.25, ear_raw) * (1.0 - smoothstep(0.25, 0.45, ear_raw));
            float outer_silhouette = smoothstep(0.35, 0.72, abs(n.x) + max(n.y, 0.0)) * smoothstep(0.15, 0.45, eh);
            ear_rim_m = max(rim_edge, outer_silhouette * 0.85) * ear_zone;
        } else if (ear_rim_var == 2) {
            ear_rim_m = smoothstep(0.56 - bristle, 0.72 + bristle, eh) * ear_zone;
        } else if (ear_rim_var == 3) {
            ear_rim_m = ear_zone * smoothstep(0.06, 0.24, eh);
        } else if (ear_rim_var == 4) {
            float d_oc = length(vec2((ax - 0.135) / 0.032, (p.y - 0.745) / 0.036));
            ear_rim_m = smoothstep(-0.15, -0.55, n.z) * (1.0 - smoothstep(0.75, 1.05, d_oc)) * ear_zone;
        } else if (ear_rim_var == 5) {
            float tip_dip = smoothstep(0.66 - bristle, 0.80 + bristle, eh);
            float pencil = smoothstep(0.145, 0.165, ax) * smoothstep(0.35, 0.65, eh);
            ear_rim_m = max(tip_dip, pencil) * ear_zone;
        }
        ear_rim_m = clamp(ear_rim_m * ear_rim_amt, 0.0, 1.0);
    }

    // --- 6: CHIN & MUZZLE ---
    float chin_m = 0.0;
    if (chin_var > 0) {
        float muz_ex = 1.0 - clamp(h.r + f.r + f.g, 0.0, 1.0);
        float peanut = smoothstep(0.18, 0.72, min(1.0, h.g + h.b));
        if (chin_var == 1) {
            chin_m = peanut;
        } else if (chin_var == 2) {
            float broad = (1.0 - smoothstep(0.085, 0.125, ax)) * smoothstep(0.40, 0.45, p.y) * (1.0 - smoothstep(0.535, 0.560, p.y)) * smoothstep(0.32, 0.39, p.z);
            chin_m = max(peanut, broad);
        } else if (chin_var == 3) {
            float smile = (1.0 - smoothstep(0.115, 0.155, ax)) * smoothstep(0.41, 0.46, p.y) * (1.0 - smoothstep(0.545, 0.575, p.y)) * smoothstep(0.28, 0.36, p.z);
            chin_m = max(peanut, smile);
        } else if (chin_var == 4) {
            float goatee = (1.0 - smoothstep(0.055, 0.095, ax)) * smoothstep(0.41, 0.46, p.y) * (1.0 - smoothstep(0.512, 0.530, p.y)) * smoothstep(0.35, 0.42, p.z);
            chin_m = max(smoothstep(0.18, 0.72, h.b), goatee);
        } else if (chin_var == 5) {
            float broad = (1.0 - smoothstep(0.085, 0.125, ax)) * smoothstep(0.40, 0.45, p.y) * (1.0 - smoothstep(0.535, 0.560, p.y)) * smoothstep(0.32, 0.39, p.z);
            float nt_y = clamp((p.y - 0.530) / 0.205, 0.0, 1.0);
            float nbw = (0.024 + (1.0 - smoothstep(0.525, 0.578, p.y)) * 0.030) * pow(clamp(1.0 - nt_y, 0.0, 1.0), 0.72);
            float nb_noise = (fbm3(pw * vec3(28.0, 16.0, 22.0) + seed_off + vec3(5.2, 1.9, 3.7)) - 0.5) * 0.0075 * painterly;
            float nblaze = (1.0 - smoothstep(nbw - 0.005, nbw + 0.005, ax + nb_noise)) * smoothstep(0.520, 0.540, p.y) * (1.0 - smoothstep(0.720, 0.740, p.y + nb_noise)) * smoothstep(0.33, 0.41, p.z);
            chin_m = max(max(peanut, broad), nblaze);
        }
        chin_m = clamp(chin_m * muz_ex * chin_amt, 0.0, 1.0);
    }

    // --- 7: CHEST & BELLY ---
    float chest_m = 0.0;
    if (chest_var == 1) {
        chest_m = (1.0 - smoothstep(0.72, 1.02, length(vec2(ax / 0.068, (p.y - 0.355) / 0.085)))) * smoothstep(0.24, 0.30, p.z);
    } else if (chest_var == 2) {
        chest_m = smoothstep(0.18 - bristle * 0.3, 0.74 + bristle * 0.3, t.r);
    } else if (chest_var == 3) {
        chest_m = smoothstep(0.18 - bristle * 0.3, 0.74 + bristle * 0.3, min(1.0, t.r + t.g));
    } else if (chest_var == 4) {
        float vw = 0.025 + max(p.y - 0.22, 0.0) * 0.42;
        chest_m = smoothstep(0.18, 0.68, t.r) * (1.0 - smoothstep(vw, vw + 0.03, ax));
    } else if (chest_var == 5) {
        float ruff = (1.0 - smoothstep(0.125, 0.165, ax)) * smoothstep(0.22, 0.28, p.y) * (1.0 - smoothstep(0.45, 0.50, p.y)) * smoothstep(0.16, 0.24, p.z);
        chest_m = max(smoothstep(0.16, 0.68, t.r), ruff);
    }
    chest_m = clamp(chest_m * chest_amt, 0.0, 1.0);

    // --- 8: PAWS & SOCKS ---
    float paw_m = 0.0;
    if (paw_var == 1) {
        paw_m = smoothstep(0.20, 0.70, max(t.b, t.a)) * (1.0 - smoothstep(0.026, 0.044, p.y));
    } else if (paw_var == 2) {
        paw_m = smoothstep(0.18 - bristle * 0.3, 0.72 + bristle * 0.3, max(t.b, t.a));
    } else if (paw_var == 3) {
        paw_m = limbs * (1.0 - smoothstep(0.14 - bristle * 0.2, 0.20 + bristle * 0.2, p.y));
    } else if (paw_var == 4) {
        paw_m = max(smoothstep(0.18, 0.72, t.b), limbs * step(p.z, 0.0) * (1.0 - smoothstep(0.14, 0.20, p.y)));
    } else if (paw_var == 5) {
        paw_m = smoothstep(0.18, 0.72, t.b);
    } else if (paw_var == 6) {
        paw_m = smoothstep(0.18, 0.72, t.b) * smoothstep(-0.01, 0.02, p.x);
    } else if (paw_var == 7) {
        paw_m = clamp(fl_zone + hl_zone, 0.0, 1.0);
    }
    float front_sel = smoothstep(-0.02, 0.02, p.z);
    float leg_enable = mix(mix(paw_legs.w, paw_legs.z, side_l), mix(paw_legs.y, paw_legs.x, side_l), front_sel);
    paw_m = clamp(paw_m * leg_enable * paw_amt, 0.0, 1.0);

    // --- 9: TAIL TIP ---
    float tail_m = 0.0;
    if (tail_tip_var > 0) {
        float tail_t = clamp((-p.z - 0.28) / 0.22 * 0.55 + (p.y - 0.42) / 0.39 * 0.45, 0.0, 1.0);
        if (tail_tip_var == 1) {
            tail_m = smoothstep(0.22, 0.72, h.a) * smoothstep(0.72, 0.84, tail_t);
        } else if (tail_tip_var == 2) {
            tail_m = smoothstep(0.18 - bristle * 0.3, 0.72 + bristle * 0.3, h.a);
        } else if (tail_tip_var == 3) {
            tail_m = tail * smoothstep(0.42, 0.55, tail_t);
        } else if (tail_tip_var == 4) {
            float rings = tail * smoothstep(0.18, 0.55, tail_t) * (1.0 - smoothstep(0.62, 0.72, tail_t)) * smoothstep(0.35, 0.65, cos(tail_t * 36.0));
            tail_m = max(smoothstep(0.18, 0.72, h.a), rings);
        } else if (tail_tip_var == 5) {
            tail_m = tail;
        }
        tail_m = clamp(tail_m * tail_tip_amt, 0.0, 1.0);
    }

    // --- 11: WHISKER POINTS (aligned to exact 3D whisker roots) ---
    float wpt_m = 0.0;
    if (whisker_pt_var > 0) {
        vec3 pm = vec3(ax, p.y, p.z);
        float pad_zone = smoothstep(0.12, 0.45, h.g) * (1.0 - is_whisker) * (1.0 - h.r);
        float r_root = whisker_pt_var == 3 ? 0.0030 : 0.0024;
        float d0 = length(pm - vec3(0.04455, 0.54379, 0.48397));
        float d1 = length(pm - vec3(0.04236, 0.53945, 0.48786));
        float d2 = length(pm - vec3(0.04595, 0.53164, 0.48651));
        float root_dots = max(
            1.0 - smoothstep(r_root * 0.62, r_root, d0),
            max(1.0 - smoothstep(r_root * 0.62, r_root, d1),
                1.0 - smoothstep(r_root * 0.62, r_root, d2))
        );
        if (whisker_pt_var == 1 || whisker_pt_var == 3) {
            // 1: Root Follicles (3 exact whisker roots), 3: Bold Root Dots (3)
            wpt_m = root_dots;
        } else if (whisker_pt_var == 2) {
            // 2: Root + Inner Row (3 exact whisker roots + 3 smaller inner muzzle dots)
            float r_in = 0.0020;
            float di0 = length(pm - vec3(0.03346, 0.54470, 0.49170));
            float di1 = length(pm - vec3(0.03200, 0.53737, 0.49414));
            float di2 = length(pm - vec3(0.03004, 0.52956, 0.49414));
            float inner_dots = max(
                1.0 - smoothstep(r_in * 0.62, r_in, di0),
                max(1.0 - smoothstep(r_in * 0.62, r_in, di1),
                    1.0 - smoothstep(r_in * 0.62, r_in, di2))
            ) * 0.85;
            wpt_m = max(root_dots, inner_dots);
        } else if (whisker_pt_var == 4) {
            // 4: Root Dots + Shaded Pads
            wpt_m = max(root_dots, smoothstep(0.20, 0.70, h.g) * 0.35);
        } else if (whisker_pt_var == 5) {
            // 5: Freckle Scatter + Root Dots
            vec2 wf = worley3(p * 115.0 + seed_off);
            float scatter = (1.0 - smoothstep(0.16, 0.28, wf.x)) * 0.75;
            wpt_m = max(root_dots, scatter);
        }
        wpt_m = clamp(wpt_m * pad_zone * whisker_pt_amt, 0.0, 1.0);
    }

    // --- COMPOSITE REORDERABLE 12-LAYER STACK ---
    vec3 coat = base.rgb;
    float patch_vis = 0.0;

    for (int idx = 0; idx < 12; idx++) {
        int lid = layer_order[idx];
        if (lid == 0) {
            float halo = 4.0 * pat_mask * (1.0 - pat_mask) * 0.40 * painterly;
            coat = mix(coat, accent.rgb, clamp(max(core_mask, halo), 0.0, 1.0));
            coat = mix(coat, dark.rgb, pat_mask);
        } else if (lid == 1) {
            vec3 orange_col = mix(accent.rgb, dark.rgb, pat_mask * tabby_bleed * 0.72);
            vec3 dark_col = dark.rgb * (1.0 - pat_mask * tabby_bleed * 0.25);
            float patch_cov_acc = 0.0;
            vec3 patch_col_acc = vec3(0.0);
            for (int si = 0; si < 9; si++) {
                float w = seg_w[si];
                if (w > 0.0001) {
                    int sp = seg_patch[si];
                    int eff_pl = sp == 0 ? patch_layer : (sp - 1);
                    if (eff_pl > 0) {
                        bool eff_mir = (seg_patch_mirror[si] == 1) ? !mirror_patch : mirror_patch;
                        float samt = patch_amount * seg_patch_amt[si] * (1.0 - ex_face);
                        float pcov = 0.0;
                        vec3 pcol = vec3(0.0);
                        if (eff_pl == 1) {
                            vec4 m1 = eff_mir ? nm1_1 : nm1_0;
                            pcov = reshape_mask(m1.g, patch_cover, edge_soft) * samt;
                            float d_frac = smoothstep(0.32, 0.68, m1.b);
                            pcol = mix(orange_col, dark_col, d_frac);
                        } else if (eff_pl == 2) {
                            vec4 m2 = eff_mir ? nm2_1 : nm2_0;
                            float tm = reshape_mask(m2.b, patch_cover, edge_soft);
                            pcov = samt;
                            pcol = mix(dark.rgb, orange_col, tm);
                        } else if (eff_pl == 3 || eff_pl == 4 || eff_pl == 5) {
                            vec2 f3d = eval_3d_calico(eff_pl, vec3(eff_mir ? -p.x : p.x, p.y, p.z), seed_off, painterly, seed);
                            float es3 = min(edge_soft, 0.055);
                            float d_m = reshape_mask(f3d.x, patch_cover, es3);
                            float o_m = reshape_mask(f3d.y, patch_cover, es3);
                            pcov = max(d_m, o_m) * samt;
                            float d_win = smoothstep(-0.014, 0.014, f3d.x - f3d.y);
                            pcol = mix(orange_col, dark_col, d_win);
                        }
                        patch_cov_acc += w * pcov;
                        patch_col_acc += w * pcov * pcol;
                    }
                }
            }
            if (patch_cov_acc > 0.0001) {
                float final_cov = clamp(patch_cov_acc, 0.0, 1.0);
                coat = mix(coat, patch_col_acc / patch_cov_acc, final_cov);
                patch_vis = final_cov;
            }
        } else if (lid == 2) {
            vec3 pt_col = mix(dark.rgb * 1.15, dark.rgb * 0.75, pat_mask * 0.85);
            coat = mix(coat, pt_col, pt_mask);
        } else if (lid == 3) {
            coat = mix(coat, white.rgb, clamp(white_m, 0.0, 1.0));
        } else if (lid == 4) {
            coat = mix(coat, eye_halo_color.rgb, eye_halo_m);
        } else if (lid == 5) {
            coat = mix(coat, eye_rim_color.rgb, eye_rim_m);
        } else if (lid == 6) {
            coat = mix(coat, ear_rim_color.rgb, ear_rim_m);
        } else if (lid == 7) {
            coat = mix(coat, chin_color.rgb, chin_m);
        } else if (lid == 8) {
            coat = mix(coat, chest_color.rgb, chest_m);
        } else if (lid == 9) {
            coat = mix(coat, paw_color.rgb, paw_m);
        } else if (lid == 10) {
            coat = mix(coat, tail_tip_color.rgb, tail_m);
        } else if (lid == 11) {
            coat = mix(coat, whisker_pt_color.rgb, wpt_m);
        }
    }

    // Painterly countershading & subtle mottling
    float countershade = mix(1.04, 0.93, smoothstep(-0.35, 0.70, n.y));
    float mottle = 1.0 + (noise3(p * 3.5 + seed_off) - 0.5) * 0.05 * painterly;
    coat *= mix(1.0, countershade * mottle, painterly);

    // Undercoat / Belly Lift & Dorsal Spine Shading
    float grad_ex = 1.0 - clamp(f.r + f.g + h.r + ear_open + eye_rim_m + is_whisker, 0.0, 1.0);
    if (belly_lift > 0.001) {
        float under_n = smoothstep(0.25, -0.55, n.y + seg_n * 3.0);
        float under_body = max(under_n * (1.0 - smoothstep(0.42, 0.58, p.y)), max(t.g * 0.85, t.r * 0.55));
        float under_m = clamp(under_body * grad_ex * belly_lift, 0.0, 1.0);
        vec3 lifted = mix(coat, mix(white.rgb, min(coat * 1.38 + vec3(0.18, 0.16, 0.13), vec3(1.0)), 0.55), 0.78);
        coat = mix(coat, lifted, under_m);
    }
    if (dorsal_shade > 0.001) {
        float spine_band = (1.0 - smoothstep(0.03, 0.17, ax + seg_n)) * smoothstep(0.15, 0.78, n.y);
        float crown_top = head_w * smoothstep(0.45, 0.88, n.y) * smoothstep(0.60, 0.74, p.y);
        float tail_top = tail_w * smoothstep(0.15, 0.75, n.y);
        float dorsal_m = clamp(max(max(spine_band * (1.0 - head_w), crown_top * 0.75), tail_top * 0.85) * grad_ex * dorsal_shade, 0.0, 1.0);
        vec3 shaded = mix(coat * 0.52, dark.rgb, 0.58);
        coat = mix(coat, shaded, dorsal_m);
    }

    // Nose leather fill (darkened by points) with smooth scalloped double-lobe top matching baseline ref
    float nose_lobe = exp(-pow((ax - 0.0132) / 0.0068, 2.0));
    float nose_drop = smoothstep(0.0155, 0.0232, ax);
    float nose_top_y = 0.5607 + 0.0016 * nose_lobe - 0.0048 * nose_drop * nose_drop;
    float nose_top_clip = smoothstep(nose_top_y + 0.0009, nose_top_y - 0.0009, p.y);
    float nose_lobe_add = nose_top_clip * smoothstep(0.5555, 0.5575, p.y)
                        * (1.0 - smoothstep(0.0205, 0.0226, ax))
                        * smoothstep(0.4910, 0.4940, p.z);
    float nose_m = clamp(max(h.r * nose_top_clip, nose_lobe_add), 0.0, 1.0);
    vec3 nose_col = mix(nose_pad.rgb, vec3(0.032, 0.014, 0.016), points * 0.85);
    coat = mix(coat, nose_col, nose_m);

    // --- NOSE RIM (scalloped 3D nose boundary contour + real sculpted nostril outlines) ---
    float nose_rim_m = 0.0;
    if (nose_rim_var > 0) {
        vec3 pm = vec3(ax, p.y, p.z);
        float nw = mix(0.0008, 0.0040, nose_rim_thick);
        float ns = mix(0.0004, 0.0032, nose_rim_soft);
        vec3 np0 = vec3(0.0000, 0.5420, 0.4926);
        vec3 np1 = vec3(0.0042, 0.5450, 0.4938);
        vec3 np2 = vec3(0.0085, 0.5512, 0.4935);
        vec3 np3 = vec3(0.0176, 0.5518, 0.4952);
        vec3 np4 = vec3(0.0224, 0.5562, 0.4935);
        vec3 np5 = vec3(0.0205, 0.5600, 0.4956);
        vec3 np6 = vec3(0.0132, 0.5623, 0.4974);
        vec3 np6b = vec3(0.0065, 0.5613, 0.4986);
        vec3 np7 = vec3(0.0000, 0.5609, 0.4990);
        float d_bot = min(min(dist_seg3(pm, np0, np1), dist_seg3(pm, np1, np2)),
                          min(dist_seg3(pm, np2, np3), dist_seg3(pm, np3, np4)));
        float d_top = min(min(dist_seg3(pm, np4, np5), dist_seg3(pm, np5, np6)),
                          min(dist_seg3(pm, np6, np6b), dist_seg3(pm, np6b, np7)));
        float d_all = min(d_bot, d_top);

        // Real 3D sculpted nostril pockets (underside wing recesses) instead of fake front slashes
        float nostril_box = smoothstep(0.0065, 0.0095, ax) * (1.0 - smoothstep(0.0185, 0.0225, ax))
                          * smoothstep(0.5475, 0.5500, p.y) * (1.0 - smoothstep(0.5535, 0.5558, p.y))
                          * smoothstep(0.4880, 0.4900, p.z) * (1.0 - smoothstep(0.4965, 0.4988, p.z));
        float nostril_cavity = smoothstep(-0.20, -0.72, n.y) * nostril_box;
        float d_nostril_arc = min(dist_seg3(pm, np2, np3), dist_seg3(pm, np3, vec3(0.0206, 0.5538, 0.4948)));
        float nostril_rim = smoothstep(nw * 1.45 + ns, nw * 0.55, d_nostril_arc) * smoothstep(0.0070, 0.0100, ax);
        float nostril = clamp(max(nostril_cavity * 0.95, nostril_rim), 0.0, 1.0);

        if (nose_rim_var == 1) {
            nose_rim_m = smoothstep(nw + ns, nw - ns * 0.5, d_all);
        } else if (nose_rim_var == 2) {
            nose_rim_m = max(smoothstep(nw + ns, nw - ns * 0.5, d_all), nostril * 0.92);
        } else if (nose_rim_var == 3) {
            nose_rim_m = max(smoothstep(nw + ns, nw - ns * 0.5, d_bot), nostril * 0.95);
        } else if (nose_rim_var == 4) {
            float sw = nw * 1.45 + 0.0012;
            nose_rim_m = smoothstep(sw + ns * 2.2, 0.0, d_all) * 0.65;
        } else if (nose_rim_var == 5) {
            float ridge = smoothstep(0.45, 0.85, nose_m) * smoothstep(0.556, 0.5615, p.y) * (1.0 - smoothstep(0.009, 0.020, ax));
            coat = mix(coat, min(coat * 1.28 + vec3(0.08), vec3(1.0)), ridge * 0.55 * nose_rim_amt);
            nose_rim_m = max(smoothstep(nw + ns, nw - ns * 0.5, d_all), nostril * 0.85);
        }
        nose_rim_m = clamp(nose_rim_m * smoothstep(0.480, 0.486, p.z) * (1.0 - is_whisker) * nose_rim_amt, 0.0, 1.0);
        coat = mix(coat, nose_rim_color.rgb, nose_rim_m);
    }

    // --- MOUTH & MUZZLE LINE (philtrum, sculpted :3 crease, muzzle puff contour) ---
    float mouth_m = 0.0;
    if (mouth_var > 0) {
        vec3 pm = vec3(ax, p.y, p.z);
        float mw = mix(0.0009, 0.0042, mouth_thick);
        float ms = mix(0.0004, 0.0034, mouth_soft);
        float d_phil = min(
            dist_seg3(pm, vec3(0.0000, 0.5415, 0.4926), vec3(0.0000, 0.5335, 0.4907)),
            dist_seg3(pm, vec3(0.0000, 0.5335, 0.4907), vec3(0.0000, 0.5266, 0.4824))
        );
        vec3 m0 = vec3(0.0000, 0.5266, 0.4824);
        vec3 m1 = vec3(0.0066, 0.5218, 0.4834);
        vec3 m2 = vec3(0.0139, 0.5183, 0.4834);
        vec3 m3 = vec3(0.0210, 0.5146, 0.4810);
        vec3 m4 = vec3(0.0285, 0.5129, 0.4795);
        float d_lip_in = min(dist_seg3(pm, m0, m1), dist_seg3(pm, m1, m2));
        float d_lip = min(d_lip_in, min(dist_seg3(pm, m2, m3), dist_seg3(pm, m3, m4)));
        float phil_mask = smoothstep(mw * 0.85 + ms, mw * 0.35, d_phil) * (1.0 - smoothstep(0.30, 0.65, h.r));
        float lip_mask = smoothstep(mw + ms, mw - ms * 0.5, d_lip);

        if (mouth_var == 1) {
            // Classic :3 Mouth (philtrum + sculpted lip crease)
            mouth_m = max(phil_mask, lip_mask);
        } else if (mouth_var == 2) {
            // Smile Flick (:3 mouth + cute upturned corner flick)
            float d_flick = dist_seg3(pm, m4, vec3(0.0352, 0.5156, 0.4785));
            float flick = smoothstep(mw * 0.80 + ms, mw * 0.30, d_flick);
            mouth_m = max(max(phil_mask, lip_mask), flick);
        } else if (mouth_var == 3) {
            // Mouth + Muzzle Edge (:3 mouth + soft outline framing the peanut muzzle puffs)
            float muz_edge = 4.0 * h.g * (1.0 - h.g) * smoothstep(0.455, 0.480, p.z) * smoothstep(0.020, 0.038, ax) * (1.0 - smoothstep(0.545, 0.558, p.y));
            mouth_m = max(max(phil_mask, lip_mask), muz_edge * 0.50);
        } else if (mouth_var == 4) {
            // Soft Lip Crease: gentle feathered shading tucked into the sculpted mouth groove
            float sw = mw * 1.45 + 0.0012;
            mouth_m = smoothstep(sw + ms * 2.4, 0.0, min(d_phil, d_lip)) * 0.60 * (1.0 - smoothstep(0.30, 0.65, h.r));
        } else if (mouth_var == 5) {
            // Grumpy / Flat Mouth: straighter downturned outer lip corners
            float d_grump = min(
                d_lip_in,
                min(dist_seg3(pm, m2, vec3(0.0220, 0.5125, 0.4805)),
                    dist_seg3(pm, vec3(0.0220, 0.5125, 0.4805), vec3(0.0310, 0.5082, 0.4765)))
            );
            mouth_m = max(phil_mask, smoothstep(mw + ms, mw - ms * 0.5, d_grump));
        }
        mouth_m = clamp(mouth_m * smoothstep(0.470, 0.476, p.z) * (1.0 - is_whisker) * mouth_amt, 0.0, 1.0);
        coat = mix(coat, mouth_color.rgb, mouth_m);
    }

    // --- PAW TOE CREASES (exact 3D front & hind toe valleys) ---
    float toe_m = 0.0;
    if (toe_var > 0 && p.y < 0.055) {
        vec3 pm = vec3(ax, p.y, p.z);
        float tw = mix(0.0008, 0.0038, toe_thick);
        float ts = toe_var == 2 ? (tw * 1.6 + 0.0012) : (tw * 0.55 + 0.0005);
        float df1 = min(
            dist_seg3(pm, vec3(0.0535, 0.0070, 0.2560), vec3(0.0530, 0.0250, 0.2640)),
            dist_seg3(pm, vec3(0.0530, 0.0250, 0.2640), vec3(0.0495, 0.0390, 0.2570))
        );
        float df2 = min(
            dist_seg3(pm, vec3(0.0815, 0.0070, 0.2620), vec3(0.0830, 0.0250, 0.2670)),
            dist_seg3(pm, vec3(0.0830, 0.0250, 0.2670), vec3(0.0842, 0.0400, 0.2600))
        );
        float dh1 = min(
            dist_seg3(pm, vec3(0.0905, 0.0070, -0.1380), vec3(0.0878, 0.0250, -0.1290)),
            dist_seg3(pm, vec3(0.0878, 0.0250, -0.1290), vec3(0.0858, 0.0400, -0.1320))
        );
        float dh2 = min(
            dist_seg3(pm, vec3(0.1248, 0.0090, -0.1360), vec3(0.1220, 0.0250, -0.1300)),
            dist_seg3(pm, vec3(0.1220, 0.0250, -0.1300), vec3(0.1185, 0.0390, -0.1320))
        );
        float d_toe = min(min(df1, df2), min(dh1, dh2));
        float top_taper = 1.0 - smoothstep(0.030, 0.042, p.y);
        float front_face = smoothstep(0.15, 0.55, n.z);
        float line = smoothstep(tw + ts, max(tw - ts * 0.4, 0.0), d_toe);
        toe_m = clamp(line * top_taper * front_face * (toe_var == 2 ? 0.65 : 1.0) * toe_amt, 0.0, 1.0);
        coat = mix(coat, toe_color.rgb, toe_m);
    }

    // Inner-ear Skin + 8 Hair-Blade Fur Masks + Ear Fur Color
    float eu = clamp((ax - 0.086) / 0.098, 0.0, 1.0);
    float ev = clamp((p.y - 0.671) / 0.141, 0.0, 1.0);
    float ed = clamp((p.z - 0.280) / 0.052, 0.0, 1.0);

    float hollow = (1.0 - smoothstep(0.05, 0.85, ev)) * 0.55 + (1.0 - smoothstep(0.05, 0.90, ed)) * 0.45;
    vec3 ear_deep = skin.rgb * vec3(0.76, 0.56, 0.58);
    vec3 ear_shaded = mix(skin.rgb * 1.03, ear_deep, clamp(hollow * ear_depth, 0.0, 1.0));
    coat = mix(coat, ear_shaded, ear_open);

    float s_med = ev - eu * 0.32 + 0.10 * eu * eu;
    float s_lat = ev - (1.0 - eu) * 0.28;
    float reach_scale = mix(0.15, 1.0, ear_fur_amt);
    float ear_fade = smoothstep(0.0, 0.12, ear_fur_amt);

    vec2 tuft = vec2(0.0, 1.0);
    if (ear_fur_mask == 1) {
        vec2 tm = ear_tuft_3(eu, s_med, 0.30 * reach_scale, seed + 1.0);
        vec2 tl = ear_tuft_3(1.0 - eu, s_lat, 0.26 * reach_scale, seed + 11.0);
        vec2 tb = ear_tuft_3(ev, eu * 0.9, 0.26 * reach_scale, seed + 23.0);
        tuft.x = max(tm.x, max(tl.x, tb.x));
        tuft.y = mix(mix(tm.y, tl.y, tl.x), tb.y, tb.x);
    } else if (ear_fur_mask == 2) {
        vec2 tm = ear_tuft_3(eu, s_med, 0.68 * reach_scale, seed + 3.0);
        vec2 tb = ear_tuft_3(ev, eu * 0.8, 0.34 * reach_scale, seed + 17.0);
        tuft.x = max(tm.x, tb.x);
        tuft.y = mix(tm.y, tb.y, tb.x * 0.7);
    } else if (ear_fur_mask == 3) {
        vec2 tm = ear_tuft_3(eu, s_med, 0.84 * reach_scale, seed + 5.0);
        vec2 tl = ear_tuft_3(1.0 - eu, s_lat, 0.56 * reach_scale, seed + 19.0);
        vec2 tb = ear_tuft_3(eu * 0.55 + ev * 0.75, ev * 0.65 - eu * 0.55, 0.56 * reach_scale, seed + 31.0);
        tuft.x = max(tm.x, max(tl.x, tb.x));
        tuft.y = mix(mix(tm.y, tl.y, tl.x), tb.y, tb.x * 0.75);
    } else if (ear_fur_mask == 4) {
        vec2 tm = ear_tuft_3(eu, s_med, 0.56 * reach_scale, seed + 7.0);
        tm.x *= 1.0 - smoothstep(0.55, 0.78, ev);
        vec2 tt = ear_tuft_3(1.0 - ev, eu + (1.0 - ev) * 0.25, 0.46 * reach_scale, seed + 29.0);
        tuft.x = max(tm.x, tt.x);
        tuft.y = mix(tm.y, tt.y, tt.x);
    } else if (ear_fur_mask == 5) {
        vec2 tb = ear_minimal_tuft(ev * 0.75 + eu * 0.55, eu * 0.85 - ev * 0.35, 8.5, 0.36 * reach_scale, seed + 41.0);
        tb.x *= 1.0 - smoothstep(0.45, 0.72, eu);
        tuft = tb;
    } else if (ear_fur_mask == 6) {
        vec2 tm = ear_minimal_tuft(eu, s_med, 8.0, 0.50 * reach_scale, seed + 47.0);
        tm.x *= smoothstep(0.04, 0.16, ev) * (1.0 - smoothstep(0.58, 0.78, ev));
        tuft = tm;
    } else if (ear_fur_mask == 7) {
        tuft = ear_minimal_tuft(eu, s_med, 15.0, 0.17 * reach_scale, seed + 53.0);
    }

    float fur_m = clamp(tuft.x * ear_open * ear_fade, 0.0, 1.0);
    coat = mix(coat, coat * 0.86, clamp((1.0 - fur_m) * smoothstep(0.0, 0.4, tuft.x) * ear_open * ear_fade, 0.0, 1.0));
    vec3 ear_fur_shaded = ear_fur_color.rgb * tuft.y * mix(1.03, 0.88, clamp(hollow * 0.45, 0.0, 1.0));
    coat = mix(coat, ear_fur_shaded, fur_m);

    // 3D Whiskers
    if (whisker_var > 0 && is_whisker > 0.01) {
        float wt = clamp((ax - 0.045) / 0.160, 0.0, 1.0);
        vec3 w_col = whisker_color.rgb;
        if (whisker_var == 2) {
            w_col = mix(dark.rgb * 0.75, whisker_color.rgb, smoothstep(0.15, 0.85, wt));
        } else if (whisker_var == 3) {
            w_col = mix(whisker_color.rgb, dark.rgb * 0.75, smoothstep(0.15, 0.85, wt));
        }
        coat = mix(coat, w_col, is_whisker);
    }

    if (inspect > 0) {
        if (inspect == 6) {
            vec3 seg_cols[9];
            seg_cols[0] = vec3(0.95, 0.45, 0.45);
            seg_cols[1] = vec3(0.95, 0.72, 0.35);
            seg_cols[2] = vec3(0.82, 0.45, 0.88);
            seg_cols[3] = vec3(0.45, 0.78, 0.55);
            seg_cols[4] = vec3(0.35, 0.72, 0.95);
            seg_cols[5] = vec3(0.28, 0.48, 0.90);
            seg_cols[6] = vec3(0.92, 0.52, 0.72);
            seg_cols[7] = vec3(0.68, 0.42, 0.78);
            seg_cols[8] = vec3(0.92, 0.90, 0.42);
            vec3 sc = vec3(0.0);
            for (int si = 0; si < 9; si++) {
                sc += seg_cols[si] * seg_w[si];
            }
            COLOR = vec4(clamp(sc, 0.0, 1.0), 1.0);
        } else {
            float ess = max(max(max(eye_halo_m, eye_rim_m), max(nose_rim_m, max(mouth_m, toe_m))), max(ear_rim_m, max(max(chin_m, chest_m), max(max(paw_m, tail_m), wpt_m))));
            float m = inspect == 1 ? white_m : (inspect == 2 ? max(pat_mask, patch_vis) : (inspect == 3 ? pt_mask : (inspect == 4 ? clamp(ear_open * 0.35 + fur_m * 0.65, 0.0, 1.0) : ess)));
            COLOR = vec4(vec3(clamp(m, 0.0, 1.0)), 1.0);
        }
    } else {
        COLOR = vec4(clamp(coat, 0.0, 1.0), 1.0);
    }
}
