// THE PHYSICS SEAM — engine-neutral.
//
// This is not a wrapper around a physics API. Wrapping is the easy half and it
// is not the half that matters.
//
// Determinism is not a property a backend HAS. It is a property of how a
// backend is DRIVEN. Jolt is the clearest evidence for that: it ships
// cross-platform determinism verified against one state digest on seventeen
// architectures, and its own documentation still enumerates four things that
// are NOT deterministic —
//
//   1. simulation-modifying API calls must occur in EXACTLY the same order
//   2. broadphase queries are not deterministic (bounds widen across threads)
//   3. listener callbacks arrive from multiple threads in arbitrary order
//   4. GetActiveBodies returns bodies in a non-deterministic order
//
// Every one of those is an ordering problem, and a backend cannot fix them for
// us because they are consequences of it being fast. So they are solved HERE,
// once, above every backend — which means no backend adapter can regress them
// and no backend gets to be trusted on its own word.
//
// Law 8: a puzzle must resolve identically on the lowest supported mobile tier
// and on a desktop with every advanced feature enabled. Physics is gameplay
// here — structural collapse produces new geometry — so it is bound by Law 8
// exactly as the optics simulation is.
//
// Backends are free strings resolved through a registry. There is no
// EPhysicsBackend enum, and adding one is a call, not an edit.

const backends = new Map();

export function defineBackend(name, factory) {
  backends.set(name, factory);
  return name;
}

export function backendNames() {
  return [...backends.keys()].sort();
}

// ---------------------------------------------------------------- digest
//
// A digest that hashes raw floats is as fragile as the floats. Quantisation to
// an explicit grid is what makes a cross-platform comparison mean something,
// and the grid is recorded alongside the digest so a reader knows the tolerance
// a match was claimed at. This is the same discipline Jolt's -validate_hash
// uses and the same reason our optics work fixes its iteration order.

export const DEFAULT_QUANTUM = 1 / 4096; // ~2.4e-4, a power of two: exact in binary

export function quantise(x, quantum = DEFAULT_QUANTUM) {
  if (!Number.isFinite(x)) return 0;
  // Round half away from zero so the grid is symmetric; Math.round is biased
  // toward +Infinity on exact halves and that bias is directional.
  const n = x / quantum;
  return (n < 0 ? -Math.round(-n) : Math.round(n)) | 0;
}

// FNV-1a over two 32-bit lanes. Math.imul is exact and identical in every JS
// engine, which is the whole reason it is used instead of multiplication.
export function makeDigest() {
  let h1 = 0x811c9dc5 | 0;
  let h2 = 0x01000193 | 0;
  const mix = (v) => {
    h1 = Math.imul(h1 ^ (v | 0), 0x01000193);
    h2 = Math.imul(h2 ^ (h1 >>> 13), 0x85ebca6b);
  };
  return {
    int: mix,
    float: (x, quantum) => mix(quantise(x, quantum)),
    str: (s) => { for (let i = 0; i < s.length; i++) mix(s.charCodeAt(i)); },
    hex: () =>
      ((h1 >>> 0).toString(16).padStart(8, '0') +
       (h2 >>> 0).toString(16).padStart(8, '0')),
  };
}

// ---------------------------------------------------------------- ordering
//
// Canonical order is by id, always, everywhere. Every place a backend could
// hand us an arbitrary order, we impose this one instead.

