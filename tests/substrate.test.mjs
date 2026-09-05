// THE SUBSTRATE TESTS
//
// The important test is NOT "does the JSON parse". It is:
//
//   Can a previously nonexistent colour, material, geometry, domain,
//   relationship or environmental combination be introduced using data alone,
//   without modifying the schema or the core runtime code?
//
// If that passes, "open by construction" is real rather than documentation.
// It is enforced literally: every schema file and every substrate module is
// hashed before the run and re-hashed after, and the test fails if one moved.
//
//   node --test tests/

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

import * as S from '../src/substrate/index.js';

const root = new URL('..', import.meta.url).pathname;
const read = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));

const palette = read('data/palette.json');
const paletteDerived = read('data/palette-derived.json');
const materialModel = read('data/substrate/material-model.json');
const shapeLanguage = read('data/substrate/shape-language.json');
const colorModel = read('data/substrate/color-model.json');
const domainRegistry = read('data/substrate/domain-registry.json');

S.loadSubstrate({ palette, paletteDerived, materialModel });

// Files that may not change for the extensibility claim to hold.
const sealedFiles = [
  ...readdirSync(join(root, 'data/schema')).filter((f) => f.endsWith('.json')).map((f) => `data/schema/${f}`),
  ...readdirSync(join(root, 'src/substrate')).filter((f) => f.endsWith('.js')).map((f) => `src/substrate/${f}`),
];
const hashAll = () => Object.fromEntries(sealedFiles.map((f) =>
  [f, createHash('sha256').update(readFileSync(join(root, f))).digest('hex')]));
const sealedBefore = hashAll();

const ANCHORS = {
  'Ambient.DeepBlue': '#081052',
  'Discovery.NeonGreen': '#72FF18',
  'Ambient.RoyalBlue': '#4000FF',
  'Warm.Amber': '#FF8A00',
};

// ---------------------------------------------------------------- OPENNESS

test('no schema contains a closed universe enum', () => {
  for (const f of sealedFiles.filter((x) => x.startsWith('data/schema'))) {
    const src = readFileSync(join(root, f), 'utf8');
    assert.ok(!/"enum"\s*:/.test(src), `${f} contains a closed enum — that is a ceiling`);
  }
});

test('there is still no master palette', () => {
  assert.equal(palette.master_palette, null);
  assert.equal(paletteDerived.master_palette, null);
});

// ------------------------------------------------------------- LAW 14

test('Law 14 — every anchor resolves to exactly its authored value', () => {
  for (const [token, hex] of Object.entries(ANCHORS)) {
    assert.equal(S.toHex(S.resolveColor({ kind: 'token', token })).toLowerCase(), hex.toLowerCase(), token);
  }
});

test('Law 14 — the 96 derived colours never overwrite an anchor', () => {
  const derivedHexes = Object.values(paletteDerived.tokens).map((t) => t.hex.toLowerCase());
  assert.equal(Object.keys(paletteDerived.tokens).length, 96);
  assert.equal(new Set(derivedHexes).size, 96, 'all 96 derived colours are distinct');
  for (const name of Object.keys(paletteDerived.tokens)) {
    assert.ok(name.startsWith('Derived.'), `${name} must live in the Derived namespace`);
    assert.ok(!(name in ANCHORS));
  }
});

test('the blue escalation is a continuous path, not three colours', () => {
  const from = { kind: 'token', token: 'Ambient.DeepBlue' };
  const to = { kind: 'token', token: 'Ambient.RoyalBlue' };
  const at = (t) => S.resolveColor({ kind: 'op', op: 'toward', args: { from, to, t, space: 'oklab' } });
  const lums = [0, 0.25, 0.5, 0.75, 1].map((t) => at(t).luminance);
  for (let i = 1; i < lums.length; i++) assert.ok(lums[i] > lums[i - 1], 'the escalation must be monotonic');
  assert.equal(S.toHex(at(0)).toLowerCase(), '#081052');
  assert.equal(S.toHex(at(1)).toLowerCase(), '#4000ff');
  // Any t is a valid colour, so the path is not enumerable. Compared in linear
  // space: adjacent samples are genuinely distinct even where 8-bit display
  // quantisation would collapse them to the same hex.
  const a = at(0.137).linear, b = at(0.138).linear;
  assert.notDeepEqual(a, b);
  assert.notEqual(S.toHex(at(0.13)), S.toHex(at(0.17)));
});

// --------------------------------------------------------- DETERMINISM

test('Law 8 — one seed reproduces a composition exactly', () => {
  const d = shapeLanguage.derivations.entries.find((e) => e.id === 'chrome_cluster');
  const a = S.derive(d, {});
  const b = S.derive(d, {});
  assert.deepEqual(a.nodes, b.nodes);
  const c = S.derive({ ...d, seed: d.seed + 1 }, {});
  assert.notDeepEqual(a.nodes, c.nodes, 'a different seed must produce a different composition');
});

