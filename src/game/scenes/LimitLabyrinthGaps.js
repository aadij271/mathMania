import { Scene } from 'phaser';
import { Player, readControls } from '../characters/Player';
import { GraphFloor } from '../world/graphFloor';
import { hex, deg, makeSheetTexture, strokeLines, strokeDashed, seeded, wobblyCircle, wobblyRectPoints, boil, markerLine, HAND, TITLE } from '../ui/sketch';
import { C } from '../ui/labyrinth';
import { papyrusLayer, sketchDialogue, sketchModal, handButton } from '../ui/papyrus/papyrus';

// Not on the story map: open with ?scene=LimitLabyrinthGaps (kept for testing).

const W = 1280;
const H = 720;

const UNIT = 100;
const BASE = 600;
const PIT = 2.4;           // half-width of each pit in units (480 px across; a running jump covers ~420)
const DOMAIN = [ -1, 9 ];
const LINK = 400;
const START_LEN = 600;
const END_LEN = 700;

const LEDGE_W = 56;
const LEDGE_T = 12;
const LEDGE_DIST = [ 70, 160, 250 ];
const LEDGE_RISE = [ 35, 80, 120 ];

const wy = (y) => BASE - y * UNIT;

const CROSSINGS = [
    {
        a: 4,
        f: (x) => 3 + 0.5 * Math.sin((x - 4) / 1.5),
        open: [ 3 ],
        dot: null,
        answers: [ '2', '3', '4' ],
        correct: '3',
        approach: [
            'The floor caves in around x = 4. All that\'s left at x = 4 is a hole.',
            'Follow the dashed floor in from both sides. What height is it heading for as x gets close to 4?',
            'Jump onto the ledge with your answer. The right one draws the floor back in.'
        ],
        hints: {
            '2': 'Too low. Follow the dashed line in from the left and from the right: where do they meet?',
            '4': 'Too high. Follow the dashed line in from the left and from the right: where do they meet?'
        },
        explain: 'Both sides close in on 3, so the limit is 3, even with f(4) missing.'
    },
    {
        a: 4,
        f: (x) => 3 - 0.06 * (x - 4) ** 2,
        open: [ 3 ],
        dot: 1,
        answers: [ '3', '1', 'DNE' ],
        correct: '3',
        approach: [
            'Another hole at x = 4. This time there\'s a solid dot below it.',
            'The solid dot is f(4), the function\'s actual value at x = 4. What is the limit?'
        ],
        hints: {
            '1': 'That\'s f(4), where the function is at x = 4. The limit is where the floor is heading as x gets close.',
            'DNE': 'Both sides do agree here. Follow them in to the hole.'
        },
        explain: 'The limit is 3, even though f(4) = 1. A limit doesn\'t care about the value at the point itself.'
    },
    {
        a: 4,
        left: (x) => 1 + 0.15 * (4 - x),
        right: (x) => 2 + 0.2 * (x - 4),
        open: [ 1 ],
        dot: 2,
        answers: [ '1', '2', 'DNE' ],
        correct: 'DNE',
        ledgeDist: [ 50, 120, 190 ],
        approach: [
            'The last gap. The floor on the left and the floor on the right don\'t line up.',
            'As x gets close to 4, does the floor head for one height?'
        ],
        hints: {
            '1': 'From the left the floor heads for 1, but from the right it heads for 2.',
            '2': 'From the right the floor heads for 2 (and f(4) is 2), but from the left it heads for 1.'
        },
        explain: 'The two sides disagree, so the limit does not exist. No bridge this time, just a step up.'
    }
];

const INTRO = [
    'The Limit Labyrinth. Down here the floor is drawn on graph paper.',
    'Every step you take is a point on a graph: x across, f(x) up.'
];

export class LimitLabyrinthGaps extends Scene
{
    constructor ()
    {
        super('LimitLabyrinthGaps');
    }

