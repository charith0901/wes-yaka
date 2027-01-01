import * as THREE from 'three';
import { retire } from '../core/renderer.js';

const vertexShader = `
attribute vec4 mark;
attribute float fresh;
varying vec2 vUv;
varying float vFresh;
void main() {
  float c = cos( mark.w );
  float s = sin( mark.w );
  vec2 p = position.xy * vec2( 0.09, 0.17 );
  vUv = position.xy;
  vFresh = fresh;
  gl_Position = projectionMatrix * viewMatrix * vec4( mark.x + p.x * c - p.y * s, mark.y + 0.03, mark.z - p.x * s - p.y * c, 1.0 );
}`;

const fragmentShader = `
varying vec2 vUv;
varying float vFresh;
float oval( vec2 p, vec2 centre, vec2 size ) { return smoothstep( 1.0, 0.65, length( ( p - centre ) / size ) ); }
void main() {
  float foot = max( oval( vUv, vec2( 0.0, 0.18 ), vec2( 0.62, 0.42 ) ), oval( vUv, vec2( 0.05, -0.52 ), vec2( 0.42, 0.38 ) ) );
  foot = max( foot, oval( vUv, vec2( 0.05, -0.15 ), vec2( 0.36, 0.5 ) ) );
  for ( int i = 0; i < 4; i ++ ) foot = max( foot, oval( vUv, vec2( -0.5 + float( i ) * 0.32, 0.78 ), vec2( 0.17, 0.14 ) ) );
  gl_FragColor = vec4( vec3( 1.0, 0.12, 0.05 ) * foot * vFresh, 1.0 );
  #include <colorspace_fragment>
}`;

const CAPACITY = 160;

export function createFootprints() {
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  const mark = new THREE.InstancedBufferAttribute(new Float32Array(CAPACITY * 4), 4);
  const fresh = new THREE.InstancedBufferAttribute(new Float32Array(CAPACITY), 1);
  geometry.setAttribute('mark', mark);
  geometry.setAttribute('fresh', fresh);
  const material = new THREE.ShaderMaterial({ vertexShader, fragmentShader, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.visible = false;
  return {
    mesh,
    update(prints = []) {
      const shown = prints.slice(-CAPACITY);
      mesh.visible = shown.length > 0;
      if (!shown.length) return;
      shown.forEach((print, i) => {
        mark.setXYZW(i, print.x, print.y ?? 0, print.z, print.yaw ?? 0);
        fresh.setX(i, print.fresh ?? 1);
      });
      geometry.instanceCount = shown.length;
      mark.needsUpdate = true;
      fresh.needsUpdate = true;
    },
    dispose() {
      geometry.dispose();
      retire(material);
    },
  };
}
