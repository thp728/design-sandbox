// Captures the post kit's stills: node capture.mjs [--out dir]
// Each view renders at 1280×720 CSS px and 2× scale, so the PNGs are 2560×1440 (16:9).
import { chromium } from 'playwright-core';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from './serve.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));
const SLUG = 'contrast-theme';
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
// [view, path under the output folder]. Part 1's stills go in their own folder.
const VIEWS = [
  ['ladder', `1-setup/${SLUG}.png`], ['oklch', `1-setup/${SLUG}-2.png`], ['method', `1-setup/${SLUG}-3.png`],
  ['hero', `${SLUG}.png`], ['chart', `${SLUG}-2.png`], ['palette', `${SLUG}-3.png`],
];

const args = process.argv.slice(2);
const outIdx = args.indexOf('--out');
const outDir = outIdx >= 0 ? args[outIdx + 1] : join(here, 'post');

const server = await serve(0);
const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
page.on('pageerror', (e) => console.error('pageerror', e.message));

// Headless Chrome can hand back a frame built from stale compositor tiles (seen 2026-11-14 in
// captive-portal). Wait for a paint, and keep a shot only when two in a row match byte for byte.
async function shot(path) {
  const stage = page.locator('#stage');
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  let prev = await stage.screenshot();
  for (let attempt = 0; attempt < 6; attempt++) {
    const next = await stage.screenshot();
    if (next.equals(prev)) return writeFile(path, next);
    prev = next;
  }
  throw new Error(`${path} never settled`);
}

try {
  await mkdir(outDir, { recursive: true });
  for (const [view, file] of VIEWS) {
    await page.goto(`http://127.0.0.1:${server.address().port}/?view=${view}&capture`);
    await page.waitForFunction(() => window.ready === true);
    const path = join(outDir, file);
    await mkdir(dirname(path), { recursive: true });
    await shot(path);
    console.log(path);
  }
} finally {
  await browser.close();
  server.close();
}
