import { Scene } from 'phaser';
import { hex, deg, makePaperTexture, strokeLines, strokeDashed } from '../ui/sketch';

// Story mode map: a trail winding across the cave floor. Circles are sublevels,
// and each group of circles gets its name written on the ground underneath.
// The map is wider than the screen; it scrolls with the arrow keys, the mouse wheel or by dragging.

const W = 1280;
const H = 720;
const HAND = '"Patrick Hand", cursive';
const BODY = '"Patrick Hand", cursive';

// Change `count` to give a group more or fewer sublevels.
const GROUPS = [
    { name: 'Limit Labyrinth', count: 4 },
    { name: 'Derivative Dungeon', count: 4 },
    { name: 'Integration Incline', count: 4 },
    { name: 'Differential Equation Depths', count: 4 },
    { name: 'Parametric Pits', count: 4 },
    { name: 'Polar Passage', count: 4 },
    { name: 'Series Sanctum', count: 4 }
];

const START = 300;     // x of the first circle
const STEP = 150;      // distance between circles in a group
const GROUP_GAP = 220; // empty trail between the last circle of one group and the first of the next

const C = {
    bg: '#17122a', minor: '#251d40', major: '#34295a',
    margin: '#6b52c9',
    trailEdge: '#4a3c78', trailFill: '#2a2150', trailDash: '#8f74e6',
    node: '#17122a', nodeStroke: '#c7b2ff', ring: '#b79cff',
    label: '#cfc4f2', bracket: '#8f74e6'
};

const pathY = (x) => 370 + 115 * Math.sin(x / 260) + 42 * Math.sin(x / 105 + 1.3);

function seeded (seed)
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

// A circle drawn by hand: slightly uneven radius, and the line overshoots where it started.
function wobblyCircle (cx, cy, r, rnd)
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

export class StoryMap extends Scene
{
    constructor ()
    {
        super('StoryMap');
    }

    create ()
    {
        const rnd = seeded(31);
        const cam = this.cameras.main;
        cam.fadeIn(300, 0, 0, 0);
        cam.setBackgroundColor(C.bg);
        this.leaving = false;

        // Work out where every circle sits
        this.nodes = [];
        GROUPS.forEach((grp, g) =>
        {
            const groupStart = START + GROUPS.slice(0, g).reduce((sum, p) => sum + (p.count - 1) * STEP + GROUP_GAP, 0);
            for (let j = 0; j < grp.count; j++)
            {
                const x = groupStart + j * STEP;
                this.nodes.push({ g, j, x, y: pathY(x), boss: j === grp.count - 1 });
            }
        });
        const last = this.nodes[this.nodes.length - 1];
        this.worldW = last.x + 340;
        cam.setBounds(0, 0, this.worldW, H);

        // Graph paper, tiled across the whole map (1300 is a multiple of the grid so it repeats cleanly)
        makePaperTexture(this, 'paper-map', { bg: C.bg, minor: C.minor, major: C.major }, 1300, H);
        this.add.tileSprite(0, 0, this.worldW, H, 'paper-map').setOrigin(0, 0);
        this.add.rectangle(120, 0, 2, H, hex(C.margin), 0.7).setOrigin(0, 0);

        this.drawTrail();
        this.drawGroups(rnd);
        this.drawNodes(rnd);
        this.makeBackButton();

        // Selection ring
        this.sel = 0;
        this.glow = this.add.circle(0, 0, 40, hex(C.ring), 0.22).setDepth(5);
        this.ring = this.add.circle(0, 0, 33).setStrokeStyle(3, hex(C.ring)).setDepth(5);
        this.tweens.add({ targets: this.glow, scale: { from: 0.85, to: 1.15 }, alpha: { from: 0.3, to: 0.12 }, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        this.select(0, false);

        // Controls
        const keys = this.input.keyboard;
        keys.on('keydown-RIGHT', () => this.select(this.sel + 1));
        keys.on('keydown-LEFT', () => this.select(this.sel - 1));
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

    // ---------- drawing ----------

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

        // A line across the trail between one group and the next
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

            // Bracket under the group, with the name written on the ground below it
            const br = this.add.graphics();
            br.lineStyle(2.5, hex(C.bracket), 0.9);
            strokeLines(br, [
                { x: x0, y: 604 + (rnd() - 0.5) * 2 }, { x: x0 + (rnd() - 0.5) * 2, y: 618 },
                { x: (x0 + x1) / 2, y: 619 + (rnd() - 0.5) * 2 },
                { x: x1 + (rnd() - 0.5) * 2, y: 618 }, { x: x1, y: 604 + (rnd() - 0.5) * 2 }
            ]);

            this.add.text(cx, 660, grp.name, {
                fontFamily: HAND, fontStyle: 'bold', fontSize: '38px', color: C.label
            }).setOrigin(0.5).setRotation(deg((rnd() - 0.5) * 3));
        });
    }

    drawNodes (rnd)
    {
        const g = this.add.graphics().setDepth(2);
        this.nodes.forEach((n, i) =>
        {
            const r = n.boss ? 26 : 21;
            g.fillStyle(hex(C.node), 1);
            g.fillCircle(n.x, n.y, r);
            g.lineStyle(3, hex(C.nodeStroke), 1);
            strokeLines(g, wobblyCircle(n.x, n.y, r, rnd));

            // The last circle in each group gets a second ring
            if (n.boss)
            {
                g.lineStyle(2, hex(C.trailDash), 0.9);
                strokeLines(g, wobblyCircle(n.x, n.y, r + 7, rnd));
            }

            const hit = this.add.zone(n.x, n.y, 70, 70).setInteractive({ useHandCursor: true });
            hit.on('pointerdown', () => this.select(i));
        });
    }

    makeBackButton ()
    {
        const text = this.add.text(28, 0, '←', { fontFamily: BODY, fontStyle: 'bold', fontSize: '30px', color: '#ece6ff' });
        const w = text.width + 56;
        const h = Math.max(52, text.height + 16);
        text.setPosition(28 - w / 2, (h - text.height) / 2 - h / 2);

        const shadow = this.add.graphics();
        shadow.fillStyle(hex('#4b3a8f'), 1);
        shadow.fillRoundedRect(3 - w / 2, 4 - h / 2, w, h, 10);
        const body = this.add.graphics();
        body.fillStyle(hex('#1f1838'), 1);
        body.fillRoundedRect(-w / 2, -h / 2, w, h, 10);
        body.lineStyle(2.5, hex('#8f74e6'), 1);
        body.strokeRoundedRect(-w / 2, -h / 2, w, h, 10);

        const b = this.add.container(168 + w / 2, 44 + h / 2, [ shadow, body, text ]);
        b.setScrollFactor(0).setDepth(10);
        b.setSize(w, h);
        b.setInteractive({ useHandCursor: true });
        b.on('pointerdown', () => this.back());
    }

    // ---------- behaviour ----------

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

    back ()
    {
        if (this.leaving) { return; }
        this.leaving = true;
        this.cameras.main.fadeOut(250, 0, 0, 0);
        this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('CalculusCaverns', { landed: true }));
    }
}
