#!/usr/bin/env node
// LOOK GATE — the floor the game's frames may not fall below.
//
// Reads the thresholds from data/look-spec.json (gate.per_frame) and checks
// every PNG in a capture folder made by tools/look/capture.mjs. A frame fails
// if it is grey, flat, washed out, crushed to black, has no blue in its
// shadows, or has no amber in its highlights. If the folder has a
// capture-report.json, the cinematic frames must also show no text on screen.
//
//   node tools/look/gate_look.mjs <capture-dir> [more dirs or .png files]
//   node tools/look/gate_look.mjs --self-test     (the promo plates must pass)
//
// No dependencies: a small PNG reader on top of node:zlib.
// Thresholds may only be raised (see docs/look/LOOK-SPEC.md, "The gate").

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const spec = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'look-spec.json'), 'utf8'));
const G = spec.gate.per_frame;

export function readPNG(file) {
  const buf = fs.readFileSync(file);
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error('not a PNG: ' + file);
  let off = 8, w = 0, h = 0, depth = 0, ctype = 0, interlace = 0, palette = null;
  const idat = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off), type = buf.toString('ascii', off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); depth = data[8]; ctype = data[9]; interlace = data[12]; }
    else if (type === 'PLTE') palette = data;
    else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') break;
    off += 12 + len;
  }
  if (depth !== 8 || interlace !== 0) throw new Error(`unsupported PNG (depth ${depth}, interlace ${interlace}): ${file}`);
  const ch = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[ctype];
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = w * ch, out = Buffer.alloc(w * h * 3), prev = Buffer.alloc(stride), cur = Buffer.alloc(stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    raw.copy(cur, 0, y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= ch ? cur[x - ch] : 0, b = prev[x], c = x >= ch ? prev[x - ch] : 0;
      let v = cur[x];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      cur[x] = v & 255;
    }
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 3, i = x * ch;
      if (ctype === 2 || ctype === 6) { out[o] = cur[i]; out[o + 1] = cur[i + 1]; out[o + 2] = cur[i + 2]; }
      else if (ctype === 3) { const p = cur[i] * 3; out[o] = palette[p]; out[o + 1] = palette[p + 1]; out[o + 2] = palette[p + 2]; }
      else { out[o] = out[o + 1] = out[o + 2] = cur[i]; }
    }
    cur.copy(prev);
  }
  return { w, h, rgb: out };
}

export function measure({ w, h, rgb }) {
  const n = w * h, L = new Float32Array(n);
  let sum = 0, sum2 = 0, chroma = 0, hi = 0, warmHi = 0;
  for (let i = 0; i < n; i++) {
    const r = rgb[i * 3] / 255, g = rgb[i * 3 + 1] / 255, b = rgb[i * 3 + 2] / 255;
    const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    L[i] = l; sum += l; sum2 += l * l;
    chroma += Math.max(r, g, b) - Math.min(r, g, b);
    if (l > 0.55) { hi++; if (r > b + 0.2 && r >= g) warmHi++; }
  }
  const mean = sum / n, std = Math.sqrt(Math.max(0, sum2 / n - mean * mean));
  const sorted = Float32Array.from(L).sort();
  const p = (q) => sorted[Math.min(n - 1, Math.floor(q * n))];
  // shadows: the darker half of the frame that is not pure black
  const median = p(0.5);
  let sh = 0, shBlue = 0;
  for (let i = 0; i < n; i++) {
    if (L[i] > median || L[i] < 0.004) continue;
    const r = rgb[i * 3], g = rgb[i * 3 + 1], b = rgb[i * 3 + 2];
    sh++; if (b >= r && b >= g) shBlue++;
  }
  return {
    mean_luma: mean, mean_chroma: chroma / n, stddev: std,
    contrast: p(0.95) - p(0.05),
    highlight_fraction: hi / n, warm_highlight_fraction: warmHi / n,
    blue_dominant_shadows: sh ? shBlue / sh : 0,
  };
}

