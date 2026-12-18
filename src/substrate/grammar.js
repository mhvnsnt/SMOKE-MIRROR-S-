// SHAPE LANGUAGE — the moves a composition may make.
//
// A composition is a SEED plus a sequence of moves, never coordinates. The
// chrome cluster of the primary target plate is ONE OUTPUT of this grammar.
// Reseed it and you get a different cluster that is still on-model; that is
// the test that this is a grammar and not a copy.
//
// Model: data/substrate/shape-language.json  Schema: data/schema/shape-grammar.schema.json

import { makeRng } from './rng.js';
import { compile, negativeSpace, planeOpposition, bounds } from './geometry.js';

// A move either EMITS nodes or TRANSFORMS the set built so far. The kind is
// declared at registration rather than inferred, so adding a move is one line
// and never ambiguous.
const moves = new Map();
export function registerMove(id, fn, kind = 'emit') { moves.set(id, { fn, kind }); return id; }
export function knownMoves() { return [...moves.keys()]; }
export function moveKind(id) { return moves.get(id)?.kind; }

const b = (rng, v, d) => rng.band(v, d);
const bi = (rng, v, d) => rng.bandInt(v, d);

// --------------------------------------------------------------------- moves
// Each takes (params, rng, ctx) and returns nodes. They are additive: a
// derivation is the concatenation of its moves, so adding a move never
// requires changing the moves already there.

registerMove('mass', (p, rng, ctx) => compile({
  form: p.form ?? 'monolith',
  params: { w: b(rng, p.size?.[0], 1.6), h: b(rng, p.size?.[1], 7.5), d: b(rng, p.size?.[2], 1.6) },
  transform: { position: [b(rng, p.x, 0), b(rng, p.size?.[1], 7.5) / 2, b(rng, p.z, 0)] },
  material: p.material, role: p.role ?? 'core',
}, ctx));

// Leaning verticals. No plumb lines in a focal cluster (VR-005).
registerMove('asymmetry', (p, rng, ctx) => {
  const out = [], n = bi(rng, p.count, 4);
  for (let i = 0; i < n; i++) {
    const h = b(rng, p.height, 8), r = b(rng, p.radius, 1.6);
    // Optional, additive: `sides` puts the verticals on the two flanks of the
    // view axis (x) so their lean reads in frame; `cross` leans them toward and
    // past the core instead of away, so flanking members cross in an X (plate
    // 07). Without either param the move behaves exactly as before, and it
    // draws the same random numbers in the same order.
    const spin = rng.jitter(0.5);
    const th = p.sides ? (i % 2 ? Math.PI : 0) + spin * 0.6 : (i / n) * Math.PI * 2 + spin;
    const lean = b(rng, p.lean_angle_deg, 18) * (Math.PI / 180) * (p.cross ? -1 : 1);
    out.push(...compile({
      form: p.form ?? 'slab',
      params: { w: b(rng, p.width, 0.55), h, t: b(rng, p.depth, 2.0) },
      transform: {
        position: [Math.cos(th) * r, h / 2 + b(rng, p.rise, 0), Math.sin(th) * r],
        // Lean AWAY from the core, so the cluster opens rather than collapsing.
        rotation: [Math.sin(th) * lean, b(rng, p.yaw_deg, 0) * (Math.PI / 180) + th, -Math.cos(th) * lean],
      },
      material: p.material, role: p.role ?? 'leaning_vertical',
    }, ctx));
  }
  return out;
});

// Crossing forms create the plane opposition the whole look rests on: one face
// toward the beam, one face away, on the SAME object (VR-002).
registerMove('intersection', (p, rng, ctx) => {
  const out = [], n = bi(rng, p.count, 3);
  for (let i = 0; i < n; i++) {
    out.push(...compile({
      form: p.form ?? 'blade',
      params: { length: b(rng, p.length, 5), thickness: b(rng, p.thickness, 0.35), width: b(rng, p.width, 0.85) },
      transform: {
        position: [b(rng, p.x, 0), b(rng, p.height, 4), b(rng, p.z, 0)],
        rotation: [b(rng, p.roll_deg, 0) * (Math.PI / 180), b(rng, p.angle_deg, 0) * (Math.PI / 180), b(rng, p.pitch_deg, 0) * (Math.PI / 180)],
      },
      material: p.material, role: p.role ?? 'blade',
    }, ctx));
  }
  return out;
});