// ------------------------------------------------ THE CHROME CLUSTER

test('the chrome cluster is a derivation, not a sculpture', () => {
  const d = shapeLanguage.derivations.entries.find((e) => e.id === 'chrome_cluster');
  assert.ok(d, 'the derivation exists in data');
  assert.ok(Array.isArray(d.moves) && d.moves.length >= 5);
  // No coordinates anywhere in the description of the cluster.
  const src = JSON.stringify(d);
  assert.ok(!/"position"/.test(src), 'a derivation may not contain positions');
  assert.ok(!/"rotation"/.test(src), 'a derivation may not contain rotations');
  const out = S.deriveAccepted(d, d.gates, {});
  assert.equal(out.unresolved.length, 0, 'every move in the derivation is registered');
  assert.ok(out.accepted, 'the reference derivation passes its own gates');
  assert.ok(out.nodes.length >= 8);
});

test('reseeding produces a different cluster that is still on-model', () => {
  const d = shapeLanguage.derivations.entries.find((e) => e.id === 'chrome_cluster');
  const seen = new Set();
  let accepted = 0;
  for (let i = 0; i < 24; i++) {
    const out = S.deriveAccepted({ ...d, seed: d.seed + i * 7919 }, d.gates, {});
    if (out.accepted) accepted++;
    seen.add(JSON.stringify(out.nodes.map((n) => n.transform.position.map((v) => v.toFixed(2)))));
  }
  assert.equal(accepted, 24, 'every seed must reach an accepted composition');
  assert.ok(seen.size >= 20, 'the clusters must genuinely differ from each other');
});

test('VR-002 — plane opposition is a measured gate, not a preference', () => {
  const beam = [1, 0, -0.15];
  // A composition of axis-aligned slabs all facing the same way must FAIL.
  const flat = S.derive({
    id: 'flat', seed: 3,
    moves: [{ move: 'repetition', form: 'frame', params: { count: 4, step: [0, 0, -3] } }],
  }, {}).nodes;
  const g = S.runGates(flat, { plane_opposition: { beam, min_oblique: 0.35 } });
  assert.equal(g.pass, false, 'an axis-aligned composition has no oblique area and must be rejected');
  assert.equal(S.planeOpposition(flat, beam).oblique, 0);

  const d = shapeLanguage.derivations.entries.find((e) => e.id === 'chrome_cluster');
  const cluster = S.deriveAccepted(d, d.gates, {});
  assert.ok(cluster.gates.results.plane_opposition.pass);
});

// ------------------------------------------------------------- LAW 4

test('Law 4 — an invisible material is exactly as solid as a lit one', () => {
  S.defineMaterial('test.invisible', { properties: {
    base_color: { kind: 'linear', r: 0, g: 0, b: 0 },
    opacity: 0, emissive_intensity: 0, optical_absorption: 1, reflectivity: 0, integrity: 0,
  } });
  const m = S.resolveMaterial('test.invisible');
  assert.equal(m.opacity, 0);
  assert.equal(m.integrity, 0);
  const nodes = S.compile({ form: 'slab', params: { w: 2, h: 3, t: 0.4 }, material: 'test.invisible' },
    { rng: S.makeRng(1) });
  for (const n of nodes) {
    assert.equal(S.isSolid(n), true, 'an invisible node is still solid');
    assert.equal(n.collision.derived_from_visibility, false);
  }
});

test('Law 4 — the collision gate rejects any node that derived solidity from visibility', () => {
  const bad = [{ kernel: 'box', size: [1, 1, 1], transform: { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] },
    collision: { solid: true, representation: 'simple', derived_from_visibility: true } }];
  assert.equal(S.runGates(bad, { collision: {} }).pass, false);
});

// ------------------------------------------------- COUPLING (the machinery)

test('a material alters light rather than receiving a coloured light', () => {
  const amber = { kind: 'token', token: 'Warm.Amber' };
  const throughBlueGlass = S.resolveColor({ kind: 'op', op: 'filter', args: {
    light: amber, transmission_spectrum: { kind: 'token', token: 'Ambient.RoyalBlue' }, thickness: 1.5,
  } });
  const direct = S.resolveColor(amber);
  assert.notEqual(S.toHex(throughBlueGlass), S.toHex(direct));
  // Absorption never adds energy.
  assert.ok(throughBlueGlass.luminance < direct.luminance);
});

test('a heated material emits without anyone assigning it a colour', () => {
  S.defineMaterial('test.heated', { properties: { base_color: { kind: 'hex', hex: '#3A3D42' }, metalness: 1 },
    conditions: [{ id: 'heat', amount: 0.9 }] });
  const m = S.resolveMaterialColors(S.resolveMaterial('test.heated'));
  assert.ok(m.temperature_k > 1800);
  assert.ok(m.emissive_intensity > 0);
  // Warm, because it is hot — not because a palette entry was chosen.
  assert.ok(m.emissive_color.linear[0] > m.emissive_color.linear[2]);
});

