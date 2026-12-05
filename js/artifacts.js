/* ============================================================================
   artifacts.js — 9 эксклюзивных кейсов и 48 активных артефактов.
   ========================================================================== */
window.MB = window.MB || {};

MB.Artifacts = {
  RARITY: {
    common: { name: 'ОБЫЧНЫЙ', color: '#9aa3ad', weight: 55 },
    rare: { name: 'РЕДКИЙ', color: '#4de8d0', weight: 25 },
    epic: { name: 'ЭПИЧЕСКИЙ', color: '#b06cff', weight: 12 },
    legendary: { name: 'ЛЕГЕНДАРНЫЙ', color: '#ffd400', weight: 6 },
    mythic: { name: 'МИФИЧЕСКИЙ', color: '#ff3b3b', weight: 1.5 },
    ultra: { name: 'УЛЬТРА', color: '#ffffff', weight: 0.5 }
  },
  CASES: [
    {
      id: 'fire', name: 'СТИХИЯ ОГНЯ', cost: 1000000, icon: '🔥', color: '#ff6a2a',
      unlock: { type: 'kills', value: 20 },
      desc: 'Огонь, лава и метеориты. Доступен после 20 побед над боссами.',
      items: [
        ['extinguisher', '🧯', 'Огнетушитель Биста', 'common',
          'Тушит босса на 3 секунды — он не атакует.', { type: 'stun', seconds: 3 }],
        ['fireball', '🔥', 'Огненный шар', 'rare',
          '200 урона и поджог босса: 50 урона/с 5 секунд.',
          { type: 'fireball', damage: 200, dps: 50, seconds: 5 }],
        ['volcano', '🌋', 'Извержение вулкана', 'epic',
          'Арена горит 10 секунд: босс получает 100 урона/с.',
          { type: 'lava', seconds: 10, dps: 100 }],
        ['meteors', '☄️', 'Метеоритный дождь', 'legendary',
          '5 метеоритов по 500 урона.', { type: 'meteors', count: 5, damage: 500 }],
        ['phoenix', '🐉', 'Призыв Феникса', 'mythic',
          'Феникс 30 секунд автоматически атакует босса.',
          { type: 'summon', kind: 'phoenix', seconds: 30, dps: 150 }]
      ]
    },
    {
      id: 'ice', name: 'ЛЕДЯНОЙ ШТОРМ', cost: 1000000, icon: '❄️', color: '#8ef0ff',
      unlock: { type: 'winter' },
      desc: 'Доступен только во время морозного ивента.',
      items: [
        ['ice_cannon', '❄️', 'Ледяная пушка', 'common',
          'Замораживает босса на 2 секунды.', { type: 'freeze', seconds: 2 }],
        ['snowstorm', '🌨️', 'Снежная буря', 'rare',
          'Замедляет босса на 50% на 10 секунд.', { type: 'slow', seconds: 10, factor: 0.5 }],
        ['snowman', '⛄', 'Снеговик-защитник', 'epic',
          'Блокирует 3 следующие атаки босса.', { type: 'shield', blocks: 3 }],
        ['ice_wall', '🏔️', 'Ледяная стена', 'legendary',
          '10 секунд отражает 50% урона босса обратно.',
          { type: 'reflect', seconds: 10, percent: 0.5 }],
        ['frost_king', '👑', 'Король Мороза', 'ultra',
          'Полностью замораживает босса на 15 секунд.', { type: 'freeze', seconds: 15 }]
      ]
    },
    {
      id: 'electro', name: 'ЭЛЕКТРОШОК', cost: 800000, icon: '⚡', color: '#ffe36a',
      unlock: { type: 'kills', value: 40 },
      desc: 'Молнии и роботы. Доступен после 40 побед над боссами.',
      items: [
        ['shocker', '🔋', 'Электрошокер', 'common',
          '50 урона и оглушение на 1 секунду.', { type: 'stun', seconds: 1, damage: 50 }],
        ['zeus', '⚡', 'Молния Зевса', 'rare',
          'Мгновенно наносит 300 урона.', { type: 'damage', amount: 300, lightning: true }],
        ['storm_cloud', '🌩️', 'Грозовое облако', 'epic',
          'Облако бьёт босса молнией каждые 2 секунды по 100 урона.',
          { type: 'cloud', seconds: 12, tick: 2, damage: 100 }],
        ['magnet', '🧲', 'Магнитное поле', 'legendary',
          'Автоматически собирает бонусы на арене.', { type: 'magnet' }],
        ['robo_army', '🤖', 'Робо-армия', 'ultra',
          '10 роботов атакуют босса 20 секунд.',
          { type: 'summon', kind: 'robots', count: 10, seconds: 20, dps: 300 }]
      ]
    },
    {
      id: 'time', name: 'ПОВЕЛИТЕЛЬ ВРЕМЕНИ', cost: 700000, icon: '🌀', color: '#8ef0ff',
      unlock: { type: 'none' },
      desc: 'Замедляй, останавливай и откатывай время.',
      items: [
        ['stopwatch', '⏱️', 'Секундомер', 'common',
          'Замедляет босса вдвое на 3 секунды.', { type: 'slow', seconds: 3, factor: 0.5 }],
        ['hourglass', '⏳', 'Песочные часы', 'rare',
          'Останавливает босса на 5 секунд.', { type: 'timeStop', seconds: 5 }],
        ['time_machine', '🔄', 'Машина времени', 'epic',
          'Отматывает 20% максимального HP босса.', { type: 'rewind', percent: 0.2 }],
        ['chaos_alarm', '⏰', 'Будильник хаоса', 'legendary',
          'Ускоряет атаки игрока в 3 раза на 10 секунд.',
          { type: 'attackSpeed', seconds: 10, factor: 3 }],
        ['time_keeper', '🕰️', 'Хранитель времени', 'ultra',
          'Даёт 3 бесплатные атаки подряд.', { type: 'extraHits', count: 3 }]
      ]
    },
    {
      id: 'transform', name: 'ТРАНСФОРМАЦИЯ', cost: 1000000, icon: '🎭', color: '#b06cff',
      unlock: { type: 'none' },
      desc: 'Стань волком, орлом, драконом, демоном или самим Бистом.',
      items: [
        ['wolf', '🐺', 'Маска волка', 'common',
          '15 секунд: +50% урона и +30% скорости.',
          { type: 'transform', seconds: 15, damageMul: 1.5, speedMul: 1.3 }],
        ['eagle', '🦅', 'Крылья орла', 'rare',
          '10 секунд полёта и уклонения от атак.',
          { type: 'transform', seconds: 10, speedMul: 1.5, invuln: true }],
        ['dragon', '🐉', 'Драконья чешуя', 'epic',
          '20 секунд: дыхание огнём, 500 урона/с.',
          { type: 'dragon', seconds: 20, dps: 500 }],
        ['demon', '👹', 'Демоническая форма', 'legendary',
          '30 секунд: ×2 урона, но −20% HP.',
          { type: 'transform', seconds: 30, damageMul: 2, maxHpMul: 0.8 }],
        ['beast', '🌟', 'Форма Биста', 'ultra',
          '10 секунд: атаки мгновенно убивают.',
          { type: 'transform', seconds: 10, execute: true }]
      ]
    },
    {
      id: 'chaos', name: 'ХАОС И ВЗРЫВЫ', cost: 401000, icon: '💣', color: '#ff3b3b',
      unlock: { type: 'none' },
      desc: 'Бомбы, динамит и чёрная дыра.',
      items: [
        ['bomb_ball', '🎈', 'Шарик-бомба', 'common',
          'Взрывается у босса: 150 урона.', { type: 'damage', amount: 150 }],
        ['dynamite', '🧨', 'Динамитная шашка', 'rare',
          '3 шашки взрываются через 5 секунд по 400 урона.',
          { type: 'bombs', count: 3, delay: 5, damage: 400 }],
        ['cluster', '💣', 'Кассетная бомба', 'epic',
          '20 бомб по 100 урона.', { type: 'bombs', count: 20, delay: 1, damage: 100 }],
        ['nuke', '☢️', 'Ядерная боеголовка', 'legendary',
          '5000 урона боссу и 500 урона тебе.',
          { type: 'nuke', damage: 5000, selfDamage: 500 }],
        ['blackhole', '🌌', 'Чёрная дыра', 'ultra',
          'Засасывает босса на 10 секунд, 1000 урона/с.',
          { type: 'blackhole', seconds: 10, dps: 1000 }]
      ]
    },
    {
      id: 'army', name: 'АРМИЯ ДРУЗЕЙ', cost: 600000, icon: '👥', color: '#7aff9a',
      unlock: { type: 'none' },
      desc: 'Призывай помощников, клонов и целую армию.',
      items: [
        ['robo_helper', '🤖', 'Робо-помощник', 'common',
          'Робот 20 секунд наносит 50 урона/с.',
          { type: 'summon', kind: 'robot', seconds: 20, dps: 50 }],
        ['ninja', '🥷', 'Ниндзя-тень', 'rare',
          'Ниндзя 30 секунд атакует босса.',
          { type: 'summon', kind: 'ninja', seconds: 30, dps: 120 }],
        ['hero', '🦸', 'Супергерой', 'epic',
          'Герой 40 секунд защищает и блокирует 3 атаки.',
          { type: 'hero', seconds: 40, blocks: 3 }],
        ['clones', '👯', 'Клоны Биста', 'legendary',
          '5 клонов 15 секунд наносят твой урон.',
          { type: 'summon', kind: 'clones', count: 5, seconds: 15 }],
        ['world_army', '🌍', 'Мировая армия', 'ultra',
          '100 NPC атакуют босса 60 секунд.',
          { type: 'summon', kind: 'army', count: 100, seconds: 60, dps: 1000 }]
      ]
    },
    {
      id: 'roulette', name: 'РУЛЕТКА СУДЬБЫ', cost: 1400000, icon: '🎲', color: '#ffd400',
      unlock: { type: 'drop', chance: 0.01 },
      desc: 'Самый редкий кейс: 1% после победы над боссом или покупка за $1 400 000.',
      items: [
        ['slot_machine', '🎰', 'Слот-машина', 'common',
          'Случайно: 500 урона боссу или 100 урона тебе.', { type: 'slot' }],
        ['joker', '🃏', 'Джокер', 'rare',
          'Меняет текущее HP игрока и босса местами.', { type: 'swapHp' }],
        ['circus', '🎪', 'Цирк хаоса', 'epic',
          'Случайный урон от 1 до 1000 по боссу.',
          { type: 'randomDamage', min: 1, max: 1000 }],
        ['death_scythe', '💀', 'Коса Смерти', 'legendary',
          'Убивает босса при HP ниже 20%, иначе отнимает 50% HP игрока.',
          { type: 'execute', threshold: 0.2 }],
        ['reality_reset', '🌌', 'Перезагрузка реальности', 'ultra',
          'Сбрасывает бой: оба 100% HP, тебе +100% урона на 30 секунд.',
          { type: 'reset', seconds: 30 }]
      ]
    },
    {
      id: 'cult', name: 'АРТЕФАКТЫ КУЛЬТА', cost: 750000, icon: '📿', color: '#ff4fd8',
      unlock: { type: 'none' },
      desc: 'Тайная группировка ищет «особенных людей». Их артефакты и помощники из деревни могут помочь и тебе.',
      items: [
        ['klex', '🧹', 'Клекс', 'common',
          'Помощник отвлекает босса: точность −20% на 10 секунд.',
          { type: 'distract', seconds: 10, accuracy: 0.8 }, 'summon'],
        ['charm', '📿', 'Загадочный Кулон', 'rare',
          'Смертельный удар оставляет 1 HP и даёт щит на 5 секунд. 1 раз за бой.',
          { type: 'deathSave', shield: 5 }, 'transform'],
        ['grandma_pie', '🥧', 'Бабушкин пирожок', 'rare',
          'Восстанавливает 30% HP и даёт +15% скорости атаки на 5 секунд.',
          { type: 'heal', percent: 0.3, attackSpeed: 1.15, seconds: 5 }, 'transform'],
        ['heaven_eye', '👁️', 'Глаз с Небес', 'epic',
          'Луч на 300 урона. Босс промахивается следующие 3 атаки.',
          { type: 'eye', damage: 300, blind: 3 }, 'weapon'],
        ['terracotta_advice', '🧠', 'Совет Деда Терракота', 'epic',
          'Подсказка о тяжёлой атаке: блок и −20% защиты босса на 10 секунд.',
          { type: 'hint', seconds: 10, defense: 0.2, blocks: 1 }, 'transform'],
        ['stranger_mask', '🎭', 'Маска Незнакомца', 'legendary',
          'Босс теряет цель на 8 секунд и бьёт по своим иллюзиям.',
          { type: 'decoy', seconds: 8 }, 'transform'],
        ['rainbow_cat', '🐈', 'Дух Разноцветного Кота', 'legendary',
          '3 быстрых удара крадут 10% HP босса и лечат тебя.',
          { type: 'catSteal', hits: 3, percent: 0.1 }, 'summon'],
        ['special_seal', '🌀', 'Печать Особенного', 'mythic',
          '15 секунд весь получаемый урон превращается в лечение.',
          { type: 'healOnDamage', seconds: 15 }, 'transform']
      ]
    }
  ],

  CATEGORIES: {
    weapon: { name: 'ОРУЖИЕ', icon: '⚔️', key: 'Z' },
    summon: { name: 'ПРИЗЫВ', icon: '🐾', key: 'X' },
    transform: { name: 'ПЕРЕВОПЛОЩЕНИЕ', icon: '🎭', key: 'C' },
    army: { name: 'АРМИЯ', icon: '🛡️', key: '4' }
  },
  CATEGORY_ORDER: ['weapon', 'summon', 'transform', 'army'],

  categoryFor(row, effect) {
    if (row && row[6] && this.CATEGORIES[row[6]]) return row[6];
    const e = effect || {};
    if (e.type === 'summon') {
      return ['robots', 'clones', 'army'].indexOf(e.kind) >= 0 ? 'army' : 'summon';
    }
    if (e.type === 'hero' || e.type === 'distract' || e.type === 'catSteal') {
      return 'summon';
    }
    if (['shield', 'reflect', 'attackSpeed', 'transform', 'dragon', 'reset',
      'heal', 'hint', 'decoy', 'healOnDamage', 'deathSave'].indexOf(e.type) >= 0) {
      return 'transform';
    }
    return 'weapon';
  },

  buildCases() {
    const out = {};
    this.CASES.forEach((def) => {
      const items = def.items.map((row) => {
        const rarity = this.RARITY[row[3]] || this.RARITY.common;
        return {
          id: row[0], kind: 'artifact', name: row[2], icon: row[1],
          rarity: row[3], rarityName: rarity.name, color: rarity.color,
          desc: row[4], effect: row[5], weight: rarity.weight || 1, caseId: def.id,
          category: this.categoryFor(row, row[5])
        };
      });
      out[def.id] = {
        id: def.id, name: def.name, cost: def.cost, icon: def.icon,
        color: def.color, desc: def.desc, kind: 'mixed',
        elite: def.event ? false : (def.elite !== false),
        requires: def.event ? null : (def.requires === undefined ? 'mansion' : def.requires),
        event: def.event || null,
        unlock: def.unlock, items: items
      };
    });
    MB.Data.eliteCases = out;
    return out;
  },

  ensureProfile(profile) {
    const target = profile || (MB.Game && MB.Game.profile);
    if (!target) return null;
    if (!target.artifacts || typeof target.artifacts !== 'object') target.artifacts = {};
    const a = target.artifacts;
    if (!Array.isArray(a.owned)) a.owned = [];
    if (!a.counts || typeof a.counts !== 'object') a.counts = {};
    if (Array.isArray(a.slots)) {
      const legacy = a.slots;
      a.slots = { weapon: null, summon: null, transform: null, army: null };
      legacy.forEach((id) => {
        if (!id) return;
        const item = this.itemById(id);
        if (item && item.category && !a.slots[item.category]) {
          a.slots[item.category] = id;
        }
      });
    }
    if (!a.slots || typeof a.slots !== 'object') {
      a.slots = { weapon: null, summon: null, transform: null, army: null };
    }
    this.CATEGORY_ORDER.forEach(function (category) {
      if (a.slots[category] === undefined) a.slots[category] = null;
    });
    if (!isFinite(a.bossKills)) a.bossKills = 0;
    if (!isFinite(a.rouletteTokens)) a.rouletteTokens = 0;
    return target;
  },

  itemById(id) {
    if (MB.NewYear && MB.NewYear.REWARD_ITEMS && MB.NewYear.REWARD_ITEMS[id]) {
      return MB.NewYear.REWARD_ITEMS[id];
    }
    const cases = (MB.Data && MB.Data.eliteCases) || {};
    let found = null;
    Object.keys(cases).forEach(function (key) {
      if (found) return;
      found = cases[key].items.filter(function (item) {
        return item.id === id;
      })[0] || null;
    });
    return found;
  },

  owned(profile, id) {
    const target = this.ensureProfile(profile);
    return !!(target && target.artifacts.owned.indexOf(id) >= 0);
  },

  count(profile, id) {
    const target = this.ensureProfile(profile);
    return target ? Math.max(0, parseInt(target.artifacts.counts[id], 10) || 0) : 0;
  },

  grant(profile, item) {
    const target = this.ensureProfile(profile);
    if (!target || !item) return null;
    const a = target.artifacts;
    const duplicate = a.owned.indexOf(item.id) >= 0;
    a.owned.push(item.id);
    a.counts[item.id] = this.count(target, item.id) + 1;
    const category = item.category || this.categoryFor(null, item.effect);
    if (category && !a.slots[category]) a.slots[category] = item.id;
    if (duplicate && MB.UI && MB.UI.toast) {
      MB.UI.toast('ПОВТОРКА АРТЕФАКТА: ' + item.name + ' ×' + a.counts[item.id], 'info');
    }
    return { item: item, duplicate: duplicate, count: a.counts[item.id] };
  },

  equippedId(profile, category) {
    const target = this.ensureProfile(profile);
    return target && target.artifacts.slots ? target.artifacts.slots[category] || null : null;
  },

  isEquipped(profile, id) {
    const target = this.ensureProfile(profile);
    if (!target || !id) return false;
    return this.CATEGORY_ORDER.some(function (category) {
      return target.artifacts.slots[category] === id;
    });
  },

  equip(profile, category, id) {
    const target = this.ensureProfile(profile);
    if (!target || !this.CATEGORIES[category]) return false;
    if (id) {
      const item = this.itemById(id);
      if (!item || item.category !== category || !this.owned(target, id)) return false;
    }
    target.artifacts.slots[category] = id || null;
    return true;
  },

  totalKills(profile) {
    const target = this.ensureProfile(profile);
    if (!target) return 0;
    let sum = target.artifacts.bossKills || 0;
    try {
      const kills = target.progress && target.progress.kills;
      if (kills && typeof kills === 'object') {
        Object.keys(kills).forEach(function (id) { sum += Number(kills[id]) || 0; });
      }
    } catch (e) { /* пусто */ }
    return sum;
  },

  winterEvent() {
    if (MB.Winter && MB.Winter.isActive && MB.Winter.isActive()) return true;
    const month = new Date().getMonth();
    return month === 11 || month === 0 || month === 1;
  },

  caseState(def) {
    const profile = MB.Game && MB.Game.profile;
    const target = this.ensureProfile(profile);
    if (!target) return { locked: true, reason: 'НЕТ ПРОФИЛЯ' };
    if (MB.Properties && !MB.Properties.owned(target, 'mansion')) {
      return { locked: true, reason: 'НУЖЕН ОСОБНЯК' };
    }
    const unlock = def.unlock || { type: 'none' };
    if (unlock.type === 'kills' && this.totalKills(target) < unlock.value) {
      return { locked: true, reason: 'НУЖНО ' + unlock.value + ' БОССОВ (' +
        this.totalKills(target) + ')' };
    }
    if (unlock.type === 'winter' && !this.winterEvent()) {
      return { locked: true, reason: 'ЖДИ МОРОЗНЫЙ ИВЕНТ' };
    }
    if (def.id === 'roulette' && target.artifacts.rouletteTokens > 0) {
      return { locked: false, free: true, reason: 'БЕСПЛАТНЫЙ ТОКЕН' };
    }
    return { locked: false, free: false, reason: '' };
  },

  bossKilled(game) {
    const host = game || MB.Game;
    if (!host) return;
    const target = this.ensureProfile(host.profile);
    if (!target) return;
    target.artifacts.bossKills += 1;
    if (Math.random() < 0.01) {
      target.artifacts.rouletteTokens += 1;
      if (MB.UI && MB.UI.toast) {
        MB.UI.toast('🎲 ВЫПАЛ ТОКЕН «РУЛЕТКИ СУДЬБЫ»!', 'good');
      }
    }
    if (host.persistProfile) host.persistProfile();
    this.renderMenu();
  },

  charges(profile, id) {
    return Math.max(1, Math.min(3, this.count(profile, id)));
  },

  startBattle() {
    this.used = {};
    this.zones = [];
    this.pets = [];
    this.pending = [];
    if (MB.Player) {
      MB.Player.deathSaveUsed = false;
      MB.Player.artifactShield = 0;
      MB.Player.artifactReflectT = 0;
      MB.Player.artifactInvulnT = 0;
      MB.Player.artifactDamageMul = 1;
      MB.Player.artifactSpeedMul = 1;
      MB.Player.artifactAttackSpeedFactor = 1;
      MB.Player.artifactExecute = false;
      MB.Player.artifactHpSaved = 0;
    }
    this.renderHud();
  },

  useSlot(category) {
    if (!MB.Game || MB.Game.state !== 'fight') return false;
    if (!this.CATEGORIES[category]) return false;
    const profile = this.ensureProfile();
    if (!profile) return false;
    const id = profile.artifacts.slots[category];
    if (!id || !this.owned(profile, id)) return false;
    const used = this.used[id] || 0;
    if (used >= this.charges(profile, id)) {
      if (MB.UI && MB.UI.toast) MB.UI.toast('АРТЕФАКТ УЖЕ ИСПОЛЬЗОВАН В БОЮ', 'warn');
      return false;
    }
    const item = this.itemById(id);
    if (!item) return false;
    this.used[id] = used + 1;
    if (MB.Achievements) MB.Achievements.track('artifactUses', 1);
    this.apply(item);
    this.renderHud();
    return true;
  },

  apply(item) {
    const e = item.effect || {};
    const game = MB.Game;
    const boss = game && game.boss;
    const p = MB.Player;
    const hit = function (amount, kind) {
      if (boss && boss.alive) boss.takeDamage(Math.max(0, Math.round(amount || 0)),
        kind || 'artifact');
    };
    if (MB.UI && MB.UI.toast) MB.UI.toast(item.icon + ' ' + item.name.toUpperCase() + '!', 'good');
    if (MB.Audio && MB.Audio.sfx) MB.Audio.sfx('laser');
    if (MB.Effects && boss) MB.Effects.spark(boss.root.position, item.color, 10, 5);

    switch (e.type) {
      case 'stun':
        if (boss) boss.stunT = Math.max(boss.stunT || 0, e.seconds || 1);
        if (e.damage) hit(e.damage);
        break;
      case 'freeze':
      case 'timeStop':
        if (boss) {
          if (e.type === 'timeStop') boss.timeStopT = Math.max(boss.timeStopT || 0, e.seconds);
          else boss.freezeT = Math.max(boss.freezeT || 0, e.seconds);
        }
        break;
      case 'slow':
        if (boss) {
          boss.artifactSlowT = Math.max(boss.artifactSlowT || 0, e.seconds || 3);
          boss.artifactSlowFactor = Math.min(boss.artifactSlowFactor || 1, e.factor || 0.5);
        }
        break;
      case 'damage':
        hit(e.amount || e.damage || 0);
        if (e.lightning && MB.Effects && boss) {
          MB.Effects.beam(new BABYLON.Vector3(boss.root.position.x,
            boss.root.position.y + 20, boss.root.position.z),
            boss.root.position, '#ffe36a', 0.5);
        }
        break;
      case 'fireball':
        hit(e.damage || 200);
        if (boss) {
          boss.burnT = Math.max(boss.burnT || 0, e.seconds || 5);
          boss.burnDps = Math.max(boss.burnDps || 0, e.dps || 50);
          boss.burnTick = 0;
        }
        break;
      case 'lava':
        this.zones.push({ type: 'lava', t: e.seconds || 10, tick: 0.5,
          dps: e.dps || 100 });
        if (MB.Effects && MB.Game.arena) {
          MB.Effects.telegraphCircle({ x: 0, z: 0 }, MB.Game.arena.half || 30,
            0.1, '#ff6a2a');
        }
        break;
      case 'meteors':
        for (let i = 0; i < (e.count || 5); i += 1) {
          this.pending.push({ t: 0.25 + i * 0.18, fn: function () {
            hit(e.damage || 500);
            if (MB.Effects && boss && boss.root) {
              MB.Effects.burst(boss.root.position, '#ff8a3c', 2);
              MB.Effects.shake(0.35);
            }
          } });
        }
        break;
      case 'cloud':
        this.pets.push({ kind: 'cloud', t: e.seconds || 12, tick: 0,
          dps: e.damage || 100, color: '#8ef0ff' });
        break;
      case 'summon':
        this.pets.push({
          kind: e.kind || 'robot', t: e.seconds || 20, tick: 0,
          dps: e.dps || (e.kind === 'clones' && p ? p.swordDamage() * (e.count || 5) : 50),
          color: '#8ef0ff'
        });
        break;
      case 'hero':
      case 'shield':
        if (p) p.artifactShield = Math.max(p.artifactShield || 0, e.blocks || 3);
        break;
      case 'reflect':
        if (p) {
          p.artifactReflectT = Math.max(p.artifactReflectT || 0, e.seconds || 10);
          p.artifactReflectPercent = Math.max(p.artifactReflectPercent || 0,
            e.percent || 0.5);
        }
        break;
      case 'rewind':
        if (boss && boss.maxHp) {
          boss.hp = Math.max(1, boss.hp - boss.maxHp * (e.percent || 0.2));
          if (MB.UI && MB.UI.setBossBar) {
            MB.UI.setBossBar(boss.def, boss.hp, boss.maxHp, boss.phase);
          }
        }
        break;
      case 'attackSpeed':
        if (p) {
          p.artifactAttackSpeedT = Math.max(p.artifactAttackSpeedT || 0, e.seconds || 10);
          p.artifactAttackSpeedFactor = Math.max(p.artifactAttackSpeedFactor || 1,
            e.factor || 3);
        }
        break;
      case 'extraHits':
        for (let i = 0; i < (e.count || 3); i += 1) {
          hit(p ? p.swordDamage() : 100);
        }
        break;
      case 'transform':
        if (p) {
          p.artifactDamageT = Math.max(p.artifactDamageT || 0, e.seconds || 10);
          p.artifactDamageMul = Math.max(p.artifactDamageMul || 1, e.damageMul || 1);
          p.artifactSpeedT = Math.max(p.artifactSpeedT || 0, e.seconds || 10);
          p.artifactSpeedMul = Math.max(p.artifactSpeedMul || 1, e.speedMul || 1);
          if (e.invuln) p.artifactInvulnT = Math.max(p.artifactInvulnT || 0,
            e.seconds || 10);
          if (e.execute) {
            p.artifactExecuteT = Math.max(p.artifactExecuteT || 0, e.seconds || 10);
            p.artifactExecute = true;
          }
          if (e.maxHpMul && e.maxHpMul !== 1) {
            if (!p.artifactHpSaved) p.artifactHpSaved = p.maxHp;
            p.maxHp = Math.max(10, Math.round(p.artifactHpSaved * e.maxHpMul));
            p.hp = Math.min(p.hp, p.maxHp);
            p.artifactHpRestoreT = Math.max(p.artifactHpRestoreT || 0, e.seconds || 10);
          }
        }
        break;

      case 'dragon':
        if (p) {
          p.artifactDragonT = Math.max(p.artifactDragonT || 0, e.seconds || 20);
          p.artifactDragonDps = Math.max(p.artifactDragonDps || 0, e.dps || 500);
        }
        break;
      case 'bombs':
        for (let i = 0; i < (e.count || 3); i += 1) {
          this.pending.push({ t: (e.delay || 1) + i * 0.1, fn: function () {
            hit(e.damage || 100);
            if (MB.Effects && boss) MB.Effects.burst(boss.root.position, '#ff7a3c', 1.6);
          } });
        }
        break;
      case 'nuke':
        hit(e.damage || 5000);
        if (p) p.takeDamage(e.selfDamage || 500, 'artifact', { bypassArmor: true });
        if (MB.Effects) MB.Effects.shake(1.2);
        break;
      case 'blackhole':
        this.zones.push({ type: 'blackhole', t: e.seconds || 10, tick: 0.25,
          dps: e.dps || 1000 });
        break;
      case 'magnet':
        if (MB.Properties && MB.Properties.dogBonus && MB.Properties.dog) {
          MB.Properties.dogBonus(5000);
        } else {
          hit(50);
        }
        if (MB.UI && MB.UI.toast) MB.UI.toast('МАГНИТ СОБРАЛ БОНУСЫ', 'info');
        break;
      case 'slot':
        if (Math.random() < 0.5) hit(500);
        else if (p) p.takeDamage(100, 'artifact', { bypassArmor: true });
        break;
      case 'swapHp':
        if (boss && p) {
          const bossHp = boss.hp;
          boss.hp = Math.max(1, Math.min(boss.maxHp, p.hp));
          p.hp = Math.max(1, Math.min(p.maxHp, bossHp));
          if (MB.UI && MB.UI.setBossBar) {
            MB.UI.setBossBar(boss.def, boss.hp, boss.maxHp, boss.phase);
          }
        }
        break;
      case 'randomDamage':
        hit(MB.Utils.randInt(e.min || 1, e.max || 1000));
        break;
      case 'execute':
        if (boss) {
          if (boss.hp / boss.maxHp < (e.threshold || 0.2)) {
            boss.takeDamage(boss.maxHp * 10, 'artifact');
          } else if (p) {
            p.hp = Math.max(1, Math.round(p.hp * 0.5));
          }
        }
        break;
      case 'reset':
        if (boss) {
          boss.hp = boss.maxHp;
          if (MB.UI && MB.UI.setBossBar) {
            MB.UI.setBossBar(boss.def, boss.hp, boss.maxHp, boss.phase);
          }
        }
        if (p) {
          p.hp = p.maxHp;
          p.artifactDamageT = e.seconds || 30;
          p.artifactDamageMul = 2;
        }
        break;
      // ---------- Новогодние предметы ----------
      case 'salute': {
        const hits = Math.max(1, e.hits || 1);
        const amount = Math.max(1, e.amount || 200);
        for (let i = 0; i < hits; i += 1) {
          this.pending.push({ t: 0.2 + i * 0.16, fn: function () {
            hit(amount, 'firework');
            if (MB.Effects && boss && boss.root) {
              MB.Effects.burst(boss.root.position, '#ffd400', 1.6);
              MB.Audio.sfx('explosion');
            }
          } });
        }
        if (e.blind && boss) {
          boss.blindT = Math.max(boss.blindT || 0, e.blind);
          if (MB.UI && MB.UI.toast) {
            MB.UI.toast('БОСС ОСЛЕПЛЁН НА ' + e.blind + ' СЕК', 'good');
          }
        }
        break;
      }
      case 'execute':
        if (boss && boss.alive && boss.hp <= boss.maxHp * (e.threshold || 0.15)) {
          hit(boss.hp + 1, 'artifact');
          if (MB.UI && MB.UI.toast) MB.UI.toast('ЗВЕЗДА ИСПОЛНИЛА ПРИГОВОР!', 'good');
        } else if (MB.UI && MB.UI.toast) {
          MB.UI.toast('ЗВЕЗДА ЖДЁТ: НУЖНО МЕНЬШЕ ' +
            Math.round((e.threshold || 0.15) * 100) + '% HP', 'warn');
        }
        break;
      case 'gift':
        if (Math.random() < 0.5) {
          hit(e.damage || 300, 'gift');
        } else if (p) {
          p.heal ? p.heal(p.maxHp * (e.heal || 0.3)) : null;
          if (MB.UI && MB.UI.toast) MB.UI.toast('ПОДАРОК: +HP', 'good');
        }
        break;
      case 'frostCrown':
        if (boss) {
          boss.freezeT = Math.max(boss.freezeT || 0, e.seconds || 12);
        }
        if (p) {
          p.artifactDamageT = Math.max(p.artifactDamageT || 0, e.seconds || 12);
          p.artifactDamageMul = Math.max(p.artifactDamageMul || 1, e.damageMul || 1.25);
          p.artifactSlowImmune = Math.max(p.artifactSlowImmune || 0, e.seconds || 12);
        }
        break;
      default:
        hit(50);
        break;
    }
  },

  update(dt) {
    if (!MB.Game || MB.Game.state !== 'fight') return;
    const p = MB.Player;
    const boss = MB.Game.boss;
    if (!p) return;
    ['artifactAttackSpeedT', 'artifactSpeedT', 'artifactInvulnT',
      'artifactReflectT', 'artifactDragonT', 'artifactDamageT',
      'artifactExecuteT', 'artifactHpRestoreT'].forEach((key) => {
      if (p[key] > 0) {
        p[key] = Math.max(0, p[key] - dt);
        if (p[key] <= 0) {
          if (key === 'artifactAttackSpeedT') p.artifactAttackSpeedFactor = 1;
          if (key === 'artifactSpeedT') p.artifactSpeedMul = 1;
          if (key === 'artifactDamageT') p.artifactDamageMul = 1;
          if (key === 'artifactExecuteT') p.artifactExecute = false;
          if (key === 'artifactDragonT') p.artifactDragonDps = 0;
          if (key === 'artifactReflectT') p.artifactReflectPercent = 0;
          if (key === 'artifactHpRestoreT' && p.artifactHpSaved) {
            p.maxHp = p.artifactHpSaved;
            p.hp = Math.min(p.hp, p.maxHp);
            p.artifactHpSaved = 0;
          }
        }
      }
    });
    if (p.artifactDragonDps > 0 && boss && boss.alive) {
      this.dragonTick = (this.dragonTick || 0) + dt;
      if (this.dragonTick >= 0.5) {
        this.dragonTick = 0;
        boss.takeDamage(p.artifactDragonDps * 0.5, 'artifact');
        if (MB.Effects) MB.Effects.spark(boss.root.position, '#ff6a2a', 5, 3);
      }
    }
    if (boss && boss.alive) {
      (this.zones || []).forEach((zone) => {
        zone.t -= dt;
        zone.tick -= dt;
        if (zone.tick <= 0) {
          zone.tick = 0.5;
          boss.takeDamage(zone.dps * 0.5, 'artifact');
          if (MB.Effects) {
            MB.Effects.spark(boss.root.position,
              zone.type === 'lava' ? '#ff6a2a' : '#b06cff', 3, 2);
          }
        }
      });
      this.zones = (this.zones || []).filter((zone) => zone.t > 0);
      (this.pets || []).forEach((pet) => {
        pet.t -= dt;
        pet.tick -= dt;
        if (pet.tick <= 0) {
          pet.tick = 1;
          boss.takeDamage(pet.dps, 'artifact');
          if (MB.Effects) MB.Effects.spark(boss.root.position, pet.color, 4, 3);
        }
      });
      this.pets = (this.pets || []).filter((pet) => pet.t > 0);
      (this.pending || []).forEach((task) => {
        task.t -= dt;
        if (task.t <= 0) {
          task.fn();
          task.done = true;
        }
      });
      this.pending = (this.pending || []).filter((task) => !task.done);
    }
    this.hudT = (this.hudT || 0) + dt;
    if (this.hudT >= 0.2) {
      this.hudT = 0;
      this.renderHud();
    }
  },

  init() {
    this.buildCases();
    this.ensureProfile();
    this.used = {};
    this.zones = [];
    this.pets = [];
    this.pending = [];
    this.renderMenu();
    this.renderHud();
  },

  renderMenu() {
    const box = document.getElementById('menu-artifacts');
    if (!box) return;
    const profile = this.ensureProfile();
    if (!profile) return;
    box.textContent = '';
    const loadout = document.getElementById('artifact-loadout');
    if (loadout) {
      loadout.textContent = '';
      const self = this;
      this.CATEGORY_ORDER.forEach(function (category) {
        const id = profile.artifacts.slots[category];
        const meta = self.CATEGORIES[category];
        const label = document.createElement('label');
        label.className = 'opt artifact-slot-opt';
        const span = document.createElement('span');
        span.textContent = meta.icon + ' ' + meta.name + ' (' + meta.key + ')';
        const select = document.createElement('select');
        const empty = document.createElement('option');
        empty.value = '';
        empty.textContent = '— ПУСТО —';
        select.appendChild(empty);
        profile.artifacts.owned.forEach(function (itemId) {
          const item = self.itemById(itemId);
          if (!item || item.category !== category) return;
          const option = document.createElement('option');
          option.value = itemId;
          option.textContent = item.icon + ' ' + item.name;
          if (id === itemId) option.selected = true;
          select.appendChild(option);
        });
        select.addEventListener('change', function () {
          self.equip(profile, category, select.value || null);
          if (MB.Game) MB.Game.persistProfile();
          self.renderMenu();
          self.renderHud();
        });
        label.appendChild(span);
        label.appendChild(select);
        loadout.appendChild(label);
      });
    }
    const owned = profile.artifacts.owned.filter((id) => !!this.itemById(id));
    owned.forEach((id) => {
      const item = this.itemById(id);
      const card = document.createElement('div');
      card.className = 'artifact-card rarity-' + item.rarity;
      card.style.setProperty('--item-color', item.color);
      const icon = document.createElement('b');
      icon.textContent = item.icon;
      const name = document.createElement('span');
      name.textContent = item.name;
      const count = document.createElement('em');
      count.textContent = '×' + this.count(profile, id) + ' · ' + item.rarityName +
        ' · ' + this.CATEGORIES[item.category].name;
      const desc = document.createElement('small');
      desc.textContent = item.desc;
      card.appendChild(icon);
      card.appendChild(name);
      card.appendChild(count);
      card.appendChild(desc);
      box.appendChild(card);
    });
    if (!owned.length) {
      const empty = document.createElement('p');
      empty.className = 'note';
      empty.textContent = 'Открой элитный кейс, чтобы получить артефакты.';
      box.appendChild(empty);
    }
    const status = document.getElementById('artifacts-status');
    if (status) status.textContent = 'СОБРАНО ' + owned.length + ' / 48 · СЛОТОВ 4';
  },

  renderHud() {
    const box = document.getElementById('artifact-slots');
    if (!box) return;
    const profile = this.ensureProfile();
    if (!profile || MB.Game.state !== 'fight') {
      box.classList.add('is-hidden');
      return;
    }
    const slots = profile.artifacts.slots;
    const categories = this.CATEGORY_ORDER.filter(function (category) {
      return !!slots[category];
    });
    box.classList.toggle('is-hidden', !categories.length);
    if (!categories.length) return;
    box.textContent = '';
    const self = this;
    categories.forEach(function (category) {
      const id = slots[category];
      const item = id ? self.itemById(id) : null;
      const meta = self.CATEGORIES[category];
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'artifact-btn';
      button.style.setProperty('--item-color', item ? item.color : '#555');
      const key = document.createElement('small');
      key.textContent = meta.key;
      const icon = document.createElement('b');
      icon.textContent = item ? item.icon : '—';
      const name = document.createElement('span');
      name.textContent = item ? item.name : meta.name;
      const left = document.createElement('em');
      left.textContent = item
        ? (self.charges(profile, id) - (self.used[id] || 0)) + ' зар. · ' + meta.name : '';
      button.appendChild(key);
      button.appendChild(icon);
      button.appendChild(name);
      button.appendChild(left);
      if (item) {
        button.addEventListener('click', function () { self.useSlot(category); });
      }
      box.appendChild(button);
    });
  }
};
