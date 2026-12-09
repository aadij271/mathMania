// Limit Labyrinth I ('Closing In'): a top-down maze along one path made of function graphs.
// In each of five chambers the path goes dark before x = a, and the player must pick
// the point the path is heading for. Holds the level's game logic and all its text.

// Phaser Editor compiles LimitLabyrinth1.scene (made by tools/gen-ll1-scene.mjs) into editorCreate();
// only the code between START-USER-CODE and END-USER-CODE is hand-written.

// Chamber hints are keyed by the value picked (the y of the point).
const TEXT = {
    start: 'Walk right along the path. Arrow keys or WASD to move, Shift to walk slowly.',
    chambers: [
        {
            banner: 'Chamber 1. Follow the path toward x = 4. It goes dark before it gets there; the stations you pass mark points on it.',
            hints: {
                2: 'Too low. At x = 3.5 the path was already at 2.75, and still rising. It is not heading for (4, 2).',
                4: 'Too high. At x = 3.9 the path was at 2.95. Check the table: it is nowhere near 4.'
            },
            explain: 'As x gets close to 4, f(x) = x/2 + 1 gets close to 3. The path is heading for (4, 3).',
            after: 'Chamber 1 solved. Follow the path on to the next chamber.'
        },
        {
            banner: 'Chamber 2. The path bends and goes dark early, so you cannot read it by eye. Watch the table as x closes in on 8.',
            hints: {
                4: 'Too low. By x = 7.9 the table is already at 4.85 and still climbing.',
                6: 'Too high. The last rows of the table creep toward 5 (4.85, then 4.985), not 6.'
            },
            explain: 'The table creeps up on 5. The path is heading for (8, 5).',
            after: 'Chamber 2 solved. Follow the path on.'
        },
        {
            banner: 'Chamber 3. All you get is the formula, f(x) = √(6x − 23). Nothing breaks it, so plug in x = 12.',
            hints: {
                6: 'Not (12, 6). Plug x = 12 into √(6x − 23): that is √49.',
                8: 'Not (12, 8). Plug x = 12 into √(6x − 23): that is √49.'
            },
            explain: 'No breaks, so the limit is f(12) = √49 = 7. The path is heading for (12, 7).',
            after: 'Chamber 3 solved. Follow the path on.'
        },
        {
            banner: 'Chamber 4. The path turns downhill toward x = 16. Watch the table: which value is it closing in on?',
            hints: {
                2: 'Too low. The table falls 4, 3.5, 3.2, 3.1: it is closing in on 3, not 2.',
                4: 'Too high. The path is going downhill: by x = 15.9 it was already down to 3.1.'
            },
            explain: 'As x gets close to 16, f(x) = 19 − x gets close to 3. The path is heading for (16, 3).',
            after: 'Chamber 4 solved. One more chamber to the way out.'
        },
        {
            banner: 'Chamber 5. All you get is the formula, f(x) = x − 13. Plug in x = 20 to find the way out.',
            hints: {
                6: 'Not (20, 6). Plug x = 20 into x − 13: that is 20 − 13.',
                8: 'Not (20, 8). Plug x = 20 into x − 13: that is 20 − 13.'
            },
            explain: 'No breaks, so the limit is f(20) = 20 − 13 = 7. The path is heading for (20, 7).',
            after: 'The gate is open. Walk through it.'
        }
    ]
};

const INTRO = [
    'The Limit Labyrinth. Its corridors are the graphs of functions.',
    'A limit asks where a path is heading, not where it is.'
];

const fmt = (v) => String(+v.toFixed(3));

/* START OF COMPILED CODE */

import Room from "../maze/Room.js";
import Gate from "../maze/Gate.js";
import CurveCorridor from "../maze/CurveCorridor.js";
import Lantern from "../maze/Lantern.js";
/* START-USER-IMPORTS */
import * as Phaser from 'phaser';
import { MazePlayer, readControls } from '../characters/MazePlayer';
import { PathMaze } from '../world/pathMaze';
import { layoutFromObjects, checkClearances, plane, WORLD, DARK_PAST } from '../world/ll1Layout';
import { hex, strokeLines, strokeDashed, fadeTo, HAND, TITLE } from '../ui/sketch';
import {
    C, limitCard, lightLantern, drawGate, showTitle, progressCircles, narrate,
    stationMarker, planeRulers, objectiveBanner
} from '../ui/labyrinth';
import { drawMaze, drawCurves, drawDark, makeWallLantern } from '../maze/mazeRender';
import { papyrusLayer, sketchDialogue, sketchModal, handButton } from '../ui/papyrus/papyrus';
/* END-USER-IMPORTS */

