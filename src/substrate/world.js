// WORLD — the canonical model.
//
// LAW 17. Nothing here is a phase and nothing is completed. The complex is an
// ANCHOR: never deleted, never unloaded from the canonical model, never
// replaced, never obsolete. Every region outside it carries a persistent
// reference back to it and a physical, bidirectional link.
//
// Model: data/substrate/world-model.json  Schema: data/schema/world-state.schema.json

import { makeRng } from './rng.js';

export function createWorld({ seed = 1, anchorId = 'complex' } = {}) {
  return {
    id: `world.${seed}`,
    seed,
    continuation_state: 0,
    anchor: {
      region_id: anchorId,
      persistent: true,
      in_canonical_model: true,
      deprecated: false,
      replaced_by: null,
      roles: ['first_world'],
      bidirectional_links: [],
    },
    scale_ladder: [
      'object', 'local_rooms', 'complex', 'hidden_complex_infrastructure',
      'external_regions', 'continental_procedural_world',
      'multiple_ecological_and_cultural_systems', 'unknown_larger_domains',
    ],
    regions: [{
      id: anchorId,
      scale: 'complex',
      unloaded_when_inactive: false,
      continues_while_player_elsewhere: true,
      domains_bound: ['LIGHT', 'COLOUR', 'MATERIAL', 'GEOMETRY', 'PHYSICS', 'SPACE', 'PERCEPTION', 'PERSISTENCE'],
      lifecycle: [{ state: 'created', terminal: false, author: 'generator' }],
      accretion: [],
    }],
    domains: [],
    progression: {
      mechanism: 'capability_and_revelation_curve',
      gated_on_act_number: false,
      gated_on_percentage: false,
      escape_is_a_mission: false,
      state: { knows: [], can_do: [], can_reach: [anchorId], consequences: [], memory: [] },
    },
    reset_permitted: false,
  };
}

// A domain is present from the first frame. Only its STATE — and the player's
// model of reality — ever changes.
export function declareDomain(world, id, state = 'dormant', extra = {}) {
  const existing = world.domains.find((d) => d.id === id);
  const rec = { id, state, present_from_first_frame: true, additive: true, ...extra };
  if (existing) Object.assign(existing, rec); else world.domains.push(rec);
  return rec;
}
// The world does not acquire the domain; the player's access to it changes.
export function revealDomain(world, id) {
  const d = world.domains.find((x) => x.id === id);
  if (!d) return declareDomain(world, id, 'active');
  d.state = 'active';
  d.revealed_to_player = true;
  return d;
}

// Generate a region anywhere on the ladder. Every region outside the anchor is
// REQUIRED to carry a path home; a region with no anchor_ref is a schema error
// and this function will not produce one.
export function generateRegion(world, { id, scale = 'external_regions', seed = 1, domains = [], via = 'physical traversal' } = {}) {
  const rng = makeRng(seed);
  const isAnchor = id === world.anchor.region_id;
  const region = {
    id,
    scale,
    seed,
    unloaded_when_inactive: false,
    continues_while_player_elsewhere: true,
    domains_bound: domains.length ? domains : world.domains.filter((d) => d.state === 'active').map((d) => d.id),
    lifecycle: [{ state: 'created', terminal: false, author: 'generator' }],
    accretion: [],
    ...(isAnchor ? {} : { anchor_ref: world.anchor.region_id }),
  };
  world.regions.push(region);
  if (!isAnchor) {
    // Travel is physical and bidirectional. It is never a menu.
    world.anchor.bidirectional_links.push({ to_region: id, physical: true, via });
    if (!world.progression.state.can_reach.includes(id)) world.progression.state.can_reach.push(id);
  }
  // Reaching an outer world does not diminish the anchor; it gives it roles.
  if (scale !== 'complex' && !world.anchor.roles.includes('safehouse')) {
    world.anchor.roles.push('safehouse', 'headquarters', 'workshop', 'storage', 'experimentation_space', 'return_point');
  }
  void rng;
  return region;
}

// LAW 17. A place accumulates states and none of them is terminal.
export function recordLifecycle(world, regionId, state, author = 'player') {
  const r = world.regions.find((x) => x.id === regionId);
  if (!r) return null;
  const entry = { state, terminal: false, author, at: r.lifecycle.length };
  r.lifecycle.push(entry);
  return entry;
}
// A wall is never Wall(position, material). Accretion is how it becomes wall +
// damage + paint + lighting + objects nearby + player history + reactions.
export function accrete(world, regionId, kind, data = {}, author = 'player') {
  const r = world.regions.find((x) => x.id === regionId);
  if (!r) return null;
  const entry = { kind, author, at: r.accretion.length, data };
  r.accretion.push(entry);
  return entry;
}

