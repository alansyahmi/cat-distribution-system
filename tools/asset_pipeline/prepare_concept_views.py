"""Cut clean single-view images out of concept turnaround sheets.

The output is meant as input for multi-view image-to-3D generators (Tripo,
Meshy, Rodin, ...). Sheets come in two kinds:

Clean sheets (plain flat background, no text, views separated by empty space,
as specified in references/generation_inputs/persian_base/TURNAROUND_BRIEF.md)
are split automatically: the script finds the views by looking for empty rows
and columns, crops each one, and keeps the sheet's background colour.

Annotated sheets (labels, sketches, paper texture) use hand-measured boxes.
For each view the script:

1. crops the view out of the sheet,
2. paints over labels, arrows and sketches with the paper colour,
3. turns the background plain white: pixels very close to the paper colour
   anywhere, plus paper-ish pixels (grid lines, faint shading) connected to
   the crop border,
4. pads to a square with a margin and upscales to OUTPUT_SIZE.

Upscaling only resamples; it does not add detail. The source sheets are
~1024 px wide, so each view is roughly 200-550 px of real detail.

Usage (needs Pillow and numpy):
    python tools/asset_pipeline/prepare_concept_views.py

Crop and mask boxes are (left, top, right, bottom) in source-sheet pixels.
If an annotated sheet is replaced or re-generated, re-check the boxes.
Sheets that don't exist yet are skipped with a note.
"""

from __future__ import annotations

from pathlib import Path

import numpy as np
from PIL import Image

REPO = Path(__file__).resolve().parents[2]
SRC_DIR = REPO / "references" / "concept-arts"
OUT_DIR = REPO / "references" / "generation_inputs"

OUTPUT_SIZE = 1024
MARGIN = 0.08  # fraction of the longest side added on every edge
# RGB distance from the paper colour. The lightest fur (chest) sits ~110 away.
PAPER_EXACT = 30  # whitened anywhere, e.g. paper enclosed between legs
PAPER_CONNECTED = 75  # whitened only when connected to the crop border

# Auto-split (clean sheets)
AUTO_BG_TOLERANCE = 40  # RGB distance from the background colour = foreground
AUTO_MIN_PIXELS = 3  # rows/columns with fewer foreground pixels count as empty
AUTO_MIN_GAP = 0.02  # empty run (fraction of sheet size) that separates views
AUTO_MIN_VIEW = 0.05  # smaller foreground runs are noise (fraction of sheet size)
AUTO_PAD = 0.02  # padding kept around each view (fraction of sheet size)

# Both wildcat sheets share one layout, so one view table serves both.
WILDCAT_VIEWS: dict[str, dict] = {
    "front": {
        "crop": (150, 60, 345, 412),
        "masks": [],
    },
    "three_quarter_front": {
        "crop": (560, 60, 990, 410),
        "masks": [
            (683, 78, 828, 134),  # "Ochre ear backs" + arrow
            (845, 25, 1000, 170),  # ear sketches
            (905, 170, 1000, 212),  # lower ear sketch
            (560, 190, 600, 250),  # "Faint sandy-brown banding" arrow
            (560, 285, 622, 345),  # "Natural/Lean ... build" arrow
        ],
    },
    "side": {
        "crop": (25, 392, 590, 728),
        "masks": [
            (25, 392, 142, 505),  # face sketch
            (150, 392, 300, 414),  # paws of the view above
            (150, 414, 330, 442),  # "Angle 1: Front View"
            (25, 530, 146, 588),  # "Black-tipped banded tail"
            (82, 588, 108, 608),  # its arrow (tail starts just below)
            (25, 672, 150, 728),  # small sketches
            (325, 432, 418, 474),  # "Scruff" + arrow
            (540, 535, 590, 728),  # label and tail of the view to the right
        ],
    },
    "rear_three_quarter": {
        "crop": (575, 400, 990, 728),
        "masks": [
            (600, 398, 712, 413),  # paws of the view above
            (712, 405, 872, 436),  # "Angle 2: 3/4 View"
            (575, 543, 662, 600),  # "Black-tipped banded tail"
            (600, 600, 650, 630),  # its arrow
            (932, 585, 990, 728),  # small face sketches
        ],
    },
}