    create (data = {})
    {
        this.mapIndex = data.at || 0;
        this.leaving = false;
        this.frozen = false;
        this.respawning = false;
        this.complete = false;
        this.mistakes = 0;
        this.checkpoint = 0;
        this.strokes = [];
        this.triggers = [];
        this.ledgeGroup = null;
        this.narration = null;
        this.modal = null;

        const cam = this.cameras.main;
        cam.setBackgroundColor('#1c1816');
        cam.fadeIn(300, 0, 0, 0);

        this.floor = new GraphFloor(this);
        this.layout();

        cam.setBounds(0, 0, this.worldW, H);
        this.physics.world.setBounds(0, -400, this.worldW, H + 800);
        this.physics.world.setBoundsCollision(true, true, false, false);

        makeSheetTexture(this, 'paper-map', { bg: C.bg, minor: C.minor, major: C.major }, 1300, H, { tile: true, seed: 31 });
        this.add.tileSprite(0, 0, this.worldW, H, 'paper-map').setOrigin(0, 0).setDepth(0);

        this.voidG = this.add.graphics().setDepth(1);
        this.groundG = this.add.graphics().setDepth(1.5);
        this.axesG = this.add.graphics().setDepth(2);
        this.inkG = this.add.graphics().setDepth(3);
        this.sparkG = this.add.graphics().setDepth(6);

        this.drawGround();
        this.crossings.forEach((c) => this.buildCrossing(c));
        this.buildLanterns();
        this.buildGate();
        boil(this, this.inkG, (g, rnd) => this.drawInk(g, rnd), { seed: 41 });

        const sx = 200;
        this.player = new Player(this, sx, this.floor.at(sx));
        this.floor.attach(this.player.body);
        this.physics.add.collider(this.player.box, this.ledgeGroup, (box, zone) => this.onLedge(zone.ledge));
        cam.startFollow(this.player.box, true, 0.1, 0.1, 0, 60);

        this.buildHUD();
        this.showTitle();

        this.time.delayedCall(2600, () => this.narrate(INTRO));
        this.crossings.forEach((c, i) =>
        {
            this.trigger(c.ox - 120, () => { c.active = true; this.narrate(c.approach); });
            this.trigger(this.lanterns[i].x, () => this.reachLantern(i));
        });
        this.trigger(this.gate.x - 420, () => this.narrate([ 'The way out. Step through the gate.' ]));

        const keys = this.input.keyboard;
        keys.on('keydown-ESC', () => this.back());
        keys.on('keydown-ENTER', () => { if (this.modal && this.modal.isOpen()) { this.modal.close(); } });
    }

    layout ()
    {
        const cosRamp = (x0, x1, y0, y1) => (x) =>
        {
            const t = Math.min(1, Math.max(0, (x - x0) / (x1 - x0)));
            return y0 + (y1 - y0) * (1 - Math.cos(t * Math.PI)) / 2;
        };
        const flat = (y) => () => y;

        this.ground = [];
        this.lanterns = [];
        this.crossings = [];

        let x = 0;
        let y = wy(2);
        this.ground.push(this.floor.add(0, START_LEN, flat(y)));
        x = START_LEN;

        CROSSINGS.forEach((def, i) =>
        {
            const c = { ...def, index: i, solved: false, active: false };
            c.removable = !def.left;
            c.left = def.left || def.f;
            c.right = def.right || def.f;
            c.ox = x + LINK - DOMAIN[0] * UNIT;
            c.f = def.f || ((mx) => (mx < c.a ? c.left(mx) : c.right(mx)));
            c.wx = (mx) => c.ox + mx * UNIT;
            c.at = (wxx) => wy(c.f((wxx - c.ox) / UNIT));
            c.x0 = c.wx(c.a - PIT);
            c.x1 = c.wx(c.a + PIT);

            const startY = wy(c.left(DOMAIN[0]));
            this.ground.push(this.floor.add(x, x + LINK, cosRamp(x, x + LINK, y, startY)));
            this.lanterns.push({ x: x + LINK / 2, lit: false });

            this.ground.push(this.floor.add(c.wx(DOMAIN[0]), c.x0, c.at));
            this.ground.push(this.floor.add(c.x1, c.wx(DOMAIN[1]), c.at));

            this.crossings.push(c);
            x = c.wx(DOMAIN[1]);
            y = wy(c.right(DOMAIN[1]));
        });

        const endY = wy(2);
        this.ground.push(this.floor.add(x, x + LINK, cosRamp(x, x + LINK, y, endY)));
        this.ground.push(this.floor.add(x + LINK, x + LINK + END_LEN, flat(endY)));
        this.worldW = x + LINK + END_LEN;
        this.gate = { x: this.worldW - 260, y: endY };
    }

