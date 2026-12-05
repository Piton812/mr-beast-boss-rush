/* ============================================================================
   game.js — состояние игры, цикл, бои, хаб, касса и рекорды.
   ========================================================================== */
window.MB = window.MB || {};

MB.Game = {
  engine: null,
  scene: null,
  camera: null,
  sun: null,
  hemi: null,
  shadow: null,
  glow: null,
  canvas: null,

  state: 'boot',
  mp: false,
  hubInventoryOpen: false,
  elevatorOpen: false,
  run: null,
  boss: null,
  arena: null,
  currentBossId: null,
  arrows: [],
  records: { best: 0, total: 0, runs: 0, kills: 0 },
  profile: { wallet: 0, collection: [], loadout: { sword: null, armor: null, quiver: null, robot: null }, spent: 0, team: [] },
  admin: { speed: 1, damage: 1, bossDamage: 1, potions: 5, autoPotions: false, flight: false },
  adminMaxMultiplier: 1000000000,
  adminOwner: false,
  settings: null,

  fightTime: 0,
  fireworkRespawnT: 0,
  introTimer: 0,
  victoryTimer: 0,
  cinematic: null,
  flawless: true,
  failed: false,
  finalBlowBonus: 1,
  titleCheckT: 0,
  dev: false,
  godMode: false,
  debug: false,
  ready: false,
  frameCount: 0,
  fps: 60,
  lowFpsTime: 0,
  hasFocus: true,
  abandoned: false,
  instanceId: null,

  init() {
    this.canvas = document.getElementById('game');
    const bootParams = new URLSearchParams(location.search);
    this.noPause = bootParams.get('nopause') === '1';
    MB.UI.init();
    if (MB.NewYear) {
      MB.NewYear.register();
      MB.NewYear.ensureProfile(this.profile);
    }
    this.bindUICallbacks();
    this.settings = MB.UI.settings;
    if (MB.Gamepad) MB.Gamepad.init();
    this.loadRecords();
    this.loadProfile();
    if (MB.Quests) MB.Quests.init();
    if (MB.Daily) MB.Daily.init();
    if (MB.Properties) MB.Properties.init();
    if (MB.Secrets) MB.Secrets.init();
    if (MB.Cameos) MB.Cameos.init();
    if (MB.Artifacts) MB.Artifacts.init();
    if (MB.Titles) MB.Titles.init();
    if (MB.Pets) MB.Pets.init();
    if (MB.Combo) MB.Combo.reset();
    if (MB.FinalBlow) MB.FinalBlow.init();
    if (MB.Stream) MB.Stream.init();
    if (MB.Achievements) MB.Achievements.init();
    if (MB.NewYear) MB.NewYear.init();
    this.loadAdmin();
    this.applyCaseChances();
    this.detectAdminOwner();
    this.bindAdminGesture();
    this.setupInstanceLock();
    MB.UI.setProfile(this.profile);
    MB.UI.setAdmin(this.admin);
    MB.UI.setAdminOwner(this.adminOwner);
    MB.UI.setRecords(this.records);

    try {
      this.setupEngine();
      this.setupScene();
    } catch (error) {
      this.fail(error);
      return;
    }

    MB.Player.init(this.scene, this.camera, MB.World);
    MB.Player.setHooks(this.playerHooks());
    this.applyAdminToPlayer();
    MB.Effects.init(this.scene, this.camera, this.engine);
    MB.Allies.init(this.scene);
    MB.UI.bind3D(this.scene, this.camera, this.engine);
    MB.World.init(this.scene, this.camera, this.sun, this.hemi, this.shadow);

    this.applySettings();
    MB.World.buildHub(null);
    this.camera.position.set(0, 10, 23);
    this.camera.setTarget(new BABYLON.Vector3(0, 2.6, 0));
    MB.Player.setMode('menu');
    MB.UI.show('menu');
    this.bindGameEvents();
    this.setState('menu');
    this.startLoop();

    const params = new URLSearchParams(location.search);
    this.dev = params.get('dev') === '1';
    const self = this;
    setTimeout(function () {
      if (params.get('autostart') === '1') {
        self.startRun({ skipStreamPrompt: true });
        if (params.get('skipintro') === '1') {
          setTimeout(function () {
            if (self.state === 'intro') self.beginFight();
          }, 120);
        }
      } else if (params.get('boss')) {
        const id = params.get('boss');
        if (MB.Data.bosses[id]) {
          self.run = MB.Rules.createRun();
          self.run.team = (self.profile.team || []).slice();
          self.startBoss(id);
          if (params.get('skipintro') === '1') {
            setTimeout(function () {
              if (self.state === 'intro') self.beginFight();
              if (params.get('near') === '1' && self.boss) {
                const fly = { fire_dragon: 3.0, giant_bee: 3.8, zeus: 2.0 };
                self.boss.flyY = fly[id] || 0;
                self.boss.root.position.set(0, self.boss.flyY, -24);
                const prof = { fire_dragon: 0.45, void_panther: 0.55 };
                self.boss.root.rotation.y = prof[id] || 0;
                MB.Player.pos.set(0, 0.05, 18);
                MB.Player.yaw = Math.PI;
                MB.Player.pitch = self.boss.height > 16 ? -0.34
                  : (self.boss.flyY > 1 ? -0.16 : -0.05);
                self.boss.frozen = true;
                MB.Player.applyCamera();
              }
            }, 150);
          }
        }
      } else if (params.get('hub') === '1') {
        self.run = MB.Rules.createRun();
        self.run.team = (self.profile.team || []).slice();
        const startFloor = parseInt(params.get('floor') || '1', 10) || 1;
        self.run.floor = Math.max(1, Math.min(MB.Rules.floorCount(), startFloor));
        self.run.cleared = MB.Data.story.slice();
        self.run.kills = self.run.cleared.length;
        self.run.money = MB.Config.reward * self.run.kills;
        self.enterHub();
      }
      if (params.get('weapon') === 'bow') MB.Player.setWeapon('bow');
      if (params.get('mp') === '1' && MB.Multiplayer) {
        self.goMenu();
        MB.Multiplayer.open();
      }
    }, 250);

    document.documentElement.setAttribute('data-mb-ready', '1');
    this.ready = true;
    MB.UI.hideLoading();
  },

  setupInstanceLock() {
    const self = this;
    this.instanceId = 'mb_' + Date.now() + '_' + Math.random().toString(36).slice(2);
    try {
      localStorage.setItem('mb_active_instance', this.instanceId);
    } catch (e) { /* приватный режим */ }
    window.addEventListener('storage', function (event) {
      if (event.key !== 'mb_active_instance') return;
      if (!event.newValue || event.newValue === self.instanceId) return;
      self.deactivateInstance();
    });
  },

  deactivateInstance() {
    if (this.abandoned) return;
    this.abandoned = true;
    MB.Input.releaseForBackground();
    MB.Audio.stopMusic();
    MB.Audio.stopAll();
    MB.Audio.setMuted(true);
    if (MB.Audio.ctx) {
      try { MB.Audio.ctx.suspend(); } catch (e) { /* пусто */ }
    }
    if (this.engine) {
      try { this.engine.stopRenderLoop(); } catch (e) { /* пусто */ }
    }
    MB.UI.toast('ИГРА ОТКРЫТА В ДРУГОЙ ВКЛАДКЕ — ЭТА ВКЛАДКА ОСТАНОВЛЕНА', 'warn');
  },

  setupEngine() {
    const attempts = [
      { preserveDrawingBuffer: true, stencil: true, antialias: true, powerPreference: 'high-performance' },
      { preserveDrawingBuffer: false, stencil: false, antialias: false, powerPreference: 'default' },
      { disableWebGL2: true, preserveDrawingBuffer: false, stencil: false, antialias: false }
    ];
    let last = null;
    for (let i = 0; i < attempts.length; i += 1) {
      try {
        this.engine = new BABYLON.Engine(this.canvas, true, attempts[i]);
        if (this.engine) break;
      } catch (error) {
        last = error;
      }
    }
    if (!this.engine) {
      throw new Error('WebGL не поддерживается. Включи аппаратное ускорение в браузере.' +
        (last ? ' (' + last.message + ')' : ''));
    }
    this.engine.setHardwareScalingLevel(1 / Math.min(window.devicePixelRatio || 1, 1.5));
    window.addEventListener('resize', () => this.engine.resize());
  },

  setupScene() {
    const scene = new BABYLON.Scene(this.engine);
    this.scene = scene;
    scene.skipPointerMovePicking = true;
    scene.clearColor = new BABYLON.Color4(0.1, 0.12, 0.2, 1);
    scene.ambientColor = new BABYLON.Color3(0.25, 0.28, 0.3);

    this.camera = new BABYLON.UniversalCamera('cam', new BABYLON.Vector3(0, 2, 20), scene);
    this.camera.minZ = MB.Config.camera.minZ;
    this.camera.maxZ = MB.Config.camera.maxZ;
    this.camera.fov = MB.Config.camera.fov;
    this.camera.inertia = 0;
    this.camera.speed = 0;
    this.camera.inputs.clear();

    this.hemi = new BABYLON.HemisphericLight('hemi', new BABYLON.Vector3(0.2, 1, 0.1), scene);
    this.hemi.intensity = 0.75;
    this.hemi.diffuse = new BABYLON.Color3(0.85, 0.92, 1);
    this.hemi.groundColor = new BABYLON.Color3(0.3, 0.3, 0.26);
    this.hemi.specular = new BABYLON.Color3(0.05, 0.05, 0.05);

    this.sun = new BABYLON.DirectionalLight('sun', new BABYLON.Vector3(0.45, -0.82, 0.36), scene);
    this.sun.position = new BABYLON.Vector3(40, 80, 30);
    this.sun.intensity = 2.8;
    this.sun.diffuse = new BABYLON.Color3(1, 0.95, 0.86);
    this.sun.specular = new BABYLON.Color3(1, 0.95, 0.85);

    // Заполняющий свет со стороны игрока: без него передние грани
    // исполинов остаются в тени и выглядят чёрными силуэтами.
    this.fill = new BABYLON.DirectionalLight('fill', new BABYLON.Vector3(-0.35, -0.5, -1), scene);
    this.fill.intensity = 1.4;
    this.fill.diffuse = new BABYLON.Color3(0.95, 0.95, 1.0);
    this.fill.specular = new BABYLON.Color3(0, 0, 0);

    this.fillHemi = new BABYLON.HemisphericLight('fillHemi', new BABYLON.Vector3(0, 1, 0), scene);
    this.fillHemi.intensity = 0.75;
    this.fillHemi.diffuse = new BABYLON.Color3(1, 1, 1);
    this.fillHemi.groundColor = new BABYLON.Color3(0.5, 0.5, 0.55);
    this.fillHemi.specular = new BABYLON.Color3(0, 0, 0);

    this.shadow = new BABYLON.ShadowGenerator(MB.Config.quality.shadowSize, this.sun);
    this.shadow.useBlurExponentialShadowMap = true;
    this.shadow.blurKernel = 24;
    this.shadow.darkness = 0.25;

    this.glow = new BABYLON.GlowLayer('glow', scene, { blurKernelSize: 32 });
    this.glow.intensity = 0.55;

    MB.Input.init(this.canvas);
    MB.Input.onLockChange = (locked, meta) => this.onPointerLockChange(locked, meta);
    MB.Input.onLockError = () => this.onPointerLockError();
  },

  playerHooks() {
    const self = this;
    return {
      onMelee: function (attack) { self.onMelee(attack); },
      onShoot: function (shot) { self.onShoot(shot); },
      onHurt: function () {
        self.flawless = false;
        if (MB.Gamepad) MB.Gamepad.rumble(0.45, 150);
        if (MB.Stream) MB.Stream.event('hurt');
      },
      onDeath: function () { self.onPlayerDeath(); },
      onWeapon: function (weapon) { MB.UI.setWeapon(weapon); },
      onUltimate: function (ult) { self.onUltimate(ult); },
      onLaser: function (laser) { self.onLaser(laser); },
      onBalloon: function (robot) { self.onBalloon(robot); },
      onBalloonNeeded: function () {
        MB.UI.toast('Баллон пуст — нажми B, чтобы купить за $10 000', 'warn');
      },
      onGuard: function (left) { MB.UI.setGuard(left); },
      onPotion: function (healed) {
        self.potionsUsedThisFight = (self.potionsUsedThisFight || 0) + 1;
        MB.UI.toast('Зелье: +' + Math.round(healed) + ' HP', 'good');
      },
      onDodge: function () {
        if (MB.Achievements) MB.Achievements.track('dodges', 1);
      },
      onBlock: function () {
        if (MB.Achievements) MB.Achievements.track('blocks', 1);
      }
    };
  },

  // Привязка DOM-кнопок к действиям игры. Без этого клики в меню и на
  // экранах ничего не делают (callbacks остаются пустыми).
  bindUICallbacks() {
    const self = this;
    MB.UI.setCallbacks({
      onStart: function () { self.startRun(); },
      onStreamYes: function () { self.chooseStream(true); },
      onStreamNo: function () { self.chooseStream(false); },
      onResume: function () { self.resumeGame(); },
      onAbandon: function () { self.goMenu(); },
      onMenu: function () { self.goMenu(); },
      onVictoryNext: function () { self.proceedAfterVictory(); },
      onCashOut: function () { self.onCashOut(); },
      onCashOutYes: function () { self.onCashOutYes(); },
      onCasePreview: function (type) { self.previewCase(type); },
      onCaseOpen: function (type) { self.openCase(type); },
      onInventory: function () { self.openInventory(); },
      onHubInventory: function () { self.openHubInventory(); },
      onInventoryClose: function () { self.closeHubInventory(); },
      onEquipBest: function () { self.equipBest(); },
      onEquip: function (kind, id) { self.equipItem(kind, id); },
      onSell: function (kind, id) { self.sellItem(kind, id); },
      onAdminOpen: function () { self.openAdmin(); },
      onAdminApply: function (data) { self.applyAdminPanel(data); },
      onAdminReset: function () { self.resetAdmin(); },
      onAdminCaseReset: function () { self.resetCaseChances(); },
      onWinterStorm: function () { self.winterStorm(); },
      onAdminAddMoney: function (amount) { self.adminAddMoney(amount); },
      onAdminEquipBest: function () { self.adminEquipBest(); },
      onTeamBuy: function (id) { self.hireTeam(id); },
      onClassEquip: function (id) { self.equipClass(id); },
      onMultiplayer: function () { self.openMultiplayer(); }
    });
  },

  setState(name) {
    this.state = name;
    if (name !== 'fight') {
      MB.World.setUnderwater(false);
      MB.UI.setUnderwater(false);
      MB.UI.setOxygen(0, MB.Config.player.water.oxygenMax, false);
      MB.UI.setWaterHint(false, false);
    }
    document.documentElement.setAttribute('data-mb-state', name);
  },

  loadRecords() {
    try {
      this.records.best = parseInt(localStorage.getItem(MB.Config.save.best), 10) || 0;
      this.records.total = parseInt(localStorage.getItem(MB.Config.save.total), 10) || 0;
      this.records.runs = parseInt(localStorage.getItem(MB.Config.save.runs), 10) || 0;
      this.records.kills = parseInt(localStorage.getItem(MB.Config.save.kills), 10) || 0;
    } catch (e) {
      this.records = { best: 0, total: 0, runs: 0, kills: 0 };
    }
    MB.UI.records = this.records;
  },

  persistRecords() {
    try {
      localStorage.setItem(MB.Config.save.best, String(this.records.best));
      localStorage.setItem(MB.Config.save.total, String(this.records.total));
      localStorage.setItem(MB.Config.save.runs, String(this.records.runs));
      localStorage.setItem(MB.Config.save.kills, String(this.records.kills));
    } catch (e) { /* приватный режим */ }
  },

  loadProfile() {
    const fallback = {
      wallet: 0, collection: [], counts: {}, freeCases: {},
      loadout: { sword: null, armor: null, quiver: null, robot: null }, spent: 0, sold: 0,
      team: [], properties: {}, islandLast: 0,
      secrets: { found: [], starDay: '' },
      cameos: { found: [] },
      artifacts: { owned: [], counts: {}, slots: { weapon: null, summon: null, transform: null, army: null }, bossKills: 0, rouletteTokens: 0 },
      achievements: { owned: [], stats: {}, points: 0 },
      progress: MB.Classes ? MB.Classes.emptyProgress() : null
    };
    try {
      const raw = localStorage.getItem(MB.Config.save.profile);
      const data = raw ? JSON.parse(raw) : null;
      if (!data) {
        this.profile = fallback;
        if (MB.Classes) MB.Classes.ensureProfile(this.profile);
        if (MB.Titles) MB.Titles.ensureProfile(this.profile);
        if (MB.Pets) MB.Pets.ensureProfile(this.profile);
        if (MB.Achievements) MB.Achievements.ensureProfile(this.profile);
        return;
      }
      const loadout = data.loadout || {};
      this.profile = {
        wallet: Math.max(0, parseInt(data.wallet, 10) || 0),
        collection: Array.isArray(data.collection) ? data.collection.slice() : [],
        counts: data.counts && typeof data.counts === 'object' ? data.counts : {},
        freeCases: data.freeCases && typeof data.freeCases === 'object' ? data.freeCases : {},
        loadout: {
          sword: MB.Items.byId(loadout.sword) ? loadout.sword : null,
          armor: MB.Items.byId(loadout.armor) ? loadout.armor : null,
          quiver: MB.Items.byId(loadout.quiver) ? loadout.quiver : null,
          robot: MB.Items.byId(loadout.robot) ? loadout.robot : null
        },
        spent: Math.max(0, parseInt(data.spent, 10) || 0),
        sold: Math.max(0, parseInt(data.sold, 10) || 0),
        team: Array.isArray(data.team) ? data.team.slice() : [],
        properties: data.properties && typeof data.properties === 'object' ? data.properties : {},
        islandLast: Math.max(0, Number(data.islandLast) || 0),
        secrets: data.secrets && typeof data.secrets === 'object'
          ? data.secrets : { found: [], starDay: '' },
        cameos: data.cameos && typeof data.cameos === 'object'
          ? data.cameos : { found: [] },
        artifacts: data.artifacts && typeof data.artifacts === 'object'
          ? data.artifacts
          : { owned: [], counts: {}, slots: { weapon: null, summon: null, transform: null, army: null }, bossKills: 0, rouletteTokens: 0 },
        achievements: data.achievements && typeof data.achievements === 'object'
          ? data.achievements : { owned: [], stats: {}, points: 0 },
        progress: data.progress && typeof data.progress === 'object' ? data.progress : null
      };
      MB.Items.ensureProfile(this.profile);
      if (MB.Team) MB.Team.ensureProfile(this.profile);
      if (MB.Classes) MB.Classes.ensureProfile(this.profile);
      if (MB.Titles) MB.Titles.ensureProfile(this.profile);
      if (MB.Pets) MB.Pets.ensureProfile(this.profile);
      if (MB.Achievements) MB.Achievements.ensureProfile(this.profile);
    } catch (e) {
      this.profile = fallback;
      if (MB.Classes) MB.Classes.ensureProfile(this.profile);
      if (MB.Titles) MB.Titles.ensureProfile(this.profile);
      if (MB.Pets) MB.Pets.ensureProfile(this.profile);
    }
  },

  persistProfile() {
    try {
      localStorage.setItem(MB.Config.save.profile, JSON.stringify(this.profile));
    } catch (e) { /* приватный режим */ }
  },

  // Служебный доступ без ссылки: Ctrl+Shift+Alt+A, F9, 5 тапов по логотипу
  // или слово ADMIN, набранное в меню.
  bindAdminGesture() {
    if (this.adminGestureBound) return;
    this.adminGestureBound = true;
    const self = this;
    const canOpen = function () {
      return self.state === 'menu' || self.state === 'hub';
    };
    const open = function () {
      self.requestAdminAccess();
    };

    let typed = '';
    let typedAt = 0;
    window.addEventListener('keydown', function (event) {
      if (!canOpen() || event.repeat) return;
      const tag = event.target && event.target.tagName;
      const inField = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      // Основная комбинация.
      if (event.ctrlKey && event.shiftKey && event.altKey &&
        (event.code === 'KeyA' || String(event.key).toLowerCase() === 'a')) {
        event.preventDefault();
        open();
        return;
      }
      // Запасная клавиша: Alt часто перехватывается сменой раскладки.
      if (event.code === 'F9' && !inField) {
        event.preventDefault();
        open();
        return;
      }
      // Секретное слово ADMIN / АДМИН.
      if (inField || event.ctrlKey || event.altKey || event.metaKey) return;
      const ch = String(event.key || '').toLowerCase();
      if (ch.length !== 1) return;
      const now = Date.now();
      if (now - typedAt > 1800) typed = '';
      typedAt = now;
      typed = (typed + ch).slice(-6);
      if (typed === 'admin' || typed === 'админ') {
        typed = '';
        open();
      }
    });

    const bindTaps = function (node) {
      if (!node) return;
      let taps = 0;
      let tapTimer = 0;
      let holdTimer = 0;
      const reset = function () {
        taps = 0;
        clearTimeout(tapTimer);
        clearTimeout(holdTimer);
      };
      node.addEventListener('pointerdown', function () {
        clearTimeout(holdTimer);
        holdTimer = setTimeout(function () {
          reset();
          open();
        }, 1200);
      });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (name) {
        node.addEventListener(name, function () { clearTimeout(holdTimer); });
      });
      node.addEventListener('click', function () {
        taps += 1;
        clearTimeout(tapTimer);
        if (taps >= 5) {
          reset();
          open();
          return;
        }
        tapTimer = setTimeout(reset, 2000);
      });
    };

    bindTaps(document.getElementById('menu-title'));
    bindTaps(document.querySelector('.logo-mr'));
  },

  requestAdminAccess() {
    if (this.adminOwner) {
      MB.UI.showAdmin(this.admin);
      return;
    }
    MB.UI.showAdmin(this.admin, { force: true });
    if (MB.UI && MB.UI.toast) MB.UI.toast('СЛУЖЕБНЫЙ ДОСТУП: ВВЕДИ ПАРОЛЬ', 'info');
  },

  async detectAdminOwner() {
    this.adminOwner = false;
    // Старый флаг больше не используется: обычная ссылка всегда без админки.
    try { localStorage.removeItem('mb_admin_owner'); } catch (e) { /* приватный режим */ }
    let key = '';
    try {
      const params = new URLSearchParams(location.search);
      key = params.get('admin') || params.get('owner') || '';
      if (!key && location.hash) {
        const hashParams = new URLSearchParams(location.hash.replace(/^#/, ''));
        key = hashParams.get('admin') || hashParams.get('owner') || '';
      }
    } catch (e) { /* старый браузер */ }
    if (!key || !window.crypto || !window.crypto.subtle) {
      this.resetAdminRuntime();
      return;
    }
    try {
      const bytes = new TextEncoder().encode(key);
      const digest = await window.crypto.subtle.digest('SHA-256', bytes);
      const hex = Array.prototype.map.call(new Uint8Array(digest), function (b) {
        return b.toString(16).padStart(2, '0');
      }).join('');
      if (hex === MB.Config.adminOwnerHash) {
        this.grantAdminOwner();
      }
    } catch (e) { /* нет Web Crypto */ }
    // Секретный ключ не оставляем в адресной строке.
    try {
      const url = new URL(location.href);
      url.searchParams.delete('admin');
      url.searchParams.delete('owner');
      if (url.hash) {
        const hp = new URLSearchParams(url.hash.replace(/^#/, ''));
        hp.delete('admin');
        hp.delete('owner');
        const rest = hp.toString();
        url.hash = rest ? '#' + rest : '';
      }
      history.replaceState(null, '', url.pathname + url.search + url.hash);
    } catch (e) { /* пусто */ }
    this.resetAdminRuntime();
    if (MB.UI) MB.UI.setAdminOwner(this.adminOwner);
  },

  // Без владельческой ссылки админские настройки не применяются.
  resetAdminRuntime() {
    if (this.adminOwner) return;
    this.applyCaseChances();
    this.applyAdminToPlayer();
    if (MB.UI) {
      MB.UI.setAdminOwner(false);
      MB.UI.setAdmin(this.adminDefaults());
    }
  },

  grantAdminOwner(reason) {
    // Доступ только на текущей загрузке страницы; в localStorage не пишем.
    this.adminOwner = true;
    this.adminOwnerKnown = true;
    this.adminReason = reason || 'link';
    this.applyCaseChances();
    this.applyAdminToPlayer();
    this.applyWinterSetting();
    if (MB.UI) {
      MB.UI.setAdminOwner(true);
      MB.UI.setAdmin(this.admin);
    }
    if (MB.Player && MB.UI && MB.UI.setGear) {
      MB.UI.setGear(MB.Player.activeSword ? MB.Player.activeSword() : MB.Player.swordItem,
        MB.Player.armorItem, MB.Player.quiverItem, MB.Player.robotItem);
    }
  },

  adminDefaults() {
    return {
      speed: 1, damage: 1, bossDamage: 1, potions: 5,
      autoPotions: false, flight: false, winter: false, caseChances: {}
    };
  },

  // Админские эффекты работают только при подтверждённой владельческой ссылке.
  adminActive() {
    return this.adminOwner === true;
  },

  sanitizeCaseChances(value) {
    if (MB.Cases && MB.Cases.sanitizeOverrides) {
      return MB.Cases.sanitizeOverrides(value);
    }
    return {};
  },

  applyCaseChances() {
    if (!MB.Cases || !MB.Cases.setChanceOverrides) return;
    const chances = this.adminActive() ? (this.admin && this.admin.caseChances) : {};
    MB.Cases.setChanceOverrides(chances || {});
  },

  loadAdmin() {
    this.admin = this.adminDefaults();
    try {
      const raw = localStorage.getItem('mb_admin');
      if (!raw) return;
      const data = JSON.parse(raw);
      const num = function (value, fallback) {
        const n = Number(value);
        return isFinite(n) ? n : fallback;
      };
      // Скорость и урон можно ставить и ниже 1 — вплоть до полной остановки.
      this.admin.speed = MB.Utils.clamp(num(data.speed, 1), 0, 5);
      this.admin.damage = MB.Utils.clamp(num(data.damage, 1), 0, this.adminMaxMultiplier);
      this.admin.bossDamage = MB.Utils.clamp(
        num(data.bossDamage, 1), 0, this.adminMaxMultiplier);
      this.admin.potions = MB.Utils.clamp(parseInt(data.potions, 10) || 0, 0, 99);
      this.admin.autoPotions = !!data.autoPotions;
      this.admin.flight = !!data.flight;
      this.admin.winter = !!data.winter;
      this.admin.caseChances = this.sanitizeCaseChances(data.caseChances);
    } catch (e) {
      this.admin = this.adminDefaults();
    }
  },

  persistAdmin() {
    try {
      localStorage.setItem('mb_admin', JSON.stringify(this.admin));
    } catch (e) { /* приватный режим */ }
  },

  applyAdminToPlayer() {
    const p = MB.Player;
    if (!p) return;
    this.admin = this.admin || this.adminDefaults();
    if (!this.adminActive()) {
      // Без владельческой ссылки админские бонусы не применяются вообще.
      p.speedMul = 1;
      p.damageMul = 1;
      p.adminBossDamage = 1;
      p.adminPotions = 0;
      p.adminAutoPotions = false;
      p.adminFlight = false;
      if (MB.Winter && MB.Winter.active) MB.Winter.disable(true);
      return;
    }
    p.speedMul = this.admin.speed == null ? 1 : this.admin.speed;
    p.damageMul = this.admin.damage == null ? 1 : this.admin.damage;
    p.adminBossDamage = this.admin.bossDamage == null ? 1 : this.admin.bossDamage;
    p.adminPotions = this.admin.potions == null ? 0 : this.admin.potions;
    p.adminAutoPotions = !!this.admin.autoPotions;
    p.adminFlight = !!this.admin.flight;
    if (!p.adminFlight && !p.robotItem && p.robotActive) p.robotActive = false;
    if (p.adminFlight) {
      p.noRobot = false;
      p.robotActive = true;
      p.robotFuel = Math.max(p.robotFuel || 0, 999);
    }
    if (p.adminAutoPotions) p.potions = p.adminPotions;
  },

  adminEquipItem(kind, id) {
    const profile = this.profile;
    MB.Items.ensureProfile(profile);
    if (!id) {
      profile.loadout[kind] = null;
      return true;
    }
    const item = MB.Items.byId(id);
    if (!item || item.kind !== kind) return false;
    if (profile.collection.indexOf(item.id) < 0) profile.collection.push(item.id);
    profile.counts[item.id] = Math.max(1, parseInt(profile.counts[item.id], 10) || 0);
    profile.loadout[kind] = item.id;
    return true;
  },

  applyAdminPanel(data) {
    if (!this.adminActive()) {
      MB.UI.toast('АДМИН-ПАНЕЛЬ ДОСТУПНА ТОЛЬКО ПО СЕКРЕТНОЙ ССЫЛКЕ', 'warn');
      return;
    }
    const d = data || {};
    const num = function (value, fallback) {
      const n = Number(value);
      return isFinite(n) ? n : fallback;
    };
    this.admin = {
      speed: MB.Utils.clamp(num(d.speed, 1), 0, 5),
      damage: MB.Utils.clamp(num(d.damage, 1), 0, this.adminMaxMultiplier),
      bossDamage: MB.Utils.clamp(num(d.bossDamage, 1), 0, this.adminMaxMultiplier),
      potions: MB.Utils.clamp(parseInt(d.potions, 10) || 0, 0, 99),
      autoPotions: !!d.autoPotions,
      flight: !!d.flight,
      winter: !!d.winter,
      caseChances: this.sanitizeCaseChances(
        d.caseChances == null ? this.admin.caseChances : d.caseChances)
    };
    const gear = d.gear || {};
    ['sword', 'quiver', 'armor', 'robot'].forEach((kind) => {
      if (Object.prototype.hasOwnProperty.call(gear, kind)) {
        this.adminEquipItem(kind, gear[kind] || '');
      }
    });
    this.persistAdmin();
    this.applyCaseChances();
    this.persistProfile();
    MB.Cases.applyLoadout(MB.Player, this.profile);
    this.applyAdminToPlayer();
    this.applyWinterSetting();
    MB.UI.setProfile(this.profile);
    MB.UI.setAdmin(this.admin);
    MB.UI.renderInventory(this.profile);
    MB.UI.toast('Админ-настройки применены', 'good');
  },

  resetAdmin() {
    if (!this.adminActive()) return;
    this.admin = this.adminDefaults();
    this.persistAdmin();
    this.applyCaseChances();
    this.applyAdminToPlayer();
    if (MB.Player) MB.Player.potions = MB.Config.player.potion.count;
    MB.UI.setAdmin(this.admin);
    MB.UI.toast('Админ-настройки сброшены', 'info');
  },

  resetCaseChances() {
    this.admin = this.admin || this.adminDefaults();
    this.admin.caseChances = {};
    this.persistAdmin();
    this.applyCaseChances();
    MB.UI.setAdmin(this.admin);
    MB.UI.toast('Шансы кейсов сброшены', 'info');
  },

  // Мультиплеер: экран лобби.
  openMultiplayer() {
    if (this.state !== 'menu') return;
    if (!MB.Multiplayer) {
      MB.UI.toast('МУЛЬТИПЛЕЕР НЕДОСТУПЕН', 'warn');
      return;
    }
    MB.Multiplayer.open();
  },

  // Зимний админ-абьюз: доступен только владельцу.
  applyWinterSetting() {
    if (!MB.Winter) return;
    if (this.adminActive() && this.admin && this.admin.winter) MB.Winter.enable(true);
    else MB.Winter.disable(true);
  },

  toggleWinter() {
    if (!this.adminActive()) {
      MB.UI.toast('ЗИМА — ТОЛЬКО ДЛЯ ВЛАДЕЛЬЦА', 'warn');
      return;
    }
    const on = MB.Winter ? MB.Winter.toggle() : false;
    this.admin.winter = !!on;
    this.persistAdmin();
    MB.UI.setAdmin(this.admin);
  },

  winterStorm() {
    if (!this.adminActive()) {
      MB.UI.toast('ЗИМА — ТОЛЬКО ДЛЯ ВЛАДЕЛЬЦА', 'warn');
      return;
    }
    if (!MB.Winter) return;
    MB.Winter.storm();
    if (MB.Winter.isActive()) {
      this.admin.winter = true;
      this.persistAdmin();
      MB.UI.setAdmin(this.admin);
    }
  },

  // Надеть/снять класс: активным может быть только один.
  equipClass(id) {
    if (!MB.Classes || !this.profile) return;
    const result = MB.Classes.equip(this.profile, id);
    if (!result.ok) {
      MB.UI.toast('КЛАСС ЕЩЁ НЕ ОТКРЫТ', 'warn');
      return;
    }
    MB.Classes.applyToPlayer(MB.Player, this.profile);
    this.persistProfile();
    MB.UI.setProfile(this.profile);
    const def = result.equipped ? MB.Classes.def(result.equipped) : null;
    MB.UI.toast(def
      ? 'КЛАСС НАДЕТ: ' + def.name.toUpperCase() + ' · ' + def.effect
      : 'КЛАСС СНЯТ — БОНУСОВ НЕТ', def ? 'good' : 'info');
    if (MB.UI.setWeapon) MB.UI.setWeapon(MB.Player.weapon);
  },

  hireTeam(id) {
    if (this.state !== 'menu') return;
    if (!MB.Team) return;
    const result = MB.Team.hire(this.profile, id);
    if (!result.ok) {
      if (result.reason === 'money') {
        MB.UI.toast('Не хватает ' + MB.Utils.formatMoney(result.missing || 0), 'bad');
      } else if (result.reason === 'owned') {
        MB.UI.toast(result.member.name + ' уже в команде', 'info');
      } else {
        MB.UI.toast('Не удалось нанять бойца', 'warn');
      }
      return;
    }
    this.persistProfile();
    MB.UI.setProfile(this.profile);
    MB.UI.updateMenu(this.profile);
    MB.UI.toast('НАНЯТ: ' + result.member.name + ' · ' + result.member.passive, 'good');
    MB.Audio.sfx('cash');
  },

  adminAddMoney(amount) {
    if (!this.adminActive()) {
      MB.UI.toast('АДМИН-ПАНЕЛЬ ДОСТУПНА ТОЛЬКО ПО СЕКРЕТНОЙ ССЫЛКЕ', 'warn');
      return;
    }
    const add = Math.floor(Number(amount));
    if (!isFinite(add) || add <= 0) {
      MB.UI.toast('Введите положительную сумму', 'warn');
      return;
    }
    this.profile.wallet = Math.max(0, (parseInt(this.profile.wallet, 10) || 0) + add);
    this.persistProfile();
    MB.UI.setProfile(this.profile);
    MB.UI.updateMenu(this.profile);
    MB.UI.toast('Добавлено ' + MB.Utils.formatMoney(add), 'good');
  },

  adminEquipBest() {
    if (!this.adminActive()) return;
    const kinds = ['sword', 'quiver', 'armor', 'robot'];
    kinds.forEach((kind) => {
      const items = MB.Items.all(kind);
      let best = null;
      items.forEach((item) => {
        if (!best || MB.Items.power(item) > MB.Items.power(best)) best = item;
      });
      if (best) this.adminEquipItem(kind, best.id);
    });
    this.persistProfile();
    MB.Cases.applyLoadout(MB.Player, this.profile);
    this.applyAdminToPlayer();
    MB.UI.setProfile(this.profile);
    MB.UI.setAdmin(this.admin);
    MB.UI.renderInventory(this.profile);
    MB.UI.toast('Экипировано лучшее снаряжение', 'good');
  },

  // Единая точка начисления денег в постоянный кошелёк (квесты, дневные награды).
  addWallet(amount) {
    const value = Math.max(0, Math.round(Number(amount) || 0));
    if (!value || !this.profile) return 0;
    this.profile.wallet += value;
    this.persistProfile();
    if (MB.Titles) MB.Titles.check(this.profile);
    if (MB.Achievements) MB.Achievements.check(this.profile);
    if (MB.UI && MB.UI.setProfile) MB.UI.setProfile(this.profile);
    return value;
  },

  saveRunResult(banked) {
    if (!this.run || this.run.saved) return;
    this.run.saved = true;
    this.records.runs += 1;
    this.records.kills += this.run.kills;
    this.records.total += banked;
    if (banked > this.records.best) this.records.best = banked;
    if (banked > 0) this.profile.wallet += banked;
    this.persistRecords();
    this.persistProfile();
    if (MB.Titles) MB.Titles.check(this.profile);
    if (MB.Achievements) MB.Achievements.check(this.profile);
    if (banked > 0 && MB.Quests) MB.Quests.track('bank', banked);
    MB.UI.setProfile(this.profile);
    MB.UI.setRecords(this.records);
  },

  applySettings() {
    const safe = MB.UI.settings.quality === 'safe';
    const params = new URLSearchParams(location.search);
    const forceSafe = safe || params.get('safe') === '1';
    if (this.scene) this.scene.shadowsEnabled = !forceSafe && MB.Config.quality.shadows;
    if (this.glow) this.glow.isEnabled = !forceSafe && MB.Config.quality.glow;
    if (this.engine) {
      const dpr = Math.min(window.devicePixelRatio || 1, MB.Config.quality.maxPixelRatio);
      this.engine.setHardwareScalingLevel(forceSafe ? 1.25 : 1 / dpr);
    }
  },

  fail(error) {
    if (this.failed) return;
    this.failed = true;
    console.error(error);
    MB.UI.showError(error && error.message ? error.message : String(error));
    if (this.engine) this.engine.stopRenderLoop();
  },

  startRun(options) {
    const skipStreamPrompt = !!(options && options.skipStreamPrompt);
    if (!skipStreamPrompt && !this.mp && this.streamChoice == null) {
      this.setState('streamPrompt');
      MB.Input.setEnabled(false);
      MB.Input.setLook(false);
      MB.Input.unlock();
      if (MB.Audio) MB.Audio.stopMusic();
      if (MB.UI && MB.UI.showStreamPrompt) MB.UI.showStreamPrompt();
      return;
    }
    if (this.streamChoice == null) this.streamChoice = false;
    MB.Audio.init();
    if (MB.Audio.forceResume) MB.Audio.forceResume();
    this.run = MB.Rules.createRun();
    this.run.startedAt = Date.now();
    this.run.saved = false;
    this.run.team = (this.profile.team || []).slice();
    this.godMode = false;
    this.arrows.forEach(function (a) { a.mesh.dispose(); });
    this.arrows = [];
    this.startBoss('fire_dragon');
  },

  // Ответ на вопрос «НАЧАТЬ ВЕСТИ СТРИМ?» перед стартом забега.
  chooseStream(yes) {
    if (this.state !== 'streamPrompt') return;
    this.streamChoice = !!yes;
    if (MB.UI && MB.UI.hideStreamPrompt) MB.UI.hideStreamPrompt();
    this.startRun({ skipStreamPrompt: true });
  },

  // ---------- Мультиплеер ----------
  startMpBoss(bossId) {
    MB.Audio.init();
    if (MB.Audio.forceResume) MB.Audio.forceResume();
    this.run = MB.Rules.createRun();
    this.run.startedAt = Date.now();
    this.run.mp = true;
    this.mp = true;
    this.startBoss(bossId);
  },

  onMpBossDeath(boss) {
    this.setState('victory');
    if (MB.Quests) MB.Quests.track('boss', 1);
    if (MB.Secrets) MB.Secrets.clearCurse(this.run);
    if (MB.Artifacts) MB.Artifacts.bossKilled(this);
    MB.Input.setEnabled(false);
    MB.Input.setLook(false);
    MB.Input.unlock();
    MB.Player.setMode('none');
    MB.UI.setCrosshair(false);
    MB.UI.showBossBar(false);
    MB.UI.setDarkness(0);
    MB.UI.prompt('');
    MB.Effects.shake(0.9);
    MB.Effects.burst(boss.root.position, boss.def.accent, 2);
    MB.Audio.stopMusic();
    MB.Audio.sfx('victory');
    MB.UI.toast('БОСС ПОВЕРЖЕН КОМАНДОЙ!', 'good');
  },

  exitMpMatch() {
    this.mp = false;
    if (this.boss) {
      this.boss.dispose();
      this.boss = null;
    }
    this.arrows.forEach(function (a) { a.mesh.dispose(); });
    this.arrows = [];
    MB.Effects.clear();
    MB.Allies.clear();
    if (MB.Multiplayer) MB.Multiplayer.clearRemotes();
    if (this.run) this.run.mp = false;
    this.run = null;
    this.currentBossId = null;
    MB.UI.showBossBar(false);
    MB.UI.setCrosshair(false);
    MB.UI.setDarkness(0);
    MB.UI.prompt('');
    MB.Input.setEnabled(false);
    MB.Input.setLook(false);
    MB.Input.unlock();
    MB.Player.setMode('menu');
    this.setState('menu');
    MB.UI.show('mp');
    if (MB.Multiplayer) MB.Multiplayer.renderLobby();
  },

  bossIndex(id) {
    const story = MB.Data.story.indexOf(id);
    if (story >= 0) return story + 1;
    const portal = MB.Data.portals.indexOf(id);
    if (portal >= 0) return MB.Data.story.length + portal + 1;
    const secret = (MB.Data.secret || []).indexOf(id);
    if (secret >= 0) return MB.Data.story.length + MB.Data.portals.length + secret + 1;
    const floor2 = (MB.Data.floor2 || []).indexOf(id);
    if (floor2 >= 0) return MB.Data.story.length + MB.Data.portals.length +
      (MB.Data.secret || []).length + floor2 + 1;
    return 1;
  },

  // Эльф-предатель крадёт расходник до конца боя.
  stealForFight(boss) {
    if (!this.run) return null;
    const items = this.run.inventory || null;
    if (!items) {
      if (MB.UI && MB.UI.toast) MB.UI.toast('ЭЛЬФ ПОПЫТАЛСЯ УКРАСТЬ, НО НЕЧЕГО', 'warn');
      return null;
    }
    const keys = Object.keys(items).filter(function (key) {
      return (items[key] || 0) > 0;
    });
    if (!keys.length) {
      if (MB.UI && MB.UI.toast) MB.UI.toast('ЭЛЬФ УКРАЛ БЫ, НО ИНВЕНТАРЬ ПУСТ', 'warn');
      return null;
    }
    const key = keys[Math.floor(Math.random() * keys.length)];
    items[key] -= 1;
    if (!boss.mech) boss.mech = {};
    if (!boss.mech.stolen) boss.mech.stolen = [];
    boss.mech.stolen.push(key);
    if (MB.UI && MB.UI.toast) {
      MB.UI.toast('ЭЛЬФ УКРАЛ: ' + String(key).toUpperCase(), 'bad');
    }
    if (MB.Audio && MB.Audio.sfx) MB.Audio.sfx('warn');
    return key;
  },

  startBoss(id) {
    let def = MB.Data.bosses[id];
    if (!def && MB.NewYear) def = MB.NewYear.def(id);
    if (!def) {
      MB.UI.toast('Неизвестный босс: ' + id, 'bad');
      return;
    }
    if (def.ny && MB.NewYear && !MB.NewYear.active()) {
      MB.UI.toast('НОВОГОДНИЙ БОСС ДОСТУПЕН ТОЛЬКО В ИВЕНТ', 'bad');
      return;
    }
    if (!this.run) this.run = MB.Rules.createRun();
    this.run.team = (this.profile.team || this.run.team || []).slice();
    this.setState('transition');
    this.finalBlowBonus = 1;
    if (MB.Stream) MB.Stream.stop();
    if (MB.Combo) MB.Combo.reset();
    if (MB.FinalBlow) MB.FinalBlow.cancel();
    if (MB.Finisher) MB.Finisher.cancel();
    this.hubInventoryOpen = false;
    MB.UI.setHubInventoryVisible(false);
    this.introTimer = MB.Config.boss.introTime;
    this.cinematic = null;
    const introParams = new URLSearchParams(location.search);
    const minecartIntro = def.introCinematic === 'minecart' &&
      introParams.get('skipintro') !== '1';
    if (minecartIntro) {
      const cine = MB.Config.boss.moleCinematic || {};
      const duration = cine.duration || 23.6;
      this.introTimer = duration;
      this.cinematic = {
        t: 0, dur: duration, setup: false,
        explosions: 0, lastBoom: 0,
        boomAt: cine.boomStart || 5.6,
        boomEnd: cine.boomEnd || 20.2,
        jumpAt: cine.jumpAt || 3.6,
        throwAt: cine.throwAt || 20.6,
        fallAt: cine.fallAt || 21.6,
        startCartZ: cine.rideStartZ == null ? 34 : cine.rideStartZ,
        endCartZ: cine.rideEndZ == null ? -85 : cine.rideEndZ,
        dynStarted: false, dynDone: false, moleHidden: true
      };
      this.playMinecartIntro(def);
    }
    this.fightTime = 0;
    this.fireworkRespawnT = 0;
    this.potionsUsedThisFight = 0;
    this.victoryTimer = 0;
    this.flawless = true;
    this.currentBossId = id;

    this.arrows.forEach(function (a) { a.mesh.dispose(); });
    this.arrows = [];
    if (this.boss) {
      this.boss.dispose();
      this.boss = null;
    }
    MB.Effects.clear();
    MB.UI.setDarkness(0);
    MB.Input.setEnabled(false);
    MB.Input.setLook(false);
    MB.UI.showBossBar(false);
    MB.UI.prompt('');
    MB.UI.setCrosshair(false);

    try {
      this.arena = MB.World.buildArena(def.arena);
    } catch (error) {
      this.fail(error);
      return;
    }

    MB.Player.setMode('none');
    MB.Player.reset(this.arena.spawn);
    MB.Cases.applyLoadout(MB.Player, this.profile);
    if (MB.Team) MB.Team.applyToPlayer(MB.Player, this.profile);
    if (MB.Classes) MB.Classes.applyToPlayer(MB.Player, this.profile);
    if (MB.Properties) MB.Properties.applyToPlayer(MB.Player, this.profile);
    if (MB.Pets) MB.Pets.applyToPlayer(MB.Player, this.profile);
    this.applyAdminToPlayer();
    MB.Player.applyBossRules(def);
    // Помощники и роботы доступны только на первом этаже.
    if ((this.run.floor || 1) !== 1) MB.Player.forceNoRobot();
    // Админский полёт имеет приоритет над ограничениями этажа и босса.
    if (this.admin && this.admin.flight) this.applyAdminToPlayer();
    this.applyWinterSetting();
    if (MB.Winter && MB.Winter.isActive()) {
      if (MB.World) MB.World._fogTintSaved = null;
      MB.Winter.refresh();
    }
    if (!this.mp && (this.run.floor || 1) === 1) MB.Allies.spawn(MB.Player);
    else MB.Allies.clear();
    MB.Player.bounds = Math.max(12, this.arena.half - 1.2);
    if (this.arena.escape && this.arena.escape.bounds) {
      MB.Player.bounds = this.arena.escape.bounds;
    }
    MB.Player.applyCamera();

    if (this.shadow && this.shadow.getShadowMap()) {
      const list = this.shadow.getShadowMap().renderList;
      if (list) list.length = 0;
    }

    const self = this;
    this.boss = MB.BossAI.create(this.scene, def, this.arena, {
      onHp: function (b) { MB.UI.setBossBar(b.def, b.hp, b.maxHp, b.phase); },
      onDeath: function (b) { self.onBossDeath(b); }
    });
    this.boss.frozen = true;
    this.boss.state = 'intro';
    if (this.mp && MB.Multiplayer) MB.Multiplayer.attachBoss(this.boss);

    if (this.shadow) {
      this.boss.root.getChildMeshes(false).forEach(function (m) {
        self.shadow.addShadowCaster(m, false);
      });
    }

    MB.UI.setMoney(this.run.money, true);
    MB.UI.setAttempts(this.run.attempts);
    MB.UI.setHearts(MB.Player.hp, MB.Player.maxHp);
    MB.UI.setPotions(MB.Player.potions);
    MB.UI.setWeapon(MB.Player.weapon);
    MB.UI.setGear(MB.Player.activeSword ? MB.Player.activeSword() : MB.Player.swordItem, MB.Player.armorItem, MB.Player.quiverItem, MB.Player.robotItem);
    MB.UI.setUltimate(MB.Player.activeSword ? MB.Player.activeSword() : MB.Player.swordItem, MB.Player.ultCd);
    MB.UI.setGuard(MB.Player.ignoreHits);
    MB.UI.setBurn(MB.Player.burnT);
    MB.UI.setCooldowns(0, 0);
    MB.UI.setTimer(0);
    MB.UI.setBossBar(def, def.hp, def.hp, 1);
    if (minecartIntro) {
      // Кат-сцена Крота идёт без карточки «ПОЕХАЛИ!» — сразу видно вагонетку.
      MB.UI.showCinematic();
      MB.UI.showBossBar(false);
      MB.UI.setCrosshair(false);
      MB.UI.prompt('');
    } else {
      const vet = this.run && this.run.veteran && this.run.veteran.active
        ? this.run.veteran : null;
      MB.UI.showIntro(
        def,
        vet ? vet.index + 1 : this.bossIndex(id),
        vet ? vet.queue.length : MB.Rules.allIds().length,
        vet ? 'ВЕТЕРАН · ' + this.arena.name : this.arena.name
      );
    }
    // Музыка не прерывается при переходе к следующему боссу и в кат-сцене.
    MB.Audio.stopAll();
    MB.Audio.sfx('portal');
    MB.Audio.startMusic('fight');
    this.setState('intro');
    MB.Input.lock();
    MB.UI.prompt('');
  },

  // Кат-сцена Крота: скоростная поездка над пропастью, прыжок, взрывы, динамит, падение.
  updateCinematic(dt) {
    if (!this.cinematic) return;
    const c = this.cinematic;
    c.t += dt;
    const t = c.t;
    if (!c.setup) this.setupMoleCinematic();
    const railY = c.railY == null ? 12 : c.railY;
    const cartY = c.cartY == null ? railY + 0.3 : c.cartY;
    // Поездка идёт до момента падения: 119 единиц за 21.6 с (×3 к прежней скорости).
    const ride = Math.min(1, t / Math.max(1, c.fallAt));
    const cartZ = c.startCartZ + (c.endCartZ - c.startCartZ) * ride;
    const shakeX = Math.sin(t * 9) * 0.05;
    if (c.cartA) c.cartA.position.set(Math.sin(t * 1.6) * 0.15, cartY + shakeX, cartZ);
    if (c.cartB) c.cartB.position.set(-4.6 + Math.cos(t * 1.4) * 0.12, cartY + shakeX, cartZ - 6);

    const mole = this.boss ? this.boss.root : null;
    const caveX = c.caveX == null ? -11 : c.caveX;
    const caveZ = c.caveZ == null ? c.startCartZ - 16 : c.caveZ;
    if (mole) {
      if (t < c.jumpAt) {
        mole.setEnabled(false);
        c.moleHidden = true;
      } else if (t < c.jumpAt + 1.6) {
        if (c.moleHidden) {
          c.moleHidden = false;
          mole.setEnabled(true);
          mole.position.set(caveX, railY + 1.2, caveZ);
          MB.Effects.burst(new BABYLON.Vector3(caveX, railY + 1.2, caveZ), '#8a6a3a', 1.8);
          MB.Audio.sfx('jump');
        }
        const j = (t - c.jumpAt) / 1.6;
        mole.position.set(
          caveX + (-4.6 - caveX) * j,
          railY + 1.2 + ((cartY + 1.6) - (railY + 1.2)) * j + Math.sin(j * Math.PI) * 5.5,
          caveZ + (cartZ - 6 - caveZ) * j
        );
        mole.rotation.y = Math.PI;
      } else if (t < c.fallAt) {
        mole.setEnabled(true);
        mole.position.set(-4.6, cartY + 1.6 + Math.sin(t * 9) * 0.08, cartZ - 6);
        mole.rotation.y = Math.PI;
      } else {
        const f = Math.min(1, (t - c.fallAt) / Math.max(0.4, c.dur - c.fallAt));
        mole.position.set(-4.6, cartY + 1.6 - f * f * (railY + 26), cartZ - 6);
        mole.rotation.y = Math.PI + f * 2;
      }
    }

    const cam = this.camera;
    if (t < c.fallAt) {
      cam.position.set(Math.sin(t * 1.1) * 0.5, railY + 2.4 + Math.sin(t * 7) * 0.1, cartZ + 3.4);
      cam.setTarget(new BABYLON.Vector3(0, railY + 0.4, cartZ - 22));
    } else {
      const f = Math.min(1, (t - c.fallAt) / Math.max(0.4, c.dur - c.fallAt));
      cam.position.set(Math.sin(t * 2) * 0.3, railY + 2.4 - f * f * (railY + 30), cartZ + 3.4);
      cam.setTarget(new BABYLON.Vector3(-2, railY - f * 26, cartZ - 8));
      if (c.cartA) c.cartA.position.y = cartY - f * f * (railY + 26);
      if (c.cartB) c.cartB.position.y = cartY - f * f * (railY + 26);
      if (f > 0.85) MB.UI.setDarkness(0.6);
    }

    const cfg = MB.Config.boss.moleCinematic || {};
    const count = Math.max(1, cfg.explosions || 12);
    const step = (c.boomEnd - c.boomAt) / count;
    if (t >= c.boomAt && t <= c.boomEnd && t - c.lastBoom >= step) {
      c.lastBoom = t;
      c.explosions += 1;
      const side = c.explosions % 2 ? 1 : -1;
      const p = new BABYLON.Vector3(
        side * (2.2 + Math.random() * 6),
        railY - 0.4 + Math.random() * 3,
        cartZ - 5 - Math.random() * 12
      );
      MB.Effects.burst(p, '#ff7a3c', 1.6);
      MB.Effects.shake(0.6);
      MB.Audio.sfx('explosion');
      // Обломки ущелья падают в бездну.
      if (c.explosions % 3 === 0) {
        MB.Effects.spark(new BABYLON.Vector3(side * (4 + Math.random() * 6),
          railY + 2, cartZ - 8 - Math.random() * 10), '#8a6a3a', 6, 3);
      }
    }

    if (t >= c.throwAt && !c.dynDone) {
      if (!c.dynStarted) {
        c.dynStarted = true;
        c.dynFrom = new BABYLON.Vector3(-4.6, cartY + 2.2, cartZ - 6);
        c.dynTo = new BABYLON.Vector3(0, cartY + 0.1, cartZ - 3);
        if (c.dyn) {
          c.dyn.setEnabled(true);
          c.dyn.position.copyFrom(c.dynFrom);
        }
        MB.Audio.sfx('warn');
      }
      const j = Math.min(1, (t - c.throwAt) / 0.7);
      if (c.dyn) {
        c.dyn.position.set(
          c.dynFrom.x + (c.dynTo.x - c.dynFrom.x) * j,
          c.dynFrom.y + (c.dynTo.y - c.dynFrom.y) * j + Math.sin(j * Math.PI) * 3.2,
          c.dynFrom.z + (c.dynTo.z - c.dynFrom.z) * j
        );
      }
      if (j >= 1) {
        c.dynDone = true;
        if (c.dyn) c.dyn.setEnabled(false);
        MB.Effects.burst(c.dynTo, '#ff7a3c', 2.6);
        MB.Effects.shake(1.2);
        MB.Audio.sfx('explosion');
        MB.UI.toast('ДИНАМИТ РАЗРУШИЛ РЕЛЬСЫ!', 'bad');
      }
    }

    if (t >= c.dur) this.finishMoleCinematic();
  },

  beginFight() {
    this.cinematic = null;
    MB.Player.applyCamera();
    this.setState('fight');
    if (MB.FinalBlow) MB.FinalBlow.cancel();
    if (MB.Combo) MB.Combo.startFight();
    if (MB.Stream) {
      if (this.mp || this.streamChoice !== true) MB.Stream.stop();
      else MB.Stream.startFight();
    }
    if (MB.Titles) MB.Titles.renderHud(this.profile);
    if (MB.Pets) MB.Pets.renderHud(this.profile);
    if (MB.Artifacts) MB.Artifacts.startBattle();
    if (this.boss) this.boss.frozen = false;
    MB.Player.setMode('fight');
    MB.Input.setEnabled(true);
    MB.UI.show('hud');
    MB.UI.showBossBar(true);
    MB.UI.setCrosshair(true);
    MB.UI.prompt('');
    MB.Audio.startMusic('fight');
    if (!MB.Input.locked && !MB.Input.touchActive && !MB.Input.safeMode) {
      MB.UI.toast('Кликни по экрану, чтобы захватить мышь', 'info');
    } else if (MB.Input.safeMode && !this.safeModeHintShown) {
      this.safeModeHintShown = true;
      MB.UI.toast('Обзор: зажми ЛКМ и веди мышью (захват выключен)', 'info');
    }
    MB.UI.toast('БОЙ! ' + MB.Utils.formatMoney(MB.Config.reward) + ' на кону', 'bad');
  },

  update(dt) {
    if (this.abandoned) return;
    const focused = typeof document.hasFocus !== 'function' || document.hasFocus();
    if (!focused || document.hidden) {
      if (this.hasFocus) {
        this.hasFocus = false;
        MB.Input.hardRelease();
        MB.Audio.hardStop();
        if (this.state === 'fight') this.pauseGame();
      }
      return;
    }
    if (!this.hasFocus && this.state !== 'intro') {
      MB.Input.consumeMouse();
      MB.Input.endFrame();
      return;
    }
    MB.UI.update(dt);
    this.titleCheckT = (this.titleCheckT || 0) - dt;
    if (this.titleCheckT <= 0) {
      this.titleCheckT = 1;
      if (MB.Titles && this.profile) MB.Titles.check(this.profile);
      if (MB.Achievements && this.profile) MB.Achievements.check(this.profile);
    }
    if (MB.Winter && MB.Winter.active) MB.Winter.update(dt);
    if (MB.Input.pressedOnce('F8') && this.adminActive()) this.toggleWinter();
    if (MB.Multiplayer && MB.Multiplayer.active) MB.Multiplayer.tick(dt);
    if (MB.Properties) MB.Properties.update(dt);
    if (MB.Artifacts) MB.Artifacts.update(dt);
    if (this.state === 'fight' && MB.Artifacts) {
      if (MB.Input.pressedOnce('KeyZ')) MB.Artifacts.useSlot('weapon');
      if (MB.Input.pressedOnce('KeyX')) MB.Artifacts.useSlot('summon');
      if (MB.Input.pressedOnce('KeyC')) MB.Artifacts.useSlot('transform');
      if (MB.Input.pressedOnce('Digit4') || MB.Input.pressedOnce('Numpad4')) {
        MB.Artifacts.useSlot('army');
      }
    }
    if (MB.Gamepad) MB.Gamepad.update(dt);
    switch (this.state) {
      case 'intro':
        this.introTimer -= dt;
        if (this.boss) this.boss.update(dt, MB.Player);
        MB.Player.update(dt, false);
        this.updateCinematic(dt);
        MB.Effects.update(dt);
        MB.World.update(dt);
        if (this.introTimer <= 0) this.beginFight();
        break;
      case 'fight':
        this.updateFight(dt);
        break;
      case 'victory':
        this.victoryTimer -= dt;
        if (this.boss) this.boss.update(dt, MB.Player);
        MB.Player.update(dt, false);
        MB.Effects.update(dt);
        MB.World.update(dt);
        if (this.victoryTimer <= 0) this.proceedAfterVictory();
        break;
      case 'hub':
        this.updateHub(dt);
        break;
      case 'streamPrompt':
        MB.Effects.update(dt);
        MB.World.update(dt);
        break;
      case 'spectator':
        if (MB.Spectator) MB.Spectator.update(dt);
        break;
      case 'final':
      case 'menu':
        MB.Player.update(dt, false);
        MB.Effects.update(dt);
        MB.World.update(dt);
        break;
      case 'dead':
      case 'pause':
        MB.Effects.update(dt);
        break;
      default:
        break;
    }
    MB.Input.endFrame();
    this.updateDebug();
  },

  updateFight(realDt) {
    if (MB.Minigames && MB.Minigames.active) return;
    if (MB.FinalBlow) MB.FinalBlow.update(realDt);
    if (MB.Finisher && MB.Finisher.active) MB.Finisher.update(realDt);
    const dt = (MB.Finisher && MB.Finisher.active)
      ? realDt * (MB.Finisher.slowFactor || 0.3) : realDt;
    const qteActive = !!(MB.FinalBlow && MB.FinalBlow.active);
    if (MB.Pets && !qteActive) MB.Pets.update(dt);
    if (MB.Combo) MB.Combo.update(dt);
    if (MB.Stream) MB.Stream.update(dt);
    const scaled = qteActive ? dt * (MB.FinalBlow.slowFactor || 0.35) : dt;
    this.fightTime += dt;
    this.updateAllyRevive();
    MB.Player.update(scaled, !qteActive);
    if (this.boss) this.boss.update(scaled, MB.Player);
    MB.Allies.update(scaled, MB.Player, this.boss);
    MB.UI.setAllies(MB.Allies.list);
    MB.Effects.update(scaled);
    MB.World.update(scaled);
    this.updateFightInteractables(dt);
    this.updateArrows(scaled);
    this.refreshHud();
    this.updateWater();
    this.updateTrueSight();

    if (this.boss && this.boss.def.id === 'warden' && this.boss.alive) {
      const d = MB.Utils.dist2D(MB.Player.pos, this.boss.root.position);
      MB.UI.setDarkness(MB.Utils.clamp(0.78 - d / 26, 0, 0.78));
    } else {
      MB.UI.setDarkness(0);
    }
  },

  // Особые объекты арен: пушка и фейерверки, кнопка воды.
  updateFightInteractables(dt) {
    const list = (MB.World && MB.World.interactables) || [];
    if (!list.length || !this.boss || !this.boss.alive) return;
    let prompt = '';
    for (let i = 0; i < list.length; i += 1) {
      const it = list[i];
      if (MB.Utils.dist2D(MB.Player.pos, it) > it.radius) continue;
      if (it.type === 'firework') {
        const fw = (MB.World.fireworks || [])[it.index];
        if (!fw || !fw.alive) continue;
        prompt = 'E — ВЗЯТЬ ФЕЙЕРВЕРК';
        if (MB.Input.pressedOnce('KeyE')) {
          MB.Input.pressed.KeyE = false;
          fw.alive = false;
          if (fw.root) fw.root.setEnabled(false);
          MB.Player.fireworks += 1;
          MB.Audio.sfx('click');
          MB.UI.toast('ФЕЙЕРВЕРК +1 (всего ' + MB.Player.fireworks + ')', 'good');
        }
        break;
      }
      if (it.type === 'cannon') {
        const has = MB.Player.fireworks > 0;
        prompt = has
          ? 'E — ВЫСТРЕЛ ИЗ ПУШКИ (фейерверков: ' + MB.Player.fireworks + ')'
          : 'НУЖЕН ФЕЙЕРВЕРК — ПОДБЕРИ ЕГО';
        if (has && MB.Input.pressedOnce('KeyE')) {
          MB.Input.pressed.KeyE = false;
          MB.Player.fireworks -= 1;
          this.fireCannon();
        }
        break;
      }
      if (it.type === 'water-button') {
        prompt = 'E — ВЫЛИТЬ ВОДУ НА ИФРИТА';
        if (MB.Input.pressedOnce('KeyE')) {
          MB.Input.pressed.KeyE = false;
          this.pourWater();
        }
        break;
      }
    }
    // Дирижабль: если игрок потратил все фейерверки, через 8 секунд
    // на арене появляется новая партия.
    if (this.boss && this.boss.def.id === 'bandit_airship') {
      const fireworks = (MB.World && MB.World.fireworks) || [];
      const alive = fireworks.filter(function (fw) { return fw.alive; }).length;
      if (fireworks.length && alive === 0) {
        this.fireworkRespawnT += dt;
        if (this.fireworkRespawnT >= 8) {
          this.fireworkRespawnT = 0;
          fireworks.forEach(function (fw) {
            fw.alive = true;
            if (fw.root) fw.root.setEnabled(true);
          });
          MB.UI.toast('НОВАЯ ПАРТИЯ ФЕЙЕРВЕРКОВ!', 'good');
        }
      } else {
        this.fireworkRespawnT = 0;
      }
    }
    if (prompt) MB.UI.prompt(prompt);
  },

  fireCannon() {
    const boss = this.boss;
    if (!boss) return;
    MB.Audio.sfx('explosion');
    MB.Effects.shake(0.6);
    const from = new BABYLON.Vector3(0, 4.2, 22);
    const to = boss.root.position.clone();
    const mesh = MB.Models.projectile(this.scene, 'fire', '#ff9a3c');
    if (mesh) {
      mesh.position.copyFrom(from);
      BABYLON.Animation.CreateAndStartAnimation('cannonRocket', mesh, 'position',
        60, 30, from, to, BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT);
    }
    MB.Effects.burst(to, '#ff9a3c', 2);
    boss.takeDamage(1000, 'cannon', to);
    MB.UI.toast('ПОПАДАНИЕ! ДИРИЖАБЛЬ −1000 HP', 'good');
    setTimeout(function () {
      if (mesh && !mesh.isDisposed()) mesh.dispose();
    }, 800);
  },

  pourWater() {
    const boss = this.boss;
    if (!boss) return;
    MB.Effects.waterRing({ x: boss.root.position.x, z: boss.root.position.z },
      30, 1.6, '#4dc9ff');
    MB.Effects.shake(1.2);
    MB.Audio.sfx('explosion');
    MB.UI.toast('ВОДА! ИФРИТ ЗАТУШЕН!', 'good');
    if (boss.def.winCondition === 'water-button') {
      boss.hp = 0;
      boss.die();
    }
  },

  // Кат-сцена Крота: подсказки по фазам (тайминги берём из конфига).
  playMinecartIntro(def) {
    const self = this;
    const cfg = MB.Config.boss.moleCinematic || {};
    const jump = Math.round((cfg.jumpAt || 3.6) * 1000);
    const boom = Math.round((cfg.boomStart || 5.6) * 1000);
    const dyn = Math.round((cfg.throwAt || 20.6) * 1000);
    const fall = Math.round((cfg.fallAt || 21.6) * 1000);
    const cues = [
      { t: 400, text: 'ВАГОНЕТКА РАЗГОНЯЕТСЯ НАД ПРОПАСТЬЮ!', kind: 'warn' },
      { t: jump, text: 'ИЗ ТОННЕЛЯ ВЫПРЫГИВАЕТ КРОТ!', kind: 'bad' },
      { t: boom, text: 'КРОТ ВЗРЫВАЕТ ВСЁ ВОКРУГ!', kind: 'warn' },
      { t: dyn, text: 'ДИНАМИТ НА РЕЛЬСЫ!', kind: 'bad' },
      { t: fall, text: 'РЕЛЬСЫ РУШАТСЯ — ПАДАЕМ В БЕЗДНУ!', kind: 'bad' }
    ];
    cues.forEach(function (cue) {
      setTimeout(function () {
        if (self.state !== 'intro' || self.currentBossId !== def.id || !self.cinematic) return;
        MB.UI.toast(cue.text, cue.kind);
      }, cue.t);
    });
  },

  setupMoleCinematic() {
    const c = this.cinematic;
    if (!c || c.setup) return;
    c.setup = true;
    const cfg = MB.Config.boss.moleCinematic || {};
    const chasm = cfg.chasm || { railY: 12, depth: 40, halfWidth: 13 };
    const railY = chasm.railY;
    const depth = chasm.depth;
    const halfW = chasm.halfWidth;
    const scene = this.scene;
    const world = MB.World || {};
    c.railY = railY;
    c.cartY = railY + 0.3;

    // Собственная колея высоко над бездной: арена остаётся внизу, под нами пропасть.
    const root = new BABYLON.TransformNode('moleChasm', scene);
    c.chasmRoot = root;
    const startZ = Math.max(c.startCartZ, c.endCartZ) + 26;
    const endZ = Math.min(c.startCartZ, c.endCartZ) - 28;
    const len = Math.abs(startZ - endZ);
    const midZ = (startZ + endZ) / 2;

    // Чёрная бездна на месте пола, стены ущелья и дно.
    MB.Models.box(scene, 'chasmVoid', halfW * 2 + 6, 0.6, len,
      '#04060a', root, 0, 0.15, midZ);
    MB.Models.box(scene, 'chasmWallL', 3.2, depth, len,
      '#140d07', root, -halfW, railY - depth / 2 + 1.5, midZ);
    MB.Models.box(scene, 'chasmWallR', 3.2, depth, len,
      '#140d07', root, halfW, railY - depth / 2 + 1.5, midZ);
    MB.Models.box(scene, 'chasmRimL', 7, 1.4, len,
      '#241708', root, -halfW - 1.8, railY + 0.5, midZ);
    MB.Models.box(scene, 'chasmRimR', 7, 1.4, len,
      '#241708', root, halfW + 1.8, railY + 0.5, midZ);
    MB.Models.box(scene, 'chasmFloor', halfW * 2, 1, len,
      '#080604', root, 0, railY - depth - 1, midZ);

    // Рельсы, шпалы и опоры над пропастью.
    [-1.25, 1.25].forEach(function (x, i) {
      MB.Models.box(scene, 'cineRail' + i, 0.24, 0.3, len,
        '#9aa7b8', root, x, railY + 0.12, midZ);
    });
    for (let z = startZ; z > endZ; z -= 3.2) {
      MB.Models.box(scene, 'cineSleeper', 3.8, 0.26, 0.7,
        '#5a4326', root, 0, railY - 0.12, z);
    }
    for (let z = startZ; z > endZ; z -= 16) {
      MB.Models.box(scene, 'cineBeamL', 0.4, 1.4, 0.4, '#3a2a18', root, -1.5, railY - 0.9, z);
      MB.Models.box(scene, 'cineBeamR', 0.4, 1.4, 0.4, '#3a2a18', root, 1.5, railY - 0.9, z);
    }

    // Боковой тоннель в стене, откуда выпрыгивает Крот.
    c.caveX = -halfW + 2.4;
    c.caveZ = c.startCartZ - 16;
    const cave = new BABYLON.TransformNode('cineCave', scene);
    cave.parent = root;
    cave.position.set(-halfW + 1.2, railY - 1.4, c.caveZ);
    MB.Models.box(scene, 'cineCaveL', 1.2, 7.4, 9.4, '#1a1109', cave, 0, 3.6, 0);
    MB.Models.box(scene, 'cineCaveR', 1.2, 7.4, 9.4, '#1a1109', cave, 5.6, 3.6, 0);
    MB.Models.box(scene, 'cineCaveTop', 6.8, 1.2, 9.4, '#241708', cave, 2.8, 6.9, 0);
    MB.Models.box(scene, 'cineCaveGlow', 4.6, 0.32, 0.32, '#ff7a3c', cave,
      2.8, 0.3, 4.8, { glow: '#ff7a3c' });
    c.cineCave = cave;

    // Пещера на дне арены больше не нужна.
    if (world.caveMouth) {
      c.oldCave = world.caveMouth;
      world.caveMouth.setEnabled(false);
    }

    c.cartA = world.minecart || null;
    c.cartB = world.minecart2 || null;
    c.cartBase = c.cartA ? c.cartA.position.clone() : new BABYLON.Vector3(0, 0.95, 14);
    c.cart2Base = c.cartB ? c.cartB.position.clone() : new BABYLON.Vector3(-4.6, 0.95, 6);
    if (c.cartA) {
      c.cartA.position.set(0, c.cartY, c.startCartZ);
      c.cartA.setEnabled(true);
    }
    if (c.cartB) {
      c.cartB.position.set(-4.6, c.cartY, c.startCartZ - 6);
      c.cartB.setEnabled(true);
    }
    if (this.boss) this.boss.root.setEnabled(false);
    c.moleHidden = true;
    c.dyn = MB.Models.box(scene, 'moleCinematicDyn', 0.6, 0.6, 0.6,
      '#c8342a', null, 0, 0, 0);
    c.dyn.setEnabled(false);
  },

  finishMoleCinematic() {
    const c = this.cinematic;
    this.cinematic = null;
    if (c) {
      if (c.cartA && c.cartBase) c.cartA.position.copyFrom(c.cartBase);
      if (c.cartB && c.cart2Base) c.cartB.position.copyFrom(c.cart2Base);
      if (c.dyn && !c.dyn.isDisposed()) c.dyn.dispose();
      if (c.oldCave && !c.oldCave.isDisposed()) c.oldCave.setEnabled(true);
      if (c.chasmRoot && !c.chasmRoot.isDisposed()) c.chasmRoot.dispose(false, false);
    }
    const boss = this.boss;
    if (boss) {
      boss.root.setEnabled(true);
      const hx = boss.homeX == null ? 0 : boss.homeX;
      const hz = boss.homeZ == null ? -8 : boss.homeZ;
      boss.root.position.set(hx, 0, hz);
      boss.root.rotation.y = 0;
      boss.frozen = false;
    }
    MB.UI.setDarkness(0);
    MB.Player.applyCamera();
    // Бой начнёт основной цикл, когда introTimer дойдёт до нуля.
    this.introTimer = 0;
  },

  refreshHud() {
    if (!this.run) return;
    if (MB.Touch && MB.Touch.refresh) MB.Touch.refresh();
    MB.UI.setHearts(MB.Player.hp, MB.Player.maxHp);
    MB.UI.setPotions(MB.Player.potions);
    MB.UI.setWeapon(MB.Player.weapon);
    MB.UI.setGear(MB.Player.activeSword ? MB.Player.activeSword() : MB.Player.swordItem, MB.Player.armorItem, MB.Player.quiverItem, MB.Player.robotItem);
    MB.UI.setUltimate(MB.Player.activeSword ? MB.Player.activeSword() : MB.Player.swordItem, MB.Player.ultCd);
    MB.UI.setGuard(MB.Player.ignoreHits);
    MB.UI.setBurn(MB.Player.burnT);
    MB.UI.setCooldowns(MB.Player.dashCd, MB.Player.bowCd);
    MB.UI.setAttempts(this.run.attempts);
    MB.UI.setMoney(this.run.money);
    MB.UI.setTimer(this.fightTime);
    MB.UI.setOxygen(MB.Player.oxygen, MB.Player.oxygenMax, MB.Player.inWater);
    if (this.boss) MB.UI.setBossBar(this.boss.def, this.boss.hp, this.boss.maxHp, this.boss.phase);
  },

  // Класс «Орёл»: маркер босса сквозь туман и чернила.
  updateTrueSight() {
    if (!MB.UI || !MB.UI.setTrueSight) return;
    const p = MB.Player;
    const boss = this.boss;
    const visibility = MB.World && MB.World.visibility != null ? MB.World.visibility : 1;
    const dim = visibility < 0.6 || (p && (p.blindT || 0) > 0);
    const on = !!(p && p.trueSight && boss && boss.alive && dim);
    if (!on) {
      MB.UI.setTrueSight(null);
      return;
    }
    const pos = boss.root.position;
    MB.UI.setTrueSight({
      x: pos.x,
      y: pos.y + Math.max(2, (boss.height || 6) * 0.6),
      z: pos.z,
      name: boss.def.name,
      dist: Math.round(MB.Utils.dist2D(p.pos, pos))
    });
  },

  // Подводный туман, синий оверлей и полоса кислорода.
  updateAllyRevive() {
    const downed = MB.Allies.nearestDowned(MB.Player.pos, 4.5);
    if (!downed) {
      MB.UI.prompt('');
      return;
    }
    const enough = this.run && this.run.money >= MB.Allies.reviveCost;
    MB.UI.prompt(enough
      ? 'E — ВОСКРЕСИТЬ ' + downed.name + ' ЗА $10 000'
      : 'НУЖНО $10 000, ЧТОБЫ ВОСКРЕСИТЬ ' + downed.name);
    if (MB.Input.pressedOnce('KeyE')) {
      MB.Input.pressed.KeyE = false;
      if (!enough) {
        MB.UI.toast('Не хватает $10 000 на воскрешение', 'bad');
        return;
      }
      const result = MB.Allies.revive(downed, this.run);
      if (result.ok) MB.UI.setMoney(this.run.money, true);
    }
  },

  updateWater() {
    const inWater = !!(this.arena && this.arena.island && MB.Player.inWater);
    const underwater = !!(this.arena && this.arena.island && MB.Player.underwater);
    MB.World.setUnderwater(underwater);
    MB.UI.setUnderwater(underwater);
    MB.UI.setOxygen(MB.Player.oxygen, MB.Player.oxygenMax, inWater);
    MB.UI.setWaterHint(inWater, underwater);
  },

  updateArrows(dt) {
    const boss = this.boss;
    const half = this.arena ? (this.arena.half || 500) : 40;
    const arrowFloor = this.arena && this.arena.island
      ? MB.World.seabedY + 0.2 : 0.05;
    for (let i = this.arrows.length - 1; i >= 0; i -= 1) {
      const a = this.arrows[i];
      a.life -= dt;
      a.vel.y -= 2.2 * dt;
      a.mesh.position.x += a.vel.x * dt;
      a.mesh.position.y += a.vel.y * dt;
      a.mesh.position.z += a.vel.z * dt;
      a.mesh.rotation.y = Math.atan2(a.vel.x, a.vel.z);
      a.mesh.rotation.x = -Math.atan2(a.vel.y, Math.hypot(a.vel.x, a.vel.z));

      let remove = a.life <= 0 || a.mesh.position.y < arrowFloor ||
        Math.abs(a.mesh.position.x) > half + 2 ||
        Math.abs(a.mesh.position.z) > half + 2;

      if (!remove && MB.Cameos && MB.Cameos.hitArrow(a.mesh.position)) {
        remove = true;
      }

      if (!remove && boss && boss.alive) {
        const center = new BABYLON.Vector3(
          boss.root.position.x,
          boss.root.position.y + boss.height * 0.5,
          boss.root.position.z
        );
        const hitPart = boss.tryHitPart &&
          boss.tryHitPart(a.mesh.position, 'arrow', a.damage);
        if (hitPart) {
          MB.Effects.spark(a.mesh.position, '#d8f4ff', 6, 4);
          MB.Audio.sfx('hit');
          remove = true;
        } else if (BABYLON.Vector3.Distance(a.mesh.position, center) < boss.radius + 0.7) {
          // Рунный голем/упавшие глаза: пока живы части, которые принимают
          // только стрелы, не глотаем стрелу о «корпус» — даём ей долететь.
          const waitingParts = boss.hasAliveArrowParts && boss.hasAliveArrowParts();
          if (!waitingParts) {
            const dealt = boss.takeDamage(a.damage, a.effect === 'fire' ? 'fire-arrow' : 'arrow',
              a.mesh.position.clone());
            if (MB.Pets) {
              MB.Pets.onHitBoss();
              MB.Pets.onDealDamage(dealt);
            }
            if (a.effect === 'fire' && boss.applyBurn) boss.applyBurn(4, a.burn || 4);
            MB.Effects.spark(a.mesh.position, '#d8f4ff', 6, 4);
            MB.Audio.sfx('hit');
            remove = true;
          }
        } else if (boss.tryHitCrystal(a.mesh.position, 0.4, a.damage)) {
          remove = true;
        } else if (boss.tryHitMinion(a.mesh.position, 0.4, a.damage, 'arrow')) {
          remove = true;
        }
      }

      if (remove) {
        if (a.mesh.position.y < 0.6) MB.Effects.spark(a.mesh.position, '#d8d2c0', 3, 2);
        a.mesh.dispose();
        this.arrows.splice(i, 1);
      }
    }
  },

  updateDebug() {
    if (!this.debug) return;
    if (this.frameCount % 10 !== 0) return;
    const lines = [
      'FPS: ' + Math.round(this.fps) + '  STATE: ' + this.state,
      'MONEY: ' + (this.run ? this.run.money : 0) + '  ATTEMPTS: ' + (this.run ? this.run.attempts : 0),
      'PLAYER: ' + MB.Player.pos.x.toFixed(1) + ', ' + MB.Player.pos.z.toFixed(1) +
        '  HP: ' + Math.round(MB.Player.hp),
      this.boss
        ? 'BOSS: ' + this.boss.def.id + ' ' + Math.round(this.boss.hp) + '/' + this.boss.maxHp +
          ' PHASE ' + this.boss.phase
        : 'BOSS: —',
      'DEV: ' + (this.dev ? 'ON' : 'OFF') + (this.godMode ? '  GOD' : '')
    ];
    MB.UI.setDebug(lines.join('\n'));
  },

  onMelee(attack) {
    if (this.state !== 'fight' || !this.boss || !this.boss.alive) return;
    if (MB.Quests) MB.Quests.track('melee', 1);
    if (MB.Titles) MB.Titles.trackClick(this.profile, 1);
    if (MB.Stream) MB.Stream.event('attack');
    const boss = this.boss;
    const origin = MB.Player.pos;
    const dx = boss.root.position.x - origin.x;
    const dz = boss.root.position.z - origin.z;
    const dist = Math.hypot(dx, dz);
    const angTo = Math.atan2(dx, dz);
    const angDir = Math.atan2(attack.dir.x, attack.dir.z);
    const inArc = Math.abs(MB.Utils.angleDiff(angTo, angDir)) <= attack.arc / 2;
    const vertical = Math.abs(
      (boss.root.position.y + boss.height * 0.5) - (origin.y + 1.1)
    ) < boss.height * 0.8 + 1.2;

    let hit = false;
    // Стрельба по рунам/глазам/динамиту: части проверяются раньше корпуса.
    if (boss.tryHitPart) {
      const reach = Math.min(dist, attack.range);
      const partPoint = new BABYLON.Vector3(
        origin.x + attack.dir.x * reach,
        origin.y + 1.1,
        origin.z + attack.dir.z * reach
      );
      if (boss.tryHitPart(partPoint, 'melee', attack.damage)) hit = true;
    }
    if (dist <= attack.range + boss.radius && inArc && vertical) {
      const px = origin.x + attack.dir.x * Math.min(dist, attack.range);
      const pz = origin.z + attack.dir.z * Math.min(dist, attack.range);
      const weapon = MB.Player.activeSword ? MB.Player.activeSword() : MB.Player.swordItem;
      const hitKind = weapon && weapon.effect === 'fire' ? 'fire-melee' : 'melee';
      const dealt = boss.takeDamage(attack.damage, hitKind, new BABYLON.Vector3(px, origin.y + 1.1, pz));
      if (MB.Pets) {
        MB.Pets.onHitBoss();
        MB.Pets.onDealDamage(dealt);
      }
      if (weapon && boss.alive) {
        if (weapon.effect === 'fire') boss.applyBurn(4, 4);
        else if (weapon.effect === 'lifesteal') {
          MB.Player.heal(Math.round(dealt * (weapon.lifesteal || 0.3)));
        } else if (weapon.effect === 'mutation') {
          if (Math.random() < 0.5) boss.applyBurn(4, 4);
          else MB.Player.heal(Math.round(dealt * 0.2));
        }
      }
      MB.Effects.spark(new BABYLON.Vector3(px, origin.y + 1.1, pz), '#ffe36a', 9, 4);
      MB.Effects.shake(0.28);
      MB.Audio.sfx('hit');
      hit = true;
    }

    for (let i = 0; i < boss.crystals.length; i += 1) {
      const c = boss.crystals[i];
      if (!c.alive) continue;
      const cdx = c.root.position.x - origin.x;
      const cdz = c.root.position.z - origin.z;
      if (Math.hypot(cdx, cdz) <= attack.range + 1.2 &&
        Math.abs(MB.Utils.angleDiff(Math.atan2(cdx, cdz), angDir)) <= attack.arc / 2) {
        if (boss.tryHitCrystal(
          new BABYLON.Vector3(c.root.position.x, 1.6, c.root.position.z), 0.2, attack.damage
        )) hit = true;
      }
    }

    boss.damageMinions(origin, attack.range, attack.damage);

    if (!hit && boss.minions.length > 0) {
      MB.Audio.sfx('swing');
    }
  },

  onUltimate(ult) {
    if (this.state !== 'fight' || !this.boss || !this.boss.alive) return;
    const attack = {
      damage: ult.damage,
      range: ult.range,
      arc: ult.arc,
      origin: ult.origin,
      dir: ult.dir,
      ultimate: true
    };
    if (ult.type === 'five') {
      for (let i = 0; i < 5; i += 1) {
        this.onMelee({
          damage: Math.max(1, Math.round(ult.damage * 0.4)),
          range: ult.range, arc: ult.arc,
          origin: ult.origin, dir: ult.dir, ultimate: true
        });
      }
    } else if (ult.type === 'pull') {
      const dx = MB.Player.pos.x - this.boss.root.position.x;
      const dz = MB.Player.pos.z - this.boss.root.position.z;
      const len = Math.hypot(dx, dz) || 1;
      this.boss.root.position.x += (dx / len) * Math.min(9, len);
      this.boss.root.position.z += (dz / len) * Math.min(9, len);
      this.onMelee(attack);
      MB.Effects.beam(
        new BABYLON.Vector3(this.boss.root.position.x, 2, this.boss.root.position.z),
        new BABYLON.Vector3(MB.Player.pos.x, 1.2, MB.Player.pos.z),
        '#7aff9a', 0.3
      );
    } else if (ult.type === 'leap') {
      const dx = this.boss.root.position.x - MB.Player.pos.x;
      const dz = this.boss.root.position.z - MB.Player.pos.z;
      const len = Math.hypot(dx, dz) || 1;
      MB.Player.pos.x = this.boss.root.position.x - (dx / len) * 4;
      MB.Player.pos.z = this.boss.root.position.z - (dz / len) * 4;
      MB.Player.pos.y = Math.max(0.1, this.boss.root.position.y + 1);
      MB.Player.applyCamera();
      this.onMelee(attack);
    } else {
      this.onMelee(attack);
    }
    MB.Effects.shake(0.9);
    MB.Effects.burst(
      new BABYLON.Vector3(this.boss.root.position.x, this.boss.root.position.y + 1, this.boss.root.position.z),
      ult.color, 1.8
    );
    MB.UI.toast(ult.name + ': ' + ult.damage + ' урона', 'good');
  },

  onLaser(laser) {
    if (this.state !== 'fight' || !this.boss || !this.boss.alive || !laser) return;
    const boss = this.boss;
    const origin = laser.origin;
    const toBoss = new BABYLON.Vector3(
      boss.root.position.x - origin.x,
      boss.root.position.y + 1.5 - origin.y,
      boss.root.position.z - origin.z
    );
    const dist = toBoss.length();
    if (dist > 48) return;
    toBoss.normalize();
    if (BABYLON.Vector3.Dot(toBoss, laser.dir) < 0.94) return;
    boss.takeDamage(laser.damage, 'laser', new BABYLON.Vector3(
      boss.root.position.x, boss.root.position.y + 1.5, boss.root.position.z
    ));
    MB.Effects.spark(new BABYLON.Vector3(
      boss.root.position.x, boss.root.position.y + 1.5, boss.root.position.z
    ), laser.color || '#8ef0ff', 18, 8);
    MB.UI.toast('ЛАЗЕР: ' + laser.damage + ' урона', 'good');
  },

  onBalloon(robot) {
    if (this.state !== 'fight') return false;
    const cost = robot && robot.balloonCost ? robot.balloonCost : 10000;
    if (this.run.money < cost) {
      MB.UI.toast('Нужно $' + cost.toLocaleString('ru-RU') + ' для баллона', 'bad');
      return false;
    }
    this.run.money -= cost;
    MB.UI.setMoney(this.run);
    MB.Player.refillRobot();
    MB.UI.toast('Баллон куплен за $' + cost.toLocaleString('ru-RU'), 'good');
    return true;
  },

  onShoot(shot) {
    if (this.state !== 'fight' && this.state !== 'hub') return;
    if (this.state === 'fight' && MB.Quests) MB.Quests.track('arrow', 1);
    if (this.state === 'fight' && MB.Titles) MB.Titles.trackClick(this.profile, 1);
    if (this.state === 'fight' && MB.Stream) MB.Stream.event('attack');
    const self = this;
    const spawn = function (origin, dir, speed, damage, life, kind, effect, burn) {
      const mesh = MB.Models.projectile(self.scene, kind || 'arrow', '#d8f2ff');
      mesh.position.copyFrom(origin);
      self.arrows.push({
        mesh: mesh,
        vel: dir.scale(speed),
        damage: damage,
        life: life,
        effect: effect || null,
        burn: burn || 0
      });
    };
    const base = shot.dir.clone().normalize();
    const rotate = function (spread) {
      return new BABYLON.Vector3(
        base.x * Math.cos(spread) + base.z * Math.sin(spread),
        base.y,
        -base.x * Math.sin(spread) + base.z * Math.cos(spread)
      ).normalize();
    };
    const mode = shot.mode || 'bow';
    const cfg = MB.Config.player;

    if (mode === 'minigun') {
      const mg = cfg.minigun || { spread: 0.03, life: 1.6 };
      spawn(shot.origin, rotate(MB.Utils.rand(-1, 1) * mg.spread),
        shot.speed, shot.damage, mg.life, 'bullet', null, 0);
      MB.Effects.spark(shot.origin, '#ffe36a', 2, 1);
      return;
    }

    if (mode === 'shotgun') {
      const sg = cfg.shotgun || { pellets: 7, pelletMul: 0.45, spread: 0.14, life: 0.55 };
      const pellets = Math.max(1, sg.pellets || 7);
      const damage = Math.max(1, Math.round(shot.damage * (sg.pelletMul || 0.45)));
      for (let i = 0; i < pellets; i += 1) {
        const spread = (i - (pellets - 1) / 2) * sg.spread;
        spawn(shot.origin, rotate(spread), shot.speed, damage, sg.life, 'bullet', null, 0);
      }
      MB.Effects.spark(shot.origin, '#ff9a3c', 8, 3);
      return;
    }

    const quiver = shot.quiver || null;
    const extra = Math.max(0, MB.Player.extraArrows || 0);
    const count = (quiver ? Math.max(1, quiver.shots || 1) : 1) + extra;
    const kind = quiver && quiver.arrowKind ? quiver.arrowKind : 'arrow';
    for (let i = 0; i < count; i += 1) {
      const spread = (i - (count - 1) / 2) * 0.10;
      spawn(shot.origin, rotate(spread), shot.speed, shot.damage, 2.5, kind,
        quiver ? quiver.effect : null, quiver ? quiver.burn : 0);
    }
    MB.Effects.spark(shot.origin, kind === 'lightning' ? '#dfe8ff' : '#d8f4ff', 4, 2);
  },

  teamRareDropMultiplier() {
    return MB.Team ? MB.Team.rareDropMultiplier(this.profile) : 1;
  },

  rollBossDrop(bossId, force, forcedItem) {
    const def = (MB.Data.bossDrops || {})[bossId];
    if (!def || !def.item) return null;
    const roll = Math.random();
    const chance = Math.min(1, (def.chance || 0) * this.teamRareDropMultiplier());
    if (!force && roll >= chance) return null;
    const item = forcedItem || def.item;
    const duplicate = MB.Items.owned(this.profile, item.id);
    const granted = MB.Items.grant(this.profile, item, false);
    if (granted) granted.duplicate = duplicate;
    this.persistProfile();
    MB.UI.setProfile(this.profile);
    return granted;
  },

  rollBossDrops(bossId, forcedItemId) {
    const generated = (MB.Data.bossLoot || {})[bossId];
    if (generated && generated.pool && generated.pool.length) {
      let chosen = null;
      if (forcedItemId) {
        const forced = MB.Items.byId(forcedItemId);
        if (forced) chosen = { item: forced, weight: 1 };
      }
      if (!chosen) {
        const rareMul = this.teamRareDropMultiplier();
        const weightOf = function (entry) {
          const base = Math.max(0.0001, entry.weight || 1);
          return base * (MB.Team && MB.Team.isRare(entry.item) ? rareMul : 1);
        };
        const total = generated.pool.reduce(function (sum, entry) {
          return sum + weightOf(entry);
        }, 0);
        let roll = Math.random() * total;
        for (let i = 0; i < generated.pool.length; i += 1) {
          roll -= weightOf(generated.pool[i]);
          if (roll < 0) { chosen = generated.pool[i]; break; }
        }
        if (!chosen) chosen = generated.pool[generated.pool.length - 1];
      }
      const item = chosen && chosen.item;
      if (!item) return [];
      const duplicate = MB.Items.owned(this.profile, item.id);
      const granted = MB.Items.grant(this.profile, item, false);
      if (!granted) return [];
      granted.duplicate = duplicate;
      this.persistProfile();
      MB.UI.setProfile(this.profile);
      return [granted];
    }

    const table = (MB.Data.dropTables || {})[bossId];
    if (!table || !table.length) {
      const legacy = this.rollBossDrop(bossId, false);
      return legacy ? [legacy] : [];
    }

    const pool = table.filter(function (entry) {
      return entry && MB.Items.byId(entry.itemId);
    });
    if (!pool.length) return [];

    let chosen = null;
    if (forcedItemId) {
      chosen = pool.filter(function (entry) { return entry.itemId === forcedItemId; })[0] || null;
    }
    if (!chosen) {
      const rareMul = this.teamRareDropMultiplier();
      const weightOf = function (entry) {
        const item = MB.Items.byId(entry.itemId);
        const base = Math.max(0.0001, entry.weight || entry.chance || 1);
        return base * (MB.Team && MB.Team.isRare(item) ? rareMul : 1);
      };
      const total = pool.reduce(function (sum, entry) {
        return sum + weightOf(entry);
      }, 0);
      let roll = Math.random() * total;
      for (let i = 0; i < pool.length; i += 1) {
        roll -= weightOf(pool[i]);
        if (roll < 0) { chosen = pool[i]; break; }
      }
      if (!chosen) chosen = pool[pool.length - 1];
    }

    const item = MB.Items.byId(chosen.itemId);
    if (!item) return [];
    const duplicate = MB.Items.owned(this.profile, item.id);
    const granted = MB.Items.grant(this.profile, item, false);
    if (!granted) return [];
    granted.duplicate = duplicate;
    this.persistProfile();
    MB.UI.setProfile(this.profile);
    return [granted];
  },

  // Накопительный прогресс профиля: убийства, безупречные бои, этажи.
  recordProgress(bossId) {
    if (!MB.Classes || !this.profile) return;
    const floor = (this.run && this.run.floor) || 1;
    MB.Classes.recordBoss(this.profile, {
      bossId: bossId,
      flawless: this.flawless,
      floor: floor,
      floorCleared: MB.Rules.floorCleared(this.run, floor)
    });
    MB.Classes.check(this.profile);
    this.persistProfile();
    MB.UI.setProfile(this.profile);
  },

  onBossDeath(boss) {
    if (this.state !== 'fight') return;
    if (this.mp) {
      this.onMpBossDeath(boss);
      return;
    }
    this.setState('victory');
    this.victoryTimer = 8;
    MB.Input.setEnabled(false);
    MB.Input.setLook(false);
    MB.Input.unlock();
    MB.Player.setMode('none');
    MB.UI.setCrosshair(false);
    MB.UI.showBossBar(false);
    MB.UI.setDarkness(0);
    MB.UI.prompt('');

    const nyDef = MB.NewYear && MB.NewYear.def ? MB.NewYear.def(boss.def.id) : null;
    const result = MB.Rules.award(this.run, boss.def.id, {
      flawless: this.flawless,
      reward: nyDef ? nyDef.reward : null
    });
    if (this.finalBlowBonus > 1 && result.amount > 0) {
      const extra = Math.round(result.amount * (this.finalBlowBonus - 1));
      this.run.money += extra;
      result.amount += extra;
      MB.UI.toast('ФИНАЛЬНЫЙ УДАР: НАГРАДА ×' + this.finalBlowBonus +
        ' (+' + MB.Utils.formatMoney(extra) + ')', 'good');
    }
    this.finalBlowBonus = 1;
    this.recordProgress(boss.def.id);
    if (MB.Titles) {
      MB.Titles.onBossKill(this.profile, {
        secret: (MB.Data.secret || []).indexOf(boss.def.id) >= 0,
        flawless: this.flawless,
        time: this.fightTime
      });
    }
    if (MB.Pets) MB.Pets.bossKilled(this);
    if (MB.Quests) {
      MB.Quests.track('boss', 1);
      if (this.flawless) MB.Quests.track('flawless', 1);
    }
    if (MB.Secrets) MB.Secrets.clearCurse(this.run);
    if (MB.Artifacts) MB.Artifacts.bossKilled(this);
    if (nyDef) {
      if (MB.NewYear) MB.NewYear.markKilled(this.profile, nyDef.id);
      if (nyDef.itemId && MB.Artifacts) {
        const nyItem = MB.Artifacts.itemById(nyDef.itemId);
        if (nyItem) {
          const grant = MB.Artifacts.grant(this.profile, nyItem);
          if (grant) {
            MB.UI.toast('ТРОФЕЙ: ' + nyItem.name.toUpperCase() +
              (grant.duplicate ? ' · ПОВТОРКА' : ''), 'good');
          }
        }
      }
      if (nyDef.id === 'ny_beast_frost') {
        MB.UI.toast('ТИТУЛ «ПОКОРИТЕЛЬ НГ» И ЗИМНИЙ СКИН ПОЛУЧЕНЫ!', 'good');
      }
      this.persistProfile();
    }
    if (MB.Achievements) {
      MB.Achievements.onBossKill({
        ny: !!boss.def.ny,
        noPotions: !this.potionsUsedThisFight,
        time: this.fightTime,
        damageBy: boss.damageBy || null
      });
    }
    MB.Effects.shake(0.9);
    MB.Effects.burst(boss.root.position, boss.def.accent, 2);
    MB.UI.moneyRain();
    // Трек продолжается через экран победы в следующего босса.
    MB.Audio.stopAll();
    MB.Audio.sfx('victory');

    const drops = this.rollBossDrops(boss.def.id);
    drops.forEach((drop) => {
      MB.UI.toast('ДРОП: ' + drop.item.name.toUpperCase() + ' (' + drop.item.rarityName + ')' +
        (drop.duplicate ? ' · ПОВТОРКА' : ''), 'good');
    });
    const drop = drops.length ? drops[0] : null;
    MB.UI.showVictory({
      title: boss.def.army ? 'АРМИЯ ДЁРНА РАЗБИТА'
        : (boss.def.final || boss.def.id === 'contract_keeper' ? 'ФИНАЛЬНЫЙ БОСС ПОВЕРЖЕН' : 'БОСС ПОВЕРЖЕН'),
      amount: result.amount,
      total: this.run.money,
      flawless: this.flawless,
      drop: drop ? drop.item : null,
      drops: drops.map(function (entry) { return entry.item; }),
      note: this.flawless ? 'Безупречный бой!' : 'Босс пал. Деньги на кону.'
    });
    MB.UI.setAttempts(this.run.attempts);
    MB.UI.setMoney(this.run.money, false);
    if (MB.Minigames && MB.Minigames.maybeAfterBoss) MB.Minigames.maybeAfterBoss();
    if (MB.Stream) MB.Stream.end('victory');
    if (MB.Combo) MB.Combo.reset();
  },

  proceedAfterVictory() {
    if (this.state !== 'victory') return;
    const vet = this.run && this.run.veteran;
    if (vet && vet.active) {
      vet.index += 1;
      if (vet.index < vet.queue.length) {
        // Между боями ветеран получает полное здоровье и полный пояс зелий.
        this.startBoss(vet.queue[vet.index]);
        return;
      }
      this.finishVeteran();
      return;
    }
    const story = MB.Data.story || [];
    for (let i = 0; i < story.length; i += 1) {
      if (this.run.cleared.indexOf(story[i]) < 0) {
        this.startBoss(story[i]);
        return;
      }
    }
    // Все этажи открыты с самого старта: после боя просто возвращаемся в хаб.
    if (MB.Rules.allCleared(this.run)) {
      this.finalAllClear();
    } else {
      this.enterHub();
    }
  },

  // Режим ветерана: только 4 этаж, все боссы этажа подряд.
  startVeteran() {
    if (this.state !== 'hub') return;
    if (!this.run) return;
    if ((this.run.floor || 1) !== 4) {
      MB.UI.toast('РЕЖИМ ВЕТЕРАНА ОТКРЫВАЕТСЯ НА ЧЕТВЁРТОМ ЭТАЖЕ', 'warn');
      return;
    }
    const queue = MB.Rules.veteranQueue();
    if (!queue.length) {
      MB.UI.toast('ОЧЕРЕДЬ ВЕТЕРАНА ПУСТА', 'warn');
      return;
    }
    this.run.veteran = { active: true, queue: queue, index: 0 };
    MB.Audio.sfx('portal');
    MB.UI.toast('РЕЖИМ ВЕТЕРАНА: ' + queue.length + ' БОССОВ ПОДРЯД', 'bad');
    this.startBoss(queue[0]);
  },

  finishVeteran() {
    if (this.run) this.run.veteran = null;
    if (MB.Classes && this.profile) {
      MB.Classes.markVeteranCleared(this.profile);
      MB.Classes.check(this.profile);
      this.persistProfile();
      MB.UI.setProfile(this.profile);
    }
    MB.UI.toast('РЕЖИМ ВЕТЕРАНА ПРОЙДЕН!', 'good');
    MB.Audio.sfx('victory');
    this.enterHub();
  },

  // Щиток этажей в железной коробке.
  openElevator() {
    if (this.state !== 'hub') return;
    this.elevatorOpen = true;
    MB.UI.showElevator(MB.Data.floors || [], MB.World.hubFloor || 1);
    if (MB.Touch && MB.Touch.setScreen) MB.Touch.setScreen(null);
    MB.Input.setEnabled(false);
    MB.Input.setLook(false);
    MB.Input.unlock();
    MB.UI.prompt('');
  },

  closeElevator() {
    if (!this.elevatorOpen) return;
    this.elevatorOpen = false;
    MB.UI.hideElevator();
    if (this.state !== 'hub') return;
    MB.Input.setEnabled(true);
    MB.Input.setLook(true);
    MB.Input.lock();
    if (MB.Touch && MB.Touch.setScreen) MB.Touch.setScreen('hud');
  },

  chooseFloor(floor) {
    this.closeElevator();
    this.switchFloor(floor);
  },

  // Переезд между этажами на лифте.
  switchFloor(floor) {
    if (!this.run) return;
    const target = Math.max(1, Math.min(MB.Rules.floorCount(), floor | 0));
    if (target === (this.run.floor || 1)) return;
    this.run.floor = target;
    MB.Audio.sfx('portal');
    MB.UI.toast('ЛИФТ: ' + MB.Rules.floorTitle(target).toUpperCase(), 'good');
    this.enterHub();
  },

  onPlayerDeath() {
    if (this.state !== 'fight') return;
    if (this.mp) {
      this.setState('fight');
      MB.Player.dead = false;
      MB.Player.hp = MB.Player.maxHp;
      if (this.arena && this.arena.spawn) {
        MB.Player.pos.set(this.arena.spawn.x, this.arena.spawn.y || 0, this.arena.spawn.z);
      }
      MB.Player.invulnT = 2.5;
      MB.Player.vel.set(0, 0, 0);
      MB.UI.setHearts(MB.Player.hp, MB.Player.maxHp);
      MB.UI.toast('ВОЗРОЖДЕНИЕ В МУЛЬТИПЛЕЕРЕ', 'info');
      return;
    }
    this.setState('dead');
    this.victoryTimer = 0;
    if (MB.Stream) MB.Stream.end('death');
    if (MB.FinalBlow) MB.FinalBlow.cancel();
    if (MB.Finisher) MB.Finisher.cancel();
    if (MB.Combo) MB.Combo.reset();
    MB.Input.setEnabled(false);
    MB.Input.setLook(false);
    MB.Input.unlock();
    MB.Player.setMode('none');
    if (this.boss) this.boss.frozen = true;
    MB.UI.setCrosshair(false);
    MB.UI.showBossBar(false);
    MB.UI.setDarkness(0);
    MB.Audio.stopMusic();
    MB.Audio.stopAll();
    MB.Audio.sfx('death');

    const result = MB.Rules.die(this.run);
    if (this.run && this.run.veteran) {
      this.run.veteran = null;
      MB.UI.toast('РЕЖИМ ВЕТЕРАНА ПРЕРВАН', 'bad');
    }
    if (result.over) {
      this.saveRunResult(0);
      MB.UI.showDead({
        over: true,
        lost: this.run.lost,
        money: 0,
        attemptsLeft: 0
      });
    } else {
      MB.UI.showDead({
        over: false,
        lost: 0,
        money: this.run.money,
        attemptsLeft: result.attemptsLeft
      });
    }
    MB.UI.setAttempts(this.run.attempts);
  },

  enterHub() {
    this.setState('transition');
    this.cinematic = null;
    this.hubInventoryOpen = false;
    this.elevatorOpen = false;
    if (MB.UI && MB.UI.hideElevator) MB.UI.hideElevator();
    MB.UI.setHubInventoryVisible(false);
    if (this.boss) {
      this.boss.dispose();
      this.boss = null;
    }
    this.arrows.forEach(function (a) { a.mesh.dispose(); });
    this.arrows = [];
    MB.Effects.clear();
    MB.Allies.clear();
    MB.UI.setDarkness(0);

    const level = Math.max(1, Math.min(MB.Rules.floorCount(), (this.run && this.run.floor) || 1));
    this.arena = MB.World.buildHub(this.run, level);
    MB.Player.setMode('none');
    MB.Player.reset(this.arena.spawn);
    MB.Cases.applyLoadout(MB.Player, this.profile);
    if (MB.Team) MB.Team.applyToPlayer(MB.Player, this.profile);
    if (MB.Classes) MB.Classes.applyToPlayer(MB.Player, this.profile);
    if (MB.Properties) MB.Properties.applyToPlayer(MB.Player, this.profile);
    if (MB.Pets) MB.Pets.applyToPlayer(MB.Player, this.profile);
    this.applyAdminToPlayer();
    this.applyWinterSetting();
    if (MB.Winter && MB.Winter.isActive()) {
      if (MB.World) MB.World._fogTintSaved = null;
      MB.Winter.refresh();
    }
    MB.Player.clearBossRules();
    MB.Player.bounds = this.arena.bounds || 520;
    MB.Player.setMode('hub');
    MB.Player.applyCamera();

    MB.UI.show('hud');
    MB.UI.showBossBar(false);
    MB.UI.setCrosshair(false);
    MB.UI.prompt('');
    MB.UI.setMoney(this.run.money, true);
    MB.UI.setAttempts(this.run.attempts);
    MB.UI.setHearts(MB.Player.hp, MB.Player.maxHp);
    MB.Input.setEnabled(true);
    MB.Input.setLook(true);
    MB.Input.lock();
    MB.Audio.startMusic('hub');
    MB.UI.setHubInventoryVisible(true);
    this.setState('hub');
    if (MB.Stream) MB.Stream.stop();
    if (MB.Combo) MB.Combo.reset();
    if (MB.FinalBlow) MB.FinalBlow.cancel();
    if (MB.Titles) MB.Titles.renderHud(this.profile);
    if (MB.Pets) MB.Pets.renderHud(this.profile);
    if (MB.Touch && MB.Touch.refresh) MB.Touch.refresh();
    if (this.arena && this.arena.floor >= 2) {
      const progress = MB.Rules.floorProgress(this.run, this.arena.floor);
      MB.UI.toast(MB.Rules.floorTitle(this.arena.floor) + ' · ОСТАЛОСЬ БОССОВ: ' +
        Math.max(0, progress.total - progress.done), 'info');
    }
  },

  updateHub(dt) {
    if (this.hubInventoryOpen || this.elevatorOpen) return;
    MB.Player.update(dt, true);
    MB.Effects.update(dt);
    MB.World.update(dt);
    this.updateArrows(dt);
    if (this.state !== 'hub') return;
    const baseY = MB.World.hubBaseY || 0;
    if (MB.Player.pos.y < baseY - 45 && !MB.Player.adminFlight) {
      const safe = MB.World.hubLastSafe || this.arena.spawn;
      MB.Player.reset({ x: safe.x, y: safe.y == null ? baseY : safe.y, z: safe.z });
      MB.Cases.applyLoadout(MB.Player, this.profile);
      MB.Player.bounds = this.arena.bounds || 520;
      MB.Player.setMode('hub');
      MB.UI.toast('ПУСТОТА: ВОЗВРАТ НА ПОСЛЕДНЮЮ ОПОРУ', 'bad');
    }

    // Железная коробка с тросом: щиток этажей.
    const elev = this.arena && this.arena.elevator;
    if (elev && MB.Utils.dist2D(MB.Player.pos, elev) < elev.radius) {
      MB.UI.prompt('E — ЩИТОК ЭТАЖЕЙ');
      if (MB.Input.pressedOnce('KeyE')) {
        MB.Input.pressed.KeyE = false;
        this.openElevator();
      }
      return;
    }

    // Режим болельщика доступен только на третьем этаже.
    const spec = this.arena && this.arena.spectatorButton;
    if (spec && MB.Utils.dist2D(MB.Player.pos, spec) < spec.radius) {
      MB.UI.prompt('E — РЕЖИМ БОЛЕЛЬЩИКА');
      if (MB.Input.pressedOnce('KeyE')) {
        MB.Input.pressed.KeyE = false;
        if (MB.Spectator && MB.Spectator.open) MB.Spectator.open(this);
        else MB.UI.toast('РЕЖИМ БОЛЕЛЬЩИКА СКОРО', 'info');
      }
      return;
    }

    // Режим ветерана доступен только на четвёртом этаже.
    const vet = this.arena && this.arena.veteranButton;
    if (vet && MB.Utils.dist2D(MB.Player.pos, vet) < vet.radius) {
      MB.UI.prompt('E — РЕЖИМ ВЕТЕРАНА');
      if (MB.Input.pressedOnce('KeyE')) {
        MB.Input.pressed.KeyE = false;
        this.startVeteran();
      }
      return;
    }

    // Мавзолей Безголового: дверь и выход.
    const maus = this.arena && this.arena.mausoleum;
    if (maus) {
      const doorD = MB.Utils.dist2D(MB.Player.pos, maus.door);
      if (doorD < maus.door.radius) {
        if (!maus.open) {
          MB.UI.prompt('E — ЗАКРЫТО: ПОБЕДИ МАГМОВОГО ГОЛЕМА');
          if (MB.Input.pressedOnce('KeyE')) {
            MB.Input.pressed.KeyE = false;
            MB.UI.toast('ДВЕРЬ МАВЗОЛЕЯ ЗАПЕЧАТАНА', 'warn');
          }
        } else {
          MB.UI.prompt('E — ВОЙТИ В МАВЗОЛЕЙ');
          if (MB.Input.pressedOnce('KeyE')) {
            MB.Input.pressed.KeyE = false;
            MB.Player.pos.set(maus.spawn.x, maus.spawn.y, maus.spawn.z);
            MB.UI.toast('МАВЗОЛЕЙ БЕЗГОЛОВОГО', 'info');
            if (MB.Audio && MB.Audio.sfx) MB.Audio.sfx('portal');
          }
        }
        return;
      }
      const exitD = MB.Utils.dist2D(MB.Player.pos, maus.exit);
      if (exitD < 4) {
        MB.UI.prompt('E — ВЫЙТИ ИЗ МАВЗОЛЕЯ');
        if (MB.Input.pressedOnce('KeyE')) {
          MB.Input.pressed.KeyE = false;
          MB.Player.pos.set(maus.outside.x, maus.outside.y, maus.outside.z);
          if (MB.Audio && MB.Audio.sfx) MB.Audio.sfx('portal');
        }
        return;
      }
    }

    // Камео-персонажи.
    const cameos = this.arena && this.arena.cameos ? this.arena.cameos : [];
    let nearCameo = null;
    let nearCameoD = 999;
    for (let i = 0; i < cameos.length; i += 1) {
      const cameo = cameos[i];
      if (cameo.id === 'quirrel' && !cameo.down) continue;
      const d = MB.Utils.dist2D(MB.Player.pos, cameo);
      if (d < cameo.radius && d < nearCameoD) {
        nearCameo = cameo;
        nearCameoD = d;
      }
    }
    if (nearCameo && MB.Cameos) {
      MB.UI.prompt('E — ПОГОВОРИТЬ');
      if (MB.Input.pressedOnce('KeyE')) {
        MB.Input.pressed.KeyE = false;
        MB.Cameos.talk(nearCameo.id);
      }
      return;
    }

    // Пасхалки в хабе.
    const secrets = this.arena && this.arena.secrets ? this.arena.secrets : [];
    let nearSecret = null;
    let nearSecretD = 999;
    for (let i = 0; i < secrets.length; i += 1) {
      const secret = secrets[i];
      const d = MB.Utils.dist2D(MB.Player.pos, secret);
      if (d < secret.radius && d < nearSecretD) {
        nearSecret = secret;
        nearSecretD = d;
      }
    }
    if (nearSecret && MB.Secrets) {
      const can = MB.Secrets.available(nearSecret.id, this.run, this.profile);
      MB.UI.prompt(MB.Secrets.prompt(nearSecret.id, can));
      if (can && MB.Input.pressedOnce('KeyE')) {
        MB.Input.pressed.KeyE = false;
        MB.Secrets.interact(nearSecret.id, this);
        if (nearSecret.id === 'star' && nearSecret.mesh) nearSecret.mesh.setEnabled(false);
      }
      return;
    }

    const portals = this.arena && this.arena.portals ? this.arena.portals : [];
    let nearest = null;
    let nearestD = 999;
    for (let i = 0; i < portals.length; i += 1) {
      const portal = portals[i];
      const d = MB.Utils.dist2D(MB.Player.pos, portal.pos);
      const trigger = Math.max(12, (portal.scale || 1) * 0.6);
      if (d < nearestD) {
        nearest = portal;
        nearestD = d;
      }
      if (!portal.done && !portal.locked && d < trigger) {
        MB.UI.prompt('');
        this.enterPortal(portal.id);
        return;
      }
    }

    const btn = MB.World.hubButton;
    const buttonD = btn ? MB.Utils.dist2D(MB.Player.pos, btn) : 999;
    if (btn && buttonD < btn.radius) {
      MB.UI.prompt('E — ЗАБРАТЬ ' + MB.Utils.formatMoney(this.run.money) + ' И УЙТИ');
      if (MB.Input.pressedOnce('KeyE')) {
        MB.Input.pressed.KeyE = false;
        this.onCashOutYes();
      }
      return;
    }

    if (nearest && nearestD < 50) {
      const nearestDef = MB.Data.bosses[nearest.id];
      if (nearest.comingSoon) {
        MB.UI.prompt('COMING SOON — ПОРТАЛ ЕЩЁ НЕ ОТКРЫТ');
      } else if (nearest.locked) {
        MB.UI.prompt(nearest.secret
          ? 'СЕКРЕТНЫЙ БОСС ЗАКРЫТ: ПОБЕДИ ' +
            (MB.Data.story.length + MB.Data.portals.length - 2) + ' ИЗ ' +
            (MB.Data.story.length + MB.Data.portals.length) + ' БОССОВ'
          : 'ПОРТАЛ ЗАКРЫТ');
      } else if (nearest.done && nearestDef) {
        MB.UI.prompt('ПОРТАЛ ПРОЙДЕН: ' + nearestDef.name.toUpperCase());
      } else if (nearestDef) {
        MB.UI.prompt('ПОРТАЛ: ' + nearestDef.name.toUpperCase() + ' — ВОЙДИ В КРУГ');
      }
    } else {
      MB.UI.prompt(MB.Rules.floorTitle(MB.World.hubFloor).toUpperCase() +
        ' · WASD — идти · E — красная кнопка · ЖЕЛЕЗНАЯ КОРОБКА — этажи');
    }
  },

  enterPortal(id) {
    if (this.state !== 'hub') return;
    MB.Audio.sfx('portal');
    this.startBoss(id);
  },

  previewCase(type) {
    if (this.state !== 'menu') return;
    const def = MB.Cases.caseById(type);
    if (!def) return;
    if (MB.Artifacts && def.elite) {
      const state = MB.Artifacts.caseState(def);
      if (state.locked) {
        MB.UI.toast('КЕЙС ЗАКРЫТ: ' + state.reason, 'warn');
        return;
      }
    }
    MB.UI.showCase(def, this.profile);
  },

  openCase(type) {
    if (this.state !== 'menu') return;
    const def = MB.Cases.caseById(type);
    if (MB.Artifacts && def && def.elite) {
      const state = MB.Artifacts.caseState(def);
      if (state.locked) {
        MB.UI.toast('КЕЙС ЗАКРЫТ: ' + state.reason, 'warn');
        return;
      }
    }
    const result = MB.Cases.open(this.profile, type);
    if (!result.ok) {
      if (result.reason === 'money') {
        MB.UI.toast('Не хватает ' + MB.Utils.formatMoney(result.missing || 0), 'bad');
      } else if (result.reason === 'empty') {
        MB.UI.toast('Все предметы этого кейса уже собраны', 'info');
      } else {
        MB.UI.toast('Кейс не открылся', 'warn');
      }
      return;
    }
    this.persistProfile();
    MB.Audio.sfx('cash');
    if (MB.Quests) MB.Quests.track('case', 1);
    if (MB.Titles) MB.Titles.trackCase(this.profile);
    let petDrop = null;
    if (MB.Pets) petDrop = MB.Pets.rollCaseDrop(this.profile);
    if (petDrop) this.persistProfile();
    MB.UI.setProfile(this.profile);
    MB.UI.playCaseRoulette(result.caseDef, result, this.profile);
    if (petDrop && MB.UI && MB.UI.toast) {
      MB.UI.toast('ПИТОМЕЦ: ' + petDrop.pet.icon + ' ' + petDrop.pet.name.toUpperCase() +
        ' · УР. ' + petDrop.level + (petDrop.duplicate ? ' · ПОВТОР' : ''), 'good');
      if (MB.Audio && MB.Audio.sfx) MB.Audio.sfx('victory');
    }
    MB.UI.setMoney(this.profile.wallet, true);
    MB.UI.updateMenu(this.profile);
  },

  openInventory() {
    if (this.state !== 'menu') return;
    MB.UI.showInventory(this.profile);
  },

  openAdmin() {
    if (this.state !== 'menu') return;
    if (!this.adminOwner) return;
    MB.UI.showAdmin(this.admin);
  },

  openHubInventory() {
    if (this.state !== 'hub' || this.hubInventoryOpen) return;
    this.hubInventoryOpen = true;
    MB.Input.setEnabled(false);
    if (MB.Touch && MB.Touch.setScreen) MB.Touch.setScreen(null);
    MB.Input.setLook(false);
    MB.Input.unlock();
    MB.UI.prompt('');
    MB.UI.setHubInventoryVisible(false);
    MB.Audio.stopMusic();
    MB.UI.showInventory(this.profile);
  },

  closeHubInventory() {
    if (!this.hubInventoryOpen) return;
    this.hubInventoryOpen = false;
    MB.UI.hideInventory();
    if (MB.Touch && MB.Touch.setScreen) MB.Touch.setScreen('hud');
    if (this.state !== 'hub') return;
    MB.UI.setHubInventoryVisible(true);
    MB.Input.setEnabled(true);
    MB.Input.setLook(true);
    if (MB.Audio.forceResume) MB.Audio.forceResume();
    if (!MB.Input.lock() && !MB.Input.safeMode) {
      MB.UI.toast('Кликни по экрану, чтобы захватить мышь', 'info');
    }
    MB.Audio.startMusic('hub');
  },

  equipItem(kind, id) {
    const inHub = this.state === 'hub' && this.hubInventoryOpen;
    if (this.state !== 'menu' && !inHub) return;
    const item = MB.Items.equip(this.profile, kind, id);
    if (!item) return;
    this.persistProfile();
    if (inHub) MB.Cases.applyLoadout(MB.Player, this.profile);
    MB.UI.setProfile(this.profile);
    MB.UI.renderInventory(this.profile);
    if (MB.UI.setHubInventoryVisible && inHub) MB.UI.setHubInventoryVisible(false);
    MB.UI.toast('Экипировано: ' + item.name, 'good');
  },

  equipBest() {
    const inHub = this.state === 'hub' && this.hubInventoryOpen;
    if (this.state !== 'menu' && !inHub) return;
    const kinds = ['sword', 'quiver', 'armor', 'robot'];
    const equipped = [];
    kinds.forEach((kind) => {
      const item = MB.Items.best(this.profile, kind);
      if (!item) return;
      this.profile.loadout[kind] = item.id;
      equipped.push(item.name);
    });
    if (!equipped.length) {
      MB.UI.toast('В коллекции пока нет снаряжения', 'info');
      return;
    }
    this.persistProfile();
    if (inHub) MB.Cases.applyLoadout(MB.Player, this.profile);
    MB.UI.setProfile(this.profile);
    MB.UI.renderInventory(this.profile);
    MB.UI.toast('Лучшее снаряжение: ' + equipped.join(' · '), 'good');
  },

  sellItem(kind, id) {
    const inHub = this.state === 'hub' && this.hubInventoryOpen;
    if (this.state !== 'menu' && !inHub) return;
    const result = MB.Items.sell(this.profile, id);
    if (!result.ok) {
      if (result.reason === 'equipped') {
        MB.UI.toast('Нельзя продать последний надетый предмет — экипируйте другой', 'warn');
      } else {
        MB.UI.toast('Продать не получилось', 'warn');
      }
      return;
    }
    this.persistProfile();
    MB.UI.setProfile(this.profile);
    MB.UI.renderInventory(this.profile);
    MB.UI.updateMenu(this.profile);
    MB.UI.toast('ПРОДАНО: ' + result.item.name + ' за ' +
      MB.Utils.formatMoney(result.price), 'good');
    MB.Audio.sfx('cash');
    if (result.left <= 0 && inHub) MB.Cases.applyLoadout(MB.Player, this.profile);
  },

  onCashOut() {
    if (this.state !== 'hub' || !this.run) return;
    const left = MB.Data.portals.length - MB.Rules.portalsCleared(this.run);
    MB.UI.confirmCashOut(this.run.money, left, MB.Data.portals.length);
  },

  onCashOutYes() {
    this.bankAndFinal(false);
  },

  bankAndFinal(allCleared) {
    if (!this.run || this.state === 'final') return;
    const amount = MB.Rules.cashOut(this.run);
    this.saveRunResult(amount);

    const elapsed = Math.round((Date.now() - this.run.startedAt) / 1000);
    const totalBosses = MB.Rules.allIds().length;
    const stats = 'Боссов: ' + this.run.kills + ' / ' + totalBosses +
      ' · Без урона: ' + this.run.flawless +
      ' · Смертей: ' + this.run.deaths +
      ' · Время: ' + MB.Utils.formatTime(elapsed);

    MB.UI.showFinal({
      amount: amount,
      rank: MB.Rules.rank(amount),
      stats: stats,
      allCleared: !!allCleared
    });
    MB.UI.moneyRain();
    MB.Audio.stopMusic();
    MB.Audio.stopAll();
    MB.Audio.sfx('cash');
    MB.UI.setCrosshair(false);
    MB.UI.prompt('');
    MB.UI.setDarkness(0);
    MB.Input.setEnabled(false);
    MB.Input.setLook(false);
    MB.Input.unlock();
    this.setState('final');
    this.streamChoice = null;
  },

  finalAllClear() {
    if (this.boss) {
      this.boss.dispose();
      this.boss = null;
    }
    this.arrows.forEach(function (a) { a.mesh.dispose(); });
    this.arrows = [];
    MB.Effects.clear();
    MB.Player.setMode('hub');
    this.arena = MB.World.buildHub(this.run);
    this.camera.position.set(0, 10, 23);
    this.camera.setTarget(new BABYLON.Vector3(0, 2.6, 0));
    this.bankAndFinal(true);
  },

  goMenu() {
    this.hubInventoryOpen = false;
    MB.UI.setHubInventoryVisible(false);
    if (this.run && !this.run.over) this.saveRunResult(0);
    this.run = null;
    this.currentBossId = null;
    this.streamChoice = null;
    if (MB.Stream) MB.Stream.stop();
    if (MB.Combo) MB.Combo.reset();
    if (MB.FinalBlow) MB.FinalBlow.cancel();
    if (MB.Finisher) MB.Finisher.cancel();
    if (this.boss) {
      this.boss.dispose();
      this.boss = null;
    }
    this.arrows.forEach(function (a) { a.mesh.dispose(); });
    this.arrows = [];
    MB.Effects.clear();
    MB.Allies.clear();
    MB.World.buildHub(null);
    MB.Player.setMode('menu');
    MB.UI.show('menu');
    MB.UI.showBossBar(false);
    MB.UI.setCrosshair(false);
    MB.UI.setDarkness(0);
    MB.UI.prompt('');
    MB.UI.setMoney(0, true);
    MB.UI.setAttempts(0);
    MB.Audio.stopMusic();
    MB.Audio.stopAll();
    MB.Input.unlock();
    MB.Input.setEnabled(false);
    MB.Input.setLook(false);
    this.setState('menu');
  },

  pauseGame() {
    if (this.noPause) return;
    if (this.state !== 'fight') return;
    this.setState('pause');
    if (MB.FinalBlow) MB.FinalBlow.cancel();
    if (MB.Finisher) MB.Finisher.cancel();
    MB.Input.setEnabled(false);
    MB.Input.setLook(false);
    MB.UI.showPause();
    MB.UI.setCrosshair(false);
    MB.Audio.stopMusic();
    MB.Audio.stopAll();
    MB.Input.unlock();
  },

  resumeGame() {
    if (this.state !== 'pause') return;
    this.setState('fight');
    MB.UI.show('hud');
    MB.UI.showBossBar(true);
    MB.UI.setCrosshair(true);
    MB.Input.setEnabled(true);
    MB.Input.setLook(true);
    if (MB.Audio.forceResume) MB.Audio.forceResume();
    const lockRequested = MB.Input.lock();
    if (!lockRequested && !MB.Input.safeMode) {
      MB.UI.toast('Кликни по экрану, чтобы захватить мышь', 'info');
    }
    MB.Audio.startMusic('fight');
  },

  onPointerLockChange(locked, meta) {
    if (locked) {
      if (this.state === 'fight') {
        MB.UI.prompt('');
      } else if (this.state === 'pause' || this.state === 'menu' ||
        this.state === 'dead' || this.state === 'victory' || this.state === 'final') {
        MB.Input.unlock();
      }
      return;
    }
    if (meta && meta.intentional) return;
    if (this.state === 'fight') this.pauseGame();
  },

  onPointerLockError() {
    if (this.state !== 'fight' && this.state !== 'hub') return;
    if (MB.Input && MB.Input.safeMode) return;
    MB.UI.toast('Браузер не захватил мышь. Кликни по экрану ещё раз', 'warn');
  },

  bindGameEvents() {
    const self = this;
    window.addEventListener('keydown', function (e) {
      if (e.code === 'F3') {
        e.preventDefault();
        self.debug = !self.debug;
        if (!self.debug) MB.UI.setDebug('');
        return;
      }
      if (e.code === 'Enter' && self.state === 'victory') {
        e.preventDefault();
        self.proceedAfterVictory();
        return;
      }
      if (e.code === 'Escape') {
        if (self.state === 'streamPrompt') {
          self.chooseStream(false);
          return;
        }
        if (self.hubInventoryOpen) {
          self.closeHubInventory();
          return;
        }
        if (self.state === 'fight') self.pauseGame();
        return;
      }
      if (e.code === 'KeyM') {
        const muted = MB.Audio.toggleMute();
        MB.UI.settings.muted = muted;
        const box = MB.UI.el('opt-mute');
        if (box) box.checked = muted;
        MB.UI.saveSettings();
        MB.UI.toast(muted ? 'Звук выключен' : 'Звук включён', 'info');
        return;
      }
      if (!self.dev) return;
      const all = MB.Rules.allIds();
      if (e.code === 'BracketRight' || e.code === 'BracketLeft') {
        let index = all.indexOf(self.currentBossId);
        if (index < 0) index = 0;
        index = e.code === 'BracketRight'
          ? (index + 1) % all.length
          : (index - 1 + all.length) % all.length;
        MB.UI.toast('DEV: ' + MB.Data.bosses[all[index]].name, 'info');
        self.startBoss(all[index]);
      } else if (e.code === 'Backslash' && self.boss) {
        self.boss.takeDamage(999999, 'dev');
      } else if (e.code === 'Equal') {
        self.godMode = !self.godMode;
        MB.UI.toast('God mode: ' + (self.godMode ? 'ON' : 'OFF'), 'info');
      } else if (e.code === 'Minus' && self.boss) {
        self.boss.hp = Math.max(1, self.boss.hp - 150);
        MB.UI.setBossBar(self.boss.def, self.boss.hp, self.boss.maxHp, self.boss.phase);
      }
    });

    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) return;
      self.hasFocus = false;
      MB.Input.releaseForBackground();
      if (self.state === 'fight') self.pauseGame();
      if (MB.Audio.pauseForBackground) MB.Audio.pauseForBackground();
    });

    window.addEventListener('blur', function () {
      self.hasFocus = false;
      MB.Input.releaseForBackground();
      if (self.state === 'fight') self.pauseGame();
      if (MB.Audio.pauseForBackground) MB.Audio.pauseForBackground();
    });

    window.addEventListener('focus', function () {
      self.hasFocus = true;
      MB.Input.dx = 0;
      MB.Input.dy = 0;
      if (self.state === 'hub' && !self.hubInventoryOpen) {
        MB.Input.setEnabled(true);
        MB.Input.setLook(true);
        if (MB.Audio.forceResume) MB.Audio.forceResume();
        MB.Audio.startMusic('hub');
        if (!MB.Input.touchActive) {
          MB.UI.toast('Кликни по экрану, чтобы захватить мышь', 'info');
        }
      }
    });

    // Мобильные браузеры могут сбрасывать фокус при старте боя — любой тап
    // возвращает управление, а тап по интро сразу начинает бой.
    window.addEventListener('pointerdown', function () {
      self.hasFocus = true;
      if (self.state === 'intro' && !self.cinematic) self.beginFight();
    }, { passive: true });

    window.addEventListener('keydown', function () {
      self.hasFocus = true;
    }, true);
  },

  startLoop() {
    const self = this;
    this.engine.runRenderLoop(function () {
      const dt = Math.min(0.05, self.engine.getDeltaTime() / 1000);
      if (!self.failed) {
        try {
          self.update(dt);
        } catch (error) {
          self.fail(error);
        }
        if (!self.failed) {
          try {
            self.scene.render();
          } catch (error) {
            self.fail(error);
          }
        }
      }
      self.frameCount += 1;
      if (self.frameCount === 2) MB.UI.hideLoading();

      if (self.frameCount % 30 === 0) {
        self.fps = self.engine.getFps();
        if (self.fps < 26 && !self.autoSafe) {
          self.lowFpsTime += 0.5;
          if (self.lowFpsTime >= 4) {
            self.autoSafe = true;
            MB.UI.settings.quality = 'safe';
            MB.UI.applySettingsToControls();
            self.applySettings();
            MB.UI.toast('Графика упрощена для стабильного FPS', 'info');
          }
        } else if (self.fps >= 26) {
          self.lowFpsTime = Math.max(0, self.lowFpsTime - 0.5);
        }
      }
    });
  }
};

function mbBoot() {
  if (MB.Game.booted) return;
  MB.Game.booted = true;
  MB.Game.init();
}

window.addEventListener('error', function (event) {
  if (MB.Game && !MB.Game.ready) {
    MB.Game.fail(event.error || event.message);
  } else {
    console.error(event.error || event.message);
  }
});

window.addEventListener('unhandledrejection', function (event) {
  console.error('Unhandled promise rejection:', event.reason);
});

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mbBoot);
} else {
  mbBoot();
}
