import * as THREE from 'three';
import { clamp01, mix, smooth } from './builder.js';
import { createMaterial, shadowMaterial } from './material.js';
import { createSkeleton, HUMAN } from './rig.js';
import { modelFor } from './model.js';
import { ROLES, villagerGeometry } from './villagers.js';
import { YAKAS, yakaGeometry } from './yakas.js';
import { Animator, resolveAction } from './animator.js';
import { createHeld, parseCarrying } from './items.js';
import { createSmoke } from './effects.js';
import { Firefly } from './firefly.js';
import { RULES } from '../core/rules.js';
import { retire } from '../core/renderer.js';

export const CHANGE_SECONDS = RULES.changeSeconds;
const SETTLE_SECONDS = 0.5;
const DETAIL = { low: 0.55, medium: 0.75, high: 1 };
const ACTION_PROPS = { incense: 'incense', net: 'net', chilli: 'chilli' };
const NEUTRAL_EDGE = 0xff6a1a;

class Body {
  constructor(kind, quality, look = 0) {
    this.look = look;
    const role = ROLES[kind];
    const yaka = YAKAS[kind];
    this.kind = kind;
    this.scale = role ? role.scale : 1;
    this.height = role ? 1.75 : yaka.height;
    const rig = role ? HUMAN : yaka.rig;
    this.model = modelFor(kind);
    const geometry = this.geometry(quality);
    const { bones, skeleton } = createSkeleton(rig);
    this.material = createMaterial(quality, this.model, look);
    this.uniforms = this.material.userData.uniforms;
    this.uniforms.uHeight.value = this.height;
    this.uniforms.uEdge.value.set(role ? NEUTRAL_EDGE : yaka.edge);
    this.mesh = new THREE.SkinnedMesh(geometry, this.material);
    this.mesh.add(bones.root);
    this.mesh.bind(skeleton, new THREE.Matrix4());
    this.mesh.castShadow = true;
    if (this.model) this.mesh.customDepthMaterial = shadowMaterial(this.material.map);
    this.mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.1, 0), 1.9);
    this.mesh.scale.setScalar(this.scale);
    this.skeleton = skeleton;
    this.bones = bones;
    this.animator = new Animator(bones, rig, role ? role.style : yaka.style, kind);
    this.reach = this.height / 1.75;
    this.slots = ['handR', 'handL', 'chest'].map((name, i) => {
      const slot = new THREE.Group();
      if (i < 2) {
        const s = i ? 1 : -1;
        slot.position.set(-s * 0.075 * this.reach, -0.1 * this.reach, 0.03);
        slot.rotation.set(1.62, 0, 0);
      } else {
        slot.position.set(0, 0.08, -0.2 * this.reach);
        slot.rotation.set(0, Math.PI, 0);
      }
      bones[name].add(slot);
      return slot;
    });
  }

  geometry(quality) {
    if (this.model) return this.model.levels[quality];
    return ROLES[this.kind] ? villagerGeometry(this.kind, DETAIL[quality], this.look) : yakaGeometry(this.kind, DETAIL[quality]);
  }

  dispose() {
    this.skeleton.dispose();
    retire(this.material);
  }
}

export class Character {
  constructor({ role, yakaType, look = 0, quality = 'medium' } = {}) {
    this.look = look;
    this.quality = quality;
    this.group = new THREE.Group();
    this.turn = new THREE.Group();
    this.turn.rotation.y = Math.PI;
    this.group.add(this.turn);
    this.villager = ROLES[role] ? this.addBody(role) : null;
    this.yaka = null;
    this.yakaType = null;
    this.isYaka = false;
    this.change = null;
    this.held = [];
    this.heldKey = '';
    this.actionProp = null;
    this.ghost = 0;
    this.ghostTarget = 0;
    this.time = 0;
    this.pendingType = this.villager && YAKAS[yakaType] ? yakaType : null;
    if (!this.villager) {
      this.setYakaType(YAKAS[yakaType] ? yakaType : 'mahasona');
      this.isYaka = true;
      this.yaka.mesh.visible = true;
    }
  }

  get height() {
    if (this.isYaka) return this.yaka ? this.yaka.height : 2;
    return this.villager.height * this.villager.scale;
  }

  addBody(kind) {
    const body = new Body(kind, this.quality, this.look);
    this.turn.add(body.mesh);
    return body;
  }

  setYakaType(type) {
    if (!YAKAS[type] || this.yakaType === type) return;
    if (this.yaka) {
      this.clearHeld();
      this.yaka.mesh.removeFromParent();
      this.yaka.dispose();
    }
    this.yakaType = type;
    this.yaka = this.addBody(type);
    this.yaka.mesh.visible = this.isYaka && !this.change;
  }

  playTransform(toYaka, type, instant = false) {
    const form = type || (toYaka ? this.pendingType : null);
    if (form) this.setYakaType(form);
    if (this.change && this.change.toYaka === toYaka && !instant) return;
    const settle = toYaka ? !this.villager : this.villager && !this.yaka;
    const wasYaka = this.isYaka;
    this.isYaka = toYaka;
    if (instant) {
      this.finishChange();
      return;
    }
    if (wasYaka === toYaka && !settle) return;
    this.change = { toYaka, t: 0, duration: settle ? SETTLE_SECONDS : CHANGE_SECONDS };
    if (!this.smoke) {
      this.smoke = createSmoke(this.quality === 'low' ? 26 : 46);
      this.turn.add(this.smoke);
    }
    this.smoke.visible = true;
    this.smoke.material.uniforms.uAge.value = 0;
    this.smoke.material.uniforms.uColor.value.copy((this.yaka || this.villager).uniforms.uEdge.value);
    this.smoke.material.uniforms.uHeight.value = this.yaka ? this.yaka.height : 1.8;
    this.clearHeld();
    this.stepChange(0);
  }

