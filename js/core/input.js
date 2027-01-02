import { actionOf, keyCode, mouseCode } from '../ui/keys.js';

const MOVES = {
  forward: [0, 1],
  backward: [0, -1],
  left: [-1, 0],
  right: [1, 0],
};

const PLAIN = { chat: 'wheel', map: 'map', voice: 'voice', pause: 'pause' };

const STICK = 58;
const WALK = 0.62;
const LIMIT = 1.35;
const RUN_PULL = 1.25;

export class Input {
  constructor({ canvas, ui, on, look, keys }) {
    this.canvas = canvas;
    this.ui = ui;
    this.on = on;
    this.look = look;
    this.keys = keys;
    this.active = false;
    this.yaw = 0;
    this.pitch = 0;
    this.held = new Map();
    this.stick = null;
    this.eye = null;
    this.move = { x: 0, y: 0 };
    this.running = false;
    this.cleanup = [];
    this.listen(canvas, 'pointerdown', (e) => this.pointerDown(e));
    this.listen(window, 'pointermove', (e) => this.pointerMove(e));
    this.listen(window, 'pointerup', (e) => this.pointerUp(e));
    this.listen(window, 'pointercancel', (e) => this.pointerUp(e));
    this.listen(window, 'keydown', (e) => this.keyDown(e));
    this.listen(window, 'keyup', (e) => this.lift(keyCode(e)));
    this.listen(window, 'blur', () => this.release());
    this.listen(canvas, 'contextmenu', (e) => e.preventDefault());
    this.listen(canvas, 'mousedown', (e) => this.mouseDown(e));
    this.listen(window, 'mouseup', (e) => this.lift(mouseCode(e)));
    this.listen(document, 'mousemove', (e) => this.mouseMove(e));
    this.listen(document, 'pointerlockchange', () => this.lockChanged());
  }

  listen(target, type, handler) {
    target.addEventListener(type, handler);
    this.cleanup.push(() => target.removeEventListener(type, handler));
  }

  get locked() {
    return document.pointerLockElement === this.canvas;
  }

  setActive(active) {
    this.active = active;
    if (!active) {
      this.release();
      this.unlock();
    }
  }

  unlock() {
    if (this.locked) document.exitPointerLock();
  }

  release() {
    if (this.holds('use')) this.on.action('use', false);
    this.held.clear();
    this.running = false;
    this.stick = null;
    this.eye = null;
    this.ui.setStick(null);
  }

  turn(dx, dy, scale) {
    const rate = scale * this.look();
    this.yaw = Math.atan2(Math.sin(this.yaw - dx * rate), Math.cos(this.yaw - dx * rate));
    this.pitch = Math.max(-LIMIT, Math.min(LIMIT, this.pitch - dy * rate));
  }

  pointerDown(e) {
    if (!this.active || this.ui.isBlocking()) return;
    if (e.pointerType === 'mouse') {
      if (!this.locked) {
        this.canvas.requestPointerLock()?.catch?.(() => {});
        if (e.button === 0) this.eye = { id: e.pointerId, x: e.clientX, y: e.clientY };
      }
      return;
    }
    e.preventDefault();
    if (e.clientX < window.innerWidth * 0.45 && !this.stick) {
      this.stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
      this.ui.setStick(this.stick);
    } else if (!this.eye) this.eye = { id: e.pointerId, x: e.clientX, y: e.clientY };
  }

  pointerMove(e) {
    if (this.stick?.id === e.pointerId) {
      const dx = (e.clientX - this.stick.x) / STICK;
      const dy = (e.clientY - this.stick.y) / STICK;
      const length = Math.max(1, Math.hypot(dx, dy));
      this.stick.dx = dx / length;
      this.stick.dy = dy / length;
      this.stick.pull = Math.hypot(dx, dy);
      this.ui.setStick(this.stick);
    } else if (this.eye?.id === e.pointerId && !this.locked) {
      this.turn(e.clientX - this.eye.x, e.clientY - this.eye.y, 0.0052);
      this.eye.x = e.clientX;
      this.eye.y = e.clientY;
    }
  }

  pointerUp(e) {
    if (this.stick?.id === e.pointerId) {
      this.stick = null;
      this.ui.setStick(null);
    }
    if (this.eye?.id === e.pointerId) this.eye = null;
  }

  mouseDown(e) {
    if (!this.active || !this.locked) return;
    e.preventDefault();
    this.press(mouseCode(e));
  }

  press(code) {
    const id = actionOf(this.keys(), code);
    if (!id || (this.ui.isBlocking() && id !== 'chat' && id !== 'pause')) return false;
    if (PLAIN[id]) {
      this.on[PLAIN[id]]();
      return true;
    }
    this.held.set(code, id);
    if (!MOVES[id] && id !== 'run') this.on.action(id, true);
    return true;
  }

  lift(code) {
    const id = this.held.get(code);
    this.held.delete(code);
    if (id === 'use' && !this.holds('use')) this.on.action('use', false);
  }

  holds(id) {
    return [...this.held.values()].includes(id);
  }

  mouseMove(e) {
    if (this.active && this.locked && !this.ui.isBlocking()) this.turn(e.movementX, e.movementY, 0.0023);
  }

  lockChanged() {
    if (!this.locked) this.on.unlocked?.();
  }

  keyDown(e) {
    if (!this.active || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input')) return;
    const code = keyCode(e);
    if (e.repeat) {
      if (this.held.has(code)) e.preventDefault();
      return;
    }
    if (/^Digit[1-3]$/.test(code)) {
      if (!this.ui.isBlocking()) this.on.slot(Number(code[5]) - 1);
    } else if (this.press(code)) e.preventDefault();
  }

  read() {
    let x = 0;
    let y = 0;
    if (this.stick) {
      const length = Math.hypot(this.stick.dx, this.stick.dy);
      if (length > 0.14) {
        const run = this.running || this.stick.pull > RUN_PULL;
        const strength = Math.min(1, (length - 0.14) / 0.66) * (run ? 1 : WALK);
        x = (this.stick.dx / length) * strength;
        y = (-this.stick.dy / length) * strength;
      }
    } else {
      for (const id of new Set(this.held.values())) {
        const m = MOVES[id];
        if (m) {
          x += m[0];
          y += m[1];
        }
      }
      const length = Math.hypot(x, y);
      if (length) {
        const pace = this.running || this.holds('run') ? 1 : WALK;
        x = (x / length) * pace;
        y = (y / length) * pace;
      }
    }
    this.move.x = x;
    this.move.y = y;
    return this.move;
  }

  dispose() {
    this.release();
    this.unlock();
    this.cleanup.forEach((fn) => fn());
  }
}
