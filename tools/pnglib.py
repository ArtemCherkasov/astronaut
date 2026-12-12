"""Pure-python PNG reader/writer (RGBA8) built on zlib only.

The project has no Pillow and no network access, so asset generation has to
decode and encode PNG by hand. Supported subset: bit depth 8, colour types
2 (RGB), 3 (palette + tRNS) and 6 (RGBA), non-interlaced.
"""

import struct
import zlib

PNG_SIGNATURE = b"\x89PNG\r\n\x1a\n"

COLOR_CHANNELS = {0: 1, 2: 3, 3: 1, 4: 2, 6: 4}


def _chunks(data):
    if data[:8] != PNG_SIGNATURE:
        raise ValueError("not a PNG file")
    pos = 8
    while pos < len(data):
        length = struct.unpack(">I", data[pos:pos + 4])[0]
        kind = data[pos + 4:pos + 8]
        payload = data[pos + 8:pos + 8 + length]
        yield kind, payload
        pos += 12 + length


def _paeth(a, b, c):
    p = a + b - c
    pa, pb, pc = abs(p - a), abs(p - b), abs(p - c)
    if pa <= pb and pa <= pc:
        return a
    if pb <= pc:
        return b
    return c


def _unfilter(raw, width, height, channels):
    stride = width * channels
    out = bytearray(height * stride)
    previous = bytearray(stride)
    pos = 0
    for y in range(height):
        filter_type = raw[pos]
        pos += 1
        line = bytearray(raw[pos:pos + stride])
        pos += stride
        if filter_type == 1:
            for i in range(channels, stride):
                line[i] = (line[i] + line[i - channels]) & 0xFF
        elif filter_type == 2:
            for i in range(stride):
                line[i] = (line[i] + previous[i]) & 0xFF
        elif filter_type == 3:
            for i in range(stride):
                left = line[i - channels] if i >= channels else 0
                line[i] = (line[i] + ((left + previous[i]) >> 1)) & 0xFF
        elif filter_type == 4:
            for i in range(stride):
                left = line[i - channels] if i >= channels else 0
                up = previous[i]
                up_left = previous[i - channels] if i >= channels else 0
                line[i] = (line[i] + _paeth(left, up, up_left)) & 0xFF
        elif filter_type != 0:
            raise ValueError("unsupported filter type %d" % filter_type)
        out[y * stride:(y + 1) * stride] = line
        previous = line
    return out


def read_png(path):
    """Returns (width, height, rgba) where rgba is a bytearray of w*h*4."""
    with open(path, "rb") as handle:
        data = handle.read()

    width = height = None
    bit_depth = color_type = interlace = None
    palette = b""
    transparency = b""
    idat = b""

    for kind, payload in _chunks(data):
        if kind == b"IHDR":
            width, height, bit_depth, color_type, compression, filter_method, interlace = struct.unpack(
                ">IIBBBBB", payload)
            if bit_depth != 8:
                raise ValueError("only bit depth 8 is supported (got %d)" % bit_depth)
            if interlace != 0:
                raise ValueError("interlaced PNG is not supported")
            if compression != 0 or filter_method != 0:
                raise ValueError("unexpected compression/filter method")
            if color_type not in COLOR_CHANNELS:
                raise ValueError("unsupported colour type %d" % color_type)
        elif kind == b"PLTE":
            palette = payload
        elif kind == b"tRNS":
            transparency = payload
        elif kind == b"IDAT":
            idat += payload
        elif kind == b"IEND":
            break

    if width is None:
        raise ValueError("IHDR chunk is missing")

    channels = COLOR_CHANNELS[color_type]
    pixels = _unfilter(zlib.decompress(idat), width, height, channels)

    rgba = bytearray(width * height * 4)
    if color_type == 6:
        rgba[:] = pixels
    elif color_type == 2:
        for i in range(width * height):
            src = i * 3
            dst = i * 4
            rgba[dst:dst + 3] = pixels[src:src + 3]
            rgba[dst + 3] = 255
    elif color_type == 3:
        for i in range(width * height):
            index = pixels[i]
            dst = i * 4
            rgba[dst:dst + 3] = palette[index * 3:index * 3 + 3]
            rgba[dst + 3] = transparency[index] if index < len(transparency) else 255
    elif color_type == 0:
        for i in range(width * height):
            value = pixels[i]
            dst = i * 4
            rgba[dst] = rgba[dst + 1] = rgba[dst + 2] = value
            rgba[dst + 3] = 255
    else:
        raise ValueError("colour type %d is not supported" % color_type)

    return width, height, rgba


def _paeth_predictor(a, b, c):
    return _paeth(a, b, c)


