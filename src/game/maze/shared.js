import { plane, FUNCS, STEP } from '../world/ll1Layout.js';

// No Phaser in here, so tools/gen-ll1-scene.mjs can run the same maths from plain Node.

export function corridorPts ({ x, y, points })
{
    const dx = x - plane.ox;
    const dy = y - plane.oy;
    return String(points).trim().split(/\s+/).filter(Boolean).map((s) =>
    {
        const [ u, v ] = s.split(',').map(Number);
        return plane.point(plane.toU(plane.wx(u) + dx), plane.toV(plane.wy(v) + dy));
    });
}

export function curvePts ({ fn, xFrom, xTo, start })
{
    const f = FUNCS[fn];
    if (!f) { throw new Error(`CurveCorridor: no function called "${fn}" (see FUNCS in world/ll1Layout.js)`); }
    const n = Math.max(1, Math.round((xTo - xFrom) / STEP));
    const out = [];
    if (start)
    {
        const [ u, v ] = String(start).split(',').map(Number);
        out.push(plane.point(u, v));
    }
    for (let i = 0; i <= n; i++)
    {
        const u = xFrom + (xTo - xFrom) * i / n;
        out.push(plane.point(u, f(u)));
    }
    return out;
}
