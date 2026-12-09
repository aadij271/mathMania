// Builds the PAPYRUS kit's HTML interface pieces over the game canvas:
// the overlay layer, menus, popup modals, typewriter caption strips and pen buttons.
// The overlay follows the camera's fades and is removed with its scene.

// PAPYRUS - Hand-Drawn Sketchbook HTML5 UI Kit, by cotara_gold (CC BY 4.0).
// https://cotara-gold.itch.io/papyrus-hand-drawn-sketchbook-html5-ui-kit

import './papyrus.css';
import { W, H } from '../sketch';

function el (tag, className, text)
{
    const node = document.createElement(tag);
    if (className) { node.className = className; }
    if (text !== undefined) { node.textContent = text; }
    return node;
}

function place (node, x, y)
{
    if (x === undefined && y === undefined) { return node; }
    node.classList.add('pp-at');
    if (x !== undefined) { node.style.left = `${x}px`; }
    if (y !== undefined) { node.style.top = `${y}px`; }
    return node;
}

function splatters (parent, list)
{
    list.forEach(([ w, h, pos ]) =>
    {
        const s = el('div', 'ink-splatter');
        s.style.width = `${w}px`;
        s.style.height = `${h}px`;
        Object.entries(pos).forEach(([ k, v ]) => { s.style[k] = `${v}px`; });
        parent.appendChild(s);
    });
}

export function papyrusLayer (scene, { theme = null, depth = 1000, camera = null } = {})
{
    const holder = el('div');
    holder.style.width = `${W}px`;
    holder.style.height = `${H}px`;

    const root = el('div', 'papyrus');
    holder.appendChild(root);

    const dom = scene.add.dom(0, 0, holder).setOrigin(0, 0).setScrollFactor(0).setDepth(depth);
    dom.pointerEvents = 'none';

    const layer = {
        root,
        dom,
        add (node) { root.appendChild(node); return node; },
        setTheme (t)
        {
            root.classList.toggle('papyrus--cave', t === 'cave');
        }
    };
    layer.setTheme(theme);

    // The DOM sits above the canvas, so camera fades don't reach it: follow them by hand.
    const getCam = typeof camera === 'function' ? camera : () => camera || scene.cameras.main;
    const follow = () =>
    {
        const cam = getCam();
        const f = cam && cam.fadeEffect;
        const a = f && (f.isRunning || f.isComplete) ? f.alpha : 0;
        root.style.opacity = String(1 - a);
    };
    follow();
    scene.events.on('postupdate', follow);
    dom.once('destroy', () => scene.events.off('postupdate', follow));

    return layer;
}

export function sketchMenu (layer, { title, titleSize, tagline, items, x, y, splats = true })
{
    const wrap = el('div', 'pp-left');

    if (splats)
    {
        splatters(wrap, [ [ 4, 5, { top: 20, left: 80 } ], [ 3, 3, { top: 25, left: 88 } ], [ 6, 5, { bottom: 40, right: 30 } ] ]);
    }

    if (title)
    {
        const h = el('h1', 'header-title', title);
        if (titleSize) { h.style.fontSize = titleSize; }
        wrap.appendChild(h);
    }
    if (tagline) { wrap.appendChild(el('div', 'pp-tagline', tagline)); }

    const list = el('ul', 'menu-list');
    const lis = items.map((it) =>
    {
        const li = el('li', 'menu-item', it.text);
        li.addEventListener('click', () =>
        {
            li.style.transform = 'scale(0.9)';
            setTimeout(() => { li.style.transform = 'scale(1)'; }, 100);
            if (it.action) { it.action(); }
        });
        list.appendChild(li);
        return li;
    });
    wrap.appendChild(list);

    layer.add(place(wrap, x, y));
    return { node: wrap, items: lis };
}

export function sketchModal (layer, { title, body = '', button = 'Close', onClose } = {})
{
    const overlay = el('div', 'modal-overlay');
    const paper = el('div', 'modal-paper');
    const h = el('h2', 'modal-title', title);
    const p = el('p', null, body);
    p.style.whiteSpace = 'pre-line';
    const btn = el('button', 'modal-btn', button);
    paper.append(h, p, btn);
    overlay.appendChild(paper);
    layer.add(overlay);

    const api = {
        open () { overlay.classList.add('active'); },
        close ()
        {
            if (!overlay.classList.contains('active')) { return; }
            overlay.classList.remove('active');
            if (onClose) { onClose(); }
        },
        isOpen () { return overlay.classList.contains('active'); }
    };

    btn.addEventListener('click', () => api.close());
    overlay.addEventListener('click', (e) => { if (e.target === overlay) { api.close(); } });
    return api;
}

// A one-line caption strip that types its text out like handwriting.
export function sketchDialogue (layer, { x, y, width = 850 } = {})
{
    const wrap = el('div', 'dialogue-wrapper pp-fade');
    wrap.style.width = `${width}px`;
    wrap.style.maxWidth = 'none';
    const box = el('div', 'dialogue-paper');
    const content = el('div', 'dialogue-content');
    const text = el('div', 'dialogue-text');
    content.appendChild(text);
    box.appendChild(content);
    wrap.appendChild(box);
    layer.add(place(wrap, x, y));

    let line = '';
    let charIndex = 0;
    let typeTimeout = null;

    function typeChar ()
    {
        if (charIndex >= line.length) { return; }
        text.textContent += line.charAt(charIndex);
        charIndex++;
        // Pause a little longer after punctuation
        const delay = Math.random() * 40 + 20 + ('.!?,'.includes(line.charAt(charIndex - 1)) ? 250 : 0);
        typeTimeout = setTimeout(typeChar, delay);
    }

    const api = {
        say (what)
        {
            line = what;
            charIndex = 0;
            text.textContent = '';
            clearTimeout(typeTimeout);
            api.show();
            typeChar();
        },
        hide () { wrap.style.opacity = '0'; },
        show () { wrap.style.opacity = '1'; }
    };

    layer.dom.once('destroy', () => clearTimeout(typeTimeout));
    wrap.style.opacity = '0';
    return api;
}

export function handButton (layer, label, { x, y, onClick, fontSize } = {})
{
    const btn = el('button', 'hand-btn', label);
    if (fontSize) { btn.style.fontSize = fontSize; }
    btn.addEventListener('click', () =>
    {
        btn.textContent = `~~ ${label} ~~`;
        setTimeout(() => { btn.textContent = label; }, 300);
        if (onClick) { onClick(); }
    });
    layer.add(place(btn, x, y));
    return btn;
}
