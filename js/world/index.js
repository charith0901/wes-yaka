import * as THREE from 'three';
import { Builder, tone } from './builder.js';
import { createCarvings, createDoors } from './doors.js';
import { getMaterials } from './materials.js';
import { castPartly, createFrontToBack, createShadowCaster } from './merge.js';
import { createStorage } from './storage.js';
import { buildLampStands, buildProps } from './props.js';
import { buildFloors, buildFrames, buildRoofs, buildStairs, buildWalls } from './structure.js';
import { buildYard } from './yard.js';

function createBell(layout, materials, group) {
  const b = new Builder();
  const brass = tone('#c89a44');
  b.lathe('metal', 0, -0.62, 0, [[0.25, 0], [0.245, 0.05], [0.18, 0.16], [0.15, 0.36], [0.11, 0.48], [0.03, 0.54], [0.03, 0.62]], 16, { color: brass, cover: false });
  b.lathe('metal', 0, -0.7, 0, [[0.02, 0], [0.05, 0.05], [0.014, 0.12]], 8, { color: tone('#5c4a30'), cover: false });
  const mesh = new THREE.Mesh(b.build()[0].geometry, materials.metal);
  mesh.position.set(layout.bell.x + 0.82, layout.bell.height - 0.28, layout.bell.z);
  mesh.receiveShadow = true;
  group.add(mesh);
  let ringing = 0;
  return {
    ring() {
      ringing = 1;
    },
    update(dt, time) {
      ringing *= Math.exp(-dt * 0.55);
      mesh.rotation.z = Math.sin(time * 6) * 0.55 * ringing + Math.sin(time * 0.9) * 0.015;
    },
    dispose: () => mesh.geometry.dispose(),
  };
}

function describeRooms(layout) {
  const rooms = new Map();
  for (const room of layout.rooms) {
    const { x0, z0, x1, z1 } = room.bounds;
    const spill = room.id === 'verandah' ? 8 : 0;
    rooms.set(room.id, { minX: x0 - spill, maxX: x1 + spill, minZ: z0, maxZ: z1 + spill, minY: room.y, maxY: room.y + room.height });
  }
  return rooms;
}

let built = null;

function buildHouse(layout, library) {
  const builder = new Builder();
  buildWalls(builder, layout);
  buildFloors(builder, layout);
  const { eaves, roofHeightAt } = buildRoofs(builder);
  buildStairs(builder, layout);
  buildFrames(builder, layout);
  buildProps(builder, layout);
  buildLampStands(builder, layout);
  const shadowed = buildYard(builder, layout);

  const zones = new Map();
  const solid = [];
  let walls = null;
  for (const { zone, material, geometry } of builder.build()) {
    const mesh = new THREE.Mesh(geometry, library.materials[material]);
    mesh.name = `${zone}-${material}`;
    mesh.receiveShadow = material !== 'ember';
    if (zone === 'foliage') castPartly(mesh, shadowed[material]);
    if (zone === 'house' && library.casts(material)) solid.push(geometry);
    if (zone === 'house' && material === 'plaster') {
      mesh.renderOrder = -1;
      walls = createFrontToBack(geometry);
    }
    mesh.matrixAutoUpdate = false;
    if (!zones.has(zone)) zones.set(zone, new THREE.Group());
    zones.get(zone).add(mesh);
  }
  return { zones, walls, caster: createShadowCaster(solid), eaves, roofHeightAt };
}

// The house itself never changes, so the lobby and every match share one.
function getHouse(layout, library) {
  built ??= buildHouse(layout, library);
  built.walls.reset();
  for (const zone of built.zones.values()) for (const mesh of zone.children) mesh.visible = true;
  return built;
}

export function createWorld({ scene, layout, quality = 'high' }) {
  const group = new THREE.Group();
  const library = getMaterials();
  const { materials, repeated } = library;
  const { zones, walls, caster, eaves, roofHeightAt } = getHouse(layout, library);
  for (const zone of zones.values()) group.add(zone);
  group.add(caster);

  const doors = createDoors({ layout, materials: repeated, group });
  const carvings = createCarvings({ layout, materials, doors, group });
  const storage = createStorage({ materials: repeated, group });
  const bell = createBell(layout, materials, group);
  const lamps = new Map(layout.lamps.map((lamp) => [lamp.id, { ...lamp, on: false, power: 1 }]));
  const yard = layout.rooms.find((room) => room.id === 'yard').bounds;
  const hearth = layout.props.find((prop) => prop.type === 'hearth');
  const eye = new THREE.Vector3();
  let time = 0;
  let lush = true;

  const show = (zone, visible) => {
    if (zones.has(zone)) zones.get(zone).visible = visible;
  };

  scene.add(group);

  const world = {
    group,
    blackout: false,
    surroundings: {
      bounds: { minX: yard.x0, maxX: yard.x1, minZ: yard.z0, maxZ: yard.z1 },
      house: { minX: -13.9, maxX: 13.9, minZ: -11.9, maxZ: 11.9 },
      rooms: describeRooms(layout),
      lamps,
      eaves,
      roofHeightAt,
      fireflyHomes: [...layout.trees.filter((tree) => tree.type === 'mango'), { x: layout.well.x, z: layout.well.z }, { x: 0, z: 0 }].map(({ x, z }) => ({ x, y: 0.4, z })),
      hearths: hearth ? [{ x: hearth.x, y: hearth.y + 0.55, z: hearth.z + 0.05 }] : [],
    },
    setLamp(id, on) {
      const lamp = lamps.get(id);
      if (lamp) lamp.on = Boolean(on);
    },
    setDoor: doors.set,
    setContainer: storage.set,
    setMaskPlaced: carvings.place,
    setMaskSet: carvings.setNeeded,
    ringBell: bell.ring,
    setBlackout(on) {
      world.blackout = Boolean(on);
      if (on) for (const lamp of lamps.values()) lamp.on = false;
    },
    setQuality(level) {
      library.setQuality(level);
      lush = level !== 'low';
    },
    update(dt, view = {}) {
      time += dt;
      if (doors.update(dt)) carvings.follow();
      carvings.update(dt, time);
      storage.update(dt);
      bell.update(dt, time);
      const camera = view.camera;
      if (!camera) return;
      camera.getWorldPosition(eye);
      walls.sort(eye);
      show('cellar', eye.z < 0 && Math.abs(eye.x) < 9 && eye.y < 3);
      show('foliage', eye.y > -1);
      show('grass', lush && eye.y > -1);
      carvings.show(eye.z < 13 && eye.z > -19 && Math.abs(eye.x) < 9 && eye.y < 3.4);
    },
    dispose() {
      scene.remove(group);
      carvings.dispose();
      group.traverse((child) => child.isMesh && child.geometry.dispose());
      doors.dispose();
      storage.dispose();
      bell.dispose();
    },
  };
  world.setQuality(quality);
  return world;
}
