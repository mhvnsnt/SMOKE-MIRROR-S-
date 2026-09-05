// PREVIEW RUNTIME — persistence.
// Honest abstraction of the seed + delta model (constitution/14): a
// localStorage snapshot. Single device, no authorship tracking, no baseline
// regeneration. It exists to prove world state SURVIVES, which is the point.

const KEY = 'smoke-mirrors-preview-v1';

export function save(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* private mode */ }
}

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) { return null; }
}

export function clear() {
  try { localStorage.removeItem(KEY); } catch (e) { /* noop */ }
}
