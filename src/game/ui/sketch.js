// The hand-drawn drawing kit used everywhere: torn graph-paper sheets, wobbly pen lines,
// boiling outlines, marker underlines, and the shared fonts, colours and screen size.
// Also has fadeTo(), which fades the camera out and then starts another scene.

export const hex = (c) => parseInt(c.replace('#', ''), 16);
export const deg = (d) => d * Math.PI / 180;

export const W = 1280;
export const H = 720;

export const DESK = '#1c1816';
export const HAND = '"Patrick Hand", cursive';
export const TITLE = '"Patrick Hand SC", "Patrick Hand", cursive';
export const DISPLAY = '"Indie Flower", cursive';

export const PAPYRUS = {
    paper: '#fbf8ee',
    minor: '#dfe6ea',
    major: '#c5d1d9',
    margin: '#e2a2a2',
    ink: '#222222',
    pencil: '#8a8a84',
    red: '#c8402f'
};

export const reduceMotion = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

// Fade the camera out, then start another scene; ignores repeat calls while leaving.
export function fadeTo (scene, key, data, ms = 250)
{
    if (scene.leaving) { return; }
    scene.leaving = true;
    scene.cameras.main.fadeOut(ms, 0, 0, 0);
    scene.cameras.main.once('camerafadeoutcomplete', () => scene.scene.start(key, data));
}