const byId = (a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

export function canonicalise(items) {
  return [...items].sort(byId);
}

// Jolt's rule 4, and the same shape for any backend: an "active bodies" list is
// an optimisation artefact, so it is never iterated in the order given.
//
// Accepts the array a backend's readState() returns, or a {bodies} envelope.
// The first version accepted only the envelope and silently produced [] for an
// array — which made the digest hash the frame counter and nothing else, so
// every "identical digest" test passed vacuously. Reading a missing field as
// "no bodies" is exactly the kind of quiet default that turns a test suite
// green while it measures nothing, so an unusable shape now throws.
export function orderedBodies(state) {
  const list = Array.isArray(state) ? state : state?.bodies;
  if (!Array.isArray(list)) {
    throw new TypeError(
      'orderedBodies needs an array of bodies or {bodies:[...]}, got ' +
      (state === null ? 'null' : typeof state)
    );
  }
  return canonicalise(list);
}

// Jolt's rule 2. A broadphase result is an acceleration-structure artefact and
// its order carries no meaning, so it is sorted before anything reads it.
export function orderedQueryResults(hits) {
  return [...hits].sort((a, b) => {
    // Distance first so "nearest" is well defined, id to break exact ties.
    const d = (a.distance ?? 0) - (b.distance ?? 0);
    if (d !== 0) return d;
    return byId(a, b);
  });
}

// Jolt's rule 3. Callbacks arrive from worker threads; logic that spans several
// of them must never see arrival order. Events are buffered per step and
// drained sorted.
export function orderedEvents(events) {
  return [...events].sort((a, b) => {
    if (a.kind !== b.kind) return a.kind < b.kind ? -1 : 1;
    const p = byId({ id: a.a ?? '' }, { id: b.a ?? '' });
    if (p !== 0) return p;
    return byId({ id: a.b ?? '' }, { id: b.b ?? '' });
  });
}

// ---------------------------------------------------------------- the seam

// Time is accumulated in integers, never floats: a float accumulator drifts,
// and a drifting accumulator changes the NUMBER of steps taken, which changes
// the result far more violently than any per-step rounding could.
//
// But integer microseconds are not good enough either, and the tests caught it.
// round(1e6 / 60) = 16667 µs, so sixty steps consume 1,000,020 µs — one second
// yields fifty-nine steps, and every step runs 0.33 µs slow. That is a real
// drift against wall clock, roughly 70 ms per hour at 60 Hz.
//
// So the time base is not a fixed unit at all: it is defined BY the step rate.
// One step is exactly TICKS_PER_STEP ticks and one second is exactly
// hz * TICKS_PER_STEP ticks, both integers, for any hz. The step is exact by
// construction rather than by luck, and 60 Hz gives exactly sixty steps per
// second because it cannot give anything else.
const TICKS_PER_STEP = 1000;

export function createPhysicsSeam({
  backend,
  hz = 60,
  quantum = DEFAULT_QUANTUM,
  maxStepsPerFrame = 8,
} = {}) {
  const factory = backends.get(backend);
  if (!factory) {
    throw new Error(
      `unknown physics backend "${backend}"; registered: ${backendNames().join(', ') || '(none)'}`
    );
  }

  const ticksPerSecond = hz * TICKS_PER_STEP;
  // Backends still want a duration in seconds, and at the step rate that value
  // is exact: 1/hz. It is passed as microseconds for familiarity, but the
  // accumulator itself never uses it.
  const stepMicros = 1_000_000 / hz;
  const impl = factory({ stepMicros, stepSeconds: 1 / hz, quantum });

  let accumulator = 0;   // integer microseconds
  let frame = 0;
  let queue = [];        // pending mutations, applied only at step boundaries
  let events = [];

  // Jolt's rule 1, generalised. Nothing mutates the simulation directly. Every
  // mutation is enqueued and the queue is applied in a canonical order at a
  // step boundary, so two runs that request the same changes apply them
  // identically even if they requested them in a different order.
  function enqueue(command) {
    if (!command || typeof command.op !== 'string') {
      throw new Error('a physics command needs an op');
    }
    queue.push({ ...command, seq: queue.length });
    return queue.length;
  }

  function drainQueue() {
    if (queue.length === 0) return [];
    const ordered = [...queue].sort((a, b) => {
      if (a.op !== b.op) return a.op < b.op ? -1 : 1;
      const i = String(a.id ?? '');
      const j = String(b.id ?? '');
      if (i !== j) return i < j ? -1 : 1;
      return a.seq - b.seq; // stable for genuinely identical commands
    });
    queue = [];
    for (const c of ordered) impl.apply(c);
    return ordered;
  }

  // The canonical state. Sorted, quantised, and free of anything a backend
  // might report that is not part of the simulation's meaning.
  function canonicalState() {
    return orderedBodies(impl.readState()).map((b) => {
      if (typeof b.id !== 'string' || !Array.isArray(b.p) || !Array.isArray(b.v)) {
        throw new TypeError(
          `backend "${backend}" returned a body without id/p/v: ${JSON.stringify(b)}`
        );
      }
      return {
        id: b.id,
        p: b.p.map((v) => quantise(v, quantum)),
        v: b.v.map((v) => quantise(v, quantum)),
        // physics.schema.json declares sleep_state as an open STRING. The first
        // version of this seam wrote `sleeping: !!b.sleeping`, which narrowed a
        // deliberately open field to a two-value enum — the exact ceiling the
        // substrate exists to prevent. awake/sleeping is not the whole space;
        // settling, anchored and domain-specific states must arrive as data.
        sleep_state: String(b.sleep_state ?? 'awake'),
      };
    });
  }

  function digest() {
    const d = makeDigest();
    d.int(frame);
    for (const b of canonicalState()) {
      d.str(b.id);
      for (const v of b.p) d.int(v);
      for (const v of b.v) d.int(v);
      d.str(b.sleep_state);
    }
    return d.hex();
  }

  return {
    backend,
    hz,
    quantum,
    stepMicros,
    enqueue,

    get frame() { return frame; },

    // Advance by a wall-clock delta. The number of fixed steps taken is a
    // function of integer microseconds only, so it cannot drift.
    advance(deltaSeconds) {
      accumulator += Math.round(deltaSeconds * ticksPerSecond);
      let steps = 0;
      const trace = [];
      while (accumulator >= TICKS_PER_STEP && steps < maxStepsPerFrame) {
        drainQueue();
        const stepEvents = impl.step(stepMicros) ?? [];
        events.push(...stepEvents);
        accumulator -= TICKS_PER_STEP;
        frame += 1;
        steps += 1;
        // Per-step, not per-frame. A digest taken only at frame boundaries
        // cannot name WHICH step diverged, and naming the step is the entire
        // value of the digest — the lesson GGPO's per-frame checksums teach,
        // taken from the technique rather than from the (dead) library.
        trace.push({ frame, digest: digest() });
      }
      // A frame that hit the ceiling has unspent time. It is retained, never
      // discarded: dropping it would silently change the simulation.
      return { steps, trace, spilled: accumulator >= TICKS_PER_STEP };
    },

    // THE GUARANTEE, stated precisely because a vaguer version would be false:
    //
    //   The SEQUENCE of simulation states is a function of (commands, total
    //   elapsed time) alone. It does not depend on how that time was chunked
    //   into frames, and it does not depend on maxStepsPerFrame.
    //
    // The per-frame ceiling changes WHEN steps are delivered. It never changes
    // WHICH states occur, because the unspent time is owed rather than
    // dropped. That distinction is the whole reason the ceiling is safe: a
    // slow device and a fast device run the same states, just spread over a
    // different number of frames.
    //
    // advance() is for a real-time loop, where the ceiling stops a slow frame
    // from cascading. advanceAll() is for replay, verification and headless
    // determinism checks, where owed time should resolve immediately.
    advanceAll(deltaSeconds) {
      let r = this.advance(deltaSeconds);
      const trace = [...r.trace];
      let steps = r.steps;
      while (r.spilled) {
        r = this.advance(0);
        trace.push(...r.trace);
        steps += r.steps;
      }
      return { steps, trace, spilled: false };
    },

    drainEvents() {
      const out = orderedEvents(events);
      events = [];
      return out;
    },

    query(shape) {
      return orderedQueryResults(impl.query(shape) ?? []);
    },

    state: canonicalState,
    digest,
  };
}

// ---------------------------------------------------------------- comparison
//
// Compare two per-step traces and name the FIRST frame that differs. A boolean
// "these diverged" is nearly useless; the frame number is what makes a
// divergence investigable.

export function compareTraces(a, b) {
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) {
    if (a[i].digest !== b[i].digest) {
      return {
        identical: false,
        divergedAtFrame: a[i].frame,
        index: i,
        a: a[i].digest,
        b: b[i].digest,
      };
    }
  }
  if (a.length !== b.length) {
    return {
      identical: false,
      divergedAtFrame: (a[n] ?? b[n])?.frame ?? null,
      index: n,
      reason: `step count differs: ${a.length} vs ${b.length}`,
    };
  }
  return { identical: true, frames: a.length, digest: a[n - 1]?.digest ?? null };
}