def _filter_line(line, previous, channels):
    """Picks the filter (0/1/2/3/4) that minimises the sum of |signed bytes|."""
    stride = len(line)
    best_type = 0
    best_line = bytes(line)
    best_score = sum(v if v < 128 else 256 - v for v in line)

    candidates = []

    sub = bytearray(stride)
    for i in range(stride):
        left = line[i - channels] if i >= channels else 0
        sub[i] = (line[i] - left) & 0xFF
    candidates.append((1, sub))

    up = bytearray(stride)
    for i in range(stride):
        up[i] = (line[i] - previous[i]) & 0xFF
    candidates.append((2, up))

    average = bytearray(stride)
    for i in range(stride):
        left = line[i - channels] if i >= channels else 0
        average[i] = (line[i] - ((left + previous[i]) >> 1)) & 0xFF
    candidates.append((3, average))

    paeth = bytearray(stride)
    for i in range(stride):
        left = line[i - channels] if i >= channels else 0
        up_left = previous[i - channels] if i >= channels else 0
        paeth[i] = (line[i] - _paeth(left, previous[i], up_left)) & 0xFF
    candidates.append((4, paeth))

    for filter_type, payload in candidates:
        score = sum(v if v < 128 else 256 - v for v in payload)
        if score < best_score:
            best_score = score
            best_type = filter_type
            best_line = bytes(payload)

    return bytes([best_type]) + best_line


def _write_chunk(handle, kind, payload):
    handle.write(struct.pack(">I", len(payload)))
    handle.write(kind)
    handle.write(payload)
    handle.write(struct.pack(">I", zlib.crc32(kind + payload) & 0xFFFFFFFF))


def write_png(path, width, height, rgba, has_alpha=True):
    """Writes rgba (bytearray of w*h*4) as colour type 6 (or 2 when opaque)."""
    color_type = 6 if has_alpha else 2
    channels = 4 if has_alpha else 3
    stride = width * channels

    raw = bytearray()
    previous = bytearray(stride)
    for y in range(height):
        row = rgba[y * width * 4:(y + 1) * width * 4]
        if has_alpha:
            line = bytearray(row)
        else:
            line = bytearray(width * 3)
            for x in range(width):
                src = x * 4
                dst = x * 3
                line[dst:dst + 3] = row[src:src + 3]
        raw += _filter_line(line, previous, channels)
        previous = line

    with open(path, "wb") as handle:
        handle.write(PNG_SIGNATURE)
        _write_chunk(handle, b"IHDR",
                     struct.pack(">IIBBBBB", width, height, 8, color_type, 0, 0, 0))
        _write_chunk(handle, b"IDAT", zlib.compress(bytes(raw), 9))
        _write_chunk(handle, b"IEND", b"")


def get_px(rgba, width, x, y):
    offset = (y * width + x) * 4
    return rgba[offset], rgba[offset + 1], rgba[offset + 2], rgba[offset + 3]


def set_px(rgba, width, x, y, color):
    offset = (y * width + x) * 4
    rgba[offset] = color[0]
    rgba[offset + 1] = color[1]
    rgba[offset + 2] = color[2]
    rgba[offset + 3] = color[3] if len(color) > 3 else 255


def crop(rgba, width, x, y, crop_w, crop_h):
    out = bytearray(crop_w * crop_h * 4)
    for row in range(crop_h):
        src = ((y + row) * width + x) * 4
        dst = row * crop_w * 4
        out[dst:dst + crop_w * 4] = rgba[src:src + crop_w * 4]
    return out


def blit(dst, dst_w, dst_h, src, src_w, src_h, dx, dy):
    """Copies opaque and translucent pixels of src onto dst at (dx, dy)."""
    for row in range(src_h):
        target_y = dy + row
        if target_y < 0 or target_y >= dst_h:
            continue
        for col in range(src_w):
            target_x = dx + col
            if target_x < 0 or target_x >= dst_w:
                continue
            r, g, b, a = get_px(src, src_w, col, row)
            if a == 0:
                continue
            base = (target_y * dst_w + target_x) * 4
            if a == 255:
                dst[base] = r
                dst[base + 1] = g
                dst[base + 2] = b
            else:
                dst[base] = (r * a + dst[base] * (255 - a)) // 255
                dst[base + 1] = (g * a + dst[base + 1] * (255 - a)) // 255
                dst[base + 2] = (b * a + dst[base + 2] * (255 - a)) // 255
            dst[base + 3] = 255


def mirror_x(rgba, width, height):
    out = bytearray(rgba)
    for y in range(height):
        for x in range(width):
            src = (y * width + x) * 4
            dst = (y * width + (width - 1 - x)) * 4
            out[dst:dst + 4] = rgba[src:src + 4]
    return out


def scale_nearest(rgba, width, height, factor):
    out = bytearray(width * factor * height * factor * 4)
    new_w = width * factor
    for y in range(height):
        for x in range(width):
            r, g, b, a = get_px(rgba, width, x, y)
            for dy in range(factor):
                base_row = (y * factor + dy) * new_w
                for dx in range(factor):
                    offset = (base_row + x * factor + dx) * 4
                    out[offset] = r
                    out[offset + 1] = g
                    out[offset + 2] = b
                    out[offset + 3] = a
    return out