export function seeded (seed)
{
    let a = seed;
    return () =>
    {
        a |= 0; a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

// draw(g, rnd) must take its wobble only from rnd, so each boil frame differs a little.
export function boil (scene, g, draw, { seed = 1, fps = 7, frames = 3 } = {})
{
    let f = 0;
    const render = () =>
    {
        g.clear();
        draw(g, seeded(seed * 131 + f * 7919));
    };
    render();

    if (reduceMotion()) { return { redraw: render }; }

    const ev = scene.time.addEvent({
        delay: 1000 / fps, loop: true,
        callback: () => { f = (f + 1) % frames; render(); }
    });
    g.once('destroy', () => ev.remove());
    return { redraw: render, event: ev };
}

const sheetPolys = new Map();

function tornSheetPoints (x, y, w, h, rnd, { tooth = 16, depth = 7, tile = false } = {})
{
    const pts = [];
    const n = Math.max(2, Math.round(w / tooth));
    const step = w / n;
    const edge = (yy, dir, k) =>
    {
        if (tile && (k === 0 || k === n)) { return yy; }
        const bite = rnd() < 0.12 ? 1.8 : 1;
        const d = k % 2 === 0 ? depth * (0.25 + rnd() * 1.05) * bite : -depth * rnd() * 0.3;
        return yy + dir * (d + (rnd() - 0.5) * 1.5);
    };

    const left = tile ? x - 4 : x;
    const right = tile ? x + w + 4 : x + w;

    for (let k = 0; k <= n; k++)
    {
        const px = k === 0 ? left : k === n ? right : x + k * step + (rnd() - 0.5) * step * 0.7;
        pts.push({ x: px, y: edge(y, 1, k) });
    }
    if (!tile)
    {
        for (let s = 1; s < 4; s++) { pts.push({ x: right + (rnd() - 0.5) * 2.5, y: y + h * s / 4 }); }
    }
    for (let k = n; k >= 0; k--)
    {
        const px = k === 0 ? left : k === n ? right : x + k * step + (rnd() - 0.5) * step * 0.7;
        pts.push({ x: px, y: edge(y + h, -1, k) });
    }
    if (!tile)
    {
        for (let s = 3; s > 0; s--) { pts.push({ x: left + (rnd() - 0.5) * 2.5, y: y + h * s / 4 }); }
    }

    return pts;
}

export function makeSheetTexture (scene, key, { bg, minor, major }, width = 1280, height = 720, opts = {})
{
    const { inset = 12, side = 10, tile = false, seed = 3, shadow = true } = opts;

    if (scene.textures.exists(key)) { return { key, poly: sheetPolys.get(key) }; }

    const rnd = seeded(seed);
    const sx = tile ? 0 : side;
    const poly = tornSheetPoints(sx, inset, width - sx * 2, height - inset * 2, rnd, { tile });

    const tex = scene.textures.createCanvas(key, width, height);
    const ctx = tex.getContext();
    const trace = () =>
    {
        ctx.beginPath();
        ctx.moveTo(poly[0].x, poly[0].y);
        for (let i = 1; i < poly.length; i++) { ctx.lineTo(poly[i].x, poly[i].y); }
        ctx.closePath();
    };

    ctx.save();
    if (shadow)
    {
        ctx.shadowColor = 'rgba(0,0,0,0.55)';
        ctx.shadowBlur = 14;
        ctx.shadowOffsetY = 5;
    }
    ctx.fillStyle = bg;
    trace();
    ctx.fill();
    ctx.restore();

    ctx.save();
    trace();
    ctx.clip();

    for (let i = 0; i < (width * height) / 900; i++)
    {
        ctx.fillStyle = `rgba(120,100,70,${0.03 + rnd() * 0.05})`;
        ctx.fillRect(rnd() * width, rnd() * height, 1 + rnd() * 1.5, 1 + rnd() * 1.5);
    }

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

    const v = parseInt(bg.slice(1), 16);
    const lum = (((v >> 16) & 255) * 0.3 + ((v >> 8) & 255) * 0.59 + (v & 255) * 0.11) / 255;
    ctx.strokeStyle = lum > 0.5 ? 'rgba(60,45,30,0.18)' : 'rgba(225,210,255,0.35)';
    ctx.lineWidth = lum > 0.5 ? 2 : 3;
    trace();
    ctx.stroke();
    ctx.restore();

    tex.refresh();
    sheetPolys.set(key, poly);

    return { key, poly };
}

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

export function wobblyRectPoints (x, y, w, h, rnd, j = 1.6)
{
    const off = (m) => (rnd() - 0.5) * 2 * m;
    const c = [
        { x: x + off(2.5), y: y + off(2.5) },
        { x: x + w + off(2.5), y: y + off(2.5) },
        { x: x + w + off(2.5), y: y + h + off(2.5) },
        { x: x + off(2.5), y: y + h + off(2.5) }
    ];
    const pts = [ c[0] ];

    for (let i = 0; i < 4; i++)
    {
        const p = c[i];
        const q = c[(i + 1) % 4];
        const len = Math.hypot(q.x - p.x, q.y - p.y);
        const n = Math.max(2, Math.ceil(len / 34));
        const nx = -(q.y - p.y) / len;
        const ny = (q.x - p.x) / len;
        for (let k = 1; k <= n; k++)
        {
            const t = k / n;
            const w2 = k === n ? 0 : off(j);
            pts.push({ x: p.x + (q.x - p.x) * t + nx * w2, y: p.y + (q.y - p.y) * t + ny * w2 });
        }
    }

    const d = Math.hypot(c[1].x - c[0].x, c[1].y - c[0].y);
    pts.push({ x: c[0].x + (c[1].x - c[0].x) / d * 9, y: c[0].y + (c[1].y - c[0].y) / d * 9 + off(1) });
    return pts;
}

export function wobblyCircle (cx, cy, r, rnd)
{
    const pts = [];
    const n = 28;
    const phase = rnd() * Math.PI * 2;
    for (let i = 0; i <= n + 2; i++)
    {
        const a = phase + (i / n) * Math.PI * 2;
        const rr = r + (rnd() - 0.5) * 1.8 + (i / n) * 1.6;
        pts.push({ x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr });
    }
    return pts;
}

// Nudge each point by up to ±amt, for a hand-drawn line
export const jitter = (pts, rnd, amt) => pts.map((p) => ({ x: p.x + (rnd() - 0.5) * 2 * amt, y: p.y + (rnd() - 0.5) * 2 * amt }));

// A filled wobbly rectangle with a wobbly outline
export function wobblyBox (g, x, y, w, h, rnd, fill, ink, { alpha = 1, j = 1.6, width = 2.5 } = {})
{
    g.fillStyle(hex(fill), alpha);
    g.fillPoints(wobblyRectPoints(x, y, w, h, rnd, j).slice(0, -1), true);
    g.lineStyle(width, hex(ink), 1);
    strokeLines(g, wobblyRectPoints(x, y, w, h, rnd, j));
}

export function penRect (g, x, y, w, h, rnd, color, width = 2.2)
{
    g.lineStyle(width, hex(color), 1);
    strokeLines(g, wobblyRectPoints(x, y, w, h, rnd, 1.3));
    g.lineStyle(width * 0.5, hex(color), 0.55);
    strokeLines(g, wobblyRectPoints(x, y, w, h, rnd, 1.8));
}

export function markerLine (g, x, y, len, rnd, color, { thick = 5, t = 1, rise = -3 } = {})
{
    const n = 40;
    const top = [];
    const bot = [];
    const m = Math.max(2, Math.round(n * t));
    for (let i = 0; i <= m; i++)
    {
        const u = i / n;
        const px = x + len * u;
        const py = y + rise * u + Math.sin(u * Math.PI * 1.3) * 2 + (rnd() - 0.5) * 0.8;
        const w = thick * (0.35 + 0.65 * Math.sin(Math.min(1, u * 1.08) * Math.PI) ** 0.4);
        top.push({ x: px, y: py - w / 2 });
        bot.push({ x: px, y: py + w / 2 });
    }
    g.fillStyle(hex(color), 1);
    g.fillPoints([ ...top, ...bot.reverse() ], true);
}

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
