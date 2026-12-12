"""Prints per-frame statistics of the astronaut sheet so the airborne pose can
be based on the frame whose legs are the most 'passing' (fewest distinct
opaque columns low in the frame)."""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pnglib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHEET = os.path.join(ROOT, "WebContent", "image", "astronaut.png")

FRAME_W = 128
FRAME_H = 128
WALK_FRAMES = 6
LEGS_TOP = 76


def main():
    width, height, rgba = pnglib.read_png(SHEET)
    print("sheet: %dx%d, walk frames available: %d" % (width, height, width // FRAME_W))

    for index in range(min(WALK_FRAMES, width // FRAME_W)):
        origin_x = index * FRAME_W
        min_x, min_y, max_x, max_y = FRAME_W, FRAME_H, -1, -1
        opaque = 0
        columns = set()
        for y in range(FRAME_H):
            for x in range(FRAME_W):
                if pnglib.get_px(rgba, width, origin_x + x, y)[3] > 8:
                    opaque += 1
                    if x < min_x:
                        min_x = x
                    if x > max_x:
                        max_x = x
                    if y < min_y:
                        min_y = y
                    if y > max_y:
                        max_y = y
                    if y >= LEGS_TOP:
                        columns.add(x)
        print("frame %d: bbox=(%d,%d)-(%d,%d) opaque=%d leg_columns=%d" % (
            index, min_x, min_y, max_x, max_y, opaque, len(columns)))


if __name__ == "__main__":
    main()
