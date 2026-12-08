import { Scene } from 'phaser';
import { hex, deg, makeSheetTexture, strokeLines, strokeDashed, seeded, wobblyCircle, boil, DESK, TITLE } from '../ui/sketch';
import { papyrusLayer, handButton } from '../ui/papyrus/papyrus';

const W = 1280;
const H = 720;

// Change `count` to give a group more or fewer sublevels.
// `scenes` lists the scene key each sublevel opens, in order; circles without one aren't playable yet.
const GROUPS = [
    { name: 'Limit Labyrinth', count: 4, scenes: [ 'LimitLabyrinth1' ] },
    { name: 'Derivative Dungeon', count: 4 },
    { name: 'Integration Incline', count: 4 },
    { name: 'Differential Equation Depths', count: 4 },
    { name: 'Parametric Pits', count: 4 },
    { name: 'Polar Passage', count: 4 },
    { name: 'Series Sanctum', count: 4 }
];

const PROLOGUE = { name: 'Prologue', scene: 'Prologue' };

const START = 300;
const PROLOGUE_GAP = 200;
const STEP = 150;
const GROUP_GAP = 220;

const C = {
    bg: '#17122a', minor: '#251d40', major: '#34295a',
    margin: '#6b52c9',
    trailEdge: '#4a3c78', trailFill: '#2a2150', trailDash: '#8f74e6',
    node: '#17122a', nodeStroke: '#c7b2ff', ring: '#b79cff',
    label: '#cfc4f2', bracket: '#8f74e6',
    gold: '#f0c33c', goldLight: '#ffe28a'
};

const pathY = (x) => 370 + 115 * Math.sin(x / 260) + 42 * Math.sin(x / 105 + 1.3);

export class StoryMap extends Scene
{
    constructor ()
    {
        super('StoryMap');
    }

