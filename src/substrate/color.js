// COLOUR — continuous data, never an enum.
//
// A colour is a SPECIFICATION that resolves to a canonical optical state.
// `kind` is a free string resolved through a registry. Adding a colour is a
// data change; adding a KIND of colour is one registry call. Neither touches
// a renderer, and neither is ever an enum.
//
// Model: data/substrate/color-model.json   Schema: data/schema/color.schema.json

const resolvers = new Map();
const operators = new Map();
let tokens = Object.create(null);

// ---------------------------------------------------------------- registries

export function registerColorKind(kind, fn) {
  if (typeof kind !== 'string' || !kind) throw new Error('colour kind must be a non-empty string');
  resolvers.set(kind, fn);
  return kind;
}
export function registerColorOperator(op, fn) {
  operators.set(op, fn);
  return op;
}
export function knownColorKinds() { return [...resolvers.keys()]; }
export function knownColorOperators() { return [...operators.keys()]; }

// Token table is injected rather than imported, so the substrate stays
// engine-neutral: the preview feeds it data/palette.json, the tests read the
// same file, and a future UE exporter feeds it the same values.
export function setTokens(table) { tokens = table || Object.create(null); }
export function setTokensFromPalette(palette) {
  const table = Object.create(null);
  const t = palette?.opening_palette?.tokens || {};
  for (const [name, def] of Object.entries(t)) if (def?.hex) table[name] = { kind: 'hex', hex: def.hex };
  setTokens(table);
  return table;
}
// Procedural.* colours are written into the SAME namespace as authored ones.
// Nothing downstream can tell the difference — that is the point.
export function defineToken(name, spec) { tokens[name] = spec; return name; }
export function knownTokens() { return Object.keys(tokens); }

// ------------------------------------------------------------- canonical form

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const srgbToLinear = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const linearToSrgb = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);

function canonical(linear, extra = {}) {
  const [r, g, b] = linear;
  return {
    linear: [Math.max(0, r), Math.max(0, g), Math.max(0, b)],
    alpha: extra.alpha ?? 1,
    luminance: 0.2126 * Math.max(0, r) + 0.7152 * Math.max(0, g) + 0.0722 * Math.max(0, b),
    ...extra,
  };
}
export function toHex(c) {
  const ch = (v) => clamp(Math.round(linearToSrgb(clamp(v, 0, 1)) * 255), 0, 255).toString(16).padStart(2, '0');
  return `#${ch(c.linear[0])}${ch(c.linear[1])}${ch(c.linear[2])}`;
}

// --------------------------------------------------------------- perceptual

