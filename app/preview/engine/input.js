// PREVIEW RUNTIME — input.
// Mirrors the Unreal design intent (constitution/08): one game action, many
// devices; the joystick EMERGES from darkness rather than appearing at full
// opacity. It is NOT Enhanced Input.

export class Input {
  constructor(root) {
    this.move = { x: 0, y: 0 };
    this.look = 0;
    this.interactPressed = false;
    this.resetPressed = false;
    this.device = 'keyboard';
    this.joy = { active: false, id: null, ox: 0, oy: 0, x: 0, y: 0, opacity: 0 };
    this.lookTouch = { id: null, lx: 0 };
    this.keys = new Set();

    addEventListener('keydown', e => {
      this.device = 'keyboard';
      this.keys.add(e.code);
      if (e.code === 'KeyE' || e.code === 'Space') this.interactPressed = true;
      if (e.code === 'KeyR') this.resetPressed = true;
      if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault();
    });
    addEventListener('keyup', e => this.keys.delete(e.code));

    // Mouse look
    let dragging = false, lastX = 0;
    root.addEventListener('mousedown', e => { dragging = true; lastX = e.clientX; });
    addEventListener('mouseup', () => dragging = false);
    addEventListener('mousemove', e => {
      if (!dragging) return;
      this.look += (e.clientX - lastX) * 0.005;
      lastX = e.clientX;
    });

    // Touch: left half = movement joystick, right half = look
    const half = () => innerWidth / 2;
    root.addEventListener('touchstart', e => {
      this.device = 'touch';
      for (const t of e.changedTouches) {
        if (t.clientX < half() && this.joy.id === null) {
          this.joy.id = t.identifier; this.joy.active = true;
          this.joy.ox = t.clientX; this.joy.oy = t.clientY;
          this.joy.x = t.clientX; this.joy.y = t.clientY;
        } else if (t.clientX >= half() && this.lookTouch.id === null) {
          this.lookTouch.id = t.identifier; this.lookTouch.lx = t.clientX;
        }
      }
    }, { passive: true });

    root.addEventListener('touchmove', e => {
      for (const t of e.changedTouches) {
        if (t.identifier === this.joy.id) { this.joy.x = t.clientX; this.joy.y = t.clientY; }
        else if (t.identifier === this.lookTouch.id) {
          this.look += (t.clientX - this.lookTouch.lx) * 0.006;
          this.lookTouch.lx = t.clientX;
        }
      }
    }, { passive: true });

    const end = e => {
      for (const t of e.changedTouches) {
        if (t.identifier === this.joy.id) { this.joy.id = null; this.joy.active = false; }
        if (t.identifier === this.lookTouch.id) this.lookTouch.id = null;
      }
    };
    root.addEventListener('touchend', end, { passive: true });
    root.addEventListener('touchcancel', end, { passive: true });
  }

  poll(dt) {
    let mx = 0, my = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) my += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) my -= 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) mx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) mx += 1;
    if (this.keys.has('KeyQ')) this.look -= 1.6 * dt;
    if (this.keys.has('KeyE') && this.keys.has('ShiftLeft')) this.look += 1.6 * dt;

    if (this.joy.active) {
      const dx = this.joy.x - this.joy.ox, dy = this.joy.y - this.joy.oy;
      const len = Math.hypot(dx, dy), max = 60;
      const k = Math.min(1, len / max);
      if (len > 4) { mx += (dx / len) * k; my += -(dy / len) * k; }
      // The joystick becomes legible as the player discovers movement
      this.joy.opacity = Math.min(0.5, this.joy.opacity + dt * 1.6);
    } else {
      this.joy.opacity = Math.max(0, this.joy.opacity - dt * 0.8);
    }

    const l = Math.hypot(mx, my);
    this.move = l > 1 ? { x: mx / l, y: my / l } : { x: mx, y: my };

    const look = this.look; this.look = 0;
    const interact = this.interactPressed; this.interactPressed = false;
    const reset = this.resetPressed; this.resetPressed = false;
    return { look, interact, reset };
  }

  tapInteract() { this.interactPressed = true; this.device = 'touch'; }
}
