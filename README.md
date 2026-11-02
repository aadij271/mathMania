# Math Mania

A math game built with [Phaser](https://github.com/phaserjs/phaser) and [Vite](https://vitejs.dev), with a hand-drawn paper look. Scenes include a main menu, a playground, and Calculus Caverns.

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
| `public/` | Static assets and global styles |
| `src/main.js` | Application bootstrap |
| `src/game/main.js` | Game config and scene list |
| `src/game/scenes/` | Boot, Preloader, Launch, MainMenu, Game, Playground, CalculusCaverns, GameOver |
| `src/game/ui/` | UI helpers (sketch drawing) |
| `src/game/backgrounds/` | Paper texture background |
| `vite/` | Dev and production Vite configs |

## Credits

Started from the [Phaser Vite template](https://github.com/phaserjs/template-vite) (MIT). Phaser is © Phaser Studio Inc.
