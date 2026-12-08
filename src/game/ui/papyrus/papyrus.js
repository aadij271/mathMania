// PAPYRUS - Hand-Drawn Sketchbook HTML5 UI Kit, by cotara_gold (CC BY 4.0).
// https://cotara-gold.itch.io/papyrus-hand-drawn-sketchbook-html5-ui-kit

import './papyrus.css';

const W = 1280;
const H = 720;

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

export function sketchMenu (layer, { title, titleSize, tagline, items, x, y, paper = false, splats = true })
{
    const wrap = el('div', paper ? 'paper-wrapper' : 'pp-left');
    const inner = paper ? el('div', 'paper') : wrap;
    if (paper) { wrap.appendChild(inner); }

    if (splats)
    {
        splatters(inner, [ [ 4, 5, { top: 20, left: 80 } ], [ 3, 3, { top: 25, left: 88 } ], [ 6, 5, { bottom: 40, right: 30 } ] ]);
    }

    if (title)
    {
        const h = el('h1', 'header-title', title);
        if (titleSize) { h.style.fontSize = titleSize; }
        inner.appendChild(h);
    }
    if (tagline) { inner.appendChild(el('div', 'pp-tagline', tagline)); }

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
    inner.appendChild(list);

    if (paper)
    {
        const onMove = (e) =>
        {
            const xAxis = (window.innerWidth / 2 - e.pageX) / 40;
            const yAxis = (window.innerHeight / 2 - e.pageY) / 40;
            wrap.style.transform = `rotateY(${xAxis}deg) rotateX(${yAxis}deg)`;
        };
        document.addEventListener('mousemove', onMove);
        layer.dom.once('destroy', () => document.removeEventListener('mousemove', onMove));
    }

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

export function sketchDialogue (layer, { name, portrait = true, caption = false, x, y, width = 850 } = {})
{
    const wrap = el('div', 'dialogue-wrapper pp-fade');
    wrap.style.width = `${width}px`;
    wrap.style.maxWidth = 'none';
    const box = el('div', caption ? 'dialogue-paper pp-caption' : 'dialogue-paper');

    if (!caption)
    {
        splatters(box, [ [ 5, 6, { top: 30, left: 15 } ], [ 3, 3, { top: 38, left: 24 } ], [ 7, 5, { bottom: 20, right: 80 } ] ]);
        if (portrait) { box.appendChild(el('div', 'portrait-box')); }
    }

    const content = el('div', 'dialogue-content');
    const nameEl = name ? el('div', 'character-name', name) : null;
    const text = el('div', 'dialogue-text');
    const arrow = el('div', 'prompt-arrow', '▼');
    if (nameEl) { content.appendChild(nameEl); }
    content.appendChild(text);
    if (!caption) { content.appendChild(arrow); }
    box.appendChild(content);
    wrap.appendChild(box);
    layer.add(place(wrap, x, y));

    let lines = [];
    let lineIndex = 0;
    let isTyping = false;
    let typeTimeout = null;
    let charIndex = 0;
    let done = null;

    function typeChar ()
    {
        const current = lines[lineIndex];
        if (charIndex < current.length)
        {
            text.textContent += current.charAt(charIndex);
            charIndex++;

            let delay = Math.random() * 40 + 20;

            const lastChar = current.charAt(charIndex - 1);
            if ([ '.', '!', '?', ',' ].includes(lastChar)) { delay += 250; }

            typeTimeout = setTimeout(typeChar, delay);
        }
        else
        {
            finishLine();
        }
    }

    function startTyping ()
    {
        isTyping = true;
        charIndex = 0;
        text.textContent = '';
        arrow.classList.remove('visible');
        clearTimeout(typeTimeout);
        typeChar();
    }

    function completeLineImmediately ()
    {
        clearTimeout(typeTimeout);
        text.textContent = lines[lineIndex];
        finishLine();
    }

    function finishLine ()
    {
        isTyping = false;
        arrow.classList.add('visible');
    }

    const api = {
        node: wrap,
        say (what, onDone)
        {
            lines = Array.isArray(what) ? what : [ what ];
            lineIndex = 0;
            done = onDone || null;
            api.show();
            startTyping();
        },
        next ()
        {
            if (isTyping) { completeLineImmediately(); return; }
            if (lineIndex + 1 < lines.length) { lineIndex++; startTyping(); return; }
            if (done) { const d = done; done = null; d(); }
        },
        hide () { wrap.style.opacity = '0'; },
        show () { wrap.style.opacity = '1'; },
        stop () { clearTimeout(typeTimeout); isTyping = false; }
    };

    if (!caption) { box.addEventListener('click', () => api.next()); }
    layer.dom.once('destroy', () => clearTimeout(typeTimeout));
    wrap.style.opacity = '0';
    return api;
}

export function handButton (layer, label, { x, y, onClick, parent, fontSize } = {})
{
    const btn = el('button', 'hand-btn', label);
    if (fontSize) { btn.style.fontSize = fontSize; }
    btn.addEventListener('click', () =>
    {
        btn.textContent = `~~ ${label} ~~`;
        setTimeout(() => { btn.textContent = label; }, 300);
        if (onClick) { onClick(); }
    });
    if (parent) { parent.appendChild(btn); }
    else { layer.add(place(btn, x, y)); }
    return btn;
}
