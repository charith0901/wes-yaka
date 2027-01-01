import * as THREE from 'three';
import { getTexture } from '../textures/index.js';
import { retire } from '../core/renderer.js';

const vertexShader = `
attribute vec4 place;
attribute vec4 tint;
attribute vec2 spin;
varying vec2 vUv;
varying vec4 vTint;
varying float vAdd;
void main() {
  vec4 view = viewMatrix * vec4( place.xyz, 1.0 );
  float c = cos( spin.x );
  float s = sin( spin.x );
  view.xy += mat2( c, s, - s, c ) * position.xy * place.w;
  vUv = uv;
  vTint = tint;
  vTint.a *= smoothstep( 0.25, 1.0, - view.z );
  vAdd = spin.y;
  gl_Position = projectionMatrix * view;
}`;

const fragmentShader = `
uniform sampler2D map;
varying vec2 vUv;
varying vec4 vTint;
varying float vAdd;
void main() {
  float puff = texture2D( map, vUv ).a;
  float glow = pow( max( 0.0, 1.0 - length( vUv * 2.0 - 1.0 ) ), 2.2 );
  float alpha = mix( puff, glow, vAdd ) * vTint.a;
  gl_FragColor = vec4( vTint.rgb, 1.0 );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor = vec4( gl_FragColor.rgb * alpha, alpha * ( 1.0 - vAdd ) );
}`;

const smoke = (colour, options) => ({ colour, glow: 0, ...options });
const spark = (colour, options) => ({ colour, glow: 1, ...options });

export const BURSTS = {
  transform: [
    smoke([0.05, 0.03, 0.04], { count: 20, speed: 1.3, rise: 0.9, size: [0.5, 1.5], life: 1.7, alpha: 0.85, spread: 0.35 }),
    spark([1.6, 0.25, 0.08], { count: 18, speed: 2.1, rise: 1.4, size: [0.07, 0.02], life: 1.1, alpha: 1, spread: 0.3 }),
  ],
  revert: [smoke([0.16, 0.15, 0.17], { count: 14, speed: 0.9, rise: 0.7, size: [0.4, 1.2], life: 1.3, alpha: 0.6, spread: 0.3 })],
  hit: [
    spark([2, 1.3, 0.5], { count: 12, speed: 3, rise: 0.8, size: [0.09, 0.02], life: 0.45, alpha: 1, spread: 0.1, gravity: 4 }),
    smoke([0.42, 0.34, 0.26], { count: 6, speed: 0.9, rise: 0.3, size: [0.2, 0.7], life: 0.7, alpha: 0.5, spread: 0.12 }),
  ],
  chilli: [
    smoke([0.62, 0.1, 0.03], { count: 20, speed: 1.6, rise: 0.4, size: [0.25, 1.2], life: 1.5, alpha: 0.62, spread: 0.15 }),
    spark([1.7, 0.35, 0.1], { count: 12, speed: 2, rise: 0.6, size: [0.04, 0.02], life: 0.8, alpha: 0.9, spread: 0.2, gravity: 2 }),
  ],
  incense: [smoke([0.44, 0.45, 0.5], { count: 16, speed: 0.4, rise: 0.8, size: [0.2, 1.1], life: 2.8, alpha: 0.36, spread: 0.2 })],
  incenseFound: [
    smoke([0.55, 0.06, 0.05], { count: 18, speed: 0.45, rise: 0.8, size: [0.2, 1.2], life: 3, alpha: 0.5, spread: 0.2 }),
    spark([1.8, 0.2, 0.08], { count: 12, speed: 0.6, rise: 1, size: [0.06, 0.02], life: 2, alpha: 1, spread: 0.3 }),
  ],
  mask: [
    spark([1.9, 1.2, 0.35], { count: 26, speed: 1.3, rise: 0.8, size: [0.08, 0.02], life: 1.5, alpha: 1, spread: 0.25 }),
    smoke([0.5, 0.4, 0.26], { count: 6, speed: 0.4, rise: 0.4, size: [0.3, 0.9], life: 1.4, alpha: 0.35, spread: 0.2 }),
  ],
  dust: [smoke([0.4, 0.34, 0.27], { count: 14, speed: 1.4, rise: 0.4, size: [0.25, 1.1], life: 1.2, alpha: 0.5, spread: 0.4 })],
  splash: [smoke([0.4, 0.5, 0.62], { count: 14, speed: 1.6, rise: 2.2, size: [0.1, 0.4], life: 0.8, alpha: 0.5, spread: 0.3, gravity: 6 })],
  net: [smoke([0.55, 0.55, 0.5], { count: 6, speed: 0.8, rise: 0.2, size: [0.2, 0.6], life: 0.6, alpha: 0.35, spread: 0.3 })],
  firefly: [spark([0.9, 1.8, 0.4], { count: 28, speed: 1, rise: 1.2, size: [0.09, 0.03], life: 2.2, alpha: 1, spread: 0.3 })],
  drum: [spark([1.5, 0.9, 0.3], { count: 10, speed: 1.8, rise: 0.2, size: [0.06, 0.02], life: 0.6, alpha: 0.8, spread: 0.2 })],
  shroud: [smoke([0.2, 0.04, 0.045], { count: 5, speed: 0.35, rise: 0.12, size: [1.3, 2.9], life: 1.5, alpha: 0.95, spread: 1.7 })],
  wisp: [smoke([0.24, 0.24, 0.26], { count: 1, speed: 0.05, rise: 0.4, size: [0.05, 0.34], life: 2.2, alpha: 0.2, spread: 0.01 })],
  hearth: [
    smoke([0.2, 0.19, 0.2], { count: 1, speed: 0.1, rise: 0.6, size: [0.25, 1.2], life: 3.6, alpha: 0.24, spread: 0.12 }),
    spark([1.8, 0.6, 0.12], { count: 1, speed: 0.15, rise: 0.8, size: [0.03, 0.01], life: 1.4, alpha: 0.9, spread: 0.16 }),
  ],
};

