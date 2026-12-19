import React, { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { MeshReflectorMaterial, Environment as DreiEnvironment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { T } from './tokens.js';
import { simTime } from './time.js';
import { LightShaft, SmokeSheet, Dust, GlowCard } from './Volumetric.jsx';
import { AimedSpot } from './AimedSpot.jsx';

// THE SETS — the promo's seven plates, built as one walkable axis.
//
//   chamber (z 15..-15)     07 chrome cluster + 04 cold volume / warm shaft
//   A  z -17.5..-40         03 amber runs into cold depth + 01 amber flanks
//   B  z -40..-60           02 chrome rings, dual temperature
//   C  z -60..-75           05 lattice, split temperature
//   D  z -75..-94           06 threshold: amber door at the end of a cold axis
//
// Collision is NOT derived from any of this (Law: collision never derives from
// visibility). The walkable volume lives in Act0.jsx and is unchanged except
// for its documented extents; nothing here intrudes below 2.4 m inside it.

// Walls are never pure black. Up against one (walk test, round 2: frames of
// a wall at arm's length read as a flat black screen) you see dark blue,
// mottled concrete, the way the plates' walls hold the cold. A faint void-blue
// glow through a low-frequency noise map, made once and shared.
let concreteMap = null;
function getConcreteMap() {
  if (concreteMap) return concreteMap;
  const N = 128, data = new Uint8Array(N * N * 4);
  const hash = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
  const smooth = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi % 16, yi % 16), b = hash((xi + 1) % 16, yi % 16), c = hash(xi % 16, (yi + 1) % 16), d = hash((xi + 1) % 16, (yi + 1) % 16);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const n = 0.55 * smooth(x / 8, y / 8) + 0.3 * smooth(x / 4, y / 4) + 0.15 * smooth(x / 2, y / 2);
    const v = Math.round(255 * Math.min(1, 0.25 + n * 0.9));
    data.set([v, v, v, 255], (y * N + x) * 4);
  }
  concreteMap = new THREE.DataTexture(data, N, N);
  concreteMap.wrapS = concreteMap.wrapT = THREE.RepeatWrapping;
  concreteMap.needsUpdate = true;
  return concreteMap;
}
export function concrete(color, roughness, glow, envMapIntensity) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.05, envMapIntensity,
    emissive: T.void, emissiveIntensity: glow, emissiveMap: getConcreteMap() });
}

export const M = {
  wall: () => concrete('#16171c', 0.92, 1.4, 0.25),
  wallDark: () => concrete('#0d0e12', 0.95, 1.1, 0.2),
  steel: () => new THREE.MeshStandardMaterial({ color: '#2a2d36', roughness: 0.35, metalness: 0.9, envMapIntensity: 0.9 }),
  chrome: () => new THREE.MeshStandardMaterial({ color: '#c9ccd6', roughness: 0.06, metalness: 1.0, envMapIntensity: 1.6 }),
};

function useMats() {
  return useMemo(() => ({ wall: M.wall(), wallDark: M.wallDark(), steel: M.steel(), chrome: M.chrome() }), []);
}

