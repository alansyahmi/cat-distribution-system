# CADS Stylized Fur R&D

## Checkpoint and branch safety

- Checkpoint commit: `8187ccc` (`Checkpoint Persian fur study before R&D`). It includes the outstanding shoulder-reach morph change and its matching GLB.
- Recovery branch: `backup/fur-current` points to that commit.
- Active work branch: `experiment/stylized-fur`.
- The experiment uses the duplicated Persian source, `tools/procedural_models/persian_cat_fur_study.js`. It does not modify the production `persian_cat.js` or its exported model. F uses the Persian concept sheet as its primary reference; the bear-mane image is only construction guidance for overlapping clumps.

To restore the saved pre-R&D state, switch to `backup/fur-current`. The experiment branch remains independently available.

## Fur Lab

Open `tools/procedural_models/fur_lab.html` from the existing procedural model server. A `Fur R&D Lab` button links to it from both Persian model viewers. The baseline is built directly from the duplicated model's saved defaults. F changes only the duplicate's fur settings and leaves its connected coat meshes intact; its region controls tune cheek, neck, body, and tail coverage alongside chest layers and streak properties.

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
| F | Persian coat flow | Tunes native region-aware fur layers and directional streaks while preserving the saved chest and leg geometry | The Persian concept sheet is the primary reference. The bear mane is secondary guidance for clump layering. Controls cover cheek, neck, body, tail, streak length/amount/contrast/shading/density, separate body/tail and chest clump sizes, coat volume, wisps, chest layers/overlap/flow spread, and chest V depth. |
| J | Cel-shaded painted coat | Painted directional strokes and warm toon lighting on the existing smooth coat, with one merged render-only ink contour | Uses `references/concept-arts/gemini_persian_cads.jpg`. J hides the sculpted fur layers; its outline is a display effect, not a fur clump. The base Persian silhouette therefore stays smooth. |

Texture work uses browser CanvasTexture and native Three.js materials. There are no individual hairs or external fur engines. J's single merged inverted-hull outline is a render pass only. The Fur Lab does not overwrite the production GLB. G is now available as a separate fur option in the cat modeller and saves to its own GLB filename.

## Measurements

The lab reports triangles, renderer draw calls, JavaScript render-submission time, build time, approximate texture bytes, DPR, and visible cat count. CPU frame time discards the first 30 warm-up frames. It is not GPU time. The memory number estimates uncompressed RGBA texture storage and excludes geometry buffers, driver allocations, and GPU-specific compression.

### Matched desktop run: one cat, DPR 1

This was a warm run in the same desktop browser, with the same viewport and camera. Counts are scene totals; the experimental modes hide the original chest/leg clump meshes before adding their treatment, so their totals can be lower than baseline even when they add a fur mesh.

| Mode | Triangles | Draw calls | CPU render submission (ms) | Procedural build (ms) | Estimated texture memory |
| --- | ---: | ---: | ---: | ---: | ---: |
| Baseline | 322,328 | 72 | 0.44 | 1,048 | 256 KiB |
| A · Sculpted geometry | 262,004 | 72 | 0.48 | 940 | 256 KiB |
| B · Painted texture | 263,630 | 77 | 0.81 | 954 | 512 KiB |
| C · Geometry + paint | 270,350 | 82 | 0.80 | 884 | 512 KiB |
| D · Geometry + normal | 268,910 | 82 | 0.79 | 888 | 768 KiB |
| E · Lightweight hybrid | 267,050 | 82 | 0.82 | 887 | 768 KiB |
| F · Layered sculptural fur | pending final live capture | target: +1 | pending | pending | shared toon ramp |

The CPU column measures JavaScript render submission, not GPU execution. The texture number estimates uncompressed RGBA storage and excludes geometry buffers, driver allocations, and GPU-specific compression. The browser environment is a desktop approximation; no physical phone or tablet run has been made, and the page does not expose a GPU timer query.

## Experiment G — Layered wraparound mane

The F implementation remains preserved at checkpoint `f9ce5ba`. G is isolated to the Fur Lab and does not alter the production Persian model or its exported GLB.

