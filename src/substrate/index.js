// THE SUBSTRATE — engine-neutral.
//
// Nothing here imports a renderer. The preview's Three.js adapter and a future
// Unreal exporter are both thin consumers of the same resolved output, which
// is what makes the browser a reference surface rather than the authority.
//
// Registries: adding a colour kind, a colour operator, a material condition, a
// geometry form, a geometry op, a shape move, a light distribution or a domain
// is one call and never touches an adapter.

export { makeRng } from './rng.js';
export * from './color.js';
export * from './color-relations.js';
export * from './material.js';
export * from './geometry.js';
export * from './grammar.js';
export * from './light.js';
export * from './world.js';

import { setTokensFromPalette, defineToken } from './color.js';
import { loadMaterialSamples } from './material.js';

// Load the canonical data. Callers supply the parsed JSON so the substrate has
// no opinion about how files are read — Vite imports them, Node reads them,
// and a cooked UE build would bake them.
export function loadSubstrate({ palette, paletteDerived, materialModel } = {}) {
  const loaded = { tokens: 0, materials: 0 };
  if (palette) loaded.tokens += Object.keys(setTokensFromPalette(palette)).length;
  if (paletteDerived?.tokens) {
    // Derived colours enter the SAME namespace as authored ones. Nothing
    // downstream can tell the difference, which is the point.
    for (const [name, def] of Object.entries(paletteDerived.tokens)) {
      defineToken(name, { kind: 'hex', hex: def.hex, provenance: `${name} <- ${def.derived_from} (${def.relation})` });
      loaded.tokens++;
    }
  }
  if (materialModel) loaded.materials = loadMaterialSamples(materialModel).length;
  return loaded;
}