# Single Persian pose from the breed sheet. The coat is white on cream paper,
# so the paper is kept (whitening would eat the fur); generators remove the
# background themselves.
PERSIAN_CONCEPT_VIEWS: dict[str, dict] = {
    "three_quarter_front": {
        "crop": (25, 395, 405, 745),
        "masks": [
            (168, 395, 405, 452),  # Maine Coon's feet above
            (25, 605, 104, 735),  # "Compact spherical mass" + arrow
            (343, 705, 405, 745),  # arrow by the right paw
            (386, 498, 405, 532),  # "Snappy expressive face" arrow
            (396, 660, 405, 745),  # tabby's ear at the right edge
        ],
        "keep_paper": True,
    },
}

# Views of a clean sheet, in reading order (top row left to right, then the
# next row). Must match the layout asked for in TURNAROUND_BRIEF.md.
PERSIAN_VIEWS = ["front", "side", "back", "three_quarter_front"]

# Value: (output folder, view table for annotated sheets OR view names for clean ones)
SHEETS: dict[str, tuple[str, dict | list]] = {
    "african-wildcat-baseline-morph.webp": ("african_wildcat_baseline", WILDCAT_VIEWS),
    "african-wildcat-slender.webp": ("african_wildcat_slender", WILDCAT_VIEWS),
    "cads-cat-convepts-2.webp": ("persian_concept", PERSIAN_CONCEPT_VIEWS),
    "persian-base-turnaround.png": ("persian_base", PERSIAN_VIEWS),
    "persian-base-turnaround.webp": ("persian_base", PERSIAN_VIEWS),
}


def paper_colour(img: np.ndarray) -> np.ndarray:
    """Median colour of the brightest third of pixels: the sheet's paper."""
    flat = img.reshape(-1, 3).astype(np.int32)
    lum = flat.sum(axis=1)
    bright = flat[lum >= np.percentile(lum, 66)]
    return np.median(bright, axis=0)


def whiten_background(img: np.ndarray, paper: np.ndarray) -> np.ndarray:
    """Whiten near-paper pixels, and paper-ish pixels connected to the border."""
    dist = np.sqrt(((img.astype(np.int32) - paper) ** 2).sum(axis=2))
    paperlike = dist < PAPER_CONNECTED
    filled = np.zeros_like(paperlike)
    filled[0, :] = paperlike[0, :]
    filled[-1, :] = paperlike[-1, :]
    filled[:, 0] = paperlike[:, 0]
    filled[:, -1] = paperlike[:, -1]
    while True:
        grown = filled.copy()
        grown[1:, :] |= filled[:-1, :]
        grown[:-1, :] |= filled[1:, :]
        grown[:, 1:] |= filled[:, :-1]
        grown[:, :-1] |= filled[:, 1:]
        grown &= paperlike
        if (grown == filled).all():
            break
        filled = grown
    out = img.copy()
    out[filled | (dist < PAPER_EXACT)] = 255
    return out


