import { Scene } from 'phaser';
import { hex, makeSheetTexture, strokeLines, seeded, wobblyCircle, wobblyRectPoints, boil, markerLine, DESK, HAND, TITLE } from '../ui/sketch';
import { papyrusLayer, sketchDialogue, handButton } from '../ui/papyrus/papyrus';
import { WIZARD, makeWizardAnims } from '../characters/wizardSprite';
import { DEFAULT_LOOK as LOOK } from '../characters/body';

// The tunnel is pseudo-3D, redrawn every frame by render3D(): geo() polygons clipped at the near
// plane, part() billboards scaled by distance, and per-frame ticks for moving things.

const W = 1280;
const H = 720;
const TUNNEL_Y = 1000;

const C = {
    bg: '#17122a', minor: '#251d40', major: '#34295a', margin: '#6b52c9',
    ink: '#c7b2ff', faint: '#4a3c78', dash: '#8f74e6', wall: '#120d24', rock: '#1b1530',
    label: '#cfc4f2', title: '#f4f0ff', card: '#0e0a1c',
    gold: '#f0c33c', goldLight: '#fff3b0'
};

const SURFACE = {
    paper: { bg: '#f7f3fd', minor: '#e2d8f6', major: '#c9b8ee' },
    margin: '#b59be8', ink: '#2e2a3a', pencil: '#8a7fa6', earth: '#ebe2f6', hatch: '#cdbdea',
    cave: '#2a2150', grass: '#6f9a5a', sun: '#e0b23e', sign: '#c09062', card: '#fbf8ee'
};

const SECTIONS = [
    { name: 'Limit Labyrinth', color: '#b79cff', look: 'labyrinth', cam: { y: -140, pitch: 0.4 } },
    { name: 'Derivative Dungeon', color: '#ff8a5c', look: 'dungeon' },
    { name: 'Integration Incline', color: '#f0c33c', look: 'incline' },
    { name: 'Differential Equation Depths', color: '#5cc8ff', look: 'depths', cam: { y: -60, pitch: 0.42 } },
    { name: 'Parametric Pits', color: '#7fe8a0', look: 'pits', cam: { y: -40, pitch: 0.3 } },
    { name: 'Polar Passage', color: '#ff7fc8', look: 'polar', cam: { y: 0, pitch: 0.1 } },
    { name: 'Series Sanctum', color: '#bff5ea', look: 'sanctum' },
    { name: 'Bossfight Passage', color: '#ff4d4d', look: 'boss', cam: { y: -60, pitch: 0 } }
];
const NUMERALS = [ 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII' ];
const CAM_DEFAULT = { y: 0, pitch: 0.2 };
// Temporarily off: hides the captions, signpost label and 'click to continue' hint.
const SHOW_TEXT = false;
const SHOW_TITLES = true;
const STOP_MS = 3800;

const F = 600;
const NEAR = 40;
const FOG_START = 800;
const FOG_LEN = 1400;
const VP = { x: W / 2, y: TUNNEL_Y + 360 };
const FIRST = 1500;
const SPACING = 1300;
const HOLD = 650;
const FLOOR = 300;
const RING_STEP = 240;
const PART_NEAR = 120;
const PART_FADE = 330;

const pathX = (z) => 230 * Math.sin(z / 1700);
const pathY = (z) => 60 * Math.sin(z / 1300 + 0.5);
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const toHex = (c) => (typeof c === 'number' ? c : hex(c));

const GROUND = 430;
const ENTRY = 690;
const CEIL = 200;
const SLOPE = 0.84;
const stairY = (x) => GROUND + (x - ENTRY) * SLOPE;
const SURF_SIZE = 0.5;
const WAND_TIP = { x: 238, y: -524 };

const jit = (pts, rnd, j) => pts.map((p) => ({ x: p.x + (rnd() - 0.5) * j, y: p.y + (rnd() - 0.5) * j }));

function caveHalf (rnd, side, rx = 640, ry = 410)
{
    const pts = [];
    const n = 10;
    for (let i = 0; i <= n; i++)
    {
        const t = i / n;
        const a = side < 0 ? 1.5 * Math.PI - t * Math.PI : -0.5 * Math.PI + t * Math.PI;
        const r = (i === 0 || i === n) ? 1 : 1 + (rnd() - 0.5) * 0.12;
        pts.push({ x: Math.cos(a) * rx * r, y: Math.min(FLOOR, -10 + Math.sin(a) * ry * r) });
    }
    pts[n].x = 0;
    return pts;
}

function circleHalf (r, cy, side)
{
    const pts = [];
    for (let i = 0; i <= 16; i++)
    {
        const a = side < 0 ? Math.PI / 2 + (i / 16) * Math.PI : Math.PI / 2 - (i / 16) * Math.PI;
        pts.push({ x: Math.cos(a) * r, y: cy + Math.sin(a) * r });
    }
    return pts;
}

function circlePts (cx, cy, r, n = 40)
{
    const pts = [];
    for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2; pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r }); }
    return pts;
}

function boulder (cx, cy, rx, ry, rnd, n = 11)
{
    const pts = [];
    for (let i = 0; i < n; i++)
    {
        const a = (i / n) * Math.PI * 2;
        const k = 0.85 + rnd() * 0.25;
        pts.push({ x: cx + Math.cos(a) * rx * k, y: cy + Math.sin(a) * ry * k });
    }
    pts.push({ ...pts[0] });
    return pts;
}

const P = (x, y, z) => ({ x, y, z });

const flat = (x0, x1, z0, z1, y = FLOOR) => [ P(x0, y, z0), P(x1, y, z0), P(x1, y, z1), P(x0, y, z1) ];

function flatCircle (cx, y, cz, r, n = 28, from = 0, to = Math.PI * 2)
{
    const pts = [];
    for (let i = 0; i <= n; i++) { const a = from + (i / n) * (to - from); pts.push(P(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r)); }
    return pts;
}

function upCircle (cx, cy, z, r, n = 36)
{
    const pts = [];
    for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2; pts.push(P(cx + Math.cos(a) * r, cy + Math.sin(a) * r, z)); }
    return pts;
}

function clipPoly (pts)
{
    const out = [];
    for (let i = 0; i < pts.length; i++)
    {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        const ain = a.Z >= NEAR;
        if (ain) { out.push(a); }
        if (ain !== (b.Z >= NEAR))
        {
            const t = (NEAR - a.Z) / (b.Z - a.Z);
            out.push({ X: a.X + (b.X - a.X) * t, Y: a.Y + (b.Y - a.Y) * t, Z: NEAR });
        }
    }
    return out;
}

function clipLine (pts)
{
    const runs = [];
    let run = [];
    for (let i = 0; i < pts.length; i++)
    {
        const a = pts[i];
        if (a.Z >= NEAR) { run.push(a); }
        const b = pts[i + 1];
        if (!b) { break; }
        if ((a.Z >= NEAR) !== (b.Z >= NEAR))
        {
            const t = (NEAR - a.Z) / (b.Z - a.Z);
            const m = { X: a.X + (b.X - a.X) * t, Y: a.Y + (b.Y - a.Y) * t, Z: NEAR };
            run.push(m);
            if (a.Z >= NEAR) { runs.push(run); run = []; }
        }
    }
    if (run.length > 1) { runs.push(run); }
    return runs;
}

export class Prologue extends Scene
{
    constructor ()
    {
        super('Prologue');
    }

    create (data = {})
    {
        this.mapIndex = data.at || 0;
        this.leaving = false;
        this.canContinue = false;
        this.tunnelOn = false;
        this.cam3 = { z: 0, y: 0, pitch: 0.03 };
        this.light = { v: 0.08 };
        this.parts = [];
        this.geoItems = [];
        this.ticks = [];
        this.ui = [];

        this.cameras.main.setBackgroundColor(DESK);
        makeWizardAnims(this);
        this.makeTextures();

        this.buildSurface();
        this.buildTunnel();
        this.buildUI();
        this.splitCameras();

        this.timeline = this.add.timeline(this.script());
        this.timeline.play();

        const keys = this.input.keyboard;
        [ 'keydown-ESC', 'keydown-ENTER', 'keydown-SPACE' ].forEach((k) => keys.on(k, () => this.leave()));
        this.input.on('pointerdown', (p, over) => { if (this.canContinue && over.length === 0) { this.leave(); } });
    }

    update ()
    {
        if (!this.tunnelOn) { return; }
        this.render3D();

        const m = this.mage;
        const x = m.x + WAND_TIP.x * m.scale;
        const y = m.y + WAND_TIP.y * m.scale;
        this.wandGlow.setPosition(x, y);
        this.sparks.setPosition(x, y);
        if (m.alpha < 1) { this.wandGlow.setAlpha(Math.min(this.wandGlow.alpha, m.alpha)); }
    }

