import React, { useMemo, useRef, useEffect } from 'react';
import { Box, Cylinder, MeshReflectorMaterial } from '@react-three/drei';
import * as THREE from 'three';
import paletteData from '../../data/palette.json';

const AMBIENT_DEEP_BLUE = paletteData.opening_palette.tokens["Ambient.DeepBlue"].hex;   // #081052
const ROYAL_BLUE       = paletteData.opening_palette.tokens["Ambient.RoyalBlue"].hex;   // #4000FF — Act I identity
const WARM_AMBER       = paletteData.opening_palette.tokens["Warm.Amber"].hex;          // #FF8A00

// Surface greys are NOT a specified palette value and stay as authored. The
// palette governs LIGHT — ambient, fixtures, the switch, the threshold — which
// is what tints these surfaces at runtime.

// A spotlight that actually points where you tell it. `target-position` does
// nothing in r3f — the default target sits at the world origin and is never
// added to the scene, so every "aimed" light silently aims at 0,0,0. This
// mounts a real target object and binds it.
function AimedSpot({ position, aim, ...props }) {
  const light = useRef();
  const target = useRef();
  useEffect(() => {
    if (light.current && target.current) {
      light.current.target = target.current;
      target.current.updateMatrixWorld();
    }
  });
  return (
    <>
      <spotLight ref={light} position={position} {...props} />
      <object3D ref={target} position={aim} />
    </>
  );
}

