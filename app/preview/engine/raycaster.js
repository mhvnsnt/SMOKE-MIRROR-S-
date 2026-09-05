// PREVIEW RUNTIME — grid raycaster.
// Honest abstraction: axis-aligned walls, vertical columns, per-column
// inverse-square light falloff with additive colour mixing.
// NOT the deterministic optical simulation (constitution/06). No reflection,
// refraction, scatter or absorption. It demonstrates REVEAL, not optics.

import { CELL } from './world.js';

const FOV = Math.PI / 3;

// Surface response per material. Stands in for the optical profile table —
// the shape is the same, the physics is not.
const ALBEDO = {
  [CELL.CONCRETE]: 0.62,   // matte, diffuses
  [CELL.CHROME]:   1.35,   // catches light hard, near-black unlit
  [CELL.PILLAR]:   0.70
};

export class Raycaster {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.colScale = 2; // render every Nth column, upscaled — keeps mobile smooth
  }

  resize(w, h) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(w * dpr / this.colScale);
    this.canvas.height = Math.floor(h * dpr / this.colScale);
    this.canvas.style.width = w + 'px';
    this.canvas.style.height = h + 'px';
  }

  render(world, player) {
    const { ctx } = this;
    const W = this.canvas.width, H = this.canvas.height;
    const amb = world.ambient;
    const lights = world.activeLights(player);

    // Ground: the ambient itself, never pure black. Darkness is content,
    // not absence (Law 11).
    const ar = amb.color[0] * amb.intensity, ag = amb.color[1] * amb.intensity, ab = amb.color[2] * amb.intensity;
    // Ceiling recedes upward into black; floor holds a little more light.
    // Gives a horizon so the player has spatial reference in near-darkness.
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0,    `rgb(${ar*90|0},${ag*90|0},${ab*140|0})`);
    sky.addColorStop(0.5,  `rgb(${ar*255|0},${ag*255|0},${ab*255|0})`);
    sky.addColorStop(0.52, `rgb(${ar*300|0},${ag*300|0},${ab*300|0})`);
    sky.addColorStop(1,    `rgb(${ar*150|0},${ag*150|0},${ab*170|0})`);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    for (let col = 0; col < W; col++) {
      const camX = 2 * col / W - 1;
      const rayA = player.a + Math.atan(camX * Math.tan(FOV / 2));
      const rx = Math.cos(rayA), ry = Math.sin(rayA);

      // DDA
      let mx = player.x | 0, my = player.y | 0;
      const dX = Math.abs(1 / (rx || 1e-9)), dY = Math.abs(1 / (ry || 1e-9));
      let sX, sY, sideX, sideY;
      if (rx < 0) { sX = -1; sideX = (player.x - mx) * dX; } else { sX = 1; sideX = (mx + 1 - player.x) * dX; }
      if (ry < 0) { sY = -1; sideY = (player.y - my) * dY; } else { sY = 1; sideY = (my + 1 - player.y) * dY; }

      let hit = 0, side = 0, guard = 0;
      while (!hit && guard++ < 96) {
        if (sideX < sideY) { sideX += dX; mx += sX; side = 0; }
        else { sideY += dY; my += sY; side = 1; }
        hit = world.at(mx, my);
      }
      if (!hit) continue;

      const dist = side === 0 ? (sideX - dX) : (sideY - dY);
      if (dist <= 0.01) continue;

      // Correct for fisheye
      const perp = dist * Math.cos(rayA - player.a);
      const lineH = Math.min(H * 2, (H / perp) | 0);
      const y0 = Math.max(0, ((H - lineH) / 2) | 0);
      const y1 = Math.min(H, y0 + lineH);

      // Wall midpoint in world space, for light distance
      const wx = player.x + rx * dist, wy = player.y + ry * dist;

      const albedo = ALBEDO[hit] || 0.6;
      let r = amb.color[0] * amb.intensity;
      let g = amb.color[1] * amb.intensity;
      let b = amb.color[2] * amb.intensity;

      for (const L of lights) {
        const dx = L.x - wx, dy = L.y - wy;
        const d2 = dx * dx + dy * dy;
        if (d2 > L.radius * L.radius) continue;
        // Inverse-square with a soft floor. Honest abstraction, not physics.
        const f = L.intensity / (1 + d2 * 0.35) * albedo;
        r += L.color[0] * f; g += L.color[1] * f; b += L.color[2] * f;
      }

      // Distance darkening — the world recedes into the dark
      const fog = 1 / (1 + perp * perp * 0.006);
      // N-S faces read darker; cheap normal cue
      const face = side === 1 ? 0.74 : 1.0;
      const k = fog * face;

      // Reinhard tone map. Hard clipping flattens a bright source into a flat
      // block of colour and destroys the surface underneath it; this keeps
      // detail as intensity rises.
      const tm = v => (v / (1 + v)) * 255;
      ctx.fillStyle = `rgb(${tm(r * k) | 0},${tm(g * k) | 0},${tm(b * k) | 0})`;
      ctx.fillRect(col, y0, 1, y1 - y0);
    }

    // Emissive sources drawn as billboards so the switch is visible as an
    // object in the world, not a HUD marker (Act 0 beat 5).
    for (const L of lights) this._billboard(L, player, W, H);
  }

  _billboard(L, player, W, H) {
    const dx = L.x - player.x, dy = L.y - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.15 || dist > 26) return;
    let a = Math.atan2(dy, dx) - player.a;
    while (a > Math.PI) a -= 2 * Math.PI;
    while (a < -Math.PI) a += 2 * Math.PI;
    if (Math.abs(a) > FOV / 2 + 0.25) return;

    const col = ((0.5 + Math.tan(a) / (2 * Math.tan(FOV / 2))) * W) | 0;
    const size = Math.max(2, (H / dist) * 0.09);
    const { ctx } = this;
    const [cr, cg, cb] = L.color;
    const grd = ctx.createRadialGradient(col, H / 2, 0, col, H / 2, size * 4);
    grd.addColorStop(0, `rgba(${cr*255|0},${cg*255|0},${cb*255|0},0.95)`);
    grd.addColorStop(0.35, `rgba(${cr*255|0},${cg*255|0},${cb*255|0},0.30)`);
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grd;
    ctx.fillRect(col - size * 4, H / 2 - size * 4, size * 8, size * 8);
  }
}
