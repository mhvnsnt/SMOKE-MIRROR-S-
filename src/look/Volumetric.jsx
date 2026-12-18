import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { simTime } from './time.js';

// SMOKE — light you can see in the air.
//
// The plates are made of visible light: the amber blade in 07, the cold shaft
// in 04, the haze that makes every corridor deep. These are the cheapest honest
// way to get that on a phone: additive volumes whose brightness comes from
// view angle, distance along the beam and a drifting 3D noise field. No
// raymarching, no depth texture, no shadow maps — they cost one transparent
// pass each, which is what a mobile budget allows. Unreal does this with
// volumetric fog (tools/ue/build_look_level.py); this is the preview's version.

const NOISE = /* glsl */ `
  vec3 _h(vec3 p){ p = fract(p*0.3183099+.1); p*=17.0; return fract(vec3(p.x*p.y*p.z, p.x+p.y*p.z, p.x*p.y+p.z)); }
  float vnoise(vec3 x){
    vec3 i=floor(x); vec3 f=fract(x); f=f*f*(3.0-2.0*f);
    float n000=_h(i).x, n100=_h(i+vec3(1,0,0)).x, n010=_h(i+vec3(0,1,0)).x, n110=_h(i+vec3(1,1,0)).x;
    float n001=_h(i+vec3(0,0,1)).x, n101=_h(i+vec3(1,0,1)).x, n011=_h(i+vec3(0,1,1)).x, n111=_h(i+vec3(1,1,1)).x;
    return mix(mix(mix(n000,n100,f.x),mix(n010,n110,f.x),f.y),mix(mix(n001,n101,f.x),mix(n011,n111,f.x),f.y),f.z);
  }
  float fbm(vec3 p){ float a=0.5, s=0.0; for(int i=0;i<4;i++){ s+=a*vnoise(p); p*=2.03; a*=0.5; } return s; }
`;

const shaftVert = /* glsl */ `
  varying vec3 vWorld; varying vec3 vNormalW; varying float vAxis;
  void main(){
    vec4 w = modelMatrix * vec4(position,1.0);
    vWorld = w.xyz;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vAxis = uv.y;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
const shaftFrag = /* glsl */ `
  uniform vec3 uColor; uniform float uStrength; uniform float uTime; uniform float uNoise; uniform float uEdge; uniform float uFadeStart;
  varying vec3 vWorld; varying vec3 vNormalW; varying float vAxis;
  ${NOISE}
  void main(){
    vec3 V = normalize(cameraPosition - vWorld);
    float facing = pow(abs(dot(normalize(vNormalW), V)), uEdge);
    // brightest at the source (uv.y = 1), dying along the beam
    float along = smoothstep(0.0, uFadeStart, vAxis) * mix(0.35, 1.0, vAxis);
    // no hard cap where the beam starts: it comes out of the dark
    along *= smoothstep(1.0, 0.9, vAxis);
    float smoke = fbm(vWorld*0.45 + vec3(uTime*0.05, uTime*0.11, -uTime*0.04));
    float n = mix(1.0, 0.25 + 1.35*smoke, uNoise);
    // fade when the camera is inside or very close to the volume
    float near = smoothstep(0.6, 3.5, length(cameraPosition - vWorld));
    float a = facing * along * n * near * uStrength;
    gl_FragColor = vec4(uColor * a, 1.0);
  }
`;

// A beam: an open cone (spot) or open box (blade/slab), source at `from`,
// pointing at `to`. Additive, never writes depth, never fogged by three's fog
// (it IS the fog).
export function LightShaft({ from, to, radiusTop = 0.3, radiusBottom = 2.5, color = '#ff8a00', strength = 0.5, noise = 0.85, edge = 1.6, fadeStart = 0.9, box = false, width = 1, depth = 0.25 }) {
  const mat = useRef();
  const { position, quaternion, length } = useMemo(() => {
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.clone().normalize());
    const mid = a.clone().addScaledVector(dir, 0.5);
    return { position: mid, quaternion: q, length: len };
  }, [from, to]);
  const uniforms = useMemo(() => ({
    uColor: { value: new THREE.Color(color) }, uStrength: { value: strength }, uTime: { value: 0 },
    uNoise: { value: noise }, uEdge: { value: edge }, uFadeStart: { value: fadeStart },
  }), [color, strength, noise, edge, fadeStart]);
  useFrame((state) => { if (mat.current) mat.current.uniforms.uTime.value = simTime(state); });
  const geom = useMemo(() => {
    if (!box) return new THREE.CylinderGeometry(radiusTop, radiusBottom, length, 32, 1, true);
    // a tapered slab: the "blade". Same uv convention as the cone (uv.y = 1 at the source).
    // Elliptic, not square: the facing term then falls off softly at the
    // blade's edges instead of drawing a hard-sided plank.
    const g = new THREE.CylinderGeometry(radiusTop, radiusBottom, length, 28, 1, true);
    g.scale(width, 1, depth);
    g.computeVertexNormals();
    return g;
  }, [box, radiusTop, radiusBottom, length, width, depth]);
  return (
    <mesh position={position} quaternion={quaternion} geometry={geom} renderOrder={10} frustumCulled={false}>
      <shaderMaterial ref={mat} uniforms={uniforms} vertexShader={shaftVert} fragmentShader={shaftFrag}
        transparent depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} fog={false} toneMapped={false} />
    </mesh>
  );
}

const sheetVert = /* glsl */ `
  varying vec2 vUv; varying vec3 vWorld;
  void main(){ vUv = uv; vec4 w = modelMatrix*vec4(position,1.0); vWorld = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }
