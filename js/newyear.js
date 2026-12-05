/* ============================================================================
   newyear.js — новогодний ивент: боссы, кейсы и мини-игры.
   Активируется 15 декабря — 15 января, либо принудительно через ?ny=1/?ny=0.
   ========================================================================== */
window.MB = window.MB || {};

MB.NewYear = {
  registered: false,
  bound: false,
  state: null,

  BOSSES: [
    {
      id: 'ny_santa', name: 'Злой Санта', short: 'САНТА',
      hp: 500000, damageScale: 100, difficulty: 5, arena: 'ny_wonderland',
      ai: 'ny_santa', radius: 2.6, scale: 0.55, color: '#c8342a', accent: '#ffd400',
      ny: true, reward: 500000, itemId: 'santa_bag', icon: '🎅',
      desc: 'Кидает подарки: поймай — бонус, промахнись — взрыв.'
    },
    {
      id: 'ny_snowman', name: 'Снеговик-Титан', short: 'СНЕГОВИК',
      hp: 750000, damageScale: 150, difficulty: 5, arena: 'ny_wonderland',
      ai: 'ny_snowman', radius: 3.0, scale: 0.6, color: '#e8f4ff', accent: '#8ef0ff',
      ny: true, reward: 750000, itemId: 'ice_heart', icon: '⛄',
      desc: 'Залпы снежков замедляют, слэм бьёт по площади.'
    },
    {
      id: 'ny_reindeer', name: 'Олень Рудольф', short: 'РУДОЛЬФ',
      hp: 1000000, damageScale: 200, difficulty: 5, arena: 'ny_wonderland',
      ai: 'ny_reindeer', radius: 2.2, scale: 0.5, color: '#8a5a32', accent: '#ff3b3b',
      ny: true, reward: 1000000, itemId: 'red_nose', icon: '🦌', dodgeChance: 0.3,
      speedMul: 1.6, desc: 'Очень быстрый и уклоняется от 30% атак.'
    },
    {
      id: 'ny_elf', name: 'Эльф-предатель', short: 'ЭЛЬФ',
      hp: 800000, damageScale: 160, difficulty: 5, arena: 'ny_wonderland',
      ai: 'ny_elf', radius: 1.6, scale: 0.4, color: '#2f7a3a', accent: '#c8342a',
      ny: true, reward: 300000, itemId: 'elf_hammer', icon: '🧝',
      desc: 'Крадёт зелья и метает ножи.'
    },
    {
      id: 'ny_tree', name: 'Живая Ёлка', short: 'ЁЛКА',
      hp: 1500000, damageScale: 300, difficulty: 5, arena: 'ny_wonderland',
      ai: 'ny_tree', radius: 3.4, scale: 0.7, color: '#1f6b32', accent: '#ffd400',
      ny: true, reward: 1500000, itemId: 'eternal_branch', icon: '🎄',
      fireWeakness: 3, arrowMul: 0.25,
      desc: 'Регенерирует, обычный урон слабый — жги огнём.'
    },
    {
      id: 'ny_snow_queen', name: 'Королева Метели', short: 'МЕТЕЛЬ',
      hp: 2000000, damageScale: 400, difficulty: 5, arena: 'ny_wonderland',
      ai: 'ny_snow_queen', radius: 2.4, scale: 0.6, color: '#4d9dff', accent: '#8ef0ff',
      ny: true, reward: 2000000, itemId: 'winter_crown', icon: '❄️',
      desc: 'Замораживает арену, метель и ледяной луч.'
    },
    {
      id: 'ny_beast_frost', name: 'Бист Мороз', short: 'БИСТ МОРОЗ',
      hp: 5000000, damageScale: 1000, difficulty: 5, arena: 'ny_frost_palace',
      ai: 'ny_beast_frost', radius: 4.0, scale: 0.65, color: '#1c3a52', accent: '#8ef0ff',
      ny: true, reward: 10000000, icon: '🎇', final: true,
      desc: 'Финальный босс: использует способности всех новогодних боссов.'
    }
  ],

  ARENAS: {
    ny_wonderland: {
      name: 'ЗИМНЯЯ СКАЗКА', half: 46, skyTop: '#0b1a33', skyBottom: '#2a4a6a',
      fog: '#8fb8d8', fogDensity: 0.008, ground: '#e8f4ff', groundAlt: '#c8dcee',
      rim: '#6a8aa8', prop: 'pillar', propColor: '#bfefff', propColor2: '#ffd400',
      water: 0, hemi: 1.0, sun: 2.6, light: '#eaf6ff', seed: 900, snow: true
    },
    ny_frost_palace: {
      name: 'ЛЕДЯНОЙ ДВОРЕЦ', half: 50, skyTop: '#050a18', skyBottom: '#1c3a52',
      fog: '#6a9ac8', fogDensity: 0.01, ground: '#bfefff', groundAlt: '#8ed0e8',
      rim: '#2f5f7a', prop: 'pillar', propColor: '#8ef0ff', propColor2: '#ffd400',
      water: 0, hemi: 0.85, sun: 2.2, light: '#d8f4ff', seed: 901, snow: true
    }
  },

  CASES: [
    {
      id: 'ny_santa_case', name: 'МЕШОК САНТЫ', cost: 300000, icon: '🎁',
      color: '#c8342a', event: 'ny', elite: false, requires: null,
      unlock: { type: 'none' },
      desc: 'Новогодние подарки и сюрпризы.',
      items: [
        ['sock', '🧦', 'Волшебный носок', 'common',
          'Восстанавливает 20% HP.', { type: 'heal', percent: 0.2 }],
        ['surprise_gift', '🎁', 'Подарок-сюрприз', 'rare',
          'Случайно: +300 урона боссу или −100 HP.',
          { type: 'gift', damage: 300, self: 100 }],
        ['santa_cookies', '🍪', 'Печеньки для Санты', 'epic',
          '+50% скорости атаки на 15 сек.',
          { type: 'attackSpeed', seconds: 15, factor: 1.5 }],
        ['santa_hat', '🎅', 'Шапка Санты', 'legendary',
          'Неуязвимость на 10 сек.', { type: 'transform', seconds: 10, invuln: true }],
        ['tree_star', '🌟', 'Звезда на ёлку', 'mythic',
          'Мгновенно убивает босса, если у него < 15% HP.',
          { type: 'execute', threshold: 0.15 }]
      ]
    },
    {
      id: 'ny_frost_case', name: 'ЗИМНЯЯ СКАЗКА', cost: 500000, icon: '❄️',
      color: '#8ef0ff', event: 'ny', elite: false, requires: null,
      unlock: { type: 'none' },
      desc: 'Лёд, метель и заморозка.',
      items: [
        ['snowball', '⛄', 'Снежок', 'common',
          'Замедляет босса на 50% на 5 сек.',
          { type: 'slow', seconds: 5, factor: 0.5 }],
        ['ice_shard', '🧊', 'Ледяной осколок', 'rare',
          'Замораживает босса на 3 сек.', { type: 'freeze', seconds: 3 }],
        ['blizzard', '🌨️', 'Метель', 'epic',
          '100 урона/с по боссу 10 сек.', { type: 'lava', seconds: 10, dps: 100 }],
        ['snowstorm', '❄️', 'Снежная буря', 'legendary',
          'Полная заморозка босса на 8 сек.', { type: 'freeze', seconds: 8 }],
        ['ice_crown', '👑', 'Ледяная корона', 'mythic',
          'Лёд на 15 сек и ×2 урона на 15 сек.',
          { type: 'frostCrown', seconds: 15, damageMul: 2 }]
      ]
    },
    {
      id: 'ny_fireworks_case', name: 'ФЕЙЕРВЕРКИ', cost: 750000, icon: '🎇',
      color: '#ffd400', event: 'ny', elite: false, requires: null,
      unlock: { type: 'none' },
      desc: 'Петарды, ракеты и салют Биста.',
      items: [
        ['sparkler', '🎆', 'Бенгальский огонь', 'common',
          '50 урона и поджог босса.',
          { type: 'fireball', damage: 50, dps: 4, seconds: 4 }],
        ['firecracker', '💥', 'Петарда', 'rare',
          '300 урона и оглушение на 2 сек.',
          { type: 'stun', seconds: 2, damage: 300 }],
        ['rocket', '🎇', 'Ракета', 'epic',
          '500 урона в случайную точку.', { type: 'damage', amount: 500 }],
        ['roman_candle', '🌠', 'Римская свеча', 'legendary',
          '5 выстрелов по 200 урона.', { type: 'salute', hits: 5, amount: 200 }],
        ['beast_salute', '🎆', 'Салют Биста', 'mythic',
          '3000 урона и ослепление босса на 5 сек.',
          { type: 'salute', hits: 1, amount: 3000, blind: 5 }]
      ]
    }
  ],

  // Предметы-награды за новогодних боссов.
  REWARD_ITEMS: {
    santa_bag: {
      id: 'santa_bag', kind: 'artifact', name: 'Мешок Санты', icon: '🎁',
      rarity: 'legendary', rarityName: 'ЛЕГЕНДАРНЫЙ', color: '#ffd400',
      desc: 'Раз за бой: подарок — 300 урона боссу или +30% HP.',
      effect: { type: 'gift', damage: 300, heal: 0.3 },
      weight: 1, caseId: 'ny_rewards', category: 'weapon'
    },
    ice_heart: {
      id: 'ice_heart', kind: 'artifact', name: 'Ледяное сердце', icon: '💙',
      rarity: 'legendary', rarityName: 'ЛЕГЕНДАРНЫЙ', color: '#8ef0ff',
      desc: 'При получении урона 15% шанс заморозить босса на 2 сек.',
      effect: { type: 'iceHeart', chance: 0.15, seconds: 2 },
      weight: 1, caseId: 'ny_rewards', category: 'transform'
    },
    red_nose: {
      id: 'red_nose', kind: 'artifact', name: 'Красный нос', icon: '🔴',
      rarity: 'legendary', rarityName: 'ЛЕГЕНДАРНЫЙ', color: '#ff3b3b',
      desc: '+20% скорости и +10% урона на весь бой.',
      effect: { type: 'transform', seconds: 999, damageMul: 1.1, speedMul: 1.2 },
      weight: 1, caseId: 'ny_rewards', category: 'transform'
    },
    elf_hammer: {
      id: 'elf_hammer', kind: 'artifact', name: 'Молот Эльфа', icon: '🔨',
      rarity: 'legendary', rarityName: 'ЛЕГЕНДАРНЫЙ', color: '#2f7a3a',
      desc: '20% шанс оглушить босса на 1 сек при ударе.',
      effect: { type: 'stun', seconds: 1, chance: 0.2 },
      weight: 1, caseId: 'ny_rewards', category: 'weapon'
    },
    eternal_branch: {
      id: 'eternal_branch', kind: 'artifact', name: 'Вечная ветка', icon: '🌿',
      rarity: 'legendary', rarityName: 'ЛЕГЕНДАРНЫЙ', color: '#3ddc84',
      desc: 'Удары поджигают босса: 4 урона/с в течение 4 сек.',
      effect: { type: 'fireball', damage: 0, dps: 4, seconds: 4 },
      weight: 1, caseId: 'ny_rewards', category: 'weapon'
    },
    winter_crown: {
      id: 'winter_crown', kind: 'artifact', name: 'Корона Зимы', icon: '👑',
      rarity: 'ultra', rarityName: 'УЛЬТРА', color: '#ffffff',
      desc: '+25% урона по замороженным, иммунитет к замедлению.',
      effect: { type: 'frostCrown', seconds: 12, damageMul: 1.25 },
      weight: 1, caseId: 'ny_rewards', category: 'transform'
    }
  },

  BANNER: 'НОВОГОДНИЙ ИВЕНТ · 15 ДЕКАБРЯ — 15 ЯНВАРЯ',

  active(now) {
    const params = new URLSearchParams(window.location.search);
    const flag = params.get('ny');
    if (flag === '1') return true;
    if (flag === '0') return false;
    const date = now || new Date();
    const month = date.getMonth();
    const day = date.getDate();
    if (month === 11 && day >= 15) return true;
    if (month === 0 && day <= 15) return true;
    return false;
  },

  ensureProfile(profile) {
    const target = profile || (MB.Game && MB.Game.profile);
    if (!target) return null;
    let ny = target.ny;
    if (!ny || typeof ny !== 'object') ny = target.ny = {};
    if (!Array.isArray(ny.bosses)) ny.bosses = [];
    if (!ny.minigames || typeof ny.minigames !== 'object') ny.minigames = {};
    ny.skin = !!ny.skin;
    ny.title = !!ny.title;
    ['tree', 'santa', 'gifts', 'fireworks'].forEach(function (id) {
      const row = ny.minigames[id] || {};
      ny.minigames[id] = {
        plays: Math.max(0, parseInt(row.plays, 10) || 0),
        best: Math.max(0, parseInt(row.best, 10) || 0)
      };
    });
    return target;
  },

  // Новогодние боссы и арены не попадают в обычные списки хаба.
  register() {
    if (this.registered) return;
    if (!this.active()) return;
    this.registered = true;
    if (MB.Artifacts && MB.Artifacts.CASES) {
      this.CASES.forEach(function (def) {
        const exists = MB.Artifacts.CASES.some(function (row) { return row.id === def.id; });
        if (!exists) MB.Artifacts.CASES.push(def);
      });
      MB.Artifacts.buildCases();
    }
  },

  bossIds() {
    return this.BOSSES.map(function (def) { return def.id; });
  },

  def(id) {
    for (let i = 0; i < this.BOSSES.length; i += 1) {
      if (this.BOSSES[i].id === id) return this.BOSSES[i];
    }
    return null;
  },

  isFinal(id) {
    const def = this.def(id);
    return !!(def && def.final);
  },

  // Финальный босс открывается после победы над остальными шестью.
  unlockedFinal() {
    const p = this.ensureProfile();
    if (!p) return false;
    const cleared = p.ny.bosses.filter(function (id) {
      return id !== 'ny_beast_frost';
    });
    return cleared.length >= this.BOSSES.length - 1;
  },

  markKilled(profile, id) {
    const p = this.ensureProfile(profile);
    if (!p || !id) return;
    if (p.ny.bosses.indexOf(id) < 0) p.ny.bosses.push(id);
    if (id === 'ny_beast_frost') {
      p.ny.skin = true;
      p.ny.title = true;
      if (MB.Titles && MB.Titles.unlock) MB.Titles.unlock(p, 'ny_conqueror');
    }
  },

  rewardOf(id) {
    const def = this.def(id);
    return def ? (def.reward || 0) : 0;
  },

  itemOf(id) {
    return this.REWARD_ITEMS[id] || null;
  },

  el(id) {
    return document.getElementById(id);
  },

  // Показ кнопки ивента в меню.
  syncMenu() {
    const btn = this.el('btn-ny');
    if (!btn) return;
    const on = this.active();
    btn.classList.toggle('is-hidden', !on);
    if (on) btn.textContent = '🎄 НОВОГОДНИЙ ИВЕНТ';
  },

  open() {
    if (!this.active()) {
      if (MB.UI && MB.UI.toast) MB.UI.toast('ИВЕНТ ИДЁТ С 15 ДЕКАБРЯ ПО 15 ЯНВАРЯ', 'warn');
      return;
    }
    this.register();
    this.render();
    if (MB.UI) MB.UI.show('ny');
  },

  close() {
    if (MB.UI) MB.UI.show('menu');
  },

  render() {
    const box = this.el('ny-bosses');
    if (!box) return;
    const p = this.ensureProfile();
    const bosses = p ? p.ny.bosses : [];
    const status = this.el('ny-status');
    if (status) {
      status.textContent = 'ИВЕНТ АКТИВЕН · ПОБЕЖДЕНО ' + bosses.length + ' / ' +
        this.BOSSES.length;
    }
    box.textContent = '';
    const self = this;
    this.BOSSES.forEach(function (def) {
      const cleared = bosses.indexOf(def.id) >= 0;
      const locked = def.final && !self.unlockedFinal();
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'ny-boss-card' + (cleared ? ' is-cleared' : '') +
        (locked ? ' is-locked' : '');
      card.style.setProperty('--ny-color', def.color || '#ffd400');
      const icon = document.createElement('b');
      icon.className = 'ny-boss-icon';
      icon.textContent = def.icon;
      const info = document.createElement('span');
      info.className = 'ny-boss-info';
      const name = document.createElement('b');
      name.textContent = def.name;
      const hp = document.createElement('small');
      hp.textContent = 'HP ' + Number(def.hp).toLocaleString('ru-RU') + ' · урон ×' +
        def.damageScale;
      const desc = document.createElement('em');
      desc.textContent = def.desc;
      info.appendChild(name);
      info.appendChild(hp);
      info.appendChild(desc);
      const side = document.createElement('span');
      side.className = 'ny-boss-side';
      const reward = document.createElement('b');
      reward.textContent = MB.Utils.formatMoney(def.reward || 0);
      const state = document.createElement('small');
      state.textContent = cleared ? 'ПОБЕЖДЁН' : (locked ? 'НУЖНЫ 6 БОССОВ' : 'В БОЙ');
      side.appendChild(reward);
      side.appendChild(state);
      card.appendChild(icon);
      card.appendChild(info);
      card.appendChild(side);
      if (!locked) {
        card.addEventListener('click', function () {
          if (MB.Audio) MB.Audio.sfx('portal');
          if (MB.Game && MB.Game.startBoss) MB.Game.startBoss(def.id);
        });
      }
      box.appendChild(card);
    });

    const mgBox = this.el('ny-minigames');
    if (!mgBox) return;
    mgBox.textContent = '';
    const list = (MB.Minigames && MB.Minigames.LIST) || [];
    list.forEach(function (row) {
      const stat = (p && p.ny.minigames[row.id]) || { plays: 0, best: 0 };
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ny-minigame-card';
      btn.innerHTML = '';
      const icon = document.createElement('b');
      icon.textContent = row.icon;
      const name = document.createElement('span');
      name.textContent = row.name;
      const info = document.createElement('small');
      info.textContent = 'ИГР: ' + stat.plays + ' · РЕКОРД: ' + stat.best;
      btn.appendChild(icon);
      btn.appendChild(name);
      btn.appendChild(info);
      btn.addEventListener('click', function () {
        if (MB.Minigames) MB.Minigames.launch(row.id);
      });
      mgBox.appendChild(btn);
    });
  },

  init() {
    this.syncMenu();
    this.ensureProfile();
  }
};
