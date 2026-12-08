import { hex, deg, strokeLines, wobblyCircle, wobblyRectPoints, boil, markerLine, seeded, HAND, TITLE } from './sketch';
import { sketchDialogue } from './papyrus/papyrus';

export const C = {
    bg: '#17122a', minor: '#251d40', major: '#34295a',
    ground: '#221a42', void: '#07050f',
    ink: '#c7b2ff', faint: '#4a3c78', dash: '#8f74e6',
    label: '#cfc4f2', title: '#f4f0ff', card: '#0e0a1c',
    hole: '#e6dcff', plank: '#34295a',
    gold: '#f0c33c', goldLight: '#fff3b0', wrong: '#ff8a7a'
};

const W = 1280;
const H = 720;

export function limitCard (scene, { x, y, a, seed = 60, answer = '?', w = 250, h = 96, depth = 7, fixed = false })
{
    const card = scene.add.container(x, y).setDepth(depth);
    if (fixed) { card.setScrollFactor(0); }

    const bg = scene.add.graphics();
    boil(scene, bg, (g, rnd) =>
    {
        g.fillStyle(hex(C.card), 0.92);
        g.fillPoints(wobblyRectPoints(-w / 2, -h / 2, w, h, rnd, 1.4).slice(0, -1), true);
        g.lineStyle(2.5, hex(C.ink), 1);
        strokeLines(g, wobblyRectPoints(-w / 2, -h / 2, w, h, rnd, 1.4));
    }, { seed, fps: 5 });

    const lim = scene.add.text(0, 0, 'lim', { fontFamily: HAND, fontSize: '40px', color: C.title }).setOrigin(0, 0.5);
    const sub = scene.add.text(0, 0, `x→${a}`, { fontFamily: HAND, fontSize: '20px', color: C.gold }).setOrigin(0.5, 0);
    const expr = scene.add.text(0, 0, 'f(x) =', { fontFamily: HAND, fontSize: '40px', color: C.title }).setOrigin(0, 0.5);
    const ans = scene.add.text(0, 0, answer, { fontFamily: HAND, fontSize: '40px', color: C.gold }).setOrigin(0, 0.5);

    const total = lim.width + 12 + expr.width + 10 + 60;
    let cx = -total / 2;
    lim.setPosition(cx, -10);
    sub.setPosition(cx + lim.width / 2, 12);
    cx += lim.width + 12;
    expr.setPosition(cx, -10);
    ans.setPosition(cx + expr.width + 10, -10);

    card.add([ bg, lim, sub, expr, ans ]);
    return { card, ans };
}

export function makeLantern (scene, x, y)
{
    const l = { x, y, lit: false };
    const post = scene.add.graphics().setDepth(2.6);
    post.lineStyle(3, hex(C.ink), 1);
    post.lineBetween(x, y, x, y - 70);
    post.lineBetween(x, y - 70, x + 16, y - 70);
    post.lineBetween(x + 16, y - 70, x + 16, y - 62);

    l.glow = scene.add.circle(x + 16, y - 50, 22, hex(C.gold), 0).setDepth(2.6);
    l.bulb = scene.add.graphics().setDepth(2.7);
    l.draw = (lit) =>
    {
        l.bulb.clear();
        l.bulb.fillStyle(hex(lit ? C.gold : C.card), 1);
        l.bulb.fillRoundedRect(x + 8, y - 62, 16, 22, 4);
        l.bulb.lineStyle(2, hex(lit ? C.goldLight : C.ink), 1);
        l.bulb.strokeRoundedRect(x + 8, y - 62, 16, 22, 4);
    };
    l.draw(false);
    return l;
}

