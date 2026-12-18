import React, { useMemo } from 'react';
import * as THREE from 'three';

import * as S from '../substrate/index.js';
import palette from '../../data/palette.json';
import paletteDerived from '../../data/palette-derived.json';
import materialModel from '../../data/substrate/material-model.json';
import shapeLanguage from '../../data/substrate/shape-language.json';

// The browser is a REFERENCE SURFACE, not the authority (D-engine-authority).
// This adapter is deliberately thin: it receives canonical numbers from the
// substrate and turns them into Three objects. It knows nothing about colour
// kinds, material conditions, geometry forms or shape moves, which is why a
// future agent can add any of those without touching this file.

let loaded = false;
function ensureLoaded() {
  if (loaded) return;
  S.loadSubstrate({ palette, paletteDerived, materialModel });
  loaded = true;
}

const toThreeColor = (c) => (c ? new THREE.Color(c.linear[0], c.linear[1], c.linear[2]) : new THREE.Color(0.5, 0.5, 0.5));

// A metal's base colour IS its reflectance. The material model carries both a
// base_color (the tint) and a reflectivity (how much light the surface sends
// back). Rendering base_color alone turned sample.chrome (#2A2D36, reflectivity
// 0.9) into a 3% mirror: black glass, never the plate's chrome. So for metals
// the hue comes from base_color and the strength from reflectivity.
function metalColor(m) {
  const c = toThreeColor(m.base_color);
  if (!((m.metalness ?? 0) > 0.5) || m.reflectivity == null) return c;
  const peak = Math.max(c.r, c.g, c.b, 1e-4);
  return c.multiplyScalar(m.reflectivity / peak);
}

function threeMaterial(id) {
  const m = S.resolveMaterialColors(S.resolveMaterial(id));
  return new THREE.MeshStandardMaterial({
    color: metalColor(m),
    roughness: m.roughness ?? 0.5,
    metalness: m.metalness ?? 0,
    // Only what the resolved vector actually carries. Nothing is invented here.
    ...(m.emissive_color ? { emissive: toThreeColor(m.emissive_color), emissiveIntensity: m.emissive_intensity ?? 0 } : {}),
    ...(m.transmission > 0 ? { transparent: true, opacity: 1 - m.transmission * 0.6 } : {}),
  });
}

// Kernel nodes only. Three kernels, so a richer derivation upstream never
// requires a change down here.
function KernelNode({ node, material }) {
  const { position, rotation, scale } = node.transform;
  if (node.kernel === 'void' || node.kernel === 'aperture') return null;
  if (node.kernel === 'cylinder') {
    return (
      <mesh position={position} rotation={rotation} scale={scale} material={material}>
        <cylinderGeometry args={[node.size.r, node.size.r, node.size.h, 16]} />
      </mesh>
    );
  }
  if (node.kernel === 'plane') {
    return (
      <mesh position={position} rotation={rotation} scale={scale} material={material}>
        <planeGeometry args={[node.size[0], node.size[1]]} />
      </mesh>
    );
  }
  return (
    <mesh position={position} rotation={rotation} scale={scale} material={material}>
      <boxGeometry args={[node.size[0], node.size[1], node.size[2]]} />
    </mesh>
  );
}

export function GeneratedNodes({ nodes }) {
  const materials = useMemo(() => {
    const cache = new Map();
    for (const n of nodes) if (n.material && !cache.has(n.material)) cache.set(n.material, threeMaterial(n.material));
    return cache;
  }, [nodes]);
  return (
    <group>
      {nodes.map((n, i) => (
        <KernelNode key={i} node={n} material={materials.get(n.material)} />
      ))}
    </group>
  );
}

// Runs a derivation from data/substrate/shape-language.json. `seed` overrides
// the recorded one, so the same call produces a different — still on-model —
// composition. That is the difference between a grammar and a screenshot.
export function useDerivation(id, seed) {
  return useMemo(() => {
    ensureLoaded();
    const d = shapeLanguage.derivations.entries.find((e) => e.id === id);
    if (!d) return { nodes: [], accepted: false, missing: id };
    return S.deriveAccepted(seed == null ? d : { ...d, seed }, d.gates || {}, {});
  }, [id, seed]);
}

// THE CHROME CLUSTER.
//
// It used to be eleven hand-placed boxes with hand-tuned rotations. There are
// no coordinates here and none in the data: there is a seed and a list of
// moves, and this is one of its outputs.
export function GeneratedCluster({ id = 'chrome_cluster', seed, position = [0, 0, -8], scale = 1 }) {
  const out = useDerivation(id, seed);
  return (
    <group position={position} scale={scale}>
      <GeneratedNodes nodes={out.nodes} />
    </group>
  );
}
