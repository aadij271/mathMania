// Draws the apprentice mage seen from straight above, for top-down maze levels.
// drawTopDownMage() takes the facing angle and walk phase, so the robe and arms
// sway as the player moves. Used by MazePlayer.

import { hex } from '../ui/sketch';
import { DEFAULT_LOOK } from './body';

const INK = '#222222';

const rot = (angle) =>
{
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    return (x, y) => ({ x: x * c - y * s, y: x * s + y * c });
};

const ellipse = (T, cx, cy, rx, ry, n = 18) =>
    Array.from({ length: n }, (_, i) =>
    {
        const a = i / n * Math.PI * 2;
        return T(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry);
    });

function shape (g, pts, fill, pen = 2)
{
    g.fillStyle(hex(fill), 1);
    g.fillPoints(pts, true);
    g.lineStyle(pen, hex(INK), 1);
    g.strokePoints(pts, true);
}

function limb (g, a, b, w, fill)
{
    g.lineStyle(w + 2.4, hex(INK), 1);
    g.lineBetween(a.x, a.y, b.x, b.y);
    g.lineStyle(w, hex(fill), 1);
    g.lineBetween(a.x, a.y, b.x, b.y);
}

export function drawTopDownMage (g, { angle = 0, phase = 0, speed = 0, t = 0 }, look = DEFAULT_LOOK)
{
    g.clear();
    const T = rot(angle);
    const swing = Math.sin(phase) * 5 * speed;
    const bob = 1 + Math.sin(phase * 2) * 0.025 * speed + Math.sin(t / 700) * 0.012;

    g.fillStyle(0x000000, 0.35);
    g.fillEllipse(2.5, 4, 40 * bob, 34 * bob);

    const tail = 6 + speed * 12;
    const hem = [];
    for (let i = 0; i <= 8; i++)
    {
        const y = -15 + i * 30 / 8;
        const wave = Math.sin(t / 130 + i * 1.3 + phase) * (1.2 + speed * 2.2);
        hem.push(T(-9 - tail - Math.cos((i / 8 - 0.5) * Math.PI) * 2 + wave, y));
    }
    shape(g, [ T(-2, -15), ...hem, T(-2, 15) ], '#6c88bd', 2);

    shape(g, ellipse(T, -8, 15, 6, 5.2, 12), look.satchel, 1.8);
    g.lineStyle(4.4, hex(INK), 1);
    const s0 = T(-7, -13);
    const s1 = T(6, 14);
    g.lineBetween(s0.x, s0.y, s1.x, s1.y);
    g.lineStyle(2.6, hex(look.rope), 1);
    g.lineBetween(s0.x, s0.y, s1.x, s1.y);

    const lShoulder = T(1, -15);
    const rShoulder = T(1, 15);
    const lHand = T(10 + swing, -17);
    const rHand = T(10 - swing, 16);
    limb(g, lShoulder, lHand, 7, look.robe);
    limb(g, rShoulder, rHand, 7, look.robe);
    const tip = T(26 - swing, 14);
    limb(g, rHand, tip, 2.6, look.wand);
    const pulse = 0.55 + 0.45 * Math.sin(t / 160);
    g.fillStyle(hex(look.spark), 0.3 * pulse);
    g.fillCircle(tip.x, tip.y, 6);
    g.fillStyle(hex(look.sparkCore), 0.95);
    g.fillCircle(tip.x, tip.y, 2.1);
    [ lHand, rHand ].forEach((h) =>
    {
        g.fillStyle(hex(look.skin), 1);
        g.fillCircle(h.x, h.y, 3.6);
        g.lineStyle(1.6, hex(INK), 1);
        g.strokeCircle(h.x, h.y, 3.6);
    });

    shape(g, ellipse(T, 0, 0, 10.5 * bob, 18 * bob, 22), look.robe, 2.2);
    g.lineStyle(1.5, hex(INK), 0.55);
    const f0 = T(-8, -2);
    const f1 = T(5, 3);
    g.lineBetween(f0.x, f0.y, f1.x, f1.y);

    [ -1, 1 ].forEach((side) => shape(g, ellipse(T, 0.5, side * 10.4, 2.4, 3, 8), look.skin, 1.6));
    shape(g, ellipse(T, 2.2, 0, 10.5, 10.2, 20), look.skin, 2);

    const mop = [];
    const spikes = 11;
    for (let i = 0; i < spikes * 2; i++)
    {
        const a = Math.PI * 0.42 + i / (spikes * 2) * Math.PI * 2 * 0.82;
        const out = i % 2 === 0 ? 12.6 + ((i * 7) % 3) * 0.9 : 9.4;
        mop.push(T(-1.6 + Math.cos(a) * out, Math.sin(a) * out));
    }
    for (let k = 1; k <= 6; k++)
    {
        const y = -7.4 + k * 14.8 / 7;
        mop.push(T(4.8 - Math.cos((k / 7 - 0.5) * 2.4) * 2.6 + Math.sin(k * 2.1) * 0.6, y));
    }
    shape(g, mop, look.hair, 2.2);

    g.lineStyle(1.7, hex(INK), 0.8);
    const swirl = [];
    for (let i = 0; i <= 12; i++)
    {
        const a = i / 12 * Math.PI * 1.7;
        swirl.push(T(-2.2 + Math.cos(a) * (1 + i * 0.5), -0.5 + Math.sin(a) * (1 + i * 0.5)));
    }
    g.strokePoints(swirl, false);
    [ [ -7, -5, -10, -9 ], [ -6, 4, -10, 8 ], [ 1, -7, 3, -10 ] ].forEach(([ x0, y0, x1, y1 ]) =>
    {
        const a = T(x0, y0);
        const b = T(x1, y1);
        g.lineBetween(a.x, a.y, b.x, b.y);
    });
}
