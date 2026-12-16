# CaDS — Coat Designer & Nano Mask Pipeline

- **Document ID:** DOC-PROD-002
- **Version:** 1.0
- **Status:** Active
- **Branch:** `macos-tripo-build`

## 1. Overview & Visual Goal

The CaDS Coat Designer produces vibrant, hand-painted 3D storybook coats on a single shared modular cat base (`assets/models/cat/cat_base.blend`, 50 shape morphs, `Coat_Paint_UV`) in Godot 4 (`tools/coat_lab/`). A live 2048×2048 SubViewport shader (`coat_gen.gdshader`) composites Nano-projected turnaround masks, 3D world-space painterly patches, procedural anatomical markings, and fur-tuft strands in real time.

## 2. Repository Layout

| Path | Purpose |
|---|---|
| `assets/models/cat/` | Active modular cat source (`cat_base.blend`, `cat_baseline_ref.glb`) |
| `assets/models/_archive/` | Archived modeling/UV studies (`.blend`, `.glb`) |
| `tools/coat_lab/` | Godot 4 Coat Studio (`studio.gd`, `coat_gen.gdshader`, `coat.gdshader`, `tufts.gd`, `audit.gd`, `art/`) |
| `tools/coat_pipeline/` | Python/Blender baking & turnaround projection scripts (`bake_coats.py`, `bake_rest_maps.py`, `bake_painted_fur.py`, `project_turnaround_mask.py`, `bake_breed_masks.py`, `bake_variant_masks.py`, `extract_original_tabby.py`, `clay_turnaround.png`, `turnarounds/`) |
| `resources/coat_presets/` | Saved coat presets: `breeds/<breed_slug>/` (12 breed packs + `_breed.json` rules) and `custom/` |
| `docs/coat_review/` | Visual review renders (`latest/`, `breeds/`, `variants/`, `_archive/`) |

## 3. Coat Generation Architecture

### 64-Channel 4×4 `nano_atlas` Packing
To stay within OpenGL 4.1's 16-sampler limit while supporting all Nano pattern and fur masks, `studio.gd` packs `nano_masks.png` through `nano_masks_6.png` plus `painted_fur.png` / `painted_fur_2.png` into a 4×4 `nano_atlas` (64 channels, 7 samplers total in `coat_gen.gdshader`).

### Nano Coat Patterns & Base Fur Styles
- **11 Nano Coat Patterns:** `None`, `Tiger Tabby`, `Classic Swirl`, `Spotted`, `Baseline Cat D`, `Bengal Rosette`, `Toyger`, `Bullseye Marble`, `Abyssinian Ticked`, `Clouded Rosette`, `Dorsal Marble`, `Broken Mackerel`.
- **Painted Base Fur Styles:** `Smooth`, `Gouache`, `Fluffy`, `Sleek`, `Devon Curly`, `Sphynx Wrinkles`, plus **Undercoat / Belly Lift** and **Dorsal Spine Shading** sliders.

### 9-Segment Coat Mixing
The coat is divided into 9 blendable segments: `Head`, `Neck/Chest`, `Torso`, `Back`, `Tail`, and 4 independent limbs (`FL`, `FR`, `HL`, `HR`). Each segment supports independent pattern/patch overrides, strength, and L/R mirroring.

### Hybrid Patch System (`patch_layer` 0–5)
- `0: None`
- `1: Nano Calico` — UV-projected hand-painted turnaround mask (`project_turnaround_mask.py --calico-only`) with side-primary 360° tail wrapping, `0.022` m inner-ear bleed collar suppression + 3D nearest-neighbor inpainting, and `clean_mask_uv`.
- `2: Nano Tortie` — UV-projected brindle mask.
- `3: 3D Calico`, `4: 3D Mi-Ke Van`, `5: 3D Harlequin` — seam-free 3D world-space `organic_patch(...)` (asymmetric 2-lobe SDF + 3-octave continent/fur-tuft warp), solid ear-pinna coverage (`ear_l_pinna`, `ear_r_pinna`), crisp dark/orange boundaries, and full `Seed` randomization.

### White Spotting, Points & 11-Layer Anatomical Stack
- **White Spotting Styles:** `Solid/Bicolor`, `Tuxedo Mantle`, `High-White Van`, `Cap & Saddle`, `Harlequin`.
- **Points:** Colorpoint masking for Siamese, Ragdoll, and Himalayan coats.
- **Reorderable 11-Layer Stack (`Layer Order` ▲/▼):** `Pattern`, `Patch Overlay`, `Points`, `White Spotting`, `Eye Sockets`, `Ear Rims`, `Chin & Muzzle`, `Chest`, `Paws`, `Tail Tip`, `Whisker Points`, plus 3D `Whiskers` and `Inner Ear` skin + fur masks.
- **Eye System:** Iris/pupil geometry, `Heterochromia` (odd-eyes), `Pupil Dilation`, and `Dynamic Constriction` toggle.

## 4. 12-Breed Variant Library & Preset System

Curated breed packs live under `resources/coat_presets/breeds/<breed_slug>/`:
- `abyssinian`, `american_shorthair`, `bengal`, `british_shorthair`, `devon_rex`, `japanese_bobtail`, `maine_coon`, `persian`, `ragdoll`, `siamese`, `sphynx`, `toyger`

Each pack contains curated `.json` presets and a `_breed.json` ruleset driving **Breed Filter** and **Roll Breed** in Coat Studio. Custom user presets save to `resources/coat_presets/custom/` and are verified via `--test-presets` (`PRESET ROUNDTRIP OK`).

## 5. Pipeline & Verification Commands

### Python / Blender Pipeline
Use Blender's bundled Python (`/Applications/Blender.app/Contents/Resources/4.5/python/bin/python3.11`):

```sh
# Rebake Nano Calico channels only (preserves tabby & classic in nano_masks.png)
/Applications/Blender.app/Contents/Resources/4.5/python/bin/python3.11 tools/coat_pipeline/project_turnaround_mask.py --calico-only

# Other pipeline bakes
/Applications/Blender.app/Contents/Resources/4.5/python/bin/python3.11 tools/coat_pipeline/bake_rest_maps.py
/Applications/Blender.app/Contents/Resources/4.5/python/bin/python3.11 tools/coat_pipeline/bake_breed_masks.py
/Applications/Blender.app/Contents/Resources/4.5/python/bin/python3.11 tools/coat_pipeline/bake_variant_masks.py
/Applications/Blender.app/Contents/Resources/4.5/python/bin/python3.11 tools/coat_pipeline/bake_painted_fur.py
```

### Godot 4.7 Verification
```sh
/Applications/Godot.app/Contents/MacOS/Godot --headless --path tools/coat_lab --import
/Applications/Godot.app/Contents/MacOS/Godot --headless --path tools/coat_lab --script res://audit.gd
/Applications/Godot.app/Contents/MacOS/Godot --path tools/coat_lab -- --export-breed-library
/Applications/Godot.app/Contents/MacOS/Godot --path tools/coat_lab -- --test-presets
/Applications/Godot.app/Contents/MacOS/Godot --path tools/coat_lab -- --baseline-review
/Applications/Godot.app/Contents/MacOS/Godot --path tools/coat_lab -- --variant-review
```

Expected verification outputs:
- `audit.gd`: `Identical channels 24`
- `--export-breed-library`: `Exported 12 breed packs ...`
- `--test-presets`: `PRESET ROUNDTRIP OK`
