// Derives the contextual colour library from the four canonical anchors by
// colour-theory relation, in Oklch so hue moves without luminance drift.
//
// This is NOT a master palette (D3). Every entry records the OPERATION that
// produced it, so the same relation can be re-run at any step to produce
// colours that are not in the file. The list is a set of seeds; the relations
// are the grammar.
//
//   node tools/derive-palette.mjs > data/palette-derived.json

import { readFileSync } from 'node:fs';
import { resolveColor, setTokensFromPalette, toHex, linearToOklab, oklabToLinear, canonical, temperatureToLinear }
  from '../src/substrate/color.js';

const palette = JSON.parse(readFileSync(new URL('../data/palette.json', import.meta.url)));
setTokensFromPalette(palette);

const ANCHORS = [
  { token: 'Ambient.DeepBlue',   short: 'DeepBlue',  hex: '#081052', semantic: 'UNKNOWN / VOID / atmosphere / concealment / distance' },
  { token: 'Discovery.NeonGreen',short: 'NeonGreen', hex: '#72FF18', semantic: 'DISCOVERY / SYSTEM SIGNAL / artificial infrastructure' },
  { token: 'Ambient.RoyalBlue',  short: 'RoyalBlue', hex: '#4000FF', semantic: 'HIGH-STATE BLUE / atmospheric energy / the world awake' },
  { token: 'Warm.Amber',         short: 'Amber',     hex: '#FF8A00', semantic: 'WARM ILLUMINATION / revelation / local certainty' },
];

// --------------------------------------------------------------- oklch utils

const toLch = (lin) => { const [L, a, b] = linearToOklab(lin); return { L, C: Math.hypot(a, b), H: (Math.atan2(b, a) * 180) / Math.PI }; };
const fromLch = ({ L, C, H }) => { const h = (H * Math.PI) / 180; return oklabToLinear([L, C * Math.cos(h), C * Math.sin(h)]); };
const inGamut = (l) => l.every((v) => v >= -0.0005 && v <= 1.0005);
// Reduce chroma until the colour is representable, so a relation never silently
// produces a clipped, hue-shifted result.
const mapToGamut = (lch) => {
  let c = lch.C;
  for (let i = 0; i < 64 && !inGamut(fromLch({ ...lch, C: c })); i++) c *= 0.94;
  return fromLch({ ...lch, C: c }).map((v) => Math.min(1, Math.max(0, v)));
};
const clampL = (v) => Math.min(0.985, Math.max(0.02, v));

// --------------------------------------------------------------- relations

const RELATIONS = [
  { id: 'tint.1',        family: 'monochromatic', op: { dL: +0.08 } },
  { id: 'tint.2',        family: 'monochromatic', op: { dL: +0.17 } },
  { id: 'tint.3',        family: 'monochromatic', op: { dL: +0.28 } },
  { id: 'shade.1',       family: 'monochromatic', op: { dL: -0.05 } },
  { id: 'shade.2',       family: 'monochromatic', op: { dL: -0.10 } },
  { id: 'shade.3',       family: 'monochromatic', op: { dL: -0.15 } },
  { id: 'muted.1',       family: 'chroma',        op: { cMul: 0.55 } },
  { id: 'muted.2',       family: 'chroma',        op: { cMul: 0.28 } },
  { id: 'charged',       family: 'chroma',        op: { cMul: 1.5 } },
  { id: 'analogous.-30', family: 'analogous',     op: { dH: -30 } },
  { id: 'analogous.-15', family: 'analogous',     op: { dH: -15 } },
  { id: 'analogous.+15', family: 'analogous',     op: { dH: +15 } },
  { id: 'analogous.+30', family: 'analogous',     op: { dH: +30 } },
  { id: 'complement',    family: 'complementary', op: { dH: 180 } },
  { id: 'split.150',     family: 'split',         op: { dH: 150 } },
  { id: 'split.210',     family: 'split',         op: { dH: 210 } },
  { id: 'triad.120',     family: 'triadic',       op: { dH: 120 } },
  { id: 'triad.240',     family: 'triadic',       op: { dH: 240 } },
  { id: 'square.90',     family: 'tetradic',      op: { dH: 90 } },
  { id: 'square.270',    family: 'tetradic',      op: { dH: 270 } },
  { id: 'warmed',        family: 'temperature',   op: { dK: +2200 } },
  { id: 'cooled',        family: 'temperature',   op: { dK: -2000 } },
  { id: 'filtered',      family: 'interaction',   op: { filter: true } },
  { id: 'mixed',         family: 'interaction',   op: { mix: true } },
];

