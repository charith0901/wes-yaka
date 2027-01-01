import * as THREE from 'three';
import { retire } from '../core/renderer.js';

const AREA = new THREE.Vector3(17, 11, 17);

function seeds(count) {
  const data = new Float32Array(count * 4);
  for (let i = 0; i < data.length; i++) data[i] = Math.random();
  return new THREE.InstancedBufferAttribute(data, 4);
}

function instancedQuad(count) {
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  geometry.setAttribute('seed', seeds(count));
  geometry.instanceCount = count;
  return geometry;
}

const cover = `
uniform sampler2D roofMap;
uniform vec4 roofArea;
float roofAt( vec2 p ) {
  vec2 uv = ( p - roofArea.xy ) / roofArea.zw;
  if ( uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0 ) return -10.0;
  return texture2D( roofMap, uv ).r;
}`;

const rainVertex = `
attribute vec4 seed;
uniform float time;
uniform vec3 area;
uniform vec3 eye;
varying vec2 vUv;
varying float strength;
${cover}
void main() {
  vec3 wind = vec3( 1.1, -10.5 - seed.w * 2.5, 0.5 );
  vec3 drop = seed.xyz * area + wind * time;
  drop = mod( drop - eye + area * 0.5, area ) - area * 0.5 + eye;
  vec3 toEye = eye - drop;
  float range = length( toEye );
  vec3 along = normalize( wind );
  vec3 side = normalize( cross( along, toEye ) );
  float width = 0.0045 + range * 0.0011;
  vec3 place = drop + side * position.x * width - along * position.y * ( 0.32 + seed.w * 0.22 );
  float open = step( roofAt( drop.xz ), drop.y ) * step( 0.0, drop.y );
  strength = open * smoothstep( 0.35, 1.4, range ) * ( 1.0 - smoothstep( 6.0, 8.5, range ) );
  vUv = vec2( position.x + 0.5, position.y );
  gl_Position = strength > 0.0 ? projectionMatrix * viewMatrix * vec4( place, 1.0 ) : vec4( 2.0, 2.0, 2.0, 1.0 );
}`;

const rainFragment = `
varying vec2 vUv;
varying float strength;
uniform vec3 colour;
void main() {
  float shape = ( 1.0 - abs( vUv.x * 2.0 - 1.0 ) ) * sin( vUv.y * 3.1416 );
  gl_FragColor = vec4( colour, shape * strength * 0.3 );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const splashVertex = `
attribute vec4 seed;
uniform float time;
uniform vec3 eye;
varying vec2 vUv;
varying float age;
${cover}
void main() {
  float cycle = time * ( 1.6 + seed.w ) + seed.z * 7.0;
  float turn = floor( cycle );
  age = fract( cycle );
  vec2 jitter = fract( seed.xy + turn * vec2( 0.618, 0.414 ) );
  vec2 spot = floor( eye.xz ) + ( jitter - 0.5 ) * 15.0;
  float open = step( roofAt( spot ), -1.0 );
  vUv = vec2( position.x, position.y - 0.5 ) * 2.0;
  float size = 0.05 + age * 0.15;
  vec3 place = vec3( spot.x + vUv.x * size, 0.03, spot.y - vUv.y * size );
  gl_Position = open > 0.0 ? projectionMatrix * viewMatrix * vec4( place, 1.0 ) : vec4( 2.0, 2.0, 2.0, 1.0 );
}`;

const splashFragment = `
varying vec2 vUv;
varying float age;
uniform vec3 colour;
void main() {
  float ring = 1.0 - smoothstep( 0.0, 0.2, abs( length( vUv ) - 0.75 ) );
  gl_FragColor = vec4( colour, ring * ( 1.0 - age ) * 0.42 );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const dripVertex = `
attribute vec4 seed;
attribute vec4 spout;
uniform float time;
uniform vec3 eye;
varying vec2 vUv;
varying float strength;
void main() {
  float fall = sqrt( spout.w * 2.0 / 9.8 );
  float t = mod( time + seed.x * 5.0, fall + seed.y * 0.5 );
  float y = spout.y - 4.9 * t * t;
  vec3 drop = vec3( spout.x, y, spout.z );
  vec3 toEye = eye - drop;
  float range = length( toEye );
  vec3 side = normalize( vec3( toEye.z, 0.0, - toEye.x ) );
  vec3 place = drop + side * position.x * ( 0.008 + range * 0.0012 ) + vec3( 0.0, position.y * ( 0.05 + t * 0.32 ), 0.0 );
  strength = step( spout.y - spout.w, y ) * ( 1.0 - smoothstep( 9.0, 15.0, range ) );
  vUv = vec2( position.x + 0.5, position.y );
  gl_Position = strength > 0.0 ? projectionMatrix * viewMatrix * vec4( place, 1.0 ) : vec4( 2.0, 2.0, 2.0, 1.0 );
}`;

const COUNTS = {
  high: { rain: 2400, splash: 240, drip: 1 },
  medium: { rain: 1300, splash: 130, drip: 0.6 },
  low: { rain: 600, splash: 60, drip: 0.3 },
};

export function buildRoofMap(roofHeightAt, bounds, size = 192) {
  const data = new Float32Array(size * size);
  const width = bounds.maxX - bounds.minX;
  const depth = bounds.maxZ - bounds.minZ;
  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      const x = bounds.minX + ((column + 0.5) / size) * width;
      const z = bounds.minZ + ((row + 0.5) / size) * depth;
      data[row * size + column] = roofHeightAt(x, z);
    }
  }
  const texture = new THREE.DataTexture(data, size, size, THREE.RedFormat, THREE.FloatType);
  texture.needsUpdate = true;
  return { texture, area: new THREE.Vector4(bounds.minX, bounds.minZ, width, depth) };
}

