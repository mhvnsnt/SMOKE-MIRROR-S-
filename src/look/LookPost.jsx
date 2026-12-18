import React, { forwardRef, useMemo, useEffect } from 'react';
import { EffectComposer, Bloom, Vignette, Noise } from '@react-three/postprocessing';
import { Effect, BlendFunction } from 'postprocessing';
import * as THREE from 'three';
import { look, T } from './tokens.js';

// THE GRADE — the promo's colour, applied by the engine every frame.
//
// One pass, in this order: exposure -> ACES (fitted) -> split tone (shadows
// pushed toward the cold volume, highlights toward the blade) -> saturation ->
// contrast -> a black floor that resolves to the canonical deep blue instead
// of #000 (darkness is atmosphere, not absence). Every number comes from
// data/look-spec.json -> grade, which the Unreal post-process volume reads too.
const gradeFrag = /* glsl */ `
  uniform float exposure; uniform vec3 shadowTint; uniform float shadowStrength;
  uniform vec3 highlightTint; uniform float highlightStrength; uniform float saturation;
  uniform float contrast; uniform vec3 blackFloor; uniform float blackFloorStrength;
  vec3 aces(vec3 x){ const float a=2.51,b=0.03,c=2.43,d=0.59,e=0.14; return clamp((x*(a*x+b))/(x*(c*x+d)+e),0.0,1.0); }
  void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor){
    vec3 c = aces(inputColor.rgb * exposure);
    float l = dot(c, vec3(0.2126,0.7152,0.0722));
    float sh = 1.0 - smoothstep(0.0, 0.32, l);
    float hi = smoothstep(0.45, 1.0, l);
    c = mix(c, c * shadowTint * 2.2, sh * shadowStrength);
    c += highlightTint * hi * highlightStrength;
    l = dot(c, vec3(0.2126,0.7152,0.0722));
    c = mix(vec3(l), c, saturation);
    c = (c - 0.18) * contrast + 0.18;
    c = max(c, 0.0);
    c = mix(c, max(c, blackFloor), blackFloorStrength);
    outputColor = vec4(c, inputColor.a);
  }
`;

const lin = (hex) => new THREE.Color(hex); // THREE.Color is linear-working; fine for tints

class GradeEffect extends Effect {
  constructor(o) {
    super('SMGrade', gradeFrag, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map([
        ['exposure', new THREE.Uniform(o.exposure)],
        ['shadowTint', new THREE.Uniform(new THREE.Vector3(...lin(o.shadowTint).toArray()))],
        ['shadowStrength', new THREE.Uniform(o.shadowStrength)],
        ['highlightTint', new THREE.Uniform(new THREE.Vector3(...lin(o.highlightTint).toArray()))],
        ['highlightStrength', new THREE.Uniform(o.highlightStrength)],
        ['saturation', new THREE.Uniform(o.saturation)],
        ['contrast', new THREE.Uniform(o.contrast)],
        ['blackFloor', new THREE.Uniform(new THREE.Vector3(...lin(o.blackFloor).toArray()))],
        ['blackFloorStrength', new THREE.Uniform(o.blackFloorStrength)],
      ]),
    });
  }
}

const Grade = forwardRef(function Grade({ exposureScale = 1 }, ref) {
  const g = look.grade;
  const effect = useMemo(() => new GradeEffect({
    exposure: g.exposure * exposureScale,
    shadowTint: T.cold_volume, shadowStrength: g.shadow_tint_strength,
    highlightTint: T.blade, highlightStrength: g.highlight_tint_strength,
    saturation: g.saturation, contrast: g.contrast,
    blackFloor: T.void, blackFloorStrength: g.black_floor_strength,
  }), []);
  useEffect(() => { effect.uniforms.get('exposure').value = g.exposure * exposureScale; }, [exposureScale]);
  return <primitive ref={ref} object={effect} dispose={null} />;
});

export function LookPost({ exposureScale = 1 }) {
  const g = look.grade;
  return (
    <EffectComposer disableNormalPass multisampling={0}>
      <Bloom mipmapBlur luminanceThreshold={g.bloom.threshold} luminanceSmoothing={0.2} intensity={g.bloom.intensity} radius={g.bloom.radius} />
      <Grade exposureScale={exposureScale} />
      <Vignette offset={g.vignette.offset} darkness={g.vignette.darkness} />
      <Noise premultiply opacity={g.grain * 6} />
    </EffectComposer>
  );
}