const LIMITS = { high: 220, medium: 130, low: 70 };

export function createParticles(quality) {
  const capacity = LIMITS.high;
  const live = [];
  const geometry = new THREE.InstancedBufferGeometry();
  const plane = new THREE.PlaneGeometry(1, 1);
  geometry.index = plane.index;
  geometry.setAttribute('position', plane.attributes.position);
  geometry.setAttribute('uv', plane.attributes.uv);
  const place = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(THREE.DynamicDrawUsage);
  const tint = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(THREE.DynamicDrawUsage);
  const spin = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 2), 2).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('place', place);
  geometry.setAttribute('tint', tint);
  geometry.setAttribute('spin', spin);
  geometry.instanceCount = 0;
  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: { map: { value: getTexture('puff').map } },
    transparent: true,
    depthWrite: false,
    premultipliedAlpha: true,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 9;
  let limit = LIMITS[quality];

  function emit(type, position, share = 1) {
    for (const recipe of BURSTS[type] ?? BURSTS.dust) {
      const count = Math.max(1, Math.round(recipe.count * share));
      for (let i = 0; i < count; i++) {
        if (live.length >= limit) live.shift();
        const angle = Math.random() * Math.PI * 2;
        const lift = Math.random() * 2 - 1;
        const flat = Math.sqrt(1 - lift * lift);
        const speed = recipe.speed * (0.4 + Math.random() * 0.6);
        live.push({
          recipe,
          age: 0,
          life: recipe.life * (0.7 + Math.random() * 0.5),
          x: position.x + (Math.random() - 0.5) * 2 * recipe.spread,
          y: position.y + (Math.random() - 0.5) * 2 * recipe.spread,
          z: position.z + (Math.random() - 0.5) * 2 * recipe.spread,
          vx: Math.cos(angle) * flat * speed,
          vy: lift * speed * 0.5 + recipe.rise * (0.6 + Math.random() * 0.5),
          vz: Math.sin(angle) * flat * speed,
          angle,
          turn: (Math.random() - 0.5) * 1.4,
        });
      }
    }
  }

  function update(dt, eye, light) {
    const drag = Math.exp(-dt * 1.9);
    for (let i = live.length - 1; i >= 0; i--) {
      const particle = live[i];
      particle.age += dt;
      if (particle.age >= particle.life) {
        live.splice(i, 1);
        continue;
      }
      particle.vx *= drag;
      particle.vz *= drag;
      particle.vy = particle.vy * Math.exp(-dt * 0.9) - (particle.recipe.gravity ?? 0) * dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.z += particle.vz * dt;
      particle.angle += particle.turn * dt;
      particle.range = (particle.x - eye.x) ** 2 + (particle.y - eye.y) ** 2 + (particle.z - eye.z) ** 2;
    }
    live.sort((a, b) => (b.range ?? 0) - (a.range ?? 0));
    live.forEach((particle, i) => {
      const { recipe } = particle;
      const t = particle.age / particle.life;
      const fade = Math.min(1, t * 8) * (1 - t) * recipe.alpha;
      const shade = recipe.glow ? 1 : light;
      place.setXYZW(i, particle.x, particle.y, particle.z, recipe.size[0] + (recipe.size[1] - recipe.size[0]) * Math.sqrt(t));
      tint.setXYZW(i, recipe.colour[0] * shade, recipe.colour[1] * shade, recipe.colour[2] * shade, fade);
      spin.setXY(i, particle.angle, recipe.glow);
    });
    geometry.instanceCount = live.length;
    mesh.visible = live.length > 0;
    if (!live.length) return;
    for (const attribute of [place, tint, spin]) {
      attribute.clearUpdateRanges();
      attribute.addUpdateRange(0, live.length * attribute.itemSize);
      attribute.needsUpdate = true;
    }
  }

  return {
    mesh,
    emit,
    update,
    setQuality(level) {
      limit = LIMITS[level];
      live.length = Math.min(live.length, limit);
    },
    dispose() {
      geometry.dispose();
      plane.dispose();
      retire(material);
    },
  };
}
