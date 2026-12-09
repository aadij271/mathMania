// The coordinate plane laid over a level: converts between graph coordinates (u, v)
// and world pixels (x, y), with y growing upward on the plane.
// Also has nearestOnSeg(), the closest point on a line segment.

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

// The point on segment ab closest to (x, y)
export function nearestOnSeg (a, b, x, y)
{
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len2 = dx * dx + dy * dy;
    const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / len2));
    return { x: a.x + t * dx, y: a.y + t * dy };
}