    script ()
    {
        const cam = this.cameras.main;
        const wiz = this.wizard;
        const speed = WIZARD.walkSpeed(SURF_SIZE);
        const walkMs = (ENTRY - wiz.x) / speed * 1000;
        const downTo = { x: ENTRY + (680 - GROUND) / SLOPE, y: 680 };
        const downMs = (downTo.x - ENTRY) / speed * 1000;
        const tDown = 500 + walkMs;

        const ev = [
            { at: 0, run: () => cam.fadeIn(700, 0, 0, 0) },
            { at: 300, run: () => this.caption('Far above the Calculus Caverns...', 'light') },
            { at: 500, run: () => wiz.play(WIZARD.walk) },
            { at: 500, tween: { targets: wiz, x: ENTRY, duration: walkMs } },
            { at: 2500, run: () => this.caption('...a young wizard finds the way down.', 'light') },
            { at: tDown, tween: { targets: wiz, x: downTo.x, y: downTo.y + 2, duration: downMs } },
            { at: tDown + downMs - 700, tween: { targets: wiz, alpha: 0, duration: 700 } },
            { at: tDown, run: () => { cam.pan(820, 440, 1700, 'Sine.easeInOut'); cam.zoomTo(1.4, 1700, 'Sine.easeInOut'); } },
            { at: tDown + 900, run: () => this.caption(null) },
            { at: tDown + downMs - 300, run: () => cam.fadeOut(500, 0, 0, 0) },

            {
                at: tDown + downMs + 300, run: () =>
                {
                    cam.resetFX();
                    cam.setZoom(1);
                    cam.centerOn(W / 2, TUNNEL_Y + H / 2);
                    this.tunnelOn = true;
                    this.render3D();
                    cam.fadeIn(800, 0, 0, 0);
                }
            }
        ];

        const t2 = tDown + downMs + 300;
        ev.push(
            { at: t2 + 500, tween: { targets: this.wandGlow, scale: { from: 0, to: 1 }, alpha: { from: 0, to: 0.9 }, duration: 700, ease: 'Back.easeOut' } },
            { at: t2 + 600, run: () => this.sparks.start() },
            { at: t2 + 600, tween: { targets: this.light, v: 1, duration: 1900, ease: 'Sine.easeInOut' } },
            { at: t2 + 900, run: () => this.caption('The Calculus Caverns.') },
            { at: t2 + 2400, run: () => this.caption('Eight sections deep, and something waits at the very bottom.') },
            { at: t2 + 4300, run: () => this.caption(null) }
        );

        const tFly = t2 + 4500;
        ev.push(
            { at: tFly, tween: { targets: this.mage, y: this.mage.y + 520, scale: 1.45, alpha: 0, duration: 1100, ease: 'Sine.easeIn' } },
            { at: tFly, run: () => this.sparks.stop() }
        );
        SECTIONS.forEach((sec, i) =>
        {
            const t = tFly + i * STOP_MS;
            const dur = i === 0 ? 1800 : 1350;
            const cam3 = { ...CAM_DEFAULT, ...sec.cam };
            ev.push(
                { at: t, tween: { targets: this.cam3, z: sec.z - HOLD, y: cam3.y, pitch: cam3.pitch, duration: dur, ease: 'Sine.easeInOut' } },
                { at: t + dur - 250, run: () => this.showTitle(i) }
            );
            if (i < SECTIONS.length - 1)
            {
                ev.push({ at: t + STOP_MS - 150, run: () => this.hideTitle() });
            }
            else
            {
                const arrive = t + dur;
                ev.push(
                    { at: arrive + 300, run: () => cam.shake(800, 0.006) },
                    { at: arrive + 300, tween: { targets: this.eyes, scaleY: 1, alpha: 1, duration: 500, ease: 'Back.easeOut' } },
                    { at: arrive + 300, tween: { targets: this.eyeGlows, alpha: 0.9, duration: 700 } },
                    { at: arrive + 300, tween: { targets: this.cam3, z: sec.z - HOLD + 160, duration: 2800, ease: 'Sine.easeOut' } },
                    {
                        at: arrive + 1900, run: () =>
                        {
                            this.canContinue = true;
                            if (SHOW_TEXT) this.tweens.add({ targets: this.hint, alpha: { from: 0, to: 0.85 }, duration: 600 });
                        }
                    },
                    { at: arrive + 5200, run: () => this.leave() }
                );
            }
        });
        return ev;
    }

