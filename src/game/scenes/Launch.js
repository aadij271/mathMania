import { Scene } from 'phaser';
import { hex, deg, makePaperTexture, bezierPoints, strokeLines, strokeDashed } from '../ui/sketch';

// Subject-select load screen. Only Calculus is open for the MVP.
// Drawn like a page of graph paper: graphite ink, one red pencil, nothing else.
const SUBJECTS = [
    { name: 'Algebra I', icon: 'line', tilt: -0.8, hl: '#dff2e3', hlEdge: '#a9d6b5' },
    { name: 'Geometry', icon: 'triangle', tilt: 0.7, hl: '#ffe6cf', hlEdge: '#f2c49c' },
    { name: 'Algebra II', icon: 'parabola', tilt: -0.8, hl: '#d9e9fb', hlEdge: '#a8c6ec' },
    { name: 'Precalculus', icon: 'wave', tilt: 0.7, hl: '#fff0bd', hlEdge: '#ecd67f' },
    { name: 'Calculus', icon: 'calc', tilt: -0.8, hl: '#e8ddfb', hlEdge: '#c9b8ee', open: true, scene: 'CalculusCaverns' },
    { name: 'Coming\nSoon', icon: 'plus', tilt: -0.8, hl: '#eceeef', hlEdge: '#c9ced3', placeholder: true }
];

const INK = '#2b2b2b';
const RED = '#c8402f';
const GREY = '#8a8a84';
const HAND = '"Patrick Hand", cursive';
const BODY = '"Patrick Hand", cursive';

// Small seeded random so the "hand-drawn" wobble is the same every visit.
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

// A rectangle drawn by hand: wobbly edges, corners that miss a little, and a
// closing stroke that overshoots where it started.
function wobblyRectPoints (x, y, w, h, rnd, j = 1.6)
{
    const off = (m) => (rnd() - 0.5) * 2 * m;
    const c = [
        { x: x + off(2.5), y: y + off(2.5) },
        { x: x + w + off(2.5), y: y + off(2.5) },
        { x: x + w + off(2.5), y: y + h + off(2.5) },
        { x: x + off(2.5), y: y + h + off(2.5) }
    ];
    const pts = [ c[0] ];

    for (let i = 0; i < 4; i++)
    {
        const p = c[i];
        const q = c[(i + 1) % 4];
        const len = Math.hypot(q.x - p.x, q.y - p.y);
        const n = Math.max(2, Math.ceil(len / 34));
        const nx = -(q.y - p.y) / len;
        const ny = (q.x - p.x) / len;
        for (let k = 1; k <= n; k++)
        {
            const t = k / n;
            const w2 = k === n ? 0 : off(j);
            pts.push({ x: p.x + (q.x - p.x) * t + nx * w2, y: p.y + (q.y - p.y) * t + ny * w2 });
        }
    }

    // Overshoot past the start corner along the first edge
    const d = Math.hypot(c[1].x - c[0].x, c[1].y - c[0].y);
    pts.push({ x: c[0].x + (c[1].x - c[0].x) / d * 9, y: c[0].y + (c[1].y - c[0].y) / d * 9 + off(1) });
    return pts;
}

export class Launch extends Scene
{
    constructor ()
    {
        super('Launch');
    }