export function lightLantern (scene, l)
{
    if (l.lit) { return false; }
    l.lit = true;
    l.draw(true);
    l.glow.setAlpha(0.3);
    scene.tweens.add({ targets: l.glow, scale: { from: 0.85, to: 1.2 }, alpha: { from: 0.32, to: 0.14 }, duration: 1200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    return true;
}

export function drawGate (scene, x, y)
{
    const g = scene.add.graphics().setDepth(2.4);
    const glow = scene.add.circle(x, y, 60, hex(C.gold), 0.18).setDepth(2.3);
    scene.tweens.add({ targets: glow, scale: { from: 0.9, to: 1.3 }, alpha: { from: 0.22, to: 0.08 }, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    boil(scene, g, (gg, rnd) =>
    {
        gg.fillStyle(hex(C.card), 1);
        gg.fillCircle(x, y, 44);
        gg.lineStyle(3, hex(C.ink), 1);
        strokeLines(gg, wobblyCircle(x, y, 46, rnd));
        gg.lineStyle(2.5, hex(C.gold), 1);
        [ 36, 25, 14 ].forEach((r, i) =>
        {
            gg.beginPath();
            gg.arc(x, y, r, deg(30 + i * 110), deg(330 + i * 110));
            gg.strokePath();
        });
    }, { seed: 77, fps: 5 });
    return g;
}

export function showTitle (scene, eyebrowText, titleText)
{
    const eyebrow = scene.add.text(W / 2, 250, eyebrowText, { fontFamily: TITLE, fontSize: '30px', color: C.dash }).setOrigin(0.5);
    const title = scene.add.text(W / 2, 310, titleText, { fontFamily: '"Indie Flower", cursive', fontSize: '72px', color: C.title }).setOrigin(0.5);
    const under = scene.add.graphics();
    markerLine(under, W / 2 - title.width / 2, 352, title.width, seeded(12), C.gold, { thick: 7, rise: -3 });
    const parts = [ eyebrow, title, under ];
    parts.forEach((p) => p.setScrollFactor(0).setDepth(40));
    scene.tweens.add({ targets: parts, alpha: 0, duration: 700, delay: 2200, onComplete: () => parts.forEach((p) => p.destroy()) });
}

export function progressCircles (scene, x, y, count, done)
{
    const g = scene.add.graphics().setScrollFactor(0).setDepth(50);
    boil(scene, g, (gg, rnd) =>
    {
        for (let i = 0; i < count; i++)
        {
            const cx = x + i * 34;
            if (done(i))
            {
                gg.fillStyle(hex(C.gold), 1);
                gg.fillCircle(cx, y, 11);
            }
            gg.lineStyle(2.5, hex(done(i) ? C.goldLight : C.ink), 1);
            strokeLines(gg, wobblyCircle(cx, y, 11, rnd));
        }
    }, { seed: 90 });
    return g;
}

// Needs scene.caption (a sketchDialogue) and scene.narration (holds the pending timer).
export function narrate (scene, lines)
{
    if (scene.narration) { scene.narration.remove(false); }
    let i = 0;
    const next = () =>
    {
        if (i >= lines.length) { scene.caption.hide(); scene.narration = null; return; }
        const line = lines[i++];
        scene.caption.say(line);
        scene.narration = scene.time.delayedCall(1800 + line.length * 55, next);
    };
    next();
}

export function stationMarker (scene, { x, y, label, depth = 4.8 })
{
    const g = scene.add.graphics().setDepth(depth).setVisible(false);
    g.fillStyle(hex(C.gold), 0.25);
    g.fillCircle(x, y, 11);
    g.fillStyle(hex(C.goldLight), 1);
    g.fillCircle(x, y, 5);
    g.lineStyle(2, hex(C.ink), 1);
    g.strokeCircle(x, y, 5);
    const text = scene.add.text(x, y - 16, label, { fontFamily: HAND, fontSize: '18px', color: C.goldLight, stroke: C.bg, strokeThickness: 4 })
        .setOrigin(0.5, 1).setDepth(depth).setVisible(false);
    const s = { x, y, lit: false, g, text };
    s.light = () =>
    {
        if (s.lit) { return; }
        s.lit = true;
        g.setVisible(true);
        text.setVisible(true);
        scene.tweens.add({ targets: [ g, text ], alpha: { from: 0, to: 1 }, duration: 250 });
    };
    return s;
}

export function planeRulers (scene, plane)
{
    const g = scene.add.graphics().setScrollFactor(0).setDepth(48);
    const label = (color = C.label, size = 16) => scene.add.text(0, 0, '', { fontFamily: HAND, fontSize: `${size}px`, color })
        .setOrigin(0.5).setScrollFactor(0).setDepth(49).setAlpha(0.85);
    const xs = Array.from({ length: 16 }, () => label());
    const ys = Array.from({ length: 10 }, () => label());
    const read = scene.add.text(W - 18, H - 34, '', { fontFamily: HAND, fontSize: '24px', color: C.gold, stroke: C.bg, strokeThickness: 4 })
        .setOrigin(1, 1).setScrollFactor(0).setDepth(49);
    const BOTTOM = H - 26;
    const LEFT = 34;
    const TOP = 104;
    let noV = false;

    return {
        hideV (hide) { noV = hide; },

        update (px, py)
        {
            const cam = scene.cameras.main;
            g.clear();
            g.fillStyle(hex(C.card), 0.6);
            g.fillRect(0, BOTTOM, W, 26);
            g.fillRect(0, TOP, LEFT, BOTTOM - TOP);
            g.lineStyle(1.5, hex(C.ink), 0.7);

            let n = 0;
            for (let k = Math.ceil(plane.toU(cam.scrollX + LEFT + 8)); k <= Math.floor(plane.toU(cam.scrollX + W - 10)) && n < xs.length; k++)
            {
                const sx = plane.wx(k) - cam.scrollX;
                g.lineBetween(sx, BOTTOM, sx, BOTTOM + 6);
                xs[n++].setText(String(k)).setPosition(sx, H - 11).setVisible(true);
            }
            while (n < xs.length) { xs[n++].setVisible(false); }

            n = 0;
            for (let k = Math.ceil(plane.toV(cam.scrollY + BOTTOM - 8)); k <= Math.floor(plane.toV(cam.scrollY + TOP + 8)) && n < ys.length && !noV; k++)
            {
                const sy = plane.wy(k) - cam.scrollY;
                g.lineBetween(LEFT - 6, sy, LEFT, sy);
                ys[n++].setText(String(k)).setPosition(16, sy).setVisible(true);
            }
            while (n < ys.length) { ys[n++].setVisible(false); }

            read.setText(`(${plane.toU(px).toFixed(1)}, ${noV ? '?' : plane.toV(py).toFixed(1)})`);
        }
    };
}

export function objectiveBanner (layer, { x = 190, y = 12, width = 860 } = {})
{
    const box = sketchDialogue(layer, { caption: true, x, y, width });
    let last = null;
    return {
        say (text)
        {
            if (text === last) { return; }
            last = text;
            box.say(text);
        },
        hide () { last = null; box.hide(); }
    };
}
