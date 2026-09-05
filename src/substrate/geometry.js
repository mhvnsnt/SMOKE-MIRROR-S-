// GEOMETRY — a vocabulary, not a catalogue.
//
// Every named form declares a derivation from a six-operation kernel, so the
// list of forms is convenience and never a ceiling. `form` is a free string
// resolved through a registry; an unknown form is a registration gap, never a
// crash and never a hardcoded fallback shape someone has to remember.
//
// Model: data/substrate/geometry-grammar.json  Schema: data/schema/geometry.schema.json

const forms = new Map();
const ops = new Map();

export function registerForm(id, fn, meta = {}) { forms.set(id, { fn, meta }); return id; }
export function registerOp(id, fn) { ops.set(id, fn); return id; }
export function knownForms() { return [...forms.keys()]; }
export function knownOps() { return [...ops.keys()]; }

// -------------------------------------------------------------- kernel node

// Three renderable kernels. Every form compiles down to these, which is what
// lets an adapter stay thin and lets a richer derivation replace a crude one
// without any adapter changing.
export function node(kernel, size, transform = {}, extra = {}) {
  return {
    kernel, size,
    transform: {
      position: transform.position || [0, 0, 0],
      rotation: transform.rotation || [0, 0, 0],
      scale: transform.scale || [1, 1, 1],
    },
    material: extra.material ?? null,
    tags: extra.tags || [],
    // LAW 4. Solidity is DECLARED here and never derived from any visibility,
    // material or perception value. The flag is explicit so the violation
    // would have to be written on purpose.
    collision: { solid: true, representation: 'simple', derived_from_visibility: false, ...(extra.collision || {}) },
    ...(extra.role ? { role: extra.role } : {}),
  };
}

// ------------------------------------------------------------------- maths

