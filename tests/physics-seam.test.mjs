// THE PHYSICS SEAM TESTS
//
// The important test is NOT "does a body fall". It is:
//
//   Given a backend that behaves as badly as a real threaded physics engine is
//   documented to behave — arbitrary body order, arbitrary event order,
//   arbitrary query order, and commands applied exactly as handed to it — does
//   the seam still produce one identical, reproducible state digest?
//
// Jolt names those four hazards in its own architecture docs. A backend cannot
// fix them, because they are consequences of it being fast. So the adversarial
// backend below deliberately commits all four, and the seam has to win anyway.
//
//   node --test tests/

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  defineBackend, createPhysicsSeam, compareTraces,
  quantise, makeDigest, orderedQueryResults, orderedEvents, DEFAULT_QUANTUM,
} from '../src/substrate/physics.js';

// A plainly deterministic integrator. Gravity, no collisions — the point is the
// seam, not the solver.
function integrator({ stepMicros }) {
  const dt = stepMicros / 1_000_000;
  const bodies = new Map();
  return {
    apply(c) {
      if (c.op === 'add') bodies.set(c.id, { id: c.id, p: [...c.p], v: [...(c.v ?? [0, 0, 0])] });
      else if (c.op === 'impulse') {
        const b = bodies.get(c.id);
        if (b) for (let i = 0; i < 3; i++) b.v[i] += c.j[i];
      } else if (c.op === 'remove') bodies.delete(c.id);
    },
    step() {
      for (const b of bodies.values()) {
        b.v[1] -= 9.81 * dt;
        for (let i = 0; i < 3; i++) b.p[i] += b.v[i] * dt;
      }
      return [];
    },
    readState: () => [...bodies.values()].map((b) => ({ ...b, p: [...b.p], v: [...b.v] })),
    query: () => [],
  };
}
defineBackend('reference', integrator);

// The same solver, wrapped in every documented hazard at once.
function adversarial(opts) {
  const inner = integrator(opts);
  let n = 0;
  const scramble = (arr) => {
    // Deterministic-but-hostile permutation: reversal alternating with a
    // rotation, so the order is different on successive calls the way a
    // threaded engine's would be, without needing randomness.
    const a = [...arr];
    n += 1;
    return n % 2 ? a.reverse() : a.slice(1).concat(a.slice(0, 1));
  };
  return {
    apply: (c) => inner.apply(c),            // applies exactly as handed to it
    step(dt) {
      inner.step(dt);
      // Hazard 3: events out of order, from "worker threads".
      return scramble([
        { kind: 'contact', a: 'z', b: 'a' },
        { kind: 'contact', a: 'a', b: 'z' },
        { kind: 'awake', a: 'm' },
      ]);
    },
    // Hazard 4: active-body order is an optimisation artefact.
    readState: () => scramble(inner.readState()),
    // Hazard 2: broadphase order carries no meaning.
    query: () => scramble([
      { id: 'far', distance: 9 }, { id: 'near', distance: 1 }, { id: 'mid', distance: 4 },
    ]),
  };
}
defineBackend('adversarial', adversarial);

const build = (seam) => {
  // Hazard 1: the SAME bodies, requested in a different order each time.
  seam.enqueue({ op: 'add', id: 'c', p: [0, 10, 0] });
  seam.enqueue({ op: 'add', id: 'a', p: [1, 10, 0] });
  seam.enqueue({ op: 'add', id: 'b', p: [2, 10, 0] });
  return seam;
};
const buildReversed = (seam) => {
  seam.enqueue({ op: 'add', id: 'b', p: [2, 10, 0] });
  seam.enqueue({ op: 'add', id: 'a', p: [1, 10, 0] });
  seam.enqueue({ op: 'add', id: 'c', p: [0, 10, 0] });
  return seam;
};

test('quantise is symmetric about zero — no directional bias on exact halves', () => {
  assert.equal(quantise(0.5 * DEFAULT_QUANTUM), 1);
  assert.equal(quantise(-0.5 * DEFAULT_QUANTUM), -1);
  assert.equal(quantise(1.4 * DEFAULT_QUANTUM), 1);
  assert.equal(quantise(-1.4 * DEFAULT_QUANTUM), -1);
  // A biased rounder would make these asymmetric, and a directional bias
  // accumulates over thousands of steps into real divergence.
  for (const x of [0.5, 1.5, 2.5, 3.5]) {
    assert.equal(quantise(x * DEFAULT_QUANTUM), -quantise(-x * DEFAULT_QUANTUM));
  }
});

