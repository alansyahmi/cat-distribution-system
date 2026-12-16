# Gray Tabby six-view UV study

This is a separate, reviewable UV candidate for the mirrored Gray Tabby model. The practice mesh was not overwritten.

## Files

- `gray_tabby_cat_uv_sensible_candidate.blend` — Blender review scene. The new UV map is active as `UVMap.005`.
- `gray_tabby_cat_uv_sensible_candidate.glb` — matching model export. The added coordinate set is `TEXCOORD_5`.
- `gray_tabby_cat_uv_sensible_atlas.png` — labeled wireframe atlas preview.
- `gray_tabby_cat_uv_sensible_atlas.svg` — vector version of the preview.
- `gray_tabby_cat_uv_sensible_atlas_charts.csv` — triangle counts per view.
- `gray_tabby_cat_uv_sensible_overlap.png` and `.csv` — sampled overlap visualization and counts.
- `tools/procedural_models/build_cat_six_view_uv.py` — repeatable GLB atlas builder.

## Atlas panels

The six panels are left side (+X), right side (-X), top/back (+Y), belly/underside (-Y), face/front (+Z), and rear (-Z). The left and right sides occupy separate spaces so their coat markings can differ even though the source is mirrored. The side panels use the same orientation, with the cat's face to the right.

All 17,010 triangles are assigned to a chart. The review mesh retains its 48 shape keys and five prior UV layers; the new chart layer is an additional sixth layer.

## Limits of this pass

This is a six-direction projection atlas, not a seam-based unwrap. A 512×512 sample found 9.67–16.51% of covered pixels have multiple triangles projected onto them; the side views peak at five layers. The red regions in the overlap preview show where paint may land on hidden depth layers. Treat this as a first layout candidate until those zones are split or otherwise handled.

In the six-view first candidate, the front chart shows the eyes, ears, and muzzle together; its eye, inner-ear, and paw masks are not isolated.

## Anatomy-aware feature UV candidate

The second candidate keeps the six-view UV intact and appends another UV set for easier region painting. It separates the body, head, tail, forelegs, hindlegs, and each paw by surface direction. The 61 labeled charts fit a 9×7 atlas at 2048×2048. The front-view preview helps check the eye and inner-ear targets against the model.

- `gray_tabby_cat_uv_feature_candidate.blend` — Blender review copy with `UVMap.006` active.
- `gray_tabby_cat_uv_feature_candidate.glb` — matching GLB with the new set in `TEXCOORD_6`; all six existing sets (`TEXCOORD_0` through `TEXCOORD_5`) and 48 morph targets are retained.
- `gray_tabby_cat_uv_feature_atlas.png` / `.svg` — labeled region and direction atlas.
- `gray_tabby_cat_uv_feature_charts.csv` — per-chart triangle counts.
- `gray_tabby_cat_uv_feature_front_preview.png` / `.svg` — front-view placement check.
- `gray_tabby_cat_uv_feature_masks/gray_tabby_cat_eye_brush_targets.png` — eye target mask.
- `gray_tabby_cat_uv_feature_masks/gray_tabby_cat_inner_ear_brush_targets.png` — inner-ear target mask.
- `gray_tabby_cat_uv_feature_masks/gray_tabby_cat_paw_region_spatial_mask.png` — paw region mask.
- `gray_tabby_cat_uv_feature_masks/gray_tabby_cat_feature_masks_preview.png` — colored view of all three masks.
- `tools/procedural_models/build_cat_feature_uv.py` — repeatable builder for the GLB, atlas SVG, and mask SVG sources.

The masks use white for selected pixels and black for everything else, aligned to `TEXCOORD_6` / Blender's `UVMap.006`. The eye and inner-ear masks are surface targets placed from the anatomy guide; the mesh does not contain eye or inner-ear selection groups. The paw mask is selected from model-space paw bounds rather than transferred from the Blender vertex groups, so treat all three as editable starting masks and inspect them before using them for final coat paint. The original practice mesh and the first six-view candidate remain unchanged.

A 2048×2048 atlas-wide raster sample found overlap on 1.39% of covered pixels, with at most five triangles at a sampled pixel. Two triangles in the source mesh have zero projected area and remain degenerate in this candidate.

The source GLB has a nonzero default value (`0.796`) for `lower_forelegs_thickness_upper`; it is preserved in the review copy along with the other morph settings.