// Reflections. The chrome has to see both temperatures, so it gets an
// environment made of the same two lights the room is made of: amber strips
// on one side, cold strips on the other, a cold skylight overhead. Rendered
// once (frames=1) — a static probe, like a captured reflection in Unreal.
export function LookReflections() {
  // What the chrome sees. A dark room, not a coloured one: a mirror only reads
  // as chrome when it shows contrast. Up-facing planes catch the violet
  // skylight, planes turned to the blade catch amber, everything else holds
  // the cold dark (plate 07: "planes facing the beam blow out; planes facing
  // away hold the cold").
  return (
    <DreiEnvironment frames={1} resolution={256} background={false}>
      <color attach="background" args={['#05041a']} />
      {/* the room's cold walls: a faint violet band at eye height all round */}
      <Lightformer form="ring" intensity={0.5} color={T.void} position={[0, 1.5, 0]} rotation-x={Math.PI / 2} scale={[18, 18, 1]} />
      {/* skylight: big, bright, violet, straight above */}
      <Lightformer form="rect" intensity={5} color={T.cold_volume} position={[0, 9, 0]} rotation-x={Math.PI / 2} scale={[7, 5, 1]} />
      <Lightformer form="rect" intensity={0.8} color={T.cold_volume} position={[0, 8.5, 0]} rotation-x={Math.PI / 2} scale={[12, 9, 1]} />
      {/* the blade: wide and hot from the left, with a white-gold core */}
      <Lightformer form="rect" intensity={7} color={T.blade} position={[-7, 2.8, 0]} rotation-y={Math.PI / 2} scale={[9, 2.6, 1]} />
      <Lightformer form="rect" intensity={4} color={T.blade_core} position={[-6.9, 2.8, 0]} rotation-y={Math.PI / 2} scale={[4, 0.6, 1]} />
      {/* a broad, dim amber wash low on the blade's side, so faces turned
          part-way to the beam carry a gradient instead of one flat colour */}
      <Lightformer form="rect" intensity={1.2} color={T.blade} position={[-8, 0.5, 2]} rotation-y={Math.PI / 2.4} scale={[14, 3, 1]} />
      {/* behind the viewer: a dim violet wall, so faces turned to the camera
          read as cold chrome, not as black */}
      <Lightformer form="rect" intensity={0.4} color={T.cold_volume} position={[0, 4, 9]} rotation-y={Math.PI} scale={[16, 9, 1]} />
      {/* the second, tighter rake from the right */}
      <Lightformer form="rect" intensity={6} color={T.blade} position={[7, 2.2, 1.5]} rotation-y={-Math.PI / 2} scale={[5, 0.9, 1]} />
      {/* amber stripe on the floor where the blade lands */}
      <Lightformer form="rect" intensity={3} color={T.blade} position={[0, -1.5, 0]} rotation-x={-Math.PI / 2} scale={[12, 1.8, 1]} />
      {/* cold depth behind */}
      <Lightformer form="rect" intensity={0.5} color={T.cold_edge} position={[0, 2, -9]} scale={[10, 4, 1]} />
    </DreiEnvironment>
  );
}

export function WetFloor({ position, size, resolution = 512 }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={position}>
      <planeGeometry args={size} />
      <MeshReflectorMaterial
        blur={[220, 60]} resolution={resolution} mixBlur={0.9} mixStrength={28} roughness={0.6}
        depthScale={1.0} minDepthThreshold={0.35} maxDepthThreshold={1.25}
        color="#0b0c11" metalness={0.6} mirror={0.55} envMapIntensity={0.15}
      />
    </mesh>
  );
}

