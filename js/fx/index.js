import * as THREE from 'three';
import { configureRenderer, createLighting, MOON_DIRECTION } from './lighting.js';
import { adoptLit, lit } from './lit.js';
import { createFireflies, createFlames } from './glow.js';
import { createFootprints } from './footprints.js';
import { createParticles } from './particles.js';
import { buildRoofMap, createRain } from './rain.js';
import { createSky } from './sky.js';

export { createFramePacer, createQualityScaler } from './quality.js';
export { adoptLit, configureRenderer, lit };

export function createFx({ scene, camera, world, quality = 'high', onThunder = () => {} }) {
  const { bounds, house, rooms, lamps, roofHeightAt, eaves, fireflyHomes, hearths } = world.surroundings;
  const group = new THREE.Group();
  const eye = new THREE.Vector3();
  const lighting = createLighting({ scene, bounds, house, rooms, quality });
  const sky = createSky(MOON_DIRECTION);
  const rain = createRain({ roofMap: buildRoofMap(roofHeightAt, bounds), eaves, quality });
  const particles = createParticles(quality);
  const fireflies = createFireflies(fireflyHomes, quality);
  const flames = createFlames(lamps.size + 8);
  const footprints = createFootprints();
  group.add(sky.mesh, rain.group, particles.mesh, fireflies.mesh, flames.mesh, footprints.mesh);
  scene.add(group);

  let time = 0;
  let nextStrike = 9;
  let strike = 9;
  let smokeClock = 0;
  let level = quality;

  function lightning(dt) {
    nextStrike -= dt;
    strike += dt;
    if (nextStrike <= 0) {
      nextStrike = 18 + Math.random() * 26;
      strike = 0;
      onThunder(0.8 + Math.random() * 2.2);
    }
    if (strike > 1.4) return 0;
    const first = Math.exp(-strike * 7);
    const second = strike > 0.42 ? 0.6 * Math.exp(-(strike - 0.42) * 5) : 0;
    return (first + second) * 0.32;
  }

  function wisps(dt, sources) {
    smokeClock += dt;
    const interval = level === 'low' ? 0.8 : 0.35;
    if (smokeClock < interval) return;
    smokeClock = 0;
    for (const source of [...sources, ...hearths]) {
      if ((source.x - eye.x) ** 2 + (source.z - eye.z) ** 2 > 90) continue;
      particles.emit(hearths.includes(source) ? 'hearth' : 'wisp', { x: source.x, y: source.y + 0.2, z: source.z });
    }
  }

  return {
    group,
    adopt: adoptLit,
    update(dt, view = {}) {
      time += dt;
      camera.getWorldPosition(eye);
      const flash = view.calm ? 0 : lightning(dt);
      const sources = [...lamps.values()].filter((lamp) => lamp.on);
      const lights = [...sources, ...(view.lights ?? [])];
      lighting.update(dt, time, { eye, sources: lights, blackout: world.blackout, flash });
      sky.update(time, flash);
      rain.update(time, eye, flash);
      wisps(dt, sources);
      particles.update(dt, eye, 0.3 + flash + (sources.length ? 0.2 : 0));
      fireflies.update(time);
      flames.update(time, sources);
      footprints.update(view.footprints);
    },
    burst(type, position) {
      particles.emit(type, position, level === 'low' ? 0.5 : 1);
    },
    setQuality(next) {
      level = next;
      for (const part of [lighting, rain, particles, fireflies]) part.setQuality(next);
    },
    dispose() {
      scene.remove(group);
      for (const part of [lighting, sky, rain, particles, fireflies, flames, footprints]) part.dispose();
    },
  };
}
