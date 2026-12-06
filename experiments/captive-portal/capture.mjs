// Captures the take frame by frame and encodes the post kit.
//   node capture.mjs            clip + first-frame still into post/
//   node capture.mjs stills 0 4.8 7.9 [--out dir]   review stills at those times
import { chromium } from 'playwright-core';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from './serve.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));
const SLUG = 'captive-portal';
const FPS = 30;
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const args = process.argv.slice(2);
const mode = args[0] === 'stills' ? 'stills' : 'clip';
const outIdx = args.indexOf('--out');
const outDir = outIdx >= 0 ? args[outIdx + 1] : join(here, mode === 'stills' ? 'frames/stills' : 'post');

const server = await serve(0);
const url = `http://127.0.0.1:${server.address().port}/?capture`;
const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 });
page.on('pageerror', (e) => console.error('pageerror', e.message));
await page.goto(url);
await page.waitForFunction(() => window.ready === true);
const stage = page.locator('#stage');

// Headless Chrome can hand back a frame built from stale compositor tiles (seen 2026-11-14: the
// top-left quarter tiled 2×2 at t = 1.00 s). So wait for a paint after each seek, and keep a frame
// only when two shots in a row match byte for byte.
async function shot(t, path) {
  await page.evaluate((t) => new Promise((done) => {
    window.seek(t);
    requestAnimationFrame(() => requestAnimationFrame(done));
  }), t);
  let prev = await stage.screenshot({ animations: 'disabled' });
  for (let attempt = 0; attempt < 6; attempt++) {
    const next = await stage.screenshot({ animations: 'disabled' });
    if (next.equals(prev)) return writeFile(path, next);
    prev = next;
  }
  throw new Error(`frame at t=${t} never settled`);
}

try {
  await mkdir(outDir, { recursive: true });
  if (mode === 'stills') {
    const times = args.slice(1).filter((a, i, all) => a !== '--out' && all[i - 1] !== '--out').map(Number);
    for (const t of times) {
      const path = join(outDir, `t${t.toFixed(2)}.png`);
      await shot(t, path);
      console.log(path);
    }
  } else {
    const duration = await page.evaluate(() => window.DURATION);
    const frames = join(here, 'frames/clip');
    await rm(frames, { recursive: true, force: true });
    await mkdir(frames, { recursive: true });
    const total = Math.round(duration * FPS);
    for (let i = 0; i < total; i++) {
      await shot(i / FPS, join(frames, `${String(i).padStart(4, '0')}.png`));
      if (i % 30 === 0) process.stdout.write(`frame ${i}/${total}\r`);
    }
    console.log(`\n${total} frames`);
    const mp4 = join(outDir, `${SLUG}.mp4`);
    const enc = spawnSync('ffmpeg', [
      '-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', join(frames, '%04d.png'),
      '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', '16',
      '-bf', '0', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-movflags', '+faststart', '-an', mp4,
    ], { stdio: 'inherit' });
    if (enc.status !== 0) throw new Error('ffmpeg failed');
    spawnSync('cp', [join(frames, '0000.png'), join(outDir, `${SLUG}.png`)]);
    console.log(mp4);
  }
} finally {
  await browser.close();
  server.close();
}
