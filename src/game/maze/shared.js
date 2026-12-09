import { plane, FUNCS, sample } from '../world/ll1Layout.js';

// No Phaser in here, so tools/gen-ll1-scene.mjs can run the same maths from plain Node.

export function curvePts ({ fn, xFrom, xTo, start })
{
    const f = FUNCS[fn];
    if (!f) { throw new Error(`CurveCorridor: no function called "${fn}" (see FUNCS in world/ll1Layout.js)`); }
    const pts = sample(f, xFrom, xTo);
    if (!start) { return pts; }
    const [ u, v ] = String(start).split(',').map(Number);
    return [ plane.point(u, v), ...pts ];
}