const DEG = Math.PI / 180;
export function eulerToBasis([rx, ry, rz]) {
  const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz);
  // Three.js default order: XYZ intrinsic. Columns are the local axes in world space.
  return [
    [cy * cz, cz * sx * sy - cx * sz, cx * cz * sy + sx * sz],
    [cy * sz, cx * cz + sx * sy * sz, -cz * sx + cx * sy * sz],
    [-sy, cy * sx, cx * cy],
  ];
}
const col = (m, i) => [m[0][i], m[1][i], m[2][i]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (v) => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
export { dot, norm };

// -------------------------------------------------------------------- forms
// Each registration names the kernel derivation it stands for.

registerForm('box', (p) => [node('box', [p.w ?? 1, p.h ?? 1, p.d ?? 1], p)], { derivation: 'extrude(profile(rect), d)' });
registerForm('slab', (p) => [node('box', [p.w ?? 1, p.h ?? 1, p.t ?? 0.2], p)], { derivation: 'extrude(profile(rect), t)' });
registerForm('plane', (p) => [node('plane', [p.w ?? 1, p.h ?? 1], p)], { derivation: 'profile(rect)' });
registerForm('panel', (p) => [node('box', [p.w ?? 2, p.h ?? 2, p.t ?? 0.08], p)], { derivation: 'slab + bevel + microstructure' });
registerForm('monolith', (p) => [node('box', [p.w ?? 1.6, p.h ?? 7.5, p.d ?? 1.6], p)], { derivation: 'box + taper + edge_wear' });
registerForm('pillar', (p) => [node('box', [p.w ?? 0.8, p.h ?? 6, p.d ?? 0.8], p)], { derivation: 'extrude(profile(any), height) + taper' });
registerForm('column', (p) => [node('cylinder', { r: p.radius ?? 0.4, h: p.height ?? 6 }, p)], { derivation: 'revolve(profile(silhouette))' });
registerForm('pipe', (p) => [node('cylinder', { r: p.radius ?? 0.3, h: p.length ?? 4 }, p)], { derivation: 'boolean(subtract, sweep(disc), sweep(disc_inner))' });
registerForm('beam', (p) => [node('box', [p.w ?? 0.4, p.h ?? 0.4, p.length ?? 6], p)], { derivation: 'extrude(profile(I|box|tube), length)' });
// A blade is thin on one axis and long on another. That anisotropy is the
// whole point: it is what gives a cluster a face that catches a rake of light.
registerForm('blade', (p) => [node('box', [p.length ?? 5, p.thickness ?? 0.35, p.width ?? 0.85], p)], { derivation: 'loft(profile(a), profile(b)) thin' });
registerForm('fin', (p) => [node('box', [p.length ?? 2, p.root ?? 1, p.t ?? 0.12], p)], { derivation: 'extrude(profile(tapered_rect), t)' });
// Irregular by construction. There is no shard mesh, and a richer convex-hull
// derivation can replace this one without any adapter knowing.
registerForm('shard', (p, rng) => {
  const e = p.extent ?? 1, irr = p.irregularity ?? 0.6;
  const r = rng || { range: (a, b) => (a + b) / 2 };
  return [node('box', [
    e * r.range(1 - irr * 0.5, 1 + irr * 0.6),
    (p.thickness ?? e * 0.1) * r.range(0.7, 1.4),
    e * r.range(0.45, 1 - irr * 0.25),
  ], p)];
}, { derivation: 'boolean(intersect, convex_hull(points), halfspaces)' });
registerForm('frame', (p) => {
  const w = p.w ?? 4, h = p.h ?? 4, d = p.d ?? 0.4, b = p.border ?? 0.4;
  return [
    node('box', [w, b, d], { position: [0, h / 2 - b / 2, 0] }),
    node('box', [w, b, d], { position: [0, -h / 2 + b / 2, 0] }),
    node('box', [b, h - 2 * b, d], { position: [-w / 2 + b / 2, 0, 0] }),
    node('box', [b, h - 2 * b, d], { position: [w / 2 - b / 2, 0, 0] }),
  ];
}, { derivation: 'boolean(subtract, slab_outer, slab_inner)' });
registerForm('stair', (p) => {
  const n = p.count ?? 8, rise = p.rise ?? 0.2, run = p.run ?? 0.3, w = p.width ?? 2;
  return Array.from({ length: n }, (_, i) =>
    node('box', [w, rise, run], { position: [0, rise * (i + 0.5), -run * i] }));
}, { derivation: 'array(box, step_vector, n)' });
registerForm('grate', (p) => {
  const n = p.count ?? 10, w = p.w ?? 3, h = p.h ?? 2, bar = p.bar ?? 0.06;
  return Array.from({ length: n }, (_, i) =>
    node('box', [bar, h, bar], { position: [-w / 2 + (w * i) / (n - 1), 0, 0] }));
}, { derivation: 'boolean(subtract, slab, array(box))' });
// A void is not an object. It participates in occlusion and the spatial graph
// and it is budgeted content (Law 11) — it is never "nothing here yet".
registerForm('void', (p) => [{ kernel: 'void', size: [p.w ?? 1, p.h ?? 1, p.d ?? 1], transform: { position: p.position || [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] }, material: null, tags: ['negative_space'], collision: { solid: false, representation: 'none', derived_from_visibility: false } }],
  { derivation: 'region marked empty' });
// The thing light comes through. A skylight is an aperture, not a light.
registerForm('aperture', (p) => [{ kernel: 'aperture', size: [p.w ?? 4, p.h ?? 0.1, p.d ?? 3], transform: { position: p.position || [0, 0, 0], rotation: p.rotation || [0, 0, 0], scale: [1, 1, 1] }, material: p.material ?? null, tags: ['aperture'], collision: { solid: false, representation: 'none', derived_from_visibility: false } }],
  { derivation: 'boolean(subtract, wall, profile_extrude)' });

// --------------------------------------------------------------------- ops

const addPos = (n, p) => ({ ...n, transform: { ...n.transform, position: n.transform.position.map((v, i) => v + (p[i] || 0)) } });
const addRot = (n, r) => ({ ...n, transform: { ...n.transform, rotation: n.transform.rotation.map((v, i) => v + (r[i] || 0)) } });

registerOp('transform', (nodes, a) => nodes.map((n) => {
  let m = n;
  if (a.rotate) m = addRot(m, a.rotate);
  if (a.translate) m = addPos(m, a.translate);
  if (a.scale) m = { ...m, transform: { ...m.transform, scale: m.transform.scale.map((v, i) => v * (a.scale[i] ?? 1)) } };
  return m;
}));
registerOp('array', (nodes, a) => {
  const out = [];
  for (let i = 0; i < (a.count ?? 1); i++)
    for (const n of nodes) out.push(addPos(n, (a.step || [0, 0, 0]).map((s) => s * i)));
  return out;
});
registerOp('array_radial', (nodes, a) => {
  const out = [], c = a.count ?? 4, arc = (a.arc ?? 360) * DEG, r = a.radius ?? 1;
  for (let i = 0; i < c; i++) {
    const th = (a.phase ?? 0) * DEG + (arc * i) / c;
    for (const n of nodes) out.push(addRot(addPos(n, [Math.cos(th) * r, 0, Math.sin(th) * r]), [0, -th, 0]));
  }
  return out;
});
registerOp('mirror', (nodes, a) => {
  const ax = a.axis ?? 0, asym = a.asymmetry ?? 0;
  // Perfect symmetry is a deliberate statement, never a default.
  return [...nodes, ...nodes.map((n) => {
    const p = [...n.transform.position]; p[ax] = -p[ax] * (1 - asym);
    const r = [...n.transform.rotation]; r[1] = -r[1] + asym;
    return { ...n, transform: { ...n.transform, position: p, rotation: r } };
  })];
});
// Repetition without interruption is wallpaper.
registerOp('interrupt', (nodes, a, rng) => {
  const ratio = a.ratio ?? 0.2;
  return nodes.filter(() => !rng.bool(ratio));
});
registerOp('cull', (nodes, a, rng) => nodes.filter(() => !rng.bool(a.ratio ?? 0.2)));
registerOp('lean', (nodes, a) => nodes.map((n) => addRot(n, [a.x ?? 0, a.y ?? 0, a.z ?? 0])));
registerOp('scale_shift', (nodes, a) => {
  const out = [...nodes], r = a.ratio ?? 3;
  for (let i = 1; i < (a.instances ?? 2); i++) {
    const f = Math.pow(1 / r, i);
    for (const n of nodes) out.push({ ...n, transform: { ...n.transform, scale: n.transform.scale.map((v) => v * f), position: n.transform.position.map((v, k) => v + (a.offset?.[k] ?? 0) * i) } });
  }
  return out;
});
registerOp('suspend', (nodes, a, rng) => nodes.map((n) =>
  addPos(n, [rng.jitter(a.spread ?? 1), rng.band(a.height ?? [1, 3]), rng.jitter(a.spread ?? 1)])));
registerOp('scatter', (nodes, a, rng) => nodes.map((n) =>
  addRot(addPos(n, [rng.jitter(a.radius ?? 1), 0, rng.jitter(a.radius ?? 1)]), [0, rng.range(0, Math.PI * 2), 0])));
registerOp('displace', (nodes, a, rng) => nodes.map((n) =>
  addPos(n, [rng.jitter(a.amount ?? 0.1), rng.jitter(a.amount ?? 0.1), rng.jitter(a.amount ?? 0.1)])));
// Self-similarity at decreasing scale, with an explicit cap identical on all tiers.
registerOp('recurse', (nodes, a, rng, ctx) => {
  const depth = Math.min(a.depth ?? 1, 6), ratio = a.scale_ratio ?? 0.5, branch = a.branch ?? 2;
  let out = [...nodes], layer = nodes;
  for (let d = 0; d < depth; d++) {
    const next = [];
    for (const n of layer) for (let b = 0; b < branch; b++) {
      const f = Math.pow(ratio, d + 1);
      next.push({ ...n, transform: {
        position: n.transform.position.map((v, i) => v + (i === 1 ? n.size?.[1] * f * 0.8 || 1 : rng.jitter(1.5 * f))),
        rotation: n.transform.rotation.map((v) => v + rng.jitter(0.4)),
        scale: n.transform.scale.map((v) => v * ratio),
      } });
    }
    out = out.concat(next); layer = next;
  }
  return out;
});

// ---------------------------------------------------------------- compile

export function compile(spec, ctx = {}) {
  const rng = ctx.rng;
  const entry = forms.get(spec.form);
  let nodes;
  if (!entry) {
    // Registration gap, recorded rather than guessed at.
    nodes = [{ ...node('box', [1, 1, 1], spec.transform || {}), unresolved_form: spec.form }];
  } else {
    nodes = entry.fn(spec.params || {}, rng, ctx);
  }
  if (spec.transform) {
    nodes = nodes.map((n) => ({ ...n, transform: {
      position: n.transform.position.map((v, i) => v + (spec.transform.position?.[i] ?? 0)),
      rotation: n.transform.rotation.map((v, i) => v + (spec.transform.rotation?.[i] ?? 0)),
      scale: n.transform.scale.map((v, i) => v * (spec.transform.scale?.[i] ?? 1)),
    } }));
  }
  for (const o of spec.ops || []) {
    const fn = ops.get(o.op);
    if (fn) nodes = fn(nodes, o.args || {}, rng, ctx);
  }
  if (spec.material) nodes = nodes.map((n) => ({ ...n, material: n.material ?? spec.material }));
  if (spec.role) nodes = nodes.map((n) => ({ ...n, role: n.role ?? spec.role }));
  for (const child of spec.children || []) nodes = nodes.concat(compile(child, ctx));
  return nodes;
}

// ------------------------------------------------------------ measurement
// The gates of constitution/10 need numbers, not opinions.

const dims = (n) => (n.kernel === 'cylinder'
  ? [n.size.r * 2, n.size.h, n.size.r * 2]
  : [n.size[0] ?? 0, n.size[1] ?? 0, n.size[2] ?? 0]).map((v, i) => v * (n.transform.scale[i] ?? 1));

export function bounds(nodes) {
  // Voids are DERIVED from the bounds, so including them would be circular.
  const src = nodes.filter((n) => n.kernel !== 'void');
  if (!src.length) return { min: [0, 0, 0], max: [0, 0, 0], volume: 0 };
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const n of src) {
    const d = dims(n), p = n.transform.position, m = eulerToBasis(n.transform.rotation);
    // Exact world AABB of a rotated box: each world axis extent is the sum of
    // |R_ij| * half_j. A diagonal-radius approximation inflates a thin slab by
    // an order of magnitude, which would make every negative-space gate lie.
    for (let i = 0; i < 3; i++) {
      const e = Math.abs(m[i][0]) * d[0] / 2 + Math.abs(m[i][1]) * d[1] / 2 + Math.abs(m[i][2]) * d[2] / 2;
      min[i] = Math.min(min[i], p[i] - e); max[i] = Math.max(max[i], p[i] + e);
    }
  }
  return { min, max, volume: (max[0] - min[0]) * (max[1] - min[1]) * (max[2] - min[2]) };
}

