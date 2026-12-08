// Generates the Limit Labyrinth I scene and its prefabs for Phaser Editor from world/ll1Layout.js.
// Running it again OVERWRITES the editor's LimitLabyrinth1.scene.

import { randomUUID } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
    plane, WORLD, CHAMBERS, START, EXIT, R, checkClearances, layoutFromObjects
} from '../src/game/world/ll1Layout.js';
import { corridorPts, curvePts } from '../src/game/maze/shared.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const MAZE_DIR = join(ROOT, 'src/game/maze');
const SCENES_DIR = join(ROOT, 'src/game/scenes');

const META = { app: 'Phaser Editor 2D', url: 'https://phasereditor2d.com', contentType: 'phasereditor2d.core.scene.SceneContentType', version: 5 };

const str = (name, def = '') => ({ name, type: 'string', def });
const num = (name, def) => ({ name, type: 'number', def });
const bool = (name, def) => ({ name, type: 'boolean', def });

const PREFABS = [
    {
        name: 'Corridor', child: { shape: 'rectangle', w: 24, h: 24, color: 0x8f74e6 },
        props: [ str('tag'), str('points'), num('radius', R), bool('open', true) ],
        doc: 'A straight-sided passage along a list of plane points "u,v u,v ...". Drag it to shift the whole passage.',
        imports: "import { corridorPts } from './shared.js';",
        user: "kind = 'corridor';\n\tget pts () { return corridorPts(this); }"
    },
    {
        name: 'CurveCorridor', child: { shape: 'rectangle', w: 24, h: 24, color: 0xf0c33c },
        props: [ str('tag'), str('fn'), num('xFrom', 0), num('xTo', 1), str('start'), num('radius', R), bool('open', true) ],
        doc: 'A passage that follows the graph of the function `fn` (a key of FUNCS in world/ll1Layout.js) from x = xFrom to xTo. Leave its position alone: the curve is where the formula says.',
        imports: "import { curvePts } from './shared.js';",
        user: "kind = 'curve';\n\tget pts () { return curvePts(this); }"
    },
    {
        name: 'Room', child: { shape: 'ellipse', w: 120, h: 120, color: 0x34295a },
        props: [ str('tag'), num('radius', 60) ],
        doc: 'A round chamber centred on the object (the start room).',
        user: "kind = 'room';\n\topen = true;"
    },
    {
        name: 'Lantern', child: { shape: 'rectangle', w: 16, h: 22, color: 0xf0c33c },
        props: [ str('tag') ],
        doc: 'A lantern that is a checkpoint once lit. The object is where the mage stands to light it.',
        user: "kind = 'lantern';"
    },
    {
        name: 'Gate', child: { shape: 'ellipse', w: 92, h: 92, color: 0xf0c33c },
        props: [ str('tag') ],
        doc: 'The way out.',
        user: "kind = 'gate';"
    }
];

const prefabId = new Map(PREFABS.map((p) => [ p.name, randomUUID() ]));
const q = (v) => JSON.stringify(v);

function childJs (c)
{
    const make = c.shape === 'text'
        ? `scene.add.text(0, 0, ${q(c.text)})`
        : `scene.add.${c.shape}(0, 0, ${c.w}, ${c.h})`;
    const lines = [ `// shape`, `const shape = ${make};` ];
    if (c.shape !== 'text')
    {
        lines.push('shape.isFilled = true;', `shape.fillColor = ${c.color};`, 'shape.fillAlpha = 0.6;');
    }
    lines.push('this.add(shape);');
    return lines.map((l) => `\t\t${l}`).join('\n');
}

function prefabJs (p)
{
    const fields = p.props.map((f) => `\t/** @type {${f.type}} */\n\t${f.name} = ${q(f.def)};`).join('\n');
    return `import * as Phaser from 'phaser';
${p.imports || ''}${p.imports ? '\n' : ''}
/* START OF COMPILED CODE */

/**
 * ${p.doc}
 */
export default class ${p.name} extends Phaser.GameObjects.Container {

	constructor(scene, x, y) {
		super(scene, x ?? 0, y ?? 0);

${childJs(p.child)}

		/* START-USER-CTR-CODE */
		/* END-USER-CTR-CODE */
	}

${fields}

	/* START-USER-CODE */

	${p.user}

	/* END-USER-CODE */
}

/* END OF COMPILED CODE */
`;
}

