// Vite settings for development (`npm run dev`): serves the game at
// http://localhost:8080 with live reload, and keeps Phaser in its own chunk.
// The production build uses config.prod.mjs instead.

import { defineConfig } from 'vite';

export default defineConfig({
    base: './',
    build: {
        rollupOptions: {
            output: {
                manualChunks: {
                    phaser: ['phaser']
                }
            }
        },
    },
    server: {
        port: 8080
    }
});
