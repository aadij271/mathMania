# World

Physics and geometry for levels whose shapes Arcade physics can't handle on its own. Arcade only does rectangles, so these modules correct the player's body after every physics step instead.

| File | What it is |
|---|---|
| `pathMaze.js` | `PathMaze`: corridor mazes seen from above |
| `plane.js` | `makePlane`: converts between plane coordinates and world pixels; `nearestOnSeg` |
| `ll1Layout.js` | Limit Labyrinth I's puzzle data and layout checks (see the [maze README](../maze/README.md)) |

## PathMaze

The body is kept inside the union of the corridors, so the walls are wherever there's no corridor. The point kept inside is the body's centre, inset by half its width, so the whole figure stays on the floor.

```js
const maze = new PathMaze(scene);
maze.add(points, 28);                       // corridor along a polyline, half-width 28 px
maze.add([ { x, y } ], 60);                 // a single point makes a round room
const seal = maze.addBarrier(x, y);         // an invisible wall across a corridor at x
maze.removeBarrier(seal);
maze.attach(player.body);
```

A barrier stops anything coming from the left at line x, within 70 px of y. The floor stays open on both sides, so the path still looks whole; the Limit Labyrinth uses barriers as the seals at x = a. Against a wall, the body slides along it instead of stopping dead.

## The coordinate plane

Levels about graphs put a real coordinate plane over the world. One unit is `unit` px, and y grows upward on the plane but downward on screen.

```js
const plane = makePlane({ ox: 200, oy: 1000, unit: 100 });   // world px of the origin
plane.wx(4); plane.wy(3);        // plane -> world
plane.toU(px); plane.toV(py);    // world -> plane
plane.point(4, 3);               // { x, y, u, v }: both coordinate systems at once
```

With the origin on a multiple of 100 and a unit of 100, the plane's grid lines land on the graph paper's heavy lines.

`plane.js` and `ll1Layout.js` import nothing from Phaser on purpose: `tools/gen-ll1-scene.mjs` runs them from plain Node.
