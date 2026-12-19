// WALK TEST — plays the game the way a player does and records it.
//
// Opens ?mode=walk&capture=1 (straight into play, clock frozen), then holds W
// toward each waypoint in turn, stepping the game's own clock. It presses the
// switch the real way (E within reach), walks into a side room, the rings
// hall, the lattice and the threshold, and pushes into walls to prove they
// hold. Fails if a waypoint cannot be reached or a wall lets the player through.
//
//   CHROME_PATH=<chromium> node tools/look/walk.mjs --out out/walk [--url http://127.0.0.1:5173] [--w 640 --h 360] [--fps 12]
//
// Writes walk-report.json, frames/%04d.png and walk.mp4 into --out.

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright';
import { readPNG } from './gate_look.mjs';
import { judgeWalkFrame } from './gate_walk.mjs';

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : (argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : true); };
const URL = arg('url', 'http://127.0.0.1:5173');
const OUT = path.resolve(arg('out', 'out/walk'));
const W = Number(arg('w', 640)), H = Number(arg('h', 360)), FPS = Number(arg('fps', 12));
const DT = 1 / FPS;

// [x, z, label, action]
const ROUTE = [
  [0, -3.9, 'walk up to the switch', 'press'],
  [-4.6, -4.0, 'step round the chrome cluster'],
  [-4.6, -12.6, 'past the cluster'],
  [0, -16.0, 'through the doorway'],
  [0, -24, 'into the fixture corridor'],
  [8.2, -24, 'into the right side room'],
  [0, -24, 'back to the corridor'],
  [0, -33, 'down the corridor'],
  [-8.2, -33, 'into the left side room'],
  [0, -33, 'back to the corridor'],
  [0, -46, 'into the rings hall'],
  [7.6, -50, 'across to the cyan slit'],
  [-7.6, -54, 'across to the amber slit'],
  [0, -60, 'out of the rings hall'],
  [0, -68, 'through the lattice'],
  [0, -86, 'up the threshold'],
  [0, -95.9, 'through the door into the burn'],
];
// [x, z, yaw-facing x, yaw-facing z, max allowed |x| or z, label]
const WALL_PUSHES = [
  { at: [0, -20], toward: [1, 0], limit: (p) => p[0] < 5.65, label: 'corridor right wall' },
  { at: [0, -50], toward: [-1, 0], limit: (p) => p[0] > -9.05, label: 'rings hall left wall' },
  { at: [0, -84], toward: [1, 0], limit: (p) => p[0] < 5.85, label: 'threshold right wall' },
];

fs.mkdirSync(path.join(OUT, 'frames'), { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--disable-dev-shm-usage'],
});
const page = await browser.newPage({ viewport: { width: W, height: H } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(`${URL}/?mode=walk&capture=1`);
await page.waitForFunction(() => window.__SM_READY && window.__SM_WALK, null, { timeout: 120000 });

let t = 0, frame = 0;
const report = { url: URL, fps: FPS, legs: [], walls: [], bad_frames: [], errors, ok: true };
async function step(shoot = true) {
  t += DT;
  await page.evaluate((t) => window.__SM_RENDER(t), t);
  if (shoot) {
    const f = path.join(OUT, 'frames', `${String(frame).padStart(4, '0')}.png`);
    await page.locator('canvas').screenshot({ path: f });
    // walk gate, live: no frame all black, no frame all clipped
    const j = judgeWalkFrame(readPNG(f));
    if (j.fails.length) { report.bad_frames.push({ frame, t: +t.toFixed(2), fails: j.fails }); report.ok = false; }
    frame++;
  }
}
const pos = () => page.evaluate(() => window.__SM_WALK.pos());
const face = (dx, dz) => page.evaluate((y) => window.__SM_WALK.setYaw(y), Math.atan2(-dx, -dz));
const keys = (k, v) => page.evaluate(([k, v]) => { window.__SM_WALK.keys[k] = v; }, [k, v]);

await step(); await step();
for (const [tx, tz, label, action] of ROUTE) {
  const t0 = Date.now();
  let p = await pos(), best = Infinity, still = 0, steps = 0;
  await keys('w', true);
  while (true) {
    const dx = tx - p[0], dz = tz - p[2], d = Math.hypot(dx, dz);
    if (d < 0.35) break;
    if (d < best - 0.05) { best = d; still = 0; } else if (++still > FPS * 1.5) break;
    await face(dx, dz);
    await step();
    p = await pos(); steps++;
    if (steps > FPS * 40) break;
  }
  await keys('w', false);
  const d = Math.hypot(tx - p[0], tz - p[2]);
  const ok = d < 0.6;
  if (action === 'press') { await keys('e', true); await step(); await step(); await keys('e', false); for (let i = 0; i < FPS; i++) await step(); }
  report.legs.push({ label, target: [tx, tz], reached: ok, at: [+p[0].toFixed(2), +p[2].toFixed(2)], seconds_game: +(steps * DT).toFixed(2), ms: Date.now() - t0 });
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}  -> (${p[0].toFixed(2)}, ${p[2].toFixed(2)})`);
  if (!ok) report.ok = false;
}

// walls: teleport is not allowed, so walk back to each spot first
for (const wpush of WALL_PUSHES) {
  // walk to the spot along the middle of the route
  let p = await pos();
  await keys('w', true);
  for (let i = 0; i < FPS * 40; i++) {
    const dx = wpush.at[0] - p[0], dz = wpush.at[1] - p[2];
    if (Math.hypot(dx, dz) < 0.4) break;
    await face(dx, dz); await step(false); p = await pos();
  }
  await face(...wpush.toward);
  for (let i = 0; i < FPS * 3; i++) { await step(i % 3 === 0); }
  await keys('w', false);
  p = await pos();
  const held = wpush.limit(p);
  report.walls.push({ label: wpush.label, held, at: [+p[0].toFixed(2), +p[2].toFixed(2)] });
  console.log(`${held ? 'ok  ' : 'FAIL'} wall holds: ${wpush.label} -> (${p[0].toFixed(2)}, ${p[2].toFixed(2)})`);
  if (!held) report.ok = false;
}

report.dom_text = (await page.evaluate(() => document.body.innerText || '')).trim();
await browser.close();
if (errors.length) { report.ok = false; console.log('page errors:', errors.slice(0, 3)); }
fs.writeFileSync(path.join(OUT, 'walk-report.json'), JSON.stringify(report, null, 1));
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(OUT, 'frames', '%04d.png'),
  '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', path.join(OUT, 'walk.mp4')]);
for (const b of report.bad_frames.slice(0, 10)) console.log(`FAIL frame ${b.frame} (t ${b.t}s): ${b.fails.join('; ')}`);
console.log(report.ok ? `WALK TEST: pass (${frame} frames)` : `WALK TEST: FAIL (${report.bad_frames.length} bad frames)`);
process.exit(report.ok ? 0 : 1);