G keeps the Fur Study duplicate's full base coat across the cheeks, body, belly, legs, and tail. It hides only the older `BodyBib_*` chest clumps, then adds two wraparound flat mane rows: the shorter first row sits high under the chin and overlaps the larger second row. The main row keeps fourteen lower tips and seven neck-seam attachment roots; the upper row starts with eight smaller tips. Both rows ray-fit the duplicate's head, neck, and chest, and the main row continues to follow `chestWidth` and `chestDepth`.

The saved G starting profile is the user's current sculpt: drop 1.00, chest puff 0.05, center V depth 1.25, tip count 14, tip width 1.15, tip sharpness 0.72, root height 0 cm, side wrap 73°, base seam reach 92%, side tuck 2.50 cm, side root rise 5.25 cm, and side blend start 48%. The first row starts enabled at 0.55× size, 0.50 overlap, and 0.05 chest puff. Each row uses a UV-mapped painterly canvas texture that groups adjacent outline tips into broad, multi-point painted locks with baked shadow, brush highlights, and sparse inner strokes. The smaller first row paints in pairs of silhouette tips; the larger second row groups four tips per lock. G exposes Persian ivory, Maine Coon brown tabby, and blue smoke palettes, plus custom lock, shadow, and highlight colors. The rows add only two flat meshes; no individual strands are created.

### Live scene audit: one cat, DPR 1

| Mode | Total triangles | Fur add-on | Visible meshes / draw calls | CPU render submission | Procedural build |
| --- | ---: | ---: | ---: | ---: | ---: |
| G · Two-row wraparound mane | 207,184 | 2,496 tris / 2 draws | 48 / 48 | 0.52 ms | 4,701 ms |

The Fur Lab source retains its body, belly, leg, head, and tail coat. Separate Chest puff and Upper row chest puff sliders control each row's radial clearance from the ray-fitted chest surface. Upper row size and overlap control its reach across the larger second row. The Cat Modeller export removes the legacy chest bib and neck/chin filler while preserving those other coat regions. CPU time measures JavaScript render submission, not GPU execution; physical mobile results remain unmeasured.

The live scene estimate reports about 2,816 KiB of texture memory: the main row uses a 1024×512 painted map, while the smaller first row uses a 512×256 map.

The Cat Modeller's separate **Persis** profile keeps the selected Persian anatomy, the head and tail fur, Sandy's layered leg fur, and both rows from the shared G mane builder. The rows are generated directly on Persis so they follow its anatomy and every G slider rebuilds the visible sheets. Persis hides the older chest bib, neck/chin filler, and duplicate body/belly streak and lock meshes before export.

### G in the cat modeller

The cat modeller's Fur model menu includes `G · Full fur model` and `Persis`. G uses the full Fur Lab coat across the body, belly, legs, head, and tail, with the two-row mane replacing the legacy chest bib and neck/chin filler. Persis uses the same live rows with its Sandy leg coat and selected anatomy. Both use the shared builder and G paint contrast default of 0.3. The G folder exposes silhouette and seam controls, both row puff sliders, upper-row size/overlap, and Persian ivory, Maine Coon brown tabby, blue smoke, or custom lock/shadow/highlight colors. The GLB save action writes G to `assets/models/cats/persian_fur_g.glb` and Persis to `assets/models/cats/persis.glb`; neither changes the production base asset. Both remain optional model presets.

The refreshed full-coat export is `assets/models/cats/persian_fur_g.glb` (about 7.0 MiB): GLB 2.0 with 68 meshes, three embedded textures, both named mane rows, and body, belly, leg, head, and tail coat meshes. It contains no legacy `BodyBib_*`, `Neck*`, or `ChinFill` nodes.

Root height fans the seven seam attachments wider as they rise: at the default 92% base seam reach, the -5 cm endpoint yields 86% reach and the +5 cm endpoint yields 98%. The base seam reach slider remains available for artist adjustment.


## Evaluation and next decision

