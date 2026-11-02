import { Scene } from 'phaser';
import { hex, deg, makePaperTexture, bezierPoints, strokeLines, roundRectPoints, strokeDashed } from '../ui/sketch';

// Subject-select load screen. Only Calculus is open for the MVP.
const SUBJECTS = [
    { name: 'Algebra I', blurb: 'Lines, slopes and equations', fill: '#dff2e3', ink: '#3f8a57', shadow: '#a9d6b5', label: '#2f6b43', icon: 'line', tilt: -0.8 },
    { name: 'Geometry', blurb: 'Shapes, angles and proofs', fill: '#ffe6cf', ink: '#c06a2b', shadow: '#f2c49c', label: '#8f4a17', icon: 'triangle', tilt: 0.7 },
    { name: 'Algebra II', blurb: 'Polynomials, logs and more', fill: '#d9e9fb', ink: '#3f6fb0', shadow: '#a8c6ec', label: '#2d5590', icon: 'parabola', tilt: -0.8 },
    { name: 'Precalculus', blurb: 'Functions, trig and limits', fill: '#fff0bd', ink: '#a07c12', shadow: '#ecd67f', label: '#7a5d06', icon: 'wave', tilt: 0.7 },
    { name: 'Calculus', blurb: 'Enter the Calculus Caverns', fill: '#e8ddfb', ink: '#6b4fbf', shadow: '#6b4fbf', label: '#5a3fae', icon: 'calc', tilt: 0, open: true, scene: 'CalculusCaverns' },
    { name: 'More to come', blurb: "New subjects will appear here as they're built.", ink: '#8a93a0', label: '#5f6772', icon: 'plus', tilt: -0.8, placeholder: true }
];

const INK = '#2e333a';
const HAND = '"Gochi Hand", "Patrick Hand", cursive';
const BODY = '"Patrick Hand", cursive';

export class Launch extends Scene
{
    constructor ()
    {
        super('Launch');
    }

    create ()
    {
        this.cameras.main.fadeIn(300, 0, 0, 0);

        makePaperTexture(this, 'paper-select', { bg: '#fbfcf8', minor: '#cfe0f1', major: '#a9c6e4' });
        this.add.image(0, 0, 'paper-select').setOrigin(0, 0);

        // Notebook margin and binder holes
        this.add.rectangle(120, 0, 2, 720, hex('#e08a84')).setOrigin(0, 0);
        [150, 349, 548].forEach((y) =>
        {
            this.add.circle(63, y + 11, 11, hex('#e9eef3')).setStrokeStyle(1.5, hex('#c4ccd6'));
        });

        // Heading
        this.add.text(168, 40, 'Where would you like to start?', {
            fontFamily: HAND, fontSize: '72px', color: INK
        });

        this.drawUnderline(168, 116);

        this.add.text(168, 140, 'Every subject is a world of its own. Calculus is open now, and the others are on their way.', {
            fontFamily: BODY, fontSize: '26px', color: '#565f6a', wordWrap: { width: 900 }
        });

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

        // Footer
        this.add.text(168, 676, 'Use the arrow keys to pick a subject, then press Enter.', {
            fontFamily: BODY, fontSize: '20px', color: '#6b7480'
        });
        this.add.text(1248, 676, 'v0.1 · MVP', {
            fontFamily: BODY, fontSize: '20px', color: '#6b7480'
        }).setOrigin(1, 0);

        // Keyboard focus
        this.focus = 4;
        this.focusRing = this.add.graphics();
        this.drawFocus();

        const keys = this.input.keyboard;
        keys.on('keydown-LEFT', () => this.moveFocus(-1, 0));
        keys.on('keydown-RIGHT', () => this.moveFocus(1, 0));
        keys.on('keydown-UP', () => this.moveFocus(0, -1));
        keys.on('keydown-DOWN', () => this.moveFocus(0, 1));
        keys.on('keydown-ENTER', () => this.openCard(this.cards[this.focus]));
    }

    drawUnderline (x, y)
    {
        const pts = bezierPoints([4, 12], [[80, 4, 160, 16, 240, 8], [300, 3, 360, 14, 416, 6]], 30,
            (p) => ({ x: x + p.x, y: y + p.y }));
        const g = this.add.graphics();
        const state = { t: 0 };

        this.tweens.add({
            targets: state, t: 1, duration: 1400, delay: 200, ease: 'Quad.easeOut',
            onUpdate: () =>
            {
                const n = Math.max(2, Math.round(pts.length * state.t));
                g.clear();
                g.lineStyle(3, hex('#6b4fbf'), 1);
                strokeLines(g, pts.slice(0, n));
            }
        });
    }