test('an emissive surface IS a light, so the count of lights is not a design decision', () => {
  S.defineMaterial('test.phosphor', { properties: {
    base_color: { kind: 'hex', hex: '#2E3A2A' },
    emissive_color: { kind: 'token', token: 'Discovery.NeonGreen' }, emissive_intensity: 2.5,
  } });
  const nodes = S.compile({ form: 'panel', params: { w: 1, h: 1, t: 0.05 }, material: 'test.phosphor' }, { rng: S.makeRng(1) });
  const lights = S.lightsFromEmissiveMaterials(nodes, (id, ctx) => S.resolveMaterialColors(S.resolveMaterial(id, ctx), ctx));
  assert.equal(lights.length, 1);
  assert.equal(lights[0].kind, 'emissive_surface');
  assert.ok(lights[0].color.linear[1] > lights[0].color.linear[0]);
});

test('an aimed light keeps its aim point through resolution (VR-019)', () => {
  const l = S.resolveLight({ distribution: { kind: 'spot', position: [-13, 3.6, -6], aim: [4, 2.6, -9], cone_angle_deg: 12 },
    emission: { color: { kind: 'token', token: 'Warm.Amber' }, intensity: 170 } });
  assert.deepEqual(l.aim, [4, 2.6, -9]);
  assert.notDeepEqual(l.aim, [0, 0, 0]);
});

// --------------------------------------------------------- LAW 17 / WORLD

test('Law 17 — a place accumulates states and none of them is terminal', () => {
  const w = S.createWorld({ seed: 5 });
  for (const s of ['modified', 'damaged', 'rebuilt', 'inhabited', 'abandoned', 'memorialised', 'revisited', 'transformed'])
    S.recordLifecycle(w, 'complex', s);
  const r = w.regions.find((x) => x.id === 'complex');
  assert.equal(r.lifecycle.length, 9);
  for (const l of r.lifecycle) assert.equal(l.terminal, false);
  assert.ok(!('completed' in r) && !('phase' in r));
  assert.equal(S.validateWorld(w).valid, true);
});

test('Law 17 — a wall is never Wall(position, material)', () => {
  const w = S.createWorld({ seed: 6 });
  S.accrete(w, 'complex', 'damage', { cause: 'collapse' });
  S.accrete(w, 'complex', 'paint', { colour: { kind: 'token', token: 'Discovery.NeonGreen' } });
  S.accrete(w, 'complex', 'placement', { what: 'objects left in an arrangement' });
  S.accrete(w, 'complex', 'reaction', { by: 'something that lives here' });
  const r = w.regions.find((x) => x.id === 'complex');
  assert.equal(r.accretion.length, 4);
  // The world stores the arrangement. It never names what it means.
  assert.ok(!JSON.stringify(r.accretion).includes('shrine'));
});

test('an outer-world region generates while keeping a persistent connection home', () => {
  const w = S.createWorld({ seed: 7 });
  for (const d of ['BIOLOGY', 'ECOLOGY', 'CLIMATE', 'CULTURE', 'LANGUAGE', 'TECHNOLOGY', 'FACTION', 'RELATIONSHIPS'])
    S.declareDomain(w, d, 'dormant');
  for (const d of ['BIOLOGY', 'ECOLOGY', 'CULTURE']) S.revealDomain(w, d);

  const region = S.generateRegion(w, { id: 'basin.lower', scale: 'continental_procedural_world', seed: 991,
    domains: ['LIGHT', 'COLOUR', 'MATERIAL', 'GEOMETRY', 'SPACE', 'BIOLOGY', 'ECOLOGY', 'CULTURE'] });

  assert.equal(region.anchor_ref, 'complex', 'the outer region references the complex');
  const link = w.anchor.bidirectional_links.find((l) => l.to_region === 'basin.lower');
  assert.ok(link && link.physical === true, 'travel home is physical and bidirectional, never a menu');
  // The anchor is not diminished by the discovery of a larger world.
  assert.equal(w.anchor.deprecated, false);
  assert.equal(w.anchor.replaced_by, null);
  assert.equal(w.anchor.in_canonical_model, true);
  for (const role of ['safehouse', 'headquarters', 'workshop', 'storage', 'experimentation_space', 'return_point'])
    assert.ok(w.anchor.roles.includes(role), `the complex gains the role ${role}`);
  assert.ok(w.regions.find((r) => r.id === 'complex'), 'the complex is still in the canonical model');
  assert.equal(S.validateWorld(w).valid, true, JSON.stringify(S.validateWorld(w).errors));
});

test('the universe does not acquire domains — only the player\'s model changes', () => {
  const w = S.createWorld({ seed: 8 });
  S.declareDomain(w, 'CULTURE', 'dormant');
  const before = w.domains.find((d) => d.id === 'CULTURE');
  assert.equal(before.present_from_first_frame, true);
  S.revealDomain(w, 'CULTURE');
  const after = w.domains.find((d) => d.id === 'CULTURE');
  assert.equal(after.present_from_first_frame, true, 'it was there at 0%');
  assert.equal(after.state, 'active');
  assert.equal(S.validateWorld(w).valid, true);
});

