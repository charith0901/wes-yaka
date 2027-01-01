import * as THREE from 'three';
import { getAtlas } from './atlas.js';
import { modelFor } from './model.js';

const VERTEX_HEAD = `
attribute vec4 paint;
attribute vec4 surface;
uniform float uTime;
uniform float uSway;
varying vec3 vPaint;
varying vec2 vSurface;
varying vec3 vRest;
`;

const VERTEX_BODY = `
#include <begin_vertex>
vPaint = paint.rgb * paint.rgb;
vSurface = surface.xy;
vRest = position;
float swayAmount = surface.z * uSway;
transformed.x += sin(uTime * 2.1 + position.y * 5.0 + position.z * 3.0) * swayAmount * 0.09;
transformed.z += cos(uTime * 1.7 + position.y * 4.0 + position.x * 3.0) * swayAmount * 0.07;
`;

const FRAGMENT_HEAD = `
uniform float uTime;
uniform float uFront;
uniform float uSide;
uniform float uHeight;
uniform float uGhost;
uniform float uFlash;
uniform vec3 uEdge;
varying vec3 vPaint;
varying vec2 vSurface;
varying vec3 vRest;
float wesHash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float wesNoise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(wesHash(i), wesHash(i + vec3(1.0, 0.0, 0.0)), f.x), mix(wesHash(i + vec3(0.0, 1.0, 0.0)), wesHash(i + vec3(1.0, 1.0, 0.0)), f.x), f.y), mix(mix(wesHash(i + vec3(0.0, 0.0, 1.0)), wesHash(i + vec3(1.0, 0.0, 1.0)), f.x), mix(wesHash(i + vec3(0.0, 1.0, 1.0)), wesHash(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z);
}
`;

const FRAGMENT_CUT = `
#include <clipping_planes_fragment>
float wesEdge = 0.0;
if (uSide != 0.0) {
  float level = clamp(vRest.y / uHeight, 0.0, 1.0) * 0.55 + wesNoise(vRest * 13.0) * 0.3 + wesNoise(vRest * 31.0) * 0.15;
  float away = (level - uFront) * uSide;
  if (away < 0.0) discard;
  wesEdge = 1.0 - smoothstep(0.0, 0.09, away);
}
if (uGhost > 0.0) {
  float cell = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
  if (cell < uGhost * 0.62) discard;
}
`;

const FRAGMENT_GLOW = `
#include <emissivemap_fragment>
totalEmissiveRadiance += diffuseColor.rgb * vSurface.x * (2.2 + uFlash * 3.0);
totalEmissiveRadiance += uEdge * wesEdge * 3.2;
totalEmissiveRadiance += uEdge * uFlash * 0.05;
float wesRim = 1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0);
totalEmissiveRadiance += uEdge * uGhost * wesRim * wesRim * 1.2;
`;

// Fur tufts are lit like the coat below them, also when seen from behind.
const ONE_SIDED_NORMAL = THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0');

export function createMaterial(quality, model, look = 0) {
  const Type = quality === 'low' ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial;
  const material = new Type({ map: model ? (look && model.secondMap) || model.map : getAtlas(), side: THREE.DoubleSide, shadowSide: THREE.BackSide });
  if (model) {
    material.alphaTest = 0.4;
    if (quality !== 'low') material.normalMap = model.normalMap;
  }
  const uniforms = {
    uTime: { value: 0 },
    uSway: { value: 1 },
    uFront: { value: 0 },
    uSide: { value: 0 },
    uHeight: { value: 1.75 },
    uGhost: { value: 0 },
    uFlash: { value: 0 },
    uEdge: { value: new THREE.Color(0xff6a1a) },
  };
  material.userData.uniforms = uniforms;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = VERTEX_HEAD + shader.vertexShader.replace('#include <begin_vertex>', VERTEX_BODY);
    shader.fragmentShader = FRAGMENT_HEAD + shader.fragmentShader
      .replace('#include <clipping_planes_fragment>', FRAGMENT_CUT)
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= vPaint;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(0.95, 0.22, vSurface.y);')
      .replace('#include <emissivemap_fragment>', FRAGMENT_GLOW);
    if (model) shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', ONE_SIDED_NORMAL);
  };
  material.customProgramCacheKey = () => (model ? 'wes-model' : 'wes-character');
  return material;
}

const shadows = new Map();

// The material a model's shadow is drawn with: one for each picture, kept for the whole visit.
export function shadowMaterial(map) {
  if (!shadows.has(map)) shadows.set(map, new THREE.MeshDepthMaterial());
  return shadows.get(map);
}

const shared = {};

export function sharedMaterial(quality, set) {
  const level = quality === 'low' ? 'low' : 'high';
  const key = set ? `${set}-${level}` : level;
  shared[key] ||= createMaterial(level, set && modelFor(set));
  return shared[key];
}
