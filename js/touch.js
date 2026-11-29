/* ============================================================================
   touch.js — экранные кнопки для телефона: стик, обзор свайпом, действия.
   Работает поверх MB.Input: кнопки выставляют те же коды, что и клавиатура.
   ========================================================================== */
window.MB = window.MB || {};

MB.Touch = {
  active: false,
  ready: false,
  forced: null,
  isPhone: false,
  gameplay: false,
  stick: { id: null, dx: 0, dy: 0 },
  lookId: null,
  lookPos: { x: 0, y: 0 },

  isCoarse() {
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return true;
    return (navigator.maxTouchPoints || 0) > 0;
  },

  init() {
    if (this.ready) return;
    this.ready = true;

    const params = new URLSearchParams(location.search);
    const query = params.get('touch');
    let forced = null;
    if (query === '1') forced = true;
    else if (query === '0') forced = false;
    this.forced = forced;

    this.isPhone = this.isCoarse() || forced === true;
    document.body.classList.toggle('is-phone', this.isPhone);
    document.body.classList.toggle('is-phone-hp', this.isPhone);

    this.bind();
    this.setActive(forced == null ? this.isPhone : forced);
  },

  setActive(on) {
    this.active = !!on;
    MB.Input.touchActive = this.active;
    document.body.classList.toggle('is-touch', this.active);
    this.applyVisibility();
    if (this.active) MB.Input.unlock();
  },

  // Показываем кнопки только в бою/хабе: меню и модальные экраны не перекрываем.
  setScreen(name) {
    this.gameplay = (name === 'hud' || name === 'hub');
    this.applyVisibility();
  },

  applyVisibility() {
    const ui = document.getElementById('touch-ui');
    if (!ui) return;
    const show = this.active && this.gameplay;
    ui.classList.toggle('is-hidden', !show);
    if (!show) this.releaseAll();
  },

  toggle() {
    // Сенсорное управление включается автоматически на телефоне.
    // Оставлено для отладочных вызовов из консоли.
    this.setActive(!this.active);
  },

  bind() {
    const self = this;
    const canControl = function () {
      return self.active && MB.Input.enabled;
    };

    // Первый тап: разблокировка звука (требование мобильных браузеров).
    document.addEventListener('pointerdown', function () {
      if (!self.active || !MB.Audio) return;
      MB.Audio.init();
      if (MB.Audio.forceResume) MB.Audio.forceResume();
      else MB.Audio.resume();
    }, { passive: true });

    // Запрет прокрутки и зума по игровому полю и кнопкам.
    ['touchstart', 'touchmove', 'gesturestart', 'dblclick'].forEach(function (name) {
      document.addEventListener(name, function (e) {
        if (!self.active) return;
        const t = e.target;
        if (!t || !t.closest) return;
        if (t.closest('#touch-ui') || t.closest('#game')) e.preventDefault();
      }, { passive: false });
    });

    const base = document.getElementById('touch-stick');
    if (base) {
      base.addEventListener('pointerdown', function (e) {
        if (!canControl()) return;
        e.preventDefault();
        self.stick.id = e.pointerId;
        try { base.setPointerCapture(e.pointerId); } catch (err) { /* пусто */ }
        base.classList.add('is-active');
        self.moveStick(e.clientX, e.clientY);
      });
      base.addEventListener('pointermove', function (e) {
        if (self.stick.id !== e.pointerId) return;
        e.preventDefault();
        self.moveStick(e.clientX, e.clientY);
      });
      const endStick = function (e) {
        if (self.stick.id !== e.pointerId) return;
        self.stick.id = null;
        self.stick.dx = 0;
        self.stick.dy = 0;
        base.classList.remove('is-active');
        const knob = document.getElementById('touch-knob');
        if (knob) knob.style.transform = 'translate(-50%, -50%)';
        self.applyStick();
      };
      base.addEventListener('pointerup', endStick);
      base.addEventListener('pointercancel', endStick);
    }

    const look = document.getElementById('touch-look');
    if (look) {
      look.addEventListener('pointerdown', function (e) {
        if (!canControl()) return;
        e.preventDefault();
        self.lookId = e.pointerId;
        self.lookPos.x = e.clientX;
        self.lookPos.y = e.clientY;
        try { look.setPointerCapture(e.pointerId); } catch (err) { /* пусто */ }
      });
      look.addEventListener('pointermove', function (e) {
        if (self.lookId !== e.pointerId) return;
        e.preventDefault();
        const dx = e.clientX - self.lookPos.x;
        const dy = e.clientY - self.lookPos.y;
        self.lookPos.x = e.clientX;
        self.lookPos.y = e.clientY;
        const cfg = (MB.Config && MB.Config.touch) || {};
        const sens = (MB.UI && MB.UI.settings ? MB.UI.settings.sensitivity : 1) || 1;
        MB.Input.addLook(dx * (cfg.lookScale || 2.2) * sens,
          dy * (cfg.lookScale || 2.2) * sens);
      });
      const endLook = function (e) {
        if (self.lookId === e.pointerId) self.lookId = null;
      };
      look.addEventListener('pointerup', endLook);
      look.addEventListener('pointercancel', endLook);
      look.addEventListener('pointerleave', endLook);
    }

    this.bindButtons();
  },

  bindButtons() {
    const self = this;
    const canControl = function () {
      return self.active && MB.Input.enabled;
    };

    document.querySelectorAll('#touch-ui [data-code], #touch-ui [data-mouse]')
      .forEach(function (btn) {
        const code = btn.getAttribute('data-code');
        const mouse = btn.getAttribute('data-mouse');
        const press = function (e) {
          if (!canControl()) return;
          e.preventDefault();
          btn.classList.add('is-down');
          if (code) MB.Input.pressCode(code);
          if (mouse != null) MB.Input.pressMouse(Number(mouse) || 0);
        };
        const release = function () {
          btn.classList.remove('is-down');
          if (code) MB.Input.releaseCode(code);
          if (mouse != null) MB.Input.releaseMouse(Number(mouse) || 0);
        };
        btn.addEventListener('pointerdown', press);
        btn.addEventListener('pointerup', release);
        btn.addEventListener('pointercancel', release);
        btn.addEventListener('pointerleave', release);
        btn.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      });

    // Тапы по служебным кнопкам. Именно pointerdown, потому что глобальный
    // touchstart ниже вызывает preventDefault и отменяет click на телефоне.
    function tap(id, fn) {
      const el = document.getElementById(id);
      if (!el) return;
      let last = 0;
      el.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        e.stopPropagation();
        const now = Date.now();
        if (now - last < 250) return;
        last = now;
        if (MB.Audio) MB.Audio.sfx('click');
        el.classList.add('is-down');
        setTimeout(function () { el.classList.remove('is-down'); }, 120);
        fn();
      });
      el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    }

    tap('touch-weapon', function () {
      if (!canControl()) return;
      const p = MB.Player;
      if (!p || !p.setWeapon) return;
      p.setWeapon(p.weapon === 'bow' ? 'sword' : 'bow');
      if (MB.UI) MB.UI.setWeapon(p.weapon);
      MB.Touch.refresh();
    });
    tap('touch-pause', function () {
      if (MB.Game && MB.Game.pauseGame) MB.Game.pauseGame();
    });
    tap('touch-fullscreen', function () { self.toggleFullscreen(); });

    document.addEventListener('visibilitychange', function () { self.releaseAll(); });
    window.addEventListener('blur', function () { self.releaseAll(); });
  },

  moveStick(x, y) {
    const base = document.getElementById('touch-stick');
    if (!base) return;
    const r = base.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const max = Math.max(24, r.width * 0.36);
    let dx = x - cx;
    let dy = y - cy;
    const len = Math.hypot(dx, dy) || 1;
    const k = Math.min(1, max / len);
    dx *= k;
    dy *= k;
    this.stick.dx = dx / max;
    this.stick.dy = dy / max;
    const knob = document.getElementById('touch-knob');
    if (knob) {
      knob.style.transform = 'translate(calc(-50% + ' + dx.toFixed(1) + 'px), ' +
        'calc(-50% + ' + dy.toFixed(1) + 'px))';
    }
    this.applyStick();
  },

  applyStick() {
    const cfg = (MB.Config && MB.Config.touch) || {};
    const dz = cfg.deadzone == null ? 0.18 : cfg.deadzone;
    let x = this.stick.dx;
    let y = this.stick.dy;
    if (Math.abs(x) < dz) x = 0;
    if (Math.abs(y) < dz) y = 0;
    this.setCode('KeyA', x < -0.2);
    this.setCode('KeyD', x > 0.2);
    this.setCode('KeyW', y < -0.2);
    this.setCode('KeyS', y > 0.2);
  },

  setCode(code, on) {
    if (on) MB.Input.pressCode(code);
    else MB.Input.releaseCode(code);
  },

  releaseAll() {
    this.stick.id = null;
    this.stick.dx = 0;
    this.stick.dy = 0;
    this.lookId = null;
    const base = document.getElementById('touch-stick');
    if (base) base.classList.remove('is-active');
    const knob = document.getElementById('touch-knob');
    if (knob) knob.style.transform = 'translate(-50%, -50%)';
    MB.Input.releaseAllVirtual();
    document.querySelectorAll('#touch-ui .is-down').forEach(function (el) {
      el.classList.remove('is-down');
    });
  },

  toggleFullscreen() {
    const el = document.documentElement;
    if (!document.fullscreenElement) {
      const req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (!req) return;
      try {
        const p = req.call(el);
        if (p && p.then) {
          p.then(function () {
            if (screen.orientation && screen.orientation.lock) {
              screen.orientation.lock('landscape').catch(function () { /* iOS */ });
            }
          }).catch(function () { /* отказ */ });
        }
      } catch (e) { /* пусто */ }
    } else if (document.exitFullscreen) {
      document.exitFullscreen().catch(function () { /* пусто */ });
    }
  },

  // Обновляет подписи и видимость кнопок под текущий бой/хаб.
  refresh() {
    if (!this.ready || !this.active) return;
    if (!this._ui) {
      this._ui = {
        robot: document.getElementById('touch-robot'),
        fly: document.getElementById('touch-fly'),
        potion: document.getElementById('touch-potion'),
        potionCount: document.getElementById('touch-potion-count'),
        ult: document.getElementById('touch-ult'),
        ultState: document.getElementById('touch-ult-state'),
        weaponLabel: document.getElementById('touch-weapon-label')
      };
    }
    const ui = this._ui;
    const robot = ui.robot;
    if (robot && MB.Player) {
      const has = !!MB.Player.robotItem && !MB.Player.noRobot;
      robot.classList.toggle('is-hidden', !has);
    }

    const player = MB.Player;
    if (!player) return;

    const fly = ui.fly;
    if (fly) fly.classList.toggle('is-hidden', !player.robotActive);

    const potion = ui.potion;
    const potionCount = ui.potionCount;
    if (potion && potionCount) {
      const count = Math.max(0, player.potions || 0);
      if (this._potionCount !== count) {
        this._potionCount = count;
        potionCount.textContent = '×' + count;
      }
      potion.classList.toggle('is-disabled', count <= 0);
      potion.setAttribute('aria-disabled', count <= 0 ? 'true' : 'false');
    }

    const ult = ui.ult;
    const ultState = ui.ultState;
    if (ult && ultState) {
      const sword = player.activeSword ? player.activeSword() : player.swordItem;
      const hasUlt = !!(sword && sword.ult);
      const cd = Math.max(0, player.ultCd || 0);
      const state = !hasUlt ? 'НЕТ' : (cd > 0 ? Math.ceil(cd) + 'с' : 'ГОТОВ');
      if (this._ultState !== state) {
        this._ultState = state;
        ultState.textContent = state;
      }
      ult.classList.toggle('is-ready', hasUlt && cd <= 0);
      ult.classList.toggle('is-disabled', !hasUlt);
      ult.setAttribute('aria-disabled', !hasUlt ? 'true' : 'false');
    }

    const weaponLabel = ui.weaponLabel;
    if (weaponLabel) {
      const bow = player.weapon === 'bow';
      const label = bow ? 'ЛУК' : 'МЕЧ';
      if (weaponLabel.textContent !== label) weaponLabel.textContent = label;
    }
  }
};

// Скрипт подключён после DOM — инициализируемся сразу.
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', function () { MB.Touch.init(); });
} else {
  MB.Touch.init();
}
