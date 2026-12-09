// Vite settings for the production build (`npm run build`), written to dist/.
// Minifies the code with Terser and keeps Phaser in its own chunk.
// base './' lets the built game be hosted from any folder.

import { defineConfig } from 'vite';

export default defineConfig({
    base: './',
    logLevel: 'warn',
    build: {
        rollupOptions: {
            output: {
                manualChunks: {
                    phaser: ['phaser']
                }
            }
        },
        minify: 'terser',
        terserOptions: {
            compress: {
                passes: 2
            },
            mangle: true,
            format: {
                comments: false
            }
        }
    },
    server: {
        port: 8080
    }
});
