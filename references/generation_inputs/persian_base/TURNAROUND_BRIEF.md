# Persian base cat: turnaround brief

Input sheet for generating the shared CaDS cat body (DEC-032) with a
multi-view image-to-3D tool. Style reference:
`references/concept-arts/cads-cat-convepts-2.webp` (the white
"Persian – Flat-Faced Floof").

Save the finished sheet as `references/concept-arts/persian-base-turnaround.png`
(or `.webp`), then run:

```bash
python tools/asset_pipeline/prepare_concept_views.py
```

The script finds the views on its own when the sheet follows the rules below.

## Why each rule matters

| Rule | Reason |
|---|---|
| Plain **mid-grey** background (#8a8a8a) | A white cat on a white background can't be separated cleanly. |
| No text, labels, arrows, sketches, grid or paper texture | Anything on the sheet becomes geometry or needs manual masking. |
| Views laid out on a 2×2 grid with clear gaps | The script splits the sheet by finding empty rows and columns. |
| Same pose, scale and ground line in every view | The generator merges the views. If they disagree, the mesh warps. |
| Orthographic-looking, eye-level camera | Perspective makes front and back views disagree on size. |
| Neutral face, mouth closed, eyes open looking ahead | Expressions are blend shapes on the rig, not sculpted into the mesh. |
| Soft, even lighting with no cast shadow | Shadows get baked into the texture or become ground geometry. |
| Tail raised and clear of the body | Gives a clean separation for the tail bones and fluff shell. |
| All four paws visible as small bumps under the fluff | The rig needs to know where the feet are. |

## Prompt (one image, 2×2 grid)

> Character turnaround sheet of a single fluffy white Persian cat for a 3D
> modelling reference, in a hand-painted storybook illustration style with
> soft coloured-pencil and watercolour texture. Very round, compact,
> almost spherical body, a thick fluffy coat, a flat expressive face with
> big round amber eyes, small rounded ears half hidden in the ruff, short
> stubby legs mostly hidden by fur with four small round paws just
> visible, and a big plume-like fluffy tail raised upright and curling
> slightly forward. Neutral relaxed expression, mouth closed, looking
> straight ahead.
>
> Four views of the exact same cat in the exact same standing pose, at the
> same size, all standing on the same invisible ground line, arranged in a
> 2×2 grid with wide empty gaps between them: top left FRONT view, top
> right LEFT SIDE view facing left, bottom left BACK view, bottom right
> THREE-QUARTER front view.
>
> Orthographic camera at the cat's eye level, even soft studio lighting,
> no cast shadows. Flat plain solid mid-grey background (#8a8a8a). No
> text, no labels, no arrows, no sketches, no grid lines, no paper
> texture, no border, no other characters.

If the tool lets you set the aspect ratio, use 1:1. If it produces
mismatched views, generate the front view on its own first, then use it as
the reference image for the other three.

## Optional: fur-off body sheet

The plan is two layers: a simple body that carries the skeleton, plus a
fluff shell that gives the round silhouette. A second sheet showing the
body under the fur helps whoever builds the rig:

> Same Persian cat, same four views and layout, drawn as a hairless
> anatomy blockout: the actual small short-legged cat body underneath the
> fluff, shown as smooth grey clay, with a faint outline of the fluffy
> silhouette around it. Plain mid-grey background, no text.

## Checklist before running the script

- [ ] Four views, 2×2, with no part of one view touching another
- [ ] Background is flat grey all the way to the edges
- [ ] Body size, head size and tail match across views
- [ ] Face is neutral in every view
- [ ] No text or watermark anywhere
