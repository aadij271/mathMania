# Math Mania

Math Mania is a math adventure game that runs in a web browser. Everything on screen is drawn by code in a hand-sketched style on graph paper. The first world is Calculus Caverns. Its first playable section, the Limit Labyrinth, is a maze whose corridors are graphs of functions.

The game is written in JavaScript with the Phaser 4 game framework and built with Vite. Players don't install anything: the build is a folder of static files that any web server can host.

## Requirements

### To run and build the game

- Node.js 18, 20, or 22 or newer. Vite 6 does not support Node 19 or 21. The project was developed on Node 24.22.0.
- npm 8 or newer, which comes with Node.js. Developed with npm 11.19.1.
- Git, to clone the repository.
- An internet connection for `npm install`, and for the Google Fonts the game loads at startup. Without the fonts the game still runs after a 3 second wait, but the text uses a fallback font.

`npm install` downloads the exact library versions listed in `package-lock.json`:

- Phaser 4.0.0, the game framework. It is pinned to exactly this version.
- Vite 6.4.6, the dev server and bundler.
- Terser 5, which minifies the production build.

### To play

- A current desktop version of Chrome, Edge, Firefox or Safari, with JavaScript turned on. The game uses WebGL when it's available; otherwise Phaser falls back to Canvas 2D.
- A keyboard. A mouse or trackpad is also used for menus and answers.

### Hardware

No minimum specs have been measured. These are practical guidelines:

- Any computer from the last several years that runs a modern browser smoothly. The game draws at 1280 by 720 and scales to fit the window, so a screen at least that big looks best.
- About 120 MB of free disk space: roughly 110 MB for `node_modules` after `npm install`, under 1 MB for the repository itself, and about 1.5 MB for a production build.
- 4 GB of RAM is plenty for the dev server and a browser tab.

### Operating system

macOS, Windows or Linux: anything Node.js supports. The project was developed on macOS.

### Optional tools

You only need these to change the player's animations or to edit Limit Labyrinth I visually.

- Python 3 with the Pillow library (`pip install pillow`), for the scripts in `animations/tools/`. Developed with Python 3.13.1 and Pillow 11.0.0.
- The `zstd` command-line tool on your PATH, which the animation scripts use to read and write `.styk` files. Developed with zstd 1.5.7. On macOS, install it with `brew install zstd`.
- StykAnimate (https://app.stykanimate.com), a free web app, to edit the hand-drawn walk animation.
- Phaser Editor, to move Limit Labyrinth I's pieces around visually. The level works without it.

## Getting started

```bash
git clone https://github.com/aadij271/mathMania.git
cd mathMania
npm install
npm run dev
```

Open http://localhost:8080 in your browser. Port 8080 must be free. The dev server reloads the page whenever you save a file.

To make a production build:

```bash
npm run build
```

The finished game is written to `dist/`. Serve that folder with any static web server, for example with `npx vite preview --config vite/config.prod.mjs`. Opening `dist/index.html` straight from disk does not work, because browsers block module scripts on `file://` pages.

## Controls

- Menus and the story map: arrow keys to move, Enter or Space to choose, Esc to go back. The map also scrolls with the mouse wheel or by dragging.
- Levels: arrow keys or WASD to move, Shift to walk slowly, Esc to leave.
- Limit Labyrinth answers: click a point, or press 1, 2 or 3.
- Prologue: Esc, Enter or Space to skip.

To jump straight to a scene while developing, add `?scene=` and the scene's name to the URL, for example http://localhost:8080/?scene=LimitLabyrinth1.

## How the game is put together

Each screen in the game is a Phaser scene, and the player moves through them in this order:

1. Boot waits for the fonts.
2. Launch lets the player pick a subject. Calculus is the only one open.
3. CalculusCaverns is the world's title screen.
4. StoryMap is a scrolling trail of level circles. From there the player can watch the Prologue cutscene or play LimitLabyrinth1, the first level.

The game uses no image files. Paper, ink lines, the mage and the maze are all drawn by code while the game runs. Menus, buttons and caption strips are HTML and CSS from the PAPYRUS UI kit, laid over the game canvas.

## Folder structure

At the top level of the repository:

- `index.html` is the page that hosts the game. It loads the fonts and `src/main.js`.
- `package.json` and `package-lock.json` hold the npm scripts and the exact library versions.
- `vite/` holds two Vite configs: `config.dev.mjs` for the dev server and `config.prod.mjs` for the minified production build.
- `public/` holds files copied into the build unchanged: the favicon, the page stylesheet, and two small files Phaser Editor needs (`publicroot` and `assets/asset-pack.json`).
- `src/` is the game's source code, described below.
- `animations/` holds the player's stick-figure animations as StykAnimate `.styk` files, preview images, and the Python scripts in `animations/tools/` that turn them into game data.
- `tools/gen-ll1-scene.mjs` is a Node script that generates the Limit Labyrinth I files for Phaser Editor from the level's data. Run it with `node tools/gen-ll1-scene.mjs`. It overwrites the existing level scene file.
- `phasereditor2d.config.json` tells Phaser Editor which URL to open when you press play.
- `LICENSE` is the MIT license.

Inside `src/`:

- `src/main.js` starts the game once the page has loaded.
- `src/game/main.js` holds the game settings (size, physics, scaling) and the list of scenes.
- `src/game/scenes/` has one file per screen or level: `Boot.js`, `Launch.js`, `CalculusCaverns.js`, `StoryMap.js`, `Prologue.js` and `LimitLabyrinth1.js`. `LimitLabyrinth1.scene` is the same level in Phaser Editor's format.
- `src/game/characters/` draws the apprentice mage:
  - `MazePlayer.js` is the top-down player, and it also reads the keyboard.
  - `topDownMage.js` draws the mage from above.
  - `body.js` draws the mage from the side.
  - `wizardSprite.js` turns the side view into sprites for cutscenes.
- `src/game/world/` holds level geometry:
  - `pathMaze.js` keeps the player inside the maze corridors.
  - `plane.js` converts between graph coordinates and screen pixels.
  - `ll1Layout.js` holds Limit Labyrinth I's functions, puzzles and layout checks.
- `src/game/maze/` holds the pieces Limit Labyrinth I is built from: `CurveCorridor`, `Room`, `Lantern` and `Gate`, each as a Phaser Editor `.scene` file plus the `.js` file generated from it. It also has `mazeRender.js`, which draws the maze, and `shared.js`, which turns a piece's settings into points.
- `src/game/ui/` holds the drawing and interface code:
  - `sketch.js` has the hand-drawn drawing helpers, the fonts and the scene fades.
  - `labyrinth.js` has the Limit Labyrinth's colours and on-screen pieces.
  - `papyrus/` has the PAPYRUS kit's JavaScript and CSS, with the kit's license in `papyrus/kit/`.
- `src/game/data/stickman.json` holds the animation poses exported from `animations/`. It is generated, so don't edit it by hand: rerun `python3 animations/tools/export.py` instead.

Most folders have their own README explaining how their code works in more detail.

## Credits and license

The code is under the MIT license (see `LICENSE`). The project started from the Phaser Vite template by Phaser Studio Inc., which is also MIT.

Menus, buttons and captions use the PAPYRUS Hand-Drawn Sketchbook UI Kit by cotara_gold (https://cotara-gold.itch.io/papyrus-hand-drawn-sketchbook-html5-ui-kit), under the CC BY 4.0 license.

The player animations were made in StykAnimate (https://app.stykanimate.com).