export default class LimitLabyrinth1 extends Phaser.Scene {

	constructor() {
		super("LimitLabyrinth1");

		/* START-USER-CTR-CODE */
		/* END-USER-CTR-CODE */
	}

	/** @returns {void} */
	editorCreate() {

		// start
		const start = new Room(this, 150, 925);
		this.add.existing(start);
		start.tag = "start";
		start.radius = 28;

		// gate
		const gate = new Gate(this, 2280, 220);
		this.add.existing(gate);
		gate.tag = "gate";

		// c0Path
		const c0Path = new CurveCorridor(this, 200, 1000);
		this.add.existing(c0Path);
		c0Path.tag = "c0.path";
		c0Path.fn = "c0";
		c0Path.xFrom = -0.5;
		c0Path.xTo = 4;
		c0Path.radius = 28;

		// c1Path
		const c1Path = new CurveCorridor(this, 200, 1000);
		this.add.existing(c1Path);
		c1Path.tag = "c1.path";
		c1Path.fn = "c1";
		c1Path.xFrom = 4;
		c1Path.xTo = 8;
		c1Path.radius = 28;

		// c2Path
		const c2Path = new CurveCorridor(this, 200, 1000);
		this.add.existing(c2Path);
		c2Path.tag = "c2.path";
		c2Path.fn = "c2";
		c2Path.xFrom = 8;
		c2Path.xTo = 12;
		c2Path.radius = 28;

		// c3Path
		const c3Path = new CurveCorridor(this, 200, 1000);
		this.add.existing(c3Path);
		c3Path.tag = "c3.path";
		c3Path.fn = "c3";
		c3Path.xFrom = 12;
		c3Path.xTo = 16;
		c3Path.radius = 28;

		// c4Path
		const c4Path = new CurveCorridor(this, 200, 1000);
		this.add.existing(c4Path);
		c4Path.tag = "c4.path";
		c4Path.fn = "c4";
		c4Path.xFrom = 16;
		c4Path.xTo = 20;
		c4Path.radius = 28;

		// exit
		const exit = new CurveCorridor(this, 200, 1000);
		this.add.existing(exit);
		exit.tag = "exit";
		exit.fn = "c4";
		exit.xFrom = 20;
		exit.xTo = 20.8;
		exit.radius = 28;

		// lantern0
		const lantern0 = new Lantern(this, 210, 895);
		this.add.existing(lantern0);
		lantern0.tag = "lantern0";

		// lantern1
		const lantern1 = new Lantern(this, 640, 716);
		this.add.existing(lantern1);
		lantern1.tag = "lantern1";

		// lantern2
		const lantern2 = new Lantern(this, 1040, 476.55);
		this.add.existing(lantern2);
		lantern2.tag = "lantern2";

		// lantern3
		const lantern3 = new Lantern(this, 1440, 340);
		this.add.existing(lantern3);
		lantern3.tag = "lantern3";

		// lantern4
		const lantern4 = new Lantern(this, 1840, 660);
		this.add.existing(lantern4);
		lantern4.tag = "lantern4";

		this.events.emit("scene-awake");
	}

	/* START-USER-CODE */