// ---------------------------------------------------------------- A
// Amber fixtures run down both ceiling edges toward a cold end; side
// openings spill amber in from rooms you cannot see. After the switch the
// fixtures wake one by one, away from the player.
function FixtureCorridor({ awake, wakeAt }) {
  const mats = useMats();
  const fixtures = useRef();
  const Z0 = -17.5, Z1 = -40;
  const fixtureZ = useMemo(() => { const a = []; for (let z = -19; z > -39.5; z -= 2.5) a.push(z); return a; }, []);
  const openings = [-24, -33];

  // Basic, not Standard: instance colour multiplies the base colour, never the
  // emissive, so the per-fixture wake is carried in an HDR instance colour.
  const fixMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  useEffect(() => {
    const m = fixtures.current; if (!m) return;
    let i = 0;
    for (const side of [-1, 1]) for (const z of fixtureZ) {
      dummy.position.set(side * 4.9, 5.85, z); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix);
      m.setColorAt(i, new THREE.Color(0, 0, 0)); i++;
    }
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, []);
  // per-fixture wake: 80 ms apart, nearest first; a flicker as each catches
  useFrame((state) => {
    const m = fixtures.current; if (!m) return;
    const t = simTime(state);
    const c = new THREE.Color(T.blade);
    let i = 0;
    for (let s = 0; s < 2; s++) for (let k = 0; k < fixtureZ.length; k++) {
      let v = 0;
      if (awake) {
        const dt = t - (wakeAt ?? -100) - k * 0.08;
        v = dt <= 0 ? 0 : dt < 0.25 ? (Math.sin(dt * 90) > 0 ? 1 : 0.15) : 1;
      }
      m.setColorAt(i, c.clone().multiplyScalar(v * 5.0)); i++;
    }
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });

  // wall segments with gaps at the openings
  const segs = useMemo(() => {
    const cuts = [Z0, ...openings.flatMap((z) => [z + 1.3, z - 1.3]), Z1];
    const out = [];
    for (let i = 0; i < cuts.length; i += 2) out.push([cuts[i], cuts[i + 1]]);
    return out;
  }, []);

  return (
    <group>
      {[-1, 1].map((side) => (
        <group key={side}>
          {segs.map(([a, b], i) => (
            <mesh key={i} position={[side * 6.1, 3.5, (a + b) / 2]} material={mats.wall}>
              <boxGeometry args={[1, 7, Math.abs(a - b)]} />
            </mesh>
          ))}
          {/* lintels over the openings */}
          {openings.map((z) => (
            <mesh key={z} position={[side * 6.1, 5.25, z]} material={mats.wall}><boxGeometry args={[1, 3.5, 2.6]} /></mesh>
          ))}
          {/* the unseen side rooms: amber back walls, a real light inside */}
          {openings.map((z) => (
            <group key={'r' + z}>
              <HotPanel position={[side * 9.6, 2.5, z]} size={[0.2, 5, 4.5]} color={T.blade} far={awake ? 2.6 : 0.35} near={awake ? 0.6 : 0.2} nearDist={1.5} farDist={7} />
              {/* dark slats in front of the panel: up close you see light
                  through structure, as in the lattice plate, not a flat wall */}
              {[-1.3, -0.45, 0.45, 1.3].map((dz) => (
                <mesh key={dz} position={[side * 9.4, 2.5, z + dz]} material={mats.wallDark}><boxGeometry args={[0.12, 5, 0.14]} /></mesh>
              ))}
              <mesh position={[side * 8.1, 2.5, z - 2.35]} material={mats.wallDark}><boxGeometry args={[3, 5, 0.2]} /></mesh>
              <mesh position={[side * 8.1, 2.5, z + 2.35]} material={mats.wallDark}><boxGeometry args={[3, 5, 0.2]} /></mesh>
              <mesh position={[side * 8.1, 5.1, z]} material={mats.wallDark}><boxGeometry args={[3, 0.2, 4.9]} /></mesh>
              {awake && <pointLight color={T.blade} intensity={16} distance={12} decay={1.6} position={[side * 7.4, 2.2, z]} />}
              {awake && (
                <LightShaft from={[side * 8.6, 3.2, z]} to={[side * 2.2, 0.0, z]} box radiusTop={0.7} radiusBottom={1.6} width={1.4} depth={1.7}
                  color={T.blade} strength={0.32} edge={1.2} />
              )}
              <GlowCard position={[side * 3.9, 0.02, z]} size={[4.5, 3.2]} color={T.blade} strength={awake ? 0.3 : 0.06} />
            </group>
          ))}
        </group>
      ))}
      {/* ceiling: vanishes into black */}
      <mesh position={[0, 7.0, (Z0 + Z1) / 2]} material={mats.wallDark}><boxGeometry args={[13, 1, Math.abs(Z1 - Z0)]} /></mesh>
      {/* the fixtures */}
      <instancedMesh ref={fixtures} args={[undefined, undefined, fixtureZ.length * 2]} material={fixMat}>
        <boxGeometry args={[0.5, 0.12, 1.2]} />
      </instancedMesh>
      {/* wall-wash pools under each fixture: what the fixtures throw */}
      {awake && [-1, 1].flatMap((side) => fixtureZ.filter((_, i) => i % 2 === 0).map((z) => (
        <GlowCard key={side + ':' + z} position={[side * 5.59, 4.6, z]} rotation={[0, side < 0 ? Math.PI / 2 : -Math.PI / 2, 0]} size={[1.8, 3.4]} color={T.blade} strength={0.16} />
      )))}
      {awake && <pointLight color={T.blade} intensity={6} distance={14} decay={1.5} position={[0, 5.3, -21]} />}
      {awake && <pointLight color={T.blade} intensity={6} distance={14} decay={1.5} position={[0, 5.3, -36]} />}
      <SmokeSheet position={[0, 2.6, -29]} size={[11, 5.5]} color={T.blade} opacity={awake ? 0.12 : 0.03} />
      <SmokeSheet position={[0, 2.2, -38]} size={[11, 5]} color={T.cold_edge} opacity={awake ? 0.14 : 0.04} />
    </group>
  );
}

