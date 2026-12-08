# Math Mania

A math game built with [Phaser](https://github.com/phaserjs/phaser) and [Vite](https://vitejs.dev), with a hand-drawn paper look. Scenes include a launch screen, a story map, a prologue, Calculus Caverns and the Limit Labyrinth.

## Getting started

Requires [Node.js](https://nodejs.org).

```bash
npm install
npm run dev     # dev server at http://localhost:8080
npm run build   # production build in dist/
```

## Project structure

| Path | Description |
|------|-------------|
| `index.html` | Page that hosts the game |
| `public/` | Favicon, global styles, and the Phaser Editor asset pack |
| `src/main.js` | Application bootstrap |
| `src/game/main.js` | Game config and scene list |
| `src/game/scenes/` | Boot (waits for fonts, honours `?scene=`), Launch, StoryMap, Prologue, Playground, CalculusCaverns, LimitLabyrinth1 (top-down maze), LimitLabyrinthGaps (side-scroller, unused for now) |
| `src/game/world/` | `graphFloor.js`: floors shaped like function graphs (with pits) for the platformer levels; `pathMaze.js`: corridor walls for the top-down maze; `ll1Layout.js`: Limit Labyrinth I's puzzle data, function table and layout checks |
| `src/game/maze/` | The Phaser Editor prefabs for top-down mazes (`Corridor`, `CurveCorridor`, `Room`, `Lantern`, `Gate`, each a `.scene` plus its compiled `.js`) and `mazeRender.js`, which draws the maze from above |
| `tools/` | `gen-ll1-scene.mjs` generates the Limit Labyrinth I scene and prefabs from `world/ll1Layout.js` |
| `animations/` | StykAnimate source files (`.styk`), previews, and the Python tools that export them to `src/game/data/` |
| `src/game/characters/` | Player, MazePlayer (top-down), the mage drawing, and the baked wizard sprite for cutscenes |
| `src/game/ui/` | Canvas sketch-drawing helpers (`sketch.js`) the PAPYRUS UI kit (`papyrus/`), and `labyrinth.js` (palette, lanterns and question card shared by the Limit Labyrinth levels) |
| `src/game/backgrounds/` | Paper texture background |
| `vite/` | Dev and production Vite configs |

## Editing the Limit Labyrinth in Phaser Editor

Limit Labyrinth I is laid out in [Phaser Editor](https://phaser.io/editor): open this folder as a project, then open `src/game/scenes/LimitLabyrinth1.scene`. Every piece of the maze is a prefab instance with a `tag` the code looks up (`c0.path` … `c4.path`, `exit`, `start`, `lantern0`, `gate`, ...), so keep the tags. Moving a `Room`, `Lantern` or `Gate` moves it in the game. The level is one unbroken path with no forks. A `Corridor` stores its points as plane coordinates (`"u,v u,v"`) and moves as a whole; a `CurveCorridor` follows its function (`fn`, from `xFrom` to `xTo`) wherever it is dragged, so edit those numbers instead. Saving recompiles the `.js` files; the level's logic is below `START-USER-CODE` in `LimitLabyrinth1.js`. Corridors that are too close together are reported in the browser console in dev. The answers and formulas themselves live in `world/ll1Layout.js`.

`node tools/gen-ll1-scene.mjs` rebuilds the scene from code and overwrites the editor's version, so only use it to start over.

## Credits

Started from the [Phaser Vite template](https://github.com/phaserjs/template-vite) (MIT). Phaser is © Phaser Studio Inc.

Menus, buttons, dialogue and other UI use the [PAPYRUS Hand-Drawn Sketchbook UI Kit](https://cotara-gold.itch.io/papyrus-hand-drawn-sketchbook-html5-ui-kit) by cotara_gold, licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The original kit files are in `src/game/ui/papyrus/kit/`.