export function judge(m) {
  const fails = [];
  if (m.mean_luma < G.mean_luma_min) fails.push(`too dark (mean luma ${m.mean_luma.toFixed(3)} < ${G.mean_luma_min})`);
  if (m.mean_luma > G.mean_luma_max) fails.push(`washed out (mean luma ${m.mean_luma.toFixed(3)} > ${G.mean_luma_max})`);
  if (m.mean_chroma < G.not_grey_min_mean_chroma) fails.push(`grey (mean chroma ${m.mean_chroma.toFixed(3)} < ${G.not_grey_min_mean_chroma})`);
  if (m.blue_dominant_shadows < G.blue_dominant_shadows_min) fails.push(`shadows not blue (${m.blue_dominant_shadows.toFixed(2)} < ${G.blue_dominant_shadows_min})`);
  if (m.warm_highlight_fraction < G.warm_highlight_fraction_min) fails.push(`no amber blade (${m.warm_highlight_fraction.toFixed(4)} < ${G.warm_highlight_fraction_min})`);
  if (m.highlight_fraction < G.highlight_fraction_min) fails.push(`no highlights (${m.highlight_fraction.toFixed(4)} < ${G.highlight_fraction_min})`);
  if (m.contrast < G.contrast_p95_minus_p5_min) fails.push(`low contrast (${m.contrast.toFixed(3)} < ${G.contrast_p95_minus_p5_min})`);
  if (m.stddev < G.frame_not_flat_stddev_min) fails.push(`flat (stddev ${m.stddev.toFixed(3)} < ${G.frame_not_flat_stddev_min})`);
  return fails;
}

function collect(args) {
  const files = [], reports = [];
  for (const a of args) {
    const st = fs.statSync(a);
    if (st.isDirectory()) {
      for (const f of fs.readdirSync(a).sort()) if (f.endsWith('.png') && !f.startsWith('sheet')) files.push(path.join(a, f));
      const rep = path.join(a, 'capture-report.json');
      if (fs.existsSync(rep)) reports.push(rep);
    } else files.push(a);
  }
  return { files, reports };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  let args = process.argv.slice(2);
  if (args[0] === '--self-test') {
    const dir = path.join(ROOT, 'docs', 'reference', 'images', 'cropped');
    args = fs.readdirSync(dir).filter((f) => /^0[1-7]-/.test(f)).map((f) => path.join(dir, f));
    // A gate that cannot fail is not a gate: a grey untextured frame and a
    // black frame must both be refused before the plates are allowed to pass.
    for (const [name, v] of [['grey frame', 90], ['black frame', 0]]) {
      const fails = judge(measure({ w: 64, h: 64, rgb: Buffer.alloc(64 * 64 * 3, v) }));
      if (!fails.length) { console.log(`FAIL  self-test: a ${name} passed the gate`); process.exit(1); }
      console.log(`ok    self-test: a ${name} is refused (${fails[0]})`);
    }
  }
  if (!args.length) { console.error('usage: gate_look.mjs <capture-dir|png>... | --self-test'); process.exit(2); }
  const { files, reports } = collect(args);
  let bad = 0;
  for (const f of files) {
    const m = measure(readPNG(f));
    const fails = judge(m);
    if (fails.length) bad++;
    console.log(`${fails.length ? 'FAIL' : 'pass'}  ${path.basename(f)}  luma ${m.mean_luma.toFixed(3)} chroma ${m.mean_chroma.toFixed(3)} blue-shadows ${m.blue_dominant_shadows.toFixed(2)} amber-hi ${m.warm_highlight_fraction.toFixed(4)} contrast ${m.contrast.toFixed(2)}${fails.length ? '\n      ' + fails.join('\n      ') : ''}`);
  }
  for (const r of reports) {
    const rep = JSON.parse(fs.readFileSync(r, 'utf8'));
    for (const s of rep.shots || []) {
      const t = (s.dom_text || '').trim();
      if (t) { bad++; console.log(`FAIL  ${s.id}: text on screen in the cinematic: ${JSON.stringify(t.slice(0, 80))}`); }
    }
    console.log(`dom   ${path.relative(process.cwd(), r)}: ${(rep.shots || []).length} shots checked for on-screen text`);
  }
  if (!files.length) { console.error('no frames found'); process.exit(2); }
  console.log(bad ? `LOOK GATE: ${bad} failure(s)` : `LOOK GATE: all ${files.length} frame(s) pass`);
  process.exit(bad ? 1 : 0);
}
