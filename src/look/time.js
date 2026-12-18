// One clock for everything that moves in the look layer.
//
// In play it is the renderer's own clock. In capture (?capture=1) the capture
// tool sets window.__SM_TIME before each frame and renders with
// frameloop="never", so every frame of a proof clip is the engine rendering
// that exact moment — deterministic, and identical on any machine.
export function simTime(state) {
  if (typeof window !== 'undefined' && typeof window.__SM_TIME === 'number') return window.__SM_TIME;
  return state.clock.elapsedTime;
}

export const params = (() => {
  if (typeof window === 'undefined') return new URLSearchParams();
  return new URLSearchParams(window.location.search);
})();

export const isCapture = params.get('capture') === '1';
