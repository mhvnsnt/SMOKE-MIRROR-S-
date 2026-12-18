import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { look } from './tokens.js';
import { simTime } from './time.js';

// THE ATTRACT LOOP — the promo, played by the engine.
//
// Shots come from data/look-spec.json -> cinematic.shots (the Unreal level
// builder reads the same list). Each shot is a slow dolly with an eased look;
// shots hard-cut into each other like the promo. No input, no HUD.
const shots = look.cinematic.shots;
export const LOOP_SECONDS = shots.reduce((a, s) => a + s.d, 0);

export function shotAt(t) {
  let u = ((t % LOOP_SECONDS) + LOOP_SECONDS) % LOOP_SECONDS;
  for (let i = 0; i < shots.length; i++) {
    if (u < shots[i].d) return { i, shot: shots[i], k: u / shots[i].d };
    u -= shots[i].d;
  }
  return { i: 0, shot: shots[0], k: 0 };
}

const ease = (k) => k * k * (3 - 2 * k);
const a = new THREE.Vector3(), b = new THREE.Vector3(), la = new THREE.Vector3(), lb = new THREE.Vector3();

export function CinematicCamera({ only }) {
  const { camera } = useThree();
  useFrame((state) => {
    const t = simTime(state);
    let s, k;
    if (only != null) {
      s = shots[only] || shots[0];
      k = Math.min(1, (t % s.d) / s.d);
    } else ({ shot: s, k } = shotAt(t));
    const e = ease(k);
    camera.position.copy(a.fromArray(s.from).lerp(b.fromArray(s.to), e));
    camera.lookAt(la.fromArray(s.look_from).lerp(lb.fromArray(s.look_to), e));
    if (camera.fov !== look.camera.fov) { camera.fov = look.camera.fov; camera.updateProjectionMatrix(); }
  }, -1);
  return null;
}
