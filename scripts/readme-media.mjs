// Regenerates every README image, GIF and web asset from the real app.
// Usage (from the repo root):  cd scripts && npm install && node readme-media.mjs
// Needs: ffmpeg and gifsicle on PATH, and a Chromium that Playwright can launch.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'docs/readme');
const WEB = path.join(ROOT, 'web');
fs.mkdirSync(OUT, { recursive: true });

// ---------- Static server for the repo ----------
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch({ timeout: 120000, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const log = (...a) => console.log('›', ...a);

// Opens the app in capture mode at a fixed Dubai time. A fake cursor is drawn
// so the GIFs show where the pointer is (screenshots never include the real one).
async function openApp(w, h, isoTime, extra = '') {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  page.setDefaultTimeout(180000);
  page.on('pageerror', e => { throw e; });
  await page.goto(`${BASE}/web/index.html?capture&time=${encodeURIComponent(isoTime)}${extra}`);
  await page.waitForFunction(() => window.__khorStep);
  await page.evaluate(() => {
    const c = document.createElement('div');
    c.id = 'fakecursor';
    c.innerHTML = '<svg width="22" height="22" viewBox="0 0 22 22"><path d="M3 2l14 9-6 1.5 3.5 6.5-2.5 1.2-3.4-6.4L4 18z" fill="#fff" stroke="#141414" stroke-width="1.4"/></svg>';
    Object.assign(c.style, { position: 'fixed', left: '-50px', top: '-50px', pointerEvents: 'none', zIndex: 9 });
    document.body.appendChild(c);
    window.__cursor = (x, y) => { c.style.left = x * innerWidth - 3 + 'px'; c.style.top = y * innerHeight - 2 + 'px'; };
  });
  return page;
}
const step = (page, n) => page.evaluate(k => window.__khorStep(k), n);
const pointer = (page, x, y, show = true) => page.evaluate(([x, y, s]) => {
  window.__khor.onPointer(x, y, window.__khor.nowS()); if (s) window.__cursor(x, y);
}, [x, y, show]);

// Records frames by calling `script(i)` before each one, then encodes a GIF.
async function recordGif(page, name, frames, script, stepsPerFrame = 2) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'khor-gif-'));
  for (let i = 0; i < frames; i++) {
    await script(i);
    await step(page, stepsPerFrame);
    await page.screenshot({ path: path.join(dir, `f${String(i).padStart(3, '0')}.png`) });
  }
  const fps = Math.round(30 / stepsPerFrame);
  const pal = path.join(dir, 'pal.png'), raw = path.join(dir, 'raw.gif'), out = path.join(OUT, name);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', path.join(dir, 'f%03d.png'), '-vf', 'palettegen=stats_mode=diff', pal]);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', path.join(dir, 'f%03d.png'), '-i', pal,
    '-lavfi', 'paletteuse=dither=none', raw]);
  execFileSync('gifsicle', ['-O3', '--lossy=60', '-o', out, raw]);
  fs.rmSync(dir, { recursive: true, force: true });
  log(name, `${(fs.statSync(out).size / 1024).toFixed(0)} KB`);
}

// ---------- Stills ----------
{
  const page = await openApp(1440, 900, '2026-11-28T08:40:00+04:00');
  await pointer(page, 0.6, 0.72, false); await step(page, 150);
  await page.screenshot({ path: path.join(OUT, 'scene-day.png') });
  await page.close();
  const wide = await openApp(1280, 800, '2026-11-28T08:40:00+04:00');
  await pointer(wide, 0.6, 0.72, false); await step(wide, 150);
  await wide.screenshot({ path: path.join(WEB, 'screenshot-wide.png') });
  await wide.close();
  log('scene-day.png, web/screenshot-wide.png');
}
{
  const page = await openApp(1440, 900, '2026-12-02T20:45:00+04:00');
  await step(page, 160);
  await page.screenshot({ path: path.join(OUT, 'scene-national-day.png') });
  await page.close();
  log('scene-national-day.png');
}

