import * as THREE from 'three';
import { retire } from '../core/renderer.js';

const quad = () => {
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  return geometry;
};

const flyVertex = `
attribute vec4 home;
attribute vec3 phase;
uniform float time;
varying vec2 vUv;
varying float pulse;
void main() {
  vec3 p = home.xyz + vec3(
    sin( time * 0.31 * phase.y + phase.x * 6.28 ) + 0.4 * sin( time * 0.83 + phase.z * 9.0 ),
    0.45 * sin( time * 0.42 * phase.z + phase.y * 6.28 ),
    cos( time * 0.27 * phase.z + phase.x * 11.0 ) + 0.4 * cos( time * 0.71 + phase.y * 9.0 )
  ) * home.w;
  pulse = pow( 0.5 + 0.5 * sin( time * ( 1.2 + phase.x ) + phase.z * 20.0 ), 3.0 );
  vec4 view = viewMatrix * vec4( p, 1.0 );
  view.xy += position.xy * 0.085;
  vUv = position.xy;
  gl_Position = projectionMatrix * view;
}`;

const flyFragment = `
varying vec2 vUv;
varying float pulse;
void main() {
  float d = length( vUv );
  float core = smoothstep( 0.22, 0.05, d );
  float halo = pow( max( 0.0, 1.0 - d ), 3.0 );
  gl_FragColor = vec4( ( vec3( 0.75, 1.0, 0.35 ) * core + vec3( 0.32, 0.6, 0.1 ) * halo ) * pulse, 1.0 );
  #include <colorspace_fragment>
}`;

export function createFireflies(homes, quality) {
  const counts = { high: 1, medium: 0.6, low: 0.35 };
  const perHome = 7;
  const home = [];
  const phase = [];
  for (let i = 0; i < perHome; i++) {
    for (const point of homes) {
      home.push(point.x + (Math.random() - 0.5) * 3, point.y + 0.5 + Math.random() * 1.8, point.z + (Math.random() - 0.5) * 3, 0.5 + Math.random() * 0.7);
      phase.push(Math.random(), 0.6 + Math.random(), 0.6 + Math.random());
    }
  }
  const geometry = quad();
  geometry.setAttribute('home', new THREE.InstancedBufferAttribute(new Float32Array(home), 4));
  geometry.setAttribute('phase', new THREE.InstancedBufferAttribute(new Float32Array(phase), 3));
  const uniforms = { time: { value: 0 } };
  const material = new THREE.ShaderMaterial({ vertexShader: flyVertex, fragmentShader: flyFragment, uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 10;
  const setQuality = (level) => {
    geometry.instanceCount = Math.ceil(homes.length * perHome * counts[level]);
  };
  setQuality(quality);
  return {
    mesh,
    setQuality,
    update(time) {
      uniforms.time.value = time % 3600;
    },
    dispose() {
      geometry.dispose();
      retire(material);
    },
  };
}

const flameVertex = `
attribute vec4 lamp;
uniform float time;
varying vec2 vUv;
varying float vSeed;
varying float vPower;
void main() {
  vec4 view = viewMatrix * vec4( lamp.xyz, 1.0 );
  view.xyz *= 1.0 - 0.1 / max( 0.6, length( view.xyz ) );
  view.xy += position.xy * 0.62;
  vUv = position.xy;
  vSeed = lamp.x * 3.7 + lamp.z * 5.1;
  vPower = lamp.w;
  gl_Position = projectionMatrix * view;
}`;

const flameFragment = `
uniform float time;
varying vec2 vUv;
varying float vSeed;
varying float vPower;
void main() {
  float flicker = 0.9 + 0.1 * sin( time * 17.0 + vSeed ) * sin( time * 7.3 + vSeed * 2.0 );
  vec2 p = vUv * 6.2;
  p.x += sin( time * 9.0 + p.y * 1.4 + vSeed ) * 0.07 * max( 0.0, p.y + 0.4 );
  float taper = p.y > 0.0 ? 1.0 - p.y * 0.82 : 1.0 + p.y * 2.2;
  float body = smoothstep( 0.03, 0.13, 0.27 * taper - abs( p.x ) ) * step( -0.42, p.y );
  float core = smoothstep( 0.02, 0.1, 0.16 * taper - abs( p.x ) ) * step( p.y, 0.75 );
  float halo = pow( max( 0.0, 1.0 - length( vUv ) ), 3.2 );
  vec3 colour = vec3( 1.0, 0.42, 0.08 ) * body + vec3( 1.0, 0.85, 0.5 ) * core + vec3( 0.5, 0.2, 0.05 ) * halo;
  gl_FragColor = vec4( colour * flicker * vPower, 1.0 );
  #include <colorspace_fragment>
}`;

export function createFlames(capacity) {
  const geometry = quad();
  const attribute = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, capacity) * 4), 4);
  geometry.setAttribute('lamp', attribute);
  geometry.instanceCount = 0;
  const uniforms = { time: { value: 0 } };
  const material = new THREE.ShaderMaterial({ vertexShader: flameVertex, fragmentShader: flameFragment, uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 11;
  return {
    mesh,
    update(time, flames) {
      uniforms.time.value = time % 3600;
      flames.forEach((flame, i) => attribute.setXYZW(i, flame.x, flame.y, flame.z, flame.power));
      geometry.instanceCount = flames.length;
      mesh.visible = flames.length > 0;
      attribute.needsUpdate = true;
    },
    dispose() {
      geometry.dispose();
      retire(material);
    },
  };
}
