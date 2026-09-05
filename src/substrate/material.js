// MATERIAL — a point in a continuous property space, plus a stack of
// conditions that move it. Never a type, never an enum, never a class.
//
// "Chrome" is not Material #7. It is an instance whose numbers happen to
// produce chrome-like behaviour. A future material can be any other
// combination without the schema, the renderer or this file changing.
//
// Model: data/substrate/material-model.json  Schema: data/schema/material.schema.json

import { resolveColor } from './color.js';

const conditions = new Map();
const library = new Map();

export function registerCondition(id, fn) { conditions.set(id, fn); return id; }
export function knownConditions() { return [...conditions.keys()]; }
export function defineMaterial(id, spec) { library.set(id, { id, ...spec }); return id; }
export function knownMaterials() { return [...library.keys()]; }
export function loadMaterialSamples(model) {
  for (const s of model?.samples?.entries || []) defineMaterial(s.id, s);
  return knownMaterials();
}

// Known axes carry a range so a condition can never push a surface outside the
// physically plausible envelope by accident. Unknown axes are permitted and
// pass through untouched — that is what keeps the space open.
export const AXES = {
  metalness: [0, 1], roughness: [0, 1], specular: [0, 1], specular_tint: [0, 1],
  ior: [1, 3], anisotropy: [-1, 1], anisotropy_rotation: [0, 1], normal_intensity: [0, 4],
  clearcoat: [0, 1], clearcoat_roughness: [0, 1], sheen: [0, 1], sheen_roughness: [0, 1],
  iridescence: [0, 1], iridescence_thickness_nm: [0, 1200],
  opacity: [0, 1], transmission: [0, 1], absorption_distance: [1e-4, 1000],
  scattering: [0, 1], scattering_phase_g: [-1, 1], subsurface: [0, 1], thickness: [0, 1000],
  emissive_intensity: [0, Infinity], displacement: [-1, 1],
  density: [1, 25000], hardness: [0, 1], structural_strength: [0, 1], fragility: [0, 1],
  friction: [0, 2], restitution: [0, 1], temperature_k: [0, 6000],
  reflectivity: [0, 1], optical_transmission: [0, 1], optical_absorption: [0, 1],
  energy_retention: [0, 1], energy_release_rate: [0, 1], integrity: [0, 1],
};

const clampAxis = (k, v) => {
  const r = AXES[k];
  if (!r || typeof v !== 'number' || !Number.isFinite(v)) return v;
  return v < r[0] ? r[0] : v > r[1] ? r[1] : v;
};

export const DEFAULTS = {
  metalness: 0, roughness: 0.5, specular: 0.5, ior: 1.5, opacity: 1,
  transmission: 0, scattering: 0, subsurface: 0, emissive_intensity: 0,
  clearcoat: 0, sheen: 0, iridescence: 0, anisotropy: 0, normal_intensity: 1,
  density: 2400, hardness: 0.5, structural_strength: 0.5, fragility: 0.2,
  friction: 0.6, restitution: 0.1, temperature_k: 293, integrity: 1,
  reflectivity: 0.04, optical_transmission: 0, optical_absorption: 0.96,
  energy_retention: 0, energy_release_rate: 0,
};

// --------------------------------------------------------------- conditions
// A condition is a FUNCTION over the property vector with an amount in 0..1.
// They compose in any order and any combination, which is why the reachable
// material set is unbounded from a handful of bases. Adding one never requires
// touching a material.

const mixToward = (p, key, target, t, ctx) => {
  const cur = resolveColor(p[key] ?? { kind: 'linear', r: 0.5, g: 0.5, b: 0.5 }, ctx);
  const to = resolveColor(target, ctx);
  p[key] = { kind: 'linear', r: cur.linear[0] + (to.linear[0] - cur.linear[0]) * t,
             g: cur.linear[1] + (to.linear[1] - cur.linear[1]) * t,
             b: cur.linear[2] + (to.linear[2] - cur.linear[2]) * t };
};
const scaleColor = (p, key, f, ctx) => {
  const c = resolveColor(p[key] ?? { kind: 'linear', r: 0.5, g: 0.5, b: 0.5 }, ctx);
  p[key] = { kind: 'linear', r: c.linear[0] * f, g: c.linear[1] * f, b: c.linear[2] * f };
};