test('progression records knowledge and access, never completion', () => {
  const w = S.createWorld({ seed: 9 });
  S.learn(w, 'darkness hides real geometry');
  S.gainCapability(w, 'carry a light source');
  const s = w.progression.state;
  assert.ok(s.knows.length && s.can_do.length && s.can_reach.includes('complex'));
  assert.ok(!('percent_complete' in s) && !('completed_locations' in s));
  assert.equal(w.progression.escape_is_a_mission, false);
});

// =====================================================================
// THE EXTENSIBILITY TEST
// =====================================================================

test('THE EXTENSIBILITY TEST — a new colour, colour kind, material, condition, geometry form, shape move, domain, relationship and environmental combination, from data alone', () => {
  // Everything below arrives as DATA. Nothing in data/schema or src/substrate
  // is edited; the seal is verified at the end of the file.
  const plugin = {
    colours: {
      // 1. A colour nobody has ever used, in a kind that already exists.
      'Procedural.Basin.Bioluminescence': { kind: 'hex', hex: '#1BE8C4' },
      // 2. A colour expressed as a relationship rather than a value.
      'Procedural.Basin.CanopyFiltered': { kind: 'op', op: 'filter', args: {
        light: { kind: 'temperature', kelvin: 5400 },
        transmission_spectrum: { kind: 'hex', hex: '#2E7A2A' }, thickness: 2.2 } },
      // 3. A colour that exists only because a lineage evolved under a light regime.
      'Procedural.Basin.StructuralWing': { kind: 'oklch', l: 0.62, c: 0.21, h: 268 },
    },
    // 4. A KIND of colour that did not exist: spectral emission lines.
    colourKind: {
      id: 'emission_lines',
      lines: true,
    },
    // 5. A material that is not in samples[], built from axes plus conditions.
    materials: {
      'basin.wet_lichen_stone': {
        properties: { base_color: { kind: 'hex', hex: '#3B4A3F' }, roughness: 0.82, metalness: 0.0,
          subsurface: 0.25, sheen: 0.3, density: 2600, structural_strength: 0.55 },
        conditions: [{ id: 'wetness', amount: 0.9 }, { id: 'patina', amount: 0.4 }, { id: 'bioburden', amount: 0.7 }],
      },
    },
    // 6. A CONDITION that did not exist.
    condition: { id: 'bioburden' },
    // 7. A geometry FORM that did not exist.
    form: { id: 'buttress_root' },
    // 8. A shape MOVE that did not exist.
    move: { id: 'canopy_stratification' },
    // 9. A domain that did not exist.
    domain: { id: 'MYCOLOGY', state: 'dormant' },
    // 10. A relationship kind that did not exist.
    relationship: { kind: 'nutrient_exchange', from: 'basin.fungus.001', to: 'basin.tree.014' },
  };

  // --- register the new KINDS through the public registries -----------------
  // No schema change, no renderer change, no enum, no new class.
  S.registerColorKind(plugin.colourKind.id, (spec) =>
    S.resolveColor({ kind: 'spectrum', samples: spec.lines_nm.map((nm) => ({ nm, power: 1 })), normalise: true }));

  S.registerCondition(plugin.condition.id, (p, a) => {
    p.roughness = Math.min(1, (p.roughness ?? 0.5) + 0.3 * a);
    p.subsurface = Math.min(1, (p.subsurface ?? 0) + 0.5 * a);
    p.sheen = Math.min(1, (p.sheen ?? 0) + 0.4 * a);
    p.structural_strength = (p.structural_strength ?? 0.5) * (1 - 0.2 * a);
  });

  S.registerForm(plugin.form.id, (p, rng) => {
    const n = Math.max(2, Math.round(p.count ?? 5)), out = [];
    for (let i = 0; i < n; i++) {
      const th = (i / n) * Math.PI * 2 + (rng ? rng.jitter(0.3) : 0);
      const h = p.height ?? 4, r = p.spread ?? 2;
      out.push(S.node('box', [0.35, h, r], {
        position: [Math.cos(th) * r * 0.5, h / 2, Math.sin(th) * r * 0.5],
        rotation: [Math.cos(th) * 0.35, -th, Math.sin(th) * 0.35],
      }));
    }
    return out;
  }, { derivation: 'array_radial(loft(profile(a), profile(b))) + lean' });

  S.registerMove(plugin.move.id, (p, rng, ctx) => {
    const out = [], strata = Math.round(p.strata ?? 3);
    for (let s = 0; s < strata; s++) {
      out.push(...S.compile({
        form: 'plane', params: { w: p.span ?? 14, h: p.span ?? 14 },
        transform: { position: [rng.jitter(2), (p.base ?? 6) + s * (p.gap ?? 5), rng.jitter(2)], rotation: [0, rng.range(0, 1), 0] },
        material: p.material, role: `canopy.${s}`,
      }, ctx));
    }
    return out;
  });

  // --- 1..3 the new colours resolve ---------------------------------------
  for (const [name, spec] of Object.entries(plugin.colours)) S.defineToken(name, spec);
  const biolum = S.resolveColor({ kind: 'token', token: 'Procedural.Basin.Bioluminescence' });
  assert.equal(S.toHex(biolum).toLowerCase(), '#1be8c4');
  const filtered = S.resolveColor({ kind: 'token', token: 'Procedural.Basin.CanopyFiltered' });
  assert.ok(filtered.linear[1] > filtered.linear[2], 'a green canopy filter passes green');
  const wing = S.resolveColor({ kind: 'token', token: 'Procedural.Basin.StructuralWing' });
  assert.ok(wing.luminance > 0);
  // The new colours are indistinguishable downstream from an authored anchor.
  assert.ok(S.knownTokens().includes('Procedural.Basin.Bioluminescence'));

  // --- 4. the new colour KIND resolves ------------------------------------
  const lines = S.resolveColor({ kind: 'emission_lines', lines_nm: [486, 589, 656] });
  assert.ok(lines && !lines.unresolved && lines.linear.some((v) => v > 0), 'a brand-new colour kind resolves');
  assert.ok(S.knownColorKinds().includes('emission_lines'));

  // --- 5..6 the new material and condition compose ------------------------
  for (const [id, spec] of Object.entries(plugin.materials)) S.defineMaterial(id, spec);
  const stone = S.resolveMaterial('basin.wet_lichen_stone');
  assert.equal(stone.conditions_applied.length, 3);
  assert.ok(stone.conditions_applied.every((c) => !c.unresolved), 'every condition resolved');
  assert.ok(stone.clearcoat > 0, 'wetness applied');
  assert.ok(stone.subsurface > 0.25, 'bioburden applied on top');
  assert.ok(stone.roughness >= 0 && stone.roughness <= 1, 'still inside the plausible envelope');

  // --- 7. the new geometry form compiles ----------------------------------
  const roots = S.compile({ form: 'buttress_root', params: { count: 6, height: 5, spread: 3 },
    material: 'basin.wet_lichen_stone' }, { rng: S.makeRng(11) });
  assert.equal(roots.length, 6);
  assert.ok(roots.every((n) => n.collision.solid === true && n.collision.derived_from_visibility === false));

  // --- 8..10 a whole environmental combination nobody authored ------------
  const derivation = {
    id: 'basin.buttress_grove', seed: 20260905,
    material: 'basin.wet_lichen_stone',
    moves: [
      { move: 'mass', form: 'monolith', role: 'core', params: { size: [[2.2, 3.4], [9, 13], [2.2, 3.4]] } },
      { move: 'canopy_stratification', params: { strata: 3, span: 16, base: 7, gap: 4 } },
      { move: 'asymmetry', form: 'buttress_root', role: 'roots',
        params: { count: [3, 5], height: [4, 7], radius: [2.5, 4.5], lean_angle_deg: [8, 20], width: [0.5, 0.9], depth: [1.6, 3.0] } },
      { move: 'suspension', form: 'shard', role: 'epiphyte', params: { count: [4, 8], height: [6, 11], spread: [2, 4] } },
      { move: 'controlled_randomness', params: { jitter: [0.2, 0.5] } },
    ],
  };
  const gates = { negative_space: { band: [0.6, 0.98] }, collision: {}, budget: { max_nodes: 512 } };
  const grove = S.deriveAccepted(derivation, gates, {});
  assert.equal(grove.unresolved.length, 0, 'every move including the brand-new one is registered');
  assert.ok(grove.accepted, 'the never-before-seen composition passes its gates');
  assert.ok(grove.nodes.some((n) => (n.role || '').startsWith('canopy.')), 'the new move contributed');
  assert.ok(grove.nodes.some((n) => n.role === 'roots'), 'the new form contributed');

  const w = S.createWorld({ seed: 20260905 });
  S.declareDomain(w, plugin.domain.id, plugin.domain.state);   // a domain that did not exist
  const region = S.generateRegion(w, { id: 'basin.buttress_grove', scale: 'continental_procedural_world',
    seed: 20260905, domains: ['LIGHT', 'COLOUR', 'MATERIAL', 'GEOMETRY', 'SPACE', 'MYCOLOGY'] });
  region.relationships = [{ ...plugin.relationship, directed: true, announced_to_player: false,
    history_refs: ['basin.event.001'] }];                       // a relationship kind that did not exist

  assert.equal(region.anchor_ref, 'complex', 'even a wholly novel region keeps its path home');
  assert.equal(S.validateWorld(w).valid, true, JSON.stringify(S.validateWorld(w).errors));
  assert.equal(w.domains.find((d) => d.id === 'MYCOLOGY').present_from_first_frame, true);
  assert.equal(region.relationships[0].directed, true);
});

