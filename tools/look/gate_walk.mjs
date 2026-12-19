#!/usr/bin/env node
// WALK GATE — no frame of the recorded walk may be all black or all clipped.
//
// Reads data/look-spec.json -> gate.walk_frame. Checks a walk folder made by
// tools/look/walk.mjs: walk-report.json must show every leg reached and every
// wall held, and every frame of walk.mp4 (decoded with ffmpeg) must pass.
//
//   node tools/look/gate_walk.mjs <walk-dir>
//   node tools/look/gate_walk.mjs --self-test   (synthetic black and clipped
//        frames are refused, and round 2's walk, which had both, fails)
//
// Thresholds may only be tightened (docs/look/LOOK-SPEC.md).

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readPNG } from './gate_look.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const W = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'look-spec.json'), 'utf8')).gate.walk_frame;

export function judgeWalkFrame({ w, h, rgb }) {
  const n = w * h; let sum = 0, clip = 0;
  for (let i = 0; i < n; i++) {
    const r = rgb[i * 3], g = rgb[i * 3 + 1], b = rgb[i * 3 + 2];
    sum += (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    if (Math.max(r, g, b) >= W.clipped_channel_value) clip++;
  }
  const mean = sum / n, clipped = clip / n, fails = [];
  if (mean < W.all_black_mean_luma_min) fails.push(`all black (mean luma ${mean.toFixed(3)} < ${W.all_black_mean_luma_min})`);
  if (clipped > W.all_clipped_fraction_max) fails.push(`all clipped (${(clipped * 100).toFixed(0)}% of pixels > ${(W.all_clipped_fraction_max * 100).toFixed(0)}%)`);
  return { mean, clipped, fails };
}

function framesOf(mp4) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'walkgate-'));
  execFileSync('ffmpeg', ['-loglevel', 'error', '-i', mp4, path.join(dir, '%05d.png')]);
  return fs.readdirSync(dir).filter((f) => f.endsWith('.png')).sort().map((f) => path.join(dir, f));
}

export function gateWalk(dir, quiet = false) {
  const fails = [];
  const rep = JSON.parse(fs.readFileSync(path.join(dir, 'walk-report.json'), 'utf8'));
  for (const l of rep.legs || []) if (!l.reached) fails.push(`leg not reached: ${l.label}`);
  for (const wl of rep.walls || []) if (!wl.held) fails.push(`wall let the player through: ${wl.label}`);
  if (!rep.legs?.length) fails.push('no legs in walk-report.json');
  if ((rep.dom_text || '').trim()) fails.push(`text on screen: ${JSON.stringify(rep.dom_text.slice(0, 60))}`);
  const frames = framesOf(path.join(dir, 'walk.mp4'));
  let worstDark = 1, worstClip = 0;
  frames.forEach((f, i) => {
    const r = judgeWalkFrame(readPNG(f));
    worstDark = Math.min(worstDark, r.mean); worstClip = Math.max(worstClip, r.clipped);
    if (r.fails.length) fails.push(`frame ${i}: ${r.fails.join('; ')}`);
  });
  fs.rmSync(path.dirname(frames[0] || path.join(os.tmpdir(), 'x', 'y')), { recursive: true, force: true });
  if (!quiet) console.log(`walk  ${path.relative(process.cwd(), dir) || dir}: ${rep.legs.length} legs, ${(rep.walls || []).length} walls, ${frames.length} frames; darkest mean luma ${worstDark.toFixed(3)}, most clipped ${(worstClip * 100).toFixed(0)}%`);
  return { fails, frames: frames.length };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const args = process.argv.slice(2);
  if (args[0] === '--self-test') {
    for (const [name, v] of [['black frame', 2], ['clipped frame', 255]]) {
      const r = judgeWalkFrame({ w: 32, h: 32, rgb: Buffer.alloc(32 * 32 * 3, v) });
      if (!r.fails.length) { console.log(`FAIL  self-test: a ${name} passed`); process.exit(1); }
      console.log(`ok    self-test: a ${name} is refused (${r.fails[0]})`);
    }
    const ok = judgeWalkFrame({ w: 32, h: 32, rgb: Buffer.alloc(32 * 32 * 3, 40) });
    if (ok.fails.length) { console.log('FAIL  self-test: a dark-blue frame was refused'); process.exit(1); }
    const r2 = gateWalk(path.join(ROOT, 'docs', 'look', 'proof', 'round-2'), true);
    if (!r2.fails.length) { console.log('FAIL  self-test: round 2\'s walk passed, but it had black and blown frames'); process.exit(1); }
    console.log(`ok    self-test: round 2's walk is refused (${r2.fails.length} bad frames, e.g. ${r2.fails[0]})`);
    console.log('WALK GATE self-test: pass');
    process.exit(0);
  }
  if (!args.length) { console.error('usage: gate_walk.mjs <walk-dir> | --self-test'); process.exit(2); }
  let bad = 0;
  for (const d of args) {
    const { fails } = gateWalk(d);
    for (const f of fails.slice(0, 20)) console.log('FAIL  ' + f);
    if (fails.length > 20) console.log(`      … and ${fails.length - 20} more`);
    bad += fails.length;
  }
  console.log(bad ? `WALK GATE: ${bad} failure(s)` : 'WALK GATE: pass');
  process.exit(bad ? 1 : 0);
}
