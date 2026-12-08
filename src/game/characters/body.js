import { hex, seeded } from '../ui/sketch';

// Leg lengths match the .styk rig so every pose still puts the feet on the floor.
// Poses are in authored space: facing left (-x), y down, origin on the floor under the hip.

const H = 46;

export const BUILD = {
    head: H,
    torso: 1.95 * H,
    neck: 0.2 * H,
    upperArm: 53,
    forearm: 45,
    thigh: 66,
    shin: 63,
    sole: 0.28 * H
};

export function bodyHeight (hipY)
{
    return -hipY + BUILD.sole + BUILD.torso + BUILD.neck + BUILD.head;
}

export const DEFAULT_LOOK = {
    skin: '#f3cfb0',
    hair: '#9a6238',
    robe: '#86a1d4',
    rope: '#e3c68f',
    pants: '#a8876c',
    boots: '#7f5a3e',
    satchel: '#c09062',
    wand: '#8a6440',
    spark: '#bfe8ff', sparkCore: '#ffffff',
    ink: '#222222',
    pen: 4.2,
    wobble: 1.6,
    boilFps: 7
};

const TORSO = 0, HEAD = 1, L_UPPER = 2, L_FORE = 3, R_UPPER = 4, R_FORE = 5, L_THIGH = 6, L_SHIN = 7, R_THIGH = 8, R_SHIN = 9;

const dir = (a) => ({ x: Math.cos(a), y: Math.sin(a) });
const add = (p, d, k) => ({ x: p.x + d.x * k, y: p.y + d.y * k });
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const D = Math.PI / 180;
const reduceMotion = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

export function capeTarget (vx, vy)
{
    const run = Math.min(Math.abs(vx) / 480, 1);
    return clamp(8 * D + run * 55 * D + clamp(vy / 600, -1, 1) * 35 * D, 0, 110 * D);
}

function capsulePts (a, b, r0, r1)
{
    const th = Math.atan2(b.y - a.y, b.x - a.x);
    const pts = [];
    for (let i = 0; i <= 6; i++)
    {
        const t = th - Math.PI / 2 + i * Math.PI / 6;
        pts.push({ x: b.x + Math.cos(t) * r1, y: b.y + Math.sin(t) * r1 });
    }
    for (let i = 0; i <= 6; i++)
    {
        const t = th + Math.PI / 2 + i * Math.PI / 6;
        pts.push({ x: a.x + Math.cos(t) * r0, y: a.y + Math.sin(t) * r0 });
    }
    return pts;
}

function ellipsePts (c, rx, ry, rot, n = 16)
{
    const cs = Math.cos(rot), sn = Math.sin(rot);
    const pts = [];
    for (let i = 0; i < n; i++)
    {
        const t = i / n * Math.PI * 2;
        const x = Math.cos(t) * rx, y = Math.sin(t) * ry;
        pts.push({ x: c.x + x * cs - y * sn, y: c.y + x * sn + y * cs });
    }
    return pts;
}

function subdivide (pts, maxLen = 14)
{
    const out = [];
    pts.forEach((p, i) =>
    {
        const q = pts[(i + 1) % pts.length];
        const n = Math.max(1, Math.ceil(Math.hypot(q.x - p.x, q.y - p.y) / maxLen));
        for (let k = 0; k < n; k++) { out.push({ x: p.x + (q.x - p.x) * k / n, y: p.y + (q.y - p.y) * k / n }); }
    });
    return out;
}

class Pen
{
    constructor (g, look, frame)
    {
        this.g = g;
        this.look = look;
        this.frame = frame;
        this.n = 0;
        this.ink = hex(look.ink);
    }

    rnd ()
    {
        this.n += 1;
        return seeded(this.n * 131 + this.frame * 7919);
    }

    jitter (pts, rnd, amt)
    {
        return pts.map((p) => ({ x: p.x + (rnd() - 0.5) * 2 * amt, y: p.y + (rnd() - 0.5) * 2 * amt }));
    }

