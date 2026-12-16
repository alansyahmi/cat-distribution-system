# CaDS Coat Studio

Open `project.godot` in Godot 4.7 and press **F5**. Drag to orbit, scroll to zoom.

For full architecture, mask packing, and pipeline details, see [COAT_DESIGNER_PIPELINE.md](../../docs/05_production/COAT_DESIGNER_PIPELINE.md).

## Quickstart Controls

- **Presets & Breeds:** Pick a curated preset, filter by breed (**Breed Filter**), or click **Roll Breed** to generate a breed-accurate coat. Save, load, or delete custom coats in `resources/coat_presets/custom/`.
- **Patterns & Fur:** Choose from 11 Nano coat patterns, 5 painted base fur styles, **Undercoat / Belly Lift**, **Dorsal Spine Shading**, **Soft fur**, and **Tufts**.
- **Hybrid Patches (`Patch`):**
  - `Nano Calico` / `Nano Tortie` (UV-projected hand-painted turnaround masks)
  - `3D Calico` / `3D Mi-Ke Van` / `3D Harlequin` (seam-free 3D organic patches with **New Seed** variation)
- **9-Segment Mixing & 11-Layer Stack:** Override pattern/patch per body segment (`Head`, `Neck/Chest`, `Torso`, `Back`, `Tail`, `FL`, `FR`, `HL`, `HR`) with independent strength and L/R mirror, and reorder the 11 coat/anatomical layers with **Layer Order** ▲/▼.
- **Eyes:** Customize iris color, **Heterochromia** (odd-eyes), **Pupil Dilation**, and **Dynamic Constriction**.

## Rebuild & Verification

```sh
# Rebake Nano Calico UV channels
/Applications/Blender.app/Contents/Resources/4.5/python/bin/python3.11 tools/coat_pipeline/project_turnaround_mask.py --calico-only

# Godot import, audit, preset roundtrip, and review renders
/Applications/Godot.app/Contents/MacOS/Godot --headless --path tools/coat_lab --import
/Applications/Godot.app/Contents/MacOS/Godot --headless --path tools/coat_lab --script res://audit.gd
/Applications/Godot.app/Contents/MacOS/Godot --path tools/coat_lab -- --export-breed-library
/Applications/Godot.app/Contents/MacOS/Godot --path tools/coat_lab -- --test-presets
/Applications/Godot.app/Contents/MacOS/Godot --path tools/coat_lab -- --baseline-review
/Applications/Godot.app/Contents/MacOS/Godot --path tools/coat_lab -- --variant-review
```
