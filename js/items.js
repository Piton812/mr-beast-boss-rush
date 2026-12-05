/* ============================================================================
   items.js — единый каталог предметов, дропы, инвентарь и экипировка.
   ========================================================================== */
window.MB = window.MB || {};

MB.Items = {
  CASE_STYLES: {
    diamond_sword: { shape: 'straight', blade: '#4de8d0', guard: '#9aa4ad', glow: '#9fe8ff' },
    netherite_sword: { shape: 'wide', blade: '#5a4a5e', guard: '#2a2230', glow: '#b06cff' },
    amethyst_sword: { shape: 'crystal', blade: '#b06cff', guard: '#4a3268', glow: '#d9b6ff' },
    crimson_sword: { shape: 'curved', blade: '#ff3b3b', guard: '#4a1010', glow: '#ff8a3c' },
    holy_sword: { shape: 'winged', blade: '#ffd400', guard: '#fff3b2', glow: '#ffffff' },
    ancient_flamberge: { shape: 'flamberge', blade: '#e8f4ff', guard: '#ff3b3b', glow: '#ffffff' },
    iron_armor: { shape: 'armor', blade: '#9aa3ad', guard: '#5e6c73', glow: '#c8d0d8' },
    diamond_armor: { shape: 'armor', blade: '#4de8d0', guard: '#2f8f8a', glow: '#9fe8ff' },
    amethyst_armor: { shape: 'armor', blade: '#b06cff', guard: '#4a3268', glow: '#d9b6ff' },
    crimson_armor: { shape: 'armor', blade: '#ff3b3b', guard: '#4a1010', glow: '#ff8a3c' },
    holy_armor: { shape: 'armor', blade: '#ffd400', guard: '#fff3b2', glow: '#ffffff' }
  },

  EXTRA_ITEMS: [
    { id: 'fire_armor', kind: 'armor', name: 'Огненная броня', rarity: 'mythic', rarityName: 'МИФИЧЕСКАЯ', color: '#ff6a2a', reduce: 0.35, hearts: 4, regen: 0, reflect: 0.25, desc: '+4 сердца, отражает 25% урона.' },
    { id: 'necro_robe', kind: 'armor', name: 'Роба некроманта', rarity: 'epic', rarityName: 'ЭПИЧЕСКАЯ', color: '#b06cff', reduce: 0.2, hearts: 2, regen: 1, desc: 'Реген 1 HP/с.' },
    { id: 'stone_armor', kind: 'armor', name: 'Каменная броня', rarity: 'epic', rarityName: 'ЭПИЧЕСКАЯ', color: '#8a8d92', reduce: 0.3, hearts: 7, regen: 1, desc: '+7 сердец, реген 1 HP/с.' },
    { id: 'honey_armor', kind: 'armor', name: 'Медовая броня', rarity: 'epic', rarityName: 'ЭПИЧЕСКАЯ', color: '#ffd400', reduce: 0.25, hearts: 3, regen: 0, desc: '+3 сердца.' },
    { id: 'storm_armor', kind: 'armor', name: 'Броня бури', rarity: 'legendary', rarityName: 'ЛЕГЕНДАРНАЯ', color: '#dfe8ff', reduce: 0.4, hearts: 3, regen: 0, desc: 'Снижает урон на 40%.' },
    { id: 'void_armor', kind: 'armor', name: 'Броня пустоты', rarity: 'mythic', rarityName: 'МИФИЧЕСКАЯ', color: '#b06cff', reduce: 0.35, hearts: 3, regen: 0, desc: 'Снижает урон, +3 сердца.' },
    { id: 'bark_armor', kind: 'armor', name: 'Кора-броня', rarity: 'epic', rarityName: 'ЭПИЧЕСКАЯ', color: '#7aff9a', reduce: 0.25, hearts: 3, regen: 1, desc: '+3 сердца, реген 1 HP/с.' },
    { id: 'frost_armor', kind: 'armor', name: 'Ледяная броня', rarity: 'legendary', rarityName: 'ЛЕГЕНДАРНАЯ', color: '#4d9dff', reduce: 0.4, hearts: 4, regen: 0, desc: 'Снижает урон на 40%.' },
    { id: 'contract_armor', kind: 'armor', name: 'Броня контракта', rarity: 'legendary', rarityName: 'ЛЕГЕНДАРНАЯ', color: '#ffd400', reduce: 0.45, hearts: 5, regen: 0, desc: 'Снижает урон на 45%.' },
    { id: 'fire_quiver', kind: 'quiver', name: 'Огненный колчан', rarity: 'mythic', rarityName: 'МИФИЧЕСКИЙ', color: '#ff6a2a', shots: 1, effect: 'fire', burn: 4, desc: 'Огненные стрелы.' },
    { id: 'magic_orb', kind: 'quiver', name: 'Магический шар', rarity: 'epic', rarityName: 'ЭПИЧЕСКИЙ', color: '#4d8dff', shots: 1, arrowKind: 'skull', desc: 'Стреляет черепами.' },
    { id: 'magic_quiver', kind: 'quiver', name: 'Волшебный колчан', rarity: 'epic', rarityName: 'ЭПИЧЕСКИЙ', color: '#8a8d92', shots: 3, desc: '3 стрелы за выстрел.' },
    { id: 'hive_quiver', kind: 'quiver', name: 'Улей-колчан', rarity: 'epic', rarityName: 'ЭПИЧЕСКИЙ', color: '#ffd400', shots: 2, effect: 'slow', desc: '2 замедляющие стрелы.' },
    { id: 'void_quiver', kind: 'quiver', name: 'Колчан пустоты', rarity: 'legendary', rarityName: 'ЛЕГЕНДАРНЫЙ', color: '#b06cff', shots: 2, homing: true, desc: '2 самонаводящиеся стрелы.' },
    { id: 'seed_quiver', kind: 'quiver', name: 'Колчан семян', rarity: 'epic', rarityName: 'ЭПИЧЕСКИЙ', color: '#7aff9a', shots: 3, effect: 'slow', desc: '3 замедляющих семени.' },
    { id: 'frost_quiver', kind: 'quiver', name: 'Морозный колчан', rarity: 'legendary', rarityName: 'ЛЕГЕНДАРНЫЙ', color: '#4d9dff', shots: 2, effect: 'freeze', desc: '2 замораживающие стрелы.' },
    { id: 'gold_quiver', kind: 'quiver', name: 'Золотой колчан', rarity: 'legendary', rarityName: 'ЛЕГЕНДАРНЫЙ', color: '#ffd400', shots: 3, effect: 'fire', burn: 4, desc: '3 огненные стрелы.' }
  ],

  EXTRA_ROBOTS: [
    { id: 'fire_robot', kind: 'robot', name: 'Огненный робот-костюм', rarity: 'ultra', rarityName: 'УЛЬТРА', color: '#ff6a2a', flight: 20, refill: 3, reduce: 0.3, hearts: 3, sword: { name: 'Огненный клинок', damage: 140, ult: { name: 'ОГНЕННЫЙ ПОРЫВ', damage: 180, range: 14, arc: 1.7, cooldown: 8, type: 'five' } }, laser: { damage: 90, color: '#ff9a3c' }, desc: 'Полёт 20 с, авто-баллон 3 с, огненный клинок и лазер.' },
    { id: 'death_robot', kind: 'robot', name: 'Смертоносный робот', rarity: 'ultra', rarityName: 'УЛЬТРА', color: '#b06cff', flight: 25, refill: 2, reduce: 0.35, hearts: 3, sword: { name: 'Коса', damage: 160, ult: { name: 'ЖАТВА', damage: 200, range: 13, arc: 2.0, cooldown: 8, type: 'five' } }, laser: { damage: 90, color: '#b06cff' }, desc: 'Коса, черепа, полёт 25 с, авто-баллон 2 с.' },
    { id: 'stone_titan', kind: 'robot', name: 'Каменный титан', rarity: 'ultra', rarityName: 'УЛЬТРА', color: '#6f7377', flight: 15, refill: 5, reduce: 0.45, hearts: 5, sword: { name: 'Дубина голема', damage: 136, ult: { name: 'ГИГАНТСКИЙ УДАР', damage: 300, range: 18, arc: 2.6, cooldown: 9, type: 'slam' } }, laser: { damage: 70, color: '#8a8d92' }, desc: 'Дубина, волшебный колчан, полёт 15 с.' },
    { id: 'hive_robot', kind: 'robot', name: 'Улей-робот', rarity: 'mythic', rarityName: 'МИФИЧЕСКИЙ', color: '#ffd400', flight: 12, refill: 4, reduce: 0.3, hearts: 3, sword: { name: 'Жала', damage: 108, ult: { name: 'РОЙ', damage: 140, range: 11, arc: 1.8, cooldown: 8, type: 'five' } }, laser: { damage: 60, color: '#ffe36a' }, desc: 'Полёт 12 с, авто-баллон 4 с, жала и рой.' },
    { id: 'thunder_robot', kind: 'robot', name: 'Громовой робот', rarity: 'mythic', rarityName: 'МИФИЧЕСКИЙ', color: '#dfe8ff', flight: 18, refill: 3, reduce: 0.35, hearts: 3, sword: { name: 'Копьё', damage: 140, ult: { name: 'ГРОМ', damage: 180, range: 16, arc: 1.5, cooldown: 8, type: 'leap' } }, laser: { damage: 120, color: '#dfe8ff' }, desc: 'Полёт 18 с, авто-баллон 3 с, копьё и молния.' },
    { id: 'shadow_robot', kind: 'robot', name: 'Теневой робот', rarity: 'mythic', rarityName: 'МИФИЧЕСКИЙ', color: '#b06cff', flight: 14, refill: 5, reduce: 0.3, hearts: 3, sword: { name: 'Когти', damage: 136, ult: { name: 'ТЕНЕВОЙ ПРЫЖОК', damage: 165, range: 16, arc: 1.5, cooldown: 7, type: 'leap' } }, laser: { damage: 100, color: '#b06cff' }, desc: 'Полёт 14 с, авто-баллон 5 с, когти.' },
    { id: 'forest_robot', kind: 'robot', name: 'Лесной робот', rarity: 'mythic', rarityName: 'МИФИЧЕСКИЙ', color: '#7aff9a', flight: 15, refill: 5, reduce: 0.3, hearts: 4, sword: { name: 'Корень', damage: 84, ult: { name: 'ПРИТЯЖЕНИЕ', damage: 110, range: 14, arc: 1.4, cooldown: 8, type: 'pull' } }, laser: { damage: 70, color: '#7aff9a' }, desc: 'Полёт 15 с, авто-баллон 5 с, корень.' },
    { id: 'ice_robot', kind: 'robot', name: 'Ледяной робот', rarity: 'ultra', rarityName: 'УЛЬТРА', color: '#4d9dff', flight: 16, refill: 4, reduce: 0.4, hearts: 4, sword: { name: 'Ледяной меч', damage: 150, ult: { name: 'ЛЕДЯНОЙ УДАР', damage: 190, range: 16, arc: 1.8, cooldown: 8, type: 'slam' } }, laser: { damage: 110, color: '#4d9dff' }, desc: 'Полёт 16 с, авто-баллон 4 с, лёд.' },
    { id: 'gold_robot', kind: 'robot', name: 'Золотой робот', rarity: 'ultra', rarityName: 'УЛЬТРА', color: '#ffd400', flight: 20, refill: 3, reduce: 0.4, hearts: 4, sword: { name: 'Клинок контракта', damage: 160, ult: { name: 'КОНТРАКТ', damage: 210, range: 16, arc: 1.8, cooldown: 8, type: 'five' } }, laser: { damage: 130, color: '#ffd400' }, desc: 'Полёт 20 с, авто-баллон 3 с, золото.' },
    { id: 'golem_club', kind: 'sword', name: 'Дубина голема', rarity: 'ultra', rarityName: 'УЛЬТРА', color: '#6f7377', damage: 136, ult: { name: 'ГИГАНТСКИЙ УДАР', damage: 300, range: 18, arc: 2.6, cooldown: 9, type: 'slam' }, style: { shape: 'club', blade: '#6f7377', guard: '#4e5358', glow: '#9aa0a6' }, desc: 'Урон святого меча, гигантский удар.' },
    { id: 'thunder_spear', kind: 'sword', name: 'Громовое копьё', rarity: 'legendary', rarityName: 'ЛЕГЕНДАРНЫЙ', color: '#dfe8ff', damage: 140, effect: 'fire', ult: { name: 'ГРОМ', damage: 180, range: 16, arc: 1.5, cooldown: 8, type: 'leap' }, style: { shape: 'spear', blade: '#dfe8ff', guard: '#ffd400', glow: '#ffffff' }, desc: 'Удар молнией.' },
    { id: 'contract_blade', kind: 'sword', name: 'Клинок контракта', rarity: 'ultra', rarityName: 'УЛЬТРА', color: '#ffd400', damage: 160, ult: { name: 'КОНТРАКТ', damage: 210, range: 16, arc: 1.8, cooldown: 8, type: 'five' }, style: { shape: 'straight', blade: '#ffd400', guard: '#8a5a10', glow: '#fff3b2' }, desc: 'Золотой клинок хранителя.' }
  ],

  LEVIATHAN_ITEMS: [
    { id: 'abyss_armor', kind: 'armor', name: 'Броня Бездны', rarity: 'legendary', rarityName: 'ЛЕГЕНДАРНАЯ', color: '#4dc9ff', reduce: 0.45, hearts: 5, regen: 0, desc: 'Снижает урон на 45%, +5 сердец.' },
    { id: 'tide_robot', kind: 'robot', name: 'Приливный робот', rarity: 'ultra', rarityName: 'УЛЬТРА', color: '#4dc9ff', flight: 20, refill: 4, reduce: 0.4, hearts: 4, sword: { name: 'Приливный клинок', damage: 150, ult: { name: 'ПРИЛИВ', damage: 190, range: 15, arc: 1.8, cooldown: 8, type: 'slam' } }, laser: { damage: 110, color: '#4dc9ff' }, desc: 'Полёт 20 с, авто-баллон 4 с, приливный лазер.' },
    { id: 'leviathan_fang', kind: 'sword', name: 'Клык Левиафана', rarity: 'ultra', rarityName: 'УЛЬТРА', color: '#4dc9ff', damage: 160, effect: 'lifesteal', lifesteal: 0.25, ult: { name: 'ГЛУБИННЫЙ УКУС', damage: 210, range: 16, arc: 1.8, cooldown: 8, type: 'five' }, style: { shape: 'trident', blade: '#4dc9ff', guard: '#0b1f4a', glow: '#ffffff' }, desc: 'Кража жизни 25%, ульта 210.' },
    { id: 'tide_quiver', kind: 'quiver', name: 'Колчан прилива', rarity: 'legendary', rarityName: 'ЛЕГЕНДАРНЫЙ', color: '#4dc9ff', shots: 3, arrowKind: 'lightning', effect: 'fire', burn: 4, desc: '3 стрелы-молнии, огонь 4 секунды.' }
  ],

  RARITY_LOOT: [
    { key: 'common', name: 'ОБЫЧНАЯ', weight: 1.0 },
    { key: 'uncommon', name: 'НЕОБЫЧНАЯ', weight: 0.8 },
    { key: 'rare', name: 'РЕДКАЯ', weight: 0.6 },
    { key: 'epic', name: 'ЭПИЧЕСКАЯ', weight: 0.4 },
    { key: 'mythic', name: 'МИФИЧЕСКАЯ', weight: 0.24 },
    { key: 'legendary', name: 'ЛЕГЕНДАРНАЯ', weight: 0.12 },
    { key: 'ultra', name: 'УЛЬТРА', weight: 0.05 }
  ],

  init() {
    this.catalog = {};
    (this.EXTRA_ITEMS || []).concat(this.EXTRA_ROBOTS || [], this.LEVIATHAN_ITEMS || []).forEach(function (item) {
      MB.Items.catalog[item.id] = item;
    });
    const cases = MB.Data.cases || {};
    Object.keys(cases).forEach(function (key) {
      cases[key].items.forEach(function (item) {
        MB.Items.catalog[item.id] = item;
      });
    });
    Object.keys(MB.Data.bossDrops || {}).forEach(function (bossId) {
      const item = MB.Data.bossDrops[bossId].item;
      if (item) MB.Items.catalog[item.id] = item;
    });
    this.buildBossLoot();
    this.removeArmorHearts();
    this.buildRarityCases();
  },

  // Шесть кейсов по редкости. Пулы собираются из каталога, но БЕЗ вещей боссов:
  // bossDrops, dropTables и сгенерированного bossLoot.
  buildRarityCases() {
    const bossDrops = MB.Data.bossDrops || {};
    const dropTables = MB.Data.dropTables || {};
    const bossLoot = MB.Data.bossLoot || {};
    const excluded = {};
    Object.keys(bossDrops).forEach(function (bossId) {
      const item = bossDrops[bossId] && bossDrops[bossId].item;
      if (item && item.id) excluded[item.id] = true;
    });
    Object.keys(dropTables).forEach(function (bossId) {
      (dropTables[bossId] || []).forEach(function (entry) {
        if (entry && entry.itemId) excluded[entry.itemId] = true;
      });
    });
    Object.keys(bossLoot).forEach(function (bossId) {
      const table = bossLoot[bossId] || {};
      ['armor', 'sword', 'quiver'].forEach(function (kind) {
        (table[kind] || []).forEach(function (item) {
          if (item && item.id) excluded[item.id] = true;
        });
      });
      if (table.robot && table.robot.id) excluded[table.robot.id] = true;
    });

    const byRarity = {
      common: [], uncommon: [], rare: [], epic: [],
      mythic: [], legendary: [], ultra: []
    };
    Object.keys(this.catalog || {}).forEach(function (id) {
      const item = MB.Items.catalog[id];
      if (!item || excluded[item.id]) return;
      if (['sword', 'armor', 'quiver', 'robot'].indexOf(item.kind) < 0) return;
      if (!byRarity[item.rarity]) return;
      byRarity[item.rarity].push(item);
    });

    const defs = [
      {
        id: 'common', name: 'ОБЫЧНЫЙ КЕЙС', cost: 50000, icon: '📦', color: '#9aa3ad',
        rarities: ['common', 'uncommon'],
        desc: 'Обычные и необычные вещи: мечи, броня, колчаны и роботы.'
      },
      {
        id: 'rare', name: 'РЕДКИЙ КЕЙС', cost: 70000, icon: '💎', color: '#4de8d0',
        rarities: ['rare'],
        desc: 'Только редкие вещи: мечи, броня, колчаны и роботы.'
      },
      {
        id: 'epic', name: 'ЭПИЧЕСКИЙ КЕЙС', cost: 100000, icon: '🔮', color: '#b06cff',
        rarities: ['epic'],
        desc: 'Только эпические вещи: мечи, броня, колчаны и роботы.'
      },
      {
        id: 'mythic', name: 'МИФИЧЕСКИЙ КЕЙС', cost: 120000, icon: '🔥', color: '#ff3b3b',
        rarities: ['mythic'],
        desc: 'Только мифические вещи: мечи, броня, колчаны и роботы.'
      },
      {
        id: 'legendary', name: 'ЛЕГЕНДАРНЫЙ КЕЙС', cost: 150000, icon: '👑', color: '#ffd400',
        rarities: ['legendary'],
        desc: 'Только легендарные вещи: мечи, броня, колчаны и роботы.'
      },
      {
        id: 'ultra', name: 'УЛЬТРА КЕЙС', cost: 200000, icon: '🌌', color: '#ffffff',
        rarities: ['ultra'],
        desc: 'Только ультра-вещи: мечи, броня, колчаны и роботы.'
      }
    ];

    const cases = {};
    defs.forEach(function (def) {
      const pool = [];
      def.rarities.forEach(function (rarity) {
        (byRarity[rarity] || []).forEach(function (item) {
          const copy = {};
          Object.keys(item).forEach(function (key) { copy[key] = item[key]; });
          copy.weight = 1;
          pool.push(copy);
        });
      });
      cases[def.id] = {
        id: def.id,
        name: def.name,
        cost: def.cost,
        kind: 'mixed',
        icon: def.icon,
        color: def.color,
        desc: def.desc,
        rarity: def.rarities[0],
        rarities: def.rarities.slice(),
        items: pool
      };
    });
    MB.Data.cases = cases;
    MB.Data.bossItemIds = excluded;
    this.buildEliteCases();
    return cases;
  },

  // Элитные кейсы особняка: только легендарные и ультра вещи.
  buildEliteCases() {
    // Элитные кейсы полностью переехали в artifacts.js:
    // 8 кейсов по 5 активных артефактов, без старого снаряжения.
    if (MB.Artifacts && MB.Artifacts.buildCases) return MB.Artifacts.buildCases();
    MB.Data.eliteCases = {};
    return MB.Data.eliteCases;
  },

  removeArmorHearts() {
    Object.keys(this.catalog).forEach(function (id) {
      const item = MB.Items.catalog[id];
      if (!item || (item.kind !== 'armor' && item.kind !== 'robot')) return;
      // Броня и роботы дают только поглощение урона: без сердец,
      // регенерации и отражения.
      item.hearts = 0;
      item.regen = 0;
      if (item.kind === 'armor') {
        item.reflect = 0;
        item.desc = 'Снижает урон на ' + Math.round((item.reduce || 0) * 100) + '%.';
      }
    });
  },

  buildBossLoot() {
    const bosses = MB.Data.bosses || {};
    MB.Data.bossLoot = {};
    Object.keys(bosses).forEach(function (bossId) {
      const boss = bosses[bossId];
      const short = boss.short || boss.name || bossId;
      const color = boss.accent || boss.color || '#8ef0ff';
      const difficulty = boss.difficulty || 1;
      const armor = [];
      const sword = [];
      const quiver = [];
      MB.Items.RARITY_LOOT.forEach(function (rarity, index) {
        const armorItem = {
          id: bossId + '_armor_' + rarity.key,
          kind: 'armor', name: 'Броня: ' + short + ' (' + rarity.name + ')',
          rarity: rarity.key, rarityName: rarity.name, color: color,
          reduce: Math.min(0.7, 0.1 + index * 0.09),
          hearts: index + 1,
          regen: index >= 4 ? Math.max(3, 9 - index) : 0,
          desc: 'Броня ' + short + ' редкости ' + rarity.name + '.'
        };
        const swordItem = {
          id: bossId + '_sword_' + rarity.key,
          kind: 'sword', name: 'Клинок: ' + short + ' (' + rarity.name + ')',
          rarity: rarity.key, rarityName: rarity.name, color: color,
          damage: 55 + index * 22 + difficulty * 4,
          ult: {
            name: 'УДАР ' + short.toUpperCase(),
            damage: 95 + index * 24 + difficulty * 4,
            range: 12 + index, arc: 1.6 + index * 0.04,
            cooldown: Math.max(6, 9 - index * 0.3), type: 'five'
          },
          style: {
            shape: ['straight', 'wide', 'crystal', 'curved', 'claw', 'winged', 'flamberge'][index],
            blade: color, guard: boss.color || '#3a2a1a', glow: color
          },
          desc: 'Клинок ' + short + ' редкости ' + rarity.name + '.'
        };
        const bossArrow = (boss.id === 'zeus' || boss.id === 'leviathan') ? 'lightning'
          : (boss.id === 'necromancer' ? 'skull' : 'arrow');
        const quiverItem = {
          id: bossId + '_quiver_' + rarity.key,
          kind: 'quiver', name: 'Колчан: ' + short + ' (' + rarity.name + ')',
          rarity: rarity.key, rarityName: rarity.name, color: color,
          shots: 1 + Math.floor(index / 2),
          arrowKind: bossArrow,
          effect: boss.id === 'fire_dragon' || boss.id === 'leviathan' ? 'fire' : null,
          burn: 4,
          style: { shape: 'quiver', blade: boss.color || '#4a3324', guard: color, glow: color },
          desc: 'Колчан ' + short + ' редкости ' + rarity.name + '.'
        };
        armor.push(armorItem);
        sword.push(swordItem);
        quiver.push(quiverItem);
        MB.Items.catalog[armorItem.id] = armorItem;
        MB.Items.catalog[swordItem.id] = swordItem;
        MB.Items.catalog[quiverItem.id] = quiverItem;
      });

      const table = (MB.Data.dropTables || {})[bossId] || [];
      let robot = null;
      for (let i = 0; i < table.length; i += 1) {
        const entry = MB.Items.byId(table[i].itemId);
        if (entry && entry.kind === 'robot') { robot = entry; break; }
      }
      if (!robot) {
        robot = {
          id: bossId + '_robot', kind: 'robot', name: 'Робот: ' + short,
          rarity: 'legendary', rarityName: 'ЛЕГЕНДАРНЫЙ', color: color,
          flight: 18, refill: 3, reduce: 0.4, hearts: 4,
          sword: { name: 'Клинок ' + short, damage: 150, ult: { name: 'УДАР', damage: 190, range: 15, arc: 1.8, cooldown: 8, type: 'slam' } },
          laser: { damage: 100, color: color },
          desc: 'Единственный робот ' + short + '.'
        };
        MB.Items.catalog[robot.id] = robot;
      }

      const pool = [];
      armor.forEach(function (item) { pool.push({ item: item, weight: 0.1 + MB.Items.RARITY_LOOT.find(function (r) { return r.key === item.rarity; }).weight }); });
      sword.forEach(function (item) { pool.push({ item: item, weight: 0.1 + MB.Items.RARITY_LOOT.find(function (r) { return r.key === item.rarity; }).weight }); });
      quiver.forEach(function (item) { pool.push({ item: item, weight: 0.1 + MB.Items.RARITY_LOOT.find(function (r) { return r.key === item.rarity; }).weight }); });
      pool.push({ item: robot, weight: bossId === 'contract_keeper' ? 0.3 : 0.6 });
      MB.Data.bossLoot[bossId] = { armor: armor, sword: sword, quiver: quiver, robot: robot, pool: pool };
    });
  },

  all(kind) {
    const out = [];
    Object.keys(this.catalog).forEach(function (id) {
      const item = MB.Items.catalog[id];
      if (!kind || item.kind === kind) out.push(item);
    });
    return out;
  },

  byId(id) {
    if (!id) return null;
    const direct = this.catalog[id];
    if (direct) return direct;
    const mapped = this.legacyId(id);
    return mapped !== id ? (this.catalog[mapped] || null) : null;
  },

  // Старые id предметов «Ба-робота» после переименования в «Трафик робота».
  legacyId(id) {
    if (!id) return id;
    if (/^ba_robot(_|$)/.test(id)) return id.replace(/^ba_robot/, 'traffic_robot');
    return id;
  },

  style(item) {
    if (!item) return null;
    return this.CASE_STYLES[item.id] || item.style || {
      shape: item.kind === 'quiver' ? 'quiver' : 'straight',
      blade: item.color || '#d8f4ff',
      guard: '#5a4a3a',
      glow: item.color || '#ffffff'
    };
  },

  power(item) {
    if (!item) return 0;
    if (item.kind === 'sword') {
      return (item.damage || 0) + (item.ult ? (item.ult.damage || 0) * 0.5 : 0);
    }
    if (item.kind === 'armor') {
      return (item.reduce || 0) * 100 + (item.hearts || 0) * 4 + (item.regen || 0) * 2;
    }
    if (item.kind === 'quiver') {
      return 40 + (item.shots || 1) * 20 + (item.burn ? 15 : 0) + (item.arrowKind === 'lightning' ? 30 : 0);
    }
    if (item.kind === 'robot') {
      return 60 + (item.flight || 0) * 3 + (item.reduce || 0) * 80 +
        (item.hearts || 0) * 4 + ((item.sword && item.sword.damage) || 0) * 0.5 +
        ((item.laser && item.laser.damage) || 0) * 0.3;
    }
    return 0;
  },

  ensureProfile(profile) {
    if (!profile) return profile;
    if (!profile.collection) profile.collection = [];
    if (!profile.loadout) profile.loadout = { sword: null, armor: null, quiver: null, robot: null };
    if (profile.loadout.quiver === undefined) profile.loadout.quiver = null;
    if (profile.loadout.robot === undefined) profile.loadout.robot = null;
    if (!profile.counts || typeof profile.counts !== 'object') profile.counts = {};

    // Миграция старых id предметов (ba_robot_* → traffic_robot_*) и количеств.
    const mapped = [];
    profile.collection.forEach(function (id) {
      const next = MB.Items.legacyId(id);
      if (!next || mapped.indexOf(next) >= 0) return;
      mapped.push(next);
      if (profile.counts[next] == null) profile.counts[next] = 1;
    });
    Object.keys(profile.counts).forEach(function (id) {
      const next = MB.Items.legacyId(id);
      if (next !== id) {
        profile.counts[next] = (parseInt(profile.counts[next], 10) || 0) +
          (parseInt(profile.counts[id], 10) || 0);
        delete profile.counts[id];
      }
      const n = parseInt(profile.counts[next], 10) || 0;
      if (n > 0) {
        if (mapped.indexOf(next) < 0) mapped.push(next);
        profile.counts[next] = n;
      } else {
        delete profile.counts[next];
      }
    });
    profile.collection = mapped;
    ['sword', 'armor', 'quiver', 'robot'].forEach(function (kind) {
      profile.loadout[kind] = MB.Items.legacyId(profile.loadout[kind]);
    });
    return profile;
  },

  owned(profile, id) {
    return !!(profile && profile.collection && profile.collection.indexOf(id) >= 0);
  },

  // Сколько копий предмета лежит в инвентаре (повторки складываются).
  count(profile, id) {
    if (!profile || !id) return 0;
    this.ensureProfile(profile);
    return Math.max(0, parseInt(profile.counts[id], 10) || 0);
  },

  equipped(profile, kind) {
    this.ensureProfile(profile);
    return this.byId(profile.loadout[kind]);
  },

  equip(profile, kind, id) {
    this.ensureProfile(profile);
    const item = this.byId(id);
    if (!item || item.kind !== kind) return null;
    if (!this.owned(profile, id)) return null;
    profile.loadout[kind] = id;
    return item;
  },

  best(profile, kind) {
    this.ensureProfile(profile);
    const owned = this.all(kind).filter(function (item) {
      return MB.Items.owned(profile, item.id);
    });
    if (!owned.length) return null;
    return owned.reduce(function (best, item) {
      return !best || MB.Items.power(item) > MB.Items.power(best) ? item : best;
    }, null);
  },

  grant(profile, item, force) {
    if (!item) return null;
    this.ensureProfile(profile);
    const have = this.count(profile, item.id);
    const duplicate = have > 0;
    profile.counts[item.id] = have + 1;
    if (profile.collection.indexOf(item.id) < 0) profile.collection.push(item.id);
    const current = this.equipped(profile, item.kind);
    const stronger = force || !current || this.power(item) > this.power(current);
    if (stronger) profile.loadout[item.kind] = item.id;
    return {
      item: item, equipped: stronger, current: current,
      duplicate: duplicate, count: have + 1
    };
  },

  // Цена продажи одной копии: зависит от редкости и типа предмета.
  sellPrice(item) {
    if (!item) return 0;
    const base = {
      common: 1000, uncommon: 2500, rare: 5000, epic: 10000,
      mythic: 20000, legendary: 35000, ultra: 60000
    }[item.rarity];
    if (!base) return 500;
    const mult = item.kind === 'robot' ? 1.5 : (item.kind === 'armor' ? 1.2 : 1);
    return Math.max(500, Math.round((base * mult) / 500) * 500);
  },

  // Продажа одной копии в постоянный кошелёк.
  // Последнюю надетую копию продавать нельзя — сначала нужно надеть другое.
  sell(profile, id) {
    this.ensureProfile(profile);
    const item = this.byId(id);
    if (!item) return { ok: false, reason: 'item' };
    const have = this.count(profile, id);
    if (have <= 0) return { ok: false, reason: 'empty', item: item };
    const equipped = profile.loadout[item.kind] === id;
    if (equipped && have <= 1) {
      return { ok: false, reason: 'equipped', item: item };
    }
    const price = this.sellPrice(item);
    const left = have - 1;
    if (left > 0) {
      profile.counts[id] = left;
    } else {
      delete profile.counts[id];
      const index = profile.collection.indexOf(id);
      if (index >= 0) profile.collection.splice(index, 1);
      if (profile.loadout[item.kind] === id) profile.loadout[item.kind] = null;
    }
    profile.wallet = Math.max(0, (parseInt(profile.wallet, 10) || 0) + price);
    profile.sold = Math.max(0, (parseInt(profile.sold, 10) || 0) + price);
    return { ok: true, item: item, price: price, left: left };
  },

  rollBossDrop(bossId, random, forceItem) {
    const def = (MB.Data.bossDrops || {})[bossId];
    if (!def) return null;
    const roll = typeof random === 'function' ? random() : Math.random();
    if (!forceItem && roll >= def.chance) return null;
    return forceItem || def.item;
  },

  statLine(item) {
    if (!item) return '—';
    if (item.kind === 'sword') {
      let text = 'Урон ' + item.damage;
      if (item.effect) text += ' · ' + this.effectName(item.effect);
      if (item.ult) text += ' · Ульта ' + item.ult.damage;
      return text;
    }
    if (item.kind === 'quiver') {
      let text = (item.shots || 1) + ' стрел(а)';
      if (item.arrowKind === 'lightning') text += ' · молнии';
      else if (item.arrowKind === 'skull') text += ' · черепа';
      if (item.effect) text += ' · ' + this.effectName(item.effect);
      return text;
    }
    if (item.kind === 'robot') {
      let text = 'Полёт ' + (item.flight || 0) + ' с';
      text += ' · баллон ' + (item.refill ? 'авто ' + item.refill + ' с' : '$' + (item.balloonCost || 10000));
      if (item.sword) text += ' · меч ' + item.sword.damage;
      if (item.laser) text += ' · лазер ' + item.laser.damage;
      return text;
    }
    let text = 'Урон −' + Math.round((item.reduce || 0) * 100) + '%';
    if (item.hearts) text += ' · +' + item.hearts + ' ♥';
    if (item.regen) text += ' · реген ' + item.regen + ' с';
    return text;
  },

  effectName(effect) {
    if (effect === 'fire') return 'огонь 4 с';
    if (effect === 'lifesteal') return 'кража жизни';
    if (effect === 'mutation') return 'мутация';
    return effect || '';
  }
};

MB.Items.init();