function prefabScene (p)
{
    return {
        id: prefabId.get(p.name),
        sceneType: 'PREFAB',
        settings: {
            exportClass: true, autoImport: true, preloadMethodName: 'preload', createMethodName: 'editorCreate',
            compilerOutputLanguage: 'JAVASCRIPT', borderWidth: 200, borderHeight: 200, superClassName: 'Phaser.GameObjects.Container'
        },
        displayList: [
            {
                type: p.child.shape === 'ellipse' ? 'Ellipse' : 'Rectangle',
                id: randomUUID(), label: 'shape', x: 0, y: 0, width: p.child.w, height: p.child.h,
                isFilled: true, fillColor: p.child.color, fillAlpha: 0.6
            }
        ],
        plainObjects: [],
        prefabProperties: p.props.map((f) => ({
            name: f.name, label: f.name, tooltip: '', defValue: String(f.def), customDefinition: false, type: { id: f.type }
        })),
        meta: META
    };
}

const P = plane.point;
const r3 = (n) => +n.toFixed(3);
const list = (...pts) => pts.map((p) => `${r3(p.u)},${r3(p.v)}`).join(' ');
const OX = plane.ox;
const OY = plane.oy;

const objs = [];
const put = (prefab, label, x, y, props) => { objs.push({ prefab, label, x, y, props }); return objs[objs.length - 1]; };
const room = (tag, p, radius) => put('Room', tag, p.x, p.y, { tag, radius });
const corridor = (tag, pts, open = true, radius = R) => put('Corridor', tag, OX, OY, { tag, points: list(...pts), radius, open });
const curve = (tag, fn, xFrom, xTo, { start, radius = R } = {}) => put('CurveCorridor', tag, OX, OY, { tag, fn, xFrom, xTo, ...(start ? { start: list(start) } : {}), radius });
const at = (prefab, tag, p, extra = {}) => put(prefab, tag, p.x, p.y, { tag, ...extra });

const start = P(START.u, START.v);
room('start', start, R);
at('Gate', 'gate', P(EXIT.u, EXIT.v));

CHAMBERS.forEach((def, i) => curve(`c${i}.path`, `c${i}`, i === 0 ? START.u : def.from, def.a));
curve('exit', `c${CHAMBERS.length - 1}`, CHAMBERS[CHAMBERS.length - 1].a, EXIT.u);

CHAMBERS.forEach((def, i) =>
{
    const u = i === 0 ? 0.1 : def.from + 0.4;
    at('Lantern', `lantern${i}`, P(u, def.f(u)));
});

const asLayoutObject = (o) =>
{
    const p = o.props;
    const base = { prefab: o.prefab, tag: p.tag, x: o.x, y: o.y, radius: p.radius, open: p.open ?? true };
    switch (o.prefab)
    {
        case 'Corridor': return { ...base, kind: 'corridor', pts: corridorPts({ x: o.x, y: o.y, points: p.points }) };
        case 'CurveCorridor': return { ...base, kind: 'curve', pts: curvePts({ fn: p.fn, xFrom: p.xFrom, xTo: p.xTo, start: p.start }) };
        case 'Room': return { ...base, kind: 'room' };
        case 'Lantern': return { ...base, kind: 'lantern' };
        case 'Gate': return { ...base, kind: 'gate' };
    }
    throw new Error(`unknown prefab ${o.prefab}`);
};

const layout = layoutFromObjects(objs.map(asLayoutObject));
const bad = checkClearances(layout.pieces);
if (bad.length)
{
    console.error('Corridors too close together:');
    bad.forEach((b) => console.error(`  ${b.a} / ${b.b}: gap ${b.gap}, need ${b.need}`));
    process.exit(1);
}
const off = layout.pieces.filter((p) => p.pts.some((pt) => pt.x < 40 || pt.y < 40 || pt.x > WORLD.w - 40 || pt.y > WORLD.h - 40));
if (off.length) { console.warn('Near the edge of the world:', off.map((p) => p.tag).join(', ')); }