export function createRain({ roofMap, eaves, quality }) {
  const group = new THREE.Group();
  const shared = {
    time: { value: 0 },
    eye: { value: new THREE.Vector3() },
    area: { value: AREA },
    roofMap: { value: roofMap.texture },
    roofArea: { value: roofMap.area },
    colour: { value: new THREE.Color(0.32, 0.4, 0.52) },
  };
  const make = (geometry, vertexShader, fragmentShader) => {
    const material = new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: shared, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = 8;
    group.add(mesh);
    return mesh;
  };
  const rain = make(instancedQuad(COUNTS.high.rain), rainVertex, rainFragment);
  const splash = make(instancedQuad(COUNTS.high.splash), splashVertex, splashFragment);
  const spouts = [];
  for (const eave of eaves) {
    const length = Math.hypot(eave.x2 - eave.x1, eave.z2 - eave.z1);
    const count = Math.round(length / 0.28);
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const x = eave.x1 + (eave.x2 - eave.x1) * t;
      const z = eave.z1 + (eave.z2 - eave.z1) * t;
      if (eave.coveredAt(x, z)) continue;
      spouts.push([x, eave.y, z, eave.y - eave.groundAt(x, z)]);
    }
  }
  spouts.sort(() => Math.random() - 0.5);
  const dripGeometry = instancedQuad(Math.max(1, spouts.length));
  dripGeometry.setAttribute('spout', new THREE.InstancedBufferAttribute(new Float32Array(spouts.length ? spouts.flat() : [0, -50, 0, 1]), 4));
  const drip = make(dripGeometry, dripVertex, rainFragment);

  const setQuality = (level) => {
    rain.geometry.instanceCount = COUNTS[level].rain;
    splash.geometry.instanceCount = COUNTS[level].splash;
    drip.geometry.instanceCount = Math.ceil(spouts.length * COUNTS[level].drip);
  };
  setQuality(quality);

  return {
    group,
    setQuality,
    update(time, eye, flash) {
      shared.time.value = time % 3600;
      shared.eye.value.copy(eye);
      shared.colour.value.setRGB(0.32 + flash * 0.6, 0.4 + flash * 0.65, 0.52 + flash * 0.7);
      splash.visible = eye.y < 4 && eye.y > 0;
    },
    dispose() {
      roofMap.texture.dispose();
      for (const mesh of [rain, splash, drip]) {
        mesh.geometry.dispose();
        retire(mesh.material);
      }
    },
  };
}
