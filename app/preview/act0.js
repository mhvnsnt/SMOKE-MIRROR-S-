// PREVIEW RUNTIME — the Act 0 progression loop.
// Beats and the pacing gate are read from /data/act0-beats.json, the same file
// the Unreal implementation follows. This mirrors the spec; it does not invent.

export const BEAT = {
  DARKNESS: 'DARKNESS',
  MOVEMENT: 'MOVEMENT',
  FUMBLING: 'FUMBLING',
  SWITCH_VISIBLE: 'SWITCH_VISIBLE',
  PRESSED: 'PRESSED',
  SILENCE: 'SILENCE',
  WAKE: 'WAKE',
  AMBER_DISTANT: 'AMBER_DISTANT',
  AMBER_CARRIED: 'AMBER_CARRIED'
};

export class Act0 {
  constructor(world, beats, onBeat) {
    this.world = world;
    this.onBeat = onBeat;
    this.beat = BEAT.DARKNESS;
    this.distance = 0;
    this.gate = 12;                       // metres, from act0-beats.json
    this.gateMax = 18;
    this.timer = 0;
    this.wakeStep = -1;

    const g = beats?.sequence?.find(s => s.pacing_gate)?.pacing_gate;
    if (g?.threshold_metres) { this.gate = g.threshold_metres[0]; this.gateMax = g.threshold_metres[1]; }

    this.switchOn = false;
    this.amberTaken = false;
  }

  restore(s) {
    if (!s) return;
    this.beat = s.beat || BEAT.DARKNESS;
    this.distance = s.distance || 0;
    this.switchOn = !!s.switchOn;
    this.amberTaken = !!s.amberTaken;
    if (this.switchOn) {
      for (const f of this.world.fixtures) { f.on = true; f.intensity = 0.5; }
      this.world.amber.on = true;
      this.world.amber.intensity = 0.95;
      this.world.switchLight.color = this.world.palette.revelation;
    }
    if (this.amberTaken) this.world.amber.carried = true;
  }

  snapshot() {
    return { beat: this.beat, distance: this.distance, switchOn: this.switchOn, amberTaken: this.amberTaken };
  }

  _set(b) { if (this.beat !== b) { this.beat = b; this.onBeat(b); } }

  update(dt, player, moved) {
    this.distance += moved;

    switch (this.beat) {
      case BEAT.DARKNESS:
        if (moved > 0) this._set(BEAT.MOVEMENT);
        break;

      case BEAT.MOVEMENT:
        if (this.distance > 2.5) this._set(BEAT.FUMBLING);
        break;

      case BEAT.FUMBLING:
        // The gate is DISTANCE TRAVELLED, not footsteps — a player circling in
        // place cannot break the pacing (act0-beats.json, beat 4).
        if (this.distance >= this.gate) this._set(BEAT.SWITCH_VISIBLE);
        break;

      case BEAT.PRESSED:
        this.timer += dt;
        // Do not reward immediately. Click, then silence.
        if (this.timer > 0.9) { this.timer = 0; this.wakeStep = 0; this._set(BEAT.SILENCE); }
        break;

      case BEAT.SILENCE:
        this.timer += dt;
        if (this.timer > 1.4) { this.timer = 0; this._set(BEAT.WAKE); }
        break;

      case BEAT.WAKE: {
        this.timer += dt;
        // Fixtures flicker awake in sequence — the CLANG beat
        const step = Math.floor(this.timer / 0.85);
        if (step > this.wakeStep && this.wakeStep < this.world.fixtures.length) {
          this.wakeStep = step;
          const f = this.world.fixtures[step];
          if (f) { f.on = true; f.intensity = 0.5; }
        }
        if (this.timer > this.world.fixtures.length * 0.85 + 0.6) {
          this.world.amber.on = true;
          this.world.amber.intensity = 0.95;
          this._set(BEAT.AMBER_DISTANT);
        }
        break;
      }

      case BEAT.AMBER_DISTANT: {
        const d = Math.hypot(this.world.amber.x - player.x, this.world.amber.y - player.y);
        if (d < 1.3 && !this.amberTaken) return { prompt: 'Take the light' };
        break;
      }
    }

    // Contextual interaction prompt — appears only when relevant (Law 3)
    if (this.beat === BEAT.SWITCH_VISIBLE && !this.switchOn) {
      const s = this.world.switchLight;
      if (Math.hypot(s.x - player.x, s.y - player.y) < 1.6) return { prompt: 'Interact' };
    }
    return null;
  }

  interact(player) {
    const s = this.world.switchLight;
    if (!this.switchOn && this.beat === BEAT.SWITCH_VISIBLE &&
        Math.hypot(s.x - player.x, s.y - player.y) < 1.6) {
      this.switchOn = true;
      this.timer = 0;
      this._set(BEAT.PRESSED);
      return 'switch';
    }
    const a = this.world.amber;
    if (a.on && !this.amberTaken && Math.hypot(a.x - player.x, a.y - player.y) < 1.3) {
      this.amberTaken = true;
      a.carried = true;
      this._set(BEAT.AMBER_CARRIED);
      return 'amber';
    }
    return null;
  }
}
