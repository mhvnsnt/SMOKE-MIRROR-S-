// LIGHT — a composition of independent properties.
//
// Not "the blue one, the green one and the amber one". A distribution, a
// spectrum, a falloff, a medium, a temporal profile and a gameplay-optics
// budget, each varying independently. `distribution.kind` is a free string.
//
// Model: data/substrate/light-model.json  Schema: data/schema/light.schema.json

import { resolveColor } from './color.js';

const distributions = new Map();
const temporal = new Map();

export function registerDistribution(id, meta) { distributions.set(id, meta || {}); return id; }
export function registerTemporal(id, fn) { temporal.set(id, fn); return id; }
export function knownDistributions() { return [...distributions.keys()]; }
export function knownTemporal() { return [...temporal.keys()]; }

for (const [id, meta] of Object.entries({
  point: { extent: false }, sphere: { extent: true }, spot: { cone: true }, rect: { extent: true },
  disc: { extent: true }, line: { extent: true }, directional: { infinite: true },
  // The most common light in this game is a SURFACE, not a lamp.
  emissive_surface: { from: 'material.emissive_intensity' },
  // You author the hole, not the beam.
  aperture: { from: 'geometry.aperture' },
  volume: { medium: true },
  // The wet floor of every reference plate.
  reflected: { from: 'surface struck by something else' },
})) registerDistribution(id, meta);

registerTemporal('steady', () => 1);
registerTemporal('flicker', (t, p, rng) => (rng.bool(p.duty ?? 0.9) ? 1 : (p.floor ?? 0.05)));
registerTemporal('pulse', (t, p) => 0.5 + 0.5 * Math.sin((2 * Math.PI * t) / (p.period_s ?? 1) + (p.phase ?? 0)));
registerTemporal('ramp', (t, p) => Math.min(1, Math.max(0, t / (p.duration ?? 1))) * ((p.to ?? 1) - (p.from ?? 0)) + (p.from ?? 0));
registerTemporal('sequence', (t, p) => (t >= (p.at ?? 0) ? 1 : 0));
registerTemporal('decay', (t, p) => Math.pow(0.5, t / (p.half_life ?? 1)));

// Compose a light spec into the flat form an adapter consumes. Adapters never
// see a colour kind, a token or an operator — only canonical numbers.
export function resolveLight(spec, ctx = {}) {
  const d = spec.distribution || {};
  const e = spec.emission || {};
  const out = {
    id: spec.id,
    kind: d.kind || 'point',
    color: resolveColor(e.color ?? { kind: 'linear', r: 1, g: 1, b: 1 }, ctx),
    intensity: e.intensity ?? 1,
    unit: e.unit || 'unitless',
    position: d.position || [0, 0, 0],
    // A spec carries an aim POINT. An adapter that drops it is a bug in the
    // adapter (VR-019: r3f silently ignores target-position, and every "aimed"
    // light in the preview pointed at the world origin for a week).
    aim: d.aim || null,
    direction: d.direction || null,
    cone_angle_deg: d.cone_angle_deg ?? null,
    penumbra: d.penumbra ?? 0,
    size: d.size || null,
    range: spec.falloff?.range ?? null,
    decay: spec.falloff?.exponent ?? 2,
    medium: spec.medium || null,
    temporal: spec.temporal || { profile: 'steady' },
    host: spec.physical_host || null,
    // Law 8: present only on lights that participate in a puzzle. Its absence
    // marks set dressing, and set dressing may differ by tier.
    optics: spec.gameplay_optics || null,
  };
  if (!distributions.has(out.kind)) out.unresolved_distribution = out.kind;
  return out;
}

export function temporalValue(spec, t, rng) {
  const fn = temporal.get(spec?.profile || 'steady');
  return fn ? fn(t, spec || {}, rng) : 1;
}

// A surface whose material emits IS a light. This is the bridge that keeps the
// count of "lights" from being a design decision.
export function lightsFromEmissiveMaterials(nodes, resolveMat, ctx = {}) {
  const out = [];
  for (const n of nodes) {
    const m = n.material ? resolveMat(n.material, ctx) : null;
    if (!m || !(m.emissive_intensity > 0) || !m.emissive_color) continue;
    out.push(resolveLight({
      id: `${n.role || 'node'}.emissive`,
      emission: { color: m.emissive_color, intensity: m.emissive_intensity },
      distribution: { kind: 'emissive_surface', position: n.transform.position, size: Array.isArray(n.size) ? n.size : null },
    }, ctx));
  }
  return out;
}
