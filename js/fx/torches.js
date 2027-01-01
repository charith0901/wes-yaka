import * as THREE from 'three';
import { HAND_TORCHES, litUniforms } from './lit.js';
import { retire } from '../core/renderer.js';

const CAPACITY = 8;
export const BEAM_LENGTH = 4.6;
const SPREAD = 1.5;
const FORWARD = new THREE.Vector3(0, 0, -1);

const beamVertex = `
varying vec3 vRest;
varying vec3 vEye;
void main() {
  vRest = position;
  vec4 view = modelViewMatrix * vec4( position, 1.0 );
  vEye = - view.xyz;
  gl_Position = projectionMatrix * view;
}`;

const beamFragment = `
uniform float power;
uniform mat3 normalMatrix;
varying vec3 vRest;
varying vec3 vEye;
void main() {
  float along = clamp( - vRest.z / ${BEAM_LENGTH.toFixed(1)}, 0.0, 1.0 );
  vec3 side = normalize( normalMatrix * vec3( normalize( vRest.xy ), 0.31 ) );
  float soft = pow( abs( dot( side, normalize( vEye ) ) ), 3.4 );
  float near = smoothstep( 0.3, 1.6, length( vEye ) );
  gl_FragColor = vec4( vec3( 1.0, 0.86, 0.6 ) * soft * near * pow( 1.0 - along, 2.0 ) * 0.24 * power, 1.0 );
  #include <colorspace_fragment>
}`;

const glareVertex = `
uniform float size;
varying vec2 vUv;
void main() {
  vec4 view = modelViewMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );
  view.xyz *= 1.0 - 0.12 / max( 0.6, length( view.xyz ) );
  view.xy += position.xy * size;
  vUv = position.xy;
  gl_Position = projectionMatrix * view;
}`;

const glareFragment = `
uniform float power;
varying vec2 vUv;
void main() {
  float d = length( vUv );
  float glow = pow( max( 0.0, 1.0 - d ), 3.0 ) + smoothstep( 0.16, 0.05, d );
  gl_FragColor = vec4( vec3( 1.0, 0.88, 0.62 ) * glow * power, 1.0 );
  #include <colorspace_fragment>
}`;

const glowing = (vertexShader, fragmentShader, uniforms) => new THREE.ShaderMaterial({
  vertexShader,
  fragmentShader,
  uniforms,
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  side: THREE.DoubleSide,
});

export function createTorches(rooms) {
  const group = new THREE.Group();
  const cone = new THREE.CylinderGeometry(0.05, SPREAD, BEAM_LENGTH, 24, 1, true).translate(0, -BEAM_LENGTH / 2, 0).rotateX(Math.PI / 2);
  const quad = new THREE.PlaneGeometry(2, 2);
  const tube = new THREE.CylinderGeometry(0.035, 0.024, 0.2, 8).rotateX(-Math.PI / 2).translate(0, 0, 0.1);
  const metal = new THREE.MeshLambertMaterial({ color: 0x8c8f96 });
  const toEye = new THREE.Vector3();
  const slots = Array.from({ length: CAPACITY }, () => {
    const uniforms = { power: { value: 0 }, size: { value: 0.3 } };
    const node = new THREE.Group();
    const beam = new THREE.Mesh(cone, glowing(beamVertex, beamFragment, uniforms));
    const glare = new THREE.Mesh(quad, glowing(glareVertex, glareFragment, uniforms));
    beam.renderOrder = 8;
    glare.renderOrder = 11;
    glare.frustumCulled = false;
    node.add(beam, glare, new THREE.Mesh(tube, metal));
    node.visible = false;
    group.add(node);
    return { node, beam, uniforms, direction: new THREE.Vector3() };
  });

  function light(index, torch, slot) {
    litUniforms.torchPower.value[index] = torch ? torch.power : 0;
    if (!torch) return;
    litUniforms.torchAt.value[index].copy(slot.node.position);
    litUniforms.torchAim.value[index].copy(slot.direction);
    const room = rooms.get(torch.room);
    const outside = torch.room === 'yard' || torch.room === 'verandah' || torch.room === 'cartShed';
    litUniforms.torchOutside.value[index] = outside ? 1 : 0;
    if (outside || !room) {
      litUniforms.torchLow.value[index].set(-999, -999, -999);
      litUniforms.torchHigh.value[index].set(999, 999, 999);
    } else {
      litUniforms.torchLow.value[index].set(room.minX, room.minY - 0.4, room.minZ);
      litUniforms.torchHigh.value[index].set(room.maxX, room.maxY, room.maxZ);
    }
  }

  return {
    group,
    material: metal,
    update(torches, eye, own) {
      litUniforms.ownTorch.value = own;
      const near = torches
        .map((torch) => ({ torch, distance: (torch.x - eye.x) ** 2 + (torch.y - eye.y) ** 2 + (torch.z - eye.z) ** 2 }))
        .sort((a, b) => a.distance - b.distance);
      slots.forEach((slot, i) => {
        const torch = near[i]?.torch;
        slot.node.visible = Boolean(torch);
        if (!torch) return;
        const level = Math.cos(torch.pitch);
        slot.direction.set(-Math.sin(torch.yaw) * level, Math.sin(torch.pitch), -Math.cos(torch.yaw) * level);
        slot.node.position.set(torch.x + Math.cos(torch.yaw) * 0.27, torch.y, torch.z - Math.sin(torch.yaw) * 0.27).addScaledVector(slot.direction, 0.16);
        slot.node.quaternion.setFromUnitVectors(FORWARD, slot.direction);
        const facing = Math.max(0, toEye.copy(eye).sub(slot.node.position).normalize().dot(slot.direction));
        slot.beam.scale.setScalar(Math.max(0.12, torch.reach));
        slot.uniforms.power.value = torch.power;
        slot.uniforms.size.value = 0.16 + 0.75 * facing ** 5;
      });
      for (let i = 0; i < HAND_TORCHES; i += 1) light(i, near[i]?.torch, slots[i]);
    },
    dispose() {
      for (const geometry of [cone, quad, tube]) geometry.dispose();
      retire(metal);
      for (const { node } of slots) node.children.slice(0, 2).forEach((mesh) => retire(mesh.material));
      litUniforms.ownTorch.value = 0;
      litUniforms.torchPower.value.fill(0);
    },
  };
}