    makeTextures ()
    {
        makeSheetTexture(this, 'paper-prologue', { bg: C.bg, minor: C.minor, major: C.major }, W, H, { seed: 47 });
        makeSheetTexture(this, 'paper-surface', SURFACE.paper, W, H, { seed: 52 });

        if (!this.textures.exists('pg-mote'))
        {
            const g = this.add.graphics();
            g.fillStyle(0xffffff, 1);
            g.fillCircle(4, 4, 3.2);
            g.generateTexture('pg-mote', 8, 8);
            g.destroy();
        }
        if (!this.textures.exists('pg-glow'))
        {
            const tex = this.textures.createCanvas('pg-glow', 256, 256);
            const ctx = tex.getContext();
            const grad = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
            grad.addColorStop(0, 'rgba(255,255,255,1)');
            grad.addColorStop(0.4, 'rgba(255,255,255,0.35)');
            grad.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, 256, 256);
            tex.refresh();
        }
    }

    glow (x, y, scale, color, alpha = 0.5)
    {
        return this.add.image(x, y, 'pg-glow').setScale(scale).setTint(toHex(color)).setBlendMode('ADD').setAlpha(alpha);
    }

    flame (x, y, size, color = C.gold, core = C.goldLight)
    {
        const glow = this.glow(x, y - size, size / 40, color, 0.45);
        const outer = this.add.ellipse(x, y, size * 0.55, size, toHex(color)).setOrigin(0.5, 1);
        const inner = this.add.ellipse(x, y, size * 0.25, size * 0.5, toHex(core)).setOrigin(0.5, 1);
        this.tweens.add({
            targets: [ outer, inner ], scaleY: { from: 0.8, to: 1.15 }, scaleX: { from: 1.05, to: 0.9 },
            duration: 140 + Math.random() * 80, yoyo: true, repeat: -1, ease: 'Sine.easeInOut'
        });
        this.tweens.add({ targets: glow, alpha: { from: 0.35, to: 0.55 }, duration: 220, yoyo: true, repeat: -1 });
        return [ glow, outer, inner ];
    }

    buildSurface ()
    {
        const rnd = seeded(9);
        const S = SURFACE;
        this.add.image(0, 0, 'paper-surface').setOrigin(0, 0);
        this.add.rectangle(120, 20, 2, H - 40, hex(S.margin), 1).setOrigin(0, 0);

        const sky = this.add.graphics();
        boil(this, sky, (g, r) =>
        {
            g.lineStyle(2.5, hex(S.sun), 1);
            strokeLines(g, wobblyCircle(1090, 120, 34, r));
            for (let i = 0; i < 10; i++)
            {
                const a = (i / 10) * Math.PI * 2;
                g.lineBetween(1090 + Math.cos(a) * 46, 120 + Math.sin(a) * 46, 1090 + Math.cos(a) * (60 + r() * 6), 120 + Math.sin(a) * (60 + r() * 6));
            }
            g.lineStyle(2, hex(S.pencil), 0.8);
            [ [ 340, 140, 1 ], [ 760, 90, 0.8 ] ].forEach(([ cx, cy, k ]) =>
            {
                const pts = [];
                for (let i = 0; i <= 30; i++)
                {
                    const a = Math.PI + (i / 30) * Math.PI;
                    const bump = 1 + 0.18 * Math.abs(Math.sin(i * 0.55));
                    pts.push({ x: cx + Math.cos(a) * 90 * k * bump, y: cy + Math.sin(a) * 30 * k * bump });
                }
                pts.push({ x: cx - 90 * k, y: cy });
                strokeLines(g, pts);
            });
        }, { seed: 4 });

        const bottom = 692;
        const run = (bottom - GROUND) / SLOPE;
        const earth = this.add.graphics();
        earth.fillStyle(hex(S.earth), 1);
        earth.fillPoints([ { x: 14, y: GROUND }, { x: ENTRY, y: GROUND }, { x: ENTRY + run, y: bottom }, { x: 14, y: bottom } ], true);
        earth.fillPoints([ { x: ENTRY + CEIL, y: GROUND }, { x: 1266, y: GROUND }, { x: 1266, y: bottom }, { x: ENTRY + CEIL + run, y: bottom } ], true);
        earth.lineStyle(1.2, hex(S.hatch), 0.9);
        for (let x = -300; x < 1300; x += 22)
        {
            for (let y = GROUND + 18; y < bottom - 8; y += 46)
            {
                const xx = x + (y - GROUND) * 0.5 + rnd() * 8;
                const inStair = xx > ENTRY + (y - GROUND) / SLOPE - 10 && xx < ENTRY + CEIL + (y - GROUND) / SLOPE + 20;
                if (xx < 20 || xx > 1255 || inStair) { continue; }
                earth.lineBetween(xx, y, xx + 9, y + 9);
            }
        }
        for (let i = 0; i < 14; i++)
        {
            const x = 40 + rnd() * 1200;
            const y = GROUND + 40 + rnd() * 200;
            if (x > ENTRY - 30 + (y - GROUND) / SLOPE && x < ENTRY + CEIL + 30 + (y - GROUND) / SLOPE) { continue; }
            earth.lineStyle(1.5, hex(S.pencil), 0.8);
            strokeLines(earth, wobblyCircle(x, y, 5 + rnd() * 6, rnd));
        }

        const well = this.add.graphics();
        well.fillStyle(hex(S.cave), 1);
        well.fillPoints([ { x: ENTRY, y: GROUND }, { x: ENTRY + CEIL, y: GROUND }, { x: ENTRY + CEIL + run, y: bottom }, { x: ENTRY + run, y: bottom } ], true);
        for (let k = 1; k <= 4; k++)
        {
            const y = GROUND + (bottom - GROUND) * k / 5;
            const x = ENTRY + (y - GROUND) / SLOPE;
            well.fillStyle(0x000000, 0.12);
            well.fillPoints([ { x, y }, { x: x + CEIL, y }, { x: ENTRY + CEIL + run, y: bottom }, { x: ENTRY + run, y: bottom } ], true);
        }
        well.lineStyle(2.5, hex(S.margin), 1);
        const steps = [];
        for (let x = ENTRY; x < ENTRY + run - 4; x += 26)
        {
            steps.push({ x, y: stairY(x) }, { x: x + 26, y: stairY(x) });
        }
        strokeLines(well, steps);
        well.lineStyle(2.5, hex(S.ink), 1);
        strokeLines(well, [ { x: ENTRY + CEIL, y: GROUND }, { x: ENTRY + CEIL + run, y: bottom } ]);

        const ground = this.add.graphics();
        boil(this, ground, (g, r) =>
        {
            g.lineStyle(3, hex(S.ink), 1);
            const line = (x0, x1) =>
            {
                const pts = [];
                for (let x = x0; x <= x1; x += 30) { pts.push({ x, y: GROUND + (r() - 0.5) * 2 }); }
                pts.push({ x: x1, y: GROUND });
                strokeLines(g, pts);
            };
            line(24, ENTRY);
            line(ENTRY + CEIL, 1256);
            g.lineStyle(2, hex(S.grass), 1);
            for (let x = 40; x < 1250; x += 38 + (x % 7) * 3)
            {
                if (x > ENTRY - 20 && x < ENTRY + CEIL + 20) { continue; }
                g.lineBetween(x, GROUND, x - 4, GROUND - 10 - r() * 4);
                g.lineBetween(x + 3, GROUND, x + 6, GROUND - 12 - r() * 4);
            }
            g.lineStyle(2.5, hex(S.ink), 1);
            strokeLines(g, wobblyCircle(ENTRY - 18, GROUND - 9, 13, r));
            strokeLines(g, wobblyCircle(ENTRY + CEIL + 20, GROUND - 12, 17, r));
            strokeLines(g, wobblyCircle(ENTRY + CEIL + 46, GROUND - 7, 9, r));

            g.lineStyle(3, hex(S.ink), 1);
            g.lineBetween(560, GROUND, 560 + (r() - 0.5) * 2, GROUND - 92);
            g.fillStyle(hex(S.sign), 1);
            g.fillRect(476, GROUND - 120, 168, 40);
            strokeLines(g, jit([ { x: 476, y: GROUND - 120 }, { x: 644, y: GROUND - 120 }, { x: 658, y: GROUND - 100 }, { x: 644, y: GROUND - 80 }, { x: 476, y: GROUND - 80 }, { x: 476, y: GROUND - 120 } ], r, 1.5));
        }, { seed: 5 });
        if (SHOW_TEXT) this.add.text(560, GROUND - 100, 'Calculus Caverns', { fontFamily: HAND, fontSize: '21px', color: S.ink }).setOrigin(0.5);

        this.wizard = this.add.sprite(150, GROUND + 2, WIZARD.stand)
            .setOrigin(...WIZARD.origin).setScale(WIZARD.scaleFor(SURF_SIZE)).setFlipX(true).setDepth(5);
    }

    buildTunnel ()
    {
        this.add.image(0, TUNNEL_Y, 'paper-prologue').setOrigin(0, 0);
        this.add.rectangle(120, TUNNEL_Y + 20, 2, H - 40, hex(C.margin), 0.5).setOrigin(0, 0);
        this.farGlow = this.glow(VP.x, VP.y - 120, 4.5, SECTIONS[0].color, 0).setDepth(1);
        this.tunnel = this.add.graphics().setDepth(2);
        this.geoG = this.add.graphics().setDepth(3);

        SECTIONS.forEach((sec, i) => { sec.z = FIRST + i * SPACING; });
        const last = SECTIONS[SECTIONS.length - 1].z;
        const rnd = seeded(77);
        this.rings = [];
        for (let z = 150; z < last + 500; z += RING_STEP)
        {
            const next = SECTIONS.find((s) => s.z + 200 >= z) || SECTIONS[SECTIONS.length - 1];
            const left = caveHalf(rnd, -1, 660, 420);
            const right = caveHalf(rnd, 1, 660, 420);
            const pts = [ ...left, ...right.slice().reverse() ];
            const crystals = [ 0, 1 ].map(() => ({ i: 2 + Math.floor(rnd() * 14), size: 10 + rnd() * 14 }));
            this.rings.push({ z, pts, crystals, color: hex(z < FIRST - SPACING * 0.5 ? C.dash : next.color) });
        }

        SECTIONS.forEach((sec) => this[sec.look](sec, hex(sec.color), seeded(sec.z)));
        this.parts.forEach((p) => p.c.setVisible(false));

        this.geoItems.sort((a, b) => (a.layer - b.layer) || (b.zMid - a.zMid));

        this.buildMage();
    }

    part (sec, dz, ...children)
    {
        const wz = sec.z + dz;
        const c = this.add.container(0, 0, children).setDepth(50000 - wz);
        this.parts.push({ c, wz });
        return c;
    }

    // pts: { x, y, z } with z absolute. opts: fill, fillA, stroke, w (width at depth F), a,
    // layer (floors 0..0.9, the rest 1+), z (sort depth), pulse
    geo (pts, opts = {})
    {
        let zMin = Infinity, zMax = -Infinity, sum = 0;
        pts.forEach((p) => { zMin = Math.min(zMin, p.z); zMax = Math.max(zMax, p.z); sum += p.z; });
        this.geoItems.push({
            pts, closed: opts.closed !== false,
            fill: opts.fill, fillA: opts.fillA ?? 1, stroke: opts.stroke, w: opts.w ?? 2, a: opts.a ?? 1,
            layer: opts.layer ?? 1, pulse: opts.pulse, zMin, zMax, zMid: opts.z ?? sum / pts.length
        });
    }

    line (pts, opts = {})
    {
        this.geo(pts, { ...opts, closed: false });
    }

    dashed (pts, opts, every = 2)
    {
        for (let i = 0; i < pts.length - 1; i += every) { this.line([ pts[i], pts[Math.min(pts.length - 1, i + 1)] ], opts); }
    }

    pt3 (x, y, z)
    {
        const v = this.view;
        const c = v.toCam(x + pathX(z), y + pathY(z), z);
        if (c.Z < NEAR) { return null; }
        const s = F / c.Z;
        return { x: VP.x + c.X * s, y: VP.y + c.Y * s, s, a: v.fog(z - v.cz) };
    }

    render3D ()
    {
        const cz = this.cam3.z;
        const cs = Math.cos(this.cam3.pitch);
        const sn = Math.sin(this.cam3.pitch);
        const camX = pathX(cz + HOLD);
        const camY = pathY(cz + HOLD) + this.cam3.y;
        const light = this.light.v;
        const fog = (d) => clamp01(1 - (d - FOG_START) / FOG_LEN) * light;
        const toCam = (x, y, z) =>
        {
            const dx = x - camX, dy = y - camY, dz = z - cz;
            return { X: dx, Y: dy * cs - dz * sn, Z: dy * sn + dz * cs };
        };
        const toScreen = (p) => { const s = F / p.Z; return { x: VP.x + p.X * s, y: VP.y + p.Y * s }; };
        this.view = { cz, toCam, fog, t: this.time.now };

        this.parts.forEach((p) =>
        {
            const c = toCam(pathX(p.wz), pathY(p.wz), p.wz);
            const a = c.Z > PART_NEAR ? fog(p.wz - cz) * clamp01((c.Z - PART_NEAR) / PART_FADE) ** 2 : 0;
            p.c.setVisible(a > 0.01);
            if (a <= 0.01) { return; }
            const s = F / c.Z;
            p.c.setPosition(VP.x + c.X * s, VP.y + c.Y * s).setScale(s).setAlpha(a);
        });

        const g = this.tunnel;
        g.clear();
        let prev = null;
        this.rings.forEach((r) =>
        {
            const d = r.z - cz;
            if (d <= NEAR || d > FOG_START + FOG_LEN) { prev = null; return; }
            const ox = pathX(r.z), oy = pathY(r.z);
            const cam = r.pts.map((p) => toCam(ox + p.x, oy + p.y, r.z));
            if (cam.some((p) => p.Z < NEAR)) { prev = null; return; }
            const scr = cam.map(toScreen);
            const a = fog(d) * clamp01((d - NEAR) / 180);
            const s = F / d;
            g.lineStyle(Math.min(9, 2.4 * s), r.color, a * 0.9);
            g.strokePoints(scr, true);
            if (prev)
            {
                g.lineStyle(Math.min(5, 1.4 * s), r.color, a * 0.35);
                [ 0, 4, 9, 13, 18 ].forEach((i) => g.lineBetween(prev[i].x, prev[i].y, scr[i].x, scr[i].y));
            }
            r.crystals.forEach((c) =>
            {
                const p = scr[c.i];
                const k = c.size * s * 0.5;
                g.fillStyle(r.color, a * 0.8);
                g.fillTriangle(p.x, p.y - k, p.x + k * 0.45, p.y, p.x - k * 0.45, p.y);
                g.fillTriangle(p.x, p.y + k * 0.6, p.x + k * 0.45, p.y, p.x - k * 0.45, p.y);
            });
            prev = scr;
        });
        for (let z = Math.ceil((cz + 200) / 240) * 240; z < cz + FOG_START + FOG_LEN; z += 240)
        {
            const a = this.pt3(0, FLOOR, z);
            const b = this.pt3(0, FLOOR, z + 90);
            if (!a || !b) { continue; }
            g.lineStyle(Math.min(6, 2 * a.s), hex(C.dash), a.a * 0.6);
            g.lineBetween(a.x, a.y, b.x, b.y);
        }

        const gg = this.geoG;
        gg.clear();
        const far = cz + FOG_START + FOG_LEN;
        this.geoItems.forEach((it) =>
        {
            if (it.zMax < cz + 10 || it.zMin > far) { return; }
            let a = fog(it.zMid - cz) * it.a;
            if (it.pulse) { a *= 0.55 + 0.45 * Math.sin(this.view.t / 260 + it.zMid); }
            if (a <= 0.01) { return; }
            const cam = it.pts.map((p) => toCam(p.x + pathX(p.z), p.y + pathY(p.z), p.z));
            const runs = it.closed ? [ clipPoly(cam) ] : clipLine(cam);
            const s = F / Math.max(NEAR, it.zMid - cz);
            runs.forEach((run) =>
            {
                if (run.length < 2) { return; }
                const scr = run.map(toScreen);
                if (it.fill !== undefined && it.closed && scr.length > 2)
                {
                    gg.fillStyle(it.fill, it.fillA * a);
                    gg.fillPoints(scr, true);
                }
                if (it.stroke !== undefined)
                {
                    gg.lineStyle(Math.max(0.6, Math.min(8, it.w * s)), it.stroke, a);
                    gg.strokePoints(scr, it.closed);
                }
            });
        });
        this.ticks.forEach((fn) => fn(gg, this.view.t));

        const ahead = SECTIONS.find((s) => s.z > cz + 100) || SECTIONS[SECTIONS.length - 1];
        this.farGlow.setTint(hex(ahead.color)).setAlpha(0.2 * light);
    }

    buildMage ()
    {
        const g = this.add.graphics();
        const L = LOOK;
        boil(this, g, (gg, r) =>
        {
            const ink = hex(L.ink);
            const shape = (pts, color, w = 4) =>
            {
                gg.fillStyle(hex(color), 1);
                gg.fillPoints(pts, true);
                gg.lineStyle(w, ink, 1);
                strokeLines(gg, jit([ ...pts, pts[0] ], r, 2));
            };
            const capsule = (a, b, rad, color) =>
            {
                const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy);
                const nx = -dy / len * rad, ny = dx / len * rad;
                const pts = [ { x: a.x + nx, y: a.y + ny }, { x: b.x + nx, y: b.y + ny } ];
                const ang = Math.atan2(dy, dx);
                for (let i = 1; i < 6; i++) { const t = ang + Math.PI / 2 - (i / 6) * Math.PI; pts.push({ x: b.x + Math.cos(t) * rad, y: b.y + Math.sin(t) * rad }); }
                pts.push({ x: b.x - nx, y: b.y - ny }, { x: a.x - nx, y: a.y - ny });
                for (let i = 1; i < 6; i++) { const t = ang - Math.PI / 2 - (i / 6) * Math.PI; pts.push({ x: a.x + Math.cos(t) * rad, y: a.y + Math.sin(t) * rad }); }
                shape(pts, color);
            };

            capsule({ x: 80, y: -238 }, { x: 165, y: -330 }, 26, L.robe);
            capsule({ x: 165, y: -330 }, { x: 196, y: -418 }, 22, L.robe);
            gg.lineStyle(7, hex(L.wand), 1);
            gg.lineBetween(200, -428, 236, -520);
            gg.lineStyle(3, ink, 1);
            gg.lineBetween(200, -428, 236, -520);
            shape(boulder(198, -428, 17, 15, r, 9), L.skin, 3);

            shape([ { x: -96, y: -252 }, { x: 96, y: -252 }, { x: 118, y: -120 }, { x: 132, y: 30 }, { x: -132, y: 30 }, { x: -118, y: -120 } ], L.robe);
            gg.lineStyle(2, ink, 0.5);
            strokeLines(gg, jit([ { x: 4, y: -240 }, { x: 0, y: -120 }, { x: 6, y: 20 } ], r, 2));

            shape([ { x: -78, y: -268 }, { x: 78, y: -268 }, { x: 70, y: -236 }, { x: 0, y: -214 }, { x: -70, y: -236 } ], '#6f8bc0', 3.5);

            gg.lineStyle(9, hex(L.rope), 1);
            strokeLines(gg, [ { x: -122, y: -112 }, { x: 0, y: -104 }, { x: 122, y: -112 } ]);
            gg.lineStyle(2.5, ink, 1);
            strokeLines(gg, jit([ { x: -122, y: -117 }, { x: 0, y: -109 }, { x: 122, y: -117 } ], r, 1.5));
            strokeLines(gg, jit([ { x: -122, y: -107 }, { x: 0, y: -99 }, { x: 122, y: -107 } ], r, 1.5));
            gg.lineStyle(6, hex(L.rope), 1);
            gg.lineBetween(40, -104, 48, -40);

            gg.lineStyle(10, hex(L.satchel), 1);
            gg.lineBetween(70, -250, -104, -96);
            shape(boulder(-128, -84, 40, 34, r, 10), L.satchel, 3.5);

            capsule({ x: -98, y: -236 }, { x: -134, y: -120 }, 24, L.robe);
            shape(boulder(-136, -104, 15, 14, r, 9), L.skin, 3);

            shape([ { x: -20, y: -262 }, { x: 20, y: -262 }, { x: 18, y: -290 }, { x: -18, y: -290 } ], L.skin, 3);
            shape(boulder(-50, -306, 11, 15, r, 8), L.skin, 3);
            shape(boulder(50, -306, 11, 15, r, 8), L.skin, 3);
            const hair = [];
            for (let i = 0; i <= 22; i++)
            {
                const a = Math.PI * 0.9 + (i / 22) * Math.PI * 1.2;
                const spike = i % 2 ? 1.18 : 1;
                hair.push({ x: Math.cos(a) * 52 * spike, y: -314 + Math.sin(a) * 56 * spike });
            }
            hair.push({ x: 40, y: -268 }, { x: 0, y: -262 }, { x: -40, y: -268 });
            shape(hair, L.hair, 3.5);
        }, { seed: 61 });

        this.mage = this.add.container(W / 2 - 60, TUNNEL_Y + H + 20, [ g ]).setDepth(60000);
        this.wandGlow = this.glow(0, 0, 1.1, L.spark, 0).setDepth(60001);
        this.sparks = this.add.particles(0, 0, 'pg-mote', {
            speed: { min: 20, max: 70 }, angle: { min: 200, max: 340 }, lifespan: { min: 500, max: 1100 },
            frequency: 70, scale: { start: 1, end: 0 }, alpha: { start: 1, end: 0 },
            tint: [ hex(L.spark), 0xffffff ], blendMode: 'ADD', emitting: false
        }).setDepth(60002);
    }

    // Chamber builders: dz = 0 is the chamber's middle; the camera stops at dz = -HOLD and sees about dz -250..650.

    torch (sec, dz, x, y, col)
    {
        const g = this.add.graphics();
        g.lineStyle(5, col, 1);
        g.lineBetween(x, y + 50, x, y);
        g.lineBetween(x - 14, y, x + 14, y);
        g.lineBetween(x - 14, y, x - 8, y - 10);
        g.lineBetween(x + 14, y, x + 8, y - 10);
        this.part(sec, dz, g, ...this.flame(x, y - 2, 46));
    }

    wallWith (g, rnd, color, hole, holeOutline)
    {
        const halves = [ -1, 1 ].map((side) => ({ outer: caveHalf(rnd, side), hole: hole(side) }));
        halves.forEach((h) =>
        {
            g.fillStyle(hex(C.wall), 1);
            g.fillPoints([ ...h.outer, ...h.hole ], true);
        });
        g.lineStyle(3, color, 0.9);
        halves.forEach((h) => strokeLines(g, jit(h.outer, rnd, 2)));
        g.lineStyle(3.5, color, 1);
        strokeLines(g, jit(holeOutline, rnd, 2));
    }

    labyrinth (sec, col, rnd)
    {
        const cols = 14, rows = 11, cell = 80, HM = 66;
        const x0 = -cols * cell / 2;
        const z0 = sec.z - 300;
        const mid = Math.floor(cols / 2);
        const X = (c) => x0 + c * cell;
        const Z = (r) => z0 + r * cell;

        const near = Array.from({ length: rows + 1 }, () => Array(cols).fill(true));
        const left = Array.from({ length: rows }, () => Array(cols + 1).fill(true));
        const seen = Array.from({ length: rows }, () => Array(cols).fill(false));
        const stack = [ [ 0, mid ] ];
        seen[0][mid] = true;
        while (stack.length)
        {
            const [ r, c ] = stack[stack.length - 1];
            const nb = [ [ r - 1, c ], [ r + 1, c ], [ r, c - 1 ], [ r, c + 1 ] ]
                .filter(([ a, b ]) => a >= 0 && a < rows && b >= 0 && b < cols && !seen[a][b]);
            if (!nb.length) { stack.pop(); continue; }
            const [ a, b ] = nb[Math.floor(rnd() * nb.length)];
            if (a !== r) { near[Math.max(a, r)][c] = false; } else { left[r][Math.max(b, c)] = false; }
            seen[a][b] = true;
            stack.push([ a, b ]);
        }
        near[0][mid] = false;
        near[rows][mid] = false;

        const prev = {};
        const queue = [ [ 0, mid ] ];
        const key = (r, c) => r * 100 + c;
        prev[key(0, mid)] = null;
        while (queue.length)
        {
            const [ r, c ] = queue.shift();
            if (r === rows - 1 && c === mid) { break; }
            [ [ r - 1, c, !near[r][c] ], [ r + 1, c, r + 1 < rows && !near[r + 1][c] ], [ r, c - 1, !left[r][c] ], [ r, c + 1, !left[r][c + 1] ] ]
                .forEach(([ a, b, open ]) =>
                {
                    if (open && a >= 0 && a < rows && b >= 0 && b < cols && !(key(a, b) in prev)) { prev[key(a, b)] = [ r, c ]; queue.push([ a, b ]); }
                });
        }
        const route = [];
        for (let at = [ rows - 1, mid ]; at; at = prev[key(at[0], at[1])]) { route.unshift(P(X(at[1]) + cell / 2, FLOOR - 1, Z(at[0]) + cell / 2)); }
        route.unshift(P(X(mid) + cell / 2, FLOOR - 1, Z(0) - 40));
        route.push(P(X(mid) + cell / 2, FLOOR - 1, Z(rows) + 40));

        this.geo(flat(X(0) - 24, X(cols) + 24, Z(0) - 24, Z(rows) + 24), { fill: 0x100c1e, fillA: 0.9, stroke: col, a: 0.5, layer: 0 });
        for (let c = 1; c < cols; c++) { this.line([ P(X(c), FLOOR, Z(0)), P(X(c), FLOOR, Z(rows)) ], { stroke: col, a: 0.12, w: 1, layer: 0.1 }); }
        for (let r = 1; r < rows; r++) { this.line([ P(X(0), FLOOR, Z(r)), P(X(cols), FLOOR, Z(r)) ], { stroke: col, a: 0.12, w: 1, layer: 0.1 }); }
        this.dashed(route, { stroke: hex(C.gold), a: 0.45, w: 2.5, layer: 0.2 });

        const wall = (xa, za, xb, zb) =>
        {
            this.geo([ P(xa, FLOOR, za), P(xb, FLOOR, zb), P(xb, FLOOR - HM, zb), P(xa, FLOOR - HM, za) ], { fill: 0x241b40, stroke: col, w: 2.2, a: 0.95 });
            this.geo([ P(xa, FLOOR - HM, za), P(xb, FLOOR - HM, zb) ], { closed: false, stroke: hex('#e4d8ff'), w: 2, a: 0.8, z: (za + zb) / 2 - 0.1 });
        };
        for (let r = 0; r <= rows; r++) { for (let c = 0; c < cols; c++) { if (near[r][c]) { wall(X(c), Z(r), X(c + 1), Z(r)); } } }
        for (let r = 0; r < rows; r++) { for (let c = 0; c <= cols; c++) { if (left[r][c]) { wall(X(c), Z(r), X(c), Z(r + 1)); } } }

        const lens = [ 0 ];
        for (let i = 1; i < route.length; i++) { lens.push(lens[i - 1] + Math.hypot(route[i].x - route[i - 1].x, route[i].z - route[i - 1].z)); }
        const total = lens[lens.length - 1];
        const spark = this.glow(0, 0, 0.5, C.gold, 0).setDepth(4);
        this.ticks.push((g, t) =>
        {
            const d = ((t / 9) % total);
            let i = 1;
            while (lens[i] < d) { i++; }
            const u = (d - lens[i - 1]) / (lens[i] - lens[i - 1]);
            const a = route[i - 1], b = route[i];
            const p = this.pt3(a.x + (b.x - a.x) * u, FLOOR - 14, a.z + (b.z - a.z) * u);
            spark.setVisible(!!p);
            if (!p) { return; }
            spark.setPosition(p.x, p.y).setScale(0.5 * p.s).setAlpha(0.9 * p.a);
            g.fillStyle(hex(C.goldLight), p.a);
            g.fillCircle(p.x, p.y, Math.max(2, 8 * p.s));
        });
        this.part(sec, Z(rows) - sec.z + 60, this.glow(X(mid) + cell / 2, FLOOR - 70, 1.6, C.gold, 0.7));

        const gate = this.add.graphics();
        const px = X(cols) + 50;
        [ -1, 1 ].forEach((s) =>
        {
            gate.fillStyle(hex(C.rock), 1);
            gate.fillRect(s * px - 40, -300, 80, FLOOR + 300);
            gate.lineStyle(3, col, 1);
            strokeLines(gate, jit([ { x: s * px - 40, y: FLOOR }, { x: s * px - 40, y: -300 }, { x: s * px + 40, y: -300 }, { x: s * px + 40, y: FLOOR } ], rnd, 2));
            gate.lineStyle(1.5, col, 0.5);
            for (let y = -250; y < FLOOR; y += 60) { gate.lineBetween(s * px - 40, y, s * px + 40, y); }
        });
        gate.fillStyle(hex(C.rock), 1);
        gate.fillRect(-px - 60, -360, px * 2 + 120, 60);
        gate.lineStyle(3, col, 1);
        gate.strokeRect(-px - 60, -360, px * 2 + 120, 60);
        gate.lineStyle(3, hex(C.gold), 0.95);
        for (let k = 1; k <= 3; k++)
        {
            const r = k * 8;
            const gapA = rnd() * Math.PI * 2;
            const pts = [];
            for (let i = 0; i <= 24; i++) { const a = gapA + 0.5 + (i / 24) * (Math.PI * 2 - 1); pts.push({ x: Math.cos(a) * r, y: -330 + Math.sin(a) * r }); }
            strokeLines(gate, pts);
        }
        this.part(sec, -300, gate);
    }

    dungeon (sec, col, rnd)
    {
        const X = 430, TOP = -260;
        const z0 = sec.z - 330, z1 = sec.z + 430;
        const brick = 0x1c1428, iron = 0x8d82a3;

        // Floor, flagstones and a puddle; ceiling and beams
        this.geo(flat(-X, X, z0, z1), { fill: 0x15101f, layer: 0 });
        for (let k = 1; k < 10; k++) { const x = -X + k * 86 + (rnd() - 0.5) * 10; this.line([ P(x, FLOOR, z0), P(x + (rnd() - 0.5) * 16, FLOOR, z1) ], { stroke: col, a: 0.25, w: 1.4, layer: 0.1 }); }
        for (let z = z0 + 90; z < z1; z += 90) { this.line([ P(-X, FLOOR, z + (rnd() - 0.5) * 12), P(X, FLOOR, z + (rnd() - 0.5) * 12) ], { stroke: col, a: 0.25, w: 1.4, layer: 0.1 }); }
        this.geo(flatCircle(110, FLOOR, sec.z + 80, 70), { fill: col, fillA: 0.12, stroke: col, a: 0.35, w: 1.5, layer: 0.2 });
        this.geo(flat(-X, X, z0, z1, TOP), { fill: 0x0d0a16, layer: 0 });
        for (let z = z0 + 60; z < z1; z += 120) { this.line([ P(-X, TOP, z), P(X, TOP, z) ], { stroke: 0x3b2f45, w: 8, layer: 0.1 }); }

        [ -1, 1 ].forEach((s) =>
        {
            for (let z = z0; z < z1; z += 95)
            {
                const za = z, zb = Math.min(z1, z + 95);
                this.geo([ P(s * X, FLOOR, za), P(s * X, FLOOR, zb), P(s * X, TOP, zb), P(s * X, TOP, za) ], { fill: brick, z: (za + zb) / 2 });
                for (let y = TOP + 44, row = 0; y < FLOOR; y += 44, row++)
                {
                    this.line([ P(s * X, y, za), P(s * X, y, zb) ], { stroke: col, a: 0.3, w: 1.4, z: (za + zb) / 2 - 0.01 });
                    const j = za + (row % 2 ? 30 : 75);
                    if (j < zb) { this.line([ P(s * X, y - 44, j), P(s * X, y, j) ], { stroke: col, a: 0.3, w: 1.4, z: (za + zb) / 2 - 0.01 }); }
                }
            }
        });

        [ [ -1, -190 ], [ 1, -70 ], [ -1, 70 ], [ 1, 190 ], [ -1, 330 ] ].forEach(([ s, dz ], n) =>
        {
            const c = sec.z + dz;
            const x = s * (X - 1);
            this.geo([ P(x, FLOOR, c - 60), P(x, FLOOR, c + 60), P(x, -80, c + 60), P(x, -80, c - 60) ], { fill: 0x050308, stroke: col, w: 2, a: 0.8, layer: 1.5 });
            for (let z = c - 50; z <= c + 50; z += 20) { this.line([ P(s * (X - 4), FLOOR, z), P(s * (X - 4), -80, z) ], { stroke: iron, w: 3, layer: 1.6 }); }
            [ 220, 40, -80 ].forEach((y) => this.line([ P(s * (X - 4), y, c - 60), P(s * (X - 4), y, c + 60) ], { stroke: iron, w: 3.5, layer: 1.6 }));
            if (n === 2)
            {
                [ -12, 12 ].forEach((o) =>
                {
                    const eye = [];
                    for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; eye.push(P(s * (X + 40), 150 + Math.sin(a) * 5, c + o + Math.cos(a) * 5)); }
                    this.geo(eye, { fill: col, layer: 1.55 });
                });
            }
        });

        const AR = 175;
        [ -1, 1 ].forEach((s) =>
        {
            const pts = [ P(0, TOP, z1), P(s * X, TOP, z1), P(s * X, FLOOR, z1), P(s * AR, FLOOR, z1), P(s * AR, 0, z1) ];
            for (let i = 1; i <= 10; i++)
            {
                const a = s < 0 ? Math.PI + (i / 10) * (Math.PI / 2) : 2 * Math.PI - (i / 10) * (Math.PI / 2);
                pts.push(P(Math.cos(a) * AR, Math.sin(a) * AR, z1));
            }
            this.geo(pts, { fill: brick, stroke: col, w: 2.5, a: 0.9 });
            for (let y = TOP + 44; y < FLOOR; y += 44)
            {
                const inner = y > -AR ? AR + 4 : 0;
                if (inner) { this.line([ P(s * inner, y, z1 - 1), P(s * X, y, z1 - 1) ], { stroke: col, a: 0.3, w: 1.4, layer: 1.1 }); }
                else { this.line([ P(-X, y, z1 - 1), P(X, y, z1 - 1) ], { stroke: col, a: 0.3, w: 1.4, layer: 1.1 }); }
            }
        });
        for (let x = -AR + 20; x <= AR - 20; x += 31)
        {
            const top = -Math.sqrt(AR * AR - x * x);
            this.line([ P(x, top, z1 - 3), P(x, -100, z1 - 3) ], { stroke: iron, w: 5, layer: 1.6 });
            this.geo([ P(x - 8, -100, z1 - 3), P(x + 8, -100, z1 - 3), P(x, -78, z1 - 3) ], { fill: iron, layer: 1.6 });
        }
        [ -160, -125 ].forEach((y) => { const w = Math.sqrt(AR * AR - y * y); this.line([ P(-w, y, z1 - 3), P(w, y, z1 - 3) ], { stroke: iron, w: 5, layer: 1.6 }); });

        [ [ -170, -20 ], [ 150, 120 ], [ -60, 300 ] ].forEach(([ x, dz ]) =>
        {
            const z = sec.z + dz;
            this.line([ P(x, TOP, z), P(x, -110, z) ], { stroke: iron, w: 2.5, layer: 1.7 });
            this.geo(upCircle(x, -96, z, 13, 14), { stroke: iron, w: 3, closed: false, layer: 1.7 });
        });
        [ -1, 1 ].forEach((s) =>
        {
            const z = z0 + 40;
            for (let k = 0; k < 5; k++)
            {
                const a = (k / 4) * Math.PI / 2;
                this.line([ P(s * X, TOP, z), P(s * (X - Math.cos(a) * 90), TOP + Math.sin(a) * 90, z) ], { stroke: hex('#d8cfe6'), a: 0.35, w: 1, layer: 1.7 });
            }
            this.line([ P(s * (X - 45), TOP, z), P(s * (X - 32), TOP + 32, z), P(s * X, TOP + 45, z) ], { stroke: hex('#d8cfe6'), a: 0.35, w: 1, layer: 1.7 });
        });

        [ [ -1, -60 ], [ 1, 70 ], [ -1, 200 ], [ 1, 330 ] ].forEach(([ s, dz ]) => this.torch(sec, dz, s * (X - 12), -40, col));
    }

    incline (sec, col, rnd)
    {
        let top = FLOOR;
        const z0 = sec.z - 300;
        const rails = { '-1': [], '1': [] };
        for (let k = 0; k < 14; k++)
        {
            const rise = 8 + k * 1.7;
            const y = top - rise;
            const za = z0 + k * 60;
            const hw = 400 - k * 4;
            this.geo([ P(-hw, top, za), P(hw, top, za), P(hw, y, za), P(-hw, y, za) ], { fill: 0x2a2140, stroke: col, w: 2.4, z: za });
            this.geo([ P(-hw, top, za), P(hw, top, za), P(hw, y, za), P(-hw, y, za) ], { fill: col, fillA: 0.2, z: za - 0.01 });
            this.geo([ P(-hw, y, za), P(hw, y, za), P(hw, y, za + 60), P(-hw, y, za + 60) ], { fill: col, fillA: 0.1, stroke: col, a: 0.5, w: 1.4, z: za + 30 });
            if (k % 2 === 0)
            {
                [ -1, 1 ].forEach((s) =>
                {
                    const x = s * (hw + 10);
                    this.line([ P(x, y, za + 30), P(x, y - 95, za + 30) ], { stroke: col, w: 3.5, layer: 1.5 });
                    this.geo(flatCircle(x, y - 95, za + 30, 7, 8), { fill: hex(C.goldLight), layer: 1.55 });
                    rails[s].push(P(x, y - 95, za + 30));
                });
            }
            top = y;
        }
        [ -1, 1 ].forEach((s) => this.line(rails[s], { stroke: col, w: 3, layer: 1.5 }));

        const door = this.add.graphics();
        const arch = (hw, spring) =>
        {
            const pts = [ { x: -hw, y: top }, { x: -hw, y: spring } ];
            for (let i = 1; i < 20; i++) { const a = Math.PI + (i / 20) * Math.PI; pts.push({ x: Math.cos(a) * hw, y: spring + Math.sin(a) * hw }); }
            pts.push({ x: hw, y: spring }, { x: hw, y: top });
            return pts;
        };
        door.fillStyle(hex(C.goldLight), 0.9);
        door.fillPoints(arch(110, top - 150), true);
        door.lineStyle(5, col, 1);
        strokeLines(door, arch(128, top - 150));
        this.part(sec, 14 * 60 - 300 + 40, this.glow(0, top - 160, 2.6, col, 0.6), door);
        [ -180, 60, 260 ].forEach((dz, i) =>
        {
            const shaft = this.add.rectangle(-220 + i * 210, -60, 70, 760, col, 0.08).setRotation(0.35).setBlendMode('ADD');
            this.tweens.add({ targets: shaft, alpha: { from: 0.05, to: 0.13 }, duration: 1800 + i * 300, yoyo: true, repeat: -1 });
            this.part(sec, dz, shaft);
        });
    }

    depths (sec, col, rnd)
    {
        const L = sec.z - 220, Zf = sec.z + 640, WD = 560, DEEP = 900;
        const rock = 0x0e1424;

        this.geo(flat(-660, 660, sec.z - 480, L), { fill: 0x161126, layer: 0 });
        const edge = [];
        for (let x = -660; x <= 660; x += 60) { edge.push(P(x, FLOOR, L + (rnd() - 0.5) * 18)); }
        this.line(edge, { stroke: col, w: 3, layer: 0.2 });

        this.geo(flat(-WD, WD, L, Zf, DEEP), { fill: col, fillA: 0.13, stroke: col, a: 0.4, layer: 0 });
        [ -1, 1 ].forEach((s) =>
        {
            for (let z = L; z < Zf; z += 120)
            {
                const zb = Math.min(Zf, z + 120);
                this.geo([ P(s * WD, FLOOR, z), P(s * WD, FLOOR, zb), P(s * WD, DEEP, zb), P(s * WD, DEEP, z) ], { fill: rock, stroke: col, a: 0.3, w: 1.5, z: (z + zb) / 2 });
                for (let y = FLOOR + 110; y < DEEP; y += 110) { this.line([ P(s * WD, y + (rnd() - 0.5) * 20, z), P(s * WD, y + (rnd() - 0.5) * 20, zb) ], { stroke: col, a: 0.25, w: 1.3, z: (z + zb) / 2 - 0.01 }); }
            }
        });
        this.geo([ P(-WD, FLOOR, Zf), P(WD, FLOOR, Zf), P(WD, DEEP, Zf), P(-WD, DEEP, Zf) ], { fill: rock, stroke: col, a: 0.6, w: 2 });
        for (let y = FLOOR + 110; y < DEEP; y += 110) { this.line([ P(-WD, y, Zf - 1), P(WD, y + (rnd() - 0.5) * 30, Zf - 1) ], { stroke: col, a: 0.25, w: 1.3, layer: 1.1 }); }

        const deck = (z) => FLOOR + 90 * Math.sin(Math.PI * (z - L) / (Zf - L));
        const ropes = { '-1': [], '1': [] };
        let n = 0;
        for (let z = L; z <= Zf; z += 34, n++)
        {
            const y = deck(z);
            this.geo([ P(-62, y, z), P(62, y, z), P(62, y, z + 22), P(-62, y, z + 22) ], { fill: 0x6b5240, stroke: 0x2a1f18, w: 1.4, layer: 1.5 });
            [ -1, 1 ].forEach((s) =>
            {
                ropes[s].push(P(s * 66, y - 72, z + 11));
                if (n % 3 === 0) { this.line([ P(s * 66, y, z + 11), P(s * 66, y - 72, z + 11) ], { stroke: 0xc9a77a, w: 1.6, layer: 1.55 }); }
            });
        }
        [ -1, 1 ].forEach((s) =>
        {
            this.line(ropes[s], { stroke: 0xc9a77a, w: 2.5, layer: 1.6 });
            [ L, Zf ].forEach((z) => this.line([ P(s * 66, FLOOR, z), P(s * 66, FLOOR - 115, z) ], { stroke: 0x8a6440, w: 6, layer: 1.6 }));
        });

        this.ticks.push((g, t) =>
        {
            for (let k = 0; k < 3; k++)
            {
                const r = ((t / 16) + k * 110) % 330;
                const pts = [];
                for (let i = 0; i <= 32; i++)
                {
                    const a = (i / 32) * Math.PI * 2;
                    const p = this.pt3(240 + Math.cos(a) * r, DEEP, sec.z + 260 + Math.sin(a) * r);
                    if (p) { pts.push(p); }
                }
                if (pts.length < 3) { continue; }
                g.lineStyle(Math.max(1, 2.5 * pts[0].s), col, pts[0].a * (1 - r / 330));
                g.strokePoints(pts, true);
            }
        });

        [ -80, 300 ].forEach((dz) =>
        {
            const s = this.add.graphics();
            const drops = [];
            for (let i = 0; i < 8; i++)
            {
                const x = -540 + i * 155 + (rnd() - 0.5) * 60;
                const len = 70 + rnd() * 120;
                const top = -410 + Math.abs(x) * 0.12;
                s.fillStyle(hex(C.rock), 1);
                s.fillTriangle(x - 26, top, x + 26, top, x, top + len);
                s.lineStyle(2.5, col, 0.85);
                s.strokeTriangle(x - 26, top, x + 26, top, x, top + len);
                if (i % 2 === 0)
                {
                    const d = this.add.ellipse(x, top + len, 7, 11, col);
                    this.tweens.add({ targets: d, y: { from: top + len, to: DEEP }, alpha: { from: 1, to: 0 }, duration: 1500, delay: rnd() * 1500, repeat: -1, ease: 'Quad.easeIn' });
                    drops.push(d);
                }
            }
            this.part(sec, dz, s, ...drops);
        });
        const fall = [];
        for (let i = 0; i < 8; i++)
        {
            const streak = this.add.rectangle(440 + i * 12, -380, 3, 120, col, 0.8).setOrigin(0.5, 0);
            this.tweens.add({ targets: streak, y: { from: -380, to: DEEP }, duration: 1000, delay: i * 120, repeat: -1 });
            fall.push(streak);
        }
        this.part(sec, 420, this.glow(480, DEEP, 2.2, col, 0.4), ...fall);
    }

    pits (sec, col, rnd)
    {
        const z0 = sec.z - 320, z1 = sec.z + 640;
        this.geo(flat(-540, 540, z0, z1), { fill: 0x13101f, layer: 0 });
        for (let x = -540; x <= 540; x += 108) { this.line([ P(x, FLOOR, z0), P(x, FLOOR, z1) ], { stroke: col, a: 0.14, w: 1, layer: 0.1 }); }
        for (let z = z0; z <= z1; z += 108) { this.line([ P(-540, FLOOR, z), P(540, FLOOR, z) ], { stroke: col, a: 0.14, w: 1, layer: 0.1 }); }

        const pits = [ [ -220, -180, 95 ], [ 190, -20, 110 ], [ -150, 160, 90 ], [ 230, 330, 100 ], [ -40, 520, 115 ] ]
            .map(([ x, dz, r ]) => ({ x, z: sec.z + dz, r }));
        pits.forEach((p) =>
        {
            this.geo(flatCircle(p.x, FLOOR, p.z, p.r), { fill: 0x030206, stroke: col, w: 3, layer: 0.2 });
            const far = (k) => Math.PI * (k / 8);
            for (let k = 0; k <= 8; k++)
            {
                const a = far(k);
                this.line([ P(p.x + Math.cos(a) * p.r, FLOOR, p.z + Math.sin(a) * p.r), P(p.x + Math.cos(a) * p.r * 0.75, FLOOR + 170, p.z + Math.sin(a) * p.r * 0.75) ], { stroke: col, a: 0.3, w: 1.3, layer: 0.3 });
            }
            this.line(flatCircle(p.x, FLOOR + 90, p.z, p.r * 0.87, 14, 0, Math.PI), { stroke: col, a: 0.25, w: 1.2, layer: 0.3 });
            this.part(sec, p.z - sec.z, this.glow(p.x, FLOOR + 10, p.r / 70, col, 0.25));
        });

        const hop = (i, u) =>
        {
            const a = pits[i], b = pits[i + 1];
            return P(a.x + (b.x - a.x) * u + 70 * Math.sin(2 * Math.PI * u), FLOOR - 20 - 250 * Math.sin(Math.PI * u), a.z + (b.z - a.z) * u);
        };
        const pts = [];
        for (let i = 0; i < pits.length - 1; i++) { for (let k = 0; k <= 30; k++) { pts.push(hop(i, k / 30)); } }
        this.dashed(pts, { stroke: col, a: 0.5, w: 1.8, layer: 1.5 });
        const glow = this.glow(0, 0, 0.6, col, 0).setDepth(4);
        this.ticks.push((g, t) =>
        {
            const T = (t / 1300) % (pits.length - 1);
            const at = (tt) => { const k = ((tt % (pits.length - 1)) + (pits.length - 1)) % (pits.length - 1); return hop(Math.floor(k), k - Math.floor(k)); };
            for (let j = 6; j >= 1; j--)
            {
                const q = at(T - j * 0.035);
                const p = this.pt3(q.x, q.y, q.z);
                if (p) { g.fillStyle(col, p.a * (0.5 - j * 0.07)); g.fillCircle(p.x, p.y, Math.max(1.5, (10 - j) * p.s)); }
            }
            const q = at(T);
            const p = this.pt3(q.x, q.y, q.z);
            glow.setVisible(!!p);
            if (!p) { return; }
            glow.setPosition(p.x, p.y).setScale(0.7 * p.s).setAlpha(0.9 * p.a);
            g.fillStyle(0xffffff, p.a);
            g.fillCircle(p.x, p.y, Math.max(2, 11 * p.s));
        });
    }

    polar (sec, col, rnd)
    {
        const R = 250, CY = 20;

        const g = this.add.graphics();
        this.wallWith(g, rnd, col, (s) => circleHalf(R, CY, s), circlePts(0, CY, R));
        const below = (pts) =>
        {
            let seg = [];
            pts.forEach((p) =>
            {
                if (p.y <= FLOOR - 4) { seg.push(p); }
                else { if (seg.length > 1) { strokeLines(g, seg); } seg = []; }
            });
            if (seg.length > 1) { strokeLines(g, seg); }
        };
        [ 285, 330, 380 ].forEach((r, i) => { g.lineStyle(2.5 - i * 0.5, col, 0.8 - i * 0.15); below(circlePts(0, CY, r, 60)); });
        g.lineStyle(2, col, 0.6);
        for (let k = 0; k < 24; k++)
        {
            const a = (k / 24) * Math.PI * 2;
            below([ { x: Math.cos(a) * 262, y: CY + Math.sin(a) * 262 }, { x: Math.cos(a) * (k % 2 ? 360 : 392), y: CY + Math.sin(a) * (k % 2 ? 360 : 392) } ]);
        }
        this.part(sec, -260, g);

        for (let dz = -200; dz <= 640; dz += 90) { this.geo(upCircle(0, CY, sec.z + dz, R, 40), { stroke: col, w: 2.5, a: 0.85, closed: false }); }
        for (let k = 0; k < 16; k++)
        {
            const a = (k / 16) * Math.PI * 2;
            this.line([ P(Math.cos(a) * R, CY + Math.sin(a) * R, sec.z - 250), P(Math.cos(a) * R, CY + Math.sin(a) * R, sec.z + 640) ], { stroke: col, a: 0.35, w: 1.5 });
        }

        this.ticks.push((gg, t) =>
        {
            for (let k = 0; k < 4; k++)
            {
                const a = t / (700 + k * 180) + k * 1.7;
                const p = this.pt3(Math.cos(a) * (R - 6), CY + Math.sin(a) * (R - 6), sec.z - 110 + k * 180);
                if (!p) { continue; }
                gg.fillStyle(0xffffff, p.a);
                gg.fillCircle(p.x, p.y, Math.max(2, 9 * p.s));
                gg.fillStyle(col, p.a * 0.4);
                gg.fillCircle(p.x, p.y, Math.max(3, 20 * p.s));
            }
        });

        const rose = this.add.graphics();
        const pts = [];
        for (let i = 0; i <= 240; i++) { const th = (i / 240) * Math.PI * 2; const r = 200 * Math.cos(3 * th); pts.push({ x: r * Math.cos(th), y: r * Math.sin(th) }); }
        rose.lineStyle(4, col, 1);
        strokeLines(rose, pts);
        rose.setPosition(0, CY);
        this.tweens.add({ targets: rose, angle: 360, duration: 26000, repeat: -1 });
        this.part(sec, 200, this.glow(0, CY, 1.6, col, 0.45), rose);

        const disc = this.add.graphics();
        disc.fillStyle(hex(C.card), 1);
        disc.fillCircle(0, CY, R);
        disc.lineStyle(2, col, 0.5);
        [ 60, 120, 180, 240 ].forEach((r) => disc.strokeCircle(0, CY, r));
        for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; disc.lineBetween(0, CY, Math.cos(a) * R, CY + Math.sin(a) * R); }
        const spiral = [];
        for (let i = 0; i <= 200; i++) { const th = (i / 200) * Math.PI * 8; const r = th * 9.5; spiral.push({ x: r * Math.cos(th), y: CY + r * Math.sin(th) }); }
        disc.lineStyle(3.5, col, 1);
        strokeLines(disc, spiral);
        this.part(sec, 660, disc);
    }

    sanctum (sec, col, rnd)
    {
        const z0 = sec.z - 420, zEnd = sec.z + 470;
        for (let i = 0; i < 8; i++)
        {
            for (let j = 0; j < 9; j++)
            {
                const x = -420 + i * 105, z = z0 + j * 99;
                this.geo(flat(x, x + 105, z, z + 99), { fill: (i + j) % 2 ? 0x1a1630 : 0x2c2648, stroke: col, a: 0.16, w: 1, layer: 0 });
            }
        }
        this.geo(flat(-70, 70, z0, zEnd), { fill: col, fillA: 0.18, stroke: col, a: 0.6, w: 2, layer: 0.5 });

        let top = FLOOR;
        for (let k = 0; k < 3; k++)
        {
            const y = top - 22, za = zEnd + k * 40, hw = 230 - k * 22;
            this.geo([ P(-hw, top, za), P(hw, top, za), P(hw, y, za), P(-hw, y, za) ], { fill: 0x2a2440, stroke: col, w: 2.2, z: za });
            this.geo([ P(-hw, y, za), P(hw, y, za), P(hw, y, za + 40), P(-hw, y, za + 40) ], { fill: col, fillA: 0.12, stroke: col, a: 0.5, w: 1.4, z: za + 20 });
            top = y;
        }

        const column = (g, x) =>
        {
            g.fillStyle(hex(C.rock), 1);
            g.fillRect(x - 45, FLOOR - 24, 90, 24);
            g.fillRect(x - 32, -250, 64, FLOOR - 24 + 250);
            g.fillRect(x - 48, -278, 96, 28);
            g.lineStyle(3, col, 1);
            g.strokeRect(x - 45, FLOOR - 24, 90, 24);
            g.strokeRect(x - 48, -278, 96, 28);
            strokeLines(g, jit([ { x: x - 32, y: FLOOR - 24 }, { x: x - 32, y: -250 } ], rnd, 1.5));
            strokeLines(g, jit([ { x: x + 32, y: FLOOR - 24 }, { x: x + 32, y: -250 } ], rnd, 1.5));
            g.lineStyle(1.5, col, 0.5);
            [ -14, 0, 14 ].forEach((dx) => g.lineBetween(x + dx, -244, x + dx, FLOOR - 30));
        };
        for (let k = 0; k < 6; k++)
        {
            const g = this.add.graphics();
            column(g, -340);
            column(g, 340);
            const candles = k % 2 ? [] : [ -1, 1 ].flatMap((s) =>
            {
                g.fillStyle(hex('#efe6d2'), 1);
                g.fillRect(s * 260 - 6, FLOOR - 34, 12, 34);
                return this.flame(s * 260, FLOOR - 34, 22);
            });
            this.part(sec, -380 + k * 165, g, ...candles);
        }

        [ -150, 180 ].forEach((dz) =>
        {
            const g = this.add.graphics();
            g.lineStyle(2.5, col, 0.8);
            g.lineBetween(0, -440, 0, -190);
            g.strokeEllipse(0, -180, 46, 16);
            this.part(sec, dz, g, ...this.flame(0, -186, 34));
        });

        const roof = this.add.graphics();
        roof.fillStyle(hex(C.rock), 1);
        roof.fillRect(-430, -330, 860, 46);
        roof.fillTriangle(-450, -330, 450, -330, 0, -430);
        roof.lineStyle(3, col, 1);
        strokeLines(roof, jit([ { x: -430, y: -284 }, { x: -430, y: -330 }, { x: 430, y: -330 }, { x: 430, y: -284 }, { x: -430, y: -284 } ], rnd, 1.5));
        strokeLines(roof, jit([ { x: -450, y: -330 }, { x: 0, y: -430 }, { x: 450, y: -330 } ], rnd, 1.5));
        this.part(sec, 560, roof);

        const altar = this.add.graphics();
        altar.fillStyle(hex(C.rock), 1);
        altar.fillRect(-70, top - 110, 140, 110);
        altar.lineStyle(3, col, 1);
        altar.strokeRect(-70, top - 110, 140, 110);
        altar.strokeRect(-90, top - 126, 180, 16);
        this.part(sec, 620, this.glow(0, top - 200, 2.6, col, 0.5), altar, ...this.flame(0, top - 126, 70, col, '#ffffff'));
    }

    boss (sec, col, rnd)
    {
        const z0 = sec.z - 420, z1 = sec.z + 720;
        this.geo(flat(-660, 660, z0, z1), { fill: 0x150f1c, layer: 0 });

        const origin = { x: 0, z: sec.z + 610 };
        for (let k = 0; k < 14; k++)
        {
            let a = Math.PI + 0.25 + (k / 13) * (Math.PI - 0.5);
            let x = origin.x, z = origin.z;
            const pts = [ P(x, FLOOR, z) ];
            for (let s = 0; s < 7; s++)
            {
                a += (rnd() - 0.5) * 0.6;
                const len = 60 + rnd() * 70;
                x += Math.cos(a) * len;
                z += Math.sin(a) * len * 1.3;
                pts.push(P(x, FLOOR, z));
            }
            this.line(pts, { stroke: col, w: 8, a: 0.22, layer: 0.3, pulse: true });
            this.line(pts, { stroke: hex('#ffb38a'), w: 2.5, a: 0.9, layer: 0.35, pulse: true });
        }

        for (let i = 0; i < 12; i++)
        {
            const g = this.add.graphics();
            const x = (rnd() < 0.5 ? -1 : 1) * (150 + rnd() * 420);
            const r = 20 + rnd() * 34;
            const pts = boulder(x, FLOOR - r * 0.6, r, r * 0.7, rnd);
            g.fillStyle(hex('#1d1530'), 1);
            g.fillPoints(pts, true);
            g.lineStyle(2.5, hex('#5a4570'), 1);
            strokeLines(g, pts);
            this.part(sec, -260 + rnd() * 760, g);
        }
        [ [ -200, 60 ], [ 240, 300 ] ].forEach(([ x, dz ]) =>
        {
            const g = this.add.graphics();
            g.lineStyle(7, hex('#e8e0cf'), 1);
            g.lineBetween(x - 34, FLOOR - 6, x + 34, FLOOR - 12);
            g.fillStyle(hex('#e8e0cf'), 1);
            [ [ x - 36, FLOOR - 6 ], [ x + 36, FLOOR - 12 ] ].forEach(([ bx, by ]) => { g.fillCircle(bx, by - 5, 6); g.fillCircle(bx, by + 5, 6); });
            this.part(sec, dz, g);
        });
        [ 200, 420 ].forEach((dz, i) => this.part(sec, dz, this.glow(i ? 160 : -140, FLOOR, 2.2, col, 0.3)));

        const g = this.add.graphics();
        g.fillStyle(hex(C.rock), 1);
        g.lineStyle(3, col, 0.7);
        for (let x = -640; x < 640; x += 70 + rnd() * 30)
        {
            const top = -410 + Math.abs(x) * 0.15;
            const len = 80 + rnd() * 130 + (Math.abs(x) > 300 ? 60 : 0);
            g.fillTriangle(x, top, x + 64, top, x + 32, top + len);
            g.strokeTriangle(x, top, x + 64, top, x + 32, top + len);
            if (Math.abs(x) > 260)
            {
                const h = 60 + rnd() * 100;
                g.fillTriangle(x, FLOOR, x + 60, FLOOR, x + 30, FLOOR - h);
                g.strokeTriangle(x, FLOOR, x + 60, FLOOR, x + 30, FLOOR - h);
            }
        }
        this.part(sec, -300, g);

        const m = this.add.graphics();
        const stone = (pts) =>
        {
            m.fillStyle(hex('#1d1530'), 1);
            m.fillPoints(pts, true);
            m.lineStyle(3, hex('#5a4570'), 1);
            strokeLines(m, pts);
        };
        stone(boulder(-330, 150, 90, 160, rnd));
        stone(boulder(330, 150, 90, 160, rnd));
        stone(boulder(0, 90, 270, 240, rnd, 14));
        stone(boulder(-250, -60, 130, 105, rnd));
        stone(boulder(250, -60, 130, 105, rnd));
        stone(boulder(0, -200, 150, 115, rnd, 12));
        stone(boulder(-345, 270, 95, 60, rnd));
        stone(boulder(345, 270, 95, 60, rnd));
        m.lineStyle(2.5, col, 0.55);
        [ [ -60, 40, 20, 160 ], [ 90, -10, 140, 120 ], [ -150, 110, -90, 230 ] ].forEach(([ x0, y0, x1, y1 ]) =>
        {
            strokeLines(m, [ { x: x0, y: y0 }, { x: (x0 + x1) / 2 + 14, y: (y0 + y1) / 2 }, { x: x1, y: y1 } ]);
        });
        m.lineStyle(5, hex('#5a4570'), 1);
        strokeLines(m, [ { x: -100, y: -238 }, { x: -20, y: -222 } ]);
        strokeLines(m, [ { x: 100, y: -238 }, { x: 20, y: -222 } ]);

        this.eyeGlows = [ -55, 55 ].map((x) => this.glow(x, -205, 0.7, col, 0));
        this.eyes = [ -55, 55 ].map((x) => this.add.ellipse(x, -205, 46, 20, hex('#ffd9b0')).setStrokeStyle(3, col).setScale(1, 0).setAlpha(0));

        const dust = [];
        for (let i = 0; i < 8; i++)
        {
            const d = this.add.circle(-500 + rnd() * 1000, -420, 3 + rnd() * 4, hex('#5a4570'));
            this.tweens.add({ targets: d, y: { from: -420, to: FLOOR }, duration: 1600 + rnd() * 900, delay: rnd() * 2000, repeat: -1, ease: 'Quad.easeIn' });
            dust.push(d);
        }
        this.part(sec, 650, m, ...this.eyeGlows, ...this.eyes, ...dust);
    }

    buildUI ()
    {
        const ui = (o) => { this.ui.push(o); return o; };

        this.papyrus = papyrusLayer(this, { theme: 'cave', camera: () => this.uiCam });
        ui(this.papyrus.dom);
        this.captionBox = sketchDialogue(this.papyrus, { caption: true, x: 260, y: 30, width: 760 });

        this.titlePanel = ui(this.add.graphics().setDepth(18).setAlpha(0));
        this.eyebrow = ui(this.add.text(W / 2, 28, '', { fontFamily: TITLE, fontSize: '24px', color: C.label }).setOrigin(0.5, 0).setAlpha(0).setDepth(20));
        this.titleText = ui(this.add.text(W / 2, 52, '', { fontFamily: TITLE, fontSize: '56px', color: C.title }).setOrigin(0.5, 0).setAlpha(0).setDepth(20));
        this.titleLine = ui(this.add.graphics().setDepth(19));
        this.hint = ui(this.add.text(W / 2, H - 30, 'click to continue', {
            fontFamily: HAND, fontSize: '24px', color: C.label, backgroundColor: C.card, padding: { x: 14, y: 4 }
        }).setOrigin(0.5).setAlpha(0).setDepth(20));

        const skip = handButton(this.papyrus, 'skip ›', { onClick: () => this.leave(), fontSize: '1.6rem' });
        Object.assign(skip.style, { position: 'absolute', right: '40px', bottom: '40px' });
    }

    splitCameras ()
    {
        this.uiCam = this.cameras.add(0, 0, W, H);
        const ui = new Set(this.ui);
        this.uiCam.ignore(this.children.list.filter((o) => !ui.has(o)));
        this.cameras.main.ignore(this.ui);
    }

    card (g, x, y, w, h, fill, ink, seed)
    {
        const rnd = seeded(seed);
        g.clear();
        g.fillStyle(hex(fill), 0.92);
        g.fillPoints(wobblyRectPoints(x, y, w, h, rnd, 1.4).slice(0, -1), true);
        g.lineStyle(2.5, hex(ink), 1);
        strokeLines(g, wobblyRectPoints(x, y, w, h, rnd, 1.4));
    }

    caption (text, theme = 'dark')
    {
        if (!text || !SHOW_TEXT) { this.captionBox.hide(); return; }
        this.papyrus.setTheme(theme === 'light' ? null : 'cave');
        this.captionBox.say(text);
    }

    showTitle (i)
    {
        if (!SHOW_TITLES) { return; }
        const sec = SECTIONS[i];
        const parts = [ this.eyebrow, this.titleText, this.titleLine, this.titlePanel ];
        this.tweens.killTweensOf(parts);
        this.eyebrow.setText(NUMERALS[i]).setColor(sec.color);
        this.titleText.setText(sec.name);
        const w = Math.max(this.titleText.width, 260) + 110;
        this.card(this.titlePanel, W / 2 - w / 2, 16, w, 138, C.card, sec.color, 40 + i);
        this.tweens.add({ targets: [ this.eyebrow, this.titlePanel ], alpha: 1, duration: 400 });
        this.tweens.add({ targets: this.titleText, alpha: 1, y: { from: 62, to: 52 }, duration: 600, ease: 'Sine.easeOut' });

        const line = this.titleLine.clear().setAlpha(1);
        const len = Math.min(this.titleText.width + 10, 900);
        const draw = { t: 0 };
        this.tweens.add({
            targets: draw, t: 1, duration: 500, delay: 300, ease: 'Sine.easeOut',
            onUpdate: () =>
            {
                line.clear();
                markerLine(line, W / 2 - len / 2, 128, len, seeded(3 + i), sec.color, { thick: 5, t: draw.t });
            }
        });
    }

    hideTitle ()
    {
        this.tweens.add({ targets: [ this.eyebrow, this.titleText, this.titleLine, this.titlePanel ], alpha: 0, duration: 300 });
    }

    leave ()
    {
        if (this.leaving) { return; }
        this.leaving = true;
        this.timeline.stop();
        const cam = this.cameras.main;
        cam.resetFX();
        cam.fadeOut(400, 0, 0, 0);
        this.uiCam.fadeOut(400, 0, 0, 0);
        cam.once('camerafadeoutcomplete', () => this.scene.start('StoryMap', { at: this.mapIndex + 1 }));
    }
}
