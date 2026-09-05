import React, { useMemo } from 'react';
import { Box, Cylinder } from '@react-three/drei';
import * as THREE from 'three';
import paletteData from '../../data/palette.json';

const AMBIENT_DEEP_BLUE = paletteData.opening_palette.tokens["Ambient.DeepBlue"].hex;   // #081052
const ROYAL_BLUE       = paletteData.opening_palette.tokens["Ambient.RoyalBlue"].hex;   // #4000FF — Act I identity
const WARM_AMBER       = paletteData.opening_palette.tokens["Warm.Amber"].hex;          // #FF8A00

// Surface greys are NOT a specified palette value and stay as authored. The
// palette governs LIGHT — ambient, fixtures, the switch, the threshold — which
// is what tints these surfaces at runtime.

// Brutalist Environment matching 30x30 collision bounds and 6x6 central obstruction
export function Environment({ isActivated, flickerState }) {
  const materials = useMemo(() => ({
    concrete: new THREE.MeshStandardMaterial({ color: '#1a1a1a', roughness: 0.9, metalness: 0.1 }),
    darkConcrete: new THREE.MeshStandardMaterial({ color: '#111', roughness: 0.95, metalness: 0.2 }),
    metal: new THREE.MeshStandardMaterial({ color: '#222', roughness: 0.4, metalness: 0.8 }),
  }), []);

  return (
    <group>
      {/* Floor - 30x30 */}
      <Box args={[30, 0.1, 30]} position={[0, -0.05, 0]} material={materials.concrete} />
      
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

      {/* Central Pillar / Obstruction (matches 6x6 bounds at z=-8) */}
      {/* Bounds are nextPos.x > -3 && nextPos.x < 3 && nextPos.z < -5 && nextPos.z > -11 */}
      <Box args={[6, 10, 6]} position={[0, 5, -8]} material={materials.concrete} />
      {/* Industrial details on the pillar */}
      <Box args={[6.2, 0.5, 6.2]} position={[0, 1, -8]} material={materials.metal} />
      <Box args={[6.2, 0.5, 6.2]} position={[0, 9, -8]} material={materials.metal} />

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