// The wet-floor-as-second-luminaire rule of the reference plates, expressed as
// physics rather than as a bespoke reflective floor material.
registerCondition('wetness', (p, a, ctx) => {
  p.roughness = (p.roughness ?? DEFAULTS.roughness) * (1 - 0.85 * a);
  p.specular = (p.specular ?? DEFAULTS.specular) + 0.35 * a;
  p.clearcoat = (p.clearcoat ?? 0) + 0.8 * a;
  p.clearcoat_roughness = 0.02 + 0.06 * a;
  p.friction = (p.friction ?? DEFAULTS.friction) * (1 - 0.4 * a);
  p.reflectivity = (p.reflectivity ?? DEFAULTS.reflectivity) + 0.25 * a;
  scaleColor(p, 'base_color', 1 - 0.45 * a, ctx);
});
registerCondition('dust', (p, a, ctx) => {
  p.roughness = (p.roughness ?? DEFAULTS.roughness) + 0.5 * a;
  p.metalness = (p.metalness ?? DEFAULTS.metalness) * (1 - 0.7 * a);
  p.specular = (p.specular ?? DEFAULTS.specular) * (1 - 0.5 * a);
  mixToward(p, 'base_color', { kind: 'hex', hex: '#6B6559' }, 0.6 * a, ctx);
});
registerCondition('scratches', (p, a) => {
  p.anisotropy = (p.anisotropy ?? 0) + 0.5 * a;
  p.roughness = (p.roughness ?? DEFAULTS.roughness) + 0.25 * a;
  p.normal_intensity = (p.normal_intensity ?? 1) + 1.5 * a;
  p.microstructure = { pattern: 'scratch_field', amount: a };
});
registerCondition('corrosion', (p, a, ctx) => {
  p.metalness = (p.metalness ?? DEFAULTS.metalness) * (1 - 0.9 * a);
  p.roughness = (p.roughness ?? DEFAULTS.roughness) + 0.6 * a;
  p.structural_strength = (p.structural_strength ?? DEFAULTS.structural_strength) * (1 - 0.5 * a);
  p.displacement = (p.displacement ?? 0) + 0.004 * a;
  mixToward(p, 'base_color', { kind: 'hex', hex: '#7A3B18' }, a, ctx);
});
registerCondition('patina', (p, a, ctx) => {
  p.roughness = (p.roughness ?? DEFAULTS.roughness) + 0.3 * a;
  p.specular_tint = (p.specular_tint ?? 0) + 0.4 * a;
  mixToward(p, 'base_color', { kind: 'hex', hex: '#3E7A63' }, a, ctx);
});
// The only condition that reaches into the geometry grammar. Fracture produces
// NEW GEOMETRY, which is why construction and destruction are one system.
registerCondition('fracture', (p, a) => {
  p.integrity = (p.integrity ?? 1) * (1 - a);
  p.transmission = (p.transmission ?? 0) * (1 - 0.6 * a);
  p.scattering = (p.scattering ?? 0) + 0.7 * a;
  p.structural_strength = (p.structural_strength ?? DEFAULTS.structural_strength) * (1 - 0.85 * a);
  p.geometry_hook = { op: 'fracture_op', density: a };
});
// A hot material EMITS. Nobody assigns it a colour.
registerCondition('heat', (p, a) => {
  p.temperature_k = 293 + (2200 - 293) * a;
  p.emissive_from_temperature = true;
  p.emissive_color = { kind: 'temperature', kelvin: p.temperature_k, intensity: Math.max(0, (a - 0.35) / 0.65) };
  p.emissive_intensity = Math.max(p.emissive_intensity ?? 0, Math.max(0, (a - 0.35) / 0.65) * 4);
  p.structural_strength = (p.structural_strength ?? DEFAULTS.structural_strength) * (1 - 0.4 * a);
});
registerCondition('frost', (p, a, ctx) => {
  p.roughness = (p.roughness ?? DEFAULTS.roughness) + 0.45 * a;
  p.subsurface = (p.subsurface ?? 0) + 0.4 * a;
  p.transmission = (p.transmission ?? 0) * (1 - 0.3 * a);
  mixToward(p, 'base_color', { kind: 'hex', hex: '#CFE3F2' }, 0.5 * a, ctx);
});
registerCondition('soot', (p, a, ctx) => {
  p.reflectivity = (p.reflectivity ?? DEFAULTS.reflectivity) * (1 - 0.8 * a);
  p.roughness = (p.roughness ?? DEFAULTS.roughness) + 0.4 * a;
  mixToward(p, 'base_color', { kind: 'linear', r: 0.01, g: 0.01, b: 0.011 }, 0.85 * a, ctx);
});
registerCondition('polish', (p, a) => {
  p.roughness = (p.roughness ?? DEFAULTS.roughness) * (1 - 0.9 * a);
  p.specular = (p.specular ?? DEFAULTS.specular) + 0.2 * a;
  if (p.anisotropy) p.anisotropy *= 1 - a;
});
// A layer, not a replacement. Chipped paint is paint at 0.6 with a scratch field.
registerCondition('paint', (p, a, ctx, opts = {}) => {
  p.stack = [...(p.stack || []), {
    base_color: opts.colour ?? { kind: 'hex', hex: '#3A4048' },
    metalness: 0, roughness: opts.roughness ?? 0.55, opacity: a,
  }];
  if (a > 0.5) { p.metalness = (p.metalness ?? 0) * (1 - a); p.roughness = opts.roughness ?? 0.55; }
});
// Conditions may drive conditions. Composition is the mechanism, not a case.
registerCondition('age', (p, a, ctx) => {
  conditions.get('dust')(p, 0.4 * a, ctx);
  conditions.get('patina')(p, 0.5 * a, ctx);
  conditions.get('scratches')(p, 0.3 * a, ctx);
  p.integrity = (p.integrity ?? 1) * (1 - 0.15 * a);
});