    sample (x0, x1, fy)
    {
        const pts = [];
        const n = Math.max(1, Math.ceil((x1 - x0) / 8));
        for (let i = 0; i <= n; i++)
        {
            const x = x0 + (x1 - x0) * i / n;
            pts.push({ x, y: fy(x) });
        }
        return pts;
    }

    fillUnder (g, pts)
    {
        g.fillStyle(hex(C.ground), 0.9);
        g.fillPoints([ ...pts, { x: pts[pts.length - 1].x, y: H + 20 }, { x: pts[0].x, y: H + 20 } ], true);
    }

    drawGround ()
    {
        this.ground.forEach((s) =>
        {
            const pts = this.sample(s.x0, s.x1, s.y);
            this.fillUnder(this.groundG, pts);
            this.strokes.push(pts);
        });

        this.crossings.forEach((c) =>
        {
            const yl = c.at(c.x0);
            const yr = c.at(c.x1);
            c.cliffs = [ [ { x: c.x0, y: yl }, { x: c.x0 + 2, y: H + 20 } ], [ { x: c.x1, y: yr }, { x: c.x1 - 2, y: H + 20 } ] ];
            this.strokes.push(...c.cliffs);
            for (let k = 0; k < 8; k++)
            {
                const top = Math.min(yl, yr) + 40 + k * 40;
                this.voidG.fillStyle(hex(C.void), 0.12 + k * 0.1);
                this.voidG.fillRect(c.x0, top, c.x1 - c.x0, H + 20 - top);
            }
        });
    }

    drawInk (g, rnd)
    {
        g.lineStyle(3, hex(C.ink), 1);
        this.strokes.forEach((pts) =>
        {
            strokeLines(g, pts.map((p) => ({ x: p.x, y: p.y + (rnd() - 0.5) * 1.4 })));
        });
    }

