/* ============================================================================
   stream.js — имитация Twitch-чата: зрители, реакции и донаты.
   Чат живёт только во время боя и не перехватывает управление.
   ========================================================================== */
window.MB = window.MB || {};

MB.Stream = {
  NAMES: [
    'xX_ProGamer_Xx', 'MrBeastFan', 'NoobMaster', 'Читер2007', 'KappaKing',
    'SneakySteve', 'DiamondHand', 'CreeperBoss', 'ЛюбительПельменей',
    'Speedrunner', 'GoldDigger', 'EnderPro', 'ТикТокВоин', 'BlockMaster',
    'NeonNinja', 'ЛакиЛуки', 'PixelPirate', 'TNT_Lover', 'СонныйКот',
    'BossSlayer'
  ],

  MESSAGES: {
    general: [
      '🔥 ОГОНЬ! Продолжай в том же духе!',
      '💀 Он сейчас умрёт...',
      '🎉 ЛЕГЕНДА!',
      '😂 Что это было?!',
      '😱 ЭТО ИМБА!',
      '👑 МИСТЕР БИСТ ГОРДИТСЯ ТОБОЙ',
      '💸 ДАЙ ЕМУ ЕЩЁ $10 000!',
      '🤯 Я НЕ ВЕРЮ СВОИМ ГЛАЗАМ',
      '🥶 ХОЛОДНАЯ ГОЛОВА, ГОРЯЧЕЕ СЕРДЦЕ',
      '🚀 ПОЕХАЛИ!',
      '🍿 Я ВЗЯЛ ПОПКОРН',
      '😭 НЕ УМИРАЙ, МЫ ЖЕ СМОТРИМ',
      '⚡ СКОРОСТЬ СВЕТА!',
      '🏆 ЭТОТ РАН — В ИСТОРИИ',
      '🧠 КТО-НИБУДЬ ДАЙ ЕМУ ГАЙД',
      '🔥 КОМБО-МАШИНА!',
      '💎 БРИЛЛИАНТОВЫЕ РУКИ!',
      '🛡️ ОН ДАЖЕ НЕ ПОТЕЕТ',
      '🎯 НИ ОДНОГО ПРОМАХА',
      '🌪️ ВИХРЬ! ВИХРЬ! ВИХРЬ!'
    ],
    attack: [
      '⚔️ БЕЙ ЕГО!',
      '💥 ТАК ЕГО!',
      '🎯 В ТОЧКУ!',
      '🔥 ПРОДОЛЖАЙ ДАВИТЬ!'
    ],
    hurt: [
      '💀 ЭТО БЫЛО БОЛЬНО...',
      '😬 ОСТОРОЖНО!',
      '🚑 КТО-НИБУДЬ, ЗЕЛЬЕ!',
      '😱 НЕ УМИРАЙ!'
    ],
    dodge: [
      '😎 УКЛОНЕНИЕ!',
      '🕺 КАК ТАК?!',
      '⚡ СЛИШКОМ БЫСТРЫЙ!'
    ],
    low: [
      '🔥 ОН ПОЧТИ МЁРТВ! ДОБЕЙ!',
      '⚡ ФИНАЛЬНЫЙ УДАР!',
      '🎉 ЕЩЁ ЧУТЬ-ЧУТЬ!',
      '💀 СЕЙЧАС БУДЕТ ЭПИК!'
    ],
    combo: [
      '🔥 КОМБО!',
      '🌪️ ВИХРЬ!',
      '💥 ЗЕМЛЕТРЯСЕНИЕ!',
      '⚡ ФИНАЛЬНЫЙ УДАР!'
    ],
    qteStart: [
      '😱 QTE! НЕ ПРОМАХНИСЬ!',
      '⚡ СЕЙЧАС РЕШИТСЯ ВСЁ!',
      '🍿 Я НЕ ДЫШУ...'
    ],
    qteSuccess: [
      '🎉 ЭПИЧНО!',
      '💥 ВОТ ЭТО ДОБИВАНИЕ!',
      '🏆 ЛЕГЕНДА!'
    ],
    qteFail: [
      '😂 ПРОМАХ!',
      '😬 НУ ТЫ ЧЁ...',
      '💀 ОН ВЕРНУЛСЯ!'
    ],
    victory: [
      '🎉 ПОБЕДА!',
      '👑 ЛЕГЕНДА!',
      '💸 ДАЙ ЕМУ НАГРАДУ!'
    ],
    death: [
      '💀 RIP',
      '😭 МЫ ТЕБЯ НЕ ЗАБУДЕМ',
      '😂 ЭТО БЫЛО ЭПИЧНО'
    ]
  },

  DONATIONS: [
    { amount: 100, kind: 'damage', mul: 1.05, seconds: 10, text: '+5% урона на 10 сек' },
    { amount: 1000, kind: 'heal', heal: 0.2, text: 'восстановить 20% HP' },
    { amount: 10000, kind: 'case', text: 'бесплатный кейс любой редкости' },
    { amount: 100000, kind: 'mega', text: 'полное HP, +50% урона 20 сек, ультра-кейс' }
  ],

  active: false,
  timer: 0,
  donationTimer: 0,
  damageT: 0,
  damageMul: 1,
  lastAttackMsg: 0,
  buffCache: '',
  hideTimer: null,

  init() {
    this.hideChat();
  },

  startFight() {
    this.active = true;
    if (MB.Achievements) MB.Achievements.track('streams', 1);
    this.timer = 2.5;
    this.donationTimer = 20 + Math.random() * 8;
    this.damageT = 0;
    this.damageMul = 1;
    this.lastAttackMsg = 0;
    this.buffCache = '';
    if (MB.Player) MB.Player.streamDamageMul = 1;
    const box = document.getElementById('stream-chat');
    const log = document.getElementById('stream-log');
    if (box) box.classList.remove('is-hidden');
    if (log) log.textContent = '';
    this.addMessage('MrBeastFan', 'СТРИМ НАЧАЛСЯ! ПОГНАЛИ! 🚀', 'special');
    this.addMessage('xX_ProGamer_Xx', '🔥 ОГОНЬ! Продолжай в том же духе!', '');
    this.renderHud();
  },

  hideChat() {
    const box = document.getElementById('stream-chat');
    if (box) box.classList.add('is-hidden');
  },

  stop() {
    this.active = false;
    this.damageT = 0;
    this.damageMul = 1;
    if (MB.Player) MB.Player.streamDamageMul = 1;
    if (this.hideTimer) clearTimeout(this.hideTimer);
    this.hideTimer = null;
    this.hideChat();
    this.renderHud();
  },

  end(kind) {
    if (this.active) {
      const pool = this.MESSAGES[kind] || this.MESSAGES.general;
      this.addMessage(this.pickName(),
        pool[Math.floor(Math.random() * pool.length)],
        kind === 'death' ? 'bad' : 'good');
    }
    this.active = false;
    this.damageT = 0;
    this.damageMul = 1;
    if (MB.Player) MB.Player.streamDamageMul = 1;
    if (this.hideTimer) clearTimeout(this.hideTimer);
    const self = this;
    this.hideTimer = setTimeout(function () { self.hideChat(); }, 2600);
    this.renderHud();
  },

  update(dt) {
    if (!this.active) return;
    const game = MB.Game;
    if (!game || game.state !== 'fight') return;
    if (this.damageT > 0) {
      this.damageT = Math.max(0, this.damageT - dt);
      if (this.damageT <= 0 && MB.Player) {
        this.damageMul = 1;
        MB.Player.streamDamageMul = 1;
      }
      this.renderHud();
    }
    this.timer -= dt;
    if (this.timer <= 0) {
      this.timer = 3 + Math.random() * 4;
      this.addRandom();
    }
    this.donationTimer -= dt;
    if (this.donationTimer <= 0) {
      this.donationTimer = 28 + Math.random() * 20;
      this.donate();
    }
  },

  event(name) {
    if (!this.active || !name) return;
    if (name === 'attack') {
      const now = Date.now();
      if (now - this.lastAttackMsg < 7000) return;
      this.lastAttackMsg = now;
    }
    const pool = this.MESSAGES[name];
    if (!pool || !pool.length) return;
    let kind = '';
    if (name === 'hurt' || name === 'death' || name === 'qteFail') kind = 'bad';
    else if (name === 'victory' || name === 'qteSuccess') kind = 'good';
    this.addMessage(this.pickName(), pool[Math.floor(Math.random() * pool.length)], kind);
  },

  addRandom() {
    const game = MB.Game;
    let pool = this.MESSAGES.general;
    const boss = game && game.boss;
    if (boss && boss.alive && boss.maxHp > 0 && boss.hp / boss.maxHp < 0.25) {
      pool = this.MESSAGES.low;
    } else if (Math.random() < 0.35) {
      pool = this.MESSAGES.attack;
    }
    this.addMessage(this.pickName(), pool[Math.floor(Math.random() * pool.length)], '');
  },

  pickName() {
    return this.NAMES[Math.floor(Math.random() * this.NAMES.length)];
  },

  addMessage(name, text, kind) {
    const log = document.getElementById('stream-log');
    if (!log) return;
    const row = document.createElement('div');
    row.className = 'stream-row' + (kind ? ' is-' + kind : '');
    const who = document.createElement('b');
    who.className = 'stream-name';
    who.textContent = name + ':';
    const msg = document.createElement('span');
    msg.className = 'stream-text';
    msg.textContent = text;
    row.appendChild(who);
    row.appendChild(msg);
    log.appendChild(row);
    while (log.children.length > 8) log.removeChild(log.firstChild);
    log.scrollTop = log.scrollHeight;
  },

  addDonation(name, def) {
    const log = document.getElementById('stream-log');
    if (!log) return;
    const row = document.createElement('div');
    row.className = 'stream-row is-donate';
    const head = document.createElement('b');
    head.className = 'stream-donate';
    head.textContent = name + ' задонатил $' + def.amount.toLocaleString('ru-RU');
    const msg = document.createElement('span');
    msg.className = 'stream-text';
    msg.textContent = def.text;
    row.appendChild(head);
    row.appendChild(msg);
    log.appendChild(row);
    while (log.children.length > 8) log.removeChild(log.firstChild);
    log.scrollTop = log.scrollHeight;
    if (MB.UI && MB.UI.toast) {
      MB.UI.toast('ДОНАТ $' + def.amount.toLocaleString('ru-RU') + ': ' + def.text, 'good');
    }
  },

  pickTier() {
    const r = Math.random();
    if (r < 0.5) return 0;
    if (r < 0.8) return 1;
    if (r < 0.95) return 2;
    return 3;
  },

  donate(tierIndex) {
    const player = MB.Player;
    const game = MB.Game;
    if (!player || !game || game.state !== 'fight') return null;
    const index = tierIndex == null ? this.pickTier() : tierIndex;
    const def = this.DONATIONS[index];
    if (!def) return null;
    const name = this.pickName();
    this.addDonation(name, def);
    if (MB.Achievements) MB.Achievements.track('streamDonations', 1);
    if (def.kind === 'damage') {
      this.applyDamage(def.mul, def.seconds);
    } else if (def.kind === 'heal') {
      player.heal(player.maxHp * def.heal);
      if (MB.Effects) {
        MB.Effects.spark(player.pos.add(new BABYLON.Vector3(0, 1, 0)), '#8ef0a1', 12, 5);
      }
    } else if (def.kind === 'case') {
      this.grantCase('random');
    } else if (def.kind === 'mega') {
      player.hp = player.maxHp;
      this.applyDamage(1.5, 20);
      this.grantCase('ultra');
      if (MB.UI && MB.UI.moneyRain) MB.UI.moneyRain();
    }
    if (MB.Audio && MB.Audio.sfx) MB.Audio.sfx('cash');
    return def;
  },

  grantCase(kind) {
    const game = MB.Game;
    if (!game || !game.profile || !MB.Cases) return null;
    let type = kind;
    if (type === 'random') {
      const types = ['common', 'rare', 'epic', 'mythic', 'legendary'];
      type = types[Math.floor(Math.random() * types.length)];
    }
    const count = MB.Cases.grantFreeCase(game.profile, type, 1);
    if (game.persistProfile) game.persistProfile();
    if (MB.UI && MB.UI.setProfile) MB.UI.setProfile(game.profile);
    const def = MB.Cases.caseById(type);
    if (MB.UI && MB.UI.toast) {
      MB.UI.toast('БЕСПЛАТНЫЙ ' + (def ? def.name : type.toUpperCase()) + ' В МЕНЮ', 'good');
    }
    return { type: type, count: count };
  },

  applyDamage(mul, seconds) {
    this.damageMul = Math.max(this.damageMul, mul);
    this.damageT = Math.max(this.damageT, seconds);
    if (MB.Player) MB.Player.streamDamageMul = this.damageMul;
    this.renderHud();
  },

  renderHud() {
    const badge = document.getElementById('stream-buff');
    if (!badge) return;
    const sec = Math.ceil(this.damageT);
    const key = sec + ':' + this.damageMul;
    if (this.buffCache === key) return;
    this.buffCache = key;
    if (this.damageT > 0) {
      badge.textContent = '+' + Math.round((this.damageMul - 1) * 100) + '% УРОНА · ' + sec + ' С';
      badge.classList.remove('is-hidden');
    } else {
      badge.textContent = '';
      badge.classList.add('is-hidden');
    }
  }
};
