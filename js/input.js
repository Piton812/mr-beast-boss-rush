/* ============================================================================
   input.js — клавиатура, мышь, pointer lock и запасной режим обзора.
   ========================================================================== */
window.MB = window.MB || {};

MB.Input = {
  keys: {},
  pressed: {},
  mouse: {},
  clicked: {},
  virtual: {},
  virtualPressed: {},
  touchActive: false,
  dx: 0,
  dy: 0,
  locked: false,
  dragging: false,
  canvas: null,
  enabled: false,
  lookEnabled: false,
  lockPending: false,
  lockRetryAt: 0,
  suppressLockUntil: 0,
  safeMode: false,
  lockErrors: 0,
  lastLockErrorAt: 0,
  watchdogTimer: null,
  lifecycleBound: false,
  intentionalUnlock: false,
  onLockChange: null,
  onLockError: null,

  init(canvas) {
    const self = this;
    this.canvas = canvas;
    this.bindLifecycle();

    window.addEventListener('keydown', function (e) {
      if (e.code === 'Tab' || e.code === 'Space' || e.code.indexOf('Arrow') === 0) {
        e.preventDefault();
      }
      if (!self.keys[e.code]) self.pressed[e.code] = true;
      self.keys[e.code] = true;
    });

    window.addEventListener('keyup', function (e) {
      self.keys[e.code] = false;
    });

    window.addEventListener('blur', function () {
      self.releaseForBackground();
    });

    window.addEventListener('focus', function () {
      self.dx = 0;
      self.dy = 0;
    });

    window.addEventListener('mousedown', function (e) {
      self.mouse[e.button] = true;
      self.clicked[e.button] = true;
      if (e.target === canvas && e.button === 0) {
        self.dragging = true;
      }
    });

    window.addEventListener('mouseup', function (e) {
      self.mouse[e.button] = false;
      if (e.button === 0) self.dragging = false;
    });

    window.addEventListener('mousemove', function (e) {
      if (!self.enabled) return;
      // pointer lock — основной режим; без захвата обзор работает только
      // при зажатой ЛКМ. Иначе видимый курсор вращал бы камеру.
      if (self.locked || (self.lookEnabled && self.dragging)) {
        self.dx += e.movementX || 0;
        self.dy += e.movementY || 0;
      }
    });

    document.addEventListener('pointerlockchange', function () {
      const wasLocked = self.locked;
      self.locked = document.pointerLockElement === canvas;
      self.lockPending = false;
      if (self.locked) {
        self.intentionalUnlock = false;
        self.lockRetryAt = 0;
      } else {
        self.dragging = false;
        self.dx = 0;
        self.dy = 0;
        if (!self.intentionalUnlock) {
          self.lockRetryAt = performance.now() + 850;
        }
      }
      const intentional = self.intentionalUnlock;
      self.intentionalUnlock = false;
      if (self.onLockChange) self.onLockChange(self.locked, {
        intentional: intentional,
        wasLocked: wasLocked
      });
    });

    document.addEventListener('pointerlockerror', function () {
      self.locked = false;
      self.lockPending = false;
      self.dragging = false;
      const now = performance.now();
      if (now - self.lastLockErrorAt > 10000) self.lockErrors = 0;
      self.lastLockErrorAt = now;
      self.lockErrors += 1;
      self.lockRetryAt = now + 1500;
      if (self.lockErrors >= 3 && !self.safeMode) {
        self.setSafeMode(true);
      }
      if (self.onLockError) self.onLockError();
    });

    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    canvas.addEventListener('click', function () {
      if (MB.Audio) {
        MB.Audio.init();
        if (MB.Audio.forceResume) MB.Audio.forceResume();
        else MB.Audio.resume();
      }
      if (self.enabled && !self.locked && !self.safeMode) self.lock();
    });
  },

  canRequestLock() {
    // На телефоне pointer lock не нужен и недоступен — обзор идёт свайпом.
    if (this.touchActive) return false;
    if (this.safeMode) return false;
    if (!this.canvas || this.locked || this.lockPending) return false;
    if (document.hidden) return false;
    if (typeof document.hasFocus === 'function' && !document.hasFocus()) return false;
    if (performance.now() < this.lockRetryAt) return false;
    if (performance.now() < this.suppressLockUntil) return false;
    const activation = navigator.userActivation;
    if (activation && typeof activation.isActive === 'boolean' && !activation.isActive) {
      return false;
    }
    return true;
  },

  suppressLock(ms) {
    const until = performance.now() + Math.max(0, Number(ms) || 0);
    this.suppressLockUntil = Math.max(this.suppressLockUntil || 0, until);
  },

  setSafeMode(value) {
    const on = !!value;
    if (this.safeMode === on) return this.safeMode;
    this.safeMode = on;
    if (on) {
      this.unlock();
      this.keys = {};
      this.pressed = {};
      this.mouse = {};
      this.clicked = {};
      this.virtual = {};
      this.virtualPressed = {};
      if (MB.UI && MB.UI.toast) {
        MB.UI.toast('Захват мыши отключён — обзор перетаскиванием ЛКМ', 'warn');
      }
    } else {
      this.suppressLockUntil = 0;
      this.lockErrors = 0;
    }
    return this.safeMode;
  },

  bindLifecycle() {
    if (this.lifecycleBound) return;
    this.lifecycleBound = true;
    const self = this;
    const release = function () { self.hardRelease(); };
    window.addEventListener('pagehide', release);
    window.addEventListener('beforeunload', release);
    window.addEventListener('blur', release);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) release();
    });
    document.addEventListener('freeze', release);
    if (!this.watchdogTimer) {
      this.watchdogTimer = setInterval(function () {
        if (document.hidden ||
          (typeof document.hasFocus === 'function' && !document.hasFocus())) {
          if (self.locked || self.enabled) self.hardRelease();
        }
      }, 1000);
    }
  },

  lock() {
    if (this.touchActive) return false;
    if (!this.canRequestLock()) return false;
    this.lockPending = true;
    try {
      const result = this.canvas.requestPointerLock();
      if (result && typeof result.then === 'function') {
        const self = this;
        result.then(function () {
          self.lockPending = false;
        }).catch(function () {
          self.lockPending = false;
          self.lockRetryAt = performance.now() + 1100;
          if (self.onLockError) self.onLockError();
        });
      }
      return true;
    } catch (e) {
      this.lockPending = false;
      this.lockRetryAt = performance.now() + 1100;
      if (this.onLockError) this.onLockError();
      return false;
    }
  },

  unlock() {
    const hadLock = !!document.pointerLockElement;
    this.intentionalUnlock = hadLock;
    this.lockPending = false;
    this.lockRetryAt = 0;
    try {
      if (hadLock) document.exitPointerLock();
    } catch (e) { /* пусто */ }
    this.locked = false;
    this.dragging = false;
    this.dx = 0;
    this.dy = 0;
  },

  setEnabled(value) {
    this.enabled = !!value;
    if (!this.enabled) {
      this.keys = {};
      this.pressed = {};
      this.mouse = {};
      this.clicked = {};
      this.virtual = {};
      this.virtualPressed = {};
      this.dragging = false;
      this.dx = 0;
      this.dy = 0;
    }
  },

  releaseForBackground() {
    this.unlock();
    this.suppressLock(1500);
    this.setEnabled(false);
    this.setLook(false);
  },

  hardRelease() {
    this.unlock();
    this.suppressLock(2000);
    this.setEnabled(false);
    this.setLook(false);
    this.keys = {};
    this.pressed = {};
    this.mouse = {};
    this.clicked = {};
    this.virtual = {};
    this.virtualPressed = {};
  },

  setLook(value) {
    this.lookEnabled = !!value;
    if (!this.lookEnabled) {
      this.dragging = false;
      this.dx = 0;
      this.dy = 0;
    }
  },

  down(code) { return !!this.keys[code] || !!this.virtual[code]; },

  pressedOnce(code) { return !!this.pressed[code] || !!this.virtualPressed[code]; },

  // ---------- Виртуальный слой для сенсорных кнопок ----------
  pressCode(code) {
    if (!code) return;
    if (!this.virtual[code]) this.virtualPressed[code] = true;
    this.virtual[code] = true;
  },

  releaseCode(code) {
    if (!code) return;
    this.virtual[code] = false;
  },

  pressMouse(button) {
    const b = button == null ? 0 : button;
    this.mouse[b] = true;
    this.clicked[b] = true;
  },

  releaseMouse(button) {
    const b = button == null ? 0 : button;
    this.mouse[b] = false;
  },

  addLook(dx, dy) {
    if (!this.enabled) return;
    this.dx += dx || 0;
    this.dy += dy || 0;
  },

  releaseAllVirtual() {
    this.virtual = {};
    this.virtualPressed = {};
    if (this.touchActive) {
      this.mouse[0] = false;
      this.mouse[2] = false;
    }
  },

  consumeMouse() {
    const out = { dx: this.dx, dy: this.dy };
    this.dx = 0;
    this.dy = 0;
    return out;
  },

  clickedOnce(button) {
    return !!this.clicked[button || 0];
  },

  endFrame() {
    this.pressed = {};
    this.clicked = {};
    this.virtualPressed = {};
  }
};
