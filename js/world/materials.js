import * as THREE from 'three';
import { lit } from '../fx/lit.js';
import { getTexture } from '../textures/index.js';

const TEXTURED = ['plaster', 'darkWood', 'planks', 'clay', 'floorTile', 'roofTile', 'stone', 'bark', 'thatch', 'carvedDoor', 'carvedFrieze'];
const CASTERS = new Set(['earth', 'plaster', 'roofTile', 'thatch', 'planks', 'stone', 'bark']);
const FOLIAGE = ['frond', 'leafCluster', 'grassTuft'];

// Parts drawn many times over (doors, drawers) need materials of their own. Sharing one with the walls
// makes three.js look its program up again at every switch between the two.
const REPEATED = new Set(['carvedDoor', 'planks', 'darkWood', 'cloth']);

let library = null;

function createLibrary() {
  const materials = {};
  const repeated = {};
  const bumpy = [];

  const keep = (name, make, normalMap) => {
    for (const set of REPEATED.has(name) ? [materials, repeated] : [materials]) {
      const material = make();
      if (normalMap) bumpy.push([material, normalMap]);
      material.shadowSide = THREE.DoubleSide;
      set[name] = material;
    }
  };

  for (const name of TEXTURED) {
    const { map, normalMap } = getTexture(name);
    keep(name, () => lit(new THREE.MeshLambertMaterial({ map, vertexColors: true })), normalMap);
  }
  for (const [name, source] of [['earth', 'earth'], ['stoneWet', 'stone']]) {
    const { map, normalMap } = getTexture(source);
    keep(name, () => lit(new THREE.MeshPhongMaterial({ map, vertexColors: true, specular: 0x9fb4d8, shininess: 70 }), { wet: true }), normalMap);
  }
  const { map: weave, normalMap: weaveNormal } = getTexture('clay');
  keep('metal', () => lit(new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0xffd9a0, shininess: 38 })));
  keep('cloth', () => lit(new THREE.MeshLambertMaterial({ vertexColors: true })), weaveNormal);
  keep('ember', () => new THREE.MeshBasicMaterial({ map: weave, vertexColors: true }));
  for (const name of FOLIAGE) {
    keep(name, () => lit(new THREE.MeshLambertMaterial({ map: getTexture(name).map, vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide }), { sway: true }));
  }

  return {
    materials,
    repeated,
    casts: (name) => CASTERS.has(name),
    setQuality(level) {
      const wanted = level !== 'low';
      for (const [material, normalMap] of bumpy) {
        if (Boolean(material.normalMap) === wanted) continue;
        material.normalMap = wanted ? normalMap : null;
        material.needsUpdate = true;
      }
    },
  };
}

// One set for the lobby and every match.
export const getMaterials = () => (library ??= createLibrary());
