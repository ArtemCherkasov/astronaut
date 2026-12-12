"""Extends WebContent/image/astronaut.png with a 7th "airborne" frame.

Frames 0..5 are copied byte-for-byte. The new frame is built from the frame
whose legs are the most vertical (frame 2 per tools/inspect_sheet.py) by
squeezing the legs block towards the hips, which leaves the feet tucked up and
a transparent gap at the bottom of the cell.
"""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pnglib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHEET = os.path.join(ROOT, "WebContent", "image", "astronaut.png")
PREVIEW_DIR = os.path.join(ROOT, "tools", "out")

FRAME_W = 128
FRAME_H = 128
WALK_FRAMES = 6
BASE_FRAME = 2
LEG_TOP = 80          # first row of the legs block inside the cell
LEG_SCALE = 0.70      # vertical squeeze of the legs, anchored at the hips


def build_air_frame(sheet, sheet_width):
    origin_x = BASE_FRAME * FRAME_W
    air = pnglib.crop(sheet, sheet_width, origin_x, 0, FRAME_W, FRAME_H)

    legs_height = FRAME_H - LEG_TOP
    new_height = int(round(legs_height * LEG_SCALE))

    squeezed = bytearray(FRAME_W * legs_height * 4)
    for row in range(new_height):
        src_row = LEG_TOP + int(round(row * (legs_height - 1) / float(new_height - 1)))
        for col in range(FRAME_W):
            r, g, b, a = pnglib.get_px(sheet, sheet_width, origin_x + col, src_row)
            pnglib.set_px(squeezed, FRAME_W, col, row, (r, g, b, a))

    for row in range(legs_height):
        for col in range(FRAME_W):
            r, g, b, a = pnglib.get_px(squeezed, FRAME_W, col, row)
            pnglib.set_px(air, FRAME_W, col, LEG_TOP + row, (r, g, b, a))

    for row in range(LEG_TOP + new_height, FRAME_H):
        for col in range(FRAME_W):
            pnglib.set_px(air, FRAME_W, col, row, (0, 0, 0, 0))

    return air


def main():
    width, height, sheet = pnglib.read_png(SHEET)

    if width == FRAME_W * (WALK_FRAMES + 1):
        print("sheet already has %d frames, rebuilding from the first %d" % (WALK_FRAMES + 1, WALK_FRAMES))
        width = FRAME_W * WALK_FRAMES

    if width != FRAME_W * WALK_FRAMES:
        raise SystemExit("unexpected sheet width %d, expected %d" % (width, FRAME_W * WALK_FRAMES))

    out_width = FRAME_W * (WALK_FRAMES + 1)
    out = bytearray(out_width * FRAME_H * 4)
    pnglib.blit(out, out_width, FRAME_H, sheet, width, height, 0, 0)

    air = build_air_frame(sheet, width)
    pnglib.blit(out, out_width, FRAME_H, air, FRAME_W, FRAME_H, FRAME_W * WALK_FRAMES, 0)

    for y in range(FRAME_H):
        for x in range(FRAME_W * WALK_FRAMES):
            before = pnglib.get_px(sheet, width, x, y)
            after = pnglib.get_px(out, out_width, x, y)
            if before != after:
                raise SystemExit("walk frame pixel drifted at (%d, %d)" % (x, y))

    pnglib.write_png(SHEET, out_width, FRAME_H, out)
    print("wrote %s (%dx%d)" % (SHEET, out_width, FRAME_H))

    if not os.path.isdir(PREVIEW_DIR):
        os.makedirs(PREVIEW_DIR)
    preview = os.path.join(PREVIEW_DIR, "astronaut_preview.png")
    scale = 3
    canvas = bytearray((out_width * scale) * (FRAME_H * scale) * 4)
    for i in range(out_width * scale * FRAME_H * scale):
        canvas[i * 4] = 255
        canvas[i * 4 + 1] = 0
        canvas[i * 4 + 2] = 255
        canvas[i * 4 + 3] = 255
    scaled = pnglib.scale_nearest(out, out_width, FRAME_H, scale)
    pnglib.blit(canvas, out_width * scale, FRAME_H * scale, scaled, out_width * scale, FRAME_H * scale, 0, 0)
    pnglib.write_png(preview, out_width * scale, FRAME_H * scale, canvas)
    print("wrote %s" % preview)


if __name__ == "__main__":
    main()
