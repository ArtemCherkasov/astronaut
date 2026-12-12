"""Verifies that tower.png actually draws a slab exactly where level_1.js
claims a walkable surface is, so the art and the collision boxes cannot drift
apart silently.

The platform list is parsed out of WebContent/js/level_1/level_1.js, so this is
a real cross-check and not a third hand-maintained copy.
"""

import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pnglib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LEVEL = os.path.join(ROOT, "WebContent", "js", "level_1", "level_1.js")
TOWER = os.path.join(ROOT, "WebContent", "image", "tower.png")
SOURCE = os.path.join(ROOT, "WebContent", "image", "spacecraft.png")

EDGE_TOP = 544
BAND_TOP = 552
EDGE_H = 8
SLAB_H = 48

PLATFORM_RE = re.compile(
    r"\{\s*x:\s*(-?\d+),\s*y:\s*(-?\d+),\s*width:\s*(\d+),\s*height:\s*(\d+),\s*oneWay:\s*(true|false)\s*\}")


def main():
    text = open(LEVEL, "r", encoding="utf-8").read()
    platforms = [(int(m.group(1)), int(m.group(2)), int(m.group(3)), int(m.group(4)))
                 for m in PLATFORM_RE.finditer(text)]
    if not platforms:
        raise SystemExit("no platform definitions parsed from %s" % LEVEL)

    src_w, src_h, source = pnglib.read_png(SOURCE)
    tower_w, tower_h, tower = pnglib.read_png(TOWER)

    if (tower_w, tower_h) != (1600, 1280):
        raise SystemExit("tower.png is %dx%d, expected 1600x1280" % (tower_w, tower_h))

    errors = []

    for x, y, width, height in platforms:
        if y + height > tower_h:
            errors.append("slab at y=%d overflows the tower (%d)" % (y, tower_h))
            continue
        if x + width > tower_w:
            errors.append("slab at x=%d overflows the tower (%d)" % (x, tower_w))
            continue

        for row in range(EDGE_H):
            for col in range(x, x + width, 17):
                expected = pnglib.get_px(source, src_w, col, EDGE_TOP + row)[:3]
                actual = pnglib.get_px(tower, tower_w, col, y + row)[:3]
                if expected != actual:
                    errors.append("edge mismatch at (%d, %d): %s != %s" % (col, y + row, actual, expected))
                    break

        for row in range(SLAB_H - EDGE_H):
            for col in range(x, x + width, 17):
                expected = pnglib.get_px(source, src_w, col, BAND_TOP + row)[:3]
                actual = pnglib.get_px(tower, tower_w, col, y + EDGE_H + row)[:3]
                if expected != actual:
                    errors.append("body mismatch at (%d, %d): %s != %s" % (col, y + EDGE_H + row, actual, expected))
                    break

    if errors:
        print("geometry check FAILED (%d issues)" % len(errors))
        for error in errors[:12]:
            print("  " + error)
        raise SystemExit(1)

    print("geometry check ok: %d slabs, %dx%d tower" % (len(platforms), tower_w, tower_h))


if __name__ == "__main__":
    main()
