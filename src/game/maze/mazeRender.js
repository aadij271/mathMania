import { hex, seeded, HAND } from '../ui/sketch';
import { C } from '../ui/labyrinth';

const ROCK = { dark: '#0a0716', mid: '#150f2c', light: '#1d1639' };
const WALL = { top: '#3a2f68', block: '#46397c', mortar: '#2a2150', lip: '#7c68c8', edge: '#07050f' };
const FLOOR = { base: '#2b2352', joint: '#1b1536', minor: '#352c63' };
const BAND = 34;

function offsetLine (pts, d)
{
    return pts.map((p, i) =>
    {
        const a = pts[Math.max(0, i - 1)];
        const b = pts[Math.min(pts.length - 1, i + 1)];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const l = Math.hypot(dx, dy) || 1;
        return { x: p.x - dy / l * d, y: p.y + dx / l * d };
    });
}

function polyPath (ctx, pts)
{
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) { ctx.lineTo(pts[i].x, pts[i].y); }
}

function makeRock (w, h, seed)
{
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const ctx = cv.getContext('2d');
    const rnd = seeded(seed);
    ctx.fillStyle = ROCK.dark;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++)
    {
        const x = rnd() * w;
        const y = rnd() * h;
        const r = 120 + rnd() * 220;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, rnd() < 0.5 ? 'rgba(29,22,57,0.55)' : 'rgba(21,15,44,0.6)');
        g.addColorStop(1, 'rgba(21,15,44,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    ctx.strokeStyle = 'rgba(120,100,200,0.06)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 60; i++)
    {
        let x = rnd() * w;
        let y = rnd() * h;
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let k = 0; k < 4; k++)
        {
            x += (rnd() - 0.5) * 50;
            y += (rnd() - 0.2) * 40;
            ctx.lineTo(x, y);
        }
        ctx.stroke();
    }
    return cv;
}

export function drawDark (scene, lines, { key, width = 2 * (28 + BAND) + 30, depth = 4 })
{
    const list = Array.isArray(lines[0]) ? lines : [ lines ];
    const all = list.flat();
    const pad = width;
    const x0 = Math.min(...all.map((p) => p.x)) - pad;
    const y0 = Math.min(...all.map((p) => p.y)) - pad;
    const cw = Math.ceil(Math.max(...all.map((p) => p.x)) + pad - x0);
    const chh = Math.ceil(Math.max(...all.map((p) => p.y)) + pad - y0);
    if (scene.textures.exists(key)) { scene.textures.remove(key); }
    const tex = scene.textures.createCanvas(key, cw, chh);
    const ctx = tex.getContext();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.filter = 'blur(10px)';
    ctx.strokeStyle = ROCK.dark;
    list.forEach((pts) =>
    {
        ctx.lineWidth = width;
        ctx.globalAlpha = 0.97;
        ctx.beginPath();
        polyPath(ctx, pts.map((p) => ({ x: p.x - x0, y: p.y - y0 })));
        ctx.stroke();
    });
    tex.refresh();
    return scene.add.image(x0, y0, key).setOrigin(0, 0).setDepth(depth);
}