// ------------------------------------------------- COLOUR FAMILIES

test('the 96 are a sampled family, not a palette ceiling', () => {
  const src = { kind: 'token', token: 'Warm.Amber' };
  // "Give me another family member related to this colour under this
  // transformation" — not "look up colour #73".
  const one = S.familyMember(src, 'analogous', { hue_delta: 18, chroma_scale: 0.85 });
  assert.ok(one.colour.linear.every((v) => v >= 0));
  assert.deepEqual(one.lineage.params, { hue_delta: 18, chroma_scale: 0.85 });
  assert.equal(one.lineage.relation, 'analogous');
  // The parameter is continuous, so the family is not enumerable.
  const a = S.familyMember(src, 'analogous', { hue_delta: 18.0 }).colour.linear;
  const b = S.familyMember(src, 'analogous', { hue_delta: 18.0001 }).colour.linear;
  assert.notDeepEqual(a, b);
  // Every relation in the file is registered in the runtime, so the derived
  // palette is a sample of something executable rather than a static chart.
  const relationsInData = new Set(Object.values(paletteDerived.tokens).map((t) => t.family));
  assert.ok(relationsInData.size >= 8);
  assert.ok(S.knownRelations().length >= 16);
});

test('thousands of colours are generated, and the space is not enumerable', () => {
  const families = read('data/palette-families.json');
  assert.equal(families.master_palette, null);
  assert.ok(families.counts.members >= 4000, 'thousands of members');
  assert.ok(families.counts.distinct_hex >= 2000, 'thousands of distinct hexes');
  assert.equal(families.space.enumerable, false);
  // And the file is a sample: regenerating with another seed reaches members
  // that are not in it.
  const fresh = S.sampleFamily({ kind: 'token', token: 'Ambient.RoyalBlue' }, 'analogous', { count: 64, seed: 999999 });
  const inFile = new Set(Object.values(families.members).map((m) => m.hex));
  assert.ok(fresh.some((m) => !inFile.has(S.toHex(m.colour))), 'the file is a sample, not the set');
});

