// PREVIEW RUNTIME — world, collision, lights.
// Not Unreal. See app/preview/README.md for the boundary table.

export const CELL = { EMPTY: 0, CONCRETE: 1, CHROME: 2, PILLAR: 3 };

// Act 0 chamber. Deliberately large and sparse: negative space is content
// (Law 11), and the player must fumble ~12-18 m before the switch appears.
const MAP_W = 40, MAP_H = 40;

function buildMap() {
  const m = new Uint8Array(MAP_W * MAP_H);
  const set = (x, y, v) => { if (x >= 0 && y >= 0 && x < MAP_W && y < MAP_H) m[y * MAP_W + x] = v; };

  // Outer shell
  for (let x = 0; x < MAP_W; x++) { set(x, 0, CELL.CONCRETE); set(x, MAP_H - 1, CELL.CONCRETE); }
  for (let y = 0; y < MAP_H; y++) { set(0, y, CELL.CONCRETE); set(MAP_W - 1, y, CELL.CONCRETE); }

  // The thing the player keeps walking into. Enormous, unlit, unmissable
  // once revealed — the Act 0 "it is enormous" beat.
  for (let x = 16; x <= 24; x++) for (let y = 20; y <= 26; y++) {
    if (x === 16 || x === 24 || y === 20 || y === 26) set(x, y, CELL.CHROME);
  }

  // Scattered pillars — the soft THUNK collisions during fumbling
  const pillars = [[8,10],[12,7],[20,9],[27,13],[31,20],[9,24],[13,30],[25,32],[33,29],[6,17]];
  for (const [x, y] of pillars) { set(x, y, CELL.PILLAR); set(x+1, y, CELL.PILLAR); }

  // Alcove holding the switch
  for (let y = 12; y <= 16; y++) { set(34, y, CELL.CONCRETE); }
  for (let x = 30; x <= 34; x++) { set(x, 12, CELL.CONCRETE); set(x, 16, CELL.CONCRETE); }

  return m;
}

export class World {
  constructor(palette) {
    this.w = MAP_W; this.h = MAP_H;
    this.map = buildMap();
    this.palette = palette;

    // Lights. Colour comes from palette.json — the canonical source.
    this.ambient = { color: palette.opening_void, intensity: 0.16 };

    this.switchLight = {
      x: 33.5, y: 14.5, color: palette.discovery_signal,
      intensity: 0.55, radius: 4.5, on: true, kind: 'switch'
    };

    // The distant amber. Not in the player's hands (Act 0 beat 11).
    this.amber = {
      x: 5.5, y: 33.5, color: palette.revelation,
      intensity: 0.0, radius: 14, on: false, kind: 'amber', carried: false
    };

    // Fixtures that wake in sequence after the switch (the CLANG beat)
    this.fixtures = [
      { x: 20.5, y: 8.5,  color: palette.atmospheric_energy, intensity: 0, radius: 7, on: false },
      { x: 10.5, y: 20.5, color: palette.atmospheric_energy, intensity: 0, radius: 7, on: false },
      { x: 28.5, y: 27.5, color: palette.atmospheric_energy, intensity: 0, radius: 7, on: false }
    ];
  }

  at(x, y) {
    const cx = x | 0, cy = y | 0;
    if (cx < 0 || cy < 0 || cx >= this.w || cy >= this.h) return CELL.CONCRETE;
    return this.map[cy * this.w + cx];
  }

  solid(x, y) { return this.at(x, y) !== CELL.EMPTY; }

  // LAW 4: collision NEVER consults lighting. A wall in total darkness is a
  // wall. This is the one mechanic the preview represents faithfully.
  collide(px, py, nx, ny, r = 0.28) {
    let ox = px, oy = py;
    if (!this.solid(nx + Math.sign(nx - px) * r, py)) ox = nx;
    if (!this.solid(ox, ny + Math.sign(ny - py) * r)) oy = ny;
    return [ox, oy];
  }

  activeLights(player) {
    const out = [];
    if (this.switchLight.on) out.push(this.switchLight);
    for (const f of this.fixtures) if (f.on) out.push(f);
    if (this.amber.on) {
      out.push(this.amber.carried
        ? { ...this.amber, x: player.x, y: player.y }
        : this.amber);
    }
    return out;
  }
}