export function drawMaze (scene, pieces, { plane, w, h, key = 'll1-maze', seed = 5, axes = { u0: -1.2, u1: 21.6, v0: -1.2, v1: 9.6 } })
{
    const tex = scene.textures.exists(key) ? scene.textures.get(key) : scene.textures.createCanvas(key, w, h);
    const ctx = tex.getContext();
    const rock = makeRock(w, h, seed);
    const tileRnd = seeded(seed + 1);
    const COLS = Math.ceil(w / plane.unit) + 6;
    const ROWS = Math.ceil(h / plane.unit) + 6;
    const shade = Array.from({ length: COLS * ROWS }, () => tileRnd());

    const open = () => pieces.filter((p) => p.open);

    const line = (p) => [ ...p.segs.map((sg) => sg[0]), p.segs[p.segs.length - 1][1] ];
    const isRoom = (p) => p.segs.length === 1 && p.segs[0][0] === p.segs[0][1];

    const stroke = (p, width, style, dash = null) =>
    {
        ctx.lineWidth = width;
        ctx.strokeStyle = style;
        ctx.setLineDash(dash || []);
        ctx.beginPath();
        const pts = line(p);
        if (isRoom(p)) { ctx.arc(pts[0].x, pts[0].y, width / 2, 0, Math.PI * 2); ctx.fillStyle = style; ctx.fill(); }
        else { polyPath(ctx, pts); ctx.stroke(); }
        ctx.setLineDash([]);
    };

    // All wound the same way so the union of quads and discs fills solid
    const floorPath = () =>
    {
        ctx.beginPath();
        open().forEach((p) => p.segs.forEach(([ a, b ]) =>
        {
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const len = Math.hypot(dx, dy);
            if (len > 0)
            {
                const nx = -dy / len * p.r;
                const ny = dx / len * p.r;
                const quad = [ { x: a.x + nx, y: a.y + ny }, { x: b.x + nx, y: b.y + ny }, { x: b.x - nx, y: b.y - ny }, { x: a.x - nx, y: a.y - ny } ];
                let area = 0;
                quad.forEach((q, i) => { const n = quad[(i + 1) % 4]; area += q.x * n.y - n.x * q.y; });
                if (area < 0) { quad.reverse(); }
                polyPath(ctx, quad);
                ctx.closePath();
            }
            [ a, b ].forEach((c) => { ctx.moveTo(c.x + p.r, c.y); ctx.arc(c.x, c.y, p.r, 0, Math.PI * 2, false); });
        }));
    };

    const insideFloor = (x, y, margin = 0) => open().some((p) => p.segs.some(([ a, b ]) =>
    {
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const l2 = dx * dx + dy * dy;
        const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / l2));
        return Math.hypot(x - (a.x + t * dx), y - (a.y + t * dy)) < p.r - margin;
    }));

    const font = (px) => `${px}px ${HAND}`;

    function render ()
    {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(rock, 0, 0);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        open().forEach((p) => stroke(p, 2 * (p.r + BAND) + 8, WALL.edge));
        open().forEach((p) => stroke(p, 2 * (p.r + BAND), WALL.top));
        ctx.lineCap = 'butt';
        open().forEach((p) =>
        {
            const d = p.r + BAND / 2;
            if (isRoom(p))
            {
                const c = line(p)[0];
                ctx.lineWidth = BAND - 4;
                ctx.strokeStyle = WALL.block;
                ctx.setLineDash([ 24, 4 ]);
                ctx.beginPath();
                ctx.arc(c.x, c.y, d, 0, Math.PI * 2);
                ctx.stroke();
                ctx.setLineDash([]);
                return;
            }
            [ d, -d ].forEach((side, s) =>
            {
                ctx.lineWidth = BAND - 4;
                ctx.strokeStyle = s ? WALL.block : '#41367a';
                ctx.setLineDash([ 22, 4 ]);
                ctx.lineDashOffset = s ? 11 : 0;
                ctx.beginPath();
                polyPath(ctx, offsetLine(line(p), side));
                ctx.stroke();
            });
            ctx.setLineDash([]);
            ctx.lineDashOffset = 0;
        });
        ctx.lineCap = 'round';

        open().forEach((p) => stroke(p, 2 * p.r + 9, WALL.lip));
        floorPath();
        ctx.fillStyle = FLOOR.base;
        ctx.fill();

        ctx.save();
        floorPath();
        ctx.clip();

        const x0 = plane.ox - 3 * plane.unit;
        const y0 = plane.wy(ROWS - 3);
        for (let i = 0; i < COLS; i++)
        {
            for (let j = 0; j < ROWS; j++)
            {
                const t = shade[i * ROWS + j];
                ctx.fillStyle = `rgba(${t > 0.5 ? '255,255,255' : '0,0,0'},${(0.02 + t * 0.05).toFixed(3)})`;
                ctx.fillRect(x0 + i * plane.unit, y0 + j * plane.unit, plane.unit, plane.unit);
            }
        }
        ctx.lineWidth = 1;
        ctx.strokeStyle = FLOOR.minor;
        ctx.beginPath();
        for (let i = 0; i <= COLS * 2; i++)
        {
            ctx.moveTo(x0 + i * plane.unit / 2, 0);
            ctx.lineTo(x0 + i * plane.unit / 2, h);
        }
        for (let j = 0; j <= ROWS * 2; j++)
        {
            ctx.moveTo(0, y0 + j * plane.unit / 2);
            ctx.lineTo(w, y0 + j * plane.unit / 2);
        }
        ctx.stroke();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = FLOOR.joint;
        ctx.beginPath();
        for (let i = 0; i <= COLS; i++)
        {
            ctx.moveTo(x0 + i * plane.unit, 0);
            ctx.lineTo(x0 + i * plane.unit, h);
        }
        for (let j = 0; j <= ROWS; j++)
        {
            ctx.moveTo(0, y0 + j * plane.unit);
            ctx.lineTo(w, y0 + j * plane.unit);
        }
        ctx.stroke();

        const ox = plane.wx(0);
        const oy = plane.wy(0);
        ctx.lineCap = 'butt';
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(207,196,242,0.55)';
        ctx.beginPath();
        ctx.moveTo(plane.wx(axes.u0), oy);
        ctx.lineTo(plane.wx(axes.u1), oy);
        ctx.moveTo(ox, plane.wy(axes.v0));
        ctx.lineTo(ox, plane.wy(axes.v1));
        ctx.stroke();

        const mask = document.createElement('canvas');
        mask.width = w;
        mask.height = h;
        const m = mask.getContext('2d');
        m.fillStyle = '#000';
        m.fillRect(0, 0, w, h);
        m.globalCompositeOperation = 'destination-out';
        m.lineCap = 'round';
        m.fillStyle = '#000';
        m.strokeStyle = '#000';
        open().forEach((p) =>
        {
            m.lineWidth = 2 * p.r;
            m.beginPath();
            if (isRoom(p)) { m.arc(line(p)[0].x, line(p)[0].y, p.r, 0, Math.PI * 2); m.fill(); }
            else { polyPath(m, line(p)); m.stroke(); }
        });
        ctx.shadowColor = 'rgba(0,0,0,0.7)';
        ctx.shadowBlur = 20;
        ctx.drawImage(mask, 0, 0);
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.restore();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = font(20);
        ctx.fillStyle = 'rgba(207,196,242,0.8)';
        for (let k = Math.ceil(axes.u0); k <= Math.floor(axes.u1); k++)
        {
            if (k !== 0 && insideFloor(plane.wx(k), oy + 24, 8)) { ctx.fillText(String(k), plane.wx(k), oy + 24); }
        }
        ctx.textAlign = 'right';
        for (let k = Math.ceil(axes.v0); k <= Math.floor(axes.v1); k++)
        {
            if (k !== 0 && insideFloor(ox - 22, plane.wy(k), 8)) { ctx.fillText(String(k), ox - 12, plane.wy(k)); }
        }
        tex.refresh();
    }

    render();
    const image = scene.add.image(0, 0, key).setOrigin(0, 0).setDepth(0);
    return { image, refresh: render };
}

