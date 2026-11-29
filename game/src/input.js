// Keyboard + mouse input. Two players share one keyboard; the mouse clicks
// UI buttons (start / rematch / pause). Shot mode can inject scripted input.
export const P1_MAP = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  light: 'KeyF', heavy: 'KeyG', special: 'KeyV',
};
export const P2_MAP = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  light: 'Comma', heavy: 'Period', special: 'Slash',
};
export const GLOBAL_KEYS = { restart: 'KeyR', pause: 'KeyP', mute: 'KeyM' };

const ACTIONS = ['left', 'right', 'jump', 'block', 'light', 'heavy', 'special'];

export class Input {
  constructor() {
    this.heldCodes = new Set();
    this.prevHeld = [new Set(), new Set()]; // per player, previous frame's actions
    this.script = null; // { p1: Set(actions), p2: Set(actions) } or null
    this.mouse = { x: 0, y: 0, clicked: false, clickedAt: 0 };
    this._globalPressed = new Set();
    this._onKeyDown = (e) => {
      if (e.repeat) return;
      this.heldCodes.add(e.code);
      if (GLOBAL_KEYS.restart === e.code) this._globalPressed.add('restart');
      if (GLOBAL_KEYS.pause === e.code) this._globalPressed.add('pause');
      if (GLOBAL_KEYS.mute === e.code) this._globalPressed.add('mute');
      // Arrow keys / space scroll the page; the game owns them.
      if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
    };
    this._onKeyUp = (e) => this.heldCodes.delete(e.code);
    this._onBlur = () => this.heldCodes.clear();
  }

  attach() {
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
  }

  detach() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);
  }

  // Scripted input for deterministic ?shot= scenes. Pass null to go back to keys.
  setScript(p1Actions, p2Actions) {
    if (p1Actions === null && p2Actions === null) { this.script = null; return; }
    this.script = {
      p1: new Set(p1Actions || []),
      p2: new Set(p2Actions || []),
    };
  }

  click(x, y) {
    this.mouse.x = x;
    this.mouse.y = y;
    this.mouse.clicked = true;
    this.mouse.clickedAt = Date.now();
  }

  consumeClick() {
    const c = this.mouse.clicked;
    this.mouse.clicked = false;
    return c;
  }

  consumeGlobal(action) {
    if (this._globalPressed.has(action)) {
      this._globalPressed.delete(action);
      return true;
    }
    return false;
  }

  // Read one player's actions for this frame. `pressed` is edge-triggered:
  // true only on the first frame an action is held.
  read(playerIndex) {
    const map = playerIndex === 0 ? P1_MAP : P2_MAP;
    let held;
    if (this.script) {
      held = new Set(this.script[playerIndex === 0 ? 'p1' : 'p2']);
    } else {
      held = new Set();
      for (const a of ACTIONS) if (this.heldCodes.has(map[a])) held.add(a);
    }
    const prev = this.prevHeld[playerIndex];
    const pressed = new Set();
    for (const a of held) if (!prev.has(a)) pressed.add(a);
    this.prevHeld[playerIndex] = held;
    const out = { held, pressed };
    for (const a of ACTIONS) {
      out[a] = held.has(a);
      out[a + 'Pressed'] = pressed.has(a);
    }
    return out;
  }

  // Dash is detected inside the fighter update from the already-read input
  // (double-tap left/right), so this class never reads twice in one frame.
}
