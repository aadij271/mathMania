import { Scene, Math as PMath } from 'phaser';
import { hex, deg, makePaperTexture, bezierPoints, strokeLines } from '../ui/sketch';

// Calculus Caverns title screen.
// Opens on the light (surface) page, the floor breaks, the camera follows the page
// down the shaft while it darkens, and it lands as the dark (underground) page.

const W = 1280;
const H = 720;
const HAND = '"Patrick Hand", cursive';
const BODY = '"Patrick Hand", cursive';

const TOP = [[680, 200], [[760, 120, 820, 330, 900, 300], [980, 270, 1000, 150, 1080, 190], [1140, 220, 1170, 300, 1220, 260]]];
const BOTTOM = [[680, 640], [[740, 560, 790, 600, 850, 520], [910, 440, 960, 560, 1030, 500], [1090, 450, 1140, 520, 1220, 470]]];
const RIEMANN = [[700, 615], [750, 590], [800, 572], [850, 520], [900, 490], [950, 505], [1000, 515], [1050, 490], [1100, 482], [1150, 490]];

const THEMES = {
    light: {
        paper: { bg: '#f7f3fd', minor: '#e2d8f6', major: '#c9b8ee' },
        margin: '#b59be8', marginAlpha: 1,
        fillTop: '#dccdf7', fillBottom: '#cdb9f2', fillAlpha: 0.7,
        axes: '#2e2a3a', curve: '#4a3a7a', glow: null,
        riemann: '#6b4fbf', riemannStroke: 0.3, riemannFill: 0.06,
        ticks: '#2e2a3a', tickAlpha: 0.6, arrows: '#6b4fbf',
        hole: '#f7f3fd', holeStroke: '#4a3a7a', marks: '#4a3a7a',
        crystal: '#9b7be0', crystalStroke: '#5a3fae',
        figure: '#2e2a3a', beam: '#f0c33c', beamAlpha: 0.3,
        label: '#2e2a3a', fnLabel: '#4a3a7a',
        eyebrow: '#5a3fae', title: '#2e2a3a', tagline: '#5e5670', footer: '#5e5670',
        btn: { text: '#2e2a3a', bg: '#f7f3fd', border: '#4a3a7a', shadow: '#4a3a7a' },
        primary: { text: '#2e2a3a', bg: '#e8ddfb', border: '#6b4fbf', shadow: '#6b4fbf' }
    },
    dark: {
        paper: { bg: '#17122a', minor: '#251d40', major: '#34295a' },
        margin: '#6b52c9', marginAlpha: 0.7,
        fillTop: '#2a2150', fillBottom: '#2f2559', fillAlpha: 1,
        axes: '#cfc4f2', curve: '#c7b2ff', glow: '#b79cff',
        riemann: '#b79cff', riemannStroke: 0.28, riemannFill: 0.05,
        ticks: '#cfc4f2', tickAlpha: 0.55, arrows: '#b79cff',
        hole: '#17122a', holeStroke: '#c7b2ff', marks: '#8f74e6',
        crystal: '#7fe8d6', crystalStroke: '#bff5ea',
        figure: '#e6dcff', beam: '#fff3b0', beamAlpha: 0.2,
        label: '#cfc4f2', fnLabel: '#c7b2ff',
        eyebrow: '#b79cff', title: '#f4f0ff', tagline: '#b3aacb', footer: '#9d94b8',
        btn: { text: '#ece6ff', bg: '#1f1838', border: '#8f74e6', shadow: '#4b3a8f' },
        primary: { text: '#17122a', bg: '#b79cff', border: '#b79cff', shadow: '#6b52c9' }
    }
};

const LAND_AT = 4900;

export class CalculusCaverns extends Scene
{
    constructor ()
    {
        super('CalculusCaverns');
    }