export function drawCurves (scene, curves, { depth = 1.6 } = {})
{
    const g = scene.add.graphics().setDepth(depth);
    curves.forEach(({ pts }) =>
    {
        g.lineStyle(13, hex(C.gold), 0.1);
        g.strokePoints(pts, false);
        g.lineStyle(3.2, hex('#ffe9a8'), 0.85);
        g.strokePoints(pts, false);

        let carry = 60;
        for (let i = 1; i < pts.length; i++)
        {
            const a = pts[i - 1];
            const b = pts[i];
            const len = Math.hypot(b.x - a.x, b.y - a.y);
            const ang = Math.atan2(b.y - a.y, b.x - a.x);
            let at = carry;
            while (at < len)
            {
                const x = a.x + Math.cos(ang) * at;
                const y = a.y + Math.sin(ang) * at;
                g.lineStyle(2.4, hex(C.gold), 0.6);
                g.beginPath();
                g.moveTo(x - Math.cos(ang - 0.6) * 7, y - Math.sin(ang - 0.6) * 7);
                g.lineTo(x, y);
                g.lineTo(x - Math.cos(ang + 0.6) * 7, y - Math.sin(ang + 0.6) * 7);
                g.strokePath();
                at += 160;
            }
            carry = at - len;
        }
    });
    return g;
}

export function makeWallLantern (scene, x, y, { dy = -44 } = {})
{
    const lx = x;
    const ly = y + dy;
    const l = { x, y, lit: false };
    const base = scene.add.graphics().setDepth(2.6);
    base.fillStyle(hex('#2a2150'), 1);
    base.fillCircle(lx, ly, 17);
    base.lineStyle(2.4, hex(WALL.lip), 1);
    base.strokeCircle(lx, ly, 17);
    l.glow = scene.add.circle(lx, ly, 34, hex(C.gold), 0).setDepth(2.5);
    l.bulb = scene.add.graphics().setDepth(2.7);
    l.draw = (lit) =>
    {
        l.bulb.clear();
        l.bulb.fillStyle(hex(lit ? C.gold : C.card), 1);
        l.bulb.fillCircle(lx, ly, 9);
        l.bulb.lineStyle(2, hex(lit ? C.goldLight : C.ink), 1);
        l.bulb.strokeCircle(lx, ly, 9);
        if (lit)
        {
            l.bulb.fillStyle(hex(C.goldLight), 1);
            l.bulb.fillCircle(lx - 2, ly - 2, 3);
        }
    };
    l.draw(false);
    return l;
}
