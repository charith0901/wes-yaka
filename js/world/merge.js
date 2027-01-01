import * as THREE from 'three';

export function createShadowCaster(geometries) {
  const total = geometries.reduce((sum, geometry) => sum + geometry.attributes.position.array.length, 0);
  const position = new Float32Array(total);
  const index = [];
  let offset = 0;
  for (const geometry of geometries) {
    position.set(geometry.attributes.position.array, offset);
    for (const vertex of geometry.index.array) index.push(vertex + offset / 3);
    offset += geometry.attributes.position.array.length;
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(position, 3));
  merged.setIndex(index);
  merged.setDrawRange(0, 0);
  const material = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, shadowSide: THREE.DoubleSide });
  const mesh = new THREE.Mesh(merged, material);
  mesh.name = 'shadow-caster';
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  mesh.onBeforeShadow = () => merged.setDrawRange(0, index.length);
  mesh.onAfterShadow = () => merged.setDrawRange(0, 0);
  return mesh;
}

export function castPartly(mesh, count) {
  mesh.castShadow = true;
  mesh.onBeforeShadow = () => mesh.geometry.setDrawRange(0, count);
  mesh.onAfterShadow = () => mesh.geometry.setDrawRange(0, Infinity);
}

export function createFrontToBack(geometry, step = 1.5) {
  const { position } = geometry.attributes;
  const source = geometry.index.array.slice();
  const quads = source.length / 6;
  const centres = new Float32Array(quads * 3);
  for (let i = 0; i < quads; i++) {
    const a = source[i * 6];
    const c = source[i * 6 + 2];
    centres[i * 3] = (position.getX(a) + position.getX(c)) / 2;
    centres[i * 3 + 1] = (position.getY(a) + position.getY(c)) / 2;
    centres[i * 3 + 2] = (position.getZ(a) + position.getZ(c)) / 2;
  }
  geometry.index.setUsage(THREE.DynamicDrawUsage);
  const inOrder = Array.from({ length: quads }, (_, i) => i);
  let order = inOrder.slice();
  const distance = new Float32Array(quads);
  const last = new THREE.Vector3(Infinity, 0, 0);
  return {
    reset() {
      order = inOrder.slice();
      last.set(Infinity, 0, 0);
    },
    sort(eye) {
      if (last.distanceToSquared(eye) < step * step) return;
      last.copy(eye);
      for (let i = 0; i < quads; i++) {
        distance[i] = (centres[i * 3] - eye.x) ** 2 + (centres[i * 3 + 1] - eye.y) ** 2 + (centres[i * 3 + 2] - eye.z) ** 2;
      }
      order.sort((a, b) => distance[a] - distance[b]);
      const target = geometry.index.array;
      order.forEach((quad, i) => {
        for (let k = 0; k < 6; k++) target[i * 6 + k] = source[quad * 6 + k];
      });
      geometry.index.needsUpdate = true;
    },
  };
}
