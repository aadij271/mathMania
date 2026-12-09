# Generates run-mm.styk and jump-mm.styk from the pose tables in this file,
# using walk-mm.styk as the template for the rig, colours and canvas.
# Also writes preview sheets and GIFs to animations/previews/.

"""Poses: thigh/upper arm = degrees forward of straight down, knee/elbow = degrees folded,
lean = torso tilt forward. The figure faces LEFT like walk-mm; FACING = 1 faces right."""
import copy
import os
import math
import sys

import styk

TEMPLATE = __import__('os').path.join(__import__('os').path.dirname(__file__), '..', 'walk-mm.styk')
FACING = -1
GROUND = 407
ROOT_X = 480

doc0, layout = styk.read(TEMPLATE)
SEGS = doc0['figure_types'][0]['segments']
L = {s['segment_id']: s['length'] for s in SEGS}
LEG = L[7] + L[8]


def down(deg):
    return math.pi / 2 - FACING * math.radians(deg)


def up(deg):
    return -math.pi / 2 + FACING * math.radians(deg)


def pose(lean=0, head=None, la=(0, 10), ra=(0, 10), ll=(0, 0), rl=(0, 0)):
    head = lean if head is None else head
    return [
        up(lean), up(head),
        down(la[0]), down(la[0] + la[1]),
        down(ra[0]), down(ra[0] + ra[1]),
        down(ll[0]), down(ll[0] - ll[1]),
        down(rl[0]), down(rl[0] - rl[1]),
    ]


def foot_drop(angles):
    J = styk.joints(SEGS, (0, 0), angles)
    return max(J[8][1][1], J[10][1][1])


def grounded(angles, lift=0):
    return GROUND - foot_drop(angles) - lift


RUN_LEG = [
    (32, 18),
    (6, 42),
    (-34, 28),
    (-22, 105),
    (28, 125),
    (55, 70),
]
RUN_ARM = [
    (-38, 75), (-12, 85), (36, 92), (40, 92), (-18, 90), (-42, 80),
]
RUN_LEAN = 14
RUN_FLIGHT = 7


def run_frames():
    poses = []
    for i in range(6):
        j = (i + 3) % 6
        poses.append(pose(lean=RUN_LEAN, head=RUN_LEAN - 6,
                          la=RUN_ARM[i], ra=RUN_ARM[j], ll=RUN_LEG[i], rl=RUN_LEG[j]))
    contact_y = grounded(poses[0])
    out = []
    for i, a in enumerate(poses):
        y = contact_y - RUN_FLIGHT if i % 3 == 2 else grounded(a)
        assert GROUND - (y + foot_drop(a)) >= -0.5, f'run frame {i} foot below floor'
        out.append((ROOT_X, y, a))
    return out


STAND = dict(lean=0, la=(-6, 12), ra=(6, 12), ll=(4, 4), rl=(-4, 4))
JUMP = [
    (1, STAND, None),
    (1, dict(lean=12, la=(-20, 20), ra=(-14, 20), ll=(30, 55), rl=(24, 55)), None),
    (2, dict(lean=30, head=18, la=(-60, 15), ra=(-52, 15), ll=(55, 100), rl=(48, 100)), None),
    (1, dict(lean=8, la=(120, 15), ra=(110, 15), ll=(-4, 0), rl=(-10, 4)), 'toe'),
    (1, dict(lean=2, la=(150, 10), ra=(140, 10), ll=(10, 20), rl=(0, 25)), 60),
    (2, dict(lean=6, la=(125, 35), ra=(115, 35), ll=(70, 120), rl=(60, 115)), 95),
    (1, dict(lean=4, la=(100, 30), ra=(95, 30), ll=(30, 40), rl=(22, 40)), 70),
    (1, dict(lean=6, la=(70, 25), ra=(62, 25), ll=(14, 12), rl=(8, 12)), 'toe'),
    (1, dict(lean=26, head=16, la=(40, 40), ra=(32, 40), ll=(50, 95), rl=(44, 95)), None),
    (1, dict(lean=12, la=(10, 25), ra=(4, 25), ll=(24, 45), rl=(18, 45)), None),
    (2, STAND, None),
]