    shape (pts, color, { hatch = false, pen = 1 } = {})
    {
        const g = this.g;
        const rnd = this.rnd();
        const L = this.look;
        const outline = subdivide(pts);

        if (color)
        {
            const ox = (rnd() - 0.3) * 2.2, oy = (rnd() - 0.6) * 2.2;
            g.fillStyle(hex(color), 1);
            g.fillPoints(outline.map((p) => ({ x: p.x + ox, y: p.y + oy })), true);
        }
        if (hatch) { this.hatch(outline, rnd); }

        const main = this.jitter(outline, rnd, L.wobble);
        const start = Math.floor(rnd() * main.length);
        const loop = [];
        for (let i = 0; i <= main.length + 1; i++) { loop.push(main[(start + i) % main.length]); }
        g.lineStyle(L.pen * pen, this.ink, 0.92);
        g.strokePoints(loop, false);

        const ghost = this.jitter(outline, rnd, L.wobble * 1.6);
        g.lineStyle(L.pen * pen * 0.45, this.ink, 0.3);
        g.strokePoints(ghost.slice(0, Math.ceil(ghost.length * (0.55 + rnd() * 0.35))), false);
    }

    hatch (pts, rnd)
    {
        const g = this.g;
        const hd = dir(-60 * D), nd = { x: -hd.y, y: hd.x };
        const proj = pts.map((p) => p.x * nd.x + p.y * nd.y);
        const lo = Math.min(...proj), hi = Math.max(...proj);
        g.lineStyle(this.look.pen * 0.4, this.ink, 0.38);
        for (let s = lo + 4; s < hi - 2; s += 6.5)
        {
            const ts = [];
            pts.forEach((p, i) =>
            {
                const q = pts[(i + 1) % pts.length];
                const dp = p.x * nd.x + p.y * nd.y - s, dq = q.x * nd.x + q.y * nd.y - s;
                if ((dp <= 0) !== (dq <= 0))
                {
                    const k = dp / (dp - dq);
                    const x = p.x + (q.x - p.x) * k, y = p.y + (q.y - p.y) * k;
                    ts.push(x * hd.x + y * hd.y);
                }
            });
            if (ts.length < 2) { continue; }
            const t0 = Math.min(...ts) + 2.5, t1 = Math.max(...ts) - 2.5;
            if (t1 <= t0) { continue; }
            const base = { x: nd.x * s, y: nd.y * s };
            const j = () => (rnd() - 0.5) * 1.5;
            g.lineBetween(base.x + hd.x * t0 + j(), base.y + hd.y * t0 + j(), base.x + hd.x * t1 + j(), base.y + hd.y * t1 + j());
        }
    }

    line (pts, width, color = this.look.ink, alpha = 0.92)
    {
        const rnd = this.rnd();
        const g = this.g;
        const wob = this.jitter(subdivide(pts, 10).concat([ pts[pts.length - 1] ]), rnd, this.look.wobble * 0.7);
        g.lineStyle(width, hex(color), alpha);
        g.strokePoints(wob, false);
    }

    dot (p, r, color = this.look.ink)
    {
        this.g.fillStyle(hex(color), 1);
        this.g.fillCircle(p.x, p.y, r);
    }
}

function footAngle (shinA)
{
    const perp = shinA + Math.PI / 2;
    return perp + clamp(wrap(Math.PI - perp), -50 * D, 8 * D);
}

function boot (ankle, angle)
{
    const f = dir(angle);
    const n = { x: f.y, y: -f.x };
    const heel = add(add(ankle, f, -0.2 * H), n, 0.12 * H);
    const toe = add(add(ankle, f, 0.62 * H), n, 0.14 * H);
    const bottom = Math.max(heel.y + 0.16 * H, toe.y + 0.14 * H);
    return { heel, toe, bottom };
}

function placeBoot (ankle, shinA)
{
    const natural = footAngle(shinA);
    const s = boot(ankle, natural);
    if (s.bottom <= 0) { return s; }
    const flat = natural + wrap(Math.PI - natural);
    if (boot(ankle, flat).bottom > 0) { return boot(ankle, flat); }
    let lo = 0, hi = 1;
    for (let i = 0; i < 12; i++)
    {
        const mid = (lo + hi) / 2;
        if (boot(ankle, natural + (flat - natural) * mid).bottom > 0) { lo = mid; } else { hi = mid; }
    }
    return boot(ankle, natural + (flat - natural) * hi);
}

