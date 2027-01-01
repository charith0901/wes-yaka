import * as THREE from 'three';
import { lit } from '../fx/lit.js';
import { createRandom } from '../textures/noise.js';
import { getTexture } from '../textures/index.js';
import { Builder, tone } from './builder.js';
import { retire } from '../core/renderer.js';

const TAU = Math.PI * 2;
const WIDTH = 1.9;
const HEIGHT = 1.8;

const flameVertex = `
varying vec2 vUv;
void main() {
  vec4 base = modelViewMatrix * vec4( 0.0, position.y, 0.0, 1.0 );
  base.x += position.x;
  vUv = uv;
  gl_Position = projectionMatrix * base;
}`;

const flameFragment = `
uniform float time;
varying vec2 vUv;
float hash( vec2 p ) { return fract( sin( dot( p, vec2( 41.3, 289.1 ) ) ) * 43758.5453 ); }
float noise( vec2 p ) {
  vec2 i = floor( p );
  vec2 f = fract( p );
  f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( hash( i ), hash( i + vec2( 1.0, 0.0 ) ), f.x ), mix( hash( i + vec2( 0.0, 1.0 ) ), hash( i + 1.0 ), f.x ), f.y );
}
void main() {
  vec2 p = vec2( vUv.x * 2.0 - 1.0, vUv.y );
  float sway = ( noise( vec2( p.x * 1.6, p.y * 2.2 - time * 1.7 ) ) - 0.5 ) * 0.5 * p.y;
  float tongues = noise( vec2( p.x * 6.0 + sway * 3.0, p.y * 3.4 - time * 2.9 ) ) * 0.6 + noise( vec2( p.x * 13.0, p.y * 7.0 - time * 4.6 ) ) * 0.4;
  float width = 0.56 * pow( 1.0 - p.y, 0.7 ) * smoothstep( -0.25, 0.12, p.y );
  float body = 1.0 - abs( p.x + sway ) / max( 0.02, width );
  float heat = body * 0.8 + ( tongues - 0.5 ) * ( 0.5 + p.y * 1.5 ) - p.y * 0.28;
  float flame = smoothstep( 0.0, 0.25, heat ) * smoothstep( 0.0, 0.06, p.y ) * smoothstep( 1.0, 0.85, p.y );
  vec3 colour = mix( vec3( 0.85, 0.13, 0.01 ), vec3( 1.0, 0.5, 0.08 ), smoothstep( 0.12, 0.5, heat ) );
  colour = mix( colour, vec3( 1.0, 0.86, 0.48 ), smoothstep( 0.45, 0.95, heat ) );
  float halo = pow( max( 0.0, 1.0 - length( vec2( p.x, ( p.y - 0.3 ) * 1.45 ) ) ), 2.6 );
  gl_FragColor = vec4( colour * flame + vec3( 0.5, 0.19, 0.04 ) * halo * 0.55, 1.0 );
  #include <colorspace_fragment>
}`;

function pile(b, random) {
  for (let i = 0; i < 11; i += 1) {
    const angle = (i / 11) * TAU + random() * 0.2;
    const size = 0.12 + random() * 0.06;
    b.lathe('stone', Math.cos(angle) * 0.62, -0.03, Math.sin(angle) * 0.62, [[size * 0.9, 0], [size * 1.08, size * 0.5], [size * 0.85, size * 1.05], [size * 0.35, size * 1.35]], 7, { color: tone('#8f867a', 0.7 + random() * 0.3), foot: 0.4 });
  }
  for (let i = 0; i < 6; i += 1) {
    const angle = (i / 6) * TAU + 0.3;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    b.tube('bark', [[c * 0.52, 0.03, s * 0.52], [c * 0.22, 0.3, s * 0.22], [-c * 0.05, 0.56, -s * 0.05]], [0.075, 0.068, 0.05], 7, { color: tone('#6e5a4a') });
  }
  for (const [x, z, yaw] of [[-1.25, 1.0, 0.5], [1.3, 0.95, -0.55]]) {
    const dx = Math.cos(yaw) * 0.42;
    const dz = -Math.sin(yaw) * 0.42;
    b.tube('bark', [[x - dx, 0.1, z - dz], [x, 0.11, z], [x + dx, 0.1, z + dz]], [0.1, 0.11, 0.095], 9, { color: tone('#8c7a68') });
  }
  b.disc('ember', 0, 0.05, 0, 0.46, 14, { color: [1.3, 0.28, 0.03] });
}

export function createCampfire({ x, z }) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  const builder = new Builder();
  pile(builder, createRandom(77));
  const plain = (name) => lit(new THREE.MeshLambertMaterial({ map: getTexture(name).map, vertexColors: true }));
  const materials = { stone: plain('stone'), bark: plain('bark'), ember: new THREE.MeshBasicMaterial({ vertexColors: true }) };
  for (const { material, geometry } of builder.build()) group.add(new THREE.Mesh(geometry, materials[material]));
  const uniforms = { time: { value: 0 } };
  const flame = new THREE.Mesh(
    new THREE.PlaneGeometry(WIDTH, HEIGHT).translate(0, HEIGHT / 2 + 0.04, 0),
    new THREE.ShaderMaterial({ vertexShader: flameVertex, fragmentShader: flameFragment, uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  flame.renderOrder = 11;
  group.add(flame);

  return {
    group,
    light: { x, y: 0.85, z, intensity: 36, power: 1 },
    update(time) {
      uniforms.time.value = time % 3600;
    },
    dispose() {
      group.removeFromParent();
      flame.geometry.dispose();
      retire(flame.material);
      for (const mesh of group.children) mesh.geometry.dispose();
      for (const material of Object.values(materials)) retire(material);
    },
  };
}