    makeCard (s, cx, cy, w, h)
    {
        const card = this.add.container(cx, cy);
        card.setRotation(deg(s.tilt));

        const r = 14;
        const shadowOffset = s.open ? { x: 5, y: 6 } : { x: 4, y: 5 };

        let shadow = null;
        if (!s.placeholder)
        {
            shadow = this.add.graphics();
            shadow.fillStyle(hex(s.shadow), 1);
            shadow.fillRoundedRect(-w / 2, -h / 2, w, h, r);
            shadow.setPosition(shadowOffset.x, shadowOffset.y);
            card.add(shadow);
        }

        const body = this.add.graphics();
        if (!s.placeholder)
        {
            body.fillStyle(hex(s.fill), 1);
            body.fillRoundedRect(-w / 2, -h / 2, w, h, r);
        }
        if (s.open)
        {
            body.lineStyle(3, hex(s.ink), 1);
            body.strokeRoundedRect(-w / 2, -h / 2, w, h, r);
        }
        else
        {
            body.lineStyle(2.5, hex(s.ink), 1);
            strokeDashed(body, roundRectPoints(-w / 2, -h / 2, w, h, r), 10, 7);
        }
        card.add(body);

        // Icon
        const iconX = -w / 2 + 22;
        const icon = this.add.graphics();
        const star = this.drawIcon(icon, s.icon, iconX, -30, 60 / 72, s.ink);
        card.add(icon);
        if (star) { card.add(star); }

        // Text column
        const textX = -w / 2 + 102;
        const textW = w - 102 - 22;

        const name = this.add.text(textX, 0, s.name, {
            fontFamily: HAND, fontSize: s.placeholder ? '30px' : '33px', color: s.placeholder ? s.label : INK
        });
        const blurb = this.add.text(textX, 0, s.blurb, {
            fontFamily: BODY, fontSize: '21px', color: s.open ? '#3d3352' : (s.placeholder ? s.label : '#4f5761'),
            wordWrap: { width: textW }, lineSpacing: 2
        });

        const parts = [ name, blurb ];
        let badge = null;
        if (!s.placeholder)
        {
            badge = this.add.text(textX + 12, 0, s.open ? 'Open now ▸' : 'Coming soon', {
                fontFamily: BODY, fontSize: '18px', color: s.label
            });
            parts.push(badge);
        }

        const gaps = 6;
        const totalH = parts.reduce((sum, p) => sum + p.height, 0) + gaps * (parts.length - 1) + (badge ? 12 : 0);
        let y = -totalH / 2;
        name.setY(y); y += name.height + gaps;
        blurb.setY(y); y += blurb.height + gaps;
        card.add([ name, blurb ]);

        if (badge)
        {
            y += 6;
            badge.setY(y + 2);
            const pill = this.add.graphics();
            pill.lineStyle(2, hex(s.label), 1);
            pill.strokeRoundedRect(textX, y - 2, badge.width + 24, badge.height + 4, (badge.height + 4) / 2);
            card.add([ pill, badge ]);
        }

        // Tape on the open card
        if (s.open)
        {
            const tape = this.add.rectangle(0, -h / 2, 96, 26, hex('#f3e7a6'), 0.85).setRotation(deg(-4));
            card.add(tape);
        }

        card.meta = { s, shadow, shadowOffset, baseX: cx, baseY: cy, w, h };

        if (s.open)
        {
            card.setSize(w, h);
            card.setInteractive({ useHandCursor: true });
            card.on('pointerover', () => this.hover(card, true));
            card.on('pointerout', () => this.hover(card, false));
            card.on('pointerdown', () => this.openCard(card));
        }

        return card;
    }

    hover (card, on)
    {
        const m = card.meta;
        this.tweens.add({
            targets: card, duration: 180, ease: 'Quad.easeOut',
            x: on ? m.baseX - 3 : m.baseX,
            y: on ? m.baseY - 4 : m.baseY,
            rotation: deg(on ? -1 : m.s.tilt)
        });
        if (m.shadow)
        {
            this.tweens.add({
                targets: m.shadow, duration: 180, ease: 'Quad.easeOut',
                x: on ? 9 : m.shadowOffset.x, y: on ? 11 : m.shadowOffset.y
            });
        }
    }

    openCard (card)
    {
        const s = card.meta.s;
        if (!s.open || this.leaving) { return; }
        this.leaving = true;
        this.cameras.main.fadeOut(250, 0, 0, 0);
        this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start(s.scene));
    }

    moveFocus (dx, dy)
    {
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
        g.clear();
        g.lineStyle(3, hex(INK), 1);
        g.setPosition(m.baseX, m.baseY);
        g.setRotation(deg(m.s.tilt));
        strokeDashed(g, roundRectPoints(-m.w / 2 - 8, -m.h / 2 - 8, m.w + 16, m.h + 16, 18), 8, 6);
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
            g.lineStyle(2 * s * 1.1, hex('#e0703c'), 1);
            strokeDashed(g, [P(22, 54), P(62, 22)], 5 * s, 4 * s);
            g.fillStyle(hex('#e0703c'), 1);
            const d = P(42, 38);
            g.fillCircle(d.x, d.y, 4 * s);

            const c = P(60, 54);
            const star = this.add.star(c.x, c.y, 4, 2 * s, 8 * s, hex('#f0c33c'));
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