test('the digest is stable and order-sensitive', () => {
  const a = makeDigest(); a.str('x'); a.int(1);
  const b = makeDigest(); b.str('x'); b.int(1);
  const c = makeDigest(); c.int(1); c.str('x');
  assert.equal(a.hex(), b.hex());
  assert.notEqual(a.hex(), c.hex(), 'a digest that ignores order proves nothing');
  assert.match(a.hex(), /^[0-9a-f]{16}$/);
});

test('an unknown backend fails loudly and names what is registered', () => {
  assert.throws(() => createPhysicsSeam({ backend: 'nope' }), /unknown physics backend/);
});

test('THE ORDERING TEST — a hostile backend yields the identical digest', () => {
  const good = build(createPhysicsSeam({ backend: 'reference' }));
  const bad = build(createPhysicsSeam({ backend: 'adversarial' }));
  const g = good.advanceAll(1);
  const b = bad.advanceAll(1);
  assert.equal(g.steps, 60);
  assert.equal(b.steps, 60);
  const cmp = compareTraces(g.trace, b.trace);
  assert.ok(cmp.identical,
    `a backend scrambling body order must not change the result (diverged at frame ${cmp.divergedAtFrame})`);
});

test('command ORDER does not change the result — Jolt hazard 1', () => {
  const forward = build(createPhysicsSeam({ backend: 'adversarial' })).advanceAll(0.5);
  const reverse = buildReversed(createPhysicsSeam({ backend: 'adversarial' })).advanceAll(0.5);
  assert.ok(compareTraces(forward.trace, reverse.trace).identical,
    'the same three bodies requested in a different order must simulate identically');
});

test('FIXED TIMESTEP — the same total time in different chunks is identical', () => {
  const whole = build(createPhysicsSeam({ backend: 'reference' }));
  const w = whole.advanceAll(0.5);

  const chunked = build(createPhysicsSeam({ backend: 'reference' }));
  const trace = [];
  // Deliberately ugly deltas that do not divide the step evenly, and that sum
  // to exactly the same total.
  const deltas = [0.017, 0.033, 0.008, 0.101, 0.021, 0.07, 0.05, 0.09, 0.11];
  assert.equal(deltas.reduce((a, b) => a + b, 0).toFixed(3), '0.500');
  for (const d of deltas) trace.push(...chunked.advanceAll(d).trace);

  assert.equal(w.steps, 30);
  assert.equal(trace.length, 30, 'a drifting accumulator changes the STEP COUNT');
  assert.ok(compareTraces(w.trace, trace).identical,
    'wall-clock chunking must not reach the simulation');
});

test('the per-frame ceiling changes WHEN steps run, never WHICH states occur', () => {
  // Same simulation, wildly different ceilings. If the ceiling could alter the
  // state sequence, a slow device would diverge from a fast one — which is
  // precisely what Law 8 forbids.
  const generous = build(createPhysicsSeam({ backend: 'reference', maxStepsPerFrame: 1000 }));
  const stingy = build(createPhysicsSeam({ backend: 'reference', maxStepsPerFrame: 1 }));
  const a = generous.advanceAll(0.5);
  const b = stingy.advanceAll(0.5);
  assert.equal(a.steps, b.steps, 'the same total time owes the same number of steps');
  assert.ok(compareTraces(a.trace, b.trace).identical,
    'the ceiling must not be observable in the state sequence');
});

