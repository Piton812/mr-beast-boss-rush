/* ============================================================================
   ui.js — DOM-интерфейс: меню, HUD, интро, хаб, победа, касса, финал.
   ========================================================================== */
window.MB = window.MB || {};

MB.UI = {
  scene: null,
  camera: null,
  engine: null,
  callbacks: {},
  settings: {
    sensitivity: 1, invertY: false, quality: 'normal', muted: false, music: true,
    gamepad: true, padSens: 1, mouseLock: true
  },
  records: { best: 0, total: 0, runs: 0, kills: 0 },
  profile: null,
  moneyShown: 0,
  moneyTarget: 0,
  hudCache: {},
  caseDef: null,
  caseResult: false,
  admin: null,
  adminUnlocked: false,

  el(id) { return document.getElementById(id); },

  init() {
    this.loadSettings();
    this.bindStatic();
    this.applySettingsToControls();
    this.applyPhoneHp();
    this.show('menu');
    this.setCrosshair(false);
    this.setDarkness(0);
  },

  bind3D(scene, camera, engine) {
    this.scene = scene;
    this.camera = camera;
    this.engine = engine;
  },

  setCallbacks(callbacks) {
    this.callbacks = callbacks || {};
  },

  bindStatic() {
    const self = this;
    function click(id, fn) {
      const node = self.el(id);
      if (node) node.addEventListener('click', function () {
        if (MB.Audio.forceResume) MB.Audio.forceResume();
        MB.Audio.sfx('click');
        fn();
      });
    }

    click('btn-start', function () { if (self.callbacks.onStart) self.callbacks.onStart(); });
    click('btn-stream-yes', function () { if (self.callbacks.onStreamYes) self.callbacks.onStreamYes(); });
    click('btn-stream-no', function () { if (self.callbacks.onStreamNo) self.callbacks.onStreamNo(); });
    click('btn-ny', function () {
      if (MB.NewYear) MB.NewYear.open();
    });
    click('btn-ny-close', function () {
      if (MB.NewYear) MB.NewYear.close();
    });
    click('btn-mg-close', function () {
      if (MB.Minigames) MB.Minigames.close();
    });
    click('btn-release-mouse', function () {
      if (MB.Input) MB.Input.hardRelease();
      if (MB.Audio) MB.Audio.hardStop();
      MB.UI.toast('Мышь и звук освобождены', 'info');
    });
    click('btn-resume', function () { if (self.callbacks.onResume) self.callbacks.onResume(); });
    click('btn-pause-menu', function () { if (self.callbacks.onAbandon) self.callbacks.onAbandon(); });
    click('btn-dead-menu', function () { if (self.callbacks.onMenu) self.callbacks.onMenu(); });
    click('btn-victory-next', function () { if (self.callbacks.onVictoryNext) self.callbacks.onVictoryNext(); });
    click('btn-elevator-close', function () { if (MB.Game && MB.Game.closeElevator) MB.Game.closeElevator(); });
    click('btn-cashout', function () { if (self.callbacks.onCashOut) self.callbacks.onCashOut(); });
    click('btn-cashout-no', function () { self.hideCashout(); });
    click('btn-cashout-yes', function () {
      self.hideCashout();
      if (self.callbacks.onCashOutYes) self.callbacks.onCashOutYes();
    });
    click('btn-again', function () { if (self.callbacks.onStart) self.callbacks.onStart(); });
    click('btn-final-menu', function () { if (self.callbacks.onMenu) self.callbacks.onMenu(); });
    click('btn-case-open', function () {
      if (self.caseResult) {
        self.hideCase();
        return;
      }
      if (!self.caseDef) return;
      if (MB.Cases.moneyOf(self.caseDef.run) < self.caseDef.cost) return;
      if (self.callbacks.onCaseOpen) self.callbacks.onCaseOpen(self.caseDef.def.id);
    });
    click('btn-case-close', function () { self.hideCase(); });
    click('btn-elite-close', function () { self.hideEliteCases(); });
    click('btn-inventory', function () { if (self.callbacks.onInventory) self.callbacks.onInventory(); });
    click('btn-mp', function () { if (self.callbacks.onMultiplayer) self.callbacks.onMultiplayer(); });
    click('btn-hub-inventory', function () {
      if (self.callbacks.onHubInventory) self.callbacks.onHubInventory();
    });
    click('btn-inventory-close', function () {
      self.hideInventory();
      if (self.callbacks.onInventoryClose) self.callbacks.onInventoryClose();
    });
    click('btn-equip-best', function () {
      if (self.callbacks.onEquipBest) self.callbacks.onEquipBest();
    });
    click('btn-admin', function () {
      if (self.callbacks.onAdminOpen) self.callbacks.onAdminOpen();
    });
    click('btn-admin-login', function () { self.tryAdminLogin(); });
    click('btn-admin-close', function () { self.hideAdmin(); });
    click('btn-admin-close2', function () { self.hideAdmin(); });
    click('btn-admin-apply', function () {
      if (self.callbacks.onAdminApply) self.callbacks.onAdminApply(self.readAdminForm());
    });
    click('btn-admin-reset', function () {
      if (self.callbacks.onAdminReset) self.callbacks.onAdminReset();
    });
    click('btn-admin-case-reset', function () {
      if (self.callbacks.onAdminCaseReset) self.callbacks.onAdminCaseReset();
    });
    click('btn-admin-storm', function () {
      if (self.callbacks.onWinterStorm) self.callbacks.onWinterStorm();
    });
    click('btn-admin-money', function () {
      const input = self.el('admin-money-amount');
      if (self.callbacks.onAdminAddMoney) {
        self.callbacks.onAdminAddMoney(input ? input.value : 0);
      }
    });
    click('btn-admin-damage-max', function () {
      const input = self.el('admin-damage');
      if (input) input.value = '1000000000';
    });
    click('btn-admin-boss-damage-max', function () {
      const input = self.el('admin-boss-damage');
      if (input) input.value = '1000000000';
    });
    click('btn-admin-best', function () {
      if (self.callbacks.onAdminEquipBest) self.callbacks.onAdminEquipBest();
    });
    ['sword', 'quiver', 'armor', 'robot'].forEach(function (kind) {
      const search = self.el('admin-' + kind + '-search');
      if (search) {
        search.addEventListener('input', function () {
          self.filterAdminGear(kind);
        });
      }
    });
    const adminPass = this.el('admin-password');
    if (adminPass) {
      adminPass.addEventListener('keydown', function (event) {
        if (event.key === 'Enter') {
          event.preventDefault();
          self.tryAdminLogin();
        }
      });
    }

    const sens = this.el('opt-sens');
    if (sens) {
      sens.addEventListener('input', function () {
        self.settings.sensitivity = parseFloat(sens.value) || 1;
        self.saveSettings();
        const label = self.el('sens-value');
        if (label) label.textContent = self.settings.sensitivity.toFixed(1);
      });
    }
    const invert = this.el('opt-invert');
    if (invert) {
      invert.addEventListener('change', function () {
        self.settings.invertY = !!invert.checked;
        self.saveSettings();
      });
    }
    const mouseLock = this.el('opt-mouselock');
    if (mouseLock) {
      mouseLock.addEventListener('change', function () {
        self.settings.mouseLock = !!mouseLock.checked;
        if (MB.Input) MB.Input.setSafeMode(!self.settings.mouseLock);
        self.saveSettings();
        MB.UI.toast(self.settings.mouseLock
          ? 'Захват мыши включён'
          : 'Захват мыши выключен — обзор перетаскиванием ЛКМ', 'info');
      });
    }
    const quality = this.el('opt-quality');
    if (quality) {
      quality.addEventListener('change', function () {
        self.settings.quality = quality.value;
        localStorage.setItem('mb_quality_manual', '1');
        self.saveSettings();
        if (MB.Game && MB.Game.applySettings) MB.Game.applySettings();
      });
    }
    const mute = this.el('opt-mute');
    if (mute) {
      mute.addEventListener('change', function () {
        self.settings.muted = !!mute.checked;
        MB.Audio.setMuted(self.settings.muted);
        self.saveSettings();
      });
    }
    const music = this.el('opt-music');
    if (music) {
      music.addEventListener('change', function () {
        self.settings.music = !!music.checked;
        if (MB.Audio.setMusicEnabled) MB.Audio.setMusicEnabled(self.settings.music);
        self.saveSettings();
        MB.UI.toast(self.settings.music ? 'Музыка включена' : 'Музыка выключена', 'info');
      });
    }
    const gamepad = this.el('opt-gamepad');
    if (gamepad) {
      gamepad.addEventListener('change', function () {
        self.settings.gamepad = !!gamepad.checked;
        self.saveSettings();
        if (MB.Gamepad) MB.Gamepad.loadSettings();
        if (MB.Gamepad && !MB.Gamepad.enabled) MB.Gamepad.resetState();
        MB.UI.toast(self.settings.gamepad ? 'Геймпад включён' : 'Геймпад выключен', 'info');
      });
    }
    const padSens = this.el('opt-pad-sens');
    if (padSens) {
      padSens.addEventListener('input', function () {
        self.settings.padSens = MB.Utils.clamp(Number(padSens.value) || 1, 0.3, 2.5);
        const label = self.el('pad-sens-value');
        if (label) label.textContent = self.settings.padSens.toFixed(1);
        self.saveSettings();
        if (MB.Gamepad) MB.Gamepad.loadSettings();
      });
    }
  },

  loadSettings() {
    try {
      const raw = localStorage.getItem(MB.Config.save.settings);
      if (raw) {
        const data = JSON.parse(raw);
        this.settings.sensitivity = MB.Utils.clamp(Number(data.sensitivity) || 1, 0.3, 2.5);
        this.settings.invertY = !!data.invertY;
        this.settings.quality = data.quality === 'safe' ? 'safe' : 'normal';
        this.settings.muted = !!data.muted;
        this.settings.music = data.music == null ? true : !!data.music;
        this.settings.gamepad = data.gamepad == null ? true : !!data.gamepad;
        this.settings.padSens = MB.Utils.clamp(Number(data.padSens) || 1, 0.3, 2.5);
      }
    } catch (e) { /* стандартные настройки */ }
    // На телефоне по умолчанию «быстрое» качество, пока игрок не выбрал вручную.
    if (MB.Touch && MB.Touch.active && !localStorage.getItem('mb_quality_manual')) {
      this.settings.quality = 'safe';
    }
  },

  saveSettings() {
    try {
      localStorage.setItem(MB.Config.save.settings, JSON.stringify(this.settings));
    } catch (e) { /* приватный режим */ }
  },

  applySettingsToControls() {
    const sens = this.el('opt-sens');
    if (sens) sens.value = String(this.settings.sensitivity);
    const sensLabel = this.el('sens-value');
    if (sensLabel) sensLabel.textContent = this.settings.sensitivity.toFixed(1);
    const invert = this.el('opt-invert');
    if (invert) invert.checked = this.settings.invertY;
    const mouseLock = this.el('opt-mouselock');
    if (mouseLock) mouseLock.checked = this.settings.mouseLock;
    if (MB.Input) MB.Input.setSafeMode(!this.settings.mouseLock);
    const quality = this.el('opt-quality');
    if (quality) quality.value = this.settings.quality;
    const mute = this.el('opt-mute');
    if (mute) mute.checked = this.settings.muted;
    const music = this.el('opt-music');
    if (music) music.checked = this.settings.music;
    const gamepad = this.el('opt-gamepad');
    if (gamepad) gamepad.checked = this.settings.gamepad;
    const padSens = this.el('opt-pad-sens');
    if (padSens) padSens.value = String(this.settings.padSens);
    const padLabel = this.el('pad-sens-value');
    if (padLabel) padLabel.textContent = this.settings.padSens.toFixed(1);
    MB.Audio.setMuted(this.settings.muted);
    if (MB.Audio.setMusicEnabled) MB.Audio.setMusicEnabled(this.settings.music);
  },

  applyPhoneHp() {
    const on = !!(MB.Touch && (MB.Touch.isPhone || MB.Touch.isCoarse()));
    document.body.classList.toggle('is-phone-hp', on);
  },

  show(name) {
    const screens = ['menu', 'intro', 'victory', 'hub', 'pause', 'dead', 'final', 'mp', 'stream', 'ny', 'minigame'];
    screens.forEach(function (key) {
      const node = MB.UI.el('screen-' + key);
      if (node) node.classList.toggle('is-active', key === name);
    });
    const hud = this.el('hud');
    if (hud) hud.classList.toggle('is-active', name === 'hud' || name === 'pause');
    const daily = this.el('screen-daily');
    if (daily) daily.classList.remove('is-active');
    const elite = this.el('screen-elite');
    if (elite) elite.classList.remove('is-active');
    const cameo = this.el('screen-cameo');
    if (cameo) cameo.classList.remove('is-active');
    if (MB.Touch && MB.Touch.setScreen) MB.Touch.setScreen(name);
    if (name !== 'cashout') this.hideCashout();
    if (name !== 'menu') this.hideInventory();
    if (name === 'menu') {
      if (MB.NewYear) MB.NewYear.syncMenu();
      if (this.profile) this.updateMenu(this.profile);
      else this.refreshMenuRecords();
    }
  },

  // Чистая кат-сцена: без карточки интро, HUD и сенсорных кнопок.
  showCinematic() {
    const screens = ['menu', 'intro', 'victory', 'hub', 'pause', 'dead', 'final', 'mp', 'stream', 'ny', 'minigame'];
    screens.forEach(function (key) {
      const node = MB.UI.el('screen-' + key);
      if (node) node.classList.remove('is-active');
    });
    const hud = this.el('hud');
    if (hud) hud.classList.remove('is-active');
    if (MB.Touch && MB.Touch.setScreen) MB.Touch.setScreen('intro');
    this.hideCashout();
    this.hideInventory();
  },

  refreshMenuRecords() {
    const r = this.records;
    const best = this.el('menu-best');
    const total = this.el('menu-total');
    const runs = this.el('menu-runs');
    if (best) best.textContent = MB.Utils.formatMoney(r.best);
    if (total) total.textContent = MB.Utils.formatMoney(r.total);
    if (runs) runs.textContent = String(r.runs);
  },

  showElevator(floors, current) {
    const panel = this.el('elevator-panel');
    const box = this.el('elevator-buttons');
    if (!panel || !box) return;
    box.textContent = '';
    (floors || []).forEach(function (floor) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn ' + (floor.index === current ? 'btn-ghost' : 'btn-primary');
      btn.textContent = 'ЭТАЖ ' + floor.index;
      btn.disabled = floor.index === current;
      btn.addEventListener('click', function () {
        if (MB.Audio.forceResume) MB.Audio.forceResume();
        MB.Audio.sfx('click');
        if (MB.Game && MB.Game.chooseFloor) MB.Game.chooseFloor(floor.index);
      });
      box.appendChild(btn);
    });
    panel.classList.remove('is-hidden');
  },

  hideElevator() {
    const panel = this.el('elevator-panel');
    if (panel) panel.classList.add('is-hidden');
  },

  toast(text, kind) {
    const box = this.el('toasts');
    if (!box) return;
    const item = document.createElement('div');
    item.className = 'toast toast-' + (kind || 'info');
    item.textContent = text;
    box.appendChild(item);
    while (box.children.length > 4) box.removeChild(box.firstChild);
    setTimeout(function () {
      item.classList.add('is-out');
      setTimeout(function () {
        if (item.parentNode) item.parentNode.removeChild(item);
      }, 350);
    }, 2400);
  },

  flash(color, strength) {
    const node = this.el('damage-flash');
    if (!node) return;
    node.style.backgroundColor = color || '#e8262a';
    node.style.transition = 'none';
    node.style.opacity = String(strength == null ? 0.35 : strength);
    requestAnimationFrame(function () {
      node.style.transition = 'opacity 380ms ease-out';
      node.style.opacity = '0';
    });
  },

  setDarkness(value) {
    const node = this.el('darkness');
    if (node) node.style.opacity = String(MB.Utils.clamp(value, 0, 0.9));
  },

  update(dt) {
    const diff = this.moneyTarget - this.moneyShown;
    if (Math.abs(diff) < 0.7) this.moneyShown = this.moneyTarget;
    else this.moneyShown += diff * Math.min(1, 8 * dt);
    const text = MB.Utils.formatMoney(this.moneyShown);
    if (this.hudCache.money !== text) {
      this.hudCache.money = text;
      const node = this.el('hud-money');
      if (node) node.textContent = text;
    }
  },

  setMoney(value, immediate) {
    this.moneyTarget = Math.max(0, Math.round(value || 0));
    if (immediate) {
      this.moneyShown = this.moneyTarget;
      this.update(1);
    }
  },

  setTimer(seconds) {
    const text = MB.Utils.formatTime(seconds);
    if (this.hudCache.timer !== text) {
      this.hudCache.timer = text;
      const node = this.el('hud-timer');
      if (node) node.textContent = text;
    }
  },

  setAttempts(count) {
    if (this.hudCache.attempts === count) return;
    this.hudCache.attempts = count;
    const node = this.el('hud-attempts');
    if (node) node.textContent = 'ПОПЫТКА: ' + count;
  },

  setHearts(hp, maxHp) {
    const key = Math.ceil(hp) + ':' + maxHp;
    if (this.hudCache.hearts === key) return;
    this.hudCache.hearts = key;
    const box = this.el('hearts');
    if (!box) return;
    box.textContent = '';
    const total = Math.max(10, Math.ceil(maxHp / 10));
    const per = 10;
    for (let i = 0; i < total; i += 1) {
      const heart = document.createElement('span');
      const value = hp - i * per;
      heart.className = 'heart';
      if (value >= per) heart.classList.add('is-full');
      else if (value > 0) heart.classList.add('is-half');
      else heart.classList.add('is-empty');
      heart.textContent = '♥';
      box.appendChild(heart);
    }
  },

  setGear(sword, armor, quiver, robot) {
    const key = (sword ? sword.id : '-') + ':' + (armor ? armor.id : '-') +
      ':' + (quiver ? quiver.id : '-') + ':' + (robot ? robot.id : '-');
    if (this.hudCache.gear === key) return;
    this.hudCache.gear = key;
    const node = this.el('gear-state');
    if (!node) return;
    node.textContent = 'МЕЧ: ' + (sword ? sword.name.toUpperCase() : 'СТАЛЬНОЙ') +
      ' · КОЛЧАН: ' + (quiver ? quiver.name.toUpperCase() : 'ОБЫЧНЫЙ') +
      ' · БРОНЯ: ' + (armor ? armor.name.toUpperCase() : 'НЕТ') +
      ' · РОБОТ: ' + (robot ? robot.name.toUpperCase() : 'НЕТ');
    node.classList.toggle('is-geared', !!(sword || armor || quiver || robot));
  },

  setRobot(robot, fuel, active, refillT) {
    const node = this.el('robot-state');
    if (!node) return;
    node.classList.toggle('is-hidden', !robot);
    if (!robot) return;
    const max = robot.flight || 1;
    const pct = MB.Utils.clamp((fuel / max) * 100, 0, 100);
    const key = Math.round(pct) + ':' + (active ? 1 : 0) + ':' + Math.ceil(refillT || 0);
    if (this.hudCache.robot === key) return;
    this.hudCache.robot = key;
    const fill = this.el('robot-fill');
    const label = this.el('robot-label');
    if (fill) fill.style.width = pct.toFixed(0) + '%';
    if (label) {
      if (active) label.textContent = '🤖 ПОЛЁТ: ' + fuel.toFixed(1) + ' с';
      else if (fuel > 0.05) label.textContent = '🤖 R — ПОЛЁТ (' + fuel.toFixed(1) + ' с)';
      else if (refillT > 0) label.textContent = '🤖 БАЛЛОН: ' + Math.ceil(refillT) + ' с';
      else label.textContent = '🤖 B — КУПИТЬ БАЛЛОН $10 000';
    }
  },

  setUltimate(item, cooldown) {
    const ult = item && item.ult;
    const node = this.el('ult-state');
    if (!node) return;
    node.classList.toggle('is-hidden', !ult);
    if (!ult) return;
    const text = cooldown > 0 ? 'V ' + ult.name + ': ' + cooldown.toFixed(1)
      : 'V ' + ult.name + ': ГОТОВ';
    if (this.hudCache.ult === text) return;
    this.hudCache.ult = text;
    node.textContent = text;
    node.classList.toggle('is-ready', !(cooldown > 0));
  },

  setGuard(count) {
    const node = this.el('guard-state');
    if (!node) return;
    node.classList.toggle('is-hidden', !(count > 0));
    const text = 'ИГНОР: ' + count;
    if (this.hudCache.guard === text) return;
    this.hudCache.guard = text;
    node.textContent = text;
  },

  setBurn(seconds) {
    const node = this.el('burn-state');
    if (!node) return;
    node.classList.toggle('is-hidden', !(seconds > 0));
    const text = 'ГОРИШЬ: ' + Math.max(0, seconds).toFixed(1);
    if (this.hudCache.burn === text) return;
    this.hudCache.burn = text;
    node.textContent = text;
  },

  setBleed(seconds) {
    const node = this.el('bleed-state');
    if (!node) return;
    node.classList.toggle('is-hidden', !(seconds > 0));
    const text = 'КРОВОТЕЧЕНИЕ: ' + Math.max(0, seconds).toFixed(1);
    if (this.hudCache.bleed === text) return;
    this.hudCache.bleed = text;
    node.textContent = text;
    node.style.color = '#ff5d6c';
    node.style.borderColor = 'rgba(255, 59, 59, 0.55)';
  },

  // ---------- Статусы боссов: яд, иссушение, слепота, заморозка ----------
  setPoison(seconds) {
    const node = this.el('poison-state');
    if (!node) return;
    node.classList.toggle('is-hidden', !(seconds > 0));
    const text = 'ЯД: ' + Math.max(0, seconds).toFixed(1);
    if (this.hudCache.poison === text) return;
    this.hudCache.poison = text;
    node.textContent = text;
    node.style.color = '#7aff9a';
    node.style.borderColor = 'rgba(122, 255, 154, 0.55)';
  },

  setWither(seconds) {
    const node = this.el('wither-state');
    if (!node) return;
    node.classList.toggle('is-hidden', !(seconds > 0));
    const text = 'ИССУШЕНИЕ: ' + Math.max(0, seconds).toFixed(1);
    if (this.hudCache.wither === text) return;
    this.hudCache.wither = text;
    node.textContent = text;
    node.style.color = '#c9a7ff';
    node.style.borderColor = 'rgba(176, 108, 255, 0.55)';
  },

  setBlind(seconds, strength) {
    const node = this.el('blind-state');
    if (node) {
      node.classList.toggle('is-hidden', !(seconds > 0));
      const text = 'СЛЕПОТА: ' + Math.max(0, seconds).toFixed(1);
      if (this.hudCache.blind !== text) {
        this.hudCache.blind = text;
        node.textContent = text;
        node.style.color = '#9fb4c8';
        node.style.borderColor = 'rgba(159, 180, 200, 0.55)';
      }
    }
    const veil = this.el('blind-veil');
    if (!veil) return;
    const level = seconds > 0 ? Math.max(0.25, strength || 0.82) : 0;
    const alpha = level > 0 ? (0.35 + level * 0.55).toFixed(2) : '0';
    if (this.hudCache.blindVeil === alpha) return;
    this.hudCache.blindVeil = alpha;
    veil.style.opacity = alpha;
  },

  setFreeze(seconds) {
    const node = this.el('freeze-state');
    if (node) {
      node.classList.toggle('is-hidden', !(seconds > 0));
      const text = 'ЗАМОРОЗКА: ' + Math.max(0, seconds).toFixed(1);
      if (this.hudCache.freeze !== text) {
        this.hudCache.freeze = text;
        node.textContent = text;
        node.style.color = '#8ef0ff';
        node.style.borderColor = 'rgba(142, 240, 255, 0.55)';
      }
    }
    const vignette = this.el('frost-vignette');
    if (!vignette) return;
    const alpha = seconds > 0 ? '1' : '0';
    if (this.hudCache.frostVignette === alpha) return;
    this.hudCache.frostVignette = alpha;
    vignette.style.opacity = alpha;
  },

  setOxygen(value, max, visible) {
    const pct = MB.Utils.clamp(((value || 0) / (max || 100)) * 100, 0, 100);
    const key = Math.round(pct) + ':' + (visible ? 1 : 0);
    if (this.hudCache.oxygen === key) return;
    this.hudCache.oxygen = key;
    const box = this.el('oxygen');
    if (box) box.classList.toggle('is-hidden', !visible);
    const fill = this.el('oxygen-fill');
    if (fill) {
      fill.style.width = pct.toFixed(1) + '%';
      fill.classList.toggle('is-low', pct < 25);
    }
  },

  setUnderwater(value) {
    const on = !!value;
    if (this.hudCache.underwater === on) return;
    this.hudCache.underwater = on;
    document.body.classList.toggle('is-underwater', on);
    const tint = this.el('underwater-tint');
    if (tint) tint.classList.toggle('is-active', on);
  },

  setWaterHint(inWater, underwater) {
    const key = underwater ? 'dive' : (inWater ? 'water' : 'land');
    if (this.hudCache.waterHint === key) return;
    this.hudCache.waterHint = key;
    const node = this.el('hud-hint');
    if (!node) return;
    if (underwater) {
      node.textContent = 'ПОД ВОДОЙ: Space — всплыть · Ctrl/C — нырнуть · ' +
        'WASD — плыть · Shift/ПКМ — рывок · следи за кислородом';
    } else if (inWater) {
      node.textContent = 'В ВОДЕ: Space — всплыть · Ctrl/C — нырнуть · ' +
        'WASD — плыть · Shift/ПКМ — рывок · 1/2 — меч/лук';
    } else {
      node.textContent = 'WASD — движение · 1/2 — меч/лук · ЛКМ — атака · ' +
        'Space — прыжок · Shift/ПКМ — рывок · Ctrl — щит · V — ульта · ' +
        'R — полёт · B — баллон · F — лазер · T — вид · E — зелье · Esc — пауза';
    }
  },

  setAllies(list) {
    const box = this.el('allies-hud');
    if (!box) return;
    const key = (list || []).map(function (ally) {
      return ally.id + ':' + Math.ceil(ally.hp) + ':' + (ally.downed ? 1 : 0);
    }).join('|');
    if (this.hudCache.allies === key) return;
    this.hudCache.allies = key;
    box.textContent = '';
    (list || []).forEach(function (ally) {
      const row = document.createElement('div');
      row.className = 'ally-row' + (ally.downed ? ' is-downed' : '');
      const name = document.createElement('span');
      name.textContent = ally.name + (ally.downed ? ' · ПАЛ' : '');
      const track = document.createElement('div');
      track.className = 'ally-track';
      const fill = document.createElement('div');
      fill.className = 'ally-fill';
      const pct = Math.max(0, (ally.hp / ally.maxHp) * 100);
      fill.style.width = pct.toFixed(1) + '%';
      track.appendChild(fill);
      row.appendChild(name);
      row.appendChild(track);
      box.appendChild(row);
    });
  },

  setBossBar(def, hp, maxHp, phase) {
    const pct = MB.Utils.clamp((hp / maxHp) * 100, 0, 100);
    const fill = this.el('boss-fill');
    if (fill) fill.style.width = pct.toFixed(1) + '%';
    const hpText = Math.max(0, Math.ceil(hp)) + ' / ' + maxHp;
    if (this.hudCache.bossHp !== hpText) {
      this.hudCache.bossHp = hpText;
      const node = this.el('boss-hp');
      if (node) node.textContent = hpText;
    }
    if (this.hudCache.bossId !== def.id) {
      this.hudCache.bossId = def.id;
      const name = this.el('boss-name');
      const reward = this.el('boss-reward');
      if (name) name.textContent = def.name.toUpperCase();
      if (reward) reward.textContent = MB.Utils.formatMoney(MB.Config.reward);
    }
    const phaseText = phase > 1 ? (phase > 2 ? 'ЯРОСТЬ' : 'ФАЗА 2') : '';
    if (this.hudCache.bossPhase !== phaseText) {
      this.hudCache.bossPhase = phaseText;
      const node = this.el('boss-phase');
      if (node) {
        node.textContent = phaseText;
        node.classList.toggle('is-rage', phase > 2);
      }
    }
  },

  showBossBar(visible) {
    const bar = this.el('boss-bar');
    if (bar) bar.classList.toggle('is-hidden', !visible);
  },

  setPotions(count) {
    if (this.hudCache.potions === count) return;
    this.hudCache.potions = count;
    const node = this.el('potions');
    if (node) node.textContent = '🧪 ' + count;
  },

  setCooldowns(dashCd, bowCd) {
    const dash = dashCd <= 0 ? 'ГОТОВ' : dashCd.toFixed(1);
    if (this.hudCache.dash !== dash) {
      this.hudCache.dash = dash;
      const node = this.el('dash-state');
      if (node) node.textContent = 'РЫВОК: ' + dash;
    }
    const bow = bowCd <= 0 ? 'ГОТОВ' : bowCd.toFixed(1);
    if (this.hudCache.bow !== bow) {
      this.hudCache.bow = bow;
      const node = this.el('bow-state');
      if (node) node.textContent = 'ЛУК: ' + bow;
    }
  },

  setWeapon(weapon) {
    let text = weapon === 'bow' ? '2 ЛУК · СТРЕЛЫ ∞' : '1 МЕЧ';
    if (weapon === 'bow' && MB.Player) {
      if (MB.Player.bowMode === 'shotgun') text = '2 ОБРЕЗ · ДРОБЬ';
      else if (MB.Player.bowMode === 'minigun') text = '2 МИНИГАН · ОЧЕРЕДЬ';
    }
    if (this.hudCache.weapon === text) return;
    this.hudCache.weapon = text;
    const node = this.el('weapon-state');
    if (node) {
      node.textContent = text;
      node.classList.toggle('is-bow', weapon === 'bow');
    }
  },

  prompt(text) {
    const node = this.el('prompt');
    if (!node) return;
    if (this.hudCache.prompt === text) return;
    this.hudCache.prompt = text;
    node.textContent = text || '';
    node.classList.toggle('is-hidden', !text);
  },

  setCrosshair(visible) {
    const node = this.el('crosshair');
    if (node) node.classList.toggle('is-hidden', !visible);
  },

  showIntro(def, index, total, arenaName) {
    this.show('intro');
    const self = this;
    function set(id, text) {
      const node = self.el(id);
      if (node) node.textContent = text;
    }
    set('intro-index', 'БОСС ' + index + ' / ' + total);
    set('intro-name', def.name.toUpperCase());
    set('intro-diff', MB.Utils.stars(def.difficulty));
    set('intro-reward', MB.Utils.formatMoney(MB.Config.reward));
    set('intro-desc', def.desc);
    set('intro-arena', 'АРЕНА: ' + (arenaName || ''));
    set('intro-go', 'ПОЕХАЛИ!');
  },

  showVictory(data) {
    this.show('victory');
    const amount = this.el('victory-amount');
    const total = this.el('victory-total');
    const flawless = this.el('victory-flawless');
    const note = this.el('victory-note');
    const title = this.el('victory-title');
    if (title) title.textContent = data.title || 'БОСС ПОВЕРЖЕН';
    if (flawless) flawless.classList.toggle('is-hidden', !data.flawless);
    if (note) note.textContent = data.note || '';
    const drop = this.el('victory-drop');
    if (drop) {
      drop.classList.toggle('is-hidden', !data.drop);
      if (data.drop) {
        drop.style.setProperty('--item-color', data.drop.color || '#ffd400');
        const dn = this.el('victory-drop-name');
        const dr = this.el('victory-drop-rarity');
        const ds = this.el('victory-drop-stat');
        if (dn) dn.textContent = data.drop.name;
        if (dr) dr.textContent = data.drop.rarityName;
        if (ds) ds.textContent = MB.Items.statLine(data.drop);
        const list = this.el('victory-drop-list');
        if (list) {
          list.textContent = '';
          (data.drops || []).forEach(function (item) {
            const row = document.createElement('span');
            row.textContent = item.name + ' · ' + item.rarityName;
            row.style.setProperty('--item-color', item.color || '#ffd400');
            list.appendChild(row);
          });
        }
      }
    }
    if (amount) this.animateNumber(amount, '+' + MB.Utils.formatMoney(data.amount), 1200);
    if (total) {
      this.moneyShown = data.total;
      this.moneyTarget = data.total;
      total.textContent = 'НА КОНУ: ' + MB.Utils.formatMoney(data.total);
    }
    this.setMoney(data.total, true);
  },

  animateNumber(node, finalText, duration) {
    const start = performance.now();
    const match = finalText.match(/([^\d]*)([\d\s\u00a0]+)(.*)/);
    if (!match) {
      node.textContent = finalText;
      return;
    }
    const prefix = match[1];
    const target = parseInt(match[2].replace(/[^\d]/g, ''), 10) || 0;
    const suffix = match[3] || '';
    function frame(now) {
      const k = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - k, 3);
      const value = Math.round(target * eased);
      node.textContent = prefix + value.toLocaleString('ru-RU') + suffix;
      if (k < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    // Страховка: если вкладка/headless не крутит rAF, сумма всё равно появится.
    setTimeout(function () { node.textContent = finalText; }, duration + 120);
  },

  updateHub(run) {
    if (!run) return;
    const money = this.el('hub-money');
    if (money) money.textContent = MB.Utils.formatMoney(run.money);
    const cleared = this.el('hub-cleared');
    if (cleared) {
      cleared.textContent = 'ПОРТАЛОВ ПРОЙДЕНО: ' + MB.Rules.portalsCleared(run) + ' / ' + MB.Data.portals.length;
    }
    const cash = this.el('btn-cashout');
    if (cash) {
      cash.disabled = run.money <= 0;
      const amt = this.el('cashout-band');
      if (amt) amt.textContent = MB.Utils.formatMoney(run.money);
    }
    this.renderCases(run, 'hub-cases');
  },

  renderMenuCases(profile) {
    this.renderCases(profile, 'menu-cases');
  },

  renderTeam(profile) {
    const grid = this.el('menu-team');
    if (!grid || !MB.Data || !MB.Data.team || !MB.Team) return;
    const self = this;
    const wallet = Math.max(0, parseInt(profile && profile.wallet, 10) || 0);
    grid.textContent = '';
    Object.keys(MB.Data.team).forEach(function (id) {
      const def = MB.Data.team[id];
      const owned = MB.Team.has(profile, id);
      const cost = MB.Team.cost(id);
      const card = document.createElement('div');
      card.className = 'team-card' + (owned ? ' is-owned' : '');
      card.style.setProperty('--team-color', def.color || '#ffd400');

      const icon = document.createElement('span');
      icon.className = 'team-icon';
      icon.textContent = def.icon || '★';

      const info = document.createElement('span');
      info.className = 'team-info';
      const name = document.createElement('b');
      name.textContent = def.name;
      const passive = document.createElement('em');
      passive.textContent = def.passive || '';
      const desc = document.createElement('small');
      desc.textContent = def.desc || '';
      info.appendChild(name);
      info.appendChild(passive);
      info.appendChild(desc);

      const side = document.createElement('span');
      side.className = 'team-side';
      const price = document.createElement('b');
      price.className = 'team-price';
      price.textContent = owned ? 'В КОМАНДЕ' : MB.Utils.formatMoney(cost);
      const buy = document.createElement('button');
      buy.type = 'button';
      buy.className = 'btn ' + (owned ? 'btn-ghost' : 'btn-primary') + ' team-buy';
      buy.textContent = owned ? 'НАНЯТ' : (wallet < cost ? 'НЕ ХВАТАЕТ' : 'НАНЯТЬ');
      buy.disabled = owned;
      buy.addEventListener('click', function () {
        if (self.callbacks.onTeamBuy) self.callbacks.onTeamBuy(id);
      });
      side.appendChild(price);
      side.appendChild(buy);

      card.appendChild(icon);
      card.appendChild(info);
      card.appendChild(side);
      grid.appendChild(card);
    });
  },

  renderClasses(profile) {
    const grid = this.el('menu-classes');
    if (!grid || !MB.Classes || !profile) return;
    const p = MB.Classes.progressOf(profile);
    const self = this;
    grid.textContent = '';
    MB.Classes.LIST.forEach(function (def) {
      const owned = p.classes.indexOf(def.id) >= 0;
      const equipped = p.equippedClass === def.id;
      const card = document.createElement('div');
      card.className = 'class-card' + (owned ? ' is-owned' : '') +
        (equipped ? ' is-equipped' : '');
      card.style.setProperty('--class-color', def.color || '#ffd400');
      const icon = document.createElement('span');
      icon.className = 'class-icon';
      icon.textContent = def.icon || '★';
      const info = document.createElement('span');
      info.className = 'class-info';
      const name = document.createElement('b');
      name.textContent = def.name;
      const eff = document.createElement('em');
      eff.textContent = def.effect;
      const cond = document.createElement('small');
      cond.textContent = def.condition + (def.hint ? ' · ' + def.hint : '');
      const prog = document.createElement('small');
      prog.className = 'class-progress';
      prog.textContent = MB.Classes.progressText(profile, def);
      info.appendChild(name);
      info.appendChild(eff);
      info.appendChild(cond);
      info.appendChild(prog);

      const side = document.createElement('span');
      side.className = 'class-side';
      const badge = document.createElement('span');
      badge.className = 'class-badge';
      badge.textContent = equipped ? 'НАДЕТ' : (owned ? 'ОТКРЫТ' : 'ЗАКРЫТ');
      side.appendChild(badge);
      if (owned) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn ' + (equipped ? 'btn-ghost' : 'btn-primary') + ' class-equip';
        btn.textContent = equipped ? 'СНЯТЬ' : 'НАДЕТЬ';
        btn.addEventListener('click', function () {
          if (MB.Audio.forceResume) MB.Audio.forceResume();
          MB.Audio.sfx('click');
          if (self.callbacks.onClassEquip) self.callbacks.onClassEquip(def.id);
        });
        side.appendChild(btn);
      }

      card.appendChild(icon);
      card.appendChild(info);
      card.appendChild(side);
      grid.appendChild(card);
    });
  },

  renderCases(run, containerId) {
    const grid = this.el(containerId || 'menu-cases');
    if (!grid) return;
    const self = this;
    grid.textContent = '';
    Object.keys(MB.Data.cases || {}).forEach(function (type) {
      const def = MB.Data.cases[type];
      const equipped = MB.Cases.equippedItem(run, def.kind);
      const free = MB.Cases.freeCount(run, def.id);
      const cost = MB.Cases.caseCost(run, def);
      const locked = !free && MB.Cases.moneyOf(run) < cost;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'case-card' + (locked ? ' is-locked' : '');
      card.style.setProperty('--case-color', def.color);

      const icon = document.createElement('span');
      icon.className = 'case-icon';
      icon.textContent = def.icon;

      const info = document.createElement('span');
      info.className = 'case-info';
      const name = document.createElement('b');
      name.textContent = def.name;
      const desc = document.createElement('small');
      desc.textContent = def.desc;
      const gear = document.createElement('em');
      gear.className = 'case-gear';
      gear.textContent = def.kind === 'mixed'
        ? 'ВСЕ ВИДЫ СНАРЯЖЕНИЯ'
        : 'СЕЙЧАС: ' + (equipped ? equipped.name.toUpperCase() : 'НЕТ');
      info.appendChild(name);
      info.appendChild(desc);
      info.appendChild(gear);

      const side = document.createElement('span');
      side.className = 'case-side';
      const price = document.createElement('b');
      price.className = 'case-price';
      price.textContent = free ? 'БЕСПЛАТНО' : MB.Utils.formatMoney(cost);
      const status = document.createElement('small');
      status.className = 'case-status';
      status.textContent = free ? 'ПОДАРОК ×' + free : (locked ? 'НЕ ХВАТАЕТ' : 'ОТКРЫТЬ');
      side.appendChild(price);
      side.appendChild(status);

      card.appendChild(icon);
      card.appendChild(info);
      card.appendChild(side);
      card.addEventListener('click', function () {
        MB.Audio.sfx('click');
        if (self.callbacks.onCasePreview) self.callbacks.onCasePreview(type);
      });
      grid.appendChild(card);
    });
  },

  showEliteCases(profile) {
    const can = MB.Properties && MB.Properties.owned(profile, 'mansion');
    if (!can) {
      this.toast('ЭЛИТНЫЕ КЕЙСЫ ДОСТУПНЫ ПОСЛЕ ПОКУПКИ ОСОБНЯКА', 'warn');
      return;
    }
    this.renderEliteCases(profile);
    const screen = this.el('screen-elite');
    if (screen) screen.classList.add('is-active');
  },

  hideEliteCases() {
    const screen = this.el('screen-elite');
    if (screen) screen.classList.remove('is-active');
  },

  renderEliteCases(profile) {
    const grid = this.el('elite-cases');
    if (!grid) return;
    const self = this;
    grid.textContent = '';
    Object.keys(MB.Data.eliteCases || {}).forEach(function (id) {
      const def = MB.Data.eliteCases[id];
      const state = MB.Artifacts
        ? MB.Artifacts.caseState(def)
        : { locked: false, free: false, reason: '' };
      const cost = state.free ? 0 : MB.Cases.caseCost(profile, def);
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'case-card' + (state.locked ? ' is-locked' : '');
      card.style.setProperty('--case-color', def.color);

      const icon = document.createElement('span');
      icon.className = 'case-icon';
      icon.textContent = def.icon;
      const info = document.createElement('span');
      info.className = 'case-info';
      const name = document.createElement('b');
      name.textContent = def.name;
      const desc = document.createElement('small');
      desc.textContent = def.desc;
      const pool = document.createElement('em');
      pool.className = 'case-gear';
      pool.textContent = 'АРТЕФАКТОВ: ' + def.items.length + ' · 4 СЛОТА';
      info.appendChild(name);
      info.appendChild(desc);
      info.appendChild(pool);

      const side = document.createElement('span');
      side.className = 'case-side';
      const price = document.createElement('b');
      price.className = 'case-price';
      price.textContent = state.free ? 'ТОКЕН' : MB.Utils.formatMoney(cost);
      const status = document.createElement('small');
      status.className = 'case-status';
      status.textContent = state.locked ? state.reason : (state.free ? 'БЕСПЛАТНО' : 'ОТКРЫТЬ');
      side.appendChild(price);
      side.appendChild(status);

      card.appendChild(icon);
      card.appendChild(info);
      card.appendChild(side);
      card.addEventListener('click', function () {
        if (MB.Audio && MB.Audio.sfx) MB.Audio.sfx('click');
        if (state.locked) {
          self.toast('КЕЙС ЗАКРЫТ: ' + state.reason, 'warn');
          return;
        }
        self.hideEliteCases();
        if (self.callbacks.onCasePreview) self.callbacks.onCasePreview(id);
        else if (MB.Game) MB.Game.previewCase(id);
      });
      grid.appendChild(card);
    });
  },

  showCase(def, run) {
    const money = MB.Cases.moneyOf(run);
    let tokenFree = false;
    if (def.id === 'roulette' && MB.Artifacts) {
      const art = MB.Artifacts.ensureProfile(run);
      tokenFree = !!(art && art.artifacts.rouletteTokens > 0);
    }
    const free = MB.Cases.freeCount(run, def.id) > 0 || tokenFree;
    const cost = free ? 0 : MB.Cases.caseCost(run, def);
    this.caseDef = { def: def, run: run, money: money, cost: cost, free: free };
    this.caseResult = false;
    const screen = this.el('screen-case');
    if (screen) {
      screen.classList.add('is-active');
      screen.classList.remove('is-result');
    }
    const set = function (id, text) {
      const node = document.getElementById(id);
      if (node) node.textContent = text;
    };
    set('case-title', def.name);
    set('case-desc', def.desc);
    set('case-cost', free ? 'БЕСПЛАТНО' : MB.Utils.formatMoney(cost));

    const owned = run.collection || [];
    const drops = this.el('case-drops');
    if (drops) {
      drops.textContent = '';
      def.items.forEach(function (item) {
        const row = document.createElement('div');
        row.className = 'case-drop rarity-' + item.rarity;
        row.style.setProperty('--item-color', item.color);

        const left = document.createElement('span');
        left.className = 'case-drop-name';
        const name = document.createElement('b');
        name.textContent = item.name;
        const rarity = document.createElement('small');
        rarity.textContent = item.rarityName;
        left.appendChild(name);
        left.appendChild(rarity);

        const stat = document.createElement('span');
        stat.className = 'case-drop-stat';
        stat.textContent = MB.Cases.statLine(item);

        const chance = document.createElement('span');
        chance.className = 'case-drop-chance';
        chance.textContent = MB.Cases.chance(def.id, item).toFixed(1) + '%';

        const badge = document.createElement('span');
        badge.className = 'case-drop-badge';
        if (run.loadout && item.kind && run.loadout[item.kind] === item.id) {
          badge.textContent = 'ЭКИПИРОВАНО';
        } else if (item.kind === 'artifact' && MB.Artifacts &&
          MB.Artifacts.owned(run, item.id)) {
          badge.textContent = MB.Artifacts.isEquipped(run, item.id)
            ? 'ЭКИПИРОВАНО' : 'В КОЛЛЕКЦИИ';
        } else if (owned.indexOf(item.id) >= 0) badge.textContent = 'В КОЛЛЕКЦИИ';

        row.appendChild(left);
        row.appendChild(stat);
        row.appendChild(chance);
        if (badge.textContent) row.appendChild(badge);
        drops.appendChild(row);
      });
    }

    const result = this.el('case-result');
    if (result) result.classList.add('is-hidden');
    const roulette = this.el('case-roulette');
    if (roulette) roulette.classList.add('is-hidden');
    if (drops) drops.classList.remove('is-hidden');
    const openTop = this.el('btn-case-open');
    if (openTop) openTop.classList.remove('is-hidden');
    const closeTop = this.el('btn-case-close');
    if (closeTop) closeTop.classList.remove('is-hidden');
    const skipTop = this.el('btn-case-skip');
    if (skipTop) skipTop.classList.add('is-hidden');
    this.caseAnimating = false;
    const btn = this.el('btn-case-open');
    if (btn) {
      btn.disabled = !free && money < cost;
      btn.textContent = free
        ? 'ОТКРЫТЬ БЕСПЛАТНО'
        : (money < cost
          ? 'НЕ ХВАТАЕТ ' + MB.Utils.formatMoney(cost - money)
          : 'ОТКРЫТЬ ЗА ' + MB.Utils.formatMoney(cost));
    }
  },

  // Анимация прокрутки кейса (лента + замедление, как в Standoff 2).
  playCaseRoulette(def, result, run) {
    const box = this.el('case-roulette');
    const track = this.el('case-roulette-track');
    const skip = this.el('btn-case-skip');
    if (!box || !track || !result || !result.item) {
      this.showCaseResult(result, run);
      return;
    }
    const reduce = !!(window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const total = 60;
    const stopIndex = 52;
    const items = MB.Cases.sample(def.id, total);
    if (!items.length) {
      this.showCaseResult(result, run);
      return;
    }
    items[stopIndex] = result.item;

    track.textContent = '';
    items.forEach(function (item) {
      const card = document.createElement('div');
      card.className = 'case-roll-card rarity-' + item.rarity;
      card.style.setProperty('--item-color', item.color);
      const icon = document.createElement('b');
      icon.textContent = item.kind === 'artifact' ? item.icon
        : (item.kind === 'sword' ? '⚔'
          : (item.kind === 'armor' ? '🛡' : (item.kind === 'quiver' ? '🏹' : '🤖')));
      const name = document.createElement('span');
      name.textContent = item.name;
      card.appendChild(icon);
      card.appendChild(name);
      track.appendChild(card);
    });

    const drops = this.el('case-drops');
    const openBtn = this.el('btn-case-open');
    const closeBtn = this.el('btn-case-close');
    box.classList.remove('is-hidden');
    if (drops) drops.classList.add('is-hidden');
    if (openBtn) openBtn.classList.add('is-hidden');
    if (closeBtn) closeBtn.classList.add('is-hidden');
    if (skip) skip.classList.remove('is-hidden');
    track.style.transform = 'translate3d(0,0,0)';

    const self = this;
    let finished = false;
    let skipped = false;
    this.caseAnimating = true;

    if (skip) {
      skip.onclick = function () { skipped = true; finish(); };
    }
    box.onclick = function () { skipped = true; finish(); };

    const finish = function () {
      if (finished) return;
      finished = true;
      self.caseAnimating = false;
      box.classList.add('is-hidden');
      if (drops) drops.classList.remove('is-hidden');
      if (openBtn) openBtn.classList.remove('is-hidden');
      if (closeBtn) closeBtn.classList.remove('is-hidden');
      if (skip) skip.classList.add('is-hidden');
      const winner = track.children[stopIndex];
      if (winner) winner.classList.add('is-winner');
      MB.Audio.sfx('victory');
      self.showCaseResult(result, run);
    };

    const measure = function () {
      const card = track.children[stopIndex];
      if (!card) return 1;
      return Math.max(1, card.offsetLeft + card.offsetWidth / 2 - box.clientWidth / 2);
    };

    const duration = reduce ? 220 : 5200;
    // Страховка: если окно свернули и rAF замер, прокрутка всё равно завершится.
    setTimeout(function () { if (!finished) finish(); }, duration + 900);

    requestAnimationFrame(function () {
      const target = measure();
      const start = performance.now();
      let lastTick = 0;
      const step = function (now) {
        const raw = skipped ? 1 : Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - raw, 5);
        track.style.transform = 'translate3d(' + (-target * eased).toFixed(1) + 'px,0,0)';
        const passed = Math.floor(eased * stopIndex);
        if (passed > lastTick) {
          lastTick = passed;
          if (raw < 0.97) MB.Audio.sfx('click');
        }
        if (raw < 1) requestAnimationFrame(step);
        else finish();
      };
      requestAnimationFrame(step);
    });
  },

  showCaseResult(result, run) {
    if (!result || !result.item) return;
    const money = MB.Cases.moneyOf(run);
    const cost = result.spent != null ? result.spent : MB.Cases.caseCost(run, result.caseDef);
    this.caseDef = { def: result.caseDef, run: run, money: money, cost: cost };
    this.caseResult = true;
    const screen = this.el('screen-case');
    if (screen) screen.classList.add('is-result');
    const item = result.item;
    const set = function (id, text) {
      const node = document.getElementById(id);
      if (node) node.textContent = text;
    };
    const box = this.el('case-result');
    if (box) box.classList.remove('is-hidden');
    const resultCard = this.el('case-result-card');
    if (resultCard) resultCard.style.setProperty('--item-color', item.color);
    set('case-result-rarity', item.rarityName);
    set('case-result-name', item.name);
    set('case-result-stat', MB.Cases.statLine(item));
    set('case-result-chance', 'ШАНС: ' + result.chance.toFixed(1) + '%');
    set('case-result-desc', item.desc);
    let note = result.duplicate
      ? 'ПОВТОРКА — В ИНВЕНТАРЕ ×' + (result.count || 2)
      : (result.strength ? 'ЭКИПИРОВАНО' : 'СЛАБЕЕ ТЕКУЩЕГО — В КОЛЛЕКЦИЮ');
    if (result.artifact) {
      const equipped = MB.Artifacts ? MB.Artifacts.isEquipped(run, item.id) : false;
      note = equipped
        ? 'АРТЕФАКТ ЭКИПИРОВАН (' + item.category.toUpperCase() + ')'
        : 'АРТЕФАКТ ДОБАВЛЕН В КОЛЛЕКЦИЮ';
      if (result.duplicate) note += ' · ×' + (result.count || 2) + ' ЗАРЯДА';
    }
    set('case-result-note', note);
    set('case-result-money', 'СПИСАНО ' + MB.Utils.formatMoney(result.spent) +
      ' · В КОШЕЛЬКЕ ' + MB.Utils.formatMoney(money));
    const btn = this.el('btn-case-open');
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'ЗАБРАТЬ';
    }
  },

  hideCase() {
    const screen = this.el('screen-case');
    if (screen) {
      screen.classList.remove('is-active');
      screen.classList.remove('is-result');
    }
    const roulette = this.el('case-roulette');
    if (roulette) roulette.classList.add('is-hidden');
    const skip = this.el('btn-case-skip');
    if (skip) skip.classList.add('is-hidden');
    this.caseAnimating = false;
    this.caseDef = null;
    this.caseResult = false;
  },

  showInventory(profile) {
    this.profile = profile || this.profile;
    if (!this.profile) return;
    const screen = this.el('screen-inventory');
    if (screen) screen.classList.add('is-active');
    this.renderInventory(this.profile);
  },

  setHubInventoryVisible(value) {
    const btn = this.el('btn-hub-inventory');
    if (btn) btn.classList.toggle('is-hidden', !value);
  },

  hideInventory() {
    const screen = this.el('screen-inventory');
    if (screen) screen.classList.remove('is-active');
  },

  renderInventory(profile) {
    const slots = this.el('inventory-slots');
    const list = this.el('inventory-list');
    if (!slots || !list) return;
    const self = this;
    const kinds = [
      { key: 'sword', label: 'МЕЧ' },
      { key: 'quiver', label: 'КОЛЧАН' },
      { key: 'armor', label: 'БРОНЯ' },
      { key: 'robot', label: 'РОБОТ' }
    ];
    slots.textContent = '';
    list.textContent = '';
    kinds.forEach(function (kind) {
      const slot = document.createElement('div');
      slot.className = 'inventory-slot';
      const label = document.createElement('span');
      label.textContent = kind.label;
      const item = MB.Items.equipped(profile, kind.key);
      const name = document.createElement('b');
      name.textContent = item ? item.name : '— НЕТ —';
      if (item) name.style.color = item.color || 'var(--text)';
      slot.appendChild(label);
      slot.appendChild(name);
      slots.appendChild(slot);

      const group = document.createElement('div');
      group.className = 'inventory-group';
      const title = document.createElement('h3');
      title.textContent = kind.label;
      group.appendChild(title);
      const owned = MB.Items.all(kind.key).filter(function (entry) {
        return MB.Items.owned(profile, entry.id);
      });
      if (!owned.length) {
        const empty = document.createElement('p');
        empty.className = 'note';
        empty.textContent = 'Пока ничего не получено.';
        group.appendChild(empty);
      }
      owned.forEach(function (entry) {
        const count = MB.Items.count(profile, entry.id);
        const equipped = !!(item && item.id === entry.id);
        const row = document.createElement('div');
        row.className = 'inventory-item';
        row.style.setProperty('--item-color', entry.color || '#ffd400');
        if (equipped) row.classList.add('is-equipped');

        const info = document.createElement('span');
        info.className = 'inventory-item-info';
        const n = document.createElement('b');
        n.textContent = entry.name;
        if (count > 1) {
          const badge = document.createElement('em');
          badge.className = 'inventory-count';
          badge.textContent = '×' + count;
          n.appendChild(badge);
        }
        const meta = document.createElement('small');
        meta.textContent = entry.rarityName + ' · ' + MB.Items.statLine(entry);
        info.appendChild(n);
        info.appendChild(meta);

        const actions = document.createElement('span');
        actions.className = 'inventory-actions';

        const equipBtn = document.createElement('button');
        equipBtn.type = 'button';
        equipBtn.className = 'inventory-action';
        equipBtn.textContent = equipped ? 'ЭКИПИРОВАНО' : 'ЭКИПИРОВАТЬ';
        equipBtn.disabled = equipped;
        equipBtn.addEventListener('click', function (event) {
          event.stopPropagation();
          if (self.callbacks.onEquip) self.callbacks.onEquip(kind.key, entry.id);
        });

        const sellBtn = document.createElement('button');
        sellBtn.type = 'button';
        sellBtn.className = 'inventory-action inventory-sell';
        sellBtn.textContent = 'ПРОДАТЬ ' + MB.Utils.formatMoney(MB.Items.sellPrice(entry));
        if (equipped && count <= 1) {
          sellBtn.disabled = true;
          sellBtn.title = 'Сначала экипируйте другой предмет';
        }
        sellBtn.addEventListener('click', function (event) {
          event.stopPropagation();
          if (self.callbacks.onSell) self.callbacks.onSell(kind.key, entry.id);
        });

        actions.appendChild(equipBtn);
        actions.appendChild(sellBtn);
        row.appendChild(info);
        row.appendChild(actions);
        group.appendChild(row);
      });
      list.appendChild(group);
    });
  },

  setAdmin(admin) {
    this.admin = admin || null;
    this.renderAdmin();
  },

  setAdminOwner(on) {
    const btn = this.el('btn-admin');
    if (btn) btn.classList.toggle('is-hidden', !on);
    if (!on) this.hideAdmin();
  },

  setWinterButton(on) {
    const box = this.el('admin-winter');
    if (box) box.checked = !!on;
  },

  setGamepad(on, id) {
    const note = this.el('gamepad-note');
    if (note) {
      note.textContent = on
        ? '🎮 ' + (id || 'ГЕЙМПАД ПОДКЛЮЧЁН')
        : '🎮 Геймпад не подключён — нажми любую кнопку на нём';
    }
    const chip = this.el('gamepad-state');
    if (chip) {
      chip.textContent = on ? '🎮' : '';
      chip.classList.toggle('is-hidden', !on);
    }
  },

  showAdmin(admin, options) {
    const force = !!(options && options.force);
    if (MB.Game && !MB.Game.adminOwner && !force) return;
    this.admin = admin || this.admin;
    this.adminUnlocked = false;
    const screen = this.el('screen-admin');
    if (screen) screen.classList.add('is-active');
    const login = this.el('admin-login');
    const controls = this.el('admin-controls');
    const error = this.el('admin-error');
    const pass = this.el('admin-password');
    if (login) login.classList.remove('is-hidden');
    if (controls) controls.classList.add('is-hidden');
    if (error) error.textContent = '';
    if (pass) pass.value = '';
    ['sword', 'quiver', 'armor', 'robot'].forEach(function (kind) {
      const search = MB.UI.el('admin-' + kind + '-search');
      if (search) search.value = '';
    });
    this.renderAdmin();
  },

  hideAdmin() {
    const screen = this.el('screen-admin');
    if (screen) screen.classList.remove('is-active');
    this.adminUnlocked = false;
  },

  async tryAdminLogin() {
    const pass = this.el('admin-password');
    const error = this.el('admin-error');
    const value = pass ? String(pass.value || '').trim() : '';
    if (!value) {
      if (error) error.textContent = 'ВВЕДИ ПАРОЛЬ';
      return;
    }
    const expectedHash = MB.Config && MB.Config.adminPassHash
      ? String(MB.Config.adminPassHash) : '';
    let ok = false;
    if (expectedHash && MB.Utils && MB.Utils.sha256Hex) {
      const hash = await MB.Utils.sha256Hex(value);
      ok = hash ? hash === expectedHash
        : value === String(MB.Config.adminPassword || '17092014');
    } else {
      ok = value === String((MB.Config && MB.Config.adminPassword) || '17092014');
    }
    if (!ok) {
      if (error) error.textContent = 'НЕВЕРНЫЙ ПАРОЛЬ';
      if (pass) pass.select();
      return;
    }
    if (MB.Game && !MB.Game.adminOwner) {
      MB.Game.grantAdminOwner('gesture');
    }
    this.adminUnlocked = true;
    const login = this.el('admin-login');
    const controls = this.el('admin-controls');
    if (login) login.classList.add('is-hidden');
    if (controls) controls.classList.remove('is-hidden');
    if (error) error.textContent = '';
    this.renderAdmin();
    MB.Audio.sfx('portal');
  },

  renderAdmin() {
    const a = this.admin || {};
    const setValue = function (id, value) {
      const node = MB.UI.el(id);
      if (node) node.value = String(value);
    };
    setValue('admin-speed', a.speed == null ? 1 : a.speed);
    setValue('admin-damage', a.damage == null ? 1 : a.damage);
    setValue('admin-boss-damage', a.bossDamage == null ? 1 : a.bossDamage);
    setValue('admin-potions', a.potions == null ? 5 : a.potions);
    const auto = this.el('admin-auto-potions');
    if (auto) auto.checked = !!a.autoPotions;
    const flight = this.el('admin-flight');
    if (flight) flight.checked = !!a.flight;
    const winter = this.el('admin-winter');
    if (winter) winter.checked = !!a.winter;

    const profile = (MB.Game && MB.Game.profile) || this.profile || null;
    const loadout = (profile && profile.loadout) || {};
    this.fillAdminGear('admin-sword', 'sword', loadout.sword);
    this.fillAdminGear('admin-quiver', 'quiver', loadout.quiver);
    this.fillAdminGear('admin-armor', 'armor', loadout.armor);
    this.fillAdminGear('admin-robot', 'robot', loadout.robot);
    this.renderAdminCases();
  },

  renderAdminCases() {
    const box = this.el('admin-case-list');
    if (!box || !MB.Data || !MB.Data.cases || !MB.Cases) return;
    const admin = this.admin || {};
    const overrides = admin.caseChances || {};
    box.textContent = '';
    Object.keys(MB.Data.cases).forEach(function (type, caseIndex) {
      const def = MB.Data.cases[type];
      if (!def || !def.items) return;
      const details = document.createElement('details');
      details.className = 'admin-case-group';
      if (caseIndex === 0) details.open = true;

      const summary = document.createElement('summary');
      const title = document.createElement('span');
      title.textContent = def.name;
      const sum = document.createElement('span');
      sum.className = 'admin-case-sum';
      sum.dataset.case = type;
      summary.appendChild(title);
      summary.appendChild(sum);
      details.appendChild(summary);

      const rows = document.createElement('div');
      rows.className = 'admin-case-rows';
      def.items.forEach(function (item) {
        const row = document.createElement('label');
        row.className = 'admin-case-row';

        const name = document.createElement('span');
        name.className = 'admin-case-name';
        name.textContent = item.name;

        const input = document.createElement('input');
        input.type = 'number';
        input.min = '0';
        input.max = '100';
        input.step = '0.1';
        input.className = 'admin-case-chance';
        input.dataset.case = type;
        input.dataset.item = item.id;
        let value = MB.Cases.defaultChance(type, item);
        if (overrides[type] && overrides[type][item.id] != null) {
          value = Number(overrides[type][item.id]);
        }
        if (!isFinite(value) || value < 0) value = 0;
        input.value = String(Math.round(value * 100) / 100);

        const actual = document.createElement('small');
        actual.className = 'admin-case-actual';
        actual.textContent = '0%';

        row.appendChild(name);
        row.appendChild(input);
        row.appendChild(actual);
        rows.appendChild(row);
        input.addEventListener('input', function () {
          MB.UI.updateAdminCaseSum(type);
        });
      });
      details.appendChild(rows);
      box.appendChild(details);
      MB.UI.updateAdminCaseSum(type);
    });
  },

  updateAdminCaseSum(type) {
    const box = this.el('admin-case-list');
    if (!box) return;
    const inputs = box.querySelectorAll('input.admin-case-chance[data-case="' + type + '"]');
    let total = 0;
    inputs.forEach(function (input) {
      const value = Number(input.value);
      total += isFinite(value) && value > 0 ? value : 0;
    });
    inputs.forEach(function (input) {
      const value = Number(input.value);
      const actual = total > 0 && isFinite(value) ? (value / total) * 100 : 0;
      const label = input.parentNode.querySelector('.admin-case-actual');
      if (label) label.textContent = actual.toFixed(1) + '%';
    });
    const sum = box.querySelector('.admin-case-sum[data-case="' + type + '"]');
    if (sum) {
      sum.textContent = 'СУММА: ' + total.toFixed(1) + '%';
      sum.classList.toggle('is-bad', total > 0 && Math.abs(total - 100) > 0.2);
    }
  },

  readAdminCaseChances() {
    const out = {};
    const box = this.el('admin-case-list');
    if (!box || !MB.Data || !MB.Data.cases) return out;
    Object.keys(MB.Data.cases).forEach(function (type) {
      const def = MB.Data.cases[type];
      if (!def || !def.items) return;
      const inputs = box.querySelectorAll('input.admin-case-chance[data-case="' + type + '"]');
      if (!inputs.length) return;
      const values = [];
      let total = 0;
      inputs.forEach(function (input) {
        const value = Number(input.value);
        const safe = isFinite(value) && value > 0 ? value : 0;
        values.push({ id: input.dataset.item, value: safe });
        total += safe;
      });
      const map = {};
      def.items.forEach(function (item) {
        const found = values.filter(function (entry) { return entry.id === item.id; })[0];
        const raw = found ? found.value : 0;
        const normalized = total > 0
          ? (raw / total) * 100
          : MB.Cases.defaultChance(type, item);
        map[item.id] = Math.round(normalized * 100) / 100;
      });
      out[type] = map;
    });
    return out;
  },

  fillAdminGear(id, kind, selected) {
    const sel = this.el(id);
    if (!sel) return;
    const search = this.el(id + '-search');
    const query = search ? String(search.value || '').trim().toLowerCase() : '';
    sel.textContent = '';
    const none = document.createElement('option');
    none.value = '';
    none.textContent = '— НЕТ —';
    sel.appendChild(none);
    const items = MB.Items.all(kind).slice().sort(function (a, b) {
      return MB.Items.power(b) - MB.Items.power(a);
    });
    const selectedItem = selected ? MB.Items.byId(selected) : null;
    const visible = query ? items.filter(function (item) {
      const haystack = [
        item.id, item.name, item.rarityName, item.rarity, item.desc
      ].join(' ').toLowerCase();
      return haystack.indexOf(query) >= 0;
    }) : items;
    if (selectedItem && visible.indexOf(selectedItem) < 0) visible.unshift(selectedItem);
    visible.forEach(function (item) {
      const option = document.createElement('option');
      option.value = item.id;
      option.textContent = item.name + ' · ' + (item.rarityName || item.rarity || '');
      sel.appendChild(option);
    });
    sel.value = selectedItem ? selected : '';
  },

  filterAdminGear(kind) {
    const sel = this.el('admin-' + kind);
    const selected = sel ? sel.value : '';
    this.fillAdminGear('admin-' + kind, kind, selected);
  },

  readAdminForm() {
    const value = function (id, fallback) {
      const node = MB.UI.el(id);
      if (!node) return fallback;
      const num = Number(node.value);
      return isFinite(num) ? num : fallback;
    };
    const checked = function (id) {
      const node = MB.UI.el(id);
      return !!(node && node.checked);
    };
    const gear = {};
    ['sword', 'quiver', 'armor', 'robot'].forEach(function (kind) {
      const node = MB.UI.el('admin-' + kind);
      gear[kind] = node ? node.value : '';
    });
    return {
      speed: value('admin-speed', 1),
      damage: value('admin-damage', 1),
      bossDamage: value('admin-boss-damage', 1),
      potions: value('admin-potions', 5),
      autoPotions: checked('admin-auto-potions'),
      flight: checked('admin-flight'),
      winter: checked('admin-winter'),
      caseChances: this.readAdminCaseChances(),
      gear: gear
    };
  },

  showHub(run, onEnter) {
    this.show('hub');
    const money = this.el('hub-money');
    if (money) money.textContent = MB.Utils.formatMoney(run.money);
    const best = this.el('hub-best');
    if (best) best.textContent = 'РЕКОРД: ' + MB.Utils.formatMoney(this.records.best);
    const cleared = this.el('hub-cleared');
    if (cleared) {
      cleared.textContent = 'ПОРТАЛОВ ПРОЙДЕНО: ' + MB.Rules.portalsCleared(run) + ' / ' + MB.Data.portals.length;
    }

    const grid = this.el('hub-portals');
    if (grid) {
      grid.textContent = '';
      MB.Data.portals.forEach(function (id, index) {
        const def = MB.Data.bosses[id];
        const done = run.cleared.indexOf(id) >= 0;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'portal-btn' + (done ? ' is-done' : '');
        const num = document.createElement('span');
        num.className = 'portal-num';
        num.textContent = String(index + 1).padStart(2, '0');
        const info = document.createElement('span');
        info.className = 'portal-info';
        const name = document.createElement('b');
        name.textContent = def.name;
        const meta = document.createElement('small');
        meta.textContent = MB.Utils.formatMoney(MB.Config.reward) + ' · ' + MB.Utils.stars(def.difficulty);
        info.appendChild(name);
        info.appendChild(meta);
        const status = document.createElement('span');
        status.className = 'portal-status';
        status.textContent = done ? '✔ ПРОЙДЕН' : 'ВОЙТИ';
        btn.appendChild(num);
        btn.appendChild(info);
        btn.appendChild(status);
        if (!done) {
          btn.addEventListener('click', function () {
            MB.Audio.sfx('portal');
            if (onEnter) onEnter(id);
          });
        }
        grid.appendChild(btn);
      });
    }

    const cash = this.el('btn-cashout');
    if (cash) {
      cash.disabled = run.money <= 0;
      const amt = this.el('cashout-band');
      if (amt) amt.textContent = MB.Utils.formatMoney(run.money);
    }
    this.renderCases(run, 'hub-cases');
  },

  showPause() {
    this.show('pause');
  },

  showDead(data) {
    this.show('dead');
    const title = this.el('dead-title');
    const text = this.el('dead-text');
    const money = this.el('dead-money');
    if (title) title.textContent = data.over ? 'КОНТРАКТ ПРОВАЛЕН' : 'ТЫ ПОГИБ';
    if (text) {
      if (data.over) {
        text.textContent = 'Попытка закончилась. Деньги на кону сгорели — но рекорд остался.';
      } else {
        text.textContent = 'Попыток осталось: ' + data.attemptsLeft + '.';
      }
    }
    if (money) {
      money.textContent = data.over
        ? 'ПОТЕРЯНО: ' + MB.Utils.formatMoney(data.lost)
        : 'НА КОНУ: ' + MB.Utils.formatMoney(data.money);
    }
  },

  showFinal(data) {
    this.show('final');
    const amount = this.el('final-amount');
    const rank = this.el('final-rank');
    const note = this.el('final-note');
    const stats = this.el('final-stats');
    const title = this.el('final-title');
    if (title) title.textContent = data.allCleared ? 'ВСЕ БОССЫ ПОВЕРЖЕНЫ' : 'ДЕНЬГИ ЗАБРАНЫ';
    if (amount) this.animateNumber(amount, MB.Utils.formatMoney(data.amount), 1300);
    if (rank) rank.textContent = data.rank.title;
    if (note) note.textContent = data.rank.note;
    if (stats) stats.textContent = data.stats;
  },

  confirmCashOut(amount, portalsLeft, totalPortals) {
    const screen = this.el('screen-cashout');
    if (screen) screen.classList.add('is-active');
    const a = this.el('cashout-amount');
    const left = this.el('cashout-left');
    if (a) a.textContent = MB.Utils.formatMoney(amount);
    if (left) {
      left.textContent = 'Осталось порталов: ' + portalsLeft + ' из ' + totalPortals +
        '. После подтверждения забег завершится.';
    }
  },

  hideCashout() {
    const screen = this.el('screen-cashout');
    if (screen) screen.classList.remove('is-active');
  },

  showStreamPrompt() {
    this.show('stream');
  },

  hideStreamPrompt() {
    const screen = this.el('screen-stream');
    if (screen) screen.classList.remove('is-active');
  },

  setRecords(records) {
    this.records = records || this.records;
    this.refreshMenuRecords();
  },

  setProfile(profile) {
    this.profile = profile || null;
    this.updateMenu(this.profile);
  },

  updateMenu(profile) {
    if (!profile) return;
    const wallet = this.el('menu-wallet');
    if (wallet) wallet.textContent = MB.Utils.formatMoney(profile.wallet || 0);
    const best = this.el('menu-best');
    const total = this.el('menu-total');
    const runs = this.el('menu-runs');
    if (best) best.textContent = MB.Utils.formatMoney(this.records.best);
    if (total) total.textContent = MB.Utils.formatMoney(this.records.total);
    if (runs) runs.textContent = String(this.records.runs);
    this.renderMenuCases(profile);
    this.renderTeam(profile);
    this.renderClasses(profile);
    if (MB.Titles) MB.Titles.renderMenu(profile);
    if (MB.Pets) MB.Pets.renderMenu(profile);
    if (MB.Quests) MB.Quests.renderMenu();
    if (MB.Daily) MB.Daily.render();
    if (MB.Properties) MB.Properties.render();
    if (MB.Secrets) MB.Secrets.renderMenu();
    if (MB.Cameos) MB.Cameos.renderMenu();
    if (MB.Artifacts) MB.Artifacts.renderMenu();
    if (MB.Achievements) MB.Achievements.renderMenu(profile);
  },

  setClassChip(ids) {
    const node = this.el('class-chip');
    if (!node) return;
    const list = Array.isArray(ids) ? ids : [];
    const icons = [];
    const names = [];
    list.forEach(function (id) {
      const def = MB.Classes && MB.Classes.def ? MB.Classes.def(id) : null;
      if (!def) return;
      icons.push(def.icon || '★');
      names.push(def.name);
    });
    const text = icons.join(' ');
    node.textContent = text;
    node.title = names.join(', ');
    node.classList.toggle('is-hidden', !text);
  },

  // Маркер босса сквозь туман и чернила (класс «Орёл»).
  setTrueSight(data) {
    const node = this.el('true-sight');
    if (!node) return;
    if (!data || !this.scene || !this.camera || !this.engine) {
      node.classList.add('is-hidden');
      return;
    }
    const width = this.engine.getRenderWidth();
    const height = this.engine.getRenderHeight();
    if (!width || !height) {
      node.classList.add('is-hidden');
      return;
    }
    let projected;
    try {
      const viewport = this.camera.viewport.toGlobal(width, height);
      projected = BABYLON.Vector3.Project(
        new BABYLON.Vector3(data.x, data.y, data.z),
        BABYLON.Matrix.Identity(),
        this.scene.getTransformMatrix(),
        viewport
      );
    } catch (e) {
      node.classList.add('is-hidden');
      return;
    }
    if (projected.z < 0 || projected.z > 1) {
      node.classList.add('is-hidden');
      return;
    }
    const left = (projected.x / width) * 100;
    const top = (projected.y / height) * 100;
    if (left < -5 || left > 105 || top < -5 || top > 105) {
      node.classList.add('is-hidden');
      return;
    }
    node.classList.remove('is-hidden');
    node.style.left = left.toFixed(2) + '%';
    node.style.top = top.toFixed(2) + '%';
    node.textContent = '◈ ' + (data.name || 'БОСС') + ' · ' + (data.dist || 0) + ' М';
  },

  floatText(worldPos, text, color) {
    if (!this.scene || !this.camera || !this.engine) return;
    const width = this.engine.getRenderWidth();
    const height = this.engine.getRenderHeight();
    if (!width || !height) return;
    let projected;
    try {
      const viewport = this.camera.viewport.toGlobal(width, height);
      projected = BABYLON.Vector3.Project(
        worldPos,
        BABYLON.Matrix.Identity(),
        this.scene.getTransformMatrix(),
        viewport
      );
    } catch (e) {
      return;
    }
    if (projected.z < 0 || projected.z > 1) return;
    const left = (projected.x / width) * 100;
    const top = (projected.y / height) * 100;
    if (left < -10 || left > 110 || top < -10 || top > 110) return;

    const box = this.el('fx');
    if (!box) return;
    const node = document.createElement('div');
    node.className = 'float-text';
    node.style.left = left + '%';
    node.style.top = top + '%';
    node.style.color = color || '#ffe36a';
    node.textContent = text;
    box.appendChild(node);
    setTimeout(function () {
      if (node.parentNode) node.parentNode.removeChild(node);
    }, 900);
  },

  moneyRain() {
    const box = this.el('fx');
    if (!box) return;
    for (let i = 0; i < 36; i += 1) {
      const note = document.createElement('div');
      note.className = 'banknote';
      note.textContent = '$';
      note.style.left = (Math.random() * 96 + 2) + '%';
      note.style.animationDelay = (Math.random() * 0.8) + 's';
      note.style.animationDuration = (1.6 + Math.random() * 1.4) + 's';
      note.style.transform = 'rotate(' + (Math.random() * 60 - 30) + 'deg)';
      note.style.opacity = String(0.7 + Math.random() * 0.3);
      box.appendChild(note);
      (function (node) {
        setTimeout(function () {
          if (node.parentNode) node.parentNode.removeChild(node);
        }, 3600);
      })(note);
    }
  },

  setDebug(text) {
    const node = this.el('debug');
    if (!node) return;
    if (text) {
      node.hidden = false;
      node.textContent = text;
    } else {
      node.hidden = true;
      node.textContent = '';
    }
  },

  hideLoading() {
    const node = this.el('loading');
    if (node) node.classList.add('is-hidden');
    const error = this.el('boot-error');
    if (error && !document.documentElement.getAttribute('data-mb-error')) {
      error.hidden = true;
      error.textContent = '';
    }
  },

  showError(message) {
    const node = this.el('boot-error');
    if (!node) return;
    node.hidden = false;
    node.textContent = 'ОШИБКА ЗАПУСКА: ' + message;
    document.documentElement.setAttribute('data-mb-error', String(message).slice(0, 200));
    this.hideLoading();
  }
};