`;
const sheetFrag = /* glsl */ `
  uniform vec3 uColor; uniform float uOpacity; uniform float uTime; uniform float uScale;
  varying vec2 vUv; varying vec3 vWorld;
  ${NOISE}
  void main(){
    vec2 e = smoothstep(vec2(0.0), vec2(0.22), vUv) * smoothstep(vec2(0.0), vec2(0.22), 1.0 - vUv);
    float edge = e.x * e.y;
    float d = fbm(vec3(vWorld.xy*uScale + vec2(uTime*0.035, uTime*0.012), vWorld.z*0.15 + uTime*0.02));
    d = smoothstep(0.35, 0.95, d);
    float near = smoothstep(1.0, 6.0, length(cameraPosition - vWorld));
    gl_FragColor = vec4(uColor * d * edge * near * uOpacity, 1.0);
  }
`;

// SMOKE SHEETS — drifting haze across an axis. Additive and faint: they never
// hide geometry, they put air between the player and it.
export function SmokeSheet({ position, rotation = [0, 0, 0], size = [12, 6], color = '#4000ff', opacity = 0.18, scale = 0.35 }) {
  const mat = useRef();
  const uniforms = useMemo(() => ({ uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity }, uTime: { value: 0 }, uScale: { value: scale } }), [color, opacity, scale]);
  useFrame((state) => { if (mat.current) mat.current.uniforms.uTime.value = simTime(state); });
  return (
    <mesh position={position} rotation={rotation} renderOrder={9} frustumCulled={false}>
      <planeGeometry args={size} />
      <shaderMaterial ref={mat} uniforms={uniforms} vertexShader={sheetVert} fragmentShader={sheetFrag}
        transparent depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} fog={false} toneMapped={false} />
    </mesh>
  );
}

const dustVert = /* glsl */ `
  uniform float uTime; uniform float uSize; attribute float aSeed; varying float vTw; varying vec3 vWorld;
  void main(){
    vec3 p = position;
    p.y += mod(uTime*0.06*(0.5+aSeed) + aSeed*10.0, 1.0) * 0.6 - 0.3;
    p.x += sin(uTime*0.3 + aSeed*30.0)*0.15;
    vec4 mv = modelViewMatrix*vec4(p,1.0);
    vWorld = (modelMatrix*vec4(p,1.0)).xyz;
    vTw = 0.5 + 0.5*sin(uTime*1.7 + aSeed*50.0);
    gl_PointSize = uSize * (1.0 / max(0.5, -mv.z)) * 300.0;
    gl_Position = projectionMatrix*mv;
  }
`;
const dustFrag = /* glsl */ `
  uniform vec3 uColor; uniform float uOpacity; varying float vTw; varying vec3 vWorld;
  void main(){
    vec2 c = gl_PointCoord - 0.5; float r = length(c);
    float a = smoothstep(0.5, 0.0, r);
    gl_FragColor = vec4(uColor * a * vTw * uOpacity, 1.0);
  }
`;

// DUST — motes that only exist where light is. Placed inside beams.
export function Dust({ center, extent = [3, 3, 3], count = 220, color = '#ffb347', opacity = 0.6, size = 0.035, seed = 1 }) {
  const mat = useRef();
  const geom = useMemo(() => {
    let s = seed * 9301 + 49297;
    const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    const pos = new Float32Array(count * 3), seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (rnd() - 0.5) * extent[0];
      pos[i * 3 + 1] = (rnd() - 0.5) * extent[1];
      pos[i * 3 + 2] = (rnd() - 0.5) * extent[2];
      seeds[i] = rnd();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
    return g;
  }, [count, extent, seed]);
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uSize: { value: size }, uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity } }), [size, color, opacity]);
  useFrame((state) => { if (mat.current) mat.current.uniforms.uTime.value = simTime(state); });
  return (
    <points position={center} geometry={geom} renderOrder={11} frustumCulled={false}>
      <shaderMaterial ref={mat} uniforms={uniforms} vertexShader={dustVert} fragmentShader={dustFrag}
        transparent depthWrite={false} blending={THREE.AdditiveBlending} fog={false} toneMapped={false} />
    </points>
  );
}

// GLOW CARD — a soft pool of light on a surface (floor/wall), faking what a
// real light would put there without paying for another per-pixel light.
const cardFrag = /* glsl */ `
  uniform vec3 uColor; uniform float uStrength; varying vec2 vUv;
  void main(){ vec2 c = (vUv-0.5)*2.0; float r = length(c); float a = pow(max(0.0, 1.0-r), 2.2); gl_FragColor = vec4(uColor*a*uStrength,1.0); }
`;
const cardVert = /* glsl */ `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`;
export function GlowCard({ position, rotation = [-Math.PI / 2, 0, 0], size = [3, 3], color = '#ff8a00', strength = 0.6 }) {
  const uniforms = useMemo(() => ({ uColor: { value: new THREE.Color(color) }, uStrength: { value: strength } }), [color, strength]);
  return (
    <mesh position={position} rotation={rotation} renderOrder={8}>
      <planeGeometry args={size} />
      <shaderMaterial uniforms={uniforms} vertexShader={cardVert} fragmentShader={cardFrag}
        transparent depthWrite={false} blending={THREE.AdditiveBlending} fog={false} toneMapped={false} polygonOffset polygonOffsetFactor={-2} />
    </mesh>
  );
}