    buildCrossing (c)
    {
        const rnd = seeded(100 + c.index);
        const g = this.axesG;
        const label = (x, y, text, ox = 0.5, oy = 0.5, color = C.label, size = 20) =>
            this.add.text(x, y, text, { fontFamily: HAND, fontSize: `${size}px`, color }).setOrigin(ox, oy).setDepth(2);

        const xL = c.wx(DOMAIN[0]) + 10;
        const xR = c.wx(DOMAIN[1]) - 10;
        const yTop = wy(4.6);
        g.lineStyle(2, hex(C.label), 0.75);
        strokeLines(g, [ { x: xL, y: BASE }, { x: xR, y: BASE } ]);
        strokeLines(g, [ { x: xR - 12, y: BASE - 7 }, { x: xR, y: BASE }, { x: xR - 12, y: BASE + 7 } ]);
        strokeLines(g, [ { x: c.ox, y: BASE + 30 }, { x: c.ox, y: yTop } ]);
        strokeLines(g, [ { x: c.ox - 7, y: yTop + 12 }, { x: c.ox, y: yTop }, { x: c.ox + 7, y: yTop + 12 } ]);
        label(xR + 4, BASE - 22, 'x', 0.5, 0.5, C.label, 24);
        label(c.ox + 18, yTop - 4, 'y', 0.5, 0.5, C.label, 24);

        g.lineStyle(1.5, hex(C.label), 0.7);
        for (let k = 1; k < DOMAIN[1]; k++)
        {
            const x = c.wx(k);
            g.lineBetween(x, BASE - 6, x, BASE + 6);
            label(x, BASE + 18, String(k), 0.5, 0.5, k === c.a ? C.gold : C.label);
        }
        for (let k = 1; k <= 4; k++)
        {
            g.lineBetween(c.ox - 6, wy(k), c.ox + 6, wy(k));
            label(c.ox - 14, wy(k), String(k), 1, 0.5);
        }

        g.lineStyle(2, hex(C.gold), 0.35);
        strokeDashed(g, [ { x: c.wx(c.a), y: BASE }, { x: c.wx(c.a), y: wy(4.4) } ], 8, 8);

        const gap = 0.08;
        c.ghostL = this.sample(c.x0, c.wx(c.a - gap), c.at);
        c.ghostR = this.sample(c.wx(c.a + gap), c.x1, c.at);
        c.ghost = this.add.graphics().setDepth(2.5);
        c.ghost.lineStyle(2.5, hex(C.dash), 0.85);
        strokeDashed(c.ghost, c.ghostL, 10, 8);
        strokeDashed(c.ghost, c.ghostR, 10, 8);

        const ax = c.wx(c.a);
        c.holes = c.open.map((y) =>
        {
            const h = this.add.graphics().setDepth(3.5);
            boil(this, h, (hg, r) =>
            {
                hg.fillStyle(hex(C.bg), 1);
                hg.fillCircle(ax, wy(y), 7);
                hg.lineStyle(2.5, hex(C.hole), 1);
                strokeLines(hg, wobblyCircle(ax, wy(y), 7, r));
            }, { seed: 7 + c.index });
            return h;
        });
        if (c.dot !== null)
        {
            const d = this.add.graphics().setDepth(3.5);
            d.fillStyle(hex(C.hole), 1);
            d.fillCircle(ax, wy(c.dot), 7);
            label(ax + 14, wy(c.dot) + 1, `f(${c.a})`, 0, 0.5, C.hole, 22).setDepth(3.5);
        }

        this.buildCard(c);
        this.buildLedges(c, rnd);
    }

    buildCard (c)
    {
        const cx = c.wx(c.a + 1.6);
        const cy = 96;
        const w = 250;
        const h = 96;
        const card = this.add.container(cx, cy).setDepth(7);

        const bg = this.add.graphics();
        boil(this, bg, (g, rnd) =>
        {
            g.fillStyle(hex(C.card), 0.92);
            g.fillPoints(wobblyRectPoints(-w / 2, -h / 2, w, h, rnd, 1.4).slice(0, -1), true);
            g.lineStyle(2.5, hex(C.ink), 1);
            strokeLines(g, wobblyRectPoints(-w / 2, -h / 2, w, h, rnd, 1.4));
        }, { seed: 60 + c.index, fps: 5 });

        const lim = this.add.text(0, 0, 'lim', { fontFamily: HAND, fontSize: '40px', color: C.title }).setOrigin(0, 0.5);
        const sub = this.add.text(0, 0, `x→${c.a}`, { fontFamily: HAND, fontSize: '20px', color: C.gold }).setOrigin(0.5, 0);
        const expr = this.add.text(0, 0, 'f(x) =', { fontFamily: HAND, fontSize: '40px', color: C.title }).setOrigin(0, 0.5);
        const ans = this.add.text(0, 0, '?', { fontFamily: HAND, fontSize: '40px', color: C.gold }).setOrigin(0, 0.5);

        const total = lim.width + 12 + expr.width + 10 + 60;
        let x = -total / 2;
        lim.setPosition(x, -10);
        sub.setPosition(x + lim.width / 2, 12);
        x += lim.width + 12;
        expr.setPosition(x, -10);
        ans.setPosition(x + expr.width + 10, -10);

        card.add([ bg, lim, sub, expr, ans ]);
        c.card = card;
        c.cardAnswer = ans;
    }