    create ()
    {
        this.cameras.main.fadeIn(300, 0, 0, 0);
        this.rnd = seeded(11);

        makePaperTexture(this, 'paper-select', { bg: '#f7f6ef', minor: '#d9dfdf', major: '#b6c2c6' });
        this.add.image(0, 0, 'paper-select').setOrigin(0, 0);

        // Notebook margin and binder holes
        this.add.rectangle(120, 0, 2, 720, hex(RED), 0.75).setOrigin(0, 0);
        [150, 349, 548].forEach((y) =>
        {
            this.add.circle(63, y + 11, 11, hex('#e2e1da')).setStrokeStyle(1.5, hex('#9a9a92'));
        });

        // Heading
        this.add.text(168, 40, 'Choose Your Quest', {
            fontFamily: HAND, fontSize: '72px', fontStyle: 'bold', color: INK
        }).setRotation(deg(-0.8));

        this.drawUnderline(168, 116);

        this.add.text(168, 140, 'Choose wisely, it may be the difference between life and death', {
            fontFamily: BODY, fontSize: '26px', color: '#4e4e49', wordWrap: { width: 900 }
        });

        // Highlight for the selected card (drawn behind the cards)
        this.focusRing = this.add.graphics();

        // 3 x 2 grid of subject cards
        const left = 168, top = 222, gridW = 1048, gridH = 440, colGap = 26, rowGap = 28;
        const cardW = (gridW - colGap * 2) / 3;
        const cardH = (gridH - rowGap) / 2;

        this.cards = SUBJECTS.map((s, i) =>
        {
            const col = i % 3;
            const row = Math.floor(i / 3);
            const cx = left + col * (cardW + colGap) + cardW / 2;
            const cy = top + row * (cardH + rowGap) + cardH / 2;
            return this.makeCard(s, cx, cy, cardW, cardH);
        });

        this.cards.forEach((c, i) => { c.meta.index = i; });

        // Footer
        this.add.text(168, 676, '[text here]', {
            fontFamily: BODY, fontSize: '20px', color: GREY
        });
        this.add.text(1248, 676, '[text here]', {
            fontFamily: BODY, fontSize: '20px', color: GREY
        }).setOrigin(1, 0);

        // Keyboard focus
        this.focus = 4;
        this.drawFocus();

        const keys = this.input.keyboard;
        keys.on('keydown-LEFT', () => this.moveFocus(-1, 0));
        keys.on('keydown-RIGHT', () => this.moveFocus(1, 0));
        keys.on('keydown-UP', () => this.moveFocus(0, -1));
        keys.on('keydown-DOWN', () => this.moveFocus(0, 1));
        keys.on('keydown-ENTER', () => (this.note ? this.closeNote() : this.openCard(this.cards[this.focus])));
        keys.on('keydown-ESC', () => this.closeNote());
    }

    drawUnderline (x, y)
    {
        const rnd = seeded(5);
        const stroke = (y0, y1, wobble) => bezierPoints([4, y0], [[80, y0 - 8 + wobble, 160, y0 + 4, 240, y0 - 2], [300, y0 - 7, 380, y1, 470, y1 - 4]], 30,
            (p) => ({ x: x + p.x, y: y + p.y + (rnd() - 0.5) * 1.6 }));
        const passes = [ stroke(12, 10, 0), stroke(20, 17, 5) ];
        const g = this.add.graphics();
        const state = { t: 0 };

        this.tweens.add({
            targets: state, t: 1, duration: 1400, delay: 200, ease: 'Quad.easeOut',
            onUpdate: () =>
            {
                g.clear();
                g.lineStyle(3, hex(GREY), 0.9);
                passes.forEach((pts) =>
                {
                    const n = Math.max(2, Math.round(pts.length * state.t));
                    strokeLines(g, pts.slice(0, n));
                });
            }
        });
    }