function leg (pen, hip, thighA, shinA, far)
{
    const L = pen.look;
    const knee = add(hip, dir(thighA), BUILD.thigh);
    const sd = dir(shinA);
    const ankle = add(knee, sd, BUILD.shin);
    const b = placeBoot(ankle, shinA);
    const top = add(knee, sd, BUILD.shin * 0.45);
    const o = { hatch: far };
    pen.shape(capsulePts(hip, knee, 0.3 * H, 0.21 * H), L.pants, o);
    pen.shape(capsulePts(knee, ankle, 0.2 * H, 0.16 * H), L.pants, o);
    pen.shape(capsulePts(top, ankle, 0.22 * H, 0.19 * H), L.boots, o);
    pen.shape(capsulePts(b.heel, b.toe, 0.16 * H, 0.14 * H), L.boots, o);
    return knee;
}

function arm (pen, shoulder, upperA, foreA, far)
{
    const L = pen.look;
    const ud = dir(upperA), fd = dir(foreA);
    const elbow = add(shoulder, ud, BUILD.upperArm);
    const wrist = add(elbow, fd, BUILD.forearm);
    const hand = add(wrist, fd, 0.12 * H);
    const o = { hatch: far };
    return {
        hand,
        draw: () =>
        {
            pen.shape(ellipsePts(hand, 0.15 * H, 0.17 * H, foreA), L.skin, o);
            pen.shape(capsulePts(shoulder, elbow, 0.22 * H, 0.19 * H), L.robe, o);
            pen.shape(capsulePts(elbow, add(wrist, fd, -0.04 * H), 0.19 * H, 0.27 * H), L.robe, o);
        }
    };
}

function skirtPts (waist, hip, td, kneeA, kneeB, swing, t)
{
    const back = { x: -td.y, y: td.x };
    const fwd = { x: td.y, y: -td.x };
    const front = kneeA.x < kneeB.x ? kneeA : kneeB;
    const rear = front === kneeA ? kneeB : kneeA;
    const trail = swing * 0.35 * H + Math.sin(t * 0.015) * 0.03 * H;
    const frontHem = add(add(front, fwd, 0.3 * H), td, 0.05 * H);
    const rearHem = add(add(add(rear, back, 0.34 * H), td, 0.05 * H), back, trail);
    const midHem = { x: (frontHem.x + rearHem.x) / 2, y: Math.max(frontHem.y, rearHem.y) + 0.06 * H };
    return [
        add(waist, fwd, 0.36 * H), add(hip, fwd, 0.42 * H), frontHem, midHem, rearHem,
        add(hip, back, 0.42 * H), add(waist, back, 0.36 * H)
    ];
}

export function drawCharacter (g, pose, look = DEFAULT_LOOK, motion = {})
{
    const a = pose.a;
    const t = motion.t || 0;
    const swing = motion.cape !== undefined ? motion.cape : capeTarget(motion.vx || 0, motion.vy || 0);
    const frame = reduceMotion() ? 0 : Math.floor(t * look.boilFps / 1000) % 3;
    const pen = new Pen(g, look, frame);

    const hip = { x: pose.x, y: pose.y - BUILD.sole };
    const td = dir(a[TORSO]);
    const neckBase = add(hip, td, BUILD.torso);
    const shoulder = add(hip, td, BUILD.torso - 0.22 * H);
    const back = { x: -td.y, y: td.x };
    const fwd = { x: -back.x, y: -back.y };
    const waist = add(hip, td, 0.55 * H);

    arm(pen, shoulder, a[R_UPPER], a[R_FORE], true).draw();
    const farKnee = leg(pen, hip, a[R_THIGH], a[R_SHIN], true);
    const nearKnee = leg(pen, hip, a[L_THIGH], a[L_SHIN], false);

    const bag = add(add(hip, back, 0.42 * H), td, 0.2 * H);
    pen.shape(capsulePts(add(bag, td, 0.12 * H), add(bag, td, -0.18 * H), 0.26 * H, 0.28 * H), look.satchel);

    pen.shape(capsulePts(waist, add(neckBase, td, -0.35 * H), 0.36 * H, 0.42 * H), look.robe);
    pen.shape(skirtPts(waist, hip, td, nearKnee, farKnee, swing, t), look.robe);
    pen.line([ add(waist, back, 0.38 * H), add(waist, fwd, 0.38 * H) ], look.pen * 1.6, look.rope, 1);
    pen.line([ add(waist, back, 0.38 * H), add(waist, fwd, 0.38 * H) ], look.pen * 0.5);
    const knot = add(waist, fwd, 0.3 * H);
    pen.shape(ellipsePts(knot, 0.08 * H, 0.07 * H, 0, 8), look.rope, { pen: 0.6 });
    pen.line([ knot, add(add(knot, td, -0.45 * H), fwd, 0.05 * H + Math.sin(t * 0.02) * 0.03 * H) ], look.pen * 0.7);

    pen.line([ add(add(neckBase, td, -0.25 * H), fwd, 0.28 * H), add(bag, td, 0.1 * H) ], look.pen * 0.9);

    drawHead(pen, neckBase, a[HEAD], swing);

    const nearArm = arm(pen, shoulder, a[L_UPPER], a[L_FORE], false);
    drawWand(pen, nearArm.hand, a[L_FORE], t);
    nearArm.draw();
}

