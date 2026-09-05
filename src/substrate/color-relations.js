// COLOUR RELATIONS — the grammar the 96 derived colours are a sample of.
//
// The 96 in data/palette-derived.json are not a palette. They are 24 relations
// evaluated at one parameter each, over 4 anchors. This module is the same
// relations at ANY parameter, which is what lets a generator ask
//
//   "give me another family member related to this colour under this
//    transformation"
//
// instead of "look up colour #73". There is no maximum number of colours.

import { resolveColor, canonical, linearToOklab, oklabToLinear, temperatureToLinear, registerColorKind } from './color.js';
import { makeRng } from './rng.js';

const relations = new Map();
export function registerRelation(id, fn, meta = {}) { relations.set(id, { fn, meta }); return id; }
export function knownRelations() { return [...relations.keys()]; }
export function relationMeta(id) { return relations.get(id)?.meta; }

// ------------------------------------------------------------------ oklch

export const toLch = (lin) => { const [L, a, b] = linearToOklab(lin); return { L, C: Math.hypot(a, b), H: (Math.atan2(b, a) * 180) / Math.PI }; };
export const fromLch = ({ L, C, H }) => { const h = (H * Math.PI) / 180; return oklabToLinear([L, C * Math.cos(h), C * Math.sin(h)]); };
const inGamut = (l) => l.every((v) => v >= -0.0005 && v <= 1.0005);
// Reduce chroma until representable, so a relation never silently returns a
// clipped, hue-shifted result. Emitters may opt out and stay unbounded.
export function mapToGamut(lch, { clip = true } = {}) {
  if (!clip) return fromLch(lch);
  let c = lch.C;
  for (let i = 0; i < 64 && !inGamut(fromLch({ ...lch, C: c })); i++) c *= 0.94;
  return fromLch({ ...lch, C: c }).map((v) => Math.min(1, Math.max(0, v)));
}
const clampL = (v) => Math.min(0.985, Math.max(0.02, v));

// --------------------------------------------------------------- relations
// Every relation takes (lch, params, ctx) and returns a linear triple. All
// parameters are CONTINUOUS: the entries in palette-derived.json are single
// evaluations, not the set of legal values.

registerRelation('hue', (lch, p) => mapToGamut({ ...lch, H: lch.H + (p.hue_delta ?? 0) }, p),
  { params: { hue_delta: [-180, 180] }, family: 'hue relationship' });
registerRelation('analogous', (lch, p) => mapToGamut({ ...lch, H: lch.H + (p.hue_delta ?? 20) }, p),
  { params: { hue_delta: [-45, 45] }, family: 'analogous' });
registerRelation('complementary', (lch, p) => mapToGamut({ ...lch, H: lch.H + 180 + (p.hue_delta ?? 0) }, p),
  { params: { hue_delta: [-10, 10] }, family: 'complementary' });
registerRelation('split_complementary', (lch, p) => mapToGamut({ ...lch, H: lch.H + (p.side ?? 1) * (p.spread ?? 30) + 180 }, p),
  { params: { spread: [15, 45], side: [-1, 1] }, family: 'split complementary' });
registerRelation('triadic', (lch, p) => mapToGamut({ ...lch, H: lch.H + 120 * (p.step ?? 1) }, p),
  { params: { step: [1, 2] }, family: 'triadic' });
registerRelation('tetradic', (lch, p) => mapToGamut({ ...lch, H: lch.H + 90 * (p.step ?? 1) }, p),
  { params: { step: [1, 3] }, family: 'tetradic' });
// Headroom-relative, so a step on the near-black void and a step on the
// near-white green are both real steps.
registerRelation('lightness', (lch, p) => {
  const d = p.lightness_delta ?? 0.1;
  return mapToGamut({ ...lch, L: clampL(d > 0 ? lch.L + d * (1 - lch.L) : lch.L + d * lch.L * 1.4) }, p);
}, { params: { lightness_delta: [-0.6, 0.6] }, family: 'tint / shade' });
registerRelation('chroma', (lch, p) => mapToGamut({ ...lch, C: lch.C * (p.chroma_scale ?? 1) }, p),
  { params: { chroma_scale: [0, 2] }, family: 'saturation / chroma' });
// Tone: toward grey at constant lightness — the third of tint/shade/tone.
registerRelation('tone', (lch, p) => mapToGamut({ ...lch, C: lch.C * (1 - (p.grey ?? 0.3)) }, p),
  { params: { grey: [0, 1] }, family: 'tone' });