// ----------------------------------------------------------------- resolve

export function resolveMaterial(spec, ctx = {}) {
  if (spec == null) return { ...DEFAULTS };
  const ref = typeof spec === 'string' ? library.get(spec) : spec;
  if (!ref) return { ...DEFAULTS, unresolved: String(spec) };

  // Compose from a base first, so a "material" is genuinely a composition and
  // not a copy someone edited.
  let props = ref.base
    ? { ...resolveMaterial(ref.base, ctx) }
    : { ...DEFAULTS };
  Object.assign(props, ref.properties || {});
  if (ref.optical) Object.assign(props, ref.optical);

  const applied = [];
  for (const c of ref.conditions || []) {
    const fn = conditions.get(c.id);
    if (!fn) { applied.push({ id: c.id, unresolved: true }); continue; }
    fn(props, Math.max(0, Math.min(1, c.amount ?? 1)), ctx, c);
    applied.push({ id: c.id, amount: c.amount ?? 1 });
  }

  // Clamp every known axis afterwards. Nothing may leave the physically
  // plausible envelope by accident.
  for (const k of Object.keys(props)) props[k] = clampAxis(k, props[k]);

  props.id = ref.id;
  props.conditions_applied = applied;
  return props;
}

// Resolve every colour-valued property to canonical form. Adapters consume
// this, so no adapter ever needs to know what a colour kind is.
export function resolveMaterialColors(props, ctx = {}) {
  const out = { ...props };
  for (const key of ['base_color', 'absorption', 'emissive_color', 'subsurface_color', 'sheen_tint', 'reflectance_f0']) {
    if (out[key] != null) out[key] = resolveColor(out[key], ctx);
  }
  return out;
}

// LAW 4. Solidity is declared, never derived. This helper exists so the answer
// is a single obvious call site rather than an assumption spread through the
// adapters: an invisible material is exactly as solid as a floodlit one.
export function isSolid(node) {
  return node?.collision?.solid !== false;
}