// Fragments held above the mass. They imply an event the player did not witness.
registerMove('suspension', (p, rng, ctx) => {
  const out = [], n = bi(rng, p.count, 5), spread = b(rng, p.spread, 1.5);
  for (let i = 0; i < n; i++) {
    out.push(...compile({
      form: p.form ?? 'shard',
      params: { extent: b(rng, p.extent, 1.2), thickness: b(rng, p.thickness, 0.12), irregularity: b(rng, p.irregularity, 0.6) },
      transform: {
        position: [rng.jitter(spread), b(rng, p.height, 8.5), rng.jitter(spread)],
        rotation: [rng.jitter(0.6), rng.range(0, Math.PI * 2), rng.jitter(0.6)],
      },
      material: p.material, role: p.role ?? 'shard',
    }, ctx));
  }
  return out;
});

// Repetition establishes a system; it is what makes a world feel built.
registerMove('repetition', (p, rng, ctx) => compile({
  form: p.form ?? 'frame',
  params: p.params || {},
  transform: { position: p.origin || [0, 0, 0] },
  material: p.material, role: p.role ?? 'rib',
  ops: [{ op: 'array', args: { count: bi(rng, p.count, 8), step: p.step || [0, 0, -4.5] } }],
}, ctx));

// Repetition without interruption is wallpaper.
registerMove('interruption', (p, rng, ctx, nodes) => {
  const ratio = b(rng, p.ratio, 0.2), role = p.role;
  return nodes.filter((n) => (role && n.role !== role) || !rng.bool(ratio));
}, 'transform');

registerMove('scale_shift', (p, rng, ctx, nodes) => {
  const ratio = b(rng, p.ratio, 6), extra = [];
  for (const n of nodes.filter((x) => !p.role || x.role === p.role)) {
    extra.push({ ...n, role: `${n.role || 'node'}.small`, transform: {
      ...n.transform,
      scale: n.transform.scale.map((v) => v / ratio),
      position: n.transform.position.map((v, i) => v + (p.offset?.[i] ?? 0)),
    } });
  }
  return nodes.concat(extra);
}, 'transform');

registerMove('controlled_randomness', (p, rng, ctx, nodes) => {
  const j = b(rng, p.jitter, 0.3);
  // Seeded, bounded, reproducible. Randomness PERTURBS a structure; it never
  // substitutes for one (constitution/10 forbids random object at random position).
  return nodes.map((n) => ({ ...n, transform: {
    ...n.transform,
    position: n.transform.position.map((v) => v + rng.jitter(j)),
    rotation: n.transform.rotation.map((v) => v + rng.jitter(j * 0.25)),
  } }));
}, 'transform');

registerMove('occlusion', (p, rng, ctx) => compile({
  form: p.form ?? 'slab',
  params: { w: b(rng, p.w, 3), h: b(rng, p.h, 4), t: b(rng, p.t, 0.3) },
  transform: { position: p.position || [0, 2, 2], rotation: [0, b(rng, p.yaw_deg, 0) * Math.PI / 180, 0] },
  material: p.material, role: 'occluder',
}, ctx));

// Negative space is BUDGETED CONTENT (Law 11), so it is a move that emits a
// real participant in occlusion and the spatial graph, not an absence.
registerMove('negative_space', (p, rng, ctx, nodes) => {
  const bb = bounds(nodes);
  return nodes.concat(compile({
    form: 'void',
    params: { w: bb.max[0] - bb.min[0], h: bb.max[1] - bb.min[1], d: bb.max[2] - bb.min[2] },
    transform: { position: [(bb.min[0] + bb.max[0]) / 2, (bb.min[1] + bb.max[1]) / 2, (bb.min[2] + bb.max[2]) / 2] },
  }, ctx));
}, 'transform');

