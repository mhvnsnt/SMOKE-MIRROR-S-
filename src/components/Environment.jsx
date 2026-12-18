import React, { useMemo, useRef, useEffect } from 'react';
import { Box, Cylinder, MeshReflectorMaterial } from '@react-three/drei';
import * as THREE from 'three';
import paletteData from '../../data/palette.json';
import { GeneratedCluster } from './Generated.jsx';
import look from '../../data/look-spec.json';
import { AimedSpot } from '../look/AimedSpot.jsx';
import { CorridorSets, ChamberAtmosphere } from '../look/Sets.jsx';

const AMBIENT_DEEP_BLUE = paletteData.opening_palette.tokens["Ambient.DeepBlue"].hex;   // #081052
const ROYAL_BLUE       = paletteData.opening_palette.tokens["Ambient.RoyalBlue"].hex;   // #4000FF — Act I identity
const WARM_AMBER       = paletteData.opening_palette.tokens["Warm.Amber"].hex;          // #FF8A00

// Surface greys are NOT a specified palette value and stay as authored. The
// palette governs LIGHT — ambient, fixtures, the switch, the threshold — which
// is what tints these surfaces at runtime.

// AimedSpot moved to src/look/AimedSpot.jsx (shared with the look sets).

// Brutalist Environment matching 30x30 collision bounds and 6x6 central obstruction
export function Environment({ isActivated, flickerState, wakeAt }) {
  const materials = useMemo(() => ({
    concrete: new THREE.MeshStandardMaterial({ color: '#1a1a1a', roughness: 0.9, metalness: 0.1, envMapIntensity: 0.25 }),
    darkConcrete: new THREE.MeshStandardMaterial({ color: '#111', roughness: 0.95, metalness: 0.2, envMapIntensity: 0.2 }),
    metal: new THREE.MeshStandardMaterial({ color: '#222', roughness: 0.4, metalness: 0.8 }),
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
      
      {/* The corridor is WALKABLE, not a backdrop. Since 2026-12-18 it is the
          promo's plates built as one axis (src/look/Sets.jsx): fixture corridor,
          rings hall, lattice, threshold. The old side blocks and pipes were the
          placeholder this replaces; the floor slab under it is unchanged. */}
      <group position={[0, 0, -20]}>
        <Box args={[40, 2, 90]} position={[0, -1.05, -35]} material={materials.darkConcrete} />
      </group>
      <CorridorSets awake={isActivated} wakeAt={wakeAt} />
      <ChamberAtmosphere awake={isActivated} />

      {/* THE CHROME CLUSTER — generated, not placed.
          This used to be eleven hand-tuned boxes reproducing the primary
          target plate. It is now one output of the shape grammar in
          data/substrate/shape-language.json: a seed plus the moves
          mass / asymmetry / intersection / suspension / controlled_randomness,
          accepted only if it passes the plane-opposition, negative-space and
          collision gates. Change the seed and you get a different cluster that
          is still on-model; that is the test that the rule was absorbed rather
          than the screenshot preserved. */}
      {/* Placement (position and scale) comes from data/look-spec.json; the
          derived shape itself is untouched. */}
      <GeneratedCluster position={look.shapes.cluster_placement.position} scale={look.shapes.cluster_placement.scale} />

      {/* Skylight above the cluster — the cold shaft in the reference */}
      <Box args={[7, 0.12, 5]} position={[0, 9.94, -8]}>
        <meshStandardMaterial color={ROYAL_BLUE} emissive={ROYAL_BLUE} emissiveIntensity={2.0} toneMapped={false} />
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
        </>
      )}

      {/* The amber doorway that stood at z=-80 is now the Threshold set at z=-95 (src/look/Sets.jsx). */}
    </group>
  );
}