def jump_frames():
    stand_y = grounded(pose(**STAND))
    out = []
    for hold, kw, h in JUMP:
        a = pose(**kw)
        if h is None:
            y = grounded(a)
        elif h == 'toe':
            y = grounded(a, 8)
        else:
            y = stand_y - h
        assert GROUND - (y + foot_drop(a)) >= -0.5, f'jump pose {kw} foot below floor'
        out.append((hold, (ROOT_X, y, a)))
    return out


def ik_block(template_ik, angles, root):
    J = styk.joints(SEGS, root, angles)
    ik = copy.deepcopy(template_ik)
    for sid_s, e in ik.items():
        sid = int(sid_s)
        par = sid - 1
        start, end = J[par][0], J[sid][1]
        dist = math.dist(start, end)
        axis = math.atan2(end[1] - start[1], end[0] - start[0])
        a1 = angles[par - 1]
        cross = math.sin(a1 - axis)
        side = e['bendReference']['side'] if abs(cross) < 1e-6 else (1 if cross > 0 else -1)
        e['target'] = {'x': end[0], 'y': end[1], 'rotation': 0}
        e['bendReference'] = {'side': side, 'angle': a1, 'axis': axis, 'ratio': dist / (L[par] + L[sid])}
    return ik


def build(name, timed_frames, out_path):
    doc = copy.deepcopy(doc0)
    s = doc['_styk']
    tmpl_frame = s['frameSources']['frame-44']
    sources, keys = {}, []
    tick = 0
    for i, (hold, (x, y, a)) in enumerate(timed_frames):
        J = styk.joints(SEGS, (x, y), a)
        pts = [p for seg in J.values() for p in seg]
        top = min(p[1] for p in pts) - L[2] / 2
        assert top >= 8 and max(p[1] for p in pts) <= doc0['canvas_height'], f'{name} frame {i} leaves the canvas'
        fid = f'frame-{i + 2}'
        f = copy.deepcopy(tmpl_frame)
        f['_styk']['frameId'] = fid
        o = f['objects'][0]
        o['root_x'], o['root_y'], o['angles'] = x, round(y, 3), a
        o['_stykIK'] = ik_block(o['_stykIK'], a, (x, y))
        sources[fid] = f
        keys.append({'id': f'cell-{i + 3}', 'tick': tick, 'interpolation': 'constant',
                     'value': {'frameId': fid}, 'empty': False})
        tick += hold
    dur = tick
    s['name'] = name
    s['frameSources'] = sources
    sheet = s['layerSheet']
    sheet['duration'] = dur
    sheet['nextId'] = len(keys) + 3
    sheet['tracks']['scene']['end'] = dur
    sheet['tracks']['camera']['end'] = dur
    sheet['tracks']['layer-1'] = {'end': dur, 'keys': keys}
    kf = copy.deepcopy(sources['frame-2'])
    kf['duration_raw'] = doc['keyframes'][0]['duration_raw']
    kf['_styk']['frameId'] = 'frame-1'
    doc['keyframes'] = [kf]
    styk.write(out_path, doc, layout)
    back, _ = styk.read(out_path)
    assert back == doc
    return doc


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..')
    run = build('run', [(1, f) for f in run_frames()], f'{out}/run-mm.styk')
    jump = build('jump', jump_frames(), f'{out}/jump-mm.styk')
    for name, d in (('run', run), ('jump', jump)):
        fr = styk.timeline(d)
        crop = (300, 60, 660, 470) if name == 'run' else (300, 0, 660, 470)
        styk.preview(d, fr, f'{out}/previews/{name}_sheet.png', f'{out}/previews/{name}.gif', crop=crop, ground=GROUND)
        print(name, 'ticks', len(fr), 'root y', [round(r[1]) for r, _ in fr])