// ---------------------------------------------------------------- B
// Interlocking chrome rings, suspended. One flank sees the blade, the other
// the cold. The object emits nothing; it is the light show.
function RingsHall({ awake }) {
  const mats = useMats();
  const rings = useRef();
  useFrame((state) => {
    const t = simTime(state);
    if (rings.current) {
      rings.current.children.forEach((r, i) => {
        r.rotation.x = 0.6 + i * 0.9 + Math.sin(t * 0.15 + i) * 0.25;
        r.rotation.y = t * (0.08 + i * 0.03);
      });
    }
  });
  return (
    <group>
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * 9.5, 6, -50]} material={mats.wallDark}><boxGeometry args={[1, 12, 20]} /></mesh>
          <mesh position={[side * 7.8, 6, -40.2]} material={mats.wall}><boxGeometry args={[2.4, 12, 0.6]} /></mesh>
          <mesh position={[side * 7.8, 6, -59.8]} material={mats.wall}><boxGeometry args={[2.4, 12, 0.6]} /></mesh>
        </group>
      ))}
      <mesh position={[0, 12.5, -50]} material={mats.wallDark}><boxGeometry args={[20, 1, 20]} /></mesh>
      {/* slit sources in the side walls: amber left, cold right */}
      <mesh position={[-8.95, 4.6, -50]}><boxGeometry args={[0.1, 0.35, 9]} /><meshStandardMaterial color="#000" emissive={T.blade} emissiveIntensity={awake ? 4 : 0.2} toneMapped={false} /></mesh>
      <mesh position={[8.95, 4.6, -50]}><boxGeometry args={[0.1, 0.35, 9]} /><meshStandardMaterial color="#000" emissive={T.cold_edge} emissiveIntensity={awake ? 3.5 : 0.2} toneMapped={false} /></mesh>
      {/* the exit into the lattice: lit jambs, warm left and cold right, so
          the far end of the hall never reads as a black wall (walk test,
          round 2: the turn from the amber slit to the exit went to black) */}
      <mesh position={[-6.55, 4, -59.45]}><boxGeometry args={[0.12, 8, 0.12]} /><meshStandardMaterial color="#000" emissive={T.blade} emissiveIntensity={awake ? 3 : 0.25} toneMapped={false} /></mesh>
      <mesh position={[6.55, 4, -59.45]}><boxGeometry args={[0.12, 8, 0.12]} /><meshStandardMaterial color="#000" emissive={T.cold_edge} emissiveIntensity={awake ? 3 : 0.25} toneMapped={false} /></mesh>
      <pointLight color={T.cold_edge} intensity={awake ? 9 : 2} distance={9} decay={1.5} position={[5.2, 3, -58.2]} />
      <pointLight color={T.blade} intensity={awake ? 8 : 2} distance={9} decay={1.5} position={[-5.2, 3, -58.2]} />
      <GlowCard position={[6.2, 4, -59.45]} rotation={[0, 0, 0]} size={[1.4, 7]} color={T.cold_edge} strength={0.14} />
      <GlowCard position={[-6.2, 4, -59.45]} rotation={[0, 0, 0]} size={[1.4, 7]} color={T.blade} strength={0.14} />
      <group ref={rings} position={[0, 4.6, -50]}>
        {[[2.1, 0.13], [1.7, 0.11], [1.3, 0.1]].map(([r, tube], i) => (
          <mesh key={i} material={mats.chrome}><torusGeometry args={[r, tube, 32, 160]} /></mesh>
        ))}
      </group>
      {awake && (
        <>
          <AimedSpot color={T.blade} intensity={140} distance={22} angle={0.42} penumbra={0.7} decay={1.4} position={[-8.4, 4.8, -50]} aim={[0, 4.6, -50]} />
          <pointLight color={T.blade} intensity={10} distance={10} decay={1.5} position={[-5, 4.6, -50]} />
          <pointLight color={T.cold_edge} intensity={12} distance={11} decay={1.5} position={[5, 4.6, -50]} />
          <pointLight color={T.cold_volume} intensity={8} distance={16} decay={1.4} position={[0, 10, -50]} />
          <LightShaft from={[-8.8, 4.6, -50]} to={[1.5, 4.0, -50]} box radiusTop={0.25} radiusBottom={1.2} width={1.0} depth={8} color={T.blade} strength={0.18} />
          <LightShaft from={[8.8, 4.6, -50]} to={[-1.5, 4.0, -50]} box radiusTop={0.25} radiusBottom={1.2} width={1.0} depth={8} color={T.cold_edge} strength={0.14} />
          <Dust center={[0, 4.4, -50]} extent={[10, 3, 8]} count={260} color={T.blade_core} opacity={0.55} seed={3} />
        </>
      )}
      <SmokeSheet position={[0, 4.5, -46]} size={[18, 9]} color={T.cold_volume} opacity={awake ? 0.12 : 0.03} />
      <SmokeSheet position={[0, 4.0, -55]} size={[18, 9]} color={T.blade} opacity={awake ? 0.08 : 0.02} />
    </group>
  );
}