// Which anchor each interaction relation acts against — the interaction
// products are the colours that only exist because two anchors met.
const PARTNER = {
  'Ambient.DeepBlue': 'Warm.Amber',
  'Discovery.NeonGreen': 'Ambient.RoyalBlue',
  'Ambient.RoyalBlue': 'Ambient.DeepBlue',
  'Warm.Amber': 'Discovery.NeonGreen',
};

function derive(anchorLin, rel, partnerLin) {
  const lch = toLch(anchorLin);
  if (rel.op.dL != null) {
    // Relative to the headroom that actually remains, so a step on the near-black
    // void and a step on the near-white green are both real steps.
    const L = rel.op.dL > 0 ? lch.L + rel.op.dL * (1 - lch.L) : lch.L + rel.op.dL * lch.L * 1.4;
    return mapToGamut({ ...lch, L: clampL(L) });
  }
  if (rel.op.cMul != null) return mapToGamut({ ...lch, C: lch.C * rel.op.cMul });
  if (rel.op.dH != null) return mapToGamut({ ...lch, H: lch.H + rel.op.dH });
  if (rel.op.dK != null) {
    const t = temperatureToLinear(6500 + rel.op.dK), ref = temperatureToLinear(6500);
    return mapToGamut(toLch(anchorLin.map((v, i) => v * (t[i] / Math.max(ref[i], 1e-6)))));
  }
  // Transmission through a filter is a MULTIPLY. This is the physical meaning
  // of coloured glass and it is why the product is not a chosen colour.
  if (rel.op.filter) {
    const peak = Math.max(...partnerLin, 1e-6);
    return mapToGamut(toLch(anchorLin.map((v, i) => v * (partnerLin[i] / peak))));
  }
  // Two emitters superposing, normalised back into range.
  if (rel.op.mix) {
    const sum = anchorLin.map((v, i) => v + partnerLin[i]);
    const peak = Math.max(...sum, 1);
    return mapToGamut(toLch(sum.map((v) => v / peak)));
  }
  return anchorLin;
}

// ------------------------------------------------------------- in-game use
// 4 anchors x 9 families. What the colour MEANS where it appears, and how the
// player produces or encounters it. Never "a nice blue".

