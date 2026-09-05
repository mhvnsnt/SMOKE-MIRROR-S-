// Seeded, reproducible pseudo-randomness.
//
// Law 8: a composition must resolve identically on the lowest supported mobile
// tier and on a desktop with every advanced feature enabled. Math.random() is
// therefore banned everywhere in the substrate — one seed, one world.

export function makeRng(seed) {
  let s = (seed >>> 0) || 0x9e3779b9;
  const next = () => {
    // mulberry32 — small, fast, and identical across every JS engine
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    seed,
    float: next,
    range: (a, b) => a + (b - a) * next(),
    // Accepts a [min,max] band straight out of the data files, or a scalar.
    band: (b, fallback = 0) =>
      Array.isArray(b) ? b[0] + (b[1] - b[0]) * next() : (b ?? fallback),
    int: (a, b) => Math.floor(a + (b - a + 1) * next()),
    bandInt: (b, fallback = 0) =>
      Array.isArray(b) ? Math.floor(b[0] + (b[1] - b[0] + 1) * next()) : (b ?? fallback),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    bool: (p = 0.5) => next() < p,
    // Signed jitter, symmetric about zero.
    jitter: (amount) => (next() * 2 - 1) * amount,
    fork: (salt) => makeRng((s ^ Math.imul(salt >>> 0, 0x85ebca6b)) >>> 0),
  };
}