    buildLedges (c, rnd)
    {
        if (!this.ledgeGroup) { this.ledgeGroup = this.physics.add.staticGroup(); }
        const dists = c.ledgeDist || LEDGE_DIST;
        const edgeY = c.at(c.x0);

        c.ledges = c.answers.map((value, k) =>
        {
            const x = c.x0 + dists[k];
            const top = edgeY - LEDGE_RISE[k];
            const zone = this.add.zone(x, top + LEDGE_T / 2, LEDGE_W, LEDGE_T);
            this.ledgeGroup.add(zone);
            zone.body.checkCollision.down = false;
            zone.body.checkCollision.left = false;
            zone.body.checkCollision.right = false;

            const g = this.add.graphics({ x, y: top }).setDepth(4);
            const text = this.add.text(x, top + LEDGE_T + 3, value, {
                fontFamily: TITLE, fontSize: value.length > 1 ? '24px' : '30px', color: C.title
            }).setOrigin(0.5, 0).setDepth(4);

            const ledge = { cross: c, value, correct: value === c.correct, zone, g, text, x, top, broken: false, seed: Math.floor(rnd() * 1000) };
            zone.ledge = ledge;
            this.drawPlank(ledge, C.ink);
            return ledge;
        });
    }

    drawPlank (ledge, ink, fill = C.plank)
    {
        const g = ledge.g;
        const rnd = seeded(ledge.seed);
        g.clear();
        g.fillStyle(hex(fill), 1);
        g.fillPoints(wobblyRectPoints(-LEDGE_W / 2, 0, LEDGE_W, LEDGE_T, rnd, 0.8).slice(0, -1), true);
        g.lineStyle(2.2, hex(ink), 1);
        strokeLines(g, wobblyRectPoints(-LEDGE_W / 2, 0, LEDGE_W, LEDGE_T, rnd, 0.8));
    }

    onLedge (ledge)
    {
        if (!ledge || this.frozen || ledge.broken || ledge.cross.solved) { return; }
        if (ledge.correct) { this.solve(ledge); }
        else { this.wrong(ledge); }
    }

    wrong (ledge)
    {
        const c = ledge.cross;
        ledge.broken = true;
        ledge.zone.body.enable = false;
        this.mistakes++;

        // Take the ground away this very step, and no coyote or buffered jump off it
        const b = this.player.body;
        b.touching.down = false;
        b.blocked.down = false;
        this.player.sinceGround = Infinity;
        this.player.sinceJumpPress = Infinity;
        this.frozen = true;

        this.cameras.main.shake(180, 0.004);
        ledge.text.setColor(C.wrong);
        this.drawPlank(ledge, C.wrong);
        this.tweens.add({ targets: ledge.g, x: ledge.x + 3, duration: 40, yoyo: true, repeat: 2 });
        this.tweens.add({
            targets: [ ledge.g, ledge.text ], y: '+=420', angle: (ledge.seed % 2 ? 1 : -1) * 35, alpha: 0,
            duration: 900, delay: 120, ease: 'Quad.easeIn'
        });

        this.narrate([ c.hints[ledge.value] || 'Not that one. Try again.' ]);
    }