export function occupancy(nodes) {
  const b = bounds(nodes);
  const solid = nodes.filter((n) => n.collision?.solid !== false && n.kernel !== 'void');
  const vol = solid.reduce((s, n) => { const d = dims(n); return s + d[0] * d[1] * d[2]; }, 0);
  return b.volume > 0 ? Math.min(1, vol / b.volume) : 0;
}
// LAW 11. Negative space is budgeted content and is MEASURED, not eyeballed.
export function negativeSpace(nodes) { return 1 - occupancy(nodes); }

// VR-002 — the primary target plate's most important rule, as a measurement.
//
// "Planes facing the beam blow out; planes facing away hold the cold. That
// opposition across a single object is the entire effect."
//
// Measuring only max and min alignment across the node SET is not enough: a
// grid of axis-aligned frames trivially satisfies it, because any box has
// faces on three orthogonal axes. What actually separates lit metal from flat
// panels is OBLIQUE area — surfaces at intermediate angles, where the falloff
// across the face is the gradient the eye reads as lit. An axis-aligned
// composition has none of it however many boxes it contains.
//
// So this returns AREA FRACTIONS over every face of every solid node.
export function planeOpposition(nodes, beamDir) {
  const dir = norm(beamDir);
  let total = 0, lit = 0, dark = 0, oblique = 0;
  let maxAlign = 0, minAlign = 1, measured = 0;
  for (const n of nodes) {
    if (n.collision?.solid === false || n.kernel === 'void') continue;
    const d = dims(n);
    if (!d.every((v) => v > 0)) continue;
    const m = eulerToBasis(n.transform.rotation);
    // Face-pair area per local axis, and that axis' alignment to the beam.
    const areas = [d[1] * d[2], d[0] * d[2], d[0] * d[1]];
    for (let axis = 0; axis < 3; axis++) {
      const a = Math.abs(dot(norm(col(m, axis)), dir));
      const area = areas[axis] * 2;
      total += area;
      if (a >= 0.8) lit += area;
      else if (a <= 0.2) dark += area;
      else oblique += area;
      maxAlign = Math.max(maxAlign, a); minAlign = Math.min(minAlign, a);
    }
    measured++;
  }
  const f = (v) => (total > 0 ? v / total : 0);
  return { measured, maxAlign, minAlign, spread: maxAlign - minAlign,
           lit: f(lit), dark: f(dark), oblique: f(oblique) };
}
