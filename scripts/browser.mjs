// Chromium for the scripts in this folder, and a server for the page that needs neither a build nor the
// GlowBricks server.
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

export const ROOT = fileURLToPath(new URL('..', import.meta.url));

const CHROMIUM = process.env.GLOWBRICKS_CHROMIUM ?? join(homedir(), '.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');

/** Starts a headless Chromium that draws WebGL in software: correct pictures, but slow. */
export async function launch(options = {}) {
  if (!existsSync(CHROMIUM)) {
    throw new Error(`There is no Chromium at ${CHROMIUM}. Set GLOWBRICKS_CHROMIUM to the path of a Chromium or Chrome.`);
  }
  return chromium.launch({
    executablePath: CHROMIUM,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'],
    ...options,
  });
}

/** Opens a page and collects everything that goes wrong in it. */
export async function openPage(browser, url, { width = 1280, height = 800, ...context } = {}) {
  const page = await browser.newPage({ viewport: { width, height }, ...context });
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e.stack ?? e)));
  await page.goto(url);
  return { page, errors };
}

/** Serves src/web with Vite on a free port. Returns the address and a function that stops it. */
export async function serveWeb() {
  const { createServer } = await import('vite');
  const server = await createServer({
    configFile: join(ROOT, 'vite.config.ts'),
    logLevel: 'error',
    server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
  });
  await server.listen();
  return { url: server.resolvedUrls.local[0], close: () => server.close() };
}