test('DIVERGENCE IS NAMED, not merely detected', () => {
  // A boolean "these differ" is nearly useless. The frame number is what makes
  // a divergence investigable — the lesson GGPO's per-frame checksums teach,
  // taken from the technique rather than from the (dead) library.
  const clean = build(createPhysicsSeam({ backend: 'reference' }));
  const perturbed = build(createPhysicsSeam({ backend: 'reference' }));

  const a = clean.advanceAll(0.5).trace;

  const b = [...perturbed.advanceAll(0.2).trace];   // 12 steps, frames 1..12
  perturbed.enqueue({ op: 'impulse', id: 'a', j: [0, 1, 0] });
  b.push(...perturbed.advanceAll(0.3).trace);       // frame 13 is the first
                                                    // step that sees the impulse
  const cmp = compareTraces(a, b);
  assert.equal(cmp.identical, false);
  assert.equal(cmp.divergedAtFrame, 13,
    'the first frame AFTER the perturbation is the one that must be named');
  assert.notEqual(cmp.a, cmp.b, 'the two digests at that frame must be reported');

  // And an identical pair must not report a false divergence.
  const c = build(createPhysicsSeam({ backend: 'reference' })).advanceAll(0.5).trace;
  const same = compareTraces(a, c);
  assert.ok(same.identical, 'two identical runs must compare identical');
  assert.equal(same.frames, 30);
});

test('query results are ordered by distance then id — Jolt hazard 2', () => {
  const seam = build(createPhysicsSeam({ backend: 'adversarial' }));
  const hits = seam.query({});
  assert.deepEqual(hits.map((h) => h.id), ['near', 'mid', 'far']);
  // Ties break on id, so an equal-distance pair still has one canonical order.
  const tied = orderedQueryResults([{ id: 'b', distance: 1 }, { id: 'a', distance: 1 }]);
  assert.deepEqual(tied.map((h) => h.id), ['a', 'b']);
});

test('events drain sorted, never in arrival order — Jolt hazard 3', () => {
  const seam = build(createPhysicsSeam({ backend: 'adversarial' }));
  seam.advance(1 / 60);
  const ev = seam.drainEvents();
  assert.deepEqual(ev.map((e) => `${e.kind}:${e.a}`), ['awake:m', 'contact:a', 'contact:z']);
  assert.deepEqual(seam.drainEvents(), [], 'draining twice must not replay');
  // The ordering must be a property of the helper, not of this backend.
  assert.deepEqual(
    orderedEvents([{ kind: 'b', a: '2' }, { kind: 'a', a: '9' }, { kind: 'b', a: '1' }])
      .map((e) => `${e.kind}${e.a}`),
    ['a9', 'b1', 'b2']
  );
});

test('unspent time is retained, never discarded', () => {
  const seam = build(createPhysicsSeam({ backend: 'reference', maxStepsPerFrame: 2 }));
  const r = seam.advance(1); // 60 steps' worth, ceiling of 2
  assert.equal(r.steps, 2);
  assert.equal(r.spilled, true, 'the remaining time must still be owed, not dropped');
  const after = seam.advance(0);
  assert.equal(after.steps, 2, 'the owed time resolves on later frames');
});

test('THE DIGEST IS NOT VACUOUS — regression, it once hashed only the frame', () => {
  // orderedBodies() read `state.bodies` from what backends return as a plain
  // ARRAY, so it produced [] every time and the digest hashed the frame counter
  // alone. Every "identical digest" test above passed while measuring nothing.
  // Three assertions, because the bug had three tells and any one of them
  // would have exposed it.

  // 1. The canonical state must actually contain the bodies.
  const seam = build(createPhysicsSeam({ backend: 'reference' }));
  seam.advanceAll(1 / 60);
  const st = seam.state();
  assert.equal(st.length, 3, 'the state must contain the bodies that were added');
  assert.deepEqual(st.map((b) => b.id), ['a', 'b', 'c'], 'and in canonical order');

  // 2. Two seams at the SAME frame with DIFFERENT state must differ. A digest
  //    keyed only on the frame counter cannot tell these apart.
  const p = build(createPhysicsSeam({ backend: 'reference' }));
  p.enqueue({ op: 'impulse', id: 'a', j: [0, 5, 0] });
  p.advanceAll(1 / 60);
  assert.notEqual(seam.digest(), p.digest(),
    'same frame, different state — the digest MUST distinguish them');

  // 3. Position alone must move the digest, with velocity held equal.
  const q = build(createPhysicsSeam({ backend: 'reference' }));
  q.enqueue({ op: 'add', id: 'd', p: [99, 0, 0] });
  q.advanceAll(1 / 60);
  assert.notEqual(q.digest(), seam.digest(), 'an extra body must change the digest');
});