// Brutalist Environment matching 30x30 collision bounds and 6x6 central obstruction
export function Environment({ isActivated, flickerState }) {
  const materials = useMemo(() => ({
    concrete: new THREE.MeshStandardMaterial({ color: '#1a1a1a', roughness: 0.9, metalness: 0.1 }),
    darkConcrete: new THREE.MeshStandardMaterial({ color: '#111', roughness: 0.95, metalness: 0.2 }),
    metal: new THREE.MeshStandardMaterial({ color: '#222', roughness: 0.4, metalness: 0.8 }),
    // Chrome: metalness 1, roughness ~0 — the "blade" surface. Near-black
    // unlit; catches a beam hard and throws it. Matte scatters, chrome
    // deflects — the two optical profiles the whole look rests on.
    chrome: new THREE.MeshStandardMaterial({ color: '#2a2d36', roughness: 0.06, metalness: 1.0 }),
  }), []);

  return (
    <group>
      {/* Floor. Reflective rather than flat matte: in the reference the floor
          is the second light source — it carries the amber streak back across
          the room and is most of why the space reads as deep. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[30, 30]} />
        <MeshReflectorMaterial
          blur={[300, 90]} resolution={1024} mixBlur={1}
          mixStrength={22} roughness={0.75} depthScale={1.1}
          minDepthThreshold={0.4} maxDepthThreshold={1.3}
          color="#0e0f13" metalness={0.55} mirror={0.35}
        />
      </mesh>
      
      {/* Ceiling - 30x30 */}
      <Box args={[30, 0.1, 30]} position={[0, 10, 0]} material={materials.darkConcrete} />

      {/* Outer Walls */}
      {/* Back Wall */}
      <Box args={[30, 10, 2]} position={[0, 5, 16]} material={materials.darkConcrete} />
      {/* Left Wall */}
      <Box args={[2, 10, 30]} position={[-16, 5, 0]} material={materials.concrete} />
      {/* Right Wall */}
      <Box args={[2, 10, 30]} position={[16, 5, 0]} material={materials.concrete} />
      
      {/* Front Wall (where the light comes from). Let's make an opening in it, but collision blocks going through */}
      <Box args={[10, 10, 2]} position={[-10, 5, -16]} material={materials.concrete} />
      <Box args={[10, 10, 2]} position={[10, 5, -16]} material={materials.concrete} />
      <Box args={[10, 4, 2]} position={[0, 8, -16]} material={materials.concrete} />
      
      {/* The corridor is WALKABLE, not a backdrop. The player passes through the
          doorway and can reach the amber threshold at z=-80. */}
      <group position={[0, 0, -20]}>
        {/* Extended: the corridor floor used to start at z=-20 while the chamber
            floor ended at z=-15, leaving a 5-unit hole once the doorway became
            walkable. */}
        <Box args={[40, 2, 90]} position={[0, -1.05, -35]} material={materials.darkConcrete} />
        {[-1, 1].map((side) => (
          <group key={side}>
            <Box args={[4, 30, 10]} position={[side * 8, 15, -10]} material={materials.concrete} />
            <Box args={[6, 30, 10]} position={[side * 12, 15, -30]} material={materials.concrete} />
            <Box args={[8, 30, 20]} position={[side * 16, 15, -60]} material={materials.darkConcrete} />
          </group>
        ))}
        {/* Machinery / Pipes stretching down the corridor */}
        <Cylinder args={[0.5, 0.5, 80]} position={[-6, 18, -40]} rotation={[Math.PI / 2, 0, 0]} material={materials.metal} />
        <Cylinder args={[0.3, 0.3, 80]} position={[-7, 17.5, -40]} rotation={[Math.PI / 2, 0, 0]} material={materials.metal} />
        <Cylinder args={[0.8, 0.8, 40]} position={[6, 0, -30]} material={materials.metal} />
      </group>

      {/* THE CHROME CLUSTER — the reference image's centrepiece. Intersecting
          angular slabs, not a box. Planes facing the amber beam glow; planes
          facing away hold the cold blue. That opposition across one object is
          the entire chiaroscuro. Footprint stays inside the collision bound. */}
      <group position={[0, 0, -8]}>
        {/* Core mass, kept so the silhouette still reads as solid */}
        <Box args={[1.6, 7.5, 1.6]} position={[0.2, 3.75, 0]} material={materials.chrome} />

        {/* Leaning slabs — the crossed 'A' forms in the reference */}
        <Box args={[0.55, 9.5, 2.4]} position={[-2.0, 4.4, 0.3]} rotation={[0, 0.35, 0.30]} material={materials.chrome} />
        <Box args={[0.55, 9.5, 2.4]} position={[ 2.1, 4.4, -0.2]} rotation={[0, -0.28, -0.34]} material={materials.chrome} />
        <Box args={[0.45, 8.0, 1.8]} position={[-0.9, 3.9, -1.6]} rotation={[0.12, 0.9, 0.16]} material={materials.chrome} />
        <Box args={[0.45, 7.0, 1.6]} position={[ 1.2, 3.4, 1.5]} rotation={[-0.1, -0.7, -0.2]} material={materials.chrome} />

        {/* Horizontal blades cutting the verticals */}
        <Box args={[5.6, 0.4, 0.9]} position={[0, 5.6, 0.2]} rotation={[0, 0.18, -0.10]} material={materials.chrome} />
        <Box args={[4.4, 0.35, 0.8]} position={[0.1, 3.1, -0.6]} rotation={[0, -0.3, 0.13]} material={materials.chrome} />

        {/* Suspended shards — the floating fragments overhead */}
        <Box args={[1.5, 0.12, 0.9]} position={[-1.5, 7.9, 0.9]} rotation={[0.5, 0.4, -0.35]} material={materials.chrome} />
        <Box args={[1.1, 0.12, 0.7]} position={[ 1.9, 8.6, -0.7]} rotation={[-0.4, -0.2, 0.5]} material={materials.chrome} />
        <Box args={[0.9, 0.12, 0.6]} position={[ 0.4, 9.3, 1.3]} rotation={[0.25, 0.8, 0.2]} material={materials.chrome} />
      </group>

      {/* Skylight above the cluster — the cold shaft in the reference */}
      <Box args={[7, 0.12, 5]} position={[0, 9.94, -8]}>
        <meshStandardMaterial color={ROYAL_BLUE} emissive={ROYAL_BLUE} emissiveIntensity={0.9} toneMapped={false} />
      </Box>
      <AimedSpot
        color={ROYAL_BLUE} intensity={95} distance={34} angle={0.62}
        penumbra={0.9} decay={1.3} position={[0, 9.6, -8]} aim={[0, 0, -8]}
      />

      {/* THE AMBER BLADE — a hard horizontal shaft raking across the cluster.
          Warm focus against cold atmosphere; it exists before the switch
          because the room has to be readable enough to cross. */}
      <AimedSpot
        color={WARM_AMBER} intensity={170} distance={46} angle={0.22}
        penumbra={0.45} decay={1.0} position={[-13.5, 3.6, -6.0]} aim={[4, 2.6, -9]}
      />
      {/* A second, tighter rake from the opposite side so both flanks of the
          cluster catch warmth — the reference is lit from two directions. */}
      <AimedSpot
        color={WARM_AMBER} intensity={85} distance={40} angle={0.18}
        penumbra={0.5} decay={1.1} position={[12.5, 2.6, -3.5]} aim={[-2, 3.2, -9]}
      />

      {/* Dynamic Lighting */}
      {(isActivated || flickerState >= 2) && (
        <>
          <pointLight color={ROYAL_BLUE} intensity={flickerState === 2 ? 0.1 : 2.5} distance={18} position={[-5, 8, -4]} />
          <pointLight color={ROYAL_BLUE} intensity={flickerState === 2.5 ? 0.2 : 2.5} distance={18} position={[5, 8, -4]} />
          <pointLight color={ROYAL_BLUE} intensity={flickerState === 3 ? 0.3 : 3} distance={24} position={[0, 9, 5]} />
          {/* Fixtures down the corridor, so the revealed space leads somewhere */}
          <pointLight color={ROYAL_BLUE} intensity={2.0} distance={22} position={[0, 8, -26]} />
          <pointLight color={ROYAL_BLUE} intensity={1.8} distance={22} position={[0, 8, -46]} />
          <pointLight color={ROYAL_BLUE} intensity={1.6} distance={24} position={[0, 8, -66]} />
        </>
      )}

      {isActivated && (
        <group position={[0, 4, -80]}> 
           {/* The orange rectangle is now a distant massive doorway/furnace far down the corridor */}
           <Box args={[16, 2, 0.1]} position={[0, 0, 0]}>
             <meshStandardMaterial color={WARM_AMBER} emissive={WARM_AMBER} emissiveIntensity={3} toneMapped={false} />
           </Box>
           <Box args={[1, 12, 0.1]} position={[-7.5, -7, 0]}>
             <meshStandardMaterial color={WARM_AMBER} emissive={WARM_AMBER} emissiveIntensity={3} toneMapped={false} />
           </Box>
           <Box args={[1, 12, 0.1]} position={[7.5, -7, 0]}>
             <meshStandardMaterial color={WARM_AMBER} emissive={WARM_AMBER} emissiveIntensity={3} toneMapped={false} />
           </Box>
           
           {/* Light casting from the doorway all the way down the corridor into the room */}
           <pointLight color={WARM_AMBER} intensity={25} distance={100} decay={1.2} position={[0, 0, 5]} />
           <spotLight color={WARM_AMBER} intensity={40} distance={120} angle={0.4} penumbra={0.8} position={[0, 0, 2]}  />
        </group>
      )}
    </group>
  );
}