    solve (ledge)
    {
        const c = ledge.cross;
        c.solved = true;
        c.active = false;
        this.frozen = true;
        this.player.body.setVelocityX(0);

        ledge.text.setColor(C.gold);
        this.drawPlank(ledge, C.gold, '#4a3a20');
        c.cardAnswer.setText(c.correct).setFontSize(c.correct.length > 1 ? '34px' : '40px');
        this.tweens.add({ targets: c.cardAnswer, scale: { from: 1.5, to: 1 }, duration: 300, ease: 'Back.easeOut' });

        const pieces = c.removable
            ? [ [ c.x0, c.x1 ] ]
            : [ [ c.x0, c.wx(c.a) ], [ c.wx(c.a), c.x1 ] ];
        const pts = pieces.map(([ a, b ]) => this.sample(a, b - (b === c.wx(c.a) ? 0.01 : 0), c.at));

        const draw = this.add.graphics().setDepth(1.5);
        const pen = this.add.graphics().setDepth(3);
        this.tweens.addCounter({
            from: 0, to: 1, duration: 900, delay: 250, ease: 'Sine.easeInOut',
            onUpdate: (tw) =>
            {
                const upTo = c.x0 + (c.x1 - c.x0) * tw.getValue();
                draw.clear();
                pen.clear();
                pen.lineStyle(3, hex(C.goldLight), 1);
                pts.forEach((p) =>
                {
                    const part = p.filter((q) => q.x <= upTo);
                    if (part.length < 2) { return; }
                    this.fillUnder(draw, part);
                    strokeLines(pen, part);
                });
            },
            onComplete: () =>
            {
                pen.destroy();
                pieces.forEach(([ a, b ]) => this.floor.add(a, b, c.at));
                this.strokes = this.strokes.filter((st) => !c.cliffs.includes(st));
                pts.forEach((p) => this.strokes.push(p));
                if (pieces.length > 1) { this.strokes.push([ { x: c.wx(c.a), y: wy(c.right(c.a)) }, { x: c.wx(c.a), y: wy(c.left(c.a)) } ]); }
                c.ghost.setVisible(false);
                if (c.removable) { this.patchHoles(c); }

                c.ledges.forEach((l) =>
                {
                    l.zone.body.enable = false;
                    this.tweens.add({ targets: [ l.g, l.text ], alpha: 0, duration: 350 });
                });
                this.tweens.add({ targets: c.card, alpha: 0, duration: 600, delay: 2200 });
                this.frozen = false;
                this.narrate([ c.explain ]);
            }
        });
    }

    patchHoles (c)
    {
        c.holes.forEach((h) => h.destroy());
        const g = this.add.graphics().setDepth(3.5);
        const ax = c.wx(c.a);
        c.open.forEach((y) =>
        {
            g.fillStyle(hex(C.gold), 1);
            g.fillCircle(ax, wy(y), 7);
            g.lineStyle(2, hex(C.goldLight), 1);
            g.strokeCircle(ax, wy(y), 7);
        });
        this.tweens.add({ targets: g, alpha: { from: 0, to: 1 }, duration: 300 });
    }

    respawn ()
    {
        if (this.respawning) { return; }
        this.respawning = true;
        const cam = this.cameras.main;
        cam.fadeOut(200, 0, 0, 0);
        cam.once('camerafadeoutcomplete', () =>
        {
            const x = this.lanterns[this.checkpoint].x;
            const y = this.floor.at(x);
            this.player.body.reset(x, y - this.player.box.height / 2);
            this.player.sinceJumpPress = Infinity;
            this.floor.reset(this.player.body);

            this.crossings.forEach((c) => c.ledges.forEach((l) =>
            {
                if (!l.broken || c.solved) { return; }
                l.broken = false;
                l.zone.body.enable = true;
                this.tweens.killTweensOf([ l.g, l.text ]);
                l.g.setPosition(l.x, l.top).setAngle(0).setAlpha(1);
                l.text.setPosition(l.x, l.top + LEDGE_T + 3).setAngle(0).setAlpha(1).setColor(C.title);
                this.drawPlank(l, C.ink);
            }));

            cam.centerOn(this.player.box.x, H / 2);
            cam.fadeIn(250, 0, 0, 0);
            this.frozen = false;
            this.respawning = false;
        });
    }