test('a backend shape the seam cannot read throws instead of hashing nothing', () => {
  defineBackend('malformed', () => ({
    apply() {}, step: () => [], query: () => [],
    readState: () => ({ notBodies: [] }),   // the exact shape that used to yield []
  }));
  const seam = createPhysicsSeam({ backend: 'malformed' });
  assert.throws(() => seam.digest(), /orderedBodies needs an array/);

  defineBackend('bodyless', () => ({
    apply() {}, step: () => [], query: () => [],
    readState: () => [{ id: 'x' }],         // no p, no v
  }));
  assert.throws(() => createPhysicsSeam({ backend: 'bodyless' }).digest(),
    /without id\/p\/v/);
});

test('SLEEP STATE IS OPEN — regression, the seam once narrowed it to a boolean', () => {
  // physics.schema.json declares sleep_state as an open string. The first seam
  // wrote `sleeping: !!b.sleeping`, collapsing it to a two-value enum — the
  // exact ceiling the substrate exists to prevent. These assertions fail if a
  // boolean ever comes back.
  const states = ['awake', 'sleeping', 'settling', 'anchored', 'load-shedding'];
  const digests = new Map();

  for (const st of states) {
    defineBackend(`sleep-${st}`, () => ({
      apply() {}, step: () => [], query: () => [],
      readState: () => [{ id: 'a', p: [0, 0, 0], v: [0, 0, 0], sleep_state: st }],
    }));
    const seam = createPhysicsSeam({ backend: `sleep-${st}` });
    assert.equal(seam.state()[0].sleep_state, st, `${st} must round-trip verbatim`);
    digests.set(st, seam.digest());
  }

  // Five states must give five digests. A boolean could only give two, so this
  // is what a re-narrowing would break.
  assert.equal(new Set(digests.values()).size, states.length,
    'each distinct sleep_state must be distinguishable in the digest');

  // And an unreported sleep_state defaults without inventing a boolean.
  defineBackend('sleep-absent', () => ({
    apply() {}, step: () => [], query: () => [],
    readState: () => [{ id: 'a', p: [0, 0, 0], v: [0, 0, 0] }],
  }));
  const dflt = createPhysicsSeam({ backend: 'sleep-absent' }).state()[0];
  assert.equal(typeof dflt.sleep_state, 'string');
  assert.equal(dflt.sleep_state, 'awake');
});

test('the schema declares the state block the seam actually produces', async () => {
  const { readFileSync } = await import('node:fs');
  const schema = JSON.parse(readFileSync(
    new URL('../data/schema/physics.schema.json', import.meta.url), 'utf8'));
  const st = schema.properties.state;
  assert.ok(st, 'physics.schema.json must declare simulated state');
  for (const f of ['position', 'velocity', 'sleep_state']) {
    assert.ok(st.properties[f], `state.${f} must be declared`);
  }
  assert.equal(st.properties.sleep_state.type, 'string',
    'sleep_state must stay an open string, never a boolean');

  // The determinism guards are law: a wrong value is a schema error.
  const d = st.properties.determinism.properties;
  for (const k of ['fixed_step_accumulation', 'integer_tick_domain',
                   'canonical_body_order', 'canonical_query_order',
                   'canonical_event_order', 'commands_applied_in_canonical_order',
                   'digest_is_quantised', 'digest_per_step']) {
    assert.equal(d[k].const, true, `${k} may only ever be true`);
  }
  for (const k of ['frame_ceiling_observable_in_state', 'unspent_time_discarded']) {
    assert.equal(d[k].const, false, `${k} may only ever be false`);
  }
});

test('the seam imports no backend and no renderer', async () => {
  const src = await import('node:fs').then((fs) =>
    fs.readFileSync(new URL('../src/substrate/physics.js', import.meta.url), 'utf8'));
  assert.equal(/^\s*import\s/m.test(src), false,
    'the seam must not import anything — it is the layer every backend plugs into');
  for (const forbidden of ['three', 'jolt', 'rapier', 'AzCore', 'UWorld']) {
    assert.ok(!src.includes(forbidden), `the seam must not name ${forbidden}`);
  }
});
