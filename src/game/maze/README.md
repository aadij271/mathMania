# Maze: how the Limit Labyrinth is built

Limit Labyrinth I ("Closing In") is a top-down maze on a coordinate plane. Its corridors are graphs of functions, joined end to end into **one unbroken path**. There are no forks or dead ends. The path is split into five chambers. In each one, the path runs toward x = a and goes dark before it gets there, and an invisible seal stops the player at x = a until they pick the point the path is heading for.

The level lives in four places:

| Where | What it holds |
|---|---|
| `src/game/world/ll1Layout.js` | The maths: every function, each chamber's puzzle, the start and exit |
| `tools/gen-ll1-scene.mjs` | Turns that data into a Phaser Editor scene |
| `src/game/scenes/LimitLabyrinth1.scene` | The level in Phaser Editor; where each piece stands |
| `src/game/scenes/LimitLabyrinth1.js` | The game logic and all the text the player reads |

This folder holds the building blocks (the prefabs) and the code that draws the maze.

## The pieces (prefabs)

Each prefab is a `.scene` file for Phaser Editor plus a `.js` file the editor compiles from it. They carry data only: the game hides them and reads the layout off them.

| Prefab | Properties | Moving it in the editor |
|---|---|---|
| `CurveCorridor` | `fn` (a key of `FUNCS`), `xFrom`, `xTo`, `radius` | Does nothing: a curve is always where its formula puts it. Edit the numbers instead. |
| `Room` | `radius` | Moves it |
| `Lantern` | – | Moves it (where the player stands to light it) |
| `Gate` | – | Moves it (the way out) |

Every piece has a `tag` that the code looks up: `start`, `c0.path` to `c4.path`, `exit`, `lantern0` to `lantern4`, `gate`. Keep the tags when editing.

## Changing the level

**Change the text, hints or answers.** Everything the player reads is in `TEXT` at the top of `LimitLabyrinth1.js`. Each chamber has:

- `banner`: what to do
- `hints`: one per wrong answer, keyed by the value picked
- `explain`: shown after the right answer
- `after`: the next instruction

**Change a puzzle.** Edit its entry in `CHAMBERS` in `ll1Layout.js`:

| Field | Meaning |
|---|---|
| `f`, `formula` | The path's function, and how it's written on screen |
| `from`, `a` | Where the chamber starts, and the x the path closes in on |
| `darkFrom` | Where the path goes dark |
| `answers`, `correct` | The y values offered (bottom to top) and the right one |
| `table` | `true` shows a table of values as the player closes in; `false` shows the formula |
| `rows` | The table's rows, and the stations lit along the path, as distances before a |

**Change the path's shape.** Edit `FUNCS` and `CHAMBERS`, keeping each function starting exactly where the last one ended (the joins are listed above `FUNCS`). Then regenerate:

```bash
node tools/gen-ll1-scene.mjs
```

The generator checks that no two corridors sit close enough for their walls to merge, and stops if they do. It then rewrites the prefabs, `LimitLabyrinth1.scene`, and the compiled part of `LimitLabyrinth1.js`.

> **Warning:** regenerating **overwrites** `LimitLabyrinth1.scene`. Anything moved by hand in Phaser Editor is lost.

**Move things by hand.** Open the project folder in [Phaser Editor](https://phaser.io/editor), open `src/game/scenes/LimitLabyrinth1.scene`, move pieces and save. The editor recompiles `editorCreate()` at the top of `LimitLabyrinth1.js`. Only the code between `START-USER-CODE` and `END-USER-CODE` is hand-written, so don't edit outside it. In dev, corridors that end up too close together are reported in the browser console.

## What happens at runtime

1. `editorCreate()` places the prefabs, and the scene hides them.
2. `layoutFromObjects()` in `ll1Layout.js` turns them into chambers (path points, seal, stations, dark stretch) and corridor pieces.
3. A `PathMaze` (see [world](../world/README.md)) keeps the player inside the corridors. The seals at x = a are PathMaze barriers, not gaps in the floor, so the path always looks whole.
4. `mazeRender.js` draws it all.

## Drawing (`mazeRender.js`)

| Function | Draws |
|---|---|
| `drawMaze(scene, pieces, { plane, w, h })` | One canvas texture: dark rock, stone walls with a lit lip, and a flagstone floor that is the coordinate plane, with its grid and axes. |
| `drawCurves(scene, curves)` | The graph each corridor follows, inked down its middle, with a few chevrons pointing the way x grows |
| `drawDark(scene, lines, { key })` | A smooth, soft-edged band of shadow over a stretch of path; fade it out once the chamber is solved |
| `makeWallLantern(scene, x, y)` | A lantern in a niche beside the path, lit with `lightLantern()` from `ui/labyrinth.js` |

`shared.js` turns a `CurveCorridor`'s properties into points (`curvePts`). It's shared with the generator, so it imports nothing from Phaser.

## Design rules

- One contiguous path made only of function graphs: no forks, side passages, dead ends or straight connector halls.
- An answer is a point the function heads for, picked at the seal, never a corridor to walk down.
- Hide the path with smooth dark bands, not blobs.
- Keep the screen uncluttered.