    create (data = {})
    {
        this.mapIndex = data.at || 0;
        this.leaving = false;
        this.frozen = false;
        this.complete = false;
        this.mistakes = 0;
        this.narration = null;
        this.modal = null;
        this.choosing = null;

        this.editorCreate();
        const pieces = this.children.list.filter((o) => o.kind);
        pieces.forEach((o) => o.setVisible(false));
        this.L = layoutFromObjects(pieces);

        const cam = this.cameras.main;
        cam.setBackgroundColor('#07050f');
        cam.fadeIn(300, 0, 0, 0);
        cam.setBounds(0, 0, WORLD.w, WORLD.h);
        this.physics.world.setBounds(0, 0, WORLD.w, WORLD.h);

        // `offsets` are the table's rows (x = a - offset); `rows` counts how many the mage has earned
        this.chambers = this.L.chambers.map((c) => ({ ...c, offsets: c.rows || [], rows: 0, solved: false, active: false }));
        this.lanterns = [ ...this.L.lanterns ];
        this.gate = this.L.gate;

        if (import.meta.env && import.meta.env.DEV)
        {
            const bad = checkClearances(this.L.pieces);
            if (bad.length) { console.warn('[LimitLabyrinth1] corridors too close together:', bad); }
            window.__ll1 = this;
        }

        // The seals at x = a are PathMaze barriers, not gaps in the floor, so the path always looks whole.
        this.maze = new PathMaze(this);
        this.L.pieces.forEach((p) => this.maze.add(p.pts, p.r));
        drawMaze(this, this.maze.pieces, { plane, w: WORLD.w, h: WORLD.h });
        drawCurves(this, this.L.curves);

        this.sparkG = this.add.graphics().setDepth(6);
        this.chambers.forEach((c) => this.buildChamber(c));
        this.lanterns = this.lanterns.map((l) => makeWallLantern(this, l.x, l.y));
        drawGate(this, this.gate.x, this.gate.y);

        const start = this.L.start;
        this.player = new MazePlayer(this, start.x, start.y);
        this.maze.attach(this.player.body);
        cam.startFollow(this.player.box, true, 0.1, 0.1);

        this.buildHUD();
        showTitle(this, 'Limit Labyrinth · I', 'Closing In');
        this.banner.say(TEXT.start);
        this.time.delayedCall(2600, () => narrate(this, INTRO));

        const keys = this.input.keyboard;
        keys.on('keydown-ESC', () => this.back());
        keys.on('keydown-ENTER', () => { if (this.modal && this.modal.isOpen()) { this.modal.close(); } });
        [ 'ONE', 'TWO', 'THREE' ].forEach((k, i) => keys.on(`keydown-${k}`, () =>
        {
            const c = this.choosing;
            if (c && c.choice.buttons[i] && !c.choice.buttons[i].disabled) { this.choose(c, i); }
        }));
    }

    label (x, y, text, { ox = 0.5, oy = 0.5, color = C.label, size = 20, depth = 2, font = HAND } = {})
    {
        return this.add.text(x, y, text, { fontFamily: font, fontSize: `${size}px`, color }).setOrigin(ox, oy).setDepth(depth);
    }

    buildChamber (c)
    {
        const i = c.index;
        const t = plane.point(c.a - 2, c.f(c.a - 2) + 1.45);
        this.label(t.x, t.y, `Chamber ${i + 1} · ${c.name}`, { size: 22, color: C.dash, font: TITLE, depth: 4.6 });

        c.dark = drawDark(this, c.darkPts, { key: `ll1-dark-c${i}` });
        c.barrier = this.maze.addBarrier(c.seal.x, c.seal.y);

        const g = this.add.graphics().setDepth(4.2);
        const lo = plane.wy(Math.min(...c.answers) - 1.2);
        const hi = plane.wy(Math.max(...c.answers) + 1.2);
        g.lineStyle(2, hex(C.gold), 0.3);
        strokeDashed(g, [ { x: c.seal.x, y: lo }, { x: c.seal.x, y: hi } ], 8, 8);
        this.label(c.seal.x, hi - 16, `x = ${c.a}`, { size: 20, color: C.dash, depth: 4.6 });

        c.stationViews = c.stations.map((s) => stationMarker(this, {
            x: s.x, y: s.y, label: s.d >= 0.5 ? `(${fmt(s.u)}, ${fmt(s.v)})` : ''
        }));
        this.buildLens(c);
    }

    buildLens (c)
    {
        const { card, ans } = limitCard(this, { x: 195, y: 152, a: c.a, seed: 60 + c.index, fixed: true, depth: 50 });
        const panel = this.add.graphics().setScrollFactor(0).setDepth(49);
        const ph = c.table ? 200 : 60;
        panel.fillStyle(hex(C.card), 0.92);
        panel.fillRoundedRect(60, 208, 270, ph, 8);
        panel.lineStyle(2, hex(C.ink), 1);
        panel.strokeRoundedRect(60, 208, 270, ph, 8);
        const style = { fontFamily: HAND, fontSize: '22px', color: C.label, lineSpacing: 4 };
        const read = this.add.text(73, 216, '', style).setScrollFactor(0).setDepth(50);
        const table = this.add.text(73, 284, '', style).setScrollFactor(0).setDepth(50);
        const formula = c.table
            ? null
            : this.add.text(73, 220, `f(x) = ${c.formula}`, { ...style, fontSize: '28px', color: C.title }).setScrollFactor(0).setDepth(50);
        c.lens = { card, ans, read, table, formula, all: [ panel, card, read, table, formula ].filter(Boolean) };
        c.lens.all.forEach((o) => o.setVisible(false));
    }

