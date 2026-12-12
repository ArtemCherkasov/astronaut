"""Renders an upscaled copy of a sprite sheet over a magenta background so
transparency and pixel-level defects are easy to spot in a screenshot."""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pnglib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, "tools", "out")


def preview(source, target, factor):
    width, height, rgba = pnglib.read_png(source)
    canvas = bytearray(((width * factor) * (height * factor)) * 4)
    for i in range(width * factor * height * factor):
        canvas[i * 4] = 255
        canvas[i * 4 + 1] = 0
        canvas[i * 4 + 2] = 255
        canvas[i * 4 + 3] = 255
    scaled = pnglib.scale_nearest(rgba, width, height, factor)
    pnglib.blit(canvas, width * factor, height * factor, scaled, width * factor, height * factor, 0, 0)
    if not os.path.isdir(OUT_DIR):
        os.makedirs(OUT_DIR)
    pnglib.write_png(target, width * factor, height * factor, canvas)
    print("wrote %s (%dx%d)" % (target, width * factor, height * factor))


if __name__ == "__main__":
    source = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "WebContent", "image", "astronaut.png")
    target = sys.argv[2] if len(sys.argv) > 2 else os.path.join(OUT_DIR, "astronaut_preview.png")
    factor = int(sys.argv[3]) if len(sys.argv) > 3 else 3
    preview(source, target, factor)