// Self-similarity at decreasing scale, with an explicit cap identical on all
// tiers. This is the operator that makes the reachable set genuinely unbounded.
registerMove('recursion', (p, rng, ctx, nodes) => {
  const depth = Math.min(bi(rng, p.depth, 2), 6), ratio = b(rng, p.scale_ratio, 0.5);
  const seeds = nodes.filter((n) => !p.role || n.role === p.role);
  const out = [];
  for (const n of seeds) {
    let cur = n;
    for (let d = 0; d < depth; d++) {
      const h = (Array.isArray(cur.size) ? cur.size[1] : cur.size?.h) || 1;
      cur = { ...cur, role: `${n.role || 'node'}.r${d + 1}`, transform: {
        position: cur.transform.position.map((v, i) => v + (i === 1 ? h * cur.transform.scale[1] * ratio : rng.jitter(0.8))),
        rotation: cur.transform.rotation.map((v) => v + rng.jitter(0.35)),
        scale: cur.transform.scale.map((v) => v * ratio),
      } };
      out.push(cur);
    }
  }
  return nodes.concat(out);
}, 'transform');

// ------------------------------------------------------------------- gates

export const GATES = {
  // VR-015 / Law 11 — measured on the node set, never eyeballed.
  negative_space: (nodes, g) => {
    const v = negativeSpace(nodes);
    const [lo, hi] = g.band ?? [0.6, 0.95];
    return { pass: v >= lo && v <= hi, value: v, band: [lo, hi] };
  },
  // VR-002 — the single most important rule of the primary target plate.
  // Lit area AND dark area AND oblique area, all as fractions of total face
  // area. The oblique clause is the one that rejects a composition of
  // axis-aligned boxes, which is exactly the failure the browser build had.
  plane_opposition: (nodes, g) => {
    const o = planeOpposition(nodes, g.beam || [1, 0, 0]);
    const pass = o.measured > 0
      && o.lit >= (g.min_lit ?? 0.08)
      && o.dark >= (g.min_dark ?? 0.08)
      && o.oblique >= (g.min_oblique ?? 0.25);
    return { pass, value: o };
  },
  // Every solid node must carry a collision representation, and none of them
  // may have derived it from visibility (Law 4).
  collision: (nodes) => {
    const bad = nodes.filter((n) => n.collision?.derived_from_visibility === true
      || (n.collision?.solid !== false && !n.collision?.representation));
    return { pass: bad.length === 0, value: bad.length };
  },
  budget: (nodes, g) => ({ pass: nodes.length <= (g.max_nodes ?? 4096), value: nodes.length }),
};

export function runGates(nodes, spec = {}) {
  const results = {};
  let pass = true;
  for (const [id, cfg] of Object.entries(spec)) {
    const fn = GATES[id];
    if (!fn) { results[id] = { pass: true, skipped: 'no such gate' }; continue; }
    const r = fn(nodes, cfg || {});
    results[id] = r;
    if (!r.pass) pass = false;
  }
  return { pass, results };
}

// ------------------------------------------------------------------ derive

export function derive(derivation, ctx = {}) {
  const rng = makeRng(derivation.seed >>> 0);
  const inner = { ...ctx, rng };
  let nodes = [];
  const unresolved = [];
  for (const m of derivation.moves || []) {
    const entry = moves.get(m.move);
    // An unregistered move is a registration gap, recorded and stepped over —
    // never a crash and never a silently different composition.
    if (!entry) { unresolved.push(m.move); continue; }
    const params = { material: derivation.material, ...(m.params || {}), form: m.form, role: m.role };
    const produced = entry.fn(params, rng, inner, nodes);
    nodes = entry.kind === 'transform' ? produced : nodes.concat(produced);
  }
  if (derivation.material) nodes = nodes.map((n) => ({ ...n, material: n.material ?? derivation.material }));
  return { id: derivation.id, seed: derivation.seed, nodes, unresolved };
}

// Failure reseeds. It never widens a gate and it never ships a broken
// composition (constitution/10).
export function deriveAccepted(derivation, gateSpec, ctx = {}, attempts = 64) {
  let last = null;
  for (let i = 0; i < attempts; i++) {
    const seed = (derivation.seed + i * 0x9e3779b1) >>> 0;
    const out = derive({ ...derivation, seed }, ctx);
    const g = runGates(out.nodes, gateSpec);
    last = { ...out, gates: g, attempt: i, accepted: g.pass, requested_seed: derivation.seed };
    if (g.pass) return last;
  }
  return { ...last, accepted: false, exhausted: attempts };
}
