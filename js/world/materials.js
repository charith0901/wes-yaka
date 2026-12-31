import * as THREE from 'three';
import { lit } from '../fx/lit.js';
import { getTexture } from '../textures/index.js';

const TEXTURED = ['plaster', 'darkWood', 'planks', 'clay', 'floorTile', 'roofTile', 'stone', 'bark', 'thatch', 'carvedDoor', 'carvedFrieze'];
const CASTERS = new Set(['earth', 'plaster', 'roofTile', 'thatch', 'planks', 'stone', 'bark']);
const FOLIAGE = ['frond', 'leafCluster', 'grassTuft'];

export function createMaterials(quality) {
  const materials = {};
  const bumpy = [];
  const detail = quality !== 'low';

  const keep = (name, material, normalMap) => {
    if (normalMap) {
      bumpy.push([material, normalMap]);
      material.normalMap = detail ? normalMap : null;
    }
    material.shadowSide = THREE.DoubleSide;
    materials[name] = material;
  };

  for (const name of TEXTURED) {
    const { map, normalMap } = getTexture(name);
    keep(name, lit(new THREE.MeshLambertMaterial({ map, vertexColors: true })), normalMap);
  }
  for (const [name, source] of [['earth', 'earth'], ['stoneWet', 'stone']]) {
    const { map, normalMap } = getTexture(source);
    keep(name, lit(new THREE.MeshPhongMaterial({ map, vertexColors: true, specular: 0x9fb4d8, shininess: 70 }), { wet: true }), normalMap);
  }
  const { map: weave, normalMap: weaveNormal } = getTexture('clay');
  keep('metal', lit(new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0xffd9a0, shininess: 38 })));
  keep('cloth', lit(new THREE.MeshLambertMaterial({ vertexColors: true })), weaveNormal);
  keep('ember', new THREE.MeshBasicMaterial({ map: weave, vertexColors: true }));
  for (const name of FOLIAGE) {
    keep(name, lit(new THREE.MeshLambertMaterial({ map: getTexture(name).map, vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide }), { sway: true }));
  }

  return {
    materials,
    casts: (name) => CASTERS.has(name),
    setQuality(level) {
      const wanted = level !== 'low';
      for (const [material, normalMap] of bumpy) {
        if (Boolean(material.normalMap) === wanted) continue;
        material.normalMap = wanted ? normalMap : null;
        material.needsUpdate = true;
      }
    },
    dispose() {
      for (const material of Object.values(materials)) material.dispose();
    },
  };
}
