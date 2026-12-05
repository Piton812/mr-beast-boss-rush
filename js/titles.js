/* ============================================================================
   titles.js — постоянные титулы за достижения.
   Титул открывается один раз, хранится в profile.titles и отображается в HUD.
   ========================================================================== */
window.MB = window.MB || {};

MB.Titles = {
  GROUPS: [
    { id: 'base', name: 'БАЗОВЫЕ' },
    { id: 'wealth', name: 'ЗА БОГАТСТВО' },
    { id: 'victory', name: 'ЗА ПОБЕДЫ' },
    { id: 'mastery', name: 'ЗА МАСТЕРСТВО' }
  ],

  LIST: [
    {
      id: 'arena_novice', group: 'base', icon: '🥉', name: 'Новичок Арены',
      desc: 'Победить первого босса',
      test: function (c) { return c.bosses >= 1; },
      progress: function (c) { return c.bosses + ' / 1'; }
    },
    {
      id: 'first_steps', group: 'base', icon: '💪', name: 'Первые шаги',
      desc: 'Открыть 5 кейсов',
      test: function (c) { return c.cases >= 5; },
      progress: function (c) { return c.cases + ' / 5'; }
    },
    {
      id: 'first_thousand', group: 'base', icon: '💰', name: 'Первая тысяча',
      desc: 'Накопить $1 000',
      test: function (c) { return c.wealth >= 1000; },
      progress: function (c) { return MB.Utils.formatMoney(Math.min(c.wealth, 1000)) + ' / $1 000'; }
    },
    {
      id: 'clicker', group: 'base', icon: '🎯', name: 'Меткий кликер',
      desc: 'Сделать 1 000 кликов',
      test: function (c) { return c.clicks >= 1000; },
      progress: function (c) { return c.clicks + ' / 1000'; }
    },
    {
      id: 'collector', group: 'base', icon: '🏅', name: 'Коллекционер',
      desc: 'Собрать 10 предметов',
      test: function (c) { return c.items >= 10; },
      progress: function (c) { return c.items + ' / 10'; }
    },

    {
      id: 'thousander', group: 'wealth', icon: '💵', name: 'Тысячник',
      desc: 'Накопить $10 000',
      test: function (c) { return c.wealth >= 10000; },
      progress: function (c) { return MB.Utils.formatMoney(Math.min(c.wealth, 10000)) + ' / $10 000'; }
    },
    {
      id: 'hundred', group: 'wealth', icon: '💎', name: 'Сотка',
      desc: 'Накопить $100 000',
      test: function (c) { return c.wealth >= 100000; },
      progress: function (c) { return MB.Utils.formatMoney(Math.min(c.wealth, 100000)) + ' / $100 000'; }
    },
    {
      id: 'millionaire', group: 'wealth', icon: '🏦', name: 'Миллионер',
      desc: 'Накопить $1 000 000',
      test: function (c) { return c.wealth >= 1000000; },
      progress: function (c) { return MB.Utils.formatMoney(Math.min(c.wealth, 1000000)) + ' / $1 000 000'; }
    },
    {
      id: 'multi_millionaire', group: 'wealth', icon: '🤑', name: 'Мультимиллионер',
      desc: 'Накопить $10 000 000',
      test: function (c) { return c.wealth >= 10000000; },
      progress: function (c) { return MB.Utils.formatMoney(Math.min(c.wealth, 10000000)) + ' / $10 000 000'; }
    },
    {
      id: 'world_owner', group: 'wealth', icon: '🌍', name: 'Владелец мира',
      desc: 'Потратить $1 000 000',
      test: function (c) { return c.spent >= 1000000; },
      progress: function (c) { return MB.Utils.formatMoney(Math.min(c.spent, 1000000)) + ' / $1 000 000'; }
    },

    {
      id: 'boss_hunter', group: 'victory', icon: '🗡️', name: 'Охотник на боссов',
      desc: 'Победить 10 боссов',
      test: function (c) { return c.bosses >= 10; },
      progress: function (c) { return c.bosses + ' / 10'; }
    },
    {
      id: 'dragon_slayer', group: 'victory', icon: '🐉', name: 'Убийца драконов',
      desc: 'Победить 15 боссов',
      test: function (c) { return c.bosses >= 15; },
      progress: function (c) { return c.bosses + ' / 15'; }
    },
    {
      id: 'boss_reaper', group: 'victory', icon: '☠️', name: 'Жнец боссов',
      desc: 'Победить 20 боссов',
      test: function (c) { return c.bosses >= 20; },
      progress: function (c) { return c.bosses + ' / 20'; }
    },
    {
      id: 'arena_legend', group: 'victory', icon: '🌟', name: 'Легенда арены',
      desc: 'Победить 25 боссов',
      test: function (c) { return c.bosses >= 25; },
      progress: function (c) { return c.bosses + ' / 25'; }
    },
    {
      id: 'god_slayer', group: 'victory', icon: '👹', name: 'Победитель богов',
      desc: 'Победить секретного босса',
      test: function (c) { return c.secret >= 1; },
      progress: function (c) { return c.secret >= 1 ? 'СЕКРЕТ ПОВЕРЖЕН' : '0 / 1'; }
    },

    {
      id: 'unbroken', group: 'mastery', icon: '🛡️', name: 'Несгибаемый',
      desc: 'Победить босса без получения урона',
      test: function (c) { return c.flawless >= 1; },
      progress: function (c) { return c.flawless >= 1 ? 'ВЫПОЛНЕНО' : '0 / 1'; }
    },
    {
      id: 'lightning', group: 'mastery', icon: '⚡', name: 'Молния',
      desc: 'Победить босса за 10 секунд',
      test: function (c) { return c.fast >= 1; },
      progress: function (c) { return c.fast >= 1 ? 'ВЫПОЛНЕНО' : '0 / 1'; }
    },
    {
      id: 'challenge_master', group: 'mastery', icon: '🎪', name: 'Мастер челленджей',
      desc: 'Выполнить 20 ежедневных челленджей',
      test: function (c) { return c.daily >= 20; },
      progress: function (c) { return c.daily + ' / 20'; }
    },
    {
      id: 'ny_conqueror', group: 'victory', icon: '🎇', name: 'Покоритель НГ',
      desc: 'Победить Биста Мороза в новогоднем ивенте',
      eventOnly: true,
      test: function () {
        return !!(MB.NewYear && MB.NewYear.active() &&
          MB.Game && MB.Game.profile && MB.Game.profile.ny &&
          (MB.Game.profile.ny.bosses || []).indexOf('ny_beast_frost') >= 0);
      },
      progress: function () {
        const p = MB.Game && MB.Game.profile;
        const done = p && p.ny && (p.ny.bosses || []).indexOf('ny_beast_frost') >= 0;
        return done ? 'БИСТ МОРОЗ ПОВЕРЖЕН' : '0 / 1';
      }
    }
  ],

  ensureProfile(profile) {
    if (!profile) return profile;
    let t = profile.titles;
    if (!t || typeof t !== 'object') t = profile.titles = {};
    if (!Array.isArray(t.owned)) t.owned = [];
    const clean = [];
    t.owned.forEach(function (id) {
      if (!MB.Titles.def(id)) return;
      if (clean.indexOf(id) >= 0) return;
      clean.push(id);
    });
    t.owned = clean;
    if (t.equipped && t.owned.indexOf(t.equipped) < 0) t.equipped = null;
    if (t.equipped === undefined) t.equipped = null;
    if (!t.stats || typeof t.stats !== 'object') t.stats = {};
    ['clicks', 'casesOpened', 'dailyQuests', 'bossKills', 'secretKills',
      'flawlessKills', 'fastKills', 'peakWealth'].forEach(function (key) {
      t.stats[key] = Math.max(0, parseInt(t.stats[key], 10) || 0);
    });
    return profile;
  },

  def(id) {
    for (let i = 0; i < this.LIST.length; i += 1) {
      if (this.LIST[i].id === id) return this.LIST[i];
    }
    return null;
  },

  // Титулы ивента видны только в ивент (или если уже открыты).
  visibleList() {
    const nyOn = !!(MB.NewYear && MB.NewYear.active && MB.NewYear.active());
    const profile = MB.Game && MB.Game.profile;
    return this.LIST.filter(function (def) {
      if (!def.eventOnly) return true;
      if (nyOn) return true;
      return MB.Titles.has(profile, def.id);
    });
  },

  // Прямая выдача титула (например, за финального босса ивента).
  unlock(profile, id) {
    const def = this.def(id);
    if (!profile || !def) return false;
    this.ensureProfile(profile);
    if (profile.titles.owned.indexOf(id) >= 0) return false;
    profile.titles.owned.push(id);
    this.refresh(profile);
    if (MB.UI && MB.UI.toast) {
      MB.UI.toast('ТИТУЛ ОТКРЫТ: ' + def.icon + ' ' + def.name.toUpperCase(), 'good');
    }
    return true;
  },

  stats(profile) {
    this.ensureProfile(profile);
    return profile.titles.stats;
  },

  has(profile, id) {
    if (!profile) return false;
    this.ensureProfile(profile);
    return profile.titles.owned.indexOf(id) >= 0;
  },

  equipped(profile) {
    if (!profile) return null;
    this.ensureProfile(profile);
    return profile.titles.equipped ? this.def(profile.titles.equipped) : null;
  },

  wealth(profile) {
    if (!profile) return 0;
    const wallet = Math.max(0, parseInt(profile.wallet, 10) || 0);
    const spent = Math.max(0, parseInt(profile.spent, 10) || 0);
    const run = MB.Game && MB.Game.run ? Math.max(0, Number(MB.Game.run.money) || 0) : 0;
    return wallet + spent + run;
  },

  collectionCount(profile) {
    if (!profile) return 0;
    const gear = Array.isArray(profile.collection) ? profile.collection.length : 0;
    const artifacts = profile.artifacts && Array.isArray(profile.artifacts.owned)
      ? profile.artifacts.owned.length : 0;
    return gear + artifacts;
  },

  context(profile) {
    const s = this.stats(profile);
    const wealth = Math.max(this.wealth(profile), s.peakWealth);
    return {
      bosses: s.bossKills,
      secret: s.secretKills,
      flawless: s.flawlessKills,
      fast: s.fastKills,
      cases: s.casesOpened,
      clicks: s.clicks,
      items: this.collectionCount(profile),
      wealth: wealth,
      spent: Math.max(0, parseInt(profile.spent, 10) || 0),
      daily: s.dailyQuests
    };
  },

  // ---------- События прогресса ----------
  trackClick(profile, amount) {
    if (!profile) return;
    const s = this.stats(profile);
    const add = Math.max(0, Math.round(Number(amount) || 1));
    if (!add) return;
    const before = s.clicks;
    s.clicks += add;
    if ((before < 1000 && s.clicks >= 1000) || s.clicks % 100 === 0) this.check(profile);
  },

  trackCase(profile) {
    if (!profile) return;
    const s = this.stats(profile);
    s.casesOpened += 1;
    this.check(profile);
  },

  trackDailyQuest(profile) {
    if (!profile) return;
    const s = this.stats(profile);
    s.dailyQuests += 1;
    this.check(profile);
  },

  onBossKill(profile, info) {
    if (!profile) return [];
    const s = this.stats(profile);
    s.bossKills += 1;
    if (info && info.secret) s.secretKills += 1;
    if (info && info.flawless) s.flawlessKills += 1;
    if (info && info.time <= 10) s.fastKills += 1;
    return this.check(profile);
  },

  check(profile) {
    if (!profile) return [];
    this.ensureProfile(profile);
    const s = profile.titles.stats;
    const wealth = this.wealth(profile);
    if (wealth > s.peakWealth) s.peakWealth = wealth;
    const ctx = this.context(profile);
    const unlocked = [];
    this.LIST.forEach(function (def) {
      if (profile.titles.owned.indexOf(def.id) >= 0) return;
      if (!def.test || !def.test(ctx)) return;
      profile.titles.owned.push(def.id);
      unlocked.push(def);
    });
    if (!unlocked.length) return [];
    if (MB.Game && MB.Game.persistProfile) MB.Game.persistProfile();
    if (MB.UI && MB.UI.setProfile) MB.UI.setProfile(profile);
    else this.renderMenu(profile);
    this.renderHud(profile);
    if (MB.UI && MB.UI.toast) {
      unlocked.forEach(function (def) {
        MB.UI.toast('ТИТУЛ ОТКРЫТ: ' + def.icon + ' ' + def.name.toUpperCase(), 'good');
      });
    }
    if (MB.Audio && MB.Audio.sfx) MB.Audio.sfx('victory');
    return unlocked;
  },

  refresh(profile) {
    if (MB.Game && MB.Game.persistProfile) MB.Game.persistProfile();
    if (MB.UI && MB.UI.setProfile) MB.UI.setProfile(profile);
    else this.renderMenu(profile);
    this.renderHud(profile);
  },

  equip(profile, id) {
    if (!profile) return { ok: false };
    this.ensureProfile(profile);
    if (!id) {
      profile.titles.equipped = null;
      this.refresh(profile);
      return { ok: true, equipped: null };
    }
    if (!this.has(profile, id)) return { ok: false, reason: 'locked' };
    if (profile.titles.equipped === id) {
      profile.titles.equipped = null;
      this.refresh(profile);
      if (MB.UI && MB.UI.toast) MB.UI.toast('ТИТУЛ СНЯТ', 'info');
      return { ok: true, equipped: null };
    }
    profile.titles.equipped = id;
    this.refresh(profile);
    const def = this.def(id);
    if (def && MB.UI && MB.UI.toast) {
      MB.UI.toast('ТИТУЛ НАДЕТ: ' + def.icon + ' ' + def.name.toUpperCase(), 'good');
    }
    return { ok: true, equipped: id };
  },

  init() {
    const profile = MB.Game && MB.Game.profile;
    this.ensureProfile(profile);
    this.renderMenu(profile);
    this.renderHud(profile);
  },

  renderMenu(profile) {
    const box = document.getElementById('menu-titles');
    if (!box) return;
    const target = profile || (MB.Game && MB.Game.profile);
    if (!target) return;
    this.ensureProfile(target);
    const owned = target.titles.owned;
    const visible = this.visibleList();
    const status = document.getElementById('titles-status');
    if (status) {
      const ownedVisible = owned.filter(function (id) {
        return !MB.Titles.def(id) || !MB.Titles.def(id).eventOnly ||
          visible.some(function (row) { return row.id === id; });
      }).length;
      status.textContent = 'ОТКРЫТО ' + ownedVisible + ' / ' + visible.length;
    }
    box.textContent = '';
    const self = this;
    const ctx = this.context(target);
    this.GROUPS.forEach(function (group) {
      const list = visible.filter(function (def) { return def.group === group.id; });
      if (!list.length) return;
      const head = document.createElement('div');
      head.className = 'title-group-head';
      head.textContent = group.name;
      box.appendChild(head);

      const grid = document.createElement('div');
      grid.className = 'title-grid';
      list.forEach(function (def) {
        const isOwned = owned.indexOf(def.id) >= 0;
        const isEquipped = target.titles.equipped === def.id;
        const card = document.createElement('div');
        card.className = 'title-card' + (isOwned ? ' is-owned' : '') +
          (isEquipped ? ' is-equipped' : '');
        card.style.setProperty('--title-color', def.color || 'var(--gold)');

        const icon = document.createElement('span');
        icon.className = 'title-icon';
        icon.textContent = isOwned ? def.icon : '🔒';

        const info = document.createElement('span');
        info.className = 'title-info';
        const name = document.createElement('b');
        name.textContent = def.name;
        const desc = document.createElement('small');
        desc.textContent = def.desc;
        const prog = document.createElement('em');
        prog.className = 'title-progress';
        prog.textContent = isOwned ? 'ОТКРЫТО'
          : (def.progress ? def.progress(ctx) : '');
        info.appendChild(name);
        info.appendChild(desc);
        info.appendChild(prog);

        const side = document.createElement('span');
        side.className = 'title-side';
        if (isOwned) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'btn ' + (isEquipped ? 'btn-ghost' : 'btn-primary') + ' title-equip';
          btn.textContent = isEquipped ? 'СНЯТЬ' : 'НАДЕТЬ';
          btn.addEventListener('click', function () {
            if (MB.Audio) {
              if (MB.Audio.forceResume) MB.Audio.forceResume();
              MB.Audio.sfx('click');
            }
            self.equip(target, def.id);
          });
          side.appendChild(btn);
        } else {
          const badge = document.createElement('span');
          badge.className = 'title-badge';
          badge.textContent = 'ЗАКРЫТ';
          side.appendChild(badge);
        }

        card.appendChild(icon);
        card.appendChild(info);
        card.appendChild(side);
        grid.appendChild(card);
      });
      box.appendChild(grid);
    });
  },

  renderHud(profile) {
    const node = document.getElementById('hud-title');
    if (!node) return;
    const target = profile || (MB.Game && MB.Game.profile);
    const def = target ? this.equipped(target) : null;
    node.textContent = def ? def.icon + ' ' + def.name : '';
    node.classList.toggle('is-hidden', !def);
    if (def) node.title = def.desc;
  }
};