// ---------------------------------------------------------------- C
// Scaffold lattice, split by temperature: warm on the left, cold on the right.
function Lattice({ awake }) {
  const mats = useMats();
  const ref = useRef();
  const beams = useMemo(() => {
    const out = []; // [x,y,z, sx,sy,sz]
    for (const side of [-1, 1]) {
      for (let z = -61; z >= -74; z -= 2.6) {
        for (const x of [6.2, 8.6, 11]) out.push([side * x, 7, z, 0.18, 14, 0.18]);
      }
      for (let y = 2.4; y <= 13; y += 2.1) {
        for (const x of [6.2, 8.6, 11]) out.push([side * x, y, -67.5, 0.12, 0.12, 14]);
        out.push([side * 8.6, y, -61, 4.8, 0.1, 0.1]);
        out.push([side * 8.6, y, -74, 4.8, 0.1, 0.1]);
      }
    }
    for (let z = -61; z >= -74; z -= 1.3) out.push([0, 8.5 + Math.sin(z) * 0.4, z, 22, 0.1, 0.1]);
    for (const x of [-4, -1.5, 1.5, 4]) out.push([x, 9.4, -67.5, 0.1, 0.1, 14]);
    return out;
  }, []);
  useEffect(() => {
    const m = ref.current; if (!m) return; const d = new THREE.Object3D();
    beams.forEach((b, i) => { d.position.set(b[0], b[1], b[2]); d.scale.set(b[3], b[4], b[5]); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
    m.instanceMatrix.needsUpdate = true;
  }, [beams]);
  return (
    <group>
      <instancedMesh ref={ref} args={[undefined, undefined, beams.length]} material={mats.steel}><boxGeometry args={[1, 1, 1]} /></instancedMesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 13, 7, -67.5]} material={mats.wallDark}><boxGeometry args={[1, 14, 15]} /></mesh>
      ))}
      <mesh position={[0, 14.5, -67.5]} material={mats.wallDark}><boxGeometry args={[27, 1, 15]} /></mesh>
      {/* the two temperatures live behind the lattice so it reads as silhouette + rim */}
      <mesh position={[-12.4, 6, -67.5]}><boxGeometry args={[0.1, 9, 12]} /><meshStandardMaterial color="#000" emissive={T.blade} emissiveIntensity={awake ? 1.6 : 0.1} toneMapped={false} /></mesh>
      <mesh position={[12.4, 6, -67.5]}><boxGeometry args={[0.1, 9, 12]} /><meshStandardMaterial color="#000" emissive={T.cold_edge} emissiveIntensity={awake ? 1.4 : 0.1} toneMapped={false} /></mesh>
      {awake && (
        <>
          <pointLight color={T.blade} intensity={22} distance={16} decay={1.4} position={[-9.5, 5, -67.5]} />
          <pointLight color={T.cold_edge} intensity={20} distance={16} decay={1.4} position={[9.5, 5, -67.5]} />
          <pointLight color={T.cold_volume} intensity={6} distance={14} decay={1.4} position={[0, 12, -67.5]} />
          <LightShaft from={[0, 14, -67.5]} to={[0, 0, -67.5]} radiusTop={1.2} radiusBottom={3.6} color={T.cold_volume} strength={0.22} />
        </>
      )}
      <SmokeSheet position={[-4.5, 4, -67.5]} rotation={[0, Math.PI / 2, 0]} size={[14, 8]} color={T.blade} opacity={awake ? 0.12 : 0.02} />
      <SmokeSheet position={[4.5, 4, -67.5]} rotation={[0, Math.PI / 2, 0]} size={[14, 8]} color={T.cold_edge} opacity={awake ? 0.12 : 0.02} />
    </group>
  );
}

