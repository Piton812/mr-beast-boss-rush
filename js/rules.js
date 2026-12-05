/* ============================================================================
   rules.js — чистая логика челленджа: деньги, попытки, «уйти с деньгами».
   Никакого DOM и Babylon: модуль запускается и в Node (tools/simulate.js).
   ========================================================================== */
window.MB = window.MB || {};

MB.Rules = {
  createRun() {
    return {
      money: 0,          // деньги «на кону» (ещё не забраны)
      banked: 0,         // сколько забрано кнопкой «Уйти с деньгами»
      attempts: MB.Config.attempts,
      maxAttempts: MB.Config.maxAttempts,
      cleared: [],       // id пройденных боссов
      order: [],         // порядок прохождения
      kills: 0,
      deaths: 0,
      flawless: 0,
      startedAt: Date.now(),
      storyStep: 0,
      over: false,
      cashed: false,
      lost: 0,
      loadout: { sword: null, armor: null },
      collection: [],
      team: [],
      caseSpent: 0,
      floor: 1
    };
  },

  // Награда за босса. Повторно за того же босса денег не даём.
  award(run, bossId, opts) {
    const options = opts || {};
    if (!run || run.over) return { amount: 0, extraAttempt: false, already: true };
    if (run.cleared.indexOf(bossId) >= 0) {
      return { amount: 0, extraAttempt: false, already: true };
    }

    const award = Math.max(0, Math.round(
      options.reward == null ? MB.Config.reward : Number(options.reward) || 0
    ));
    run.money += award;
    run.cleared.push(bossId);
    run.order.push(bossId);
    run.kills += 1;

    let extraAttempt = false;
    if (options.flawless) {
      run.flawless += 1;
      if (run.attempts < run.maxAttempts) {
        run.attempts += 1;
        extraAttempt = true;
      }
    }

    return { amount: award, extraAttempt: extraAttempt, already: false };
  },

  // Смерть игрока. Когда попытки кончились — забег проигран, деньги сгорают.
  die(run) {
    if (!run || run.over) return { over: true, attemptsLeft: 0 };
    run.deaths += 1;
    run.attempts -= 1;
    if (run.attempts <= 0) {
      run.attempts = 0;
      run.over = true;
      run.lost = run.money;
      run.money = 0;
      return { over: true, attemptsLeft: 0 };
    }
    return { over: false, attemptsLeft: run.attempts };
  },

  // «Забрать деньги и уйти»: фиксируем сумму, забег завершён.
  cashOut(run) {
    if (!run || run.over) return 0;
    run.banked = run.money;
    run.over = true;
    run.cashed = true;
    return run.banked;
  },

  allIds() {
    return this.baseIds().concat(this.floor2Ids(), this.floor3Ids(), this.floor4Ids());
  },

  baseIds() {
    return MB.Data.story.concat(MB.Data.portals, MB.Data.secret || []);
  },

  floor2Ids() {
    return (MB.Data.floor2 || []).slice();
  },

  floor3Ids() {
    return (MB.Data.floor3 || []).slice();
  },

  floor4Ids() {
    return (MB.Data.floor4 || []).slice();
  },

  // Режим ветерана: все боссы четвёртого этажа по порядку.
  veteranQueue() {
    return this.floor4Ids();
  },

  // Все id этажа: 1 — сюжет+порталы+секрет, 2 — Карл, 3 — титаны, 4 — руны.
  floorIds(index) {
    if (index === 2) return this.floor2Ids();
    if (index === 3) return this.floor3Ids();
    if (index === 4) return this.floor4Ids();
    return this.baseIds();
  },

  floorCount() {
    return (MB.Data.floors || []).length || 3;
  },

  floorTitle(index) {
    const floors = MB.Data.floors || [];
    for (let i = 0; i < floors.length; i += 1) {
      if (floors[i].index === index) return floors[i].title;
    }
    return 'ЭТАЖ ' + index;
  },

  floorCleared(run, index) {
    const ids = this.floorIds(index);
    if (!run || !ids.length) return false;
    for (let i = 0; i < ids.length; i += 1) {
      if (run.cleared.indexOf(ids[i]) < 0) return false;
    }
    return true;
  },

  floorProgress(run, index) {
    const ids = this.floorIds(index);
    if (!run || !ids.length) return { done: 0, total: ids.length };
    let done = 0;
    for (let i = 0; i < ids.length; i += 1) {
      if (run.cleared.indexOf(ids[i]) >= 0) done += 1;
    }
    return { done: done, total: ids.length };
  },

  normalIds() {
    return MB.Data.story.concat(MB.Data.portals);
  },

  // Все этажи открыты с самого старта — лифт в хабе доступен всегда.
  karlUnlocked(run) {
    return !!run;
  },

  karlCleared(run) {
    if (!run) return false;
    const ids = this.floor2Ids();
    if (!ids.length) return false;
    for (let i = 0; i < ids.length; i += 1) {
      if (run.cleared.indexOf(ids[i]) < 0) return false;
    }
    return true;
  },

  secretUnlocked(run) {
    if (!run) return false;
    return this.normalIds().filter(function (id) {
      return run.cleared.indexOf(id) >= 0;
    }).length >= this.normalIds().length - 2;
  },

  portalsCleared(run) {
    if (!run) return 0;
    let count = 0;
    MB.Data.portals.forEach(function (id) {
      if (run.cleared.indexOf(id) >= 0) count += 1;
    });
    return count;
  },

  allCleared(run) {
    if (!run) return false;
    const ids = this.allIds();
    for (let i = 0; i < ids.length; i += 1) {
      if (run.cleared.indexOf(ids[i]) < 0) return false;
    }
    return true;
  },

  rank(amount) {
    const ranks = MB.Data.ranks;
    let result = ranks[0];
    for (let i = 0; i < ranks.length; i += 1) {
      if (amount >= ranks[i].min) result = ranks[i];
    }
    return result;
  },

  nextRank(amount) {
    const ranks = MB.Data.ranks;
    for (let i = 0; i < ranks.length; i += 1) {
      if (amount < ranks[i].min) return ranks[i];
    }
    return null;
  },

  maxMoney() {
    return MB.Config.reward * this.allIds().length;
  }
};