    buildLanterns ()
    {
        this.lanterns.forEach((l) =>
        {
            const y = this.floor.at(l.x);
            const post = this.add.graphics().setDepth(2.6);
            post.lineStyle(3, hex(C.ink), 1);
            post.lineBetween(l.x, y, l.x, y - 70);
            post.lineBetween(l.x, y - 70, l.x + 16, y - 70);
            post.lineBetween(l.x + 16, y - 70, l.x + 16, y - 62);

            l.glow = this.add.circle(l.x + 16, y - 50, 22, hex(C.gold), 0).setDepth(2.6);
            l.bulb = this.add.graphics().setDepth(2.7);
            const draw = (lit) =>
            {
                l.bulb.clear();
                l.bulb.fillStyle(hex(lit ? C.gold : C.card), 1);
                l.bulb.fillRoundedRect(l.x + 8, y - 62, 16, 22, 4);
                l.bulb.lineStyle(2, hex(lit ? C.goldLight : C.ink), 1);
                l.bulb.strokeRoundedRect(l.x + 8, y - 62, 16, 22, 4);
            };
            l.draw = draw;
            draw(false);
        });
    }

    reachLantern (i)
    {
        this.checkpoint = Math.max(this.checkpoint, i);
        const l = this.lanterns[i];
        if (l.lit) { return; }
        l.lit = true;
        l.draw(true);
        l.glow.setAlpha(0.3);
        this.tweens.add({ targets: l.glow, scale: { from: 0.85, to: 1.2 }, alpha: { from: 0.32, to: 0.14 }, duration: 1200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }

    buildGate ()
    {
        const { x, y } = this.gate;
        const g = this.add.graphics().setDepth(2.4);
        const glow = this.add.circle(x, y - 170, 46, hex(C.gold), 0.18).setDepth(2.3);
        this.tweens.add({ targets: glow, scale: { from: 0.9, to: 1.25 }, alpha: { from: 0.22, to: 0.08 }, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

        boil(this, g, (gg, rnd) =>
        {
            [ -1, 1 ].forEach((s) =>
            {
                const px = x + s * 80;
                gg.fillStyle(hex('#1b1530'), 1);
                gg.fillRect(px - 22, y - 200, 44, 200);
                gg.lineStyle(3, hex(C.ink), 1);
                strokeLines(gg, wobblyRectPoints(px - 22, y - 200, 44, 200, rnd, 1.2));
                gg.lineStyle(1.5, hex(C.ink), 0.45);
                for (let yy = y - 170; yy < y; yy += 40) { gg.lineBetween(px - 22, yy, px + 22, yy); }
            });
            gg.fillStyle(hex('#1b1530'), 1);
            gg.fillRect(x - 118, y - 232, 236, 36);
            gg.lineStyle(3, hex(C.ink), 1);
            strokeLines(gg, wobblyRectPoints(x - 118, y - 232, 236, 36, rnd, 1.2));

            gg.fillStyle(hex(C.card), 1);
            gg.fillCircle(x, y - 170, 30);
            gg.lineStyle(2.5, hex(C.gold), 1);
            [ 28, 19, 10 ].forEach((r, i) =>
            {
                gg.beginPath();
                gg.arc(x, y - 170, r, deg(30 + i * 110), deg(330 + i * 110));
                gg.strokePath();
            });
        }, { seed: 77, fps: 5 });
    }

    buildHUD ()
    {
        this.ui = papyrusLayer(this, { theme: 'cave' });
        handButton(this.ui, '←', { x: 24, y: 18, onClick: () => this.back() });
        this.caption = sketchDialogue(this.ui, { caption: true, x: 190, y: 588, width: 900 });

        const name = this.add.text(104, 30, 'Limit Labyrinth · I', { fontFamily: TITLE, fontSize: '28px', color: C.label })
            .setScrollFactor(0).setDepth(50);

        const px = name.x + name.width + 34;
        this.progressG = this.add.graphics().setScrollFactor(0).setDepth(50);
        boil(this, this.progressG, (g, rnd) =>
        {
            this.crossings.forEach((c, i) =>
            {
                const x = px + i * 34;
                const y = 47;
                if (c.solved)
                {
                    g.fillStyle(hex(C.gold), 1);
                    g.fillCircle(x, y, 11);
                }
                g.lineStyle(2.5, hex(c.solved ? C.goldLight : C.ink), 1);
                strokeLines(g, wobblyCircle(x, y, 11, rnd));
            });
        }, { seed: 90 });
    }

    showTitle ()
    {
        const eyebrow = this.add.text(W / 2, 250, 'Limit Labyrinth · I', { fontFamily: TITLE, fontSize: '30px', color: C.dash }).setOrigin(0.5);
        const title = this.add.text(W / 2, 310, 'Mind the Gap', { fontFamily: '"Indie Flower", cursive', fontSize: '72px', color: C.title }).setOrigin(0.5);
        const under = this.add.graphics();
        const rnd = seeded(12);
        markerLine(under, W / 2 - title.width / 2, 352, title.width, rnd, C.gold, { thick: 7, rise: -3 });
        const parts = [ eyebrow, title, under ];
        parts.forEach((p) => p.setScrollFactor(0).setDepth(40));
        this.tweens.add({ targets: parts, alpha: 0, duration: 700, delay: 2200, onComplete: () => parts.forEach((p) => p.destroy()) });
    }

    narrate (lines)
    {
        if (this.narration) { this.narration.remove(false); }
        let i = 0;
        const next = () =>
        {
            if (i >= lines.length) { this.caption.hide(); this.narration = null; return; }
            const line = lines[i++];
            this.caption.say(line);
            this.narration = this.time.delayedCall(1800 + line.length * 55, next);
        };
        next();
    }

    trigger (x, fn)
    {
        this.triggers.push({ x, fn, done: false });
    }

    finish ()
    {
        if (this.complete) { return; }
        this.complete = true;
        this.frozen = true;
        this.caption.hide();
        if (this.narration) { this.narration.remove(false); }

        const slips = this.mistakes === 0 ? 'Not a single wrong ledge.' : `Wrong ledges: ${this.mistakes}`;
        this.modal = sketchModal(this.ui, {
            title: 'Gaps crossed!',
            body: `You read three limits off the graph.\n${slips}`,
            button: 'Back to the map',
            onClose: () => this.back(1)
        });
        this.modal.open();
    }

    back (advance = 0)
    {
        if (this.leaving) { return; }
        this.leaving = true;
        this.cameras.main.fadeOut(250, 0, 0, 0);
        this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('StoryMap', { at: this.mapIndex + advance }));
    }

    update (time, delta)
    {
        if (!this.player) { return; }

        const input = readControls(this);
        this.player.update(delta, this.frozen ? { left: false, right: false, walk: false, jump: false } : input);

        const px = this.player.box.x;
        this.triggers.forEach((t) => { if (!t.done && px >= t.x) { t.done = true; t.fn(); } });

        if (this.player.box.y > H + 120) { this.respawn(); }
        if (!this.complete && px >= this.gate.x - 10) { this.finish(); }

        this.drawSparks(time);
    }

    drawSparks (time)
    {
        const g = this.sparkG;
        g.clear();
        this.crossings.forEach((c) =>
        {
            if (!c.active) { return; }
            const u = (time % 2200) / 2200;
            const e = 1 - (1 - u) ** 2;
            const fade = u < 0.1 ? u / 0.1 : u > 0.85 ? (1 - u) / 0.15 : 1;
            [ [ c.ghostL, 1 ], [ c.ghostR, -1 ] ].forEach(([ pts, dir ]) =>
            {
                const i = Math.min(pts.length - 1, Math.floor(e * (pts.length - 1)));
                const p = dir === 1 ? pts[i] : pts[pts.length - 1 - i];
                g.fillStyle(hex(C.gold), 0.25 * fade);
                g.fillCircle(p.x, p.y, 10);
                g.fillStyle(hex(C.goldLight), 0.95 * fade);
                g.fillCircle(p.x, p.y, 4);
            });
        });
    }
}
