// Keyboard + pointer input. Semantic actions keep gameplay code independent
// of physical keys, and edge-triggered presses stay valid for exactly one frame.

const KEY_ACTIONS = {
  ArrowUp: ['up'],
  KeyW: ['up'],
  ArrowDown: ['down'],
  KeyS: ['down'],
  ArrowLeft: ['left'],
  KeyA: ['left'],
  ArrowRight: ['right'],
  KeyD: ['right'],
  KeyE: ['interact', 'confirm'],
  Enter: ['confirm', 'advance'],
  NumpadEnter: ['confirm', 'advance'],
  Space: ['advance'],
  Escape: ['pause', 'cancel'],
  Tab: ['archive'],
  KeyM: ['map'],
  KeyT: ['transmission'],
  KeyH: ['hint'],
  KeyP: ['play'],
  KeyR: ['reset'],
  KeyF: ['fullscreen'],
  KeyN: ['notes'],
  KeyO: ['auto'],
  ShiftLeft: ['run'],
  ShiftRight: ['run'],
};

// Keys we manage; browser shortcuts with modifiers are never swallowed.
const HANDLED = new Set(Object.keys(KEY_ACTIONS));

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.down = new Set();
    this.pressed = new Set();
    this.released = new Set();
    this.physical = new Set();
    this.pointer = { x: 192, y: 108, inside: false, down: false, clicked: false, released: false, movedAt: -Infinity };
    this.lastDevice = 'keyboard';
    this.time = 0;
    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onBlur = this._onBlur.bind(this);
    this._onPointerMove = this._onPointerMove.bind(this);
    this._onPointerDown = this._onPointerDown.bind(this);
    this._onPointerUp = this._onPointerUp.bind(this);
    this._onPointerLeave = this._onPointerLeave.bind(this);
    this._onContextMenu = (e) => e.preventDefault();
    this._attach();
  }

  _attach() {
    window.addEventListener('keydown', this._onKeyDown, { passive: false });
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
    this.canvas.addEventListener('pointermove', this._onPointerMove);
    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointerup', this._onPointerUp);
    this.canvas.addEventListener('pointerleave', this._onPointerLeave);
    this.canvas.addEventListener('contextmenu', this._onContextMenu);
  }

  _onKeyDown(e) {
    const actions = KEY_ACTIONS[e.code];
    if (!actions) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (HANDLED.has(e.code)) e.preventDefault();
    if (e.repeat) return;
    this.lastDevice = 'keyboard';
    this.physical.add(e.code);
    this.pressed.add(actions[0]);
    for (const a of actions) {
      this.down.add(a);
      this.pressed.add(a);
    }
  }

  _onKeyUp(e) {
    const actions = KEY_ACTIONS[e.code];
    if (!actions) return;
    this.physical.delete(e.code);
    for (const a of actions) {
      // A key may serve several actions; only clear when no other binding holds it.
      if (!this._otherKeyHeld(a, e.code)) this.down.delete(a);
      this.released.add(a);
    }
  }

  _otherKeyHeld(action, exceptCode) {
    for (const [code, actions] of Object.entries(KEY_ACTIONS)) {
      if (code !== exceptCode && actions.includes(action) && this.physical.has(code)) return true;
    }
    return false;
  }

  _onBlur() {
    this.down.clear();
    this.pressed.clear();
    this.physical.clear();
    this.pointer.down = false;
  }

  _toGame(e) {
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return { x: 0, y: 0 };
    return {
      x: ((e.clientX - rect.left) / rect.width) * this.canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * this.canvas.height,
    };
  }

  _onPointerMove(e) {
    const p = this._toGame(e);
    this.pointer.x = p.x;
    this.pointer.y = p.y;
    this.pointer.inside = true;
    this.pointer.movedAt = this.time;
    this.lastDevice = 'mouse';
  }

  _onPointerDown(e) {
    if (e.button !== 0) return;
    e.preventDefault();
    const p = this._toGame(e);
    this.pointer.x = p.x;
    this.pointer.y = p.y;
    this.pointer.inside = true;
    this.pointer.down = true;
    this.pointer.clicked = true;
    this.lastDevice = 'mouse';
  }

  _onPointerUp(e) {
    if (!this.pointer.down) return;
    if (e.button !== 0) return;
    this.pointer.down = false;
    this.pointer.released = true;
  }

  _onPointerLeave() {
    this.pointer.inside = false;
    this.pointer.down = false;
  }

  isDown(action) {
    return this.down.has(action);
  }

  wasPressed(action) {
    return this.pressed.has(action);
  }

  wasReleased(action) {
    return this.released.has(action);
  }

  // Call once per frame after update logic.
  endFrame(dt = 0) {
    this.time += dt;
    this.pressed.clear();
    this.released.clear();
    this.pointer.clicked = false;
    this.pointer.released = false;
  }

  setCursorVisible(visible) {
    this.canvas.classList.toggle('show-cursor', visible);
  }
}
