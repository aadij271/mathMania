# Small library for StykAnimate (.styk) files: reads and writes them
# (using the zstd command-line tool) and renders preview images with Pillow.
# Used by gen.py and export.py.

"""Read, write and preview StykAnimate (.styk) files. Layout, reverse-engineered:
'STYK' | 02 02 00 00 | u64 json_size | u64 zstd_size | sha256(json) | u32 2 | zstd(json) | trailer
"""
import hashlib
import json
import math
import struct
import subprocess

from PIL import Image, ImageDraw


def read(path):
    b = open(path, 'rb').read()
    assert b[:4] == b'STYK', 'not a .styk file'
    usize, csize = struct.unpack('<QQ', b[8:24])
    body = b[60:60 + csize]
    raw = subprocess.run(['zstd', '-d', '-c'], input=body, capture_output=True, check=True).stdout
    assert len(raw) == usize and hashlib.sha256(raw).digest() == b[24:56], 'checksum mismatch'
    return json.loads(raw), {'head': b[4:8], 'mid': b[56:60], 'trailer': b[60 + csize:]}


def write(path, doc, layout):
    raw = json.dumps(doc, separators=(',', ':')).encode()
    comp = subprocess.run(['zstd', '-19', '-c', '-q'], input=raw, capture_output=True, check=True).stdout
    out = (b'STYK' + layout['head'] + struct.pack('<QQ', len(raw), len(comp))
           + hashlib.sha256(raw).digest() + layout['mid'] + comp + layout['trailer'])
    open(path, 'wb').write(out)


def joints(segments, root, angles):
    pos = {0: root}
    out = {}
    for s, a in zip(segments, angles):
        x0, y0 = pos[s['parent_id']]
        x1, y1 = x0 + s['length'] * math.cos(a), y0 + s['length'] * math.sin(a)
        pos[s['segment_id']] = (x1, y1)
        out[s['segment_id']] = ((x0, y0), (x1, y1))
    return out


def draw_pose(img, segments, root, angles, dx=0, dy=0, scale=1.0, ground=None):
    d = ImageDraw.Draw(img)
    if ground is not None:
        d.line([(0, (ground + dy) * scale), (img.width, (ground + dy) * scale)], fill=(200, 200, 200), width=1)
    J = joints(segments, root, angles)
    for s in sorted(segments, key=lambda s: s['z_order']):
        (x0, y0), (x1, y1) = J[s['segment_id']]
        p0 = ((x0 + dx) * scale, (y0 + dy) * scale)
        p1 = ((x1 + dx) * scale, (y1 + dy) * scale)
        col = tuple(s['color_rgb'])
        if s['segment_kind'].startswith('circle'):
            cx, cy = (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2
            r = s['length'] * scale / 2
            d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col)
        else:
            w = max(1, round(s['thickness'] * scale))
            d.line([p0, p1], fill=col, width=w)
            for p in (p0, p1):
                d.ellipse([p[0] - w / 2, p[1] - w / 2, p[0] + w / 2, p[1] + w / 2], fill=col)
    for sid in (4, 8):
        if sid in J:
            x, y = J[sid][1]
            d.ellipse([(x + dx) * scale - 4, (y + dy) * scale - 4, (x + dx) * scale + 4, (y + dy) * scale + 4], fill=(230, 60, 60))


def timeline(doc, layer='layer-1'):
    s = doc['_styk']
    keys = sorted(s['layerSheet']['tracks'][layer]['keys'], key=lambda k: k['tick'])
    dur = s['layerSheet']['duration']
    frames = []
    for t in range(dur):
        k = [k for k in keys if k['tick'] <= t][-1]
        o = s['frameSources'][k['value']['frameId']]['objects'][0]
        frames.append(((o['root_x'], o['root_y']), o['angles']))
    return frames


def preview(doc, frames, sheet_path, gif_path=None, crop=(280, 60, 680, 480), ground=None):
    segs = doc['figure_types'][0]['segments']
    x0, y0, x1, y1 = crop
    cw, ch = x1 - x0, y1 - y0
    cols = min(len(frames), 8)
    rows = math.ceil(len(frames) / cols)
    sheet = Image.new('RGB', (cw * cols, ch * rows), 'white')
    gif = []
    for i, (root, ang) in enumerate(frames):
        cell = Image.new('RGB', (cw, ch), 'white')
        draw_pose(cell, segs, root, ang, dx=-x0, dy=-y0, ground=ground)
        ImageDraw.Draw(cell).text((6, 4), str(i), fill=(0, 0, 0))
        sheet.paste(cell, ((i % cols) * cw, (i // cols) * ch))
        gif.append(cell)
    sheet.save(sheet_path)
    if gif_path:
        gif[0].save(gif_path, save_all=True, append_images=gif[1:], duration=round(1000 / doc['fps']), loop=0)
