import * as THREE from 'three';
import { retire } from '../core/renderer.js';

const vertexShader = `
varying vec3 ray;
void main() {
  ray = position;
  vec4 clip = projectionMatrix * mat4( mat3( viewMatrix ) ) * vec4( position, 1.0 );
  gl_Position = clip.xyww;
}`;

const fragmentShader = `
varying vec3 ray;
uniform float time;
uniform float flash;
uniform vec3 moon;
uniform vec3 low;
uniform vec3 high;
float hash( vec2 p ) { return fract( sin( dot( p, vec2( 41.3, 289.1 ) ) ) * 43758.5453 ); }
float noise( vec2 p ) {
  vec2 i = floor( p );
  vec2 f = fract( p );
  f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( hash( i ), hash( i + vec2( 1.0, 0.0 ) ), f.x ), mix( hash( i + vec2( 0.0, 1.0 ) ), hash( i + 1.0 ), f.x ), f.y );
}
void main() {
  vec3 d = normalize( ray );
  float height = max( d.y, 0.0 );
  vec2 p = d.xz / ( height + 0.22 ) * 1.5 + time * vec2( 0.018, 0.011 );
  float cloud = noise( p ) * 0.55 + noise( p * 2.1 + 4.0 ) * 0.28 + noise( p * 4.3 + 9.0 ) * 0.17;
  float facing = max( dot( d, moon ), 0.0 );
  float disc = smoothstep( 0.9986, 0.9991, facing );
  float cover = smoothstep( 0.34, 0.72, cloud );
  vec3 colour = mix( low, high, smoothstep( 0.0, 0.55, height ) );
  colour = mix( colour, low * 1.25, cover * 0.8 );
  colour += vec3( 0.5, 0.6, 0.78 ) * ( pow( facing, 22.0 ) * 0.2 + pow( facing, 240.0 ) * 0.5 ) * ( 1.25 - cover * 0.75 );
  colour += vec3( 1.0, 0.95, 0.82 ) * disc * ( 1.0 - cover * 0.82 );
  colour += vec3( 0.5, 0.58, 0.8 ) * flash * ( 0.35 + cover * 0.75 );
  gl_FragColor = vec4( colour, 1.0 );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function createSky(moonDirection) {
  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      time: { value: 0 },
      flash: { value: 0 },
      moon: { value: moonDirection.clone().normalize() },
      low: { value: new THREE.Color(0.02, 0.03, 0.05) },
      high: { value: new THREE.Color(0.008, 0.013, 0.028) },
    },
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  return {
    mesh,
    update(time, flash) {
      material.uniforms.time.value = time;
      material.uniforms.flash.value = flash;
    },
    dispose() {
      mesh.geometry.dispose();
      retire(material);
    },
  };
}
