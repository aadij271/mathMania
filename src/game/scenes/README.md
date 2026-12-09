# Scenes

Every screen and level is a Phaser scene in this folder, registered in `../main.js`. Boot runs first; any scene can be opened directly with `?scene=<key>` in the URL.

| Scene | What it is |
|---|---|
| `Boot.js` | Waits up to 3 s for the hand-drawn fonts so no text renders in a fallback face, then starts `Launch`, or the scene named by `?scene=`. |
| `Launch.js` | Subject select: pen-drawn cards on a torn sheet of graph paper. Only Calculus is open; the others show a "not yet" note. |
| `CalculusCaverns.js` | The world's title screen. The floor breaks, the page falls down a shaft and lands underground, then the PAPYRUS menu appears. Any click or key skips the fall. "Story Mode" opens the map. |
| `StoryMap.js` | A trail of level circles winding across the cave floor, grouped by cavern section. Scrolls with the arrow keys, mouse wheel or dragging. |
| `Prologue.js` | The opening cutscene (gold circle on the map). A walk down into the caverns, then a pseudo-3D flight past all eight sections. |
| `LimitLabyrinth1.js` | Limit Labyrinth I, "Closing In": a top-down maze along one path of function graphs, five chambers that each ask which point the path is heading for. See the [maze README](../maze/README.md). |

## The story map

The map's sections and levels come from `GROUPS` at the top of `StoryMap.js`:

```js
{ name: 'Limit Labyrinth', count: 4, scenes: [ 'LimitLabyrinth1' ] },
```

`count` is how many circles the section has; `scenes` lists the scene each circle opens, in order. Circles with no scene aren't playable yet and shake when chosen.

## Adding a level

1. Create the scene here and add it to the `scene` list in `../main.js`.
2. Add its key to the right group's `scenes` in `StoryMap.js`.
3. The map starts it with `{ from: 'StoryMap', at: i }`. Keep `data.at` and send the player back with it, moving one circle on when they finish:

   ```js
   fadeTo(this, 'StoryMap', { at: this.mapIndex + (finished ? 1 : 0) });   // from ui/sketch.js
   ```

Phaser reuses a scene object each time it starts, so reset any state from the last visit at the top of `create()` (the existing levels set flags like `this.leaving = false` there).

## Prologue notes

- `SHOW_TEXT` near the top is a switch for the captions, signpost label and "click to continue" hint. It's currently `false`. The chamber titles have their own switch, `SHOW_TITLES`, and `STOP_MS` is how long the camera stays at each chamber.
- `SECTIONS` lists the eight chambers in order. Each `look` picks a chamber builder further down the file.
- The tunnel is redrawn every frame by `render3D()`: `geo()` adds real 3D polygons and lines, `part()` adds flat billboards that scale with distance, and ticks draw moving things like the maze spark and lake ripples.
