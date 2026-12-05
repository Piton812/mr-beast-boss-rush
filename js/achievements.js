/* ============================================================================
   achievements.js — постоянные достижения с наградами и очками (AP).
   Хранятся в profile.achievements = { owned, stats, points }.
   В мультиплеере не начисляются.
   ========================================================================== */
window.MB = window.MB || {};

MB.Achievements = {
  GROUPS: [
    { id: 'battle', name: 'БОИ' },
    { id: 'skill', name: 'МАСТЕРСТВО' },
    { id: 'collection', name: 'КОЛЛЕКЦИИ' },
    { id: 'economy', name: 'ЭКОНОМИКА' },
    { id: 'secrets', name: 'СЕКРЕТЫ' },
    { id: 'style', name: 'СТИЛЬ' }
  ],

  LIST: [
    // ---------- БОИ ----------
    {
      id: 'first_blood', group: 'battle', icon: '🩸', name: 'Первая кровь',
      desc: 'Победить первого босса', points: 5, reward: { money: 5000 },
      test: function (c) { return c.kills >= 1; },
      progress: function (c) { return Math.min(c.kills, 1) + ' / 1'; }
    },
    {
      id: 'dragon_slayer', group: 'battle', icon: '🐉', name: 'Драконоборец',
      desc: 'Победить Огненного дракона', points: 10, reward: { money: 10000 },
      test: function (c) { return c.dragonKills >= 1; },
      progress: function (c) { return (c.dragonKills >= 1 ? 1 : 0) + ' / 1'; }
    },
    {
      id: 'leviathan_tamer', group: 'battle', icon: '🌊', name: 'Укротитель Левиафана',
      desc: 'Победить Левиафана', points: 10, reward: { money: 10000 },
      test: function (c) { return c.leviathanKills >= 1; },
      progress: function (c) { return (c.leviathanKills >= 1 ? 1 : 0) + ' / 1'; }
    },
    {
      id: 'floor_karl', group: 'battle', icon: '🏗️', name: 'Этаж Карла',
      desc: 'Пройти этаж 2 полностью', points: 25, reward: { money: 50000 },
      test: function (c) { return c.floors.indexOf(2) >= 0; },
      progress: function (c) { return c.floors.indexOf(2) >= 0 ? 'ПРОЙДЕН' : 'НЕ ПРОЙДЕН'; }
    },
    {
      id: 'floor_titans', group: 'battle', icon: '☁️', name: 'Небесные титаны',
      desc: 'Пройти этаж 3 полностью', points: 25, reward: { money: 50000 },
      test: function (c) { return c.floors.indexOf(3) >= 0; },
      progress: function (c) { return c.floors.indexOf(3) >= 0 ? 'ПРОЙДЕН' : 'НЕ ПРОЙДЕН'; }
    },
    {
      id: 'floor_runes', group: 'battle', icon: '🔯', name: 'Рунный зал',
      desc: 'Пройти этаж 4 полностью', points: 30, reward: { money: 60000 },
      test: function (c) { return c.floors.indexOf(4) >= 0; },
      progress: function (c) { return c.floors.indexOf(4) >= 0 ? 'ПРОЙДЕН' : 'НЕ ПРОЙДЕН'; }
    },
    {
      id: 'all_bosses', group: 'battle', icon: '👑', name: 'Двадцать пять',
      desc: 'Победить всех 25 боссов', points: 50,
      reward: { money: 100000, case: 'ultra' },
      test: function (c) { return c.kills >= 25; },
      progress: function (c) { return Math.min(c.kills, 25) + ' / 25'; }
    },
    {
      id: 'keeper_down', group: 'battle', icon: '🗝️', name: 'Хранитель пал',
      desc: 'Победить Хранителя Контракта', points: 40, reward: { money: 75000 },
      test: function (c) { return c.keeperKills >= 1; },
      progress: function (c) { return (c.keeperKills >= 1 ? 1 : 0) + ' / 1'; }
    },
    {
      id: 'veteran_arena', group: 'battle', icon: '🎖️', name: 'Ветеран арены',
      desc: 'Пройти режим ветерана', points: 40, reward: { money: 80000 },
      test: function (c) { return c.veteran; },
      progress: function (c) { return c.veteran ? 'ПРОЙДЕН' : 'НЕ ПРОЙДЕН'; }
    },

    // ---------- МАСТЕРСТВО ----------
    {
      id: 'flawless', group: 'skill', icon: '🛡️', name: 'Без царапины',
      desc: 'Победить босса без урона', points: 15, reward: { money: 20000 },
      test: function (c) { return c.flawless >= 1; },
      progress: function (c) { return (c.flawless >= 1 ? 1 : 0) + ' / 1'; }
    },
    {
      id: 'lightning', group: 'skill', icon: '⚡', name: 'Молния',
      desc: 'Победить босса за 10 секунд', points: 10, reward: { money: 15000 },
      test: function (c) { return c.fast >= 1; },
      progress: function (c) { return (c.fast >= 1 ? 1 : 0) + ' / 1'; }
    },
    {
      id: 'combo_machine', group: 'skill', icon: '🌪️', name: 'Комбо-машина',
      desc: 'Сделать 25 комбо-ударов', points: 15, reward: { money: 20000 },
      test: function (c) { return c.combos >= 25; },
      progress: function (c) { return Math.min(c.combos, 25) + ' / 25'; }
    },
    {
      id: 'perfect_finish', group: 'skill', icon: '🎯', name: 'Идеальное добивание',
      desc: 'Успешно пройти 5 QTE', points: 20, reward: { money: 25000 },
      test: function (c) { return c.qteSuccess >= 5; },
      progress: function (c) { return Math.min(c.qteSuccess, 5) + ' / 5'; }
    },
    {
      id: 'dancer', group: 'skill', icon: '🕺', name: 'Танцор',
      desc: 'Уклониться от 25 атак', points: 15, reward: { money: 15000 },
      test: function (c) { return c.dodges >= 25; },
      progress: function (c) { return Math.min(c.dodges, 25) + ' / 25'; }
    },
    {
      id: 'shield_bearer', group: 'skill', icon: '🪖', name: 'Щитоносец',
      desc: 'Принять 50 ударов под щитом', points: 15, reward: { money: 15000 },
      test: function (c) { return c.blocks >= 50; },
      progress: function (c) { return Math.min(c.blocks, 50) + ' / 50'; }
    },
    {
      id: 'clean_hands', group: 'skill', icon: '🧪', name: 'Чистые руки',
      desc: 'Победить босса без зелий', points: 20, reward: { money: 25000 },
      test: function (c) { return c.noPotionKills >= 1; },
      progress: function (c) { return (c.noPotionKills >= 1 ? 1 : 0) + ' / 1'; }
    },
    {
      id: 'one_blade', group: 'skill', icon: '⚔️', name: 'Один клинок',
      desc: 'Победить босса только мечом', points: 20, reward: { money: 25000 },
      test: function (c) { return c.meleeOnlyKills >= 1; },
      progress: function (c) { return (c.meleeOnlyKills >= 1 ? 1 : 0) + ' / 1'; }
    },
    {
      id: 'only_bow', group: 'skill', icon: '🏹', name: 'Только лук',
      desc: 'Победить босса только луком', points: 20, reward: { money: 25000 },
      test: function (c) { return c.bowOnlyKills >= 1; },
      progress: function (c) { return (c.bowOnlyKills >= 1 ? 1 : 0) + ' / 1'; }
    },

    // ---------- КОЛЛЕКЦИИ ----------
    {
      id: 'collector_10', group: 'collection', icon: '🎒', name: 'Коллекционер',
      desc: 'Собрать 10 предметов', points: 10, reward: { money: 10000 },
      test: function (c) { return c.items >= 10; },
      progress: function (c) { return Math.min(c.items, 10) + ' / 10'; }
    },
    {
      id: 'full_kit', group: 'collection', icon: '🧰', name: 'Полный комплект',
      desc: 'Надеть меч, броню, колчан и робота', points: 20, reward: { money: 30000 },
      test: function (c) { return c.gearComplete; },
      progress: function (c) { return c.gearComplete ? 'НАДЕТО' : c.gearSlots + ' / 4'; }
    },
    {
      id: 'artificer', group: 'collection', icon: '🔮', name: 'Артефактор',
      desc: 'Собрать 10 артефактов', points: 25, reward: { money: 40000 },
      test: function (c) { return c.artifacts >= 10; },
      progress: function (c) { return Math.min(c.artifacts, 10) + ' / 10'; }
    },
    {
      id: 'relic_keeper', group: 'collection', icon: '🏺', name: 'Хранитель реликвий',
      desc: 'Собрать все 48 артефактов', points: 60,
      reward: { money: 150000, case: 'ultra' },
      test: function (c) { return c.artifacts >= 48; },
      progress: function (c) { return Math.min(c.artifacts, 48) + ' / 48'; }
    },
    {
      id: 'pet_house', group: 'collection', icon: '🐾', name: 'Питомник',
      desc: 'Собрать всех 4 питомцев', points: 30, reward: { money: 60000 },
      test: function (c) { return c.pets >= 4; },
      progress: function (c) { return Math.min(c.pets, 4) + ' / 4'; }
    },
    {
      id: 'max_evolution', group: 'collection', icon: '🐲', name: 'Максимальная эволюция',
      desc: 'Прокачать питомца до 25 уровня', points: 25, reward: { money: 50000 },
      test: function (c) { return c.petMax >= 25; },
      progress: function (c) { return Math.min(c.petMax, 25) + ' / 25'; }
    },

    // ---------- ЭКОНОМИКА ----------
    {
      id: 'million', group: 'economy', icon: '💰', name: 'Первый миллион',
      desc: 'Забрать $1 000 000 за всё время', points: 25, reward: { money: 50000 },
      test: function (c) { return c.earned >= 1000000; },
      progress: function (c) { return MB.Utils.formatMoney(Math.min(c.earned, 1000000)) + ' / $1 000 000'; }
    },
    {
      id: 'big_score', group: 'economy', icon: '💎', name: 'Крупный куш',
      desc: 'Забрать $250 000 за один забег', points: 40, reward: { money: 100000 },
      hidden: true,
      test: function (c) { return c.bestRun >= 250000; },
      progress: function (c) { return MB.Utils.formatMoney(Math.min(c.bestRun, 250000)) + ' / $250 000'; }
    },
    {
      id: 'mansion', group: 'economy', icon: '🏰', name: 'Особняк Биста',
      desc: 'Купить особняк Биста', points: 15, reward: { money: 30000 },
      test: function (c) { return c.mansion; },
      progress: function (c) { return c.mansion ? 'КУПЛЕН' : 'НЕ КУПЛЕН'; }
    },

    // ---------- СЕКРЕТЫ ----------
    {
      id: 'starfall', group: 'secrets', icon: '⭐', name: 'Звездопад',
      desc: 'Поймать падающую звезду', points: 10, reward: { money: 10000 },
      hidden: true,
      test: function (c) { return c.secrets.indexOf('star') >= 0; },
      progress: function (c) { return c.secrets.indexOf('star') >= 0 ? 'НАЙДЕНО' : '???'; }
    },
    {
      id: 'cursed_chest', group: 'secrets', icon: '🧰', name: 'Проклятый сундук',
      desc: 'Открыть проклятый сундук', points: 10, reward: { money: 10000 },
      hidden: true,
      test: function (c) { return c.secrets.indexOf('chest') >= 0; },
      progress: function (c) { return c.secrets.indexOf('chest') >= 0 ? 'НАЙДЕНО' : '???'; }
    },
    {
      id: 'bench_rest', group: 'secrets', icon: '🪑', name: 'Скамейка',
      desc: 'Найти скамейку Hollow Knight', points: 10, reward: { money: 10000 },
      hidden: true,
      test: function (c) { return c.secrets.indexOf('bench') >= 0; },
      progress: function (c) { return c.secrets.indexOf('bench') >= 0 ? 'НАЙДЕНО' : '???'; }
    },
    {
      id: 'all_secrets', group: 'secrets', icon: '🗿', name: 'Все пасхалки',
      desc: 'Найти все 3 пасхалки', points: 20, reward: { money: 40000 },
      test: function (c) { return c.secrets.length >= 3; },
      progress: function (c) { return Math.min(c.secrets.length, 3) + ' / 3'; }
    },
    {
      id: 'all_cameos', group: 'secrets', icon: '👥', name: 'Все персонажи',
      desc: 'Найти всех 4 персонажей', points: 20, reward: { money: 40000 },
      test: function (c) { return c.cameos.length >= 4; },
      progress: function (c) { return Math.min(c.cameos.length, 4) + ' / 4'; }
    },

    // ---------- СТИЛЬ ----------
    {
      id: 'streamer', group: 'style', icon: '🎥', name: 'Стример',
      desc: 'Включить стрим и получить донат', points: 10, reward: { money: 10000 },
      test: function (c) { return c.streams >= 1 && c.streamDonations >= 1; },
      progress: function (c) { return c.streams >= 1 ? (c.streamDonations >= 1 ? 'ГОТОВО' : 'ЖДЁМ ДОНАТ') : 'СТРИМ НЕ ВКЛЮЧЁН'; }
    },
    {
      id: 'artifact_user', group: 'style', icon: '🧿', name: 'Артефактор-практик',
      desc: 'Применить 10 артефактов в бою', points: 15, reward: { money: 20000 },
      test: function (c) { return c.artifactUses >= 10; },
      progress: function (c) { return Math.min(c.artifactUses, 10) + ' / 10'; }
    },
    {
      id: 'duelist', group: 'style', icon: '⚔️', name: 'Дуэлянт',
      desc: 'Выиграть дуэль боссов в наблюдателе', points: 15, reward: { money: 15000 },
      test: function (c) { return c.duelWins >= 1; },
      progress: function (c) { return (c.duelWins >= 1 ? 1 : 0) + ' / 1'; }
    }
  ],

  ensureProfile(profile) {
    const target = profile || (MB.Game && MB.Game.profile);
    if (!target) return null;
    let a = target.achievements;
    if (!a || typeof a !== 'object') a = target.achievements = {};
    if (!Array.isArray(a.owned)) a.owned = [];
    const clean = [];
    a.owned.forEach(function (id) {
      if (!MB.Achievements.def(id)) return;
      if (clean.indexOf(id) >= 0) return;
      clean.push(id);
    });
    a.owned = clean;
    if (!a.stats || typeof a.stats !== 'object') a.stats = {};
    ['combos', 'qteSuccess', 'qteFail', 'dodges', 'blocks', 'artifactUses',
      'streams', 'streamDonations', 'duelWins', 'noPotionKills',
      'meleeOnlyKills', 'bowOnlyKills', 'nyBossKills'].forEach(function (key) {
      a.stats[key] = Math.max(0, parseInt(a.stats[key], 10) || 0);
    });
    let points = 0;
    a.owned.forEach(function (id) {
      const def = MB.Achievements.def(id);
      if (def) points += def.points || 0;
    });
    a.points = points;
    return target;
  },

  def(id) {
    for (let i = 0; i < this.LIST.length; i += 1) {
      if (this.LIST[i].id === id) return this.LIST[i];
    }
    return null;
  },

  owned(profile, id) {
    const target = this.ensureProfile(profile);
    return !!(target && target.achievements.owned.indexOf(id) >= 0);
  },

  visibleList() {
    const nyOn = !!(MB.NewYear && MB.NewYear.active && MB.NewYear.active());
    return this.LIST.filter(function (def) {
      return !def.event || nyOn || MB.Achievements.owned(MB.Game && MB.Game.profile, def.id);
    });
  },

  context(profile) {
    const p = this.ensureProfile(profile) || {};
    const a = p.achievements || { stats: {} };
    const s = a.stats || {};
    const prog = p.progress || {};
    const kills = prog.kills || {};
    function sum(obj) {
      let total = 0;
      Object.keys(obj || {}).forEach(function (key) {
        total += Math.max(0, parseInt(obj[key], 10) || 0);
      });
      return total;
    }
    const stats = (p.titles && p.titles.stats) || {};
    const collection = Array.isArray(p.collection) ? p.collection : [];
    const art = p.artifacts || {};
    const artOwned = Array.isArray(art.owned) ? art.owned : [];
    let counted = 0;
    let nyCounted = 0;
    artOwned.forEach(function (id) {
      const item = MB.Artifacts && MB.Artifacts.itemById ? MB.Artifacts.itemById(id) : null;
      if (item && item.event) nyCounted += 1;
      else counted += 1;
    });
    const petsOwned = p.pets && p.pets.owned ? Object.keys(p.pets.owned) : [];
    let petMax = 0;
    petsOwned.forEach(function (id) {
      const lvl = MB.Pets && MB.Pets.level ? MB.Pets.level(p, id) : 0;
      if (lvl > petMax) petMax = lvl;
    });
    const loadout = p.loadout || {};
    const gearSlots = ['sword', 'armor', 'quiver', 'robot'].filter(function (kind) {
      return !!loadout[kind];
    }).length;
    const recordsTotal = MB.Game && MB.Game.records ? Math.max(0, MB.Game.records.total || 0) : 0;
    const wallet = Math.max(0, parseInt(p.wallet, 10) || 0);
    const spent = Math.max(0, parseInt(p.spent, 10) || 0);
    return {
      kills: sum(kills),
      dragonKills: Math.max(0, parseInt(kills.fire_dragon, 10) || 0),
      leviathanKills: Math.max(0, parseInt(kills.leviathan, 10) || 0),
      keeperKills: Math.max(0, parseInt(kills.contract_keeper, 10) || 0),
      floors: (Array.isArray(prog.floors) ? prog.floors : []).map(Number),
      flawless: Math.max(0, parseInt(stats.flawlessKills, 10) || 0),
      fast: Math.max(0, parseInt(stats.fastKills, 10) || 0),
      items: collection.length + counted,
      gearSlots: gearSlots,
      gearComplete: gearSlots >= 4,
      artifacts: counted,
      nyArtifacts: nyCounted,
      pets: petsOwned.length,
      petMax: petMax,
      secrets: (p.secrets && Array.isArray(p.secrets.found)) ? p.secrets.found.slice() : [],
      cameos: (p.cameos && Array.isArray(p.cameos.found)) ? p.cameos.found.slice() : [],
      mansion: !!(p.properties && p.properties.mansion),
      veteran: !!prog.veteranCleared,
      earned: Math.max(recordsTotal, wallet + spent),
      bestRun: MB.Game && MB.Game.records ? Math.max(0, MB.Game.records.best || 0) : 0,
      streams: s.streams || 0,
      streamDonations: s.streamDonations || 0,
      combos: s.combos || 0,
      qteSuccess: s.qteSuccess || 0,
      dodges: s.dodges || 0,
      blocks: s.blocks || 0,
      artifactUses: s.artifactUses || 0,
      duelWins: s.duelWins || 0,
      noPotionKills: s.noPotionKills || 0,
      meleeOnlyKills: s.meleeOnlyKills || 0,
      bowOnlyKills: s.bowOnlyKills || 0,
      nyBossKills: s.nyBossKills || 0
    };
  },

  check(profile) {
    if (this.disabled) return [];
    const p = this.ensureProfile(profile);
    if (!p) return [];
    const ctx = this.context(p);
    const a = p.achievements;
    const nyOn = !!(MB.NewYear && MB.NewYear.active && MB.NewYear.active());
    const unlocked = [];
    const self = this;
    this.LIST.forEach(function (def) {
      if (a.owned.indexOf(def.id) >= 0) return;
      if (def.event === 'ny' && !nyOn) return;
      let ok = false;
      try { ok = !!def.test(ctx); } catch (e) { ok = false; }
      if (!ok) return;
      if (self.unlock(p, def)) unlocked.push(def);
    });
    if (unlocked.length) {
      if (MB.Game && MB.Game.persistProfile) MB.Game.persistProfile();
      if (MB.UI && MB.UI.setProfile) MB.UI.setProfile(p);
    }
    return unlocked;
  },

  unlock(profile, def) {
    const p = this.ensureProfile(profile);
    if (!p || !def) return false;
    const a = p.achievements;
    if (a.owned.indexOf(def.id) >= 0) return false;
    a.owned.push(def.id);
    a.points += def.points || 0;
    const reward = def.reward || {};
    if (reward.money) {
      p.wallet = Math.max(0, (parseInt(p.wallet, 10) || 0) + reward.money);
    }
    if (reward.case && MB.Cases && MB.Cases.grantFreeCase) {
      MB.Cases.grantFreeCase(p, reward.case, 1);
    }
    this.announce(def);
    if (MB.Audio && MB.Audio.sfx) MB.Audio.sfx('victory');
    return true;
  },

  announce(def) {
    if (!def || !MB.UI || !MB.UI.toast) return;
    const reward = def.reward || {};
    let text = '🏆 ДОСТИЖЕНИЕ: ' + def.name;
    if (reward.money) text += ' · +' + MB.Utils.formatMoney(reward.money);
    if (reward.case) text += ' · +КЕЙС';
    this.toastQueue = (this.toastQueue || 0) + 1;
    const delay = 260 * this.toastQueue;
    const self = this;
    setTimeout(function () { MB.UI.toast(text, 'good'); }, delay);
    setTimeout(function () { self.toastQueue = 0; }, delay + 700);
  },

  rewardText(def, secret) {
    if (secret) return 'НАГРАДА СКРЫТА';
    const r = (def && def.reward) || {};
    const parts = [];
    if (r.money) parts.push('+' + MB.Utils.formatMoney(r.money));
    if (r.case) {
      const c = MB.Cases && MB.Cases.caseById ? MB.Cases.caseById(r.case) : null;
      parts.push('+' + (c ? c.name : String(r.case).toUpperCase()) + ' КЕЙС');
    }
    return parts.join(' · ') || 'БЕЗ НАГРАДЫ';
  },

  // Счётчики из игровых событий. Проверка отложена на 180 мс.
  track(key, amount) {
    const p = MB.Game && MB.Game.profile;
    if (!p || !key) return 0;
    if (MB.Game && MB.Game.mp) return 0;
    const profile = this.ensureProfile(p);
    if (!profile) return 0;
    const a = profile.achievements;
    const add = Math.max(0, Math.round(Number(amount) || 1));
    if (!add) return 0;
    a.stats[key] = Math.max(0, (parseInt(a.stats[key], 10) || 0) + add);
    if (!this.pending) {
      this.pending = true;
      const self = this;
      setTimeout(function () {
        self.pending = false;
        if (MB.Game && MB.Game.profile) self.check(MB.Game.profile);
      }, 180);
    }
    return a.stats[key];
  },

  onBossKill(info) {
    const p = MB.Game && MB.Game.profile;
    if (!p || (MB.Game && MB.Game.mp)) return [];
    const target = this.ensureProfile(p);
    if (!target) return [];
    const a = target.achievements;
    const d = info || {};
    if (d.ny) a.stats.nyBossKills += 1;
    if (d.noPotions) a.stats.noPotionKills += 1;
    const by = d.damageBy || null;
    if (by) {
      const kinds = Object.keys(by).filter(function (k) { return (by[k] || 0) > 0; });
      const total = kinds.reduce(function (n, k) { return n + by[k]; }, 0) || 1;
      const isMelee = function (k) { return /^melee|^fire-melee|^combo/.test(k); };
      const isBow = function (k) { return /^arrow|^fire-arrow/.test(k); };
      const hasMelee = kinds.some(isMelee);
      const hasBow = kinds.some(isBow);
      const other = kinds.filter(function (k) { return !isMelee(k) && !isBow(k); })
        .reduce(function (n, k) { return n + by[k]; }, 0);
      if (other <= total * 0.001) {
        if (hasMelee && !hasBow) a.stats.meleeOnlyKills += 1;
        if (hasBow && !hasMelee) a.stats.bowOnlyKills += 1;
      }
    }
    return this.check(p);
  },

  renderMenu(profile) {
    const box = document.getElementById('menu-achievements');
    if (!box) return;
    const p = this.ensureProfile(profile || (MB.Game && MB.Game.profile));
    if (!p) return;
    const a = p.achievements;
    const list = this.visibleList();
    const status = document.getElementById('achievements-status');
    if (status) {
      status.textContent = 'ОТКРЫТО ' + a.owned.length + ' / ' + list.length +
        ' · ' + a.points + ' AP';
    }
    const ctx = this.context(p);
    const self = this;
    box.textContent = '';
    this.GROUPS.forEach(function (group) {
      const items = list.filter(function (def) { return def.group === group.id; });
      if (!items.length) return;
      const head = document.createElement('div');
      head.className = 'ach-group-head';
      head.textContent = group.name;
      box.appendChild(head);
      const grid = document.createElement('div');
      grid.className = 'achievement-grid';
      items.forEach(function (def) {
        const owned = a.owned.indexOf(def.id) >= 0;
        const secret = !!def.hidden && !owned;
        const card = document.createElement('div');
        card.className = 'ach-card' + (owned ? ' is-owned' : '') +
          (secret ? ' is-secret' : '');
        const icon = document.createElement('b');
        icon.className = 'ach-icon';
        icon.textContent = secret ? '❔' : def.icon;
        const info = document.createElement('span');
        info.className = 'ach-info';
        const name = document.createElement('b');
        name.textContent = secret ? '???' : def.name;
        const desc = document.createElement('small');
        desc.textContent = secret ? 'СЕКРЕТНОЕ ДОСТИЖЕНИЕ' : def.desc;
        const prog = document.createElement('em');
        prog.className = 'ach-progress';
        let text = '';
        if (secret) text = '???';
        else if (owned) text = 'ОТКРЫТО';
        else {
          try { text = def.progress ? def.progress(ctx) : ''; } catch (e) { text = ''; }
        }
        prog.textContent = text;
        info.appendChild(name);
        info.appendChild(desc);
        info.appendChild(prog);
        const side = document.createElement('span');
        side.className = 'ach-side';
        const points = document.createElement('b');
        points.className = 'ach-points';
        points.textContent = '+' + (def.points || 0) + ' AP';
        const reward = document.createElement('small');
        reward.className = 'ach-reward';
        reward.textContent = self.rewardText(def, secret);
        side.appendChild(points);
        side.appendChild(reward);
        card.appendChild(icon);
        card.appendChild(info);
        card.appendChild(side);
        grid.appendChild(card);
      });
      box.appendChild(grid);
    });
  },

  init() {
    const p = MB.Game && MB.Game.profile;
    this.ensureProfile(p);
    this.renderMenu(p);
  }
};