    makeCard (s, cx, cy, w, h)
    {
        const card = this.add.container(cx, cy);
        card.setRotation(deg(s.tilt));

        const shadowOffset = { x: 4, y: 5 };
        const lineColor = s.placeholder ? GREY : INK;

        let shadow = null;
        if (!s.placeholder)
        {
            // A second, fainter pass of pencil offset from the first
            shadow = this.add.graphics();
            shadow.lineStyle(2, hex(GREY), 0.55);
            strokeLines(shadow, wobblyRectPoints(-w / 2, -h / 2, w, h, this.rnd, 1.8));
            shadow.setPosition(shadowOffset.x, shadowOffset.y);
            card.add(shadow);
        }

        const body = this.add.graphics();
        body.lineStyle(2.5, hex(lineColor), 1);
        if (s.placeholder)
        {
            strokeDashed(body, wobblyRectPoints(-w / 2, -h / 2, w, h, this.rnd), 10, 8);
        }
        else
        {
            strokeLines(body, wobblyRectPoints(-w / 2, -h / 2, w, h, this.rnd));
            body.lineStyle(1.5, hex(INK), 0.6);
            strokeLines(body, wobblyRectPoints(-w / 2, -h / 2, w, h, this.rnd, 2.2));

            // Pencil shading in the bottom-right corner
            body.lineStyle(1.5, hex(GREY), 0.7);
            for (let i = 0; i < 6; i++)
            {
                const o = 14 + i * 9;
                body.lineBetween(w / 2 - o + (this.rnd() - 0.5) * 2, h / 2 - 8, w / 2 - 8, h / 2 - o + (this.rnd() - 0.5) * 2);
            }
        }
        card.add(body);

        // Icon
        const iconX = -w / 2 + 22;
        const icon = this.add.graphics();
        const star = this.drawIcon(icon, s.icon, iconX, -30, 60 / 72, s.placeholder ? GREY : INK);
        card.add(icon);
        if (star) { card.add(star); }

        // Text column
        const textX = -w / 2 + 102;

        const name = this.add.text(textX, 0, s.name, {
            fontFamily: HAND, fontStyle: 'bold', fontSize: s.placeholder ? '30px' : '33px', color: s.placeholder ? GREY : INK
        });

        name.setY(-name.height / 2);
        card.add(name);

        card.meta = { s, shadow, shadowOffset, baseX: cx, baseY: cy, w, h };

        card.setSize(w, h);
        card.setInteractive({ useHandCursor: true });
        card.on('pointerdown', () =>
        {
            if (this.note || this.leaving) { return; }
            this.focus = card.meta.index;
            this.drawFocus();
            this.openCard(card);
        });

        return card;
    }

