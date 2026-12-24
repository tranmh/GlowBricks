import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const path = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const server = `127.0.0.1:${process.env.GLOWBRICKS_PORT ?? 3841}`;

export default defineConfig({
  root: path('./src/web'),
  build: {
    outDir: path('./dist/web'),
    emptyOutDir: true,
    target: 'es2022',
    // three.js alone is about 500 kB.
    chunkSizeWarningLimit: 1000,
  },
  // `npm run dev:web`: Vite serves the page, the GlowBricks server (`npm run dev`) does the rest.
  server: {
    proxy: {
      '/api': `http://${server}`,
      '/mcp': `http://${server}`,
      '/ws': { target: `ws://${server}`, ws: true },
    },
  },
  test: {
    root: path('./'),
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
