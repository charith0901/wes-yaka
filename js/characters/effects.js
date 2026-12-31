import * as THREE from 'three';

const VERTEX = `
attribute vec4 seed;
uniform float uAge;
uniform float uScale;
uniform float uHeight;
varying float vAlpha;
varying float vEmber;
void main() {
  float birth = seed.x * 0.55;
  float life = clamp((uAge - birth) / (0.32 + seed.y * 0.3), 0.0, 1.0);
  float alive = step(birth, uAge) * step(life, 0.999);
  vEmber = step(0.55, seed.z);
  float angle = seed.w * 6.2831 + life * (2.0 + seed.y * 2.0);
  float reach = mix(0.22, 0.62, seed.y) * (0.45 + life * mix(0.8, 1.2, vEmber));
  vec3 p = vec3(cos(angle) * reach, (seed.x * 1.2 + 0.05) * uHeight * 0.75 + life * mix(0.35, 0.9, vEmber), sin(angle) * reach);
  vec4 view = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * view;
  float size = mix(0.62 * (0.4 + life), 0.05 * (1.0 - life * 0.6), vEmber);
  gl_PointSize = min(size * uScale / max(0.25, -view.z), 220.0);
  vAlpha = alive * mix(sin(life * 3.1416) * 0.42, 1.0 - life, vEmber);
}
`;

const FRAGMENT = `
uniform vec3 uColor;
varying float vAlpha;
varying float vEmber;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float soft = 1.0 - smoothstep(0.0, 1.0, d);
  float a = soft * vAlpha;
  if (a < 0.004) discard;
  vec3 color = mix(vec3(0.028, 0.02, 0.024), uColor * 2.4, vEmber);
  gl_FragColor = vec4(color * a, mix(a, 0.0, vEmber));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const size = new THREE.Vector2();

function fitPoints(points) {
  points.onBeforeRender = (renderer, scene, camera) => {
    renderer.getDrawingBufferSize(size);
    points.material.uniforms.uScale.value = size.y * 0.5 * camera.projectionMatrix.elements[5];
    points.material.uniformsNeedUpdate = true;
  };
}

export function createSmoke(count = 46) {
  const geometry = new THREE.BufferGeometry();
  const seeds = new Float32Array(count * 4);
  for (let i = 0; i < seeds.length; i += 1) seeds[i] = (Math.sin(i * 127.1 + 3.7) * 43758.5453) % 1;
  for (let i = 0; i < seeds.length; i += 1) seeds[i] = Math.abs(seeds[i]);
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute('seed', new THREE.BufferAttribute(seeds, 4));
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.1, 0), 2);
  const material = new THREE.ShaderMaterial({
    uniforms: { uAge: { value: 0 }, uScale: { value: 500 }, uHeight: { value: 1.9 }, uColor: { value: new THREE.Color(0xff6a1a) } },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  const points = new THREE.Points(geometry, material);
  points.renderOrder = 5;
  points.visible = false;
  fitPoints(points);
  return points;
}

const FLY_VERTEX = `
attribute vec4 seed;
uniform float uTime;
uniform float uScale;
varying float vGlow;
varying float vCore;
void main() {
  vCore = seed.w;
  float t = uTime * (0.6 + seed.x * 0.8) + seed.y * 40.0;
  vec3 drift = vec3(sin(t * 1.3), sin(t * 1.9 + 1.0), cos(t * 1.1)) * (0.12 + seed.z * 0.2) * (1.0 - vCore);
  vec4 view = modelViewMatrix * vec4(position + drift, 1.0);
  gl_Position = projectionMatrix * view;
  float pulse = 0.75 + 0.25 * sin(uTime * 3.2 + seed.y * 20.0);
  vGlow = mix(pow(max(0.0, sin(t * 1.7)), 2.0), pulse, vCore);
  gl_PointSize = min(mix(0.045, 0.85 * pulse, vCore) * uScale / max(0.2, -view.z), 320.0);
}
`;

const FLY_FRAGMENT = `
varying float vGlow;
varying float vCore;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float halo = pow(max(0.0, 1.0 - d), mix(1.5, 2.6, vCore));
  float hot = smoothstep(0.22, 0.0, d);
  vec3 color = mix(vec3(0.75, 1.0, 0.25), vec3(1.0, 1.0, 0.8), hot);
  gl_FragColor = vec4(color * (halo * 0.9 + hot) * vGlow, 0.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export function createFireflyGlow(motes = 9) {
  const count = motes + 1;
  const seeds = new Float32Array(count * 4);
  for (let i = 0; i < count; i += 1) {
    for (let k = 0; k < 3; k += 1) seeds[i * 4 + k] = Math.abs((Math.sin(i * 91.7 + k * 37.3) * 9871.31) % 1);
    seeds[i * 4 + 3] = i === 0 ? 1 : 0;
  }
  const geometry = new THREE.BufferGeometry();
  const position = new Float32Array(count * 3);
  position[1] = -0.012;
  position[2] = -0.045;
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('seed', new THREE.BufferAttribute(seeds, 4));
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1);
  const material = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uScale: { value: 500 } },
    vertexShader: FLY_VERTEX,
    fragmentShader: FLY_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
  });
  const points = new THREE.Points(geometry, material);
  points.renderOrder = 6;
  fitPoints(points);
  return points;
}
