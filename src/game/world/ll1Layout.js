// The data behind Limit Labyrinth I: the five functions, each chamber's puzzle,
// the start and exit, and how the editor's objects become the level's layout.
// checkClearances() warns when two corridors sit so close their walls would merge.

import { makePlane, nearestOnSeg } from './plane.js';

// No Phaser in here, so tools/gen-ll1-scene.mjs can use it from plain Node.

const U = 100;
export const R = 28;
export const WORLD = { w: 2400, h: 1150 };
export const plane = makePlane({ ox: 200, oy: 1000, unit: U });

export const STEP = 0.1;
export const DARK_PAST = 0.8;

const c0 = (x) => x / 2 + 1;
const c1 = (x) => (x - 5) ** 2 / 4 + 2.75;
const c2 = (x) => Math.sqrt(6 * x - 23);
const c3 = (x) => 19 - x;
const c4 = (x) => x - 13;

// Joins: c0(4) = c1(4) = 3, c1(8) = c2(8) = 5, c2(12) = c3(12) = 7, c3(16) = c4(16) = 3.
export const FUNCS = { c0, c1, c2, c3, c4 };

// `f` is the path, `from`..`a` where it runs, `darkFrom` where it goes dark, `answers` the choices
// (bottom to top), `table` whether the approach lens writes values down (else it shows the formula),
// `rows` the stations / table rows as distances before a.
export const CHAMBERS = [
    {
        name: 'First Steps', f: c0, formula: 'x/2 + 1',
        from: 0, a: 4, darkFrom: 2.6, answers: [ 2, 3, 4 ], correct: 3,
        table: true, rows: [ 1, 0.5, 0.2, 0.1 ]
    },
    {
        name: 'The Table', f: c1, formula: '(x − 5)²/4 + 2.75',
        from: 4, a: 8, darkFrom: 6.5, answers: [ 4, 5, 6 ], correct: 5,
        table: true, rows: [ 1, 0.5, 0.1, 0.01 ]
    },
    {
        name: 'Plug It In', f: c2, formula: '√(6x − 23)',
        from: 8, a: 12, darkFrom: 10.8, answers: [ 6, 7, 8 ], correct: 7,
        table: false
    },
    {
        name: 'Downhill', f: c3, formula: '19 − x',
        from: 12, a: 16, darkFrom: 14.6, answers: [ 2, 3, 4 ], correct: 3,
        table: true, rows: [ 1, 0.5, 0.2, 0.1 ]
    },
    {
        name: 'The Way Out', f: c4, formula: 'x − 13',
        from: 16, a: 20, darkFrom: 18.6, answers: [ 6, 7, 8 ], correct: 7,
        table: false
    }
];

export const START = { u: -0.5, v: c0(-0.5) };
export const EXIT = { u: 20.8, v: 7.8 };

function route (x)
{
    if (x <= 4) { return c0(x); }
    if (x <= 8) { return c1(x); }
    if (x <= 12) { return c2(x); }
    if (x <= 16) { return c3(x); }
    return c4(x);
}

export function sample (f, x0, x1)
{
    const n = Math.max(1, Math.round((x1 - x0) / STEP));
    return Array.from({ length: n + 1 }, (_, i) =>
    {
        const u = x0 + (x1 - x0) * i / n;
        return plane.point(u, f(u));
    });
}

export function layoutFromObjects (objs)
{
    const byTag = new Map(objs.filter((o) => o.tag).map((o) => [ o.tag, o ]));
    const get = (tag) =>
    {
        const o = byTag.get(tag);
        if (!o) { throw new Error(`The maze scene has no object tagged "${tag}"`); }
        return o;
    };
    const at = (o) => plane.point(plane.toU(o.x), plane.toV(o.y));

    const pieces = objs
        .filter((o) => o.kind === 'curve' || o.kind === 'room')
        .map((o) => ({ tag: o.tag, pts: o.kind === 'room' ? [ at(o) ] : o.pts, r: o.radius }));

    const start = at(get('start'));

    const chambers = CHAMBERS.map((def, i) =>
    {
        const c = { ...def, index: i };
        c.pathPts = get(`c${i}.path`).pts;
        c.begin = plane.point(def.from, def.f(def.from));
        c.seal = plane.point(def.a, def.f(def.a));
        c.darkPts = sample(route, def.darkFrom, def.a + DARK_PAST);
        c.revealPts = sample(route, def.darkFrom, def.a);
        // Stations closer than 0.1 to a would sit on top of each other
        c.stations = (def.rows || []).filter((d) => d >= 0.1 - 1e-9).map((d) =>
        {
            const u = def.a - d;
            return { ...plane.point(u, def.f(u)), d };
        });
        return c;
    });

    return {
        start, chambers, pieces,
        gate: at(get('gate')),
        lanterns: objs.filter((o) => o.kind === 'lantern').map(at),
        curves: objs.filter((o) => o.kind === 'curve').map((o) => ({ tag: o.tag, pts: o.pts }))
    };
}

const segDist = (a, b, c, d) =>
{
    const near = (p, q, r) =>
    {
        const n = nearestOnSeg(p, q, r.x, r.y);
        return Math.hypot(r.x - n.x, r.y - n.y);
    };
    return Math.min(near(a, b, c), near(a, b, d), near(c, d, a), near(c, d, b));
};

// Pairs of corridors that aren't joined but sit close enough for their walls to merge.
export function checkClearances (pieces, margin = 8, joined = [ [ 'start', 'c0.path' ] ])
{
    const ends = (p) => [ p.pts[0], p.pts[p.pts.length - 1] ];
    const touch = (p, q) => ends(p).some((a) => ends(q).some((b) => Math.hypot(a.x - b.x, a.y - b.y) < 1.5));
    const segs = (p) => (p.pts.length === 1 ? [ [ p.pts[0], p.pts[0] ] ] : p.pts.slice(1).map((pt, i) => [ p.pts[i], pt ]));
    const bad = [];
    for (let i = 0; i < pieces.length; i++)
    {
        for (let j = i + 1; j < pieces.length; j++)
        {
            const p = pieces[i];
            const q = pieces[j];
            if (touch(p, q) || joined.some(([ x, y ]) => (x === p.tag && y === q.tag) || (x === q.tag && y === p.tag))) { continue; }
            let best = Infinity;
            segs(p).forEach(([ a, b ]) => segs(q).forEach(([ c, d ]) => { best = Math.min(best, segDist(a, b, c, d)); }));
            if (best < p.r + q.r + margin) { bad.push({ a: p.tag, b: q.tag, gap: Math.round(best), need: p.r + q.r + margin }); }
        }
    }
    return bad;
}
