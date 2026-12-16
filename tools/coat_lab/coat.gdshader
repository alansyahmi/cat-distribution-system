shader_type spatial;
render_mode cull_disabled;

uniform sampler2D baked_coat : source_color, filter_linear, repeat_disable;
uniform sampler2D face_map : filter_linear, repeat_disable;
uniform sampler2D features : filter_linear, repeat_disable;
uniform sampler2D pads : filter_linear, repeat_disable;
uniform sampler2D fur : filter_linear, repeat_disable;
uniform sampler2D painted_fur : filter_linear, repeat_disable;
uniform sampler2D painted_fur_2 : filter_linear, repeat_disable;

uniform vec4 eye : source_color = vec4(0.93, 0.65, 0.21, 1.0);
uniform bool odd_eyes = false;
uniform vec4 eye_r : source_color = vec4(0.40, 0.72, 1.0, 1.0);
uniform float eye_bright : hint_range(0.0, 1.0) = 0.78;
uniform int eye_style = 0;
uniform float pupil_size : hint_range(0.15, 0.85) = 0.50;
uniform float pupil_slit : hint_range(0.0, 1.0) = 0.15;
uniform float pupil_dilation : hint_range(0.0, 1.0) = 0.50;
uniform vec4 nose_pad : source_color = vec4(0.32, 0.20, 0.22, 1.0);
uniform float points : hint_range(0.0, 1.0) = 0.0;
uniform float softness : hint_range(0.0, 1.0) = 0.9;
uniform int nano_fur_style = 2;
uniform float nano_fur_amt = 0.55;
uniform int inspect = 0;