// ---------------------------------------------------------------- D
// The threshold: a door far larger than the player, burning amber at the end
// of a cold blue axis. Walkable up to z = -94; the door plane is beyond it.
// A light panel that eases off as the viewer walks up to it. From across a
// room it reads as a hot source; at arm's length it must not fill the frame
// with one clipped colour (walk test, round 2). `far` is its strength seen
// from `farDist` or more, `near` its strength at `nearDist` or less.
// Distance is to the panel's nearest point, not its centre: a 16 m tall panel
// is at arm's length when you stand at its foot (walk test, round 3).
function HotPanel({ position, size, color, far, near, nearDist = 2, farDist = 10, glow = 1 }) {
  const mat = useRef();
  const box = useMemo(() => new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(...position), new THREE.Vector3(...size)), [position, size]);
  useFrame(({ camera }) => {
    const k = THREE.MathUtils.smoothstep(box.distanceToPoint(camera.position), nearDist, farDist);
    if (mat.current) mat.current.emissiveIntensity = glow * (near + (far - near) * k);
  });
  return (
    <mesh position={position}><boxGeometry args={size} />
      <meshStandardMaterial ref={mat} color="#000" emissive={color} emissiveIntensity={glow * far} toneMapped={false} /></mesh>
  );
}

// The burn behind the door. From down the axis it is the brightest thing in
// the game; walked up to, it must not fill the frame with clipped white (walk
// test, round 2). Its strength eases off as the viewer closes in, so up close
// you see the hot core against a dimmer orange, not a flat blown frame.
function Burn({ glow }) {
  return (
    <>
      <HotPanel position={[0, 7.5, -97]} size={[6, 16, 0.2]} color={T.blade} far={4.5} near={0.3} nearDist={2} farDist={14} glow={glow} />
      <HotPanel position={[0, 7.5, -96.8]} size={[2.2, 13, 0.2]} color={T.blade_core} far={4} near={0.45} nearDist={2} farDist={14} glow={glow} />
    </>
  );
}

function Threshold({ awake }) {
  const mats = useMats();
  const glow = awake ? 1 : 0.12;
  return (
    <group>
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * 6.3, 10, -84.5]} material={mats.wall}><boxGeometry args={[1, 20, 19]} /></mesh>
          {/* cold neon edges running up the walls */}
          {[-78, -83, -88].map((z) => (
            <mesh key={z} position={[side * 5.75, 8, z]}><boxGeometry args={[0.06, 16, 0.12]} /><meshStandardMaterial color="#000" emissive={T.cold_edge} emissiveIntensity={3 * glow} toneMapped={false} /></mesh>
          ))}
          {/* coils at the base, as in the plate */}
          {[-80, -86].map((z) => (
            <mesh key={'c' + z} position={[side * 5.2, 0.55, z]} rotation={[0, 0, Math.PI / 2]} material={mats.steel}><torusGeometry args={[0.5, 0.18, 12, 32]} /></mesh>
          ))}
        </group>
      ))}
      <mesh position={[0, 20.5, -84.5]} material={mats.wallDark}><boxGeometry args={[13.6, 1, 19]} /></mesh>
      {/* the wall the door is cut into */}
      <mesh position={[-4.6, 10, -94.5]} material={mats.wall}><boxGeometry args={[5, 20, 1]} /></mesh>
      <mesh position={[4.6, 10, -94.5]} material={mats.wall}><boxGeometry args={[5, 20, 1]} /></mesh>
      <mesh position={[0, 17.5, -94.5]} material={mats.wall}><boxGeometry args={[4.2, 5, 1]} /></mesh>
      {/* the burn beyond the door */}
      <Burn glow={glow} />
      {awake && (
        <>
          <AimedSpot color={T.blade} intensity={260} distance={40} angle={0.5} penumbra={0.8} decay={1.2} position={[0, 7, -95.5]} aim={[0, 0, -78]} />
          <pointLight color={T.cold_edge} intensity={10} distance={18} decay={1.4} position={[0, 12, -82]} />
          <LightShaft from={[0, 8, -95]} to={[0, 0.5, -80]} box radiusTop={1.0} radiusBottom={1.6} width={4} depth={7} color={T.blade} strength={0.13} edge={1.1} />
          <Dust center={[0, 3, -88]} extent={[5, 6, 10]} count={240} color={T.blade_core} opacity={0.6} seed={7} />
        </>
      )}
      <GlowCard position={[0, 0.03, -88]} size={[6, 14]} color={T.blade} strength={0.7 * glow} />
      <SmokeSheet position={[0, 6, -90]} size={[11, 14]} color={T.blade} opacity={awake ? 0.16 : 0.03} />
      <SmokeSheet position={[0, 5, -80]} size={[11, 12]} color={T.cold_edge} opacity={awake ? 0.1 : 0.02} />
    </group>
  );
}

