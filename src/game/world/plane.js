// No imports on purpose: the layout modules that use this are checked from plain Node.

export function makePlane ({ ox, oy, unit = 100 })
{
    return {
        ox, oy, unit,
        wx: (u) => ox + u * unit,
        wy: (v) => oy - v * unit,
        toU: (px) => (px - ox) / unit,
        toV: (py) => (oy - py) / unit,
        point (u, v) { return { x: ox + u * unit, y: oy - v * unit, u, v }; }
    };
}
