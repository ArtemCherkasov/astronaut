"""Builds WebContent/image/tower.png (1600x1280) - a 5-tier tower level.

The wall artwork of the original corridor (spacecraft.png, rows 0..543) is
mirror-tiled vertically, then five floor slabs plus a ceiling slab are stamped
in the original floor palette. Mirror tiling means the rows on both sides of a
tile boundary are identical, so there is no seam to blend.
"""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pnglib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "WebContent", "image", "spacecraft.png")
OUT = os.path.join(ROOT, "WebContent", "image", "tower.png")

WALL_H = 544        # rows 0..543 of the source hold the corridor wall
EDGE_TOP = 544      # rows 544..551: bright floor edge line
BAND_TOP = 552      # rows 552..639: flat floor band with grey dividers
EDGE_H = 8
SLAB_H = 48
CEIL_H = 40

OUT_W = 1600
OUT_H = 1280

# (x, y of the walkable surface, width) - MUST match this.platforms in
# WebContent/js/level_1/level_1.js (tools/check_geometry.py verifies it).
PLATFORMS = [
    (0, 1232, 1600),
    (120, 1032, 420),
    (620, 832, 440),
    (160, 632, 400),
    (640, 432, 440),
    (180, 232, 400),
]

CEILING_DARKEN = 0.75
SHADOW_DARKEN = 0.72
SHADOW_H = 8


def fill_wall(out, src, src_w):
    for y in range(OUT_H):
        tile, offset = divmod(y, WALL_H)
        src_y = offset if tile % 2 == 0 else WALL_H - 1 - offset
        start = src_y * src_w * 4
        dst = y * OUT_W * 4
        out[dst:dst + src_w * 4] = src[start:start + src_w * 4]


def stamp_ceiling(out, src, src_w):
    for row in range(CEIL_H - EDGE_H):
        src_row = BAND_TOP + (row % 40)
        for col in range(OUT_W):
            r, g, b, a = pnglib.get_px(src, src_w, col, src_row)
            pnglib.set_px(out, OUT_W, col, row,
                          (int(r * CEILING_DARKEN), int(g * CEILING_DARKEN), int(b * CEILING_DARKEN), 255))

    for row in range(EDGE_H):
        src_row = EDGE_TOP + row
        for col in range(OUT_W):
            r, g, b, a = pnglib.get_px(src, src_w, col, src_row)
            pnglib.set_px(out, OUT_W, col, CEIL_H - EDGE_H + row, (r, g, b, 255))


def stamp_slab(out, src, src_w, x, y_top, width):
    right = min(x + width, OUT_W)

    for row in range(EDGE_H):
        for col in range(x, right):
            r, g, b, a = pnglib.get_px(src, src_w, col, EDGE_TOP + row)
            if y_top + row < OUT_H:
                pnglib.set_px(out, OUT_W, col, y_top + row, (r, g, b, 255))

    for row in range(SLAB_H - EDGE_H):
        for col in range(x, right):
            r, g, b, a = pnglib.get_px(src, src_w, col, BAND_TOP + row)
            if y_top + EDGE_H + row < OUT_H:
                pnglib.set_px(out, OUT_W, col, y_top + EDGE_H + row, (r, g, b, 255))

    for row in range(SHADOW_H):
        target_y = y_top + SLAB_H + row
        if target_y >= OUT_H:
            continue
        factor = SHADOW_DARKEN + (1 - SHADOW_DARKEN) * row / float(SHADOW_H)
        for col in range(x, right):
            r, g, b, a = pnglib.get_px(out, OUT_W, col, target_y)
            pnglib.set_px(out, OUT_W, col, target_y,
                          (int(r * factor), int(g * factor), int(b * factor), 255))


def main():
    src_w, src_h, src = pnglib.read_png(SRC)
    if (src_w, src_h) != (OUT_W, 640):
        raise SystemExit("unexpected source size %dx%d" % (src_w, src_h))

    out = bytearray(OUT_W * OUT_H * 4)
    for i in range(OUT_W * OUT_H):
        out[i * 4 + 3] = 255

    fill_wall(out, src, src_w)
    stamp_ceiling(out, src, src_w)
    for x, y_top, width in PLATFORMS:
        stamp_slab(out, src, src_w, x, y_top, width)

    pnglib.write_png(OUT, OUT_W, OUT_H, out, has_alpha=False)
    print("wrote %s (%dx%d, %d slabs)" % (OUT, OUT_W, OUT_H, len(PLATFORMS)))


if __name__ == "__main__":
    main()