    activate (c)
    {
        if (c.solved || c.active) { return; }
        this.chambers.forEach((o) => { if (o !== c) { o.lens.all.forEach((v) => v.setVisible(false)); } });
        c.active = true;
        c.lens.all.forEach((o) => o.setVisible(true));
        this.banner.say(TEXT.chambers[c.index].banner);
    }

    updateLens (c, px)
    {
        const x = plane.toU(px);
        c.stationViews.forEach((s) => { if (px >= s.x) { s.light(); } });
        if (!c.table) { return; }
        const l = c.lens;
        l.read.setText(x >= c.from ? `x = ${Math.min(x, c.a).toFixed(3)}\nf(x) = ${fmt(c.f(Math.min(x, c.a - 0.001)))}` : '');
        c.offsets.forEach((d, i) => { if (x >= c.a - d) { c.rows = Math.max(c.rows, i + 1); } });
        l.table.setText(c.offsets.map((d, i) => (i < c.rows ? `x = ${fmt(c.a - d)}   f = ${fmt(c.f(c.a - d))}` : '·  ·  ·')).join('\n'));
    }

    // Three points on the line x = a, as buttons. They aren't drawn in the maze: where the dark
    // corridor ends would give the answer away.
    openChoice (c)
    {
        if (this.choosing === c) { return; }
        this.choosing = c;
        if (!c.choice)
        {
            const n = c.answers.length;
            const buttons = c.answers.map((v, k) => handButton(this.ui, `${k + 1}  (${c.a}, ${v})`, {
                x: 640 - n * 95 + k * 190, y: 500, onClick: () => this.choose(c, k)
            }));
            c.choice = { buttons };
        }
        c.choice.buttons.forEach((b) => { b.style.display = ''; });
        this.banner.say(`You have reached x = ${c.a}. Which point is the path heading for? Pick one (or press 1, 2, 3).`);
    }

    closeChoice (c)
    {
        if (this.choosing !== c) { return; }
        this.choosing = null;
        if (c.choice) { c.choice.buttons.forEach((b) => { b.style.display = 'none'; }); }
        if (!c.solved) { this.banner.say(TEXT.chambers[c.index].banner); }
    }

    choose (c, k)
    {
        if (c.solved || this.frozen) { return; }
        const v = c.answers[k];
        if (v === c.correct) { this.solve(c); return; }
        const b = c.choice.buttons[k];
        b.disabled = true;
        b.style.textDecoration = 'line-through';
        b.style.opacity = '0.4';
        this.mistakes++;
        this.cameras.main.shake(180, 0.004);
        narrate(this, [ TEXT.chambers[c.index].hints[v] || 'Not that one. Try again.' ]);
    }

    solve (c)
    {
        c.solved = true;
        this.frozen = true;
        this.player.body.setVelocity(0, 0);
        this.choosing = null;
        c.choice.buttons.forEach((b) => b.remove());

        const answer = String(c.correct);
        c.lens.ans.setText(answer).setFontSize(answer.length > 2 ? '30px' : '40px');
        this.tweens.add({ targets: c.lens.ans, scale: { from: 1.5, to: 1 }, duration: 300, ease: 'Back.easeOut' });

        const pts = c.revealPts;
        const lens = [ 0 ];
        for (let i = 1; i < pts.length; i++) { lens.push(lens[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y)); }
        const total = lens[lens.length - 1];
        const pen = this.add.graphics().setDepth(4.5);
        this.tweens.addCounter({
            from: 0, to: 1, duration: 1000, delay: 150, ease: 'Sine.easeInOut',
            onUpdate: (tw) =>
            {
                const upTo = total * tw.getValue();
                const part = pts.filter((p, i) => lens[i] <= upTo);
                pen.clear();
                pen.lineStyle(4, hex(C.goldLight), 1);
                if (part.length > 1) { strokeLines(pen, part); }
            },
            onComplete: () =>
            {
                const dot = this.add.graphics().setDepth(4.8);
                dot.fillStyle(hex(C.gold), 1);
                dot.fillCircle(c.seal.x, c.seal.y, 7);
                dot.lineStyle(2, hex(C.ink), 1);
                dot.strokeCircle(c.seal.x, c.seal.y, 7);
                this.label(c.seal.x, c.seal.y - 14, `(${c.a}, ${c.correct})`, { size: 24, color: C.gold, font: TITLE, oy: 1, depth: 4.8 });

                this.tweens.add({ targets: c.dark, alpha: 0, duration: 700, onComplete: () => c.dark.setVisible(false) });
                this.tweens.add({ targets: pen, alpha: 0, duration: 900, delay: 400 });
                this.maze.removeBarrier(c.barrier);
                this.frozen = false;
                c.active = false;
                narrate(this, [ TEXT.chambers[c.index].explain ]);
                this.banner.say(TEXT.chambers[c.index].after);
                this.tweens.add({ targets: c.lens.all, alpha: 0, duration: 600, delay: 2400 });
            }
        });
    }

