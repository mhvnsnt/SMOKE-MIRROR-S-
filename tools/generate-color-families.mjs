// Generates a large SAMPLE of the colour space from the four anchors and the
// 96 verified relationships. This file is not a palette and is not a ceiling:
//
//   4 anchors -> 96 verified derived relationships -> colour families
//     -> thousands of generated colours -> millions of combinations
//     -> a continuous procedural colour space
//
// Every member carries its lineage, so any of them can be re-derived,
// perturbed or used as the source of a further family. Regenerate rather than
// hand-edit:  node tools/generate-color-families.mjs > data/palette-families.json

import { readFileSync } from 'node:fs';
import { resolveColor, setTokensFromPalette, defineToken, toHex } from '../src/substrate/color.js';
import { sampleFamily, knownRelations, relationMeta, familySpaceDescription } from '../src/substrate/color-relations.js';

const root = new URL('..', import.meta.url).pathname;
const read = (p) => JSON.parse(readFileSync(root + p, 'utf8'));
const palette = read('data/palette.json');
const derived = read('data/palette-derived.json');
setTokensFromPalette(palette);
for (const [n, d] of Object.entries(derived.tokens)) defineToken(n, { kind: 'hex', hex: d.hex });

const ANCHORS = ['Ambient.DeepBlue', 'Discovery.NeonGreen', 'Ambient.RoyalBlue', 'Warm.Amber'];
// Relations that need a partner colour get one; the rest sample their own bands.
const PARTNERED = {
  transmission: 'through', superposition: 'with', gradient: 'to',
  environmental: 'ambient', atmospheric: 'medium', metallic_response: 'metal',
};
const PER_FAMILY = 64;

const families = [];
const members = {};

let seed = 0x51103;

for (const anchor of ANCHORS) {
  for (const relation of knownRelations()) {
    const meta = relationMeta(relation) || {};
    const partnerKey = PARTNERED[relation];
    const fixed = {};
    if (partnerKey) {
      // Partner with a DIFFERENT anchor so the product is an interaction and
      // not a self-multiply.
      fixed[partnerKey] = { kind: 'token', token: ANCHORS[(ANCHORS.indexOf(anchor) + 1) % ANCHORS.length] };
    }
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const famId = `Family.${anchor.split('.')[1]}.${relation}`;
    const sampled = sampleFamily({ kind: 'token', token: anchor }, relation, { count: PER_FAMILY, seed, ...fixed });
    families.push({
      id: famId, source: anchor, relation, family: meta.family || relation,
      parameter_bands: meta.params || {}, partner: partnerKey ? fixed[partnerKey].token : null,
      seed, sampled: PER_FAMILY,
      rule: 'Continuous. Re-run at any parameter inside the bands, or outside them where physically meaningful, for members that are not in this file.',
    });
    sampled.forEach((m, i) => {
      members[`${famId}.${String(i).padStart(3, '0')}`] = {
        hex: toHex(m.colour),
        linear: m.colour.linear.map((v) => +v.toFixed(6)),
        luminance: +m.colour.luminance.toFixed(6),
        source: anchor, relation,
        params: Object.fromEntries(Object.entries(m.lineage.params)
          .filter(([, v]) => typeof v === 'number').map(([k, v]) => [k, +v.toFixed(4)])),
      };
    });
  }
}

const hexes = new Set(Object.values(members).map((m) => m.hex));
const doc = {
  id: 'palette-families',
  version: 1,
  status: 'GENERATED SAMPLE — regenerable, not authoritative, not a palette',
  master_palette: null,
  generated_by: 'tools/generate-color-families.mjs',
  chain: ['4 canonical anchors', '96 verified derived relationships', 'colour families',
          'thousands of generated colours', 'millions of combinations', 'a continuous procedural colour space'],
  rule: 'HEX IS THE HUMAN-FACING REPRESENTATION, NOT THE LIMIT. The canonical form retains linear values, luminance and, where present, a spectral distribution — so two colours that look identical in one rendering context can still behave differently in the world. Deleting this file costs nothing: it is regenerated from four anchors and sixteen relations.',
  space: familySpaceDescription(ANCHORS.length),
  counts: { families: families.length, members: Object.keys(members).length, distinct_hex: hexes.size },
  families,
  members,
};
process.stdout.write(JSON.stringify(doc, null, 1) + '\n');