// ---------- GIFs ----------
{ // Hero: feed the fish.
  const page = await openApp(640, 400, '2026-11-28T10:00:00+04:00');
  await pointer(page, 0.3, 0.8); await step(page, 90);
  await recordGif(page, 'hero-feed.gif', 48, async (i) => {
    if (i < 12) await pointer(page, 0.3 + i * 0.017, 0.8 - i * 0.008);
    if (i === 14) await page.evaluate(() => window.__khor.onClick(0.5, 0.71, window.__khor.nowS()));
  });
  await page.close();
}
{ // Fish follow the cursor, then scatter on a flick.
  const page = await openApp(480, 300, '2026-11-28T11:00:00+04:00');
  await pointer(page, 0.2, 0.75); await step(page, 90);
  await recordGif(page, 'follow-scatter.gif', 44, async (i) => {
    if (i < 30) await pointer(page, 0.2 + i * 0.015, 0.75 + Math.sin(i / 5) * 0.04);
    else if (i < 33) await pointer(page, 0.65 - (i - 30) * 0.25, 0.7);
  });
  await page.close();
}
{ // UAE National Day fireworks.
  const page = await openApp(480, 300, '2026-12-02T20:45:00+04:00');
  await step(page, 120);
  await recordGif(page, 'national-day.gif', 40, async (i) => {
    if (i % 10 === 0) await page.evaluate(() => window.__khor.devEvent('fireworks'));
  });
  await page.close();
}
{ // Spotify mood: the fountain at night.
  const page = await openApp(480, 300, '2026-11-28T16:00:00+04:00', '&mood=music');
  await step(page, 200);
  await recordGif(page, 'fountain.gif', 40, async () => {});
  await page.close();
}
{ // Error streak builds a storm; one success clears it.
  const page = await openApp(480, 300, '2026-11-28T09:30:00+04:00');
  await step(page, 60);
  await recordGif(page, 'error-streak.gif', 56, async (i) => {
    if (i < 28 && i % 4 === 0) await page.evaluate(() => window.__khor.devEvent('error'));
    if (i === 40) await page.evaluate(() => window.__khor.devEvent('success'));
  });
  await page.close();
}

// ---------- Banner, og image and icons ----------
for (const theme of ['light', 'dark']) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 640 } });
  await page.goto(`${BASE}/scripts/readme/banner.html?theme=${theme}&img=/docs/readme/scene-day.png`);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => document.getElementById('img').complete);
  await page.screenshot({ path: path.join(OUT, `banner-${theme}.png`) });
  await page.close();
}
fs.copyFileSync(path.join(OUT, 'banner-light.png'), path.join(WEB, 'og.png'));
log('banner-light.png, banner-dark.png, web/og.png');

for (const size of [192, 512]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>html,body{margin:0;background:transparent}</style><img src="${BASE}/web/icon.svg" width="${size}" height="${size}">`);
  await page.waitForFunction(() => document.images[0].complete);
  await page.screenshot({ path: path.join(WEB, `icon-${size}.png`), omitBackground: true });
  await page.close();
}
log('web/icon-192.png, web/icon-512.png');

// ---------- Diagram (rendered to PNG; no mermaid blocks in the README) ----------
const mmd = fs.readFileSync(path.join(ROOT, 'scripts/readme/how-it-works.mmd'), 'utf8');
for (const [theme, bg, mtheme] of [['light', '#FFFFFF', 'neutral'], ['dark', '#141414', 'dark']]) {
  const page = await browser.newPage({ viewport: { width: 1400, height: 600 }, deviceScaleFactor: 2 });
  await page.setContent(`<body style="margin:0;background:${bg}"><div id="d"></div></body>`);
  await page.addScriptTag({ path: require.resolve('mermaid/dist/mermaid.min.js') });
  await page.evaluate(async ([src, t]) => {
    window.mermaid.initialize({ startOnLoad: false, theme: t, fontFamily: 'sans-serif' });
    const { svg } = await window.mermaid.render('g', src);
    document.getElementById('d').innerHTML = svg;
  }, [mmd, mtheme]);
  const el = await page.$('#d svg');
  await el.screenshot({ path: path.join(OUT, `how-it-works-${theme}.png`), omitBackground: false });
  await page.close();
}
log('how-it-works-light.png, how-it-works-dark.png');

await browser.close();
server.close();
