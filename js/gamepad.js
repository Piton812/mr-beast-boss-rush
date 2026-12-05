/* ============================================================================
   gamepad.js — управление с геймпада (Gamepad API).
   Левый стик — движение, правый — обзор, RT — атака, LT — щит.
   ========================================================================== */
window.MB = window.MB || {};

MB.Gamepad = {
  connected: false,
  id: '',
  enabled: true,
  lookSpeed: 2.6,
  lookSpeedY: 1.9,
  deadzone: 0.22,
  invertY: false,
  buttons: [],
  rumbleUntil: 0,

  init() {
    const self = this;
    this.loadSettings();
    window.addEventListener('gamepadconnected', function (event) {
      self.connected = true;
      self.id = event.gamepad && event.gamepad.id ? event.gamepad.id : 'Геймпад';
      if (MB.UI && MB.UI.setGamepad) MB.UI.setGamepad(true, self.id);
      if (MB.UI && MB.UI.toast) MB.UI.toast('ГЕЙМПАД ПОДКЛЮЧЁН: ' + self.id, 'good');
    });
    window.addEventListener('gamepaddisconnected', function () {
      self.connected = false;
      self.id = '';
      self.resetState();
      if (MB.UI && MB.UI.setGamepad) MB.UI.setGamepad(false);
      if (MB.UI && MB.UI.toast) MB.UI.toast('ГЕЙМПАД ОТКЛЮЧЁН', 'info');
    });
  },

  loadSettings() {
    try {
      const settings = MB.UI && MB.UI.settings ? MB.UI.settings : {};
      this.enabled = settings.gamepad !== false;
      this.lookSpeed = 2.6 * (settings.padSens || 1);
      this.invertY = !!settings.invertY;
    } catch (e) { /* пусто */ }
  },

  saveSettings() {
    if (!MB.UI || !MB.UI.settings) return;
    MB.UI.settings.gamepad = this.enabled;
    MB.UI.settings.padSens = Math.max(0.3, Math.min(2.5, this.lookSpeed / 2.6));
    if (MB.UI.saveSettings) MB.UI.saveSettings();
  },

  pad() {
    if (!this.enabled || !navigator.getGamepads) return null;
    const list = navigator.getGamepads();
    for (let i = 0; i < list.length; i += 1) {
      if (list[i] && list[i].connected) return list[i];
    }
    return null;
  },

  resetState() {
    if (!MB.Input) return;
    MB.Input.padMove = { x: 0, y: 0 };
    MB.Input.padLook = { x: 0, y: 0 };
  },

  // Основной маппинг. Вынесен отдельно, чтобы тесты могли подставить состояние.
  applyState(state) {
    if (!MB.Input) return;
    const clamp = function (value) {
      const number = Number(value) || 0;
      return Math.max(-1, Math.min(1, number));
    };
    MB.Input.padMove = { x: clamp(state.lx), y: -clamp(state.ly) };
    MB.Input.padLook = { x: clamp(state.rx), y: clamp(state.ry) };

    const buttons = state.buttons || [];
    const isDown = function (index) {
      return !!(buttons[index] && buttons[index].pressed);
    };
    const setHold = function (index, code) {
      if (isDown(index)) MB.Input.pressCode(code);
      else MB.Input.releaseCode(code);
    };
    const edge = function (index, code) {
      const down = isDown(index);
      const was = !!MB.Gamepad.buttons[index];
      if (down && !was) {
        MB.Input.pressCode(code);
        MB.Input.releaseCode(code);
      }
      MB.Gamepad.buttons[index] = down;
    };

    // Атака: RT (7) или правая кнопка (5) на старых геймпадах.
    MB.Input.mouse[0] = isDown(7) || isDown(5);
    MB.Gamepad._mouseHeld = MB.Input.mouse[0] === true;
    setHold(6, 'ControlLeft');   // LT — щит
    setHold(0, 'Space');         // A — прыжок
    setHold(10, 'Space');        // левый стик — тоже прыжок
    edge(1, 'ShiftLeft');        // B — рывок
    edge(2, 'KeyE');             // X — зелье
    edge(3, 'KeyV');             // Y — ульта
    edge(4, 'KeyR');             // LB — робот
    edge(9, 'Escape');           // Start — пауза
    if (isDown(8)) MB.Input.pressCode('KeyI');
    else MB.Input.releaseCode('KeyI');

    // RB (5) занят атакой на старых падах, поэтому смена оружия — D-pad влево/вправо.
    const wasLeft = !!this._dpadLeft;
    const wasRight = !!this._dpadRight;
    this._dpadLeft = isDown(14);
    this._dpadRight = isDown(15);
    if (this._dpadLeft && !wasLeft) {
      MB.Input.pressCode('Digit1');
      MB.Input.releaseCode('Digit1');
    }
    if (this._dpadRight && !wasRight) {
      MB.Input.pressCode('Digit2');
      MB.Input.releaseCode('Digit2');
    }
  },

  update(dt) {
    const pad = this.pad();
    if (!pad) {
      if (this.connected) {
        this.connected = false;
        if (MB.UI && MB.UI.setGamepad) MB.UI.setGamepad(false);
      }
      if (this._mouseHeld) {
        MB.Input.mouse[0] = false;
        this._mouseHeld = false;
      }
      this.resetState();
      return;
    }
    this.connected = true;
    const dead = this.deadzone;
    const axis = function (value) {
      const number = Number(value) || 0;
      return Math.abs(number) < dead ? 0 : number;
    };
    const buttons = [];
    for (let i = 0; i < pad.buttons.length; i += 1) {
      const button = pad.buttons[i] || {};
      buttons.push({ pressed: !!button.pressed, value: Number(button.value) || 0 });
    }
    this.applyState({
      lx: axis(pad.axes[0]),
      ly: axis(pad.axes[1]),
      rx: axis(pad.axes[2]),
      ry: axis(pad.axes[3]),
      buttons: buttons
    });
    if (this.connected && MB.UI && MB.UI.setGamepad) {
      MB.UI.setGamepad(true, this.id || pad.id || 'Геймпад');
    }
  },

  // Виброотклик при уроне.
  rumble(strength, ms) {
    if (!this.enabled) return;
    const pad = this.pad();
    if (!pad || !pad.vibrationActuator) return;
    try {
      pad.vibrationActuator.playEffect('dual-rumble', {
        duration: ms || 160,
        strongMagnitude: Math.min(1, strength || 0.5),
        weakMagnitude: Math.min(1, (strength || 0.5) * 0.6)
      });
    } catch (e) { /* не поддерживается */ }
  }
};
