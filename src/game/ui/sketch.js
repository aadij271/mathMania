// Shared drawing helpers for the hand-drawn graph-paper look.

export const hex = (c) => parseInt(c.replace('#', ''), 16);
export const deg = (d) => d * Math.PI / 180;

// Graph paper: fine 20px grid with a heavier line every 100px.
export function makePaperTexture (scene, key, { bg, minor, major }, width = 1280, height = 720)
{
    if (scene.textures.exists(key)) { return key; }

    const tex = scene.textures.createCanvas(key, width, height);
    const ctx = tex.getContext();

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    const grid = (step, color) =>
    {
        ctx.strokeStyle = color;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = step - 0.5; x <= width; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, height); }
        for (let y = step - 0.5; y <= height; y += step) { ctx.moveTo(0, y); ctx.lineTo(width, y); }
        ctx.stroke();
    };

    grid(20, minor);
    grid(100, major);
    tex.refresh();

    return key;
}

// Samples a chain of cubic Bezier segments (SVG "C" style) into points.
// segs: [[c1x, c1y, c2x, c2y, x, y], ...]
export function bezierPoints (start, segs, steps = 24, map = (p) => p)
{
    let [x0, y0] = start;
    const pts = [ map({ x: x0, y: y0 }) ];

    for (const [c1x, c1y, c2x, c2y, x, y] of segs)
    {
        for (let i = 1; i <= steps; i++)
        {
            const t = i / steps;
            const u = 1 - t;
            pts.push(map({
                x: u * u * u * x0 + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * x,
                y: u * u * u * y0 + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t * t * t * y
            }));
        }
        x0 = x;
        y0 = y;
    }

    return pts;
}

export function strokeLines (g, pts)
{
    g.beginPath();
    g.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) { g.lineTo(pts[i].x, pts[i].y); }
    g.strokePath();
}

// Outline of a rounded rectangle as a point list.
export function roundRectPoints (x, y, w, h, r, arcSteps = 8)
{
    const pts = [];
    const corner = (cx, cy, a0) =>
    {
        for (let i = 0; i <= arcSteps; i++)
        {
            const a = a0 + (Math.PI / 2) * (i / arcSteps);
            pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
        }
    };

    corner(x + w - r, y + r, -Math.PI / 2);
    corner(x + w - r, y + h - r, 0);
    corner(x + r, y + h - r, Math.PI / 2);
    corner(x + r, y + r, Math.PI);
    pts.push({ ...pts[0] });

    return pts;
}

// Strokes a closed or open point list as dashes.
export function strokeDashed (g, pts, dash = 10, gap = 7)
{
    let draw = true;
    let left = dash;

    for (let i = 0; i < pts.length - 1; i++)
    {
        let ax = pts[i].x, ay = pts[i].y;
        const bx = pts[i + 1].x, by = pts[i + 1].y;
        let segLen = Math.hypot(bx - ax, by - ay);

        while (segLen > 0)
        {
            const step = Math.min(left, segLen);
            const t = step / segLen;
            const nx = ax + (bx - ax) * t;
            const ny = ay + (by - ay) * t;

            if (draw) { g.lineBetween(ax, ay, nx, ny); }

            ax = nx;
            ay = ny;
            segLen -= step;
            left -= step;

            if (left <= 0)
            {
                draw = !draw;
                left = draw ? dash : gap;
            }
        }
    }
}