    openCard (card)
    {
        const s = card.meta.s;
        if (this.leaving || this.note) { return; }
        if (!s.open) { this.showNote(); return; }
        this.leaving = true;
        this.cameras.main.fadeOut(250, 0, 0, 0);
        this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start(s.scene));
    }

    showNote ()
    {
        const cx = 640, cy = 360, w = 620, h = 400;
        const rnd = seeded(77);
        const layer = this.add.container(0, 0).setDepth(20);

        const dim = this.add.rectangle(0, 0, 1280, 720, 0x000000, 0.3).setOrigin(0, 0);
        dim.setInteractive();
        dim.on('pointerdown', () => this.closeNote());

        const page = this.add.container(cx, cy).setRotation(deg(1.2));
        const pts = wobblyRectPoints(-w / 2, -h / 2, w, h, rnd, 2);
        const paper = this.add.graphics();
        paper.fillStyle(hex('#fdfcf6'), 1);
        paper.fillPoints(pts.slice(0, -1), true);
        paper.lineStyle(3, hex(INK), 1);
        strokeLines(paper, pts);
        const text = this.add.text(0, 0, "Roses are Red\nViolets are Blue,\nThis isn't quite done yet,\nNow go and shoo", {
            fontFamily: HAND, fontSize: '48px', color: INK, align: 'center', lineSpacing: 10
        }).setOrigin(0.5);
        page.add([ paper, text ]);

        layer.add([ dim, page ]);
        layer.setAlpha(0);
        this.tweens.add({ targets: layer, alpha: 1, duration: 150 });
        this.note = layer;
    }

    closeNote ()
    {
        if (!this.note) { return; }
        const layer = this.note;
        this.note = null;
        this.tweens.add({ targets: layer, alpha: 0, duration: 120, onComplete: () => layer.destroy() });
    }

    moveFocus (dx, dy)
    {
        if (this.note || this.leaving) { return; }
        const col = this.focus % 3;
        const row = Math.floor(this.focus / 3);
        const nc = Math.min(2, Math.max(0, col + dx));
        const nr = Math.min(1, Math.max(0, row + dy));
        this.focus = nr * 3 + nc;
        this.drawFocus();
    }

    drawFocus ()
    {
        const card = this.cards[this.focus];
        const m = card.meta;
        const g = this.focusRing;
        const pts = wobblyRectPoints(-m.w / 2 - 12, -m.h / 2 - 12, m.w + 24, m.h + 24, seeded(40 + this.focus), 2);
        g.clear();
        g.setPosition(m.baseX, m.baseY);
        g.setRotation(deg(m.s.tilt));
        g.fillStyle(hex(m.s.hl), 1);
        g.fillPoints(pts.slice(0, -1), true);
        g.lineStyle(3, hex(m.s.hlEdge), 1);
        strokeLines(g, pts);
    }

    // Draws a small subject sketch in 72x72 design units. Returns a twinkle star for Calculus.
    drawIcon (g, type, ox, oy, s, ink)
    {
        const P = (x, y) => ({ x: ox + x * s, y: oy + y * s });
        const line = (pts, w = 2.5, color = ink) =>
        {
            g.lineStyle(w * s * 1.1, hex(color), 1);
            strokeLines(g, pts.map(([x, y]) => P(x, y)));
        };
        const curve = (start, segs, w = 2.5, color = ink) =>
        {
            g.lineStyle(w * s * 1.1, hex(color), 1);
            strokeLines(g, bezierPoints(start, segs, 24, (p) => P(p.x, p.y)));
        };

        if (type === 'line')
        {
            line([[8, 8], [8, 64], [66, 64]]);
            line([[12, 56], [62, 14]]);
            g.fillStyle(hex(ink), 1);
            const c = P(37, 35);
            g.fillCircle(c.x, c.y, 3.5 * s);
        }
        else if (type === 'triangle')
        {
            line([[8, 62], [64, 62], [28, 12], [8, 62]]);
            const pts = [];
            for (let i = 0; i <= 10; i++)
            {
                const a = -deg(55) * (i / 10);
                pts.push([8 + Math.cos(a) * 12, 62 + Math.sin(a) * 12]);
            }
            line(pts);
            line([[54, 62], [54, 52], [64, 52]]);
        }
        else if (type === 'parabola')
        {
            line([[4, 50], [68, 50]]);
            line([[36, 6], [36, 68]]);
            curve([12, 10], [[22, 76, 50, 76, 60, 10]]);
        }
        else if (type === 'wave')
        {
            line([[4, 36], [68, 36]]);
            curve([6, 36], [[14, 8, 22, 8, 30, 36], [38, 64, 46, 64, 54, 36], [58, 24, 62, 18, 66, 16]]);
        }
        else if (type === 'calc')
        {
            curve([6, 58], [[20, 20, 34, 52, 46, 30], [54, 16, 60, 22, 68, 12]], 3);
            g.lineStyle(2 * s * 1.1, hex(RED), 1);
            strokeDashed(g, [P(22, 54), P(62, 22)], 5 * s, 4 * s);
            g.fillStyle(hex(RED), 1);
            const d = P(42, 38);
            g.fillCircle(d.x, d.y, 4 * s);

            const c = P(60, 54);
            const star = this.add.star(c.x, c.y, 4, 2 * s, 8 * s, hex(RED));
            this.tweens.add({ targets: star, alpha: { from: 0.35, to: 1 }, scale: { from: 0.85, to: 1.1 }, duration: 1200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
            return star;
        }
        else if (type === 'plus')
        {
            g.lineStyle(2.5 * s * 1.1, hex(ink), 1);
            const ring = [];
            for (let i = 0; i <= 48; i++)
            {
                const a = (i / 48) * Math.PI * 2;
                ring.push(P(36 + Math.cos(a) * 26, 36 + Math.sin(a) * 26));
            }
            strokeDashed(g, ring, 6 * s, 6 * s);
            line([[36, 24], [36, 48]]);
            line([[24, 36], [48, 36]]);
        }

        return null;
    }
}
