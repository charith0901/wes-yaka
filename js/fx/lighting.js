import * as THREE from 'three';
import { LAMP_LIGHTS, adoptLit, litUniforms } from './lit.js';

export const MOON_DIRECTION = new THREE.Vector3(-0.52, 0.68, 0.52).normalize();

const REFRESH = { high: 1 / 30, medium: 1 / 15, low: 1 / 6 };
const LAMP_COLOUR = new THREE.Color(1, 0.64, 0.33);

export function configureRenderer(renderer) {
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
}

export function createLighting({ scene, bounds, house, rooms, quality }) {
  const group = new THREE.Group();
  const court = rooms.get('courtyard');
  litUniforms.courtyard.value.set(court.minX, court.minZ, court.maxX, court.maxZ);
  litUniforms.houseLow.value.set(house.minX, -0.3, house.minZ);
  litUniforms.houseHigh.value.set(house.maxX, 6.23, house.maxZ);
  const porch = rooms.get('gallery');
  litUniforms.gallery.value.set(porch.minX, porch.minZ, porch.maxX, porch.maxZ);
  const sky = new THREE.HemisphereLight(0x7f96c4, 0x3c3630, 1.25);
  const moon = new THREE.DirectionalLight(0x9db8ea, 3.4);
  const centre = new THREE.Vector3((bounds.minX + bounds.maxX) / 2, 0, (bounds.minZ + bounds.maxZ) / 2);
  const reach = 26;
  const texel = (reach * 2) / 1024;
  const across = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), MOON_DIRECTION).normalize();
  const upward = new THREE.Vector3().crossVectors(MOON_DIRECTION, across);
  moon.position.copy(centre).addScaledVector(MOON_DIRECTION, 60);
  moon.target.position.copy(centre);
  moon.castShadow = true;
  moon.shadow.mapSize.set(1024, 1024);
  Object.assign(moon.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 140 });
  moon.shadow.bias = -0.0003;
  moon.shadow.normalBias = 0.05;
  moon.shadow.autoUpdate = false;
  moon.shadow.needsUpdate = true;
  group.add(sky, moon, moon.target);

  const lamps = Array.from({ length: LAMP_LIGHTS }, () => {
    const light = new THREE.PointLight(LAMP_COLOUR, 0, 14, 1.45);
    group.add(light);
    return { light, source: null, strength: 0 };
  });

  const previousFog = scene.fog;
  const previousBackground = scene.background;
  scene.fog = new THREE.FogExp2(0x070b13, 0.026);
  scene.background = null;
  scene.add(group);

  let refresh = REFRESH[quality];
  let sinceShadow = 0;
  let gloom = 0;
  let night = 0;

  function aimMoon(eye) {
    const a = Math.round(eye.dot(across) / texel) * texel;
    const b = Math.round(eye.dot(upward) / texel) * texel;
    moon.target.position.copy(across).multiplyScalar(a).addScaledVector(upward, b);
    moon.position.copy(moon.target.position).addScaledVector(MOON_DIRECTION, 70);
  }

  function place(slot, source) {
    slot.source = source;
    if (!source) return;
    slot.light.position.set(source.x, source.y + 0.12, source.z);
    const index = lamps.indexOf(slot);
    const room = rooms.get(source.room);
    const low = litUniforms.lampLow.value[index];
    const high = litUniforms.lampHigh.value[index];
    if (!room) {
      low.set(-999, -999, -999);
      high.set(999, 999, 999);
      return;
    }
    low.set(room.minX, room.minY - 0.4, room.minZ);
    high.set(room.maxX, room.maxY, room.maxZ);
  }

  function assign(sources, eye) {
    const nearest = sources
      .map((source) => ({ source, distance: (source.x - eye.x) ** 2 + ((source.y - eye.y) * 2) ** 2 + (source.z - eye.z) ** 2 }))
      .sort((a, b) => a.distance - b.distance)
      .slice(0, LAMP_LIGHTS)
      .map((entry) => entry.source);
    for (const slot of lamps) {
      if (slot.source && !nearest.includes(slot.source)) {
        slot.source = null;
        slot.strength = 0;
      }
    }
    for (const source of nearest) {
      if (lamps.some((slot) => slot.source === source)) continue;
      const free = lamps.find((slot) => !slot.source);
      place(free, source);
      free.strength = 0;
    }
  }

  return {
    group,
    adopt: adoptLit,
    refreshShadow() {
      sinceShadow = refresh;
    },
    setQuality(level) {
      refresh = REFRESH[level];
    },
    update(dt, time, { eye, sources, blackout, flash, nightSight }) {
      gloom += ((blackout ? 1 : 0) - gloom) * Math.min(1, dt * 2.5);
      night += ((nightSight ? 1 : 0) - night) * Math.min(1, dt * 3);
      litUniforms.roomLift.value = 0.4 + gloom * 0.15 + night * 0.5;
      assign(sources, eye);
      for (const slot of lamps) {
        slot.strength = Math.min(1, slot.strength + dt * 3);
        const seed = slot.light.position.x * 3 + slot.light.position.z;
        const flicker = 0.92 + 0.05 * Math.sin(time * 11 + seed) + 0.05 * Math.sin(time * 17.3 + seed * 2);
        slot.light.intensity = slot.source ? (slot.source.intensity ?? 13) * slot.strength * flicker * (slot.source.power ?? 1) : 0;
      }
      sky.intensity = 1.25 - gloom * 0.6 + flash * 2.2;
      moon.intensity = 3.4 - gloom * 0.9 + flash * 2.5;
      scene.fog.color.setRGB(0.006 + gloom * 0.004 + flash * 0.05, 0.0095 - gloom * 0.002 + flash * 0.06, 0.018 - gloom * 0.004 + flash * 0.09);
      scene.fog.density = 0.026 + gloom * 0.022;
      litUniforms.eyeGlow.value.setRGB(0.34 + gloom * 0.03, 0.37 - gloom * 0.09, 0.46 - gloom * 0.15);
      litUniforms.skyGlow.value.setRGB(0.05 + flash * 0.5, 0.07 + flash * 0.55, 0.115 + flash * 0.7);
      litUniforms.cellarLift.value.setRGB(2.9 + gloom * 1.9, 2.45 + gloom * 1.6, 1.95 + gloom * 1.4);
      litUniforms.wetTime.value = time % 3600;
      sinceShadow += dt;
      if (sinceShadow >= refresh) {
        sinceShadow = 0;
        aimMoon(eye);
        moon.shadow.needsUpdate = true;
      }
    },
    dispose() {
      scene.remove(group);
      scene.fog = previousFog;
      scene.background = previousBackground;
      moon.dispose();
      for (const { light } of lamps) light.dispose();
    },
  };
}