    buildHUD ()
    {
        this.ui = papyrusLayer(this, { theme: 'cave' });
        handButton(this.ui, '←', { x: 24, y: 18, onClick: () => this.back() });
        this.banner = objectiveBanner(this.ui);
        this.caption = sketchDialogue(this.ui, { x: 190, y: 588, width: 900 });
        this.rulers = planeRulers(this, plane);

        progressCircles(this, 1096, 47, this.chambers.length, (i) => this.chambers[i].solved);
    }

    finish ()
    {
        if (this.complete) { return; }
        this.complete = true;
        this.frozen = true;
        this.caption.hide();
        this.banner.hide();
        if (this.narration) { this.narration.remove(false); }

        const slips = this.mistakes === 0 ? 'Not a single wrong pick.' : `Wrong picks: ${this.mistakes}`;
        this.modal = sketchModal(this.ui, {
            title: 'Paths found!',
            body: `You followed five paths to their limits.\n${slips}`,
            button: 'Back to the map',
            onClose: () => this.back(1)
        });
        this.modal.open();
    }

    back (advance = 0) { fadeTo(this, 'StoryMap', { at: this.mapIndex + advance }); }

    update (time, delta)
    {
        if (!this.player) { return; }

        const input = readControls(this);
        const still = { left: false, right: false, up: false, down: false, walk: false };
        this.player.update(delta, this.frozen ? still : input);

        const px = this.player.box.x;
        const py = this.player.body.center.y;
        const u = plane.toU(px);
        const near = (p, r) => Math.hypot(px - p.x, py - p.y) < r;

        const dark = this.chambers.some((c) => !c.solved && u >= c.darkFrom && u <= c.a + DARK_PAST && near(plane.point(u, c.f(Math.min(u, c.a))), 90));
        this.rulers.hideV(dark);
        this.rulers.update(px, py);

        this.lanterns.forEach((l) => { if (near(l, 34)) { lightLantern(this, l); } });

        this.chambers.forEach((c) =>
        {
            const prev = this.chambers[c.index - 1];
            const ready = !prev || (prev.solved && !prev.active);
            if (!c.active && !c.solved && ready && near(c.begin, 45)) { this.activate(c); }
            if (!c.active || c.solved) { return; }
            this.updateLens(c, px);
            if (near(c.seal, 44)) { this.openChoice(c); }
            else { this.closeChoice(c); }
        });

        const last = this.chambers[this.chambers.length - 1];
        if (!this.complete && last.solved && near(this.gate, 34)) { this.finish(); }

        this.drawSparks(time);
    }

    drawSparks (time)
    {
        const g = this.sparkG;
        g.clear();
        this.chambers.forEach((c) =>
        {
            if (!c.active) { return; }
            const pts = c.pathPts.filter((p) => p.u >= c.from && p.u <= c.darkFrom);
            if (pts.length < 2) { return; }
            const t = (time % 2200) / 2200;
            const fade = t < 0.1 ? t / 0.1 : t > 0.85 ? (1 - t) / 0.15 : 1;
            const p = pts[Math.min(pts.length - 1, Math.floor(t * pts.length))];
            g.fillStyle(hex(C.gold), 0.25 * fade);
            g.fillCircle(p.x, p.y, 10);
            g.fillStyle(hex(C.goldLight), 0.95 * fade);
            g.fillCircle(p.x, p.y, 4);
        });
    }

	/* END-USER-CODE */
}

/* END OF COMPILED CODE */
