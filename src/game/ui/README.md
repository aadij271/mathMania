# UI

The game's hand-drawn look comes from two places:
- **Canvas drawing:** `sketch.js` draws paper, pen lines and shapes inside Phaser.
- **The PAPYRUS kit:** its HTML and CSS supply the menus, buttons and dialogue, laid over the canvas as real DOM.

| File | What it is |
|---|---|
| `sketch.js` | Canvas helpers: torn graph paper, wobbly pen outlines, marker underlines, the shared fonts |
| `papyrus/papyrus.js` | Builders for the PAPYRUS kit's menu, modal, dialogue strip and button |
| `papyrus/papyrus.css` | The kit's styles (only the parts the game uses) plus Math Mania's own rules |
| `papyrus/kit/` | The kit's license and readme |
| `labyrinth.js` | HUD pieces and the colour palette shared by the Limit Labyrinth levels |

## sketch.js

**Fonts and colours.** `HAND` (Patrick Hand) is for body text, `TITLE` (Patrick Hand SC) for headings and `DISPLAY` (Indie Flower) for big titles; all are loaded in `index.html`. `DESK` is the dark desk colour behind the paper. `hex('#f0c33c')` turns a CSS colour into a Phaser number. `W` and `H` are the game's size.

**Leaving a scene.** `fadeTo(scene, key, data)` fades the camera out, then starts `key`. It sets `scene.leaving`, so repeat clicks do nothing; reset `this.leaving = false` in `create()`.

**Boiling lines.** The sketchbook style is that drawings never sit still: outlines redraw with a slightly new wobble a few times a second.

```js
boil(scene, graphics, (g, rnd) => {
    strokeLines(g, wobblyCircle(x, y, 24, rnd));
}, { seed: 3, fps: 7 });
```

Take all of the wobble from `rnd`. It's a seeded random that changes each frame, which keeps every frame different but the loop repeatable. `seeded(n)` gives the same kind of random for drawings that should stay still.

**Paper and shapes:**

| Function | What it does |
|---|---|
| `makeSheetTexture` | A torn sheet of graph paper with the desk showing past its edges (`tile: true` makes it repeat sideways) |
| `wobblyRectPoints`, `wobblyCircle`, `penRect` | Hand-drawn outlines |
| `wobblyBox` | A filled wobbly rectangle with a wobbly outline (cards) |
| `jitter` | Nudges each point a little, for a shaky hand-drawn line |
| `markerLine` | A felt-tip underline; `t` from 0 to 1 draws it in |
| `bezierPoints`, `strokeLines`, `strokeDashed` | Lower-level curves and strokes |
| `reduceMotion()` | True if the player asked their system for less motion; `boil` then draws one still frame |

## PAPYRUS

Every scene that uses the kit makes one overlay layer, then adds pieces to it:

```js
import { papyrusLayer, handButton, sketchDialogue, sketchModal, sketchMenu } from '../ui/papyrus/papyrus';

const ui = papyrusLayer(this, { theme: 'cave' });     // 'cave' = light ink for dark pages
handButton(ui, '←', { x: 24, y: 18, onClick: () => this.back() });
const caption = sketchDialogue(ui, { x: 190, y: 588, width: 900 });
caption.say('One line of narration.');
sketchModal(ui, { title: 'Done!', body: 'Back to the map.', onClose }).open();
```

| Builder | Gives you |
|---|---|
| `papyrusLayer` | A 1280x720 overlay that scales with the game and follows the main camera's fades. It's removed with the scene. |
| `sketchMenu` | Title, marker underline, optional tagline, and a menu list with the red pen circle on hover |
| `sketchModal` | The kit's hand-drawn popup, with `open()` and `close()` |
| `sketchDialogue` | A notebook-paper caption strip that types out one line of narration; `say()`, `hide()`, `show()` |
| `handButton` | The rough pen-rectangle button |

Clicks pass through the overlay to the canvas except on the kit's controls.

The kit is by cotara_gold, licensed CC BY 4.0: keep the credit in `papyrus.js`, `papyrus.css` and the main README. The kit's HUD, inventory and pause menu aren't ported; they're in the original download if needed later.

## labyrinth.js

These pieces are shared by the Limit Labyrinth levels. `C` is their palette: dark purples, light ink, gold.

| Function | What it does |
|---|---|
| `limitCard` | The pen-drawn "lim x→a f(x) = ?" card; returns the answer text so it can be filled in |
| `objectiveBanner` | The strip at the top that always says what to do next; `say()` ignores repeats |
| `narrate(scene, lines)` | Plays lines one after another in the scene's caption strip. Needs `scene.caption` (a `sketchDialogue`) and `scene.narration`. |
| `progressCircles` | One pen circle per goal, filled gold as each is met |
| `planeRulers` | x and y rulers on the screen edges that follow the camera, plus a readout of where the player stands. `hideV(true)` hides the height while the path is dark. |
| `stationMarker` | A point on the path that lights up once walked past |
| `showTitle` | The level title card that fades on its own |
| `lightLantern`, `drawGate` | Lighting a lantern (made by `makeWallLantern` in `maze/mazeRender.js`) and the way-out door |