    create (data = {})
    {
        const rnd = seeded(31);
        const cam = this.cameras.main;
        cam.fadeIn(300, 0, 0, 0);
        cam.setBackgroundColor(DESK);
        this.leaving = false;
        this.dragging = false;

        this.nodes = [ { g: -1, j: 0, x: START, y: pathY(START), boss: false, gold: true, scene: PROLOGUE.scene } ];
        GROUPS.forEach((grp, g) =>
        {
            const groupStart = START + PROLOGUE_GAP + GROUPS.slice(0, g).reduce((sum, p) => sum + (p.count - 1) * STEP + GROUP_GAP, 0);
            for (let j = 0; j < grp.count; j++)
            {
                const x = groupStart + j * STEP;
                const scene = grp.scenes && grp.scenes[j];
                this.nodes.push({ g, j, x, y: pathY(x), boss: j === grp.count - 1, scene });
            }
        });
        const last = this.nodes[this.nodes.length - 1];
        this.worldW = last.x + 340;
        cam.setBounds(0, 0, this.worldW, H);

        // 1300 is a multiple of the grid, so the paper and its torn edges tile cleanly
        makeSheetTexture(this, 'paper-map', { bg: C.bg, minor: C.minor, major: C.major }, 1300, H, { tile: true, seed: 31 });
        this.add.tileSprite(0, 0, this.worldW, H, 'paper-map').setOrigin(0, 0);
        this.add.rectangle(120, 20, 2, H - 40, hex(C.margin), 0.7).setOrigin(0, 0);

        this.drawTrail();
        this.drawGroups(rnd);
        this.drawNodes();
        this.makeBackButton();

        this.sel = 0;
        this.glow = this.add.circle(0, 0, 40, hex(C.ring), 0.22).setDepth(5);
        this.ring = this.add.graphics().setDepth(5);
        boil(this, this.ring, (g, rnd) =>
        {
            g.lineStyle(3, hex(C.ring), 1);
            strokeLines(g, wobblyCircle(0, 0, 33, rnd));
            g.lineStyle(1.5, hex(C.ring), 0.5);
            strokeLines(g, wobblyCircle(0, 0, 35, rnd));
        }, { seed: 8 });
        this.tweens.add({ targets: this.glow, scale: { from: 0.85, to: 1.15 }, alpha: { from: 0.3, to: 0.12 }, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        this.select(data.at || 0, false);

        const keys = this.input.keyboard;
        keys.on('keydown-RIGHT', () => this.select(this.sel + 1));
        keys.on('keydown-LEFT', () => this.select(this.sel - 1));
        keys.on('keydown-ENTER', () => this.enter(this.sel));
        keys.on('keydown-SPACE', () => this.enter(this.sel));
        keys.on('keydown-ESC', () => this.back());

        this.input.on('pointerdown', (p, over) =>
        {
            this.dragging = over.length === 0;
            if (this.dragging) { this.tweens.killTweensOf(cam); }
        });
        this.input.on('pointerup', () => { this.dragging = false; });
        this.input.on('pointermove', (p) =>
        {
            if (this.dragging && p.isDown) { cam.scrollX += p.prevPosition.x - p.x; }
        });
        this.input.on('wheel', (p, over, dx, dy) =>
        {
            this.tweens.killTweensOf(cam);
            cam.scrollX += dx + dy;
        });
    }

    drawTrail ()
    {
        const pts = [];
        for (let x = 130; x <= this.worldW - 130; x += 6) { pts.push({ x, y: pathY(x) }); }

        const g = this.add.graphics();
        g.lineStyle(42, hex(C.trailEdge), 1);
        strokeLines(g, pts);
        g.lineStyle(35, hex(C.trailFill), 1);
        strokeLines(g, pts);
        g.lineStyle(2.5, hex(C.trailDash), 0.85);
        strokeDashed(g, pts, 12, 10);

        for (let i = 1; i < this.nodes.length; i++)
        {
            const a = this.nodes[i - 1];
            const b = this.nodes[i];
            if (a.g === b.g) { continue; }
            const x = (a.x + b.x) / 2;
            const y = pathY(x);
            const slope = (pathY(x + 3) - pathY(x - 3)) / 6;
            const len = Math.hypot(1, slope);
            const nx = -slope / len;
            const ny = 1 / len;
            g.lineStyle(3, hex(C.nodeStroke), 0.9);
            g.lineBetween(x - nx * 24, y - ny * 24, x + nx * 24, y + ny * 24);
        }
    }

    drawGroups (rnd)
    {
        GROUPS.forEach((grp, g) =>
        {
            const members = this.nodes.filter((n) => n.g === g);
            const x0 = members[0].x - 30;
            const x1 = members[members.length - 1].x + 30;
            const cx = (x0 + x1) / 2;

            const br = this.add.graphics();
            br.lineStyle(2.5, hex(C.bracket), 0.9);
            strokeLines(br, [
                { x: x0, y: 604 + (rnd() - 0.5) * 2 }, { x: x0 + (rnd() - 0.5) * 2, y: 618 },
                { x: (x0 + x1) / 2, y: 619 + (rnd() - 0.5) * 2 },
                { x: x1 + (rnd() - 0.5) * 2, y: 618 }, { x: x1, y: 604 + (rnd() - 0.5) * 2 }
            ]);

            this.add.text(cx, 660, grp.name, {
                fontFamily: TITLE, fontSize: '38px', color: C.label
            }).setOrigin(0.5).setRotation(deg((rnd() - 0.5) * 3));
        });

        this.add.text(START, 660, PROLOGUE.name, {
            fontFamily: TITLE, fontSize: '30px', color: C.gold
        }).setOrigin(0.5).setRotation(deg(-1.5));
    }

    drawNodes ()
    {
        this.nodes.filter((n) => n.gold).forEach((n) =>
        {
            const glow = this.add.circle(n.x, n.y, 26, hex(C.gold), 0.25).setDepth(1);
            this.tweens.add({ targets: glow, scale: { from: 0.9, to: 1.35 }, alpha: { from: 0.3, to: 0.05 }, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        });

        const g = this.add.graphics().setDepth(2);
        boil(this, g, (gg, rnd) =>
        {
            this.nodes.forEach((n) =>
            {
                if (n.gold)
                {
                    gg.fillStyle(hex(C.gold), 1);
                    gg.fillCircle(n.x, n.y, 16);
                    gg.lineStyle(3, hex(C.goldLight), 1);
                    strokeLines(gg, wobblyCircle(n.x, n.y, 16, rnd));
                    return;
                }
                const r = n.boss ? 26 : 21;
                gg.fillStyle(hex(C.node), 1);
                gg.fillCircle(n.x, n.y, r);
                gg.lineStyle(3, hex(C.nodeStroke), 1);
                strokeLines(gg, wobblyCircle(n.x, n.y, r, rnd));

                if (n.boss)
                {
                    gg.lineStyle(2, hex(C.trailDash), 0.9);
                    strokeLines(gg, wobblyCircle(n.x, n.y, r + 7, rnd));
                }
            });
        }, { seed: 31 });

        this.nodes.forEach((n, i) =>
        {
            const hit = this.add.zone(n.x, n.y, 70, 70).setInteractive({ useHandCursor: true });
            hit.on('pointerdown', () => (i === this.sel ? this.enter(i) : this.select(i)));
        });
    }

    makeBackButton ()
    {
        const ui = papyrusLayer(this, { theme: 'cave' });
        handButton(ui, '←', { x: 168, y: 40, onClick: () => this.back() });
    }

    select (i, animate = true)
    {
        this.sel = Math.max(0, Math.min(this.nodes.length - 1, i));
        const n = this.nodes[this.sel];
        this.ring.setPosition(n.x, n.y);
        this.glow.setPosition(n.x, n.y);

        const cam = this.cameras.main;
        const target = Math.max(0, Math.min(this.worldW - W, n.x - W / 2));
        this.tweens.killTweensOf(cam);
        if (animate)
        {
            this.tweens.add({ targets: cam, scrollX: target, duration: 380, ease: 'Sine.easeOut' });
        }
        else
        {
            cam.scrollX = target;
        }
    }

    enter (i)
    {
        if (this.leaving) { return; }
        const n = this.nodes[i];
        if (!n.scene || !this.scene.get(n.scene))
        {
            this.tweens.killTweensOf(this.ring);
            this.ring.setPosition(n.x, n.y);
            this.tweens.add({ targets: this.ring, x: n.x + 5, duration: 45, yoyo: true, repeat: 2, ease: 'Sine.easeInOut', onComplete: () => this.ring.setPosition(n.x, n.y) });
            return;
        }
        this.leaving = true;
        this.cameras.main.fadeOut(250, 0, 0, 0);
        this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start(n.scene, { from: 'StoryMap', at: i }));
    }

    back ()
    {
        if (this.leaving) { return; }
        this.leaving = true;
        this.cameras.main.fadeOut(250, 0, 0, 0);
        this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('CalculusCaverns', { landed: true }));
    }
}