def to_square(crop: np.ndarray, fill: tuple[int, int, int]) -> Image.Image:
    """Centre on a square canvas with MARGIN and resize to OUTPUT_SIZE."""
    h, w = crop.shape[:2]
    side = int(max(w, h) * (1 + 2 * MARGIN))
    canvas = Image.new("RGB", (side, side), fill)
    canvas.paste(Image.fromarray(crop), ((side - w) // 2, (side - h) // 2))
    return canvas.resize((OUTPUT_SIZE, OUTPUT_SIZE), Image.LANCZOS)


def prepare_view(sheet: np.ndarray, paper: np.ndarray, view: dict) -> Image.Image:
    cl, ct, cr, cb = view["crop"]
    if view.get("keep_paper"):
        # Paper tone drifts across a sheet; match the area around this view.
        paper = border_colour(sheet[ct:cb, cl:cr]).astype(np.uint8)
    work = sheet.copy()
    for left, top, right, bottom in view["masks"]:
        work[top:bottom, left:right] = paper
    crop = work[ct:cb, cl:cr]
    if view.get("keep_paper"):
        return to_square(crop, tuple(int(c) for c in paper))
    return to_square(whiten_background(crop, paper), (255, 255, 255))


def border_colour(img: np.ndarray) -> np.ndarray:
    """Median colour of the outermost pixels: a clean sheet's background."""
    edges = np.concatenate([img[0], img[-1], img[:, 0], img[:, -1]])
    return np.median(edges, axis=0)


def runs(profile: np.ndarray, min_gap: int, min_len: int) -> list[tuple[int, int]]:
    """[start, end) runs where profile is set, merging gaps shorter than min_gap."""
    idx = np.flatnonzero(profile)
    if idx.size == 0:
        return []
    found = []
    start = prev = idx[0]
    for i in idx[1:]:
        if i - prev > min_gap:
            found.append((start, prev + 1))
            start = i
        prev = i
    found.append((start, prev + 1))
    return [(a, b) for a, b in found if b - a >= min_len]


def find_views(sheet: np.ndarray, bg: np.ndarray) -> list[tuple[int, int, int, int]]:
    """Bounding boxes of views on a clean sheet, in reading order."""
    fg = np.sqrt(((sheet.astype(np.int32) - bg) ** 2).sum(axis=2)) > AUTO_BG_TOLERANCE
    h, w = fg.shape
    gap_y, gap_x = int(h * AUTO_MIN_GAP), int(w * AUTO_MIN_GAP)
    min_y, min_x = int(h * AUTO_MIN_VIEW), int(w * AUTO_MIN_VIEW)

    boxes = []
    for top, bottom in runs(fg.sum(axis=1) >= AUTO_MIN_PIXELS, gap_y, min_y):
        band = fg[top:bottom]
        for left, right in runs(band.sum(axis=0) >= AUTO_MIN_PIXELS, gap_x, min_x):
            # Tighten vertically: a short view in a tall row shouldn't keep the row's height.
            rows = runs(band[:, left:right].sum(axis=1) >= AUTO_MIN_PIXELS, gap_y, 1)
            boxes.append((int(left), int(top + rows[0][0]), int(right), int(top + rows[-1][1])))
    return boxes


def split_clean_sheet(sheet: np.ndarray, names: list[str]) -> dict[str, Image.Image]:
    bg = border_colour(sheet)
    boxes = find_views(sheet, bg)
    if len(boxes) != len(names):
        raise ValueError(
            f"expected {len(names)} views ({', '.join(names)}) but found {len(boxes)}: "
            f"{boxes}. Check the sheet has a flat background and clear gaps between views."
        )
    # Every view shares one canvas size and one ground line, so the generator
    # sees the cat at the same scale from every angle.
    h, w = sheet.shape[:2]
    pad = int(max(h, w) * AUTO_PAD)
    fill = tuple(int(c) for c in bg)
    largest = max(max(r - l, b - t) for l, t, r, b in boxes) + 2 * pad
    side = int(largest * (1 + 2 * MARGIN))
    ground = side - int(largest * MARGIN)
    views = {}
    for name, (left, top, right, bottom) in zip(names, boxes):
        crop = sheet[max(top - pad, 0) : bottom + pad, max(left - pad, 0) : right + pad]
        ch, cw = crop.shape[:2]
        canvas = Image.new("RGB", (side, side), fill)
        canvas.paste(Image.fromarray(crop), ((side - cw) // 2, ground - ch))
        views[name] = canvas.resize((OUTPUT_SIZE, OUTPUT_SIZE), Image.LANCZOS)
    return views


def main() -> None:
    for filename, (out_name, views) in SHEETS.items():
        src = SRC_DIR / filename
        if not src.exists():
            print(f"skipped {src.relative_to(REPO)} (not found)")
            continue
        sheet = np.asarray(Image.open(src).convert("RGB"))
        if isinstance(views, list):
            images = split_clean_sheet(sheet, views)
        else:
            paper = paper_colour(sheet).astype(np.uint8)
            images = {name: prepare_view(sheet, paper, view) for name, view in views.items()}
        out_dir = OUT_DIR / out_name
        out_dir.mkdir(parents=True, exist_ok=True)
        for view_name, image in images.items():
            path = out_dir / f"{view_name}.png"
            image.save(path)
            print(f"wrote {path.relative_to(REPO)}")


if __name__ == "__main__":
    main()
