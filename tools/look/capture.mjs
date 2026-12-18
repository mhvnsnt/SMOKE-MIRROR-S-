// Capture stills and clips from the game's own renderer.
//
//   node tools/look/capture.mjs --url http://127.0.0.1:5173 --out proof/ \
//        [--stills] [--clip --fps 24 --seconds 2.5] [--w 1280 --h 720] [--shots 0,1,2]
//
// Opens the game at ?mode=cinematic&shot=N&capture=1. In capture mode the
// game runs frameloop="never" and exposes window.__SM_RENDER(t), which renders
// exactly the moment t through the full pipeline (sets, volumes, reflections,
// bloom, grade). Frames are therefore the engine's real-time renderer, stepped
// deterministically — the same frames a GPU would draw in real time, at any
// speed the machine can manage (a GPU-less machine renders them slower, the
// pictures are identical).
//
// Browser: playwright's chromium if installed, else CHROME_PATH.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : (process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : true); };
const URL0 = arg('url', 'http://127.0.0.1:5173');
const OUT = path.resolve(arg('out', 'proof'));
const W = Number(arg('w', 1280)), H = Number(arg('h', 720));
const FPS = Number(arg('fps', 24)), SECS = Number(arg('seconds', 2.5));
const look = JSON.parse(fs.readFileSync(new URL('../../data/look-spec.json', import.meta.url)));
const shots = String(arg('shots', look.cinematic.shots.map((_, i) => i).join(','))).split(',').map(Number);
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--disable-dev-shm-usage'],
});
const page = await browser.newPage({ viewport: { width: W, height: H } });
page.on('pageerror', (e) => console.error('pageerror:', e.message));

async function open(i) {
  await page.goto(`${URL0}/?mode=cinematic&shot=${i}&capture=1`, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => window.__SM_READY === true, null, { timeout: 120000 });
  // warm-up frames: shader compile, reflection probe, reflector targets
  for (const t of [0.0, 0.05, 0.1]) await page.evaluate((t) => window.__SM_RENDER(t), t);
  // DOM must carry no visible text over the cinematic (look-spec -> gate.dom)
  const text = await page.evaluate(() => document.body.innerText.trim());
  return text;
}

async function shot(t, file) {
  await page.evaluate((t) => window.__SM_RENDER(t), t);
  await page.evaluate((t) => window.__SM_RENDER(t), t); // second pass: post chain settles
  await page.locator('canvas').screenshot({ path: file });
}

const report = { url: URL0, w: W, h: H, shots: [] };
for (const i of shots) {
  const s = look.cinematic.shots[i];
  const domText = await open(i);
  const entry = { i, id: s.id, ref: s.ref, dom_text: domText, stills: [], clip: null };
  if (arg('stills', false)) {
    const t0 = Date.now();
    const f = path.join(OUT, `${String(i + 1).padStart(2, '0')}-${s.id}.png`);
    await shot(s.d * 0.6, f);
    entry.stills.push(path.basename(f));
    entry.ms_per_frame = Date.now() - t0;
    console.log('still', path.basename(f), entry.ms_per_frame, 'ms');
  }
  if (arg('clip', false)) {
    const dir = path.join(OUT, 'frames', s.id); fs.mkdirSync(dir, { recursive: true });
    const n = Math.round(SECS * FPS);
    const span = Math.min(SECS, s.d);
    const t0 = Date.now();
    for (let k = 0; k < n; k++) {
      const t = (s.d - span) / 2 + (k / FPS);
      await page.evaluate((t) => window.__SM_RENDER(t), t);
      await page.locator('canvas').screenshot({ path: path.join(dir, `${String(k).padStart(4, '0')}.png`), type: 'png' });
    }
    entry.clip = { frames: n, fps: FPS, dir: path.relative(OUT, dir), ms_per_frame: Math.round((Date.now() - t0) / n) };
    console.log('clip', s.id, n, 'frames', entry.clip.ms_per_frame, 'ms/frame');
  }
  report.shots.push(entry);
}
await browser.close();
fs.writeFileSync(path.join(OUT, 'capture-report.json'), JSON.stringify(report, null, 1));

if (arg('clip', false) && arg('encode', true) !== 'false') {
  // hard cuts between shots, like the promo
  const list = path.join(OUT, 'frames', 'concat.txt');
  const parts = report.shots.filter((e) => e.clip).map((e) => {
    const mp4 = path.join(OUT, 'frames', `${e.id}.mp4`);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(OUT, e.clip.dir, '%04d.png'),
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', mp4]);
    return mp4;
  });
  fs.writeFileSync(list, parts.map((p) => `file '${p}'`).join('\n'));
  const out = path.join(OUT, 'smoke-and-mirrors-realtime.mp4');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', out]);
  console.log('clip ->', out);
}