    create (data)
    {
        this.cameras.main.setBackgroundColor('#0b0817');
        this.rnd = new PMath.RandomDataGenerator([ 'calculus-caverns' ]);
        this.landed = false;

        this.makeShaftTexture();
        this.shaft = this.add.tileSprite(W / 2, H / 2, W, H + 80, 'cc-shaft').setAlpha(0).setDepth(0);
        this.ground = this.makeGround().setDepth(1);

        this.dark = this.buildPage('dark');
        this.dark.outer.setDepth(2).setVisible(false);

        this.light = this.buildPage('light');
        this.light.outer.setDepth(3);
        this.dim = this.add.rectangle(0, 0, W, H, hex('#1d1340'), 1).setOrigin(0, 0).setAlpha(0);
        this.light.inner.add(this.dim);

        this.floor = this.makeFloor();
        this.floor.layer.setDepth(4);

        this.streaks = this.makeStreaks();
        this.streaks.layer.setDepth(5);

        this.dust = this.makeDust();

        const keys = this.input.keyboard;
        keys.on('keydown-ENTER', () => this.landed && this.startStory());
        keys.on('keydown-ESC', () => this.landed && this.backToSubjects());

        const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reduceMotion || (data && data.landed))
        {
            // Coming back from the map: skip the fall and show the landed page
            this.cameras.main.fadeIn(250, 0, 0, 0);
            this.land(false);
        }
        else
        {
            this.cameras.main.fadeIn(300, 0, 0, 0);
            this.playTransition();
        }
    }

    // ---------- transition ----------

    playTransition ()
    {
        const cam = this.cameras.main;
        const outer = this.light.outer;

        // Rumble and cracks
        this.time.delayedCall(1600, () => cam.shake(700, 0.004));
        this.tweens.add({ targets: this.floor.crack, t: 1, duration: 600, delay: 1700, ease: 'Quad.easeIn', onUpdate: () => this.drawCracks() });

        // Floor gives way
        this.floor.pieces.forEach((piece, i) =>
        {
            const order = [2, 1, 3, 0, 4].indexOf(i);
            this.tweens.add({
                targets: piece, delay: 2300 + order * 70, duration: 900, ease: 'Cubic.easeIn',
                y: piece.y + 700, x: piece.x + piece.dx, rotation: deg(piece.rot)
            });
        });

        // The page tips and falls; the camera keeps it in frame
        this.tweens.chain({
            targets: outer,
            delay: 2400,
            tweens: [
                { x: W / 2 + 10, y: H / 2 + 50, rotation: deg(-11), duration: 550, ease: 'Sine.easeInOut' },
                { x: W / 2 - 8, y: H / 2 + 30, rotation: deg(-9), duration: 575, ease: 'Sine.easeInOut' },
                { x: W / 2 + 6, y: H / 2 + 55, rotation: deg(-12), duration: 575, ease: 'Sine.easeInOut' },
                { x: W / 2, y: H / 2 + 20, rotation: deg(-6), duration: 350, ease: 'Sine.easeInOut' },
                { x: W / 2, y: H / 2, rotation: 0, duration: 450, ease: 'Sine.easeIn' }
            ]
        });

        // Shaft walls scroll past while falling
        this.tweens.add({ targets: this.shaft, alpha: 1, duration: 300, delay: 2450 });
        this.tweens.add({ targets: this.shaft, tilePositionY: 2600, duration: 2500, delay: 2400, ease: 'Sine.easeInOut' });

        // Dust and pebbles rush upward
        this.time.delayedCall(2600, () => { this.streaks.active = true; });
        this.tweens.add({ targets: this.streaks.layer, alpha: 1, duration: 300, delay: 2600 });
        this.tweens.add({ targets: this.streaks.layer, alpha: 0, duration: 400, delay: 4400, onComplete: () => { this.streaks.active = false; } });

        // The page darkens on the way down
        this.tweens.add({ targets: this.dim, alpha: 0.6, duration: 2300, delay: 2600, ease: 'Quad.easeIn' });

        // Cave floor rises to meet it
        this.tweens.add({ targets: this.ground, alpha: 1, duration: 200, delay: 4350 });
        this.tweens.add({ targets: this.ground, y: 0, duration: 550, delay: 4350, ease: 'Cubic.easeOut' });

        this.time.delayedCall(LAND_AT, () => this.land(true));
    }

    land (animated)
    {
        this.light.outer.setVisible(false);
        this.floor.layer.setVisible(false);
        this.streaks.layer.setVisible(false);
        this.streaks.active = false;
        this.dark.outer.setVisible(true);

        if (animated)
        {
            this.cameras.main.shake(400, 0.006);
            this.tweens.add({ targets: this.dark.outer, scaleX: 1.01, scaleY: 0.97, y: H / 2 + 10, duration: 105, yoyo: true, ease: 'Quad.easeOut' });

            this.dust.forEach((d) =>
            {
                d.setAlpha(0).setScale(0.3);
                this.tweens.add({ targets: d, scale: 1.5, duration: 1000, ease: 'Quad.easeOut' });
                this.tweens.add({ targets: d, alpha: { from: 0, to: 0.6 }, duration: 250, yoyo: true, hold: 100, ease: 'Sine.easeOut' });
            });

            this.tweens.add({ targets: this.dark.glows, alpha: 1, duration: 1200, delay: 900 });
            this.time.delayedCall(300, () => this.enableButtons());
        }
        else
        {
            this.dark.glows.forEach((g) => g.setAlpha(1));
            this.enableButtons();
        }

        this.dark.twinkles.forEach((t, i) =>
        {
            this.tweens.add({ targets: t, alpha: { from: 0.4, to: 1 }, duration: 1300, yoyo: true, repeat: -1, delay: i * 90, ease: 'Sine.easeInOut' });
        });
    }

    enableButtons ()
    {
        this.landed = true;
        this.dark.buttons.forEach((b) =>
        {
            b.setSize(b.meta.w, b.meta.h);
            b.setInteractive({ useHandCursor: true });
            b.on('pointerover', () => this.hoverButton(b, true));
            b.on('pointerout', () => this.hoverButton(b, false));
            b.on('pointerdown', () => b.meta.action());
        });
    }

    hoverButton (b, on)
    {
        const m = b.meta;
        this.tweens.add({ targets: b, x: m.x + (on ? -2 : 0), y: m.y + (on ? -2 : 0), duration: 150, ease: 'Quad.easeOut' });
        this.tweens.add({ targets: m.shadow, x: m.shadowBase.x + (on ? 2 : 0), y: m.shadowBase.y + (on ? 2 : 0), duration: 150, ease: 'Quad.easeOut' });
    }

    startStory ()
    {
        this.cameras.main.fadeOut(250, 0, 0, 0);
        this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('StoryMap'));
    }

    backToSubjects ()
    {
        this.cameras.main.fadeOut(250, 0, 0, 0);
        this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Launch'));
    }

    update (time, delta)
    {
        if (!this.streaks || !this.streaks.active) { return; }
        const dt = delta / 1000;
        this.streaks.items.forEach((it) =>
        {
            it.y -= it.speed * dt;
            if (it.y < -160) { it.y += 1000; }
        });
    }

    // ---------- pages ----------

    buildPage (name)
    {
        const t = THEMES[name];
        const outer = this.add.container(W / 2, H / 2);
        const inner = this.add.container(-W / 2, -H / 2);
        outer.add(inner);

        const paperKey = makePaperTexture(this, `paper-cc-${name}`, t.paper);
        inner.add(this.add.image(0, 0, paperKey).setOrigin(0, 0));
        inner.add(this.add.rectangle(120, 0, 2, H, hex(t.margin), t.marginAlpha).setOrigin(0, 0));

        const g = this.add.graphics();
        inner.add(g);

        const top = bezierPoints(TOP[0], TOP[1]);
        const bottom = bezierPoints(BOTTOM[0], BOTTOM[1]);

        // Cave ceiling and floor
        g.fillStyle(hex(t.fillTop), t.fillAlpha);
        g.fillPoints([ ...top, { x: 1220, y: 60 }, { x: 680, y: 60 } ], true);
        g.fillStyle(hex(t.fillBottom), t.fillAlpha);
        g.fillPoints([ ...bottom, { x: 1220, y: 640 }, { x: 680, y: 640 } ], true);

        // Crystal glow (dark only, fades in after landing)
        const glows = [];
        const twinkles = [];
        if (t.glow)
        {
            const halo = this.add.graphics();
            [44, 32, 20, 10].forEach((r, i) =>
            {
                halo.fillStyle(hex('#7fe8d6'), 0.07 + i * 0.03);
                halo.fillCircle(1134, 484, r);
            });
            halo.setAlpha(0);
            inner.add(halo);
            glows.push(halo);

            const glow = this.add.graphics();
            glow.lineStyle(10, hex(t.glow), 0.15);
            strokeLines(glow, top);
            strokeLines(glow, bottom);
            glow.setAlpha(0);
            inner.add(glow);
            glows.push(glow);
        }

        const g2 = this.add.graphics();
        inner.add(g2);

        // Axes
        g2.lineStyle(2, hex(t.axes), 1);
        strokeLines(g2, [{ x: 640, y: 640 }, { x: 1220, y: 640 }]);
        strokeLines(g2, [{ x: 1210, y: 632 }, { x: 1222, y: 640 }, { x: 1210, y: 648 }]);
        strokeLines(g2, [{ x: 680, y: 680 }, { x: 680, y: 120 }]);
        strokeLines(g2, [{ x: 672, y: 132 }, { x: 680, y: 118 }, { x: 688, y: 132 }]);

        // Cave walls as curves
        g2.lineStyle(3.5, hex(t.curve), 1);
        strokeLines(g2, top);
        strokeLines(g2, bottom);

        // Riemann rectangles under the floor curve
        RIEMANN.forEach(([x, y]) =>
        {
            g2.fillStyle(hex(t.riemann), t.riemannFill);
            g2.fillRect(x, y, 50, 640 - y);
            g2.lineStyle(1.5, hex(t.riemann), t.riemannStroke);
            g2.strokeRect(x, y, 50, 640 - y);
        });

        // Axis ticks
        g2.lineStyle(1.5, hex(t.ticks), t.tickAlpha);
        for (let x = 730; x <= 1180; x += 50) { g2.lineBetween(x, 640, x, 648); }
        for (let y = 590; y >= 190; y -= 50) { g2.lineBetween(672, y, 680, y); }

        // Limit arrows closing in on the hole
        g2.lineStyle(2, hex(t.arrows), 0.5);
        strokeLines(g2, [{ x: 856, y: 312 }, { x: 872, y: 303 }]);
        strokeLines(g2, [{ x: 866, y: 298 }, { x: 872, y: 303 }, { x: 866, y: 310 }]);
        strokeLines(g2, [{ x: 948, y: 286 }, { x: 930, y: 293 }]);
        strokeLines(g2, [{ x: 934, y: 287 }, { x: 930, y: 293 }, { x: 937, y: 299 }]);

        // Removable discontinuity
        g2.fillStyle(hex(t.hole), 1);
        g2.fillCircle(900, 300, 6);
        g2.lineStyle(2.5, hex(t.holeStroke), 1);
        g2.strokeCircle(900, 300, 6);

        // Drip marks
        g2.lineStyle(2, hex(t.marks), 1);
        g2.lineBetween(760, 268, 762, 300);
        g2.lineBetween(768, 270, 768, 290);
        g2.lineBetween(1060, 210, 1058, 240);
        g2.lineBetween(1068, 206, 1068, 226);

        // Crystals
        g2.fillStyle(hex(t.crystal), 1);
        g2.fillTriangle(1120, 488, 1126, 470, 1132, 488);
        g2.fillTriangle(1134, 494, 1140, 478, 1146, 494);
        g2.lineStyle(1.5, hex(t.crystalStroke), 1);
        g2.strokeTriangle(1120, 488, 1126, 470, 1132, 488);
        g2.strokeTriangle(1134, 494, 1140, 478, 1146, 494);

        // Explorer on the rising slope: stick figure, hard hat, flashlight
        {
            let i = 0;
            bottom.forEach((p, k) => { if (Math.abs(p.x - 800) < Math.abs(bottom[i].x - 800)) { i = k; } });
            const p = bottom[i];
            const q = bottom[Math.min(i + 3, bottom.length - 1)];
            const m = (q.y - p.y) / (q.x - p.x);
            const fg = this.add.graphics({ x: p.x, y: p.y });
            inner.add(fg);

            // Flashlight beam (behind the figure)
            const lens = { x: 19, y: -26 };
            const beam = [ lens ];
            for (let a = -48; a <= -20; a += 4)
            {
                beam.push({ x: lens.x + Math.cos(deg(a)) * 80, y: lens.y + Math.sin(deg(a)) * 80 });
            }
            fg.fillStyle(hex(t.beam), t.beamAlpha);
            fg.fillPoints(beam, true);

            // Body
            fg.lineStyle(2.4, hex(t.figure), 1);
            const L = [ -5, -5 * m ];
            const R = [ 5, 5 * m ];
            fg.lineBetween(0, -16, L[0], L[1]);
            fg.lineBetween(0, -16, R[0], R[1]);
            fg.lineBetween(0, -16, 0, -29);
            fg.lineBetween(0, -26, -7, -19);
            fg.lineBetween(0, -26, 12, -25);

            // Head
            fg.fillStyle(hex(t.hole), 1);
            fg.fillCircle(0, -35, 5);
            fg.strokeCircle(0, -35, 5);

            // Hard hat: dome, brim and a ridge
            const dome = [];
            for (let a = 180; a <= 360; a += 15) { dome.push({ x: Math.cos(deg(a)) * 7, y: -37 + Math.sin(deg(a)) * 7 }); }
            fg.fillStyle(hex('#f0c33c'), 1);
            fg.fillPoints(dome, true);
            fg.lineStyle(1.6, hex(t.figure), 1);
            strokeLines(fg, dome);
            fg.lineStyle(2.2, hex(t.figure), 1);
            fg.lineBetween(-10, -37, 10, -37);
            fg.lineStyle(1.4, hex(t.figure), 1);
            fg.lineBetween(0, -44, 0, -38);

            // Flashlight in the hand
            fg.lineStyle(4.5, hex(t.figure), 1);
            fg.lineBetween(12, -25, 18, -26);
            fg.fillStyle(hex(t.beam), 1);
            fg.fillCircle(19, -26, 2.2);
        }

        // Dust specks (dark only)
        if (t.glow)
        {
            [[740, 330, 1.5], [1010, 250, 1.5], [1180, 360, 1.5], [820, 420, 1.2], [1090, 300, 1.2]].forEach(([x, y, r]) =>
            {
                const c = this.add.circle(x, y, r, hex('#e6dcff')).setAlpha(0.4);
                inner.add(c);
                twinkles.push(c);
            });
        }

        // Title block
        const title = this.add.text(168, 150, 'Calculus Caverns', {
            fontFamily: HAND, fontStyle: 'bold', fontSize: '108px', color: t.title, wordWrap: { width: 520 }, lineSpacing: -22
        });
        if (t.glow) { title.setShadow(0, 0, 'rgba(183,156,255,0.35)', 18, false, true); }
        const tagline = this.add.text(168, title.y + title.height + 8, 'World IV', { fontFamily: BODY, fontSize: '30px', color: t.tagline });
        inner.add([ title, tagline ]);

        // Menu buttons
        const buttons = [];
        const items = [
            { text: 'Story Mode', primary: true, action: () => this.startStory() },
            { text: 'Speedrun Mode', action: () => {} }
        ];
        let by = tagline.y + tagline.height + 34;
        items.forEach((it) =>
        {
            const b = this.makeButton(168, by, it.text, it.primary ? t.primary : t.btn, it.action);
            inner.add(b);
            buttons.push(b);
            by += b.meta.h + 18;
        });

        // Back button (top left)
        const back = this.makeButton(168, 44, '←', t.btn, () => this.backToSubjects());
        inner.add(back);
        buttons.push(back);


        return { outer, inner, buttons, glows, twinkles };
    }

    makeButton (x, y, label, c, action)
    {
        const text = this.add.text(28, 0, label, { fontFamily: BODY, fontStyle: 'bold', fontSize: '30px', color: c.text });
        const w = text.width + 56;
        const h = Math.max(52, text.height + 16);
        text.setY((h - text.height) / 2);

        const b = this.add.container(x, y);
        const shadow = this.add.graphics();
        shadow.fillStyle(hex(c.shadow), 1);
        shadow.fillRoundedRect(0, 0, w, h, 10);
        shadow.setPosition(3, 4);

        const body = this.add.graphics();
        body.fillStyle(hex(c.bg), 1);
        body.fillRoundedRect(0, 0, w, h, 10);
        body.lineStyle(2.5, hex(c.border), 1);
        body.strokeRoundedRect(0, 0, w, h, 10);

        b.add([ shadow, body, text ]);
        b.meta = { x, y, w, h, shadow, action };

        // Containers hit-test around their centre, so shift the children to match
        [ shadow, body, text ].forEach((o) => { o.x -= w / 2; o.y -= h / 2; });
        b.x += w / 2;
        b.y += h / 2;
        b.meta.x = b.x;
        b.meta.y = b.y;
        shadow.x = 3 - w / 2;
        shadow.y = 4 - h / 2;
        b.meta.shadowBase = { x: shadow.x, y: shadow.y };

        return b;
    }

    // ---------- scenery ----------

    makeShaftTexture ()
    {
        if (this.textures.exists('cc-shaft')) { return; }
        const tex = this.textures.createCanvas('cc-shaft', 8, 280);
        const ctx = tex.getContext();
        [[0, 70, '#2a2150'], [70, 80, '#211a40'], [150, 40, '#30265a'], [190, 90, '#1b1534']].forEach(([y, h, c]) =>
        {
            ctx.fillStyle = c;
            ctx.fillRect(0, y, 8, h);
        });
        tex.refresh();
    }

    makeGround ()
    {
        const g = this.add.graphics();
        const edge = bezierPoints([0, 686], [[160, 678, 300, 692, 460, 684], [640, 676, 820, 692, 1000, 682], [1120, 676, 1200, 686, 1280, 682]]);
        g.fillStyle(hex('#2f2553'), 1);
        g.fillPoints([ ...edge, { x: 1280, y: 760 }, { x: 0, y: 760 } ], true);
        g.lineStyle(3, hex('#4a3c78'), 1);
        strokeLines(g, edge);
        g.setY(160).setAlpha(0);
        return g;
    }

    makeFloor ()
    {
        const layer = this.add.container(0, 0).setAlpha(0);
        const xs = [0, 250, 520, 790, 1040, 1280];
        const edges = xs.map((x) =>
        {
            const pts = [];
            for (let y = 682; y <= 724; y += 7)
            {
                const jitter = (x === 0 || x === 1280) ? 0 : this.rnd.between(-10, 10);
                pts.push({ x: x + jitter, y: Math.min(y, 724) });
            }
            return pts;
        });

        const pieces = [];
        for (let i = 0; i < 5; i++)
        {
            const L = edges[i];
            const R = edges[i + 1];
            const pts = [ ...L, ...[ ...R ].reverse() ];
            const cx = (xs[i] + xs[i + 1]) / 2;
            const cy = 703;
            const local = pts.map((p) => ({ x: p.x - cx, y: p.y - cy }));

            const g = this.add.graphics({ x: cx, y: cy });
            g.fillStyle(hex('#6a579e'), 1);
            g.fillPoints(local, true);
            g.fillStyle(hex('#8e78c4'), 1);
            g.fillPoints([ local[0], local[1], local[local.length - 2], local[local.length - 1] ], true);
            g.fillStyle(hex('#4a3c78'), 1);
            for (let k = 0; k < 6; k++)
            {
                g.fillCircle(this.rnd.between(xs[i] + 14, xs[i + 1] - 14) - cx, this.rnd.between(694, 716) - cy, this.rnd.between(3, 6));
            }
            g.lineStyle(2.5, hex('#2e2a3a'), 1);
            g.strokePoints(local, true, true);

            g.dx = this.rnd.between(-60, 60);
            g.rot = this.rnd.pick([ -1, 1 ]) * this.rnd.between(25, 70);
            layer.add(g);
            pieces.push(g);
        }

        const crackG = this.add.graphics();
        layer.add(crackG);

        this.tweens.add({ targets: layer, alpha: 1, duration: 400, delay: 1100 });

        return { layer, pieces, crackG, crack: { t: 0 }, edges: edges.slice(1, -1) };
    }

    drawCracks ()
    {
        const f = this.floor;
        f.crackG.clear();
        f.crackG.lineStyle(3, hex('#17122a'), 1);
        f.edges.forEach((e) =>
        {
            const n = Math.max(2, Math.round(e.length * f.crack.t));
            strokeLines(f.crackG, e.slice(0, n));
        });
    }

    makeStreaks ()
    {
        const layer = this.add.container(0, 0).setAlpha(0);
        const items = [];
        for (let i = 0; i < 24; i++)
        {
            const x = this.rnd.between(10, 1270);
            const y = this.rnd.between(0, 1000);
            let obj;
            if (this.rnd.frac() < 0.35)
            {
                const r = this.rnd.between(6, 16);
                obj = this.add.graphics({ x, y });
                obj.fillStyle(hex('#6a579e'), 1);
                const pts = [[-r, 0], [-r / 2, -r], [r / 2, -r], [r, 0], [r / 2, r], [-r / 2, r]].map(([a, b]) => ({ x: a, y: b }));
                obj.fillPoints(pts, true);
                obj.lineStyle(1.5, hex('#2e2a3a'), 1);
                obj.strokePoints(pts, true, true);
            }
            else
            {
                obj = this.add.rectangle(x, y, this.rnd.pick([ 2, 2, 3, 5 ]), this.rnd.between(30, 110), hex('#c7b2ff'), 0.35);
            }
            obj.speed = this.rnd.realInRange(1300, 2000);
            layer.add(obj);
            items.push(obj);
        }
        return { layer, items, active: false };
    }

    makeDust ()
    {
        return [[110, 690, 260, 72], [420, 698, 300, 60], [860, 698, 300, 60], [1170, 690, 260, 72]].map(([x, y, w, h]) =>
            this.add.ellipse(x, y, w, h, hex('#6a579e'), 1).setAlpha(0).setDepth(6));
    }
}
