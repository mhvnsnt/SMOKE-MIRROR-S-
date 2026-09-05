// C++ / JAVASCRIPT PARITY
//
// Law 8 says a puzzle must resolve identically everywhere. That is a claim
// about two implementations agreeing, so it has to be measured, not asserted.
//
// This compiles the UE-free colour maths the engine module delegates to,
// runs it, and compares every value against src/substrate/color.js — the
// implementation the substrate tests exercise. If they disagree, the
// JavaScript is authoritative and the C++ is wrong.
//
//   node tools/cpp-parity/run.mjs

import { execFileSync } from 'node:child_process';
import { readFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { resolveColor, setTokensFromPalette, toHex, temperatureToLinear, canonical }
  from '../../src/substrate/color.js';
import { familyMember } from '../../src/substrate/color-relations.js';

const root = new URL('../..', import.meta.url).pathname;
setTokensFromPalette(JSON.parse(readFileSync(join(root, 'data/palette.json'), 'utf8')));

// ------------------------------------------------------------------ build

const out = join(mkdtempSync(join(tmpdir(), 'sm-parity-')), 'parity');
const cxx = process.env.CXX || 'clang++';
console.log(`\nCompiling the UE-free colour maths with ${cxx} -Wall -Wextra -Werror ...`);
execFileSync(cxx, ['-std=c++17', '-O2', '-Wall', '-Wextra', '-Werror', '-o', out,
  join(root, 'tools/cpp-parity/parity.cpp')], { stdio: 'inherit' });
console.log('  OK    compiles clean\n');

const cpp = JSON.parse(execFileSync(out, { encoding: 'utf8' }));

// ------------------------------------------------------------- reference

const ANCHORS = {
  'anchor.DeepBlue': '#081052',
  'anchor.NeonGreen': '#72FF18',
  'anchor.RoyalBlue': '#4000FF',
  'anchor.Amber': '#FF8A00',
};

const js = {};
for (const [key, hex] of Object.entries(ANCHORS)) js[key] = resolveColor({ kind: 'hex', hex });

for (const t of [0.0, 0.137, 0.25, 0.45, 0.5, 0.75, 1.0]) {
  js[`escalation.${t.toFixed(3)}`] = resolveColor({ kind: 'op', op: 'toward', args: {
    from: { kind: 'hex', hex: ANCHORS['anchor.DeepBlue'] },
    to: { kind: 'hex', hex: ANCHORS['anchor.RoyalBlue'] },
    t, space: 'oklab' } });
}

for (const k of [1000, 1500, 2000, 2222, 2500, 3000, 4000, 5000, 6500, 10000, 20000]) {
  js[`temperature.${k}`] = canonical(temperatureToLinear(k));
}

// Round trip: a saturated colour through Oklab and back must return itself.
// This is the case where pow(x, 1/3) on a negative base yields NaN and cbrt
// does not — the exact defect this harness exists to catch.
Object.entries(ANCHORS).forEach(([, hex], i) => {
  const c = resolveColor({ kind: 'hex', hex });
  js[`oklab_roundtrip.${i}`] = familyMember(c, 'lightness', { lightness_delta: 0 }).colour;
});

// -------------------------------------------------------------- compare

// 1e-6 on the linear value. Tighter than any display can show and far tighter
// than any gameplay threshold, so a disagreement here is a real divergence
// rather than floating-point noise.
const EPS = 1e-6;
let checked = 0, failed = 0;
const rows = [];

for (const [key, want] of Object.entries(js)) {
  const got = cpp[key];
  if (!got) { rows.push(['MISSING', key, '—', '—', '—']); failed++; continue; }
  const d = Math.max(
    Math.abs(got.linear[0] - want.linear[0]),
    Math.abs(got.linear[1] - want.linear[1]),
    Math.abs(got.linear[2] - want.linear[2]));
  const nan = got.linear.some((v) => !Number.isFinite(v));
  const hexOk = got.hex.toLowerCase() === toHex(want).toLowerCase();
  const ok = !nan && d <= EPS && hexOk;
  checked++;
  if (!ok) failed++;
  rows.push([ok ? 'ok' : 'FAIL', key, got.hex, toHex(want), nan ? 'NaN' : d.toExponential(1)]);
}

const w = Math.max(...rows.map((r) => r[1].length));
console.log(`  ${'state'.padEnd(6)} ${'case'.padEnd(w)}  ${'c++'.padEnd(8)} ${'js'.padEnd(8)} max|delta|`);
for (const [s, k, a, b, d] of rows) {
  if (s === 'ok' && process.env.PARITY_VERBOSE !== '1') continue;
  console.log(`  ${s.padEnd(6)} ${k.padEnd(w)}  ${a.padEnd(8)} ${b.padEnd(8)} ${d}`);
}

// The anchors specifically. Law 14 is mechanical here: if the engine's maths
// stops reproducing an owner-specified value, that is a defect, not a nuance.
for (const [key, hex] of Object.entries(ANCHORS)) {
  const got = cpp[key]?.hex?.toLowerCase();
  const ok = got === hex.toLowerCase();
  console.log(`  ${ok ? 'ok    ' : 'FAIL  '} ${key.padEnd(w)}  ${got} must equal ${hex.toLowerCase()}`);
  if (!ok) failed++;
}

console.log(`\n  ${checked} case(s) compared, ${failed} disagreement(s), tolerance ${EPS}`);
console.log(failed
  ? '\nFAILED — the C++ and the JavaScript do not agree. The JavaScript is authoritative.\n'
  : '\nC++ and JavaScript agree on every case.\n');
process.exit(failed ? 1 : 0);
