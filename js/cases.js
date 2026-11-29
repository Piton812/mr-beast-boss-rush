/* ============================================================================
   cases.js — кейсы: взвешенный дроп, покупка, коллекция и экипировка.
   ========================================================================== */
window.MB = window.MB || {};

MB.Cases = {
  RARITY_ORDER: ['common', 'uncommon', 'rare', 'epic', 'mythic', 'legendary', 'ultra'],

  caseById(id) {
    return (MB.Data.cases && MB.Data.cases[id]) || null;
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

  totalWeight(items) {
    let total = 0;
    for (let i = 0; i < items.length; i += 1) total += Math.max(0, items[i].weight || 0);
    return total;
  },

  chance(type, item) {
    const total = this.totalWeight(this.itemsOf(type));
    if (!total || !item) return 0;
    return ((item.weight || 0) / total) * 100;
  },

  power(item) {
    return MB.Items && MB.Items.power ? MB.Items.power(item) : 0;
  },

  // Взвешенный ролл. random() возвращает [0, 1), pool — необязательный список.
  roll(type, random, pool) {
    const items = pool && pool.length ? pool : this.itemsOf(type);
    const total = this.totalWeight(items);
    if (!total) return null;
    let r = (typeof random === 'function' ? random() : Math.random()) * total;
    for (let i = 0; i < items.length; i += 1) {
      r -= Math.max(0, items[i].weight || 0);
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
    if (!run.collection) run.collection = [];
    if (!run.loadout) run.loadout = { sword: null, armor: null, quiver: null, robot: null };
    if (run.loadout.quiver === undefined) run.loadout.quiver = null;
    if (run.loadout.robot === undefined) run.loadout.robot = null;
    if (!run.counts || typeof run.counts !== 'object') run.counts = {};
    if (run.caseSpent == null) run.caseSpent = 0;
    if (run.spent == null) run.spent = 0;
    return run;
  },

  equippedItem(run, type) {
    this.ensureRun(run);
    return this.itemById(type, run.loadout[type]);
  },

  open(run, type, options) {
    const def = this.caseById(type);
    if (!def) return { ok: false, reason: 'case' };
    this.ensureRun(run);
    const useWallet = run.wallet != null;
    const money = this.moneyOf(run);
    if (money < def.cost) {
      return { ok: false, reason: 'money', missing: def.cost - money, caseDef: def };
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
    if (useWallet) {
      run.wallet -= def.cost;
      run.spent += def.cost;
    } else {
      run.money -= def.cost;
      run.caseSpent += def.cost;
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
      ok: true, caseDef: def, item: item, spent: def.cost, duplicate: duplicate,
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
