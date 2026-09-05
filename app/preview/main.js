// PREVIEW RUNTIME — bootstrap.
// Loads canonical project data, then runs the harness.

import { World } from './engine/world.js';
import { Raycaster } from './engine/raycaster.js';
import { Input } from './engine/input.js';
import { Act0, BEAT } from './act0.js';
import * as store from './engine/persistence.js';

const hex2rgb = h => {
  const s = String(h || '#000000').replace('#', '');
  return [parseInt(s.slice(0,2),16)/255, parseInt(s.slice(2,4),16)/255, parseInt(s.slice(4,6),16)/255];
};

// Fallbacks match palette.json. Used only if the fetch fails, so the harness
// still runs — but the canonical file is always preferred.
const FALLBACK = {
  opening_void: '#081052', discovery_signal: '#72FF18',
  atmospheric_energy: '#4000FF', revelation: '#FF8A00'
};

async function loadPalette() {
  const out = {}; let src = 'fallback';
  try {
    const r = await fetch('/data/palette.json', { cache: 'no-store' });
    if (r.ok) {
      const j = await r.json();
      const tk = j.opening_palette?.tokens || {};
      out.opening_void       = hex2rgb(tk['Ambient.DeepBlue']?.hex     ?? FALLBACK.opening_void);
      out.discovery_signal   = hex2rgb(tk['Discovery.NeonGreen']?.hex  ?? FALLBACK.discovery_signal);
      out.atmospheric_energy = hex2rgb(tk['Ambient.RoyalBlue']?.hex    ?? FALLBACK.atmospheric_energy);
      out.revelation         = hex2rgb(tk['Warm.Amber']?.hex           ?? FALLBACK.revelation);
      src = '/data/palette.json';
      return { palette: out, src };
    }
  } catch (e) { /* fall through */ }
  for (const k in FALLBACK) out[k] = hex2rgb(FALLBACK[k]);
  return { palette: out, src };
}

async function loadBeats() {
  try {
    const r = await fetch('/data/act0-beats.json', { cache: 'no-store' });
    if (r.ok) return await r.json();
  } catch (e) { /* noop */ }
  return null;
}

const el = id => document.getElementById(id);

(async function boot() {
  const [{ palette, src }, beats] = await Promise.all([loadPalette(), loadBeats()]);
  el('src').textContent = src;

  const canvas = el('view');
  const rc = new Raycaster(canvas);
  const world = new World(palette);
  const input = new Input(document.body);
  const player = { x: 6.5, y: 6.5, a: 0.6 };

  const subtitle = el('subtitle');
  const prompt = el('prompt');
  const beatLabel = el('beat');
  const joyEl = el('joy');
  const joyKnob = el('joyknob');

  const act0 = new Act0(world, beats, b => {
    beatLabel.textContent = b.replace(/_/g, ' ');
    if (b === BEAT.MOVEMENT) say('');
    if (b === BEAT.PRESSED) flash('#72FF18', 0.10);
    if (b === BEAT.WAKE) flash('#4000FF', 0.35);
    if (b === BEAT.AMBER_CARRIED) say('The darkness was never empty.', 5200);
  });

  let sayTimer = 0;

  // Restore world state — proves persistence survives a reload
  const saved = store.load();
  if (saved) {
    act0.restore(saved.act0);
    if (saved.player) Object.assign(player, saved.player);
    say('World state restored.', 2600);
  } else {
    setTimeout(() => say('Use the joystick to move', 6000), 1800);
  }

  function say(text, ms = 3000) {
    subtitle.textContent = text;
    subtitle.style.opacity = text ? '1' : '0';
    sayTimer = text ? ms / 1000 : 0;
  }

  const flashEl = el('flash');
  function flash(color, alpha) {
    flashEl.style.background = color;
    flashEl.style.opacity = String(alpha);
    setTimeout(() => flashEl.style.opacity = '0', 110);
  }

  function resize() { rc.resize(innerWidth, innerHeight); }
  addEventListener('resize', resize); resize();

  el('interact').addEventListener('click', () => input.tapInteract());
  el('reset').addEventListener('click', () => { store.clear(); location.reload(); });

  let last = performance.now(), saveAcc = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const { look, interact, reset } = input.poll(dt);

    if (reset) { store.clear(); location.reload(); return; }

    player.a += look;
    const spd = 2.6 * dt;
    const fx = Math.cos(player.a), fy = Math.sin(player.a);
    const nx = player.x + (fy * input.move.x + fx * input.move.y) * spd;
    const ny = player.y + (-fx * input.move.x + fy * input.move.y) * spd;

    const before = [player.x, player.y];
    const [cx, cy] = world.collide(player.x, player.y, nx, ny);
    player.x = cx; player.y = cy;
    const moved = Math.hypot(player.x - before[0], player.y - before[1]);

    // Bumped something solid while trying to move — the THUNK
    const attempted = Math.hypot(nx - before[0], ny - before[1]);
    if (attempted > 0.001 && moved < attempted * 0.35 && act0.beat === BEAT.FUMBLING) {
      flash('#ffffff', 0.03);
    }

    const r = act0.update(dt, player, moved);
    if (interact) act0.interact(player);

    prompt.textContent = r?.prompt || '';
    prompt.style.opacity = r?.prompt ? '1' : '0';
    el('interact').style.display = (r?.prompt && input.device === 'touch') ? 'block' : 'none';

    if (sayTimer > 0) { sayTimer -= dt; if (sayTimer <= 0) say(''); }

    // Virtual joystick emerges rather than appearing
    joyEl.style.opacity = String(input.joy.opacity);
    if (input.joy.active) {
      joyEl.style.left = input.joy.ox + 'px'; joyEl.style.top = input.joy.oy + 'px';
      const dx = Math.max(-50, Math.min(50, input.joy.x - input.joy.ox));
      const dy = Math.max(-50, Math.min(50, input.joy.y - input.joy.oy));
      joyKnob.style.transform = `translate(${dx}px,${dy}px)`;
    }

    rc.render(world, player);

    saveAcc += dt;
    if (saveAcc > 1.5) {
      saveAcc = 0;
      store.save({ act0: act0.snapshot(), player: { x: player.x, y: player.y, a: player.a } });
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Test handle. Lets the harness be driven programmatically for regression
  // checks — the preview is a TEST surface, so it exposes its own state.
  window.__sm = {
    get beat() { return act0.beat; },
    get player() { return { x: player.x, y: player.y, a: player.a }; },
    get distance() { return act0.distance; },
    get lights() { return world.activeLights(player).length; },
    face(tx, ty) { player.a = Math.atan2(ty - player.y, tx - player.x); },
    // Deliberately respects collision — cannot walk through solid geometry
    step(n = 1) {
      for (let i = 0; i < n; i++) {
        const nx = player.x + Math.cos(player.a) * 0.12;
        const ny = player.y + Math.sin(player.a) * 0.12;
        const [cx, cy] = world.collide(player.x, player.y, nx, ny);
        const d = Math.hypot(cx - player.x, cy - player.y);
        player.x = cx; player.y = cy;
        act0.update(0.016, player, d);
      }
    },
    interact() { return act0.interact(player); },
    // Law 4 probe: is this cell solid, regardless of light?
    solidAt(x, y) { return world.solid(x, y); },
    lightAt(x, y) {
      let s = 0;
      for (const L of world.activeLights(player)) {
        const d2 = (L.x - x) ** 2 + (L.y - y) ** 2;
        if (d2 < L.radius * L.radius) s += L.intensity / (1 + d2 * 0.35);
      }
      return s;
    }
  };
  window.__previewReady = true;
})();