// ---------------------------------------------------------------- chamber
// 07 + 04: the cluster under a cold skylight, cut by the amber blade. The
// geometry and the two key lights already exist in Environment.jsx; this adds
// the light you can see in the air.
export function ChamberAtmosphere({ awake }) {
  return (
    <group>
      <LightShaft from={[0, 9.9, -8]} to={[0, 0, -8]} radiusTop={2.6} radiusBottom={4.2} color={T.cold_volume} strength={awake ? 0.22 : 0.14} />
      <LightShaft from={[-13.5, 3.6, -6.0]} to={[4, 2.6, -9]} box radiusTop={0.5} radiusBottom={1.2} width={1.0} depth={0.9} color={T.blade} strength={0.6} edge={1.7} fadeStart={0.4} />
      {/* the blade lands on the cluster: its near planes blow out amber */}
      <pointLight color={T.blade} intensity={awake ? 14 : 6} distance={7} decay={1.6} position={[-3.2, 2.9, -7.0]} />
      <pointLight color={T.cold_volume} intensity={awake ? 16 : 8} distance={12} decay={1.4} position={[1.5, 7.5, -9]} />
      <LightShaft from={[12.5, 2.6, -3.5]} to={[-2, 3.2, -9]} box radiusTop={0.35} radiusBottom={0.8} width={0.8} depth={0.6} color={T.blade} strength={0.4} edge={1.2} fadeStart={0.4} />
      <GlowCard position={[-2.5, 0.02, -7.6]} size={[9, 1.8]} rotation={[-Math.PI / 2, 0, -0.17]} color={T.blade} strength={0.55} />
      <Dust center={[-5, 3.1, -7.2]} extent={[10, 1.6, 1.6]} count={220} color={T.blade_core} opacity={0.75} seed={1} />
      <Dust center={[0, 4.5, -8]} extent={[5, 8, 5]} count={160} color={T.cold_edge} opacity={0.35} seed={2} />
      <SmokeSheet position={[0, 4, -2]} size={[26, 9]} color={T.cold_volume} opacity={0.12} />
      <SmokeSheet position={[0, 3, -12]} size={[26, 8]} color={T.cold_volume} opacity={0.1} />
    </group>
  );
}

export function CorridorSets({ awake, wakeAt }) {
  return (
    <group>
      <WetFloor position={[0, 0.001, -56]} size={[28, 80]} resolution={512} />
      <FixtureCorridor awake={awake} wakeAt={wakeAt} />
      <RingsHall awake={awake} />
      <Lattice awake={awake} />
      <Threshold awake={awake} />
      {/* the far end of every axis is cold */}
      {awake && <pointLight color={T.cold_edge} intensity={8} distance={16} decay={1.5} position={[0, 4, -42]} />}
    </group>
  );
}