PREFABS.forEach((p) =>
{
    writeFileSync(join(MAZE_DIR, `${p.name}.scene`), JSON.stringify(prefabScene(p), null, '\t') + '\n');
    writeFileSync(join(MAZE_DIR, `${p.name}.js`), prefabJs(p));
});

const sceneFile = {
    id: randomUUID(),
    sceneType: 'SCENE',
    settings: {
        exportClass: true, autoImport: true, preloadMethodName: 'preload', createMethodName: 'editorCreate',
        compilerOutputLanguage: 'JAVASCRIPT', borderWidth: WORLD.w, borderHeight: WORLD.h,
        snapEnabled: true, snapWidth: 50, snapHeight: 50, superClassName: 'Phaser.Scene'
    },
    displayList: objs.map((o) => ({ prefabId: prefabId.get(o.prefab), id: randomUUID(), label: o.label, x: r3(o.x), y: r3(o.y), ...o.props })),
    plainObjects: [],
    meta: META
};
writeFileSync(join(SCENES_DIR, 'LimitLabyrinth1.scene'), JSON.stringify(sceneFile, null, '\t') + '\n');

const varName = (label) => label.replace(/[^A-Za-z0-9]+(.)?/g, (m, c) => (c ? c.toUpperCase() : '')).replace(/^(\d)/, '_$1');
const used = new Set();
const names = objs.map((o) =>
{
    let n = varName(o.label);
    while (used.has(n)) { n += '_'; }
    used.add(n);
    return n;
});
const body = objs.map((o, i) =>
{
    const v = names[i];
    const props = Object.entries(o.props).map(([ k, val ]) => `\t\t${v}.${k} = ${q(val)};`).join('\n');
    return `\t\t// ${v}\n\t\tconst ${v} = new ${o.prefab}(this, ${r3(o.x)}, ${r3(o.y)});\n\t\tthis.add.existing(${v});\n${props}`;
}).join('\n\n');
const imports = [ ...new Set(objs.map((o) => o.prefab)) ].map((n) => `import ${n} from "../maze/${n}.js";`).join('\n');

const compiled = `/* START OF COMPILED CODE */

${imports}
/* START-USER-IMPORTS */
/* END-USER-IMPORTS */

export default class LimitLabyrinth1 extends Phaser.Scene {

	constructor() {
		super("LimitLabyrinth1");

		/* START-USER-CTR-CODE */
		/* END-USER-CTR-CODE */
	}

	/** @returns {void} */
	editorCreate() {

${body}

		this.events.emit("scene-awake");
	}

	/* START-USER-CODE */`;

const jsPath = join(SCENES_DIR, 'LimitLabyrinth1.js');
const src = readFileSync(jsPath, 'utf8');
const a = src.indexOf('/* START OF COMPILED CODE */');
const b = src.indexOf('/* START-USER-CODE */');
if (a < 0 || b < 0) { console.error('LimitLabyrinth1.js has no compiled-code markers yet; add them first.'); process.exit(1); }
// Keep whatever the user wrote in the imports and constructor regions
const keepImports = /\/\* START-USER-IMPORTS \*\/([\s\S]*?)\/\* END-USER-IMPORTS \*\//.exec(src);
const keepCtr = /\/\* START-USER-CTR-CODE \*\/([\s\S]*?)\/\* END-USER-CTR-CODE \*\//.exec(src);
let out = compiled;
if (keepImports) { out = out.replace(/\/\* START-USER-IMPORTS \*\/[\s\S]*?\/\* END-USER-IMPORTS \*\//, `/* START-USER-IMPORTS */${keepImports[1]}/* END-USER-IMPORTS */`); }
if (keepCtr) { out = out.replace(/\/\* START-USER-CTR-CODE \*\/[\s\S]*?\/\* END-USER-CTR-CODE \*\//, `/* START-USER-CTR-CODE */${keepCtr[1]}/* END-USER-CTR-CODE */`); }
writeFileSync(jsPath, src.slice(0, a) + out + src.slice(b + '/* START-USER-CODE */'.length));

console.log(`${objs.length} objects, ${layout.pieces.length} corridor pieces, no clearance problems.`);