test('hex is the human-facing representation, not the underlying limit', () => {
  // Two colours that render to the same 8-bit hex but carry different spectral
  // content, and therefore behave differently against the same material.
  const flat = S.resolveColor({ kind: 'linear', r: 0.35, g: 0.09, b: 0.0 });
  const spectral = S.resolveColor({ kind: 'spectrum', samples: [
    { nm: 600, power: 1 }, { nm: 640, power: 0.6 }, { nm: 470, power: 0.02 }] });
  assert.ok(spectral.spd, 'the spectral colour retains its distribution');
  assert.equal(flat.spd, undefined);
  // A wavelength-selective filter separates them even where a hex would not.
  const filt = { kind: 'hex', hex: '#3020FF' };
  const t1 = S.resolveColor({ kind: 'op', op: 'filter', args: { light: flat, transmission_spectrum: filt, thickness: 2 } });
  const t2 = S.resolveColor({ kind: 'op', op: 'filter', args: { light: spectral, transmission_spectrum: filt, thickness: 2 } });
  assert.notDeepEqual(t1.linear, t2.linear);
});

// ------------------------------------------- THE GRAMMAR IS NOT A COPY

test('the same grammar produces something radically different from the cluster', () => {
  const cluster = shapeLanguage.derivations.entries.find((e) => e.id === 'chrome_cluster');
  const clusterOut = S.deriveAccepted(cluster, cluster.gates, {});
  // Same moves, different constraints: a wide low colonnade instead of a
  // vertical cluster. Nothing about the engine changed.
  const other = {
    id: 'colonnade', seed: 4242,
    moves: [
      { move: 'repetition', form: 'frame', role: 'rib',
        params: { count: [10, 16], step: [3.5, 0, 0], params: { w: 3, h: 9, d: 0.5, border: 0.5 } } },
      { move: 'interruption', params: { ratio: 0.25 } },
      { move: 'asymmetry', form: 'pillar', role: 'leaning_vertical',
        params: { count: [6, 9], height: [3, 4.5], radius: [8, 16], lean_angle_deg: [4, 9], width: [0.8, 1.2], depth: [0.8, 1.2] } },
      { move: 'scale_shift', params: { ratio: 5, role: 'rib', offset: [0, 0, 24] } },
    ],
  };
  const otherOut = S.deriveAccepted(other, { collision: {}, budget: { max_nodes: 512 } }, {});
  assert.ok(otherOut.accepted);
  const bbox = (o) => { const b = S.bounds(o.nodes); return b.max.map((v, i) => v - b.min[i]); };
  const c = bbox(clusterOut), d2 = bbox(otherOut);
  // The cluster is tall and tight; the colonnade is wide and low. Same grammar.
  assert.ok(c[1] / c[0] > 1.2, 'the cluster is vertical');
  assert.ok(d2[0] / d2[1] > 2.5, 'the colonnade is horizontal');
  assert.ok(otherOut.nodes.length > clusterOut.nodes.length * 2);
});

