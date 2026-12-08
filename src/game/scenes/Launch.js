import { Scene } from 'phaser';
import { hex, deg, makeSheetTexture, bezierPoints, strokeLines, strokeDashed, seeded, wobblyRectPoints,
    boil, penRect, DESK, HAND, TITLE, PAPYRUS } from '../ui/sketch';
import { papyrusLayer, sketchModal } from '../ui/papyrus/papyrus';

const SUBJECTS = [
    { name: 'Algebra I', icon: 'line', tilt: -0.8, hl: '#dff2e3', hlEdge: '#a9d6b5' },
    { name: 'Geometry', icon: 'triangle', tilt: 0.7, hl: '#ffe6cf', hlEdge: '#f2c49c' },
    { name: 'Algebra II', icon: 'parabola', tilt: -0.8, hl: '#d9e9fb', hlEdge: '#a8c6ec' },
    { name: 'Precalculus', icon: 'wave', tilt: 0.7, hl: '#fff0bd', hlEdge: '#ecd67f' },
    { name: 'Calculus', icon: 'calc', tilt: -0.8, hl: '#e8ddfb', hlEdge: '#c9b8ee', open: true, scene: 'CalculusCaverns' },
    { name: 'Coming\nSoon', icon: 'plus', tilt: -0.8, hl: '#eceeef', hlEdge: '#c9ced3', placeholder: true }
];

const INK = PAPYRUS.ink;
const RED = PAPYRUS.red;
const GREY = PAPYRUS.pencil;
const BODY = HAND;

export class Launch extends Scene
{
    constructor ()
    {
        super('Launch');
    }

    create ()
    {
        // Scene objects are reused on scene.start, so reset state left from last visit
        this.leaving = false;
        this.cameras.main.fadeIn(300, 0, 0, 0);
        this.cameras.main.setBackgroundColor(DESK);
        this.rnd = seeded(11);

        const sheet = makeSheetTexture(this, 'paper-select', { bg: PAPYRUS.paper, minor: PAPYRUS.minor, major: PAPYRUS.major });
        this.add.image(0, 0, sheet.key).setOrigin(0, 0);

        this.add.rectangle(120, 20, 2, 680, hex(PAPYRUS.margin), 1).setOrigin(0, 0);
        [150, 349, 548].forEach((y) =>
        {
            this.add.circle(63, y + 11, 11, hex(DESK)).setStrokeStyle(1.5, hex('#b9b3a6'));
        });
        this.add.circle(40, 44, 2.5, hex(GREY));
        this.add.circle(1240, 676, 2.5, hex(GREY));

        this.ui = papyrusLayer(this);
        const heading = document.createElement('h1');
        heading.className = 'header-title pp-at';
        heading.textContent = 'Choose Your Quest';
        Object.assign(heading.style, { left: '168px', top: '30px', width: 'auto', textAlign: 'left', marginBottom: '0' });
        this.ui.add(heading);

        this.note = sketchModal(this.ui, {
            title: 'Roses are Red, Violets are Blue,',
            body: "This isn't quite done yet,\nNow go and shoo",
            button: 'Close'
        });

        this.add.text(168, 140, 'Choose wisely, it may be the difference between life and death', {
            fontFamily: BODY, fontSize: '26px', color: '#4e4e49', wordWrap: { width: 900 }
        });

        this.focusRing = this.add.graphics();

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

        this.add.text(168, 676, '[text here]', {
            fontFamily: BODY, fontSize: '20px', color: GREY
        });
        this.add.text(1248, 676, '[text here]', {
            fontFamily: BODY, fontSize: '20px', color: GREY
        }).setOrigin(1, 0);

        this.focus = 4;
        this.drawFocus();

        const keys = this.input.keyboard;
        keys.on('keydown-LEFT', () => this.moveFocus(-1, 0));
        keys.on('keydown-RIGHT', () => this.moveFocus(1, 0));
        keys.on('keydown-UP', () => this.moveFocus(0, -1));
        keys.on('keydown-DOWN', () => this.moveFocus(0, 1));
        keys.on('keydown-ENTER', () => (this.note.isOpen() ? this.note.close() : this.openCard(this.cards[this.focus])));
        keys.on('keydown-ESC', () => this.note.close());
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
            shadow = this.add.graphics();
            shadow.lineStyle(2, hex(GREY), 0.55);
            strokeLines(shadow, wobblyRectPoints(-w / 2, -h / 2, w, h, this.rnd, 1.8));
            shadow.setPosition(shadowOffset.x, shadowOffset.y);
            card.add(shadow);
        }

        const body = this.add.graphics();
        const seed = 100 + SUBJECTS.indexOf(s);
        boil(this, body, (g, rnd) =>
        {
            if (s.placeholder)
            {
                g.lineStyle(2.2, hex(lineColor), 1);
                strokeDashed(g, wobblyRectPoints(-w / 2, -h / 2, w, h, rnd), 10, 8);
                return;
            }
            penRect(g, -w / 2, -h / 2, w, h, rnd, INK);

            g.lineStyle(1.5, hex(INK), 0.45);
            for (let i = 0; i < 6; i++)
            {
                const o = 14 + i * 9;
                g.lineBetween(w / 2 - o + (rnd() - 0.5) * 2, h / 2 - 8, w / 2 - 8, h / 2 - o + (rnd() - 0.5) * 2);
            }
        }, { seed });
        card.add(body);

        const iconX = -w / 2 + 22;
        const icon = this.add.graphics();
        const star = this.drawIcon(icon, s.icon, iconX, -30, 60 / 72, s.placeholder ? GREY : INK);
        card.add(icon);
        if (star) { card.add(star); }

        const textX = -w / 2 + 102;

        const name = this.add.text(textX, 0, s.name, {
            fontFamily: TITLE, fontSize: s.placeholder ? '30px' : '34px', color: s.placeholder ? GREY : INK, lineSpacing: -4
        });

        name.setY(-name.height / 2);
        card.add(name);

        card.meta = { s, shadow, shadowOffset, baseX: cx, baseY: cy, w, h };

        card.setSize(w, h);
        card.setInteractive({ useHandCursor: true });
        card.on('pointerdown', () =>
        {
            if (this.note.isOpen() || this.leaving) { return; }
            this.focus = card.meta.index;
            this.drawFocus();
            this.openCard(card);
        });

        return card;
    }

    openCard (card)
    {
        const s = card.meta.s;
        if (this.leaving || this.note.isOpen()) { return; }
        if (!s.open) { this.note.open(); return; }
        this.leaving = true;
        this.cameras.main.fadeOut(250, 0, 0, 0);
        this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start(s.scene));
    }

    moveFocus (dx, dy)
    {
        if (this.note.isOpen() || this.leaving) { return; }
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
        g.setPosition(m.baseX, m.baseY);
        g.setRotation(deg(m.s.tilt));
        if (this.focusBoil && this.focusBoil.event) { this.focusBoil.event.remove(); }
        this.focusBoil = boil(this, g, (gg, rnd) =>
        {
            const pts = wobblyRectPoints(-m.w / 2 - 12, -m.h / 2 - 12, m.w + 24, m.h + 24, rnd, 2);
            gg.fillStyle(hex(m.s.hl), 1);
            gg.fillPoints(pts.slice(0, -1), true);
            gg.lineStyle(3, hex(m.s.hlEdge), 1);
            strokeLines(gg, pts);
        }, { seed: 40 + this.focus });
    }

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