const CONTEXT = {
  'Ambient.DeepBlue': {
    monochromatic: { where: 'the ambient volume of Act 0 and the lower rungs of the blue escalation', how: 'the player raises or lowers it by waking structure, never by a setting. Tints read as the room becoming barely more legible; shades push the far end of a corridor and the underside of geometry into unknown vertical extent.' },
    chroma:        { where: 'what matte concrete and dust return of the void', how: 'muted steps are reflected colour, not a source. The charged step is a region whose atmosphere already carries energy before any fixture is visible.' },
    analogous:     { where: 'neighbouring sectors of the complex', how: 'adjacent spaces differ by one analogous step, so a player navigating by colour can tell where they are without a map and without being told that is possible.' },
    complementary: { where: 'the spill of an amber source the player cannot see', how: 'encountered as a wall wash that implies a room off-axis. Reference plate 01 — the warmth is adjacent, never where you stand.' },
    split:         { where: 'spaces lit from two off-axis apertures', how: 'the two directions warmth can arrive from. Standing between them is how the player learns a space has more than one way in.' },
    triadic:       { where: 'a space receiving a contribution from a source the player has not found', how: 'the third temperature is a clue that is never labelled a clue (Law 6).' },
    tetradic:      { where: 'the lattice halls where four contributions meet', how: 'the centre is deliberately the least trustworthy region in the game. Reference plate 05.' },
    temperature:   { where: 'the same void under a warmer or colder emitter', how: 'the SHIFT is the information, not the hue. It tells the player the source changed while they were elsewhere.' },
    interaction:   { where: 'the void seen through glass, water or a canopy, and where two atmospheres meet at a threshold', how: 'a product of absorption and superposition. Nobody authored it; the player made it by putting something between themselves and the light.' },
  },
  'Discovery.NeonGreen': {
    monochromatic: { where: 'the switch and everything the switch family becomes', how: 'tints are the emissive core at close range; shades are the same signal seen at distance through the ambient. Both are the same object.' },
    chroma:        { where: 'signal degradation', how: 'a muted step is a dying, dirty or partially occluded indicator. The charged step is a system running harder than it should. The player learns to read condition from saturation without being told.' },
    analogous:     { where: 'other artificial infrastructure', how: 'sibling systems sit one analogous step away, so a network reads as a network. The player infers a family (Law 12: they may not).' },
    complementary: { where: 'the magenta-red that appears where the green signal meets its opposite', how: 'produced, not placed — a green source through a material that absorbs green. The result is the strongest available legibility contrast in the room.' },
    split:         { where: 'a signal reflected off two different surfaces', how: 'the two returns differ, and the difference is a material fingerprint the player can learn to read.' },
    triadic:       { where: 'three-source infrastructure spaces', how: 'the triad is the visual proof that the world runs more than one kind of system, long before the player can interact with any of them.' },
    tetradic:      { where: 'dense machine rooms', how: 'four separated hues is the only permitted way to keep a dense space legible without adding light (constitution/11).' },
    temperature:   { where: 'the signal under thermal stress', how: 'warmed is a system overheating; cooled is one starved of energy. Temperature is a physical state here, not a palette choice.' },
    interaction:   { where: 'green through blue infrastructure, and green superposed on the high-state blue', how: 'the interaction products are the first colours the player encounters that they cannot find anywhere else in the world.' },
  },
  'Ambient.RoyalBlue': {
    monochromatic: { where: 'the Act I atmosphere — the world awake', how: 'the top of the blue escalation. Tints are the atmosphere at full energy; shades are the same identity holding in a space the player has not yet powered.' },
    chroma:        { where: 'atmospheric density', how: 'muted steps are the high-state blue at distance or through dust. Charged is a region at the limit of what its infrastructure can carry.' },
    analogous:     { where: 'the Blue Works and its neighbouring sectors', how: 'a long region reads as one place because its variation stays analogous. Crossing out of it is legible before any sign says so.' },
    complementary: { where: 'the amber district seen from inside the blue', how: 'this is the identity pairing of reference plate 08, encountered rather than stated: maximum perceptual contrast at a boundary the player walks up to.' },
    split:         { where: 'thresholds between a cold region and two warm ones', how: 'the split tells the player there are two ways out, which is a fact about the world and never a marker.' },
    triadic:       { where: 'sectors running incompatible systems', how: 'a triad in one frame means the player is somewhere that three infrastructures overlap, which is where the most unexpected interactions occur.' },
    tetradic:      { where: 'the largest interior volumes', how: 'four separated hues across an enormous space is how scale is stated without a wall (reference plate 06).' },
    temperature:   { where: 'the high-state blue under a warm or cold dominant source', how: 'the same atmosphere, two readings. Which one a player is seeing tells them what is running nearby.' },
    interaction:   { where: 'royal blue through amber-absorbing glass, and royal blue superposed with amber', how: 'the superposition is the near-white the reference plates reserve for a beam-facing plane. It is a product, never a paint.' },
  },
  'Warm.Amber': {
    monochromatic: { where: 'the carried emitter and every warm reveal', how: 'tints are the core of the beam and a beam-facing plane blowing out; shades are the falloff and the reflected return off a wet floor. One source, a whole family.' },
    chroma:        { where: 'the beam through a medium', how: 'muted is amber through dust, smoke or distance. Charged is the emitter at the top of its range, which the player can cause and which has consequences.' },
    analogous:     { where: 'a run of warm fixtures down a corridor', how: 'reference plate 03 — repeated warm points as a leading line. Each fixture sits one analogous step from its neighbours so the run reads as a run and not as copies.' },
    complementary: { where: 'the cold destination at the end of the warm path', how: 'amber is the path; the destination is cold. The complement is where the player is going, and they can see it from where they are.' },
    split:         { where: 'a warm source flanked by two cold volumes', how: 'the composition of reference plate 01 inverted. Both are valid; what is fixed is that warm and cold never occupy the same plane.' },
    triadic:       { where: 'spaces where a third system contributes', how: 'the triad marks a room whose lighting the player did not fully cause, which is a standing invitation to work out who did.' },
    tetradic:      { where: 'reflection chains across a large volume', how: 'four hues from one source means the player built a chain. This is the palette of a space someone made rather than found.' },
    temperature:   { where: 'the emitter at different energies', how: 'warmed and cooled are the SAME LIGHT at different temperatures — a physical state the player alters by physical means, never with a colour picker.' },
    interaction:   { where: 'amber through blue-absorbing material, and amber superposed on the high-state blue', how: 'the filtered product is how a player discovers that a material can take a colour away. That discovery is the doorway to the whole optics layer.' },
  },
};