The selectable and paired visual comparisons are implemented. A–G, H/I, and J remain experiments rather than selected production treatments. The first A preview showed pointy detached roots; its lock count and size were reduced afterward and need another close-up review. B produced visible directional strokes, while C and E are useful combinations to inspect. D's normal response and animation compatibility still need a deliberate light/turning check. F tunes the duplicated Persian coat system and remains available at checkpoint `f9ce5ba`. G now layers a small upper row over its broader main row and exposes painted color choices; both still need multi-view refinement. J supplies painted flow and cel lighting over the smooth base, but cannot reproduce the reference's furry edge without silhouette displacement or fur geometry. No reference match is claimed. The model source contains no live rig or animation in this preview, so animation compatibility has not been measured.

No technique is selected as the winner yet. A physical mobile run, saved view-by-view review for every mode, and the weighted scoring pass (visual resemblance 40%, mobile performance 30%, simplicity 15%, breed adaptability 10%, animation compatibility 5%) are still needed before making a foundation recommendation. The lab is intentionally left on the experiment branch for review; nothing is merged into `main` or `macos-build`.

## Experiments H and I — Korin and Sandy coat silhouettes

H and I are coat-only variants on the duplicated Persian model. H uses Korin's *Dragon Ball Super: Super Hero* turnaround as a silhouette reference for a fuller, rounder pale coat with short, soft edge clumps. I uses Sandy, Gemma's dog in *Dragon Quest XI*, as a reference for a closer-fitting coat with selective edge clumps. Both retain the duplicate's saved anatomy, pale coat color, face, paws, and tail pose.

The Fur Lab exposes shared coat volume, clump density/length/width, and cheek, neck/chest, body/leg, and tail fullness controls. Each mode has its own starting profile and retains slider edits when switching between H and I. Reference links appear in the lab while either mode is selected. These experiments do not modify the production model or GLB.

### Live comparison metrics: one variant beside baseline, DPR 1

| Mode | Scene triangles | Visible meshes / draw calls | Procedural build |
| --- | ---: | ---: | ---: |
| H · Korin plush silhouette | 621,754 | 139 / 139 | 2,067 ms |
| I · Sandy close coat | 585,198 | 137 / 137 | 1,665 ms |

The totals include both cats in the comparison scene. The Fur Lab adds no separate lock meshes for H or I; their coat changes are built into the duplicate's existing coat geometry. The live browser check covered front, side, three-quarter, and rear views for both modes. H read fuller than I, and the tail pose and anatomy stayed fixed. No browser warnings or errors were recorded. A cheek slider edit rebuilt the scene, remained with H after switching to I and back, and was restored to its starting value. CPU submission time varies by view and browser load.

## Experiment J — Cel-shaded painted coat

J uses the requested Persian concept sheet as a coat-paint and lighting reference. It keeps the duplicate's base anatomy, hides its modeled fur locks and layers, paints finer directional strokes onto 16 existing coat surfaces, and uses a warm five-band toon ramp with adjustable light and ink controls. A single merged inverted-hull contour renders around the body, head, cheeks, and legs. The tail keeps its paint but is excluded from the shell to avoid a dark outline at the open tube ends.

This is an art-style pass over the smooth Persian base, not a new fluffy silhouette. Without adding fur clumps or displacing the model, the outline cannot reproduce the concept's jagged fur edge; J focuses on directional coat shading and inked separation.

### Live scene audit: one cat, DPR 1

| Mode | Total triangles | Fur add-on | Ink contour | Visible meshes / draw calls | CPU render submission | Procedural build | Estimated texture memory |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| J · Cel-shaded painted coat | 348,040 | 0 tris / 0 draws | 143,352 tris / 1 draw | 47 / 47 | 0.64 ms | 1,462 ms | 1,280 KiB |

The ink shell adds 143,352 render triangles and one draw call, while the fur add-on remains zero. The browser review covered front, three-quarter, side, and rear views; the tail-end ring artifact was removed by excluding the open tube from the contour shell. CPU time measures JavaScript render submission, not GPU time. The preview is an R&D mode and does not refresh or export the production GLB.