  finishChange() {
    this.change = null;
    if (this.smoke) this.smoke.visible = false;
    for (const body of [this.villager, this.yaka]) {
      if (!body) continue;
      body.animator.change = null;
      body.uniforms.uSide.value = 0;
      body.uniforms.uFlash.value = 0;
      body.mesh.scale.setScalar(body.scale);
      body.mesh.visible = this.isYaka === (body === this.yaka);
    }
  }

  stepChange(dt) {
    const c = this.change;
    c.t += dt / c.duration;
    if (c.t >= 1) {
      this.finishChange();
      return;
    }
    const p = c.toYaka ? c.t : 1 - c.t;
    const quick = c.duration === SETTLE_SECONDS;
    const k = quick ? mix(0.45, 1, c.t) : p;
    const front = quick
      ? mix(-0.1, 1.12, smooth(0, 0.8, c.t))
      : mix(-0.1, 1.12, smooth(0.28, 0.82, p));
    const pulse = Math.sin(clamp01(c.t) * Math.PI);
    if (this.villager) {
      const body = this.villager;
      body.mesh.visible = quick || front < 1.1;
      body.uniforms.uSide.value = quick ? -1 : 1;
      body.uniforms.uFront.value = front;
      body.uniforms.uFlash.value = pulse * 0.6;
      const swell = quick ? 0 : smooth(0.1, 0.7, p);
      const target = this.yaka ? this.yaka.height / 1.75 : 1.16;
      body.mesh.scale.set(body.scale * mix(1, target * 0.98, swell), body.scale * mix(1, target, swell * 0.8), body.scale * mix(1, target * 0.98, swell));
      body.animator.change = quick ? null : { t: p, form: 'villager' };
    }
    if (this.yaka) {
      const body = this.yaka;
      body.mesh.visible = front > -0.05;
      body.uniforms.uSide.value = -1;
      body.uniforms.uFront.value = front;
      body.uniforms.uFlash.value = pulse;
      body.mesh.scale.setScalar(quick ? 1 : mix(this.villager ? 0.84 : 0.9, 1, smooth(0.3, 0.75, p)));
      body.animator.change = { t: k, form: 'yaka' };
    }
    if (this.smoke) this.smoke.material.uniforms.uAge.value = c.t * (quick ? 1 : 1.12);
  }

  setQuality(value) {
    const quality = typeof value === 'number' ? ['low', 'medium', 'high'][value] : value;
    if (!DETAIL[quality] || quality === this.quality) return;
    this.quality = quality;
    for (const body of [this.villager, this.yaka]) if (body) body.mesh.geometry = body.geometry(quality);
  }

  play(action) {
    this.active?.animator.play(action);
  }

  get active() {
    return this.isYaka ? this.yaka : this.villager;
  }

  setFirefly(on) {
    if (!!on === !!this.fireflyOn) return;
    this.fireflyOn = !!on;
    if (on && !this.firefly) {
      this.firefly = new Firefly(this.quality);
      this.turn.add(this.firefly.group);
    }
    if (this.firefly) this.firefly.group.visible = this.fireflyOn;
    if (on) {
      this.clearHeld();
      this.change = null;
      for (const body of [this.villager, this.yaka]) if (body) body.mesh.visible = false;
      if (this.smoke) this.smoke.visible = false;
    } else {
      this.finishChange();
    }
  }

  setGhost(amount) {
    this.ghostTarget = clamp01(amount);
  }

  clearHeld() {
    for (const item of this.held) item.removeFromParent();
    this.held = [];
    this.heldKey = '';
  }

  hold(items, extra) {
    const body = this.active;
    if (!body || this.change) return;
    const list = extra ? [{ id: extra, mask: false }, ...items.slice(1)] : items;
    const key = `${body.kind}|${list.map((i) => `${i.mask ? 'm' : 'p'}${i.id}`).join()}`;
    if (key === this.heldKey) return;
    this.clearHeld();
    this.heldKey = key;
    list.forEach((item, i) => {
      const held = createHeld(item);
      body.slots[i].add(held);
      this.held.push(held);
    });
  }

  update(dt, view = {}) {
    const step = Math.min(Math.max(dt || 0, 0), 0.1);
    this.time += step;
    if (this.fireflyOn) {
      this.firefly.update(step, view.speed || 0);
      return;
    }
    if (this.change) this.stepChange(step);
    const items = parseCarrying(view.carrying);
    const body = this.active;
    const action = body ? resolveAction(view.action, body.kind) : null;
    const extra = body === this.villager ? ACTION_PROPS[action] : null;
    this.hold(items, extra);
    const pose = { speed: view.speed, action: view.action, pitch: view.pitch, items: extra ? Math.max(1, items.length) : items.length };
    const target = Math.max(this.ghostTarget, action === 'phase' ? 1 : 0);
    this.ghost += (target - this.ghost) * (1 - Math.exp(-step * 9));
    for (const b of [this.villager, this.yaka]) {
      if (!b || !b.mesh.visible) continue;
      b.animator.update(step, pose);
      b.uniforms.uTime.value = this.time;
      b.uniforms.uSway.value = 0.35 + Math.min(1.3, Math.abs(view.speed || 0) * 0.3) + (this.change ? 0.8 : 0);
      b.uniforms.uGhost.value = this.ghost < 0.01 ? 0 : this.ghost;
    }
  }

  dispose() {
    this.clearHeld();
    this.villager?.dispose();
    this.yaka?.dispose();
    this.firefly?.dispose();
    if (this.smoke) {
      this.smoke.geometry.dispose();
      retire(this.smoke.material);
    }
    this.group.removeFromParent();
  }
}
