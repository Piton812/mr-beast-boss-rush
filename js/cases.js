/* ============================================================================
   cases.js — кейсы: взвешенный дроп, покупка, коллекция и экипировка.
   ========================================================================== */
window.MB = window.MB || {};

MB.Cases = {
  RARITY_ORDER: ['common', 'uncommon', 'rare', 'epic', 'mythic', 'legendary', 'ultra'],

  // Переопределения шансов из админ-панели: { swords: { holy_sword: 100, ... } }.
  // Значения хранятся в процентах и нормализуются при ролле.
  chanceOverrides: {},

  caseById(id) {
    if (MB.Data.cases && MB.Data.cases[id]) return MB.Data.cases[id];
    if (MB.Data.eliteCases && MB.Data.eliteCases[id]) return MB.Data.eliteCases[id];
    return null;
  },

  itemById(kind, id) {
    const item = MB.Items && MB.Items.byId ? MB.Items.byId(id) : null;
    if (!item || (kind && item.kind !== kind)) return null;
    return item;
  },

  itemsOf(type) {
    const def = this.caseById(type);
    return def ? def.items : [];
  },

  sanitizeOverrides(overrides) {
    const source = overrides && typeof overrides === 'object' ? overrides : {};
    const cases = (MB.Data && MB.Data.cases) || {};
    const out = {};
    Object.keys(cases).forEach(function (type) {
      const def = cases[type];
      const raw = source[type];
      if (!def || !def.items || !raw || typeof raw !== 'object') return;
      const map = {};
      let total = 0;
      def.items.forEach(function (item) {
        if (!Object.prototype.hasOwnProperty.call(raw, item.id)) return;
        const value = Number(raw[item.id]);
        if (!isFinite(value) || value < 0) return;
        const clamped = Math.min(1000000, value);
        map[item.id] = clamped;
        total += clamped;
      });
      if (total > 0) out[type] = map;
    });
    return out;
  },

  setChanceOverrides(overrides) {
    this.chanceOverrides = this.sanitizeOverrides(overrides);
    return this.chanceOverrides;
  },

  weightOf(type, item) {
    if (!item) return 0;
    const map = (this.chanceOverrides || {})[type];
    if (map && Object.prototype.hasOwnProperty.call(map, item.id)) {
      const value = Number(map[item.id]);
      return isFinite(value) ? Math.max(0, value) : 0;
    }
    return Math.max(0, item.weight || 0);
  },

  totalWeight(items, type) {
    let total = 0;
    for (let i = 0; i < items.length; i += 1) total += this.weightOf(type, items[i]);
    return total;
  },

  // Стандартный шанс по исходным весам — нужен для заполнения админ-формы.
  defaultChance(type, item) {
    const items = this.itemsOf(type);
    const total = items.reduce(function (sum, entry) {
      return sum + Math.max(0, entry.weight || 0);
    }, 0);
    if (!total || !item) return 0;
    return (Math.max(0, item.weight || 0) / total) * 100;
  },

  chance(type, item) {
    const total = this.totalWeight(this.itemsOf(type), type);
    if (!total || !item) return 0;
    return (this.weightOf(type, item) / total) * 100;
  },

  power(item) {
    return MB.Items && MB.Items.power ? MB.Items.power(item) : 0;
  },

  // Случайная лента вещей для анимации прокрутки.
  sample(type, count, random) {
    const items = this.itemsOf(type);
    const out = [];
    if (!items.length) return out;
    const rnd = typeof random === 'function' ? random : Math.random;
    const total = Math.max(1, count || 20);
    for (let i = 0; i < total; i += 1) {
      out.push(items[Math.floor(rnd() * items.length)]);
    }
    return out;
  },

  // Взвешенный ролл. random() возвращает [0, 1), pool — необязательный список.
  roll(type, random, pool) {
    const items = pool && pool.length ? pool : this.itemsOf(type);
    const total = this.totalWeight(items, type);
    if (!total) return null;
    let r = (typeof random === 'function' ? random() : Math.random()) * total;
    for (let i = 0; i < items.length; i += 1) {
      r -= this.weightOf(type, items[i]);
      if (r < 0) return items[i];
    }
    return items[items.length - 1];
  },

  moneyOf(target) {
    if (!target) return 0;
    return target.wallet != null ? target.wallet : (target.money || 0);
  },

  ensureRun(run) {
    if (!run) return null;
    if (MB.Items && MB.Items.ensureProfile) MB.Items.ensureProfile(run);
    if (MB.Team && MB.Team.ensureProfile) MB.Team.ensureProfile(run);
    if (!run.collection) run.collection = [];
    if (!run.loadout) run.loadout = { sword: null, armor: null, quiver: null, robot: null };
    if (run.loadout.quiver === undefined) run.loadout.quiver = null;
    if (run.loadout.robot === undefined) run.loadout.robot = null;
    if (!run.counts || typeof run.counts !== 'object') run.counts = {};
    if (!run.freeCases || typeof run.freeCases !== 'object') run.freeCases = {};
    if (run.caseSpent == null) run.caseSpent = 0;
    if (run.spent == null) run.spent = 0;
    return run;
  },

  equippedItem(run, type) {
    this.ensureRun(run);
    return this.itemById(type, run.loadout[type]);
  },

  freeCount(target, type) {
    this.ensureRun(target);
    return Math.max(0, parseInt(target.freeCases[type], 10) || 0);
  },

  grantFreeCase(target, type, count) {
    this.ensureRun(target);
    const add = Math.max(0, Math.round(Number(count) || 0));
    if (!add || !type) return this.freeCount(target, type);
    target.freeCases[type] = this.freeCount(target, type) + add;
    return target.freeCases[type];
  },

  consumeFreeCase(target, type) {
    const have = this.freeCount(target, type);
    if (have <= 0) return false;
    if (have === 1) delete target.freeCases[type];
    else target.freeCases[type] = have - 1;
    return true;
  },

  caseCost(target, def) {
    if (def && def.id && this.freeCount(target, def.id) > 0) return 0;
    const base = Math.max(0, Number(def && def.cost) || 0);
    const discount = MB.Team ? MB.Team.value(target, 'caseDiscount') : 0;
    return Math.max(0, Math.round(base * (1 - Math.min(0.9, discount))));
  },

  open(run, type, options) {
    const def = this.caseById(type);
    if (!def) return { ok: false, reason: 'case' };
    this.ensureRun(run);
    const useWallet = run.wallet != null;
    const money = this.moneyOf(run);
    let tokenFree = false;
    if (type === 'roulette' && MB.Artifacts && MB.Artifacts.ensureProfile) {
      const art = MB.Artifacts.ensureProfile(run);
      tokenFree = !!(art && art.artifacts.rouletteTokens > 0);
    }
    const free = this.freeCount(run, type) > 0 || tokenFree;
    const cost = free ? 0 : this.caseCost(run, def);
    if (!free && money < cost) {
      return { ok: false, reason: 'money', missing: cost - money, caseDef: def, cost: cost };
    }

    const owned = run.collection;
    const pool = def.items;
    if (!pool.length) return { ok: false, reason: 'empty', caseDef: def };

    let item = null;
    const forced = options && options.itemId;
    if (forced) item = def.items.filter(function (entry) { return entry.id === forced; })[0] || null;
    if (!item) item = this.roll(type, options && options.random, pool);
    if (!item) return { ok: false, reason: 'roll', caseDef: def };

    const duplicate = owned.indexOf(item.id) >= 0;
    if (tokenFree) {
      const art = MB.Artifacts.ensureProfile(run);
      art.artifacts.rouletteTokens = Math.max(0, art.artifacts.rouletteTokens - 1);
    } else if (free) {
      this.consumeFreeCase(run, type);
    } else if (useWallet) {
      run.wallet -= cost;
      run.spent += cost;
    } else {
      run.money -= cost;
      run.caseSpent += cost;
    }

    if (item.kind === 'artifact' && MB.Artifacts) {
      const granted = MB.Artifacts.grant(run, item);
      return {
        ok: true, caseDef: def, item: item, spent: cost, cost: cost,
        free: free, artifact: true, duplicate: !!(granted && granted.duplicate),
        count: granted ? granted.count : 1, money: this.moneyOf(run),
        strength: false, previous: null, chance: this.chance(type, item)
      };
    }

    if (!duplicate) {
      owned.push(item.id);
      run.counts[item.id] = 1;
    } else {
      run.counts[item.id] = (parseInt(run.counts[item.id], 10) || 1) + 1;
    }

    const current = this.equippedItem(run, item.kind);
    const stronger = !current || this.power(item) > this.power(current);
    if (stronger) run.loadout[item.kind] = item.id;

    return {
      ok: true, caseDef: def, item: item, spent: cost, cost: cost, free: free,
      duplicate: duplicate,
      count: run.counts[item.id],
      money: this.moneyOf(run), strength: stronger, previous: current,
      chance: this.chance(type, item)
    };
  },

  applyLoadout(player, run) {
    this.ensureRun(run);
    const sword = this.itemById('sword', run.loadout.sword);
    const armor = this.itemById('armor', run.loadout.armor);
    const quiver = this.itemById('quiver', run.loadout.quiver);
    const robot = this.itemById('robot', run.loadout.robot);
    if (player && player.setLoadout) player.setLoadout(sword, armor, quiver, robot);
    return { sword: sword, armor: armor, quiver: quiver, robot: robot };
  },

  statLine(item) {
    if (!item) return '—';
    if (item.kind === 'artifact') return item.desc || 'Активный артефакт';
    if (item.kind === 'sword') {
      let text = 'Урон ' + item.damage;
      if (item.ult) text += ' · Ульта ' + item.ult.damage;
      return text;
    }
    if (item.kind === 'quiver') {
      let text = (item.shots || 1) + ' стрел(а)';
      if (item.arrowKind === 'lightning') text += ' · молнии';
      else if (item.arrowKind === 'skull') text += ' · черепа';
      if (item.effect === 'fire') text += ' · огонь ' + (item.burn || 4) + ' с';
      return text;
    }
    if (item.kind === 'robot') {
      let text = 'Полёт ' + item.flight + ' с · −' + Math.round(item.reduce * 100) + '% урона';
      if (item.sword) text += ' · меч ' + item.sword.damage;
      if (item.laser) text += ' · лазер ' + item.laser.damage;
      return text;
    }
    let text = 'Урон −' + Math.round((item.reduce || 0) * 100) + '%';
    if (item.hearts) text += ' · +' + item.hearts + ' ♥';
    if (item.regen) text += ' · реген ' + item.regen + ' с';
    return text;
  }
};