registerRelation('temperature', (lch, p, ctx) => {
  const lin = fromLch(lch);
  const t = temperatureToLinear(6500 + (p.kelvin_delta ?? 0)), ref = temperatureToLinear(6500);
  return mapToGamut(toLch(lin.map((v, i) => v * (t[i] / Math.max(ref[i], 1e-6)))), p);
}, { params: { kelvin_delta: [-4000, 6000] }, family: 'temperature' });
// Transmission through a filter is a MULTIPLY by a normalised transmission
// curve. This is the physical meaning of coloured glass.
registerRelation('transmission', (lch, p, ctx) => {
  const lin = fromLch(lch), partner = resolveColor(p.through, ctx).linear;
  const peak = Math.max(...partner, 1e-6);
  const d = p.thickness ?? 1;
  return mapToGamut(toLch(lin.map((v, i) => v * Math.pow(partner[i] / peak, d))), p);
}, { params: { thickness: [0.1, 6] }, family: 'absorption / transmission' });
registerRelation('superposition', (lch, p, ctx) => {
  const lin = fromLch(lch), partner = resolveColor(p.with, ctx).linear;
  const t = p.weight ?? 1;
  const sum = lin.map((v, i) => v + partner[i] * t);
  const peak = Math.max(...sum, 1);
  return mapToGamut(toLch(sum.map((v) => v / peak)), p);
}, { params: { weight: [0, 2] }, family: 'emission / mixture' });
// What a metal returns of a light: tinted by the metal, scaled by reflectance.
registerRelation('metallic_response', (lch, p, ctx) => {
  const lin = fromLch(lch), metal = resolveColor(p.metal ?? { kind: 'hex', hex: '#2A2D36' }, ctx).linear;
  const r = p.reflectivity ?? 0.9;
  return mapToGamut(toLch(lin.map((v, i) => v * metal[i] * r)), p);
}, { params: { reflectivity: [0, 1] }, family: 'metallic / reflective response' });
// The colour a surface returns under an ambient it did not choose.
registerRelation('environmental', (lch, p, ctx) => {
  const lin = fromLch(lch), amb = resolveColor(p.ambient, ctx).linear;
  const t = p.contribution ?? 0.3;
  return mapToGamut(toLch(lin.map((v, i) => v * (1 - t) + v * amb[i] * t * 4)), p);
}, { params: { contribution: [0, 1] }, family: 'environmental lighting' });
// Distance through a scattering medium: the far end of a blue volume is bluer.
registerRelation('atmospheric', (lch, p, ctx) => {
  const lin = fromLch(lch), air = resolveColor(p.medium, ctx).linear;
  const d = p.distance ?? 1, k = Math.exp(-(p.density ?? 0.15) * d);
  return mapToGamut(toLch(lin.map((v, i) => v * k + air[i] * (1 - k))), p);
}, { params: { distance: [0, 200], density: [0, 1] }, family: 'spatial / atmospheric variation' });
registerRelation('gradient', (lch, p, ctx) => {
  const a = fromLch(lch), b = resolveColor(p.to, ctx).linear, t = p.t ?? 0.5;
  const la = linearToOklab(a), lb = linearToOklab(b);
  return mapToGamut(toLch(oklabToLinear(la.map((v, i) => v + (lb[i] - v) * t))), p);
}, { params: { t: [0, 1] }, family: 'gradient' });

// ------------------------------------------------------------------ sample

// One family member. The returned record carries its full lineage, so any
// member can be re-derived, perturbed, or extended without consulting a table.
export function familyMember(source, relation, params = {}, ctx = {}) {
  const src = resolveColor(source, ctx);
  const entry = relations.get(relation);
  if (!entry) {
    const f = canonical(src.linear);
    f.warning = `no colour relation "${relation}"`;
    return { colour: f, lineage: { source, relation, params, unresolved: relation } };
  }
  const lin = entry.fn(toLch(src.linear), params, ctx);
  const colour = canonical(lin, {
    // The canonical form keeps the richer parameters, so two colours that look
    // alike in one rendering context can still behave differently in the world.
    spd: src.spd || null,
    provenance: src.provenance || null,
  });
  colour.lineage = { source, relation, params };
  return { colour, lineage: colour.lineage };
}

// Thousands, generated. `count` members sampled across the relation's declared
// parameter bands — deterministic for a given seed, and unbounded in principle.
export function sampleFamily(source, relation, { count = 16, seed = 1, ...fixed } = {}, ctx = {}) {
  const rng = makeRng(seed);
  const meta = relationMeta(relation) || {};
  const bands = meta.params || {};
  const out = [];
  for (let i = 0; i < count; i++) {
    const params = { ...fixed };
    for (const [k, band] of Object.entries(bands)) if (params[k] === undefined) params[k] = rng.band(band);
    out.push(familyMember(source, relation, params, ctx));
  }
  return out;
}

// The whole reachable space from a set of anchors, as a lazy count rather than
// a list: relations x continuous parameters x anchors x composition depth.
// Provided so nothing is tempted to materialise it into a chart.
export function familySpaceDescription(anchorCount) {
  return {
    anchors: anchorCount,
    relations: relations.size,
    parameters: 'continuous — every relation is defined on a range, not a set',
    composition: 'closed under composition: a family member is itself a valid source',
    enumerable: false,
    note: 'There is no maximum number of colours. The 96 in data/palette-derived.json are the measured foundation, not the ceiling.',
  };
}

// A colour authored AS a family member — so a lineage can be stored in data and
// resolved at runtime like any other kind.
registerColorKind('relation', (s, ctx) =>
  familyMember(s.source, s.relation, s.params || {}, ctx).colour);
