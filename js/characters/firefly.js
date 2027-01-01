import * as THREE from 'three';
import { Builder } from './builder.js';
import { sharedMaterial } from './material.js';
import { createFireflyGlow } from './effects.js';
import { retire } from '../core/renderer.js';

let body = null;
let wing = null;

function shapes() {
  if (body) return;
  const b = new Builder(1);
  b.loft([[0, 0, 0.03, 0.013, 0.013], [0, 0, 0.01, 0.018, 0.016], [0, -0.004, -0.02, 0.016, 0.014]], { color: 0x3a2418, gloss: 0.7, reference: [1, 0, 0], round: 9, steps: 4, dome: 0.006 });
  b.loft([[0, -0.005, -0.018, 0.016, 0.014], [0, -0.012, -0.05, 0.017, 0.015], [0, -0.018, -0.075, 0.006, 0.006]], { color: 0xd8ff5a, glow: 1, reference: [1, 0, 0], round: 9, steps: 5, dome: 0.004 });
  b.ball([0, 0.003, 0.043], 0.013, { color: 0x24160f, gloss: 0.8, round: 9, rings: 6 });
  for (const s of [-1, 1]) {
    b.ball([s * 0.009, 0.008, 0.05], 0.005, { color: 0xf5ffd0, gloss: 1, glow: 0.3, round: 6, rings: 4 });
    b.loft([[s * 0.004, 0.012, 0.05, 0.001, 0.001], [s * 0.014, 0.028, 0.07, 0.001, 0.001]], { color: 0x24160f, round: 3, steps: 2 });
  }
  body = b.geometry();
  const w = new Builder(1);
  w.loft([[0.006, 0, 0.01, 0.004, 0.001], [0.05, 0, -0.012, 0.02, 0.0012], [0.092, 0, -0.03, 0.016, 0.001], [0.108, 0, -0.036, 0.003, 0.001]], { color: 0xcfe8c0, glow: 0.12, gloss: 0.8, round: 8, steps: 7, reference: [0, 0, 1] });
  wing = w.geometry();
}

export class Firefly {
  constructor(quality) {
    shapes();
    this.group = new THREE.Group();
    this.fly = new THREE.Group();
    const material = sharedMaterial(quality);
    this.fly.add(new THREE.Mesh(body, material));
    this.wings = [1, -1].map((s) => {
      const pivot = new THREE.Group();
      pivot.scale.x = s;
      pivot.position.y = 0.014;
      const mesh = new THREE.Mesh(wing, material);
      pivot.add(mesh);
      this.fly.add(pivot);
      return mesh;
    });
    this.glow = createFireflyGlow(quality === 'low' ? 4 : 9);
    this.fly.add(this.glow);
    this.group.add(this.fly);
    this.time = 0;
  }

  update(dt, speed) {
    this.time += dt;
    const t = this.time;
    this.fly.position.set(Math.sin(t * 1.3) * 0.1, 1.35 + Math.sin(t * 2.1) * 0.09, Math.cos(t * 0.9) * 0.08);
    this.fly.rotation.set(Math.min(0.4, Math.abs(speed) * 0.08), Math.sin(t * 0.8) * 0.4, Math.sin(t * 1.3) * 0.18);
    const beat = Math.sin(t * 70) * 0.75 + 0.25;
    for (const w of this.wings) w.rotation.z = beat;
    this.glow.material.uniforms.uTime.value = t;
  }

  dispose() {
    this.glow.geometry.dispose();
    retire(this.glow.material);
  }
}