void fragment() {
    vec4 f = texture(face_map, UV);
    vec4 h = texture(features, UV);
    vec4 p = texture(pads, UV);
    vec4 nap = texture(fur, UV);

    if (inspect > 0) {
        ALBEDO = vec3(0.0);
        EMISSION = texture(baked_coat, UV).rgb;
    } else {
        vec3 coat = texture(baked_coat, UV).rgb;

        if (nano_fur_style > 0 && nano_fur_amt > 0.001) {
            vec3 pf = nano_fur_style <= 3 ? texture(painted_fur, UV).rgb : texture(painted_fur_2, UV).rgb;
            int fidx = nano_fur_style <= 3 ? nano_fur_style : (nano_fur_style - 3);
            float ch = fidx == 1 ? pf.r : (fidx == 2 ? pf.g : pf.b);
            float s = clamp((ch - 0.5) * 2.5, -1.0, 1.0);
            float ear_m = clamp(f.b + f.a, 0.0, 1.0);
            float paint_mask = 1.0 - clamp(f.r + f.g + h.r + max(p.r, p.g) + ear_m, 0.0, 1.0);
            float pw = clamp(nano_fur_amt * paint_mask, 0.0, 1.0);

            float lum = dot(coat, vec3(0.299, 0.587, 0.114));
            float is_light = smoothstep(0.60, 0.90, lum);
            float is_dark = 1.0 - smoothstep(0.10, 0.35, lum);

            vec3 sh_mid = coat * vec3(0.76, 0.65, 0.58);
            vec3 sh_light = coat * vec3(0.84, 0.79, 0.88);
            vec3 sh_dark = coat * vec3(0.62, 0.65, 0.80);
            vec3 sh_col = mix(mix(sh_mid, sh_light, is_light), sh_dark, is_dark);

            vec3 hi_mid = min(coat * vec3(1.18, 1.14, 1.06) + vec3(0.055, 0.045, 0.025), vec3(1.0));
            vec3 hi_light = min(coat + vec3(0.06, 0.055, 0.045), vec3(1.0));
            vec3 hi_dark = min(coat * vec3(1.26, 1.32, 1.46) + vec3(0.075, 0.082, 0.105), vec3(1.0));
            vec3 hi_col = mix(mix(hi_mid, hi_light, is_light), hi_dark, is_dark);

            coat = mix(coat, sh_col, clamp(max(-s, 0.0) * pw, 0.0, 1.0));
            coat = mix(coat, hi_col, clamp(max(s, 0.0) * pw, 0.0, 1.0));
        }

        float facing = clamp(dot(NORMAL, VIEW), 0.0, 1.0);
        float edge = pow(1.0 - facing, 2.7);
        float up = clamp((INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).y * 0.5 + 0.5, 0.0, 1.0);
        vec3 tint = mix(vec3(0.90, 0.87, 0.93), vec3(1.04, 1.01, 0.97), smoothstep(0.15, 0.90, up));
        vec3 ao = mix(vec3(0.80, 0.74, 0.76), vec3(1.0), nap.b);
        float sheen = (nap.g - 0.5) * 0.035;
        vec3 velvet = coat * tint * ao * (1.0 + sheen);
        coat = mix(coat, velvet, softness);

        // Paw pads use nose_pad (darkened by points); nose fill, nose rim, and inner ears come from baked_coat.
        vec3 pad_col = mix(nose_pad.rgb, vec3(0.032, 0.014, 0.016), points * 0.85);
        coat = mix(coat, pad_col, clamp(max(p.r, p.g), 0.0, 1.0));

        float e = clamp(f.r + f.g, 0.0, 1.0);
        vec3 eyes = vec3(0.02);
        float catchlight = 0.0;

        if (e > 0.001) {
            vec2 eye_c = UV.x < 0.5 ? vec2(0.1665, 0.05931) : vec2(0.8335, 0.05931);
            float ex = (UV.x - eye_c.x) / 0.01867;
            float ey = (eye_c.y - UV.y) / 0.01763;
            float er = length(vec2(ex, ey));

            float base_sx = mix(1.0, 0.42, pupil_slit);
            float base_sy = mix(1.0, 1.12, pupil_slit);
            float d_dil = clamp(pupil_dilation, 0.0, 1.0);
            float constrict = clamp((0.5 - d_dil) * 2.0, 0.0, 1.0);
            float dilate = clamp((d_dil - 0.5) * 2.0, 0.0, 1.0);

            float eff_sx = mix(mix(base_sx, 0.16, constrict), 1.0, dilate);
            float eff_sy = mix(mix(base_sy, 1.16, constrict), 1.0, dilate);
            float tip_taper = 1.0 + constrict * 0.65 * ey * ey;
            float pr = length(vec2((ex * tip_taper) / eff_sx, ey / eff_sy));
            float iris_pr = length(vec2(ex / base_sx, ey / base_sy));

            vec3 iris_base = (odd_eyes && UV.x >= 0.5) ? eye_r.rgb : eye.rgb;
            if (eye_style == 0) {
                // Storybook Sclera (Cats A & B): warm cream sclera + fixed iris ring + dilating dark pupil
                vec3 sclera = vec3(0.98, 0.96, 0.91) * mix(1.0, 0.85, smoothstep(0.15, 0.95, ey));
                float iris_r = clamp(pupil_size * 1.28, 0.25, 0.86);
                float iris_m = 1.0 - smoothstep(iris_r - 0.04, iris_r + 0.02, iris_pr);
                float p_rad = mix(mix(pupil_size, pupil_size * 0.82, constrict), iris_r * 0.90, dilate);
                float pupil_m = 1.0 - smoothstep(p_rad - 0.04, p_rad + 0.02, pr);
                vec3 iris_col = iris_base * mix(1.08, 0.68, smoothstep(-0.35, 0.65, ey));
                eyes = mix(sclera, iris_col, iris_m);
                eyes = mix(eyes, vec3(0.035, 0.024, 0.020), pupil_m);
            } else if (eye_style == 1) {
                // Soulful Iris (Cats C & D): full warm colored iris + dilating dark pupil + soft upper-lid shade
                float lid_sh = mix(1.08, mix(0.42, 0.78, eye_bright), smoothstep(-0.25, 0.85, ey));
                vec3 iris_col = iris_base * lid_sh;
                iris_col += iris_base * 0.16 * smoothstep(0.10, -0.75, ey) * smoothstep(0.95, 0.45, er);
                float p_rad = mix(mix(pupil_size, pupil_size * 0.78, constrict), max(pupil_size, 0.84), dilate);
                float pupil_m = 1.0 - smoothstep(p_rad - 0.04, p_rad + 0.02, pr);
                eyes = mix(iris_col, vec3(0.032, 0.022, 0.020), pupil_m);
            } else {
                // Solid Doll Eye: deep warm dark espresso/obsidian eyeball
                float top_sh = mix(1.0, 0.72, smoothstep(-0.2, 0.8, ey));
                eyes = vec3(0.038, 0.026, 0.022) * top_sh;
            }

            float hl1 = 1.0 - smoothstep(0.14, 0.21, length(vec2(ex + 0.28, ey - 0.30)));
            float hl2 = (1.0 - smoothstep(0.05, 0.10, length(vec2(ex - 0.24, ey + 0.25)))) * 0.45;
            catchlight = max(hl1, hl2);
        }

        ALBEDO = mix(coat, eyes, e);
        ROUGHNESS = mix(0.82, 0.16, e);
        EMISSION = e * (vec3(1.0, 0.99, 0.95) * catchlight * 1.05 + 0.06 * eyes);
        float fibre = softness * (1.0 - e) * (1.0 - h.r);
        float glow = edge * (0.28 + 0.72 * up) * mix(0.65, 1.0, nap.b);
        EMISSION += fibre * glow * (0.24 * sqrt(max(coat, vec3(0.0))) + vec3(0.036, 0.028, 0.022));
        SPECULAR = mix(0.24, 0.18, fibre);
    }
}