// Progression records what the player KNOWS, CAN DO and CAN REACH. It never
// marks a location or a world as completed.
export function learn(world, what) {
  if (!world.progression.state.knows.includes(what)) world.progression.state.knows.push(what);
  return world.progression.state;
}
export function gainCapability(world, what) {
  if (!world.progression.state.can_do.includes(what)) world.progression.state.can_do.push(what);
  return world.progression.state;
}

// ------------------------------------------------------------ invariants
// The guard constants of data/schema, checked in code so a violation fails a
// test rather than surviving to a review.

export function validateWorld(world) {
  const errors = [];
  const a = world.anchor;
  if (a.persistent !== true) errors.push('anchor.persistent must be true');
  if (a.in_canonical_model !== true) errors.push('anchor.in_canonical_model must be true');
  if (a.deprecated !== false) errors.push('anchor.deprecated must be false');
  if (a.replaced_by !== null) errors.push('anchor.replaced_by must be null');
  if (!world.regions.some((r) => r.id === a.region_id)) errors.push('the anchor region is not in the canonical model');
  if (world.reset_permitted !== false) errors.push('reset_permitted must be false (Law 7)');
  if (world.progression.gated_on_act_number || world.progression.gated_on_percentage)
    errors.push('progression may not be gated on an act number or a percentage (Law 17)');

  for (const r of world.regions) {
    if ('completed' in r) errors.push(`region ${r.id} has a forbidden 'completed' property (Law 17)`);
    if ('phase' in r) errors.push(`region ${r.id} has a forbidden 'phase' property (Law 17)`);
    if (r.unloaded_when_inactive !== false) errors.push(`region ${r.id} may not be unloaded when inactive`);
    if (r.continues_while_player_elsewhere !== true) errors.push(`region ${r.id} must continue while the player is elsewhere`);
    if (r.id !== a.region_id && !r.anchor_ref) errors.push(`region ${r.id} has no persistent reference back to the anchor`);
    if (r.id !== a.region_id && !a.bidirectional_links.some((l) => l.to_region === r.id && l.physical === true))
      errors.push(`region ${r.id} has no physical bidirectional link to the anchor`);
    for (const l of r.lifecycle || []) if (l.terminal !== false) errors.push(`region ${r.id} lifecycle state ${l.state} is marked terminal (Law 17)`);
  }
  for (const d of world.domains) {
    if (d.present_from_first_frame !== true) errors.push(`domain ${d.id} must be present from the first frame`);
    if (d.additive !== true) errors.push(`domain ${d.id} must be additive`);
  }
  const s = world.progression.state || {};
  for (const forbidden of ['completed_locations', 'completed_worlds', 'percent_complete'])
    if (forbidden in s) errors.push(`progression.state.${forbidden} is forbidden (Law 17)`);
  return { valid: errors.length === 0, errors };
}

// ------------------------------------------------------ persistence

// A region stores its GENERATION SPEC — seed, derivation, materials, lights —
// not its resolved nodes. Reload re-derives from the seed and then applies the
// accreted history on top, which is authoritative where the two disagree
// (history-model.json: regeneration must preserve every delta).
export function attachGeneration(world, regionId, generation) {
  const r = world.regions.find((x) => x.id === regionId);
  if (!r) return null;
  r.generation = generation;
  return r;
}

export function serializeWorld(world) {
  // Plain data only. Nothing here is a resolved colour, a compiled mesh or a
  // registry handle — a save must never depend on what was registered in the
  // session that wrote it.
  return JSON.stringify(world);
}

export function deserializeWorld(text) {
  const world = typeof text === 'string' ? JSON.parse(text) : text;
  // Forward compatibility: a save written before a domain existed must load,
  // and a save written after must load in a build that has never heard of it.
  world.domains = world.domains || [];
  world.regions = world.regions || [];
  for (const r of world.regions) { r.lifecycle = r.lifecycle || []; r.accretion = r.accretion || []; }
  world.progression = world.progression || { state: {} };
  world.progression.state = world.progression.state || { knows: [], can_do: [], can_reach: [], consequences: [], memory: [] };
  return world;
}

// Re-derive a region's geometry from its stored spec, then apply its history.
// `derive` is injected so this module never imports the grammar — the world
// model has no opinion about how geometry is produced.
export function rehydrateRegion(world, regionId, { deriveFn, gates, ctx = {} } = {}) {
  const r = world.regions.find((x) => x.id === regionId);
  if (!r || !r.generation) return { region: r, nodes: [], accretion: r?.accretion || [] };
  const out = deriveFn(r.generation, gates ?? r.generation.gates ?? {}, ctx);
  return { region: r, nodes: out.nodes, accepted: out.accepted !== false, accretion: r.accretion };
}
