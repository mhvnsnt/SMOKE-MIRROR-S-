import look from '../../data/look-spec.json';
import palette from '../../data/palette.json';

// Resolve look tokens through the canonical palette first (anchors are never
// replaced), falling back to the look-spec's own additions.
const anchors = palette.opening_palette.tokens;
export const T = Object.fromEntries(
  Object.entries(look.tokens)
    .filter(([k, v]) => v && v.hex)
    .map(([k, v]) => [k, (anchors[v.token] && anchors[v.token].hex) || v.hex])
);
export { look };