// ------------------------------------------------------------------- build

const tokens = {};
let count = 0;
for (const a of ANCHORS) {
  const lin = resolveColor({ kind: 'hex', hex: a.hex }).linear;
  const partner = resolveColor({ kind: 'hex', hex: ANCHORS.find((x) => x.token === PARTNER[a.token]).hex }).linear;
  for (const rel of RELATIONS) {
    const out = derive(lin, rel, partner);
    const ctx = CONTEXT[a.token][rel.family];
    const name = `Derived.${a.short}.${rel.id}`;
    tokens[name] = {
      hex: toHex(canonical(out)),
      status: 'DERIVED — a seed, not a limit. Not an anchor. Not part of a master palette.',
      derived_from: a.token,
      anchor_hex: a.hex,
      relation: rel.id,
      family: rel.family,
      derivation: {
        space: 'oklch',
        ...rel.op,
        ...(rel.op.filter || rel.op.mix ? { partner: PARTNER[a.token] } : {}),
        note: 'Re-run this operation at any other parameter value to obtain colours that are not in this file. The relation is the grammar; the entry is one sample of it.',
      },
      semantic: a.semantic,
      appears_in: ctx.where,
      interaction: ctx.how,
      role: rel.family === 'interaction' ? 'interaction product' : rel.family === 'chroma' ? 'reflected / material-dependent' : 'emitted or environmental',
    };
    count++;
  }
}

const doc = {
  id: 'palette-derived',
  version: 1,
  status: 'ACTIVE — a contextual library derived from the anchors by colour theory',
  count,
  master_palette: null,
  master_palette_rule: 'There is still no master palette (D3). This file is 96 SEEDS produced by 24 relations over 4 anchors. Every entry records the operation that produced it; running any relation at a different parameter yields a colour that is not here, and that colour is equally canonical.',
  anchor_rule: 'Law 14. The four anchors are historical and canonical discoveries, not the permitted universe. Nothing here replaces, relocates or improves them. data/palette.json remains authoritative for the anchors themselves.',
  namespace: 'Derived.*',
  generated_by: 'tools/derive-palette.mjs — regenerate rather than hand-edit',
  relations: RELATIONS.map((r) => ({ id: r.id, family: r.family, op: r.op })),
  relation_rule: 'The relation list is open. Adding a relation adds a family across every anchor at once, which is the difference between a grammar and a chart.',
  usage_rule: 'These are TOKENS. Gameplay code names a token; it never names a hex (constitution/07). A generated colour enters Procedural.* at runtime and is indistinguishable downstream from anything here.',
  tokens,
};
process.stdout.write(JSON.stringify(doc, null, 2) + '\n');