function drawHead (pen, neckBase, headA, swing)
{
    const L = pen.look;
    const u = dir(headA);
    const f = { x: u.y, y: -u.x };
    const rot = Math.atan2(f.y, f.x);
    const headTop = add(neckBase, u, BUILD.neck);
    const hc = add(headTop, u, 0.5 * H);
    const at = (fk, uk) => ({ x: hc.x + f.x * fk * H + u.x * uk * H, y: hc.y + f.y * fk * H + u.y * uk * H });

    pen.shape(capsulePts(add(neckBase, u, -0.15 * H), headTop, 0.16 * H, 0.15 * H), L.skin);

    const sw = swing * 0.12;
    pen.shape([
        at(0.42, 0.3), at(0.2, 0.52), at(0.05, 0.72 + sw * 0.2), at(-0.12, 0.52), at(-0.4 - sw, 0.68),
        at(-0.38, 0.42), at(-0.72 - sw, 0.4), at(-0.5, 0.16), at(-0.74 - sw, 0.02), at(-0.48, -0.14),
        at(-0.44, -0.3), at(0.0, -0.1), at(0.25, 0.15)
    ], L.hair);

    pen.shape([
        at(0.44, 0.24), at(0.42, 0.04), at(0.52, -0.06), at(0.42, -0.14), at(0.38, -0.32),
        at(0.18, -0.46), at(-0.08, -0.44), at(-0.24, -0.3), at(-0.2, 0.02), at(0.0, 0.2), at(0.22, 0.24)
    ], L.skin);
    pen.shape(ellipsePts(at(-0.14, -0.08), 0.07 * H, 0.1 * H, rot, 8), L.skin, { pen: 0.6 });

    pen.line([ at(0.0, 0.3), at(0.22, 0.22), at(0.3, 0.12) ], L.pen * 0.8);
    pen.line([ at(0.18, 0.3), at(0.38, 0.24), at(0.42, 0.14) ], L.pen * 0.8);

    pen.dot(at(0.29, 0.02), 0.055 * H);
    pen.line([ at(0.2, 0.15), at(0.36, 0.14) ], L.pen * 0.7);
    pen.line([ at(0.28, -0.27), at(0.36, -0.25), at(0.41, -0.2) ], L.pen * 0.6);
}

function drawWand (pen, hand, foreA, t)
{
    const L = pen.look;
    const g = pen.g;
    const wd = dir(foreA + 55 * D);
    const tipP = add(hand, wd, 0.8 * H);
    const kink = add(add(hand, wd, 0.42 * H), { x: -wd.y, y: wd.x }, 0.05 * H);
    pen.line([ add(hand, wd, -0.2 * H), kink, tipP ], L.pen * 1.5, L.wand, 1);
    pen.line([ add(hand, wd, -0.2 * H), kink, tipP ], L.pen * 0.45);

    const flicker = 0.75 + 0.25 * Math.sin(t * 0.021) * Math.sin(t * 0.0137 + 1);
    g.fillStyle(hex(L.spark), 0.4 * flicker);
    g.fillCircle(tipP.x, tipP.y, 0.22 * H * flicker);
    const r = 0.16 * H * flicker;
    const rot = t * 0.003;
    pen.line([ add(tipP, dir(rot), -r), add(tipP, dir(rot), r) ], L.pen * 0.6);
    pen.line([ add(tipP, dir(rot + Math.PI / 2), -r), add(tipP, dir(rot + Math.PI / 2), r) ], L.pen * 0.6);
    pen.dot(tipP, 0.05 * H, L.sparkCore);
}