// Oklab — the right space for "slightly deeper than the anchor" without hue drift.
function linearToOklab([r, g, b]) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}
function oklabToLinear([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}
export { linearToOklab, oklabToLinear };

// -------------------------------------------------------------- spectral

// CIE 1931 multi-lobe Gaussian fit (Wyman/Sloan/Shirley). Good enough to make
// wavelength a real authoring axis rather than a label.
const g = (x, m, s1, s2) => { const t = (x - m) * (x < m ? 1 / s1 : 1 / s2); return Math.exp(-0.5 * t * t); };
export function wavelengthToXyz(nm) {
  return [
    1.056 * g(nm, 599.8, 37.9, 31.0) + 0.362 * g(nm, 442.0, 16.0, 26.7) - 0.065 * g(nm, 501.1, 20.4, 26.2),
    0.821 * g(nm, 568.8, 46.9, 40.5) + 0.286 * g(nm, 530.9, 16.3, 31.1),
    1.217 * g(nm, 437.0, 11.8, 36.0) + 0.681 * g(nm, 459.0, 26.0, 13.8),
  ];
}
export function xyzToLinear([x, y, z]) {
  return [
    3.2404542 * x - 1.5371385 * y - 0.4985314 * z,
    -0.969266 * x + 1.8760108 * y + 0.041556 * z,
    0.0556434 * x - 0.2040259 * y + 1.0572252 * z,
  ];
}
// Planckian locus approximation (Kim et al.) — a heated material EMITS.
// Nobody assigns it a colour; its temperature is its colour.
export function temperatureToLinear(kelvin) {
  const T = clamp(kelvin, 1000, 20000);
  const t = 1000 / T;
  let x;
  if (T < 4000) x = -0.2661239 * t ** 3 - 0.2343589 * t ** 2 + 0.8776956 * t + 0.179910;
  else x = -3.0258469 * t ** 3 + 2.1070379 * t ** 2 + 0.2226347 * t + 0.240390;
  let y;
  if (T < 2222) y = -1.1063814 * x ** 3 - 1.34811020 * x ** 2 + 2.18555832 * x - 0.20219683;
  else if (T < 4000) y = -0.9549476 * x ** 3 - 1.37418593 * x ** 2 + 2.09137015 * x - 0.16748867;
  else y = 3.0817580 * x ** 3 - 5.87338670 * x ** 2 + 3.75112997 * x - 0.37001483;
  const Y = 1, X = (x / y) * Y, Z = ((1 - x - y) / y) * Y;
  const lin = xyzToLinear([X, Y, Z]);
  const peak = Math.max(...lin, 1e-6);
  return lin.map((v) => Math.max(0, v) / peak);
}

// ------------------------------------------------------------------ resolve

export function resolveColor(spec, ctx = {}) {
  if (spec == null) return null;
  if (Array.isArray(spec)) return canonical(spec);
  if (typeof spec === 'string') {
    return resolveColor(/^#?[0-9a-fA-F]{6,8}$/.test(spec) ? { kind: 'hex', hex: spec } : { kind: 'token', token: spec }, ctx);
  }
  if (spec.linear && !spec.kind) return canonical(spec.linear, { alpha: spec.alpha });

  const fn = resolvers.get(spec.kind);
  if (!fn) {
    // An unregistered kind is a registration gap, never a crash and never a
    // silent black (constitution/07 API rule).
    const fallback = canonical([0.5, 0.5, 0.5]);
    fallback.unresolved = spec.kind;
    fallback.warning = `no resolver registered for colour kind "${spec.kind}"`;
    return fallback;
  }
  const out = fn(spec, ctx);
  // Provenance is kept so an authored anchor is never lost behind its numbers.
  if (out && spec.provenance && !out.provenance) out.provenance = spec.provenance;
  if (out && spec.kind === 'token' && !out.provenance) out.provenance = spec.token;
  if (out && spec.role) out.role = spec.role;
  return out;
}

// --------------------------------------------------------- built-in kinds

registerColorKind('hex', (s) => {
  const h = String(s.hex).replace('#', '');
  if (!/^([0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(h)) {
    const f = canonical([0.5, 0.5, 0.5]);
    f.warning = `invalid hex "${s.hex}"`;
    return f;
  }
  const n = (i) => parseInt(h.slice(i, i + 2), 16) / 255;
  const conv = s.space === 'linear' ? (v) => v : srgbToLinear;
  return canonical([conv(n(0)), conv(n(2)), conv(n(4))], { alpha: h.length === 8 ? n(6) : 1 });
});
registerColorKind('rgb', (s) => canonical([srgbToLinear(s.r / 255), srgbToLinear(s.g / 255), srgbToLinear(s.b / 255)]));
registerColorKind('rgba', (s) => canonical([srgbToLinear(s.r / 255), srgbToLinear(s.g / 255), srgbToLinear(s.b / 255)], { alpha: s.a ?? 1 }));
registerColorKind('linear', (s) => canonical([s.r, s.g, s.b], { alpha: s.alpha }));
registerColorKind('hsl', (s) => {
  const h = ((s.h % 360) + 360) % 360 / 360, l = s.l, sat = s.s;
  const q = l < 0.5 ? l * (1 + sat) : l + sat - l * sat, p = 2 * l - q;
  const hue = (t) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  return canonical([srgbToLinear(hue(h + 1 / 3)), srgbToLinear(hue(h)), srgbToLinear(hue(h - 1 / 3))]);
});
registerColorKind('hsv', (s) => {
  const h = ((s.h % 360) + 360) % 360 / 60, c = s.v * s.s, x = c * (1 - Math.abs((h % 2) - 1)), m = s.v - c;
  const t = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][Math.floor(h) % 6];
  return canonical(t.map((v) => srgbToLinear(v + m)));
});
registerColorKind('oklab', (s) => canonical(oklabToLinear([s.l, s.a, s.b])));
registerColorKind('oklch', (s) => {
  const h = (s.h * Math.PI) / 180;
  return canonical(oklabToLinear([s.l, s.c * Math.cos(h), s.c * Math.sin(h)]));
});
registerColorKind('xyz', (s) => canonical(xyzToLinear([s.x, s.y, s.z])));
registerColorKind('wavelength', (s) => {
  const lin = xyzToLinear(wavelengthToXyz(s.nm));
  const peak = Math.max(...lin, 1e-6);
  const power = s.power ?? 1;
  return canonical(lin.map((v) => (Math.max(0, v) / peak) * power), { spd: [{ nm: s.nm, power, bandwidth_nm: s.bandwidth_nm ?? 0 }] });
});
registerColorKind('spectrum', (s) => {
  let X = 0, Y = 0, Z = 0, total = 0;
  for (const { nm, power } of s.samples) {
    const [x, y, z] = wavelengthToXyz(nm);
    X += x * power; Y += y * power; Z += z * power; total += power;
  }
  const n = s.normalise && total > 0 ? total : 1;
  return canonical(xyzToLinear([X / n, Y / n, Z / n]).map((v) => Math.max(0, v)), { spd: s.samples });
});
registerColorKind('temperature', (s) => canonical(temperatureToLinear(s.kelvin).map((v) => v * (s.intensity ?? 1))));
registerColorKind('luminance', (s) => {
  const base = s.chromaticity ? resolveColor(s.chromaticity) : canonical([1, 1, 1]);
  const l = base.luminance || 1;
  return canonical(base.linear.map((v) => (v / l) * s.cd_m2));
});
registerColorKind('token', (s, ctx) => {
  const table = ctx.tokens || tokens;
  const spec = table[s.token];
  if (!spec) {
    const f = canonical([0.5, 0.5, 0.5]);
    f.warning = `unknown colour token "${s.token}"`;
    f.unresolved = s.token;
    return f;
  }
  return resolveColor(spec, ctx);
});
registerColorKind('op', (s, ctx) => {
  const fn = operators.get(s.op);
  if (!fn) { const f = canonical([0.5, 0.5, 0.5]); f.warning = `no colour operator "${s.op}"`; return f; }
  return fn(s.args || {}, ctx);
});
registerColorKind('field', (s, ctx) => {
  // Continuous variation across space or state. Seeded, so identical everywhere.
  const base = resolveColor(s.base ?? { kind: 'linear', r: 0.5, g: 0.5, b: 0.5 }, ctx);
  const at = s.at ?? 0, amp = s.amplitude ?? 0.1;
  const n = Math.sin((at + (s.seed ?? 0)) * 12.9898) * 43758.5453;
  const v = (n - Math.floor(n)) * 2 - 1;
  return canonical(base.linear.map((c) => Math.max(0, c * (1 + v * amp))));
});

// ------------------------------------------------------------- operators

const arg = (v, ctx) => resolveColor(v, ctx);

registerColorOperator('mix', (a, ctx) => {
  const A = arg(a.a, ctx), B = arg(a.b, ctx), t = a.t ?? 0.5;
  if (a.model === 'perceptual_oklab' || a.space === 'oklab') {
    const la = linearToOklab(A.linear), lb = linearToOklab(B.linear);
    return canonical(oklabToLinear(la.map((v, i) => v + (lb[i] - v) * t)));
  }
  if (a.model === 'subtractive') return canonical(A.linear.map((v, i) => v * (1 - t) + v * B.linear[i] * t));
  return canonical(A.linear.map((v, i) => v + (B.linear[i] - v) * t));
});
// Superposition of emitters. Two lights add; two filters do not.
registerColorOperator('add', (a, ctx) => {
  const A = arg(a.a, ctx), B = arg(a.b, ctx);
  return canonical(A.linear.map((v, i) => v + B.linear[i]));
});
// Transmission through a filter — the physical meaning of coloured glass.
registerColorOperator('multiply', (a, ctx) => {
  const A = arg(a.a, ctx), B = arg(a.b, ctx);
  return canonical(A.linear.map((v, i) => v * B.linear[i]));
});
// Beer-Lambert. THIS is what makes coloured glass colour the light rather
// than merely look coloured.
registerColorOperator('filter', (a, ctx) => {
  const light = arg(a.light, ctx), abs = arg(a.transmission_spectrum ?? a.absorption, ctx);
  const d = a.thickness ?? a.distance ?? 1;
  return canonical(light.linear.map((v, i) => v * Math.exp(-(1 - Math.min(1, abs.linear[i])) * d)));
});
registerColorOperator('absorb', (a, ctx) => {
  const light = arg(a.light, ctx), abs = arg(a.absorption, ctx), d = a.distance ?? 1;
  // Absorption never adds energy.
  return canonical(light.linear.map((v, i) => v * Math.exp(-Math.min(1, abs.linear[i]) * d)));
});
// Dielectric reflection keeps the light's colour; metallic reflection tints
// it by the metal. One operator, both behaviours, decided by metalness.
registerColorOperator('reflect', (a, ctx) => {
  const light = arg(a.light, ctx), surf = arg(a.surface_reflectance, ctx), m = a.metalness ?? 0;
  return canonical(light.linear.map((v, i) => v * (m * surf.linear[i] + (1 - m) * (a.specular ?? 0.04))));
});
registerColorOperator('scatter', (a, ctx) => {
  const light = arg(a.light, ctx), s = a.sigma_s ?? 0, d = a.distance ?? 1;
  const k = Math.exp(-s * d);
  return canonical(light.linear.map((v) => v * k));
});
registerColorOperator('shift_hue', (a, ctx) => {
  const c = arg(a.c, ctx), [L, A, B] = linearToOklab(c.linear);
  const th = ((a.degrees ?? 0) * Math.PI) / 180, cs = Math.cos(th), sn = Math.sin(th);
  return canonical(oklabToLinear([L, A * cs - B * sn, A * sn + B * cs]));
});
registerColorOperator('scale_luminance', (a, ctx) => {
  const c = arg(a.c, ctx), f = a.factor ?? 1;
  return canonical(c.linear.map((v) => v * f));
});
registerColorOperator('saturate', (a, ctx) => {
  const c = arg(a.c, ctx), [L, A, B] = linearToOklab(c.linear), f = a.factor ?? 1;
  return canonical(oklabToLinear([L, A * f, B * f]));
});
// The escalation operator. #081052 -> #4000FF is toward(anchor, anchor, t):
// not three colours, a continuous path the generator may sample anywhere along.
registerColorOperator('toward', (a, ctx) => {
  const A = arg(a.from, ctx), B = arg(a.to, ctx), t = a.t ?? 0;
  if ((a.space ?? 'oklab') === 'oklab') {
    const la = linearToOklab(A.linear), lb = linearToOklab(B.linear);
    return canonical(oklabToLinear(la.map((v, i) => v + (lb[i] - v) * t)));
  }
  return canonical(A.linear.map((v, i) => v + (B.linear[i] - v) * t));
});
registerColorOperator('temperature_shift', (a, ctx) => {
  const c = arg(a.c, ctx);
  const t = temperatureToLinear(6500 + (a.delta_kelvin ?? 0));
  const ref = temperatureToLinear(6500);
  return canonical(c.linear.map((v, i) => v * (t[i] / Math.max(ref[i], 1e-6))));
});

export { canonical, srgbToLinear, linearToSrgb };