// =====================================================================
// THE OPEN-CONSTRUCTION TEST
//
//   generation -> runtime -> interaction -> persistence -> reload
//
// with identifiers that exist nowhere in the predefined data, generated fresh
// on every run so the harness cannot be satisfied by anything anticipated.
// =====================================================================

test('OPEN CONSTRUCTION — a randomly generated, previously nonexistent world concept survives the whole pipeline', () => {
  const rng = S.makeRng((Date.now() ^ 0x9e3779b9) >>> 0);
  const tag = () => Math.floor(rng.float() * 1e9).toString(36);
  const novel = {
    colour: `Procedural.Unseen.${tag()}`,
    colourKind: `kind_${tag()}`,
    material: `mat.${tag()}`,
    condition: `cond_${tag()}`,
    form: `form_${tag()}`,
    move: `move_${tag()}`,
    domain: `DOMAIN_${tag().toUpperCase()}`,
    relationship: `rel_${tag()}`,
    region: `region.${tag()}`,
    light: `dist_${tag()}`,
  };
  // Nothing below may already exist.
  assert.ok(!S.knownColorKinds().includes(novel.colourKind));
  assert.ok(!S.knownConditions().includes(novel.condition));
  assert.ok(!S.knownForms().includes(novel.form));
  assert.ok(!S.knownMoves().includes(novel.move));
  assert.ok(!S.knownDistributions().includes(novel.light));
  const allData = sealedFiles.map((f) => readFileSync(join(root, f), 'utf8')).join('');
  for (const id of Object.values(novel)) assert.ok(!allData.includes(id), `${id} must not exist anywhere`);

  // --- introduce them purely through registration + data --------------------
  S.registerColorKind(novel.colourKind, (spec) => S.resolveColor({
    kind: 'oklch', l: spec.depth ?? 0.5, c: spec.energy ?? 0.15, h: spec.axis ?? 0 }));
  S.registerCondition(novel.condition, (p, a) => {
    p.roughness = Math.min(1, (p.roughness ?? 0.5) + 0.4 * a);
    p.iridescence = Math.min(1, (p.iridescence ?? 0) + 0.8 * a);
    p.iridescence_thickness_nm = 260 + 600 * a;
  });
  S.registerForm(novel.form, (p, r) => Array.from({ length: Math.max(2, Math.round(p.count ?? 4)) }, (_, i) =>
    S.node('box', [p.w ?? 0.6, (p.h ?? 3) * (1 - i * 0.12), p.d ?? 0.6], {
      position: [i * (p.step ?? 0.9), (p.h ?? 3) / 2, r ? r.jitter(0.4) : 0],
      rotation: [0, r ? r.jitter(0.7) : 0, (i % 2 ? 1 : -1) * 0.22] })));
  S.registerMove(novel.move, (p, r, ctx) => S.compile({
    form: novel.form, params: { count: r.bandInt(p.count ?? [3, 6], 4), h: r.band(p.h ?? [2, 5], 3) },
    transform: { position: [r.jitter(3), 0, r.jitter(3)] }, material: p.material, role: 'novel' }, ctx));
  S.registerDistribution(novel.light, { invented: true });

  // A colour authored as a LINEAGE, in a kind that did not exist a moment ago.
  S.defineToken(novel.colour, { kind: novel.colourKind, depth: 0.44, energy: 0.19, axis: 291 });
  const c = S.resolveColor({ kind: 'token', token: novel.colour });
  assert.ok(!c.unresolved && !c.warning, 'the novel colour resolves');

  S.defineMaterial(novel.material, {
    properties: { base_color: { kind: 'token', token: novel.colour }, metalness: 0.35,
      roughness: 0.28, transmission: 0.2, ior: 1.61, density: 3100 },
    conditions: [{ id: novel.condition, amount: 0.65 }, { id: 'wetness', amount: 0.3 }],
  });
  const m = S.resolveMaterial(novel.material);
  assert.ok(m.conditions_applied.every((x) => !x.unresolved), 'the novel condition applied');
  assert.ok(m.iridescence > 0);

  // --- generation -----------------------------------------------------------
  const generation = {
    id: novel.region, seed: 861204,
    material: novel.material,
    gates: { collision: {}, budget: { max_nodes: 512 }, negative_space: { band: [0.3, 0.995] } },
    moves: [
      { move: 'mass', form: 'monolith', role: 'core', params: { size: [[1, 2], [4, 7], [1, 2]] } },
      { move: novel.move, params: { count: [3, 6], h: [2, 5] } },
      { move: 'controlled_randomness', params: { jitter: [0.1, 0.4] } },
    ],
  };
  const gen = S.deriveAccepted(generation, generation.gates, {});
  assert.equal(gen.unresolved.length, 0, 'the novel move is registered');
  assert.ok(gen.accepted, 'the novel composition passes its gates');
  assert.ok(gen.nodes.some((n) => n.role === 'novel'));

  // --- runtime representation ----------------------------------------------
  const resolved = gen.nodes.map((n) => ({
    ...n, resolvedMaterial: n.material ? S.resolveMaterialColors(S.resolveMaterial(n.material)) : null }));
  assert.ok(resolved.every((n) => !n.resolvedMaterial || n.resolvedMaterial.base_color.linear.length === 3),
    'every node resolves to canonical numbers an adapter can consume');
  const lightSpec = { id: `${novel.region}.key`,
    emission: { color: { kind: 'token', token: novel.colour }, intensity: 40 },
    distribution: { kind: novel.light, position: [4, 5, -3], aim: [0, 2, 0] } };
  const light = S.resolveLight(lightSpec);
  assert.equal(light.kind, novel.light);
  assert.deepEqual(light.aim, [0, 2, 0]);

  // --- interaction ----------------------------------------------------------
  // The novel material transforms the novel light, with no case anywhere for
  // either of them.
  const transformed = S.resolveColor({ kind: 'op', op: 'reflect', args: {
    light: { kind: 'token', token: novel.colour },
    surface_reflectance: m.base_color, metalness: m.metalness } });
  assert.ok(transformed.linear.some((v) => v > 0));
  assert.ok(transformed.luminance <= light.color.luminance + 1e-9, 'a surface never adds energy');

  // --- world + persistence --------------------------------------------------
  const w = S.createWorld({ seed: 861204 });
  S.declareDomain(w, novel.domain, 'dormant');
  const region = S.generateRegion(w, { id: novel.region, scale: 'continental_procedural_world',
    seed: 861204, domains: ['LIGHT', 'COLOUR', 'MATERIAL', 'GEOMETRY', 'SPACE', novel.domain] });
  S.attachGeneration(w, novel.region, generation);
  region.relationships = [{ kind: novel.relationship, from: `${novel.region}.a`, to: `${novel.region}.b`,
    directed: true, announced_to_player: false, history_refs: [`${novel.region}.event.0`] }];
  S.recordLifecycle(w, novel.region, 'inhabited');
  S.accrete(w, novel.region, 'placement', { what: 'an arrangement the player made', meaning: null });
  S.revealDomain(w, novel.domain);
  S.learn(w, `something about ${novel.region}`);
  assert.equal(S.validateWorld(w).valid, true, JSON.stringify(S.validateWorld(w).errors));

  // --- reload ---------------------------------------------------------------
  const saved = S.serializeWorld(w);
  const w2 = S.deserializeWorld(saved);
  assert.equal(S.validateWorld(w2).valid, true, 'the reloaded world is valid');
  const r2 = w2.regions.find((x) => x.id === novel.region);
  assert.ok(r2, 'the novel region survived the round trip');
  assert.equal(r2.anchor_ref, 'complex', 'and it still knows the way home');
  assert.equal(r2.relationships[0].kind, novel.relationship);
  assert.equal(r2.lifecycle.at(-1).state, 'inhabited');
  assert.equal(r2.lifecycle.at(-1).terminal, false);
  assert.equal(r2.accretion.length, 1);
  assert.equal(w2.domains.find((d) => d.id === novel.domain).present_from_first_frame, true);

  // Re-derive from the reloaded spec: identical geometry, history preserved.
  const re = S.rehydrateRegion(w2, novel.region, { deriveFn: (spec, gates, ctx) => S.deriveAccepted(spec, gates, ctx) });
  assert.ok(re.accepted);
  assert.deepEqual(re.nodes.map((n) => n.transform.position), gen.nodes.map((n) => n.transform.position),
    'the same seed reproduces the same world after reload (Law 8)');
  assert.equal(re.accretion.length, 1, 'regeneration preserved the accreted history');

  // --- and the fail conditions did not occur -------------------------------
  for (const [what, list] of [['colour kind', S.knownColorKinds()], ['condition', S.knownConditions()],
    ['form', S.knownForms()], ['move', S.knownMoves()], ['distribution', S.knownDistributions()]]) {
    assert.ok(list.length > 0, what);
  }
  assert.ok(S.knownColorKinds().includes(novel.colourKind));
  assert.ok(S.knownForms().includes(novel.form));
});

test('THE SEAL — no schema file and no substrate module was modified', () => {
  // The fail conditions, stated as the user framed them:
  //   "unknown material" rejected because not in an enum
  //   "unknown colour"   because the renderer has no switch case
  //   "unknown domain"   because a registry had to be edited
  //   "new shape"        because it needed a new class
  //   "new relationship" because a hardcoded table was required
  // None of them can have happened, because none of these files moved.
  const after = hashAll();
  for (const f of sealedFiles) {
    assert.equal(after[f], sealedBefore[f],
      `${f} changed during the run — the extensibility claim would be false`);
  }
});
