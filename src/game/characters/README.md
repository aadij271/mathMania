# Characters

The player is a young apprentice mage, drawn entirely in code in the game's sketchbook style: wobbly ink outlines that "boil" (redraw with a new wobble a few times a second), colored-pencil fills slightly off-register, and hatching on the far side. There's no image file for the character anywhere.

| File | What it is |
|---|---|
| `MazePlayer.js` | The top-down player for maze levels (8-way movement, no gravity), plus `readControls()` |
| `body.js` | Draws the side-on mage on an animation pose (`drawCharacter`) |
| `topDownMage.js` | Draws the mage from straight above (`drawTopDownMage`) |
| `wizardSprite.js` | Bakes the side-on mage into textures for cutscenes |

## Using the player

An invisible box carries the arcade physics body, and the figure is redrawn on top of it every frame. Use `player.box` for colliders and camera follow, and `player.body` for the physics body.

```js
import { MazePlayer, readControls } from '../characters/MazePlayer';

this.player = new MazePlayer(this, x, y);
this.maze.attach(this.player.body);              // a PathMaze keeps it inside the corridors

update (time, delta) {
    this.player.update(delta, readControls(this));
}
```

`readControls(scene)` returns `{ left, right, up, down, walk }` from the arrow keys or WASD, with Shift to walk. To freeze the player, pass an input with everything `false`.

## Animation

The side-on mage (cutscenes) is posed from `../data/stickman.json`. The poses come from the `.styk` files in [`animations/`](../../../animations/README.md). After editing one, rerun `animations/tools/export.py` to update `stickman.json`.

## Colours

Every drawing function takes a `look`, a palette with keys like `skin`, `hair`, `robe`, `wand` and `ink`. `DEFAULT_LOOK` in `body.js` is the standard mage. Pass a different one to recolour the character.

## Cutscene sprite

Redrawing the mage every frame is fine for one player, but cutscenes use ordinary sprites:

```js
import { makeWizardAnims, WIZARD } from '../characters/wizardSprite';

makeWizardAnims(scene);                          // once per scene; safe to repeat
const wiz = scene.add.sprite(x, y, WIZARD.stand).setOrigin(...WIZARD.origin);
wiz.setScale(WIZARD.scaleFor(0.5));              // half the authored size
wiz.play(WIZARD.walk);
```

The poses face left, so set `flipX` to face right. The walk looks right at `WIZARD.walkSpeed(size)` px/s; move faster and raise `sprite.anims.timeScale` to match, or the feet slide.
