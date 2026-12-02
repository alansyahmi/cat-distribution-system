# CADS Stylized Fur R&D

## Checkpoint and branch safety

- Checkpoint commit: `8187ccc` (`Checkpoint Persian fur study before R&D`). It includes the outstanding shoulder-reach morph change and its matching GLB.
- Recovery branch: `backup/fur-current` points to that commit.
- Active work branch: `experiment/stylized-fur`.
- The experiment uses the duplicated Persian source, `tools/procedural_models/persian_cat_fur_study.js`. It does not modify the production `persian_cat.js` or its exported model.

To restore the saved pre-R&D state, switch to `backup/fur-current`. The experiment branch remains independently available.

## Fur Lab

Open `tools/procedural_models/fur_lab.html` from the existing procedural model server. A `Fur R&D Lab` button links to it from both Persian model viewers. The baseline is built directly from the duplicated model's saved defaults. Chest/leg variants retain that model's morphology and other body regions, hide only the existing chest bib clumps and leg-fur meshes, and add the selected experimental treatment to the chest and leg surface patches.

Use the `Show baseline beside experiment` checkbox for an immediate matched comparison. The lab keeps one camera preset, lighting, viewport resolution, and model defaults for both cats. Front, three-quarter, side, and rear buttons can be used before capturing a PNG with `Save view PNG`. Geometry lock count/size are available for A, C, D, and E.

## Technique implementations

| Mode | Technique | What the prototype does | Early visual notes |
| --- | --- | --- | --- |
| Baseline | Current saved treatment | Original study model with its chest and leg clumps visible | Best fidelity to the accepted fur study; this is the control. |
| A | Sculpted geometry | Merged tapered volumetric surface locks | Strong silhouette and depth; early preview showed some detached, pointy tips. Adjust count and size before treating it as a candidate. |
| B | Painted fur | Semi-transparent procedural CanvasTexture on chest/leg surface patches | Directional tonal strokes are visible without extra fur lock geometry; relief and silhouette are limited. |
| C | Geometry + paint | Sculpted locks plus the painted texture | Combines outline depth and internal strokes; current paired view makes cost and overlap easy to inspect. |
| D | Geometry + normal map | Sculpted locks plus stroke normal relief | Normal texture is subtle and lighting-dependent; needs front/side inspection at multiple light directions. |
| E | Lightweight hybrid | Fewer locks plus lower-opacity paint and normal relief | Lowest added geometry among hybrid modes; visual impact is correspondingly subtle. |

All texture work uses browser CanvasTexture and native Three.js materials. There are no individual hairs, shell layers, external fur engines, or changes outside the chest and legs.

## Measurements

The lab reports triangles, renderer draw calls, JavaScript render-submission time, build time, approximate texture bytes, DPR, and visible cat count. CPU frame time discards the first 30 warm-up frames. It is not GPU time. The memory number estimates uncompressed RGBA texture storage and excludes geometry buffers, driver allocations, and GPU-specific compression.

At the open desktop viewer's 1× DPR with one baseline cat, the current scene reported approximately 322,328 triangles, 72 draw calls, 256 KiB of texture storage, and an 869 ms procedural rebuild. The measured warmed render-submission average was about 1.26 ms in that run. The browser environment is a desktop approximation; no physical phone or tablet run has been made, and the page does not expose a GPU timer query.

The lab includes 1/2/4 visible-cat and 1×/1.5×/2× DPR controls so the same comparison can be run at each setting. These results depend on the local device and browser. Do not treat the current desktop number as a mobile pass.

## Evaluation and next decision

The selectable and paired visual comparisons are implemented, but the five methods remain prototypes. The first A preview showed pointy detached roots; its lock count and size were reduced afterward and need another close-up review. B produced visible directional strokes, while C and E are useful combinations to inspect. D's normal response and animation compatibility still need a deliberate light/turning check. The model source contains no live rig or animation in this preview, so animation compatibility has not been measured.

No technique is selected as the winner yet. A physical mobile run, saved view-by-view review for every mode, and the weighted scoring pass (visual resemblance 40%, mobile performance 30%, simplicity 15%, breed adaptability 10%, animation compatibility 5%) are still needed before making a foundation recommendation. The lab is intentionally left on the experiment branch for review; nothing is merged into `main` or `macos-build`.
