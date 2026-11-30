---
name: threejs-modeling
description: Model and refine procedural Three.js characters from image references, with attention to silhouette, proportions, surface detail, and export.
---

# Three.js Modeling

Use this skill when building or refining a character assembled from Three.js geometry, especially when the goal is to match supplied concept art or multi-view renders.

## Reference-led modeling

- First identify which image sets define the design and which define the 3D volume. Keep pose, style, and proportion references distinct when they disagree.
- Compare the model and references from matching front, side, rear, top, and three-quarter views. Match the major silhouette and landmarks before adding small details: head-to-body ratio, back line, belly depth, leg clearance, ear spacing, tail root, and tail curl.
- Treat perspective differences as camera differences unless the same discrepancy appears across views. Do not distort geometry to match a single oblique image.
- Keep a short list of visible mismatches and make a small related group of changes per iteration. Recheck all views after changing proportions because a fix in one view can break another.

## Procedural geometry

- Preserve the model's coordinate system, scale, named parts, and parameter API. Express meaningful proportion changes as morph parameters with clear ranges and defaults.
- Define the underlying anatomy as a hypothetical hairless cat first. Head controls should shape the skull, forehead, brow ridges, eye sockets, cheekbones, muzzle, jaw, and chin; body and limb controls should shape their skeletal and muscular volumes. Add the coat afterward as a separate layer.
- Where a feature has a visibly different upper and lower contour, expose those as independent, smoothly blended controls (for example, upper/lower eye shape and muzzle width/projection). Keep a shared overall control so regional edits remain easy to combine.
- Keep coat-only traits in Fur controls: ruff volume, tail fluff, surface clumps, and wisps should change fur coverage or silhouette without standing in for skull, body, or limb anatomy. A breed's furry outline can soften the final silhouette, but must not conceal the underlying proportions.
- Build soft characters from continuous volumes. Use shaped ellipsoids or custom surfaces where they improve the silhouette; use overlapping parts only when the join stays hidden from the intended views.
- Use surface displacement for broad coat volume and locks or tufts only where they clarify fur direction, break a hard seam, or improve the outline. Keep locks short enough to read as coat clumps; vary their direction with the surface and gravity, and avoid repeated long cones or feather-like blades.
- Recompute or preserve normals after vertex edits. Check winding, intersections, and underside gaps when custom geometry is generated.
- Keep detail proportional to the character and its runtime use. Check the resulting triangle count before increasing strand density or mesh resolution.

## Iteration and export

- Use the project's Three.js viewer and its named camera views when available. Check both the unadorned geometry and the final preview treatment so outlines or lighting do not hide shape problems.
- Keep procedural source authoritative; treat exported GLB files as derived output. Export through the project's existing exporter when it carries scene names, materials, and embedded textures correctly.
- After export, inspect the GLB in the target project or a compatible viewer for scale, orientation, missing materials, normals, and mesh names. Make sure the change improves the reference match without breaking other morph values.

## CaDS Persian model

For this repository, `tools/procedural_models/persian_cat.js` builds the source model and `tools/procedural_models/index.html` provides the preview and GLB export. The cat is Y-up, faces +Z, and uses metres. Keep the accepted round, short-legged, flat-faced Persian direction in `docs/06_decisions/DESIGN_DECISIONS.md` (DEC-032): the concept art is the style and proportion baseline; `references/meshy-persian/` provides useful multi-view volume and fur-flow evidence. The viewer has named reference camera angles and saves the derived base asset to `assets/models/cats/`.

Apply the hairless-anatomy-first rule to Persian morphs: the expressive face shape belongs in Head and Muzzle controls, while `ruffSize` and `tailFluff` belong in Fur. In particular, keep brow ridge prominence, width, arch, height, upper-forehead volume, and the nasal bridge as independent Head morphs so eye placement and coat puff do not have to fake the skull shape. Blend the bridge continuously from the glabella into the Muzzle-group nose stop rather than adding a detached bump.
