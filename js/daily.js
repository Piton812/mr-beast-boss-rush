/* ============================================================================
   daily.js — 7-дневные награды за вход. Одна награда в локальный день.
   ========================================================================== */
window.MB = window.MB || {};

MB.Daily = {
  KEY: 'mb_daily_v1',
  DAYS: [
    { money: 10000 },
    { item: 'rare' },
    { money: 20000 },
    { item: 'epic' },
    { money: 30000 },
    { item: 'legendary' },
    { caseType: 'ultra' }
  ],
  state: null,
  bound: false,

  load() {
    let data = null;
    try {
      data = JSON.parse(localStorage.getItem(this.KEY) || 'null');
    } catch (e) {
      data = null;
    }
    this.state = {
      lastClaim: data && typeof data.lastClaim === 'string' ? data.lastClaim : '',
      streak: Math.max(0, Math.min(7, parseInt(data && data.streak, 10) || 0))
    };
    const today = MB.Utils.todayKey();
    const yesterday = MB.Utils.shiftDayKey(today, -1);
    if (this.state.lastClaim && this.state.lastClaim !== today &&
      this.state.lastClaim !== yesterday) {
      this.state.streak = 0;
    }
    return this.state;
  },

  // Пропущенный день сбрасывает серию.
  ensure() {
    if (!this.state) {
      this.load();
      return this.state;
    }
    const today = MB.Utils.todayKey();
    const yesterday = MB.Utils.shiftDayKey(today, -1);
    if (this.state.lastClaim && this.state.lastClaim !== today &&
      this.state.lastClaim !== yesterday) {
      this.state.streak = 0;
    }
    return this.state;
  },

  save() {
    try {
      localStorage.setItem(this.KEY, JSON.stringify(this.state));
    } catch (e) { /* приватный режим */ }
  },

  claimedToday() {
    this.ensure();
    return this.state.lastClaim === MB.Utils.todayKey();
  },

  // Какой день серии будет выдан следующим.
  nextDay() {
    this.ensure();
    const today = MB.Utils.todayKey();
    const yesterday = MB.Utils.shiftDayKey(today, -1);
    if (this.state.lastClaim === today) return (this.state.streak % 7) + 1;
    if (this.state.lastClaim === yesterday) return (this.state.streak % 7) + 1;
    return 1;
  },

  itemLabel(rarity) {
    return {
      rare: 'РЕДКИЙ ПРЕДМЕТ',
      epic: 'ЭПИЧЕСКИЙ ПРЕДМЕТ',
      legendary: 'ЛЕГЕНДАРНЫЙ ПРЕДМЕТ'
    }[rarity] || 'ПРЕДМЕТ';
  },

  rewardLabel(day) {
    const def = this.DAYS[Math.max(1, Math.min(7, day)) - 1];
    if (!def) return '';
    if (def.caseType) return 'УЛЬТРА КЕЙС';
    if (def.item) return this.itemLabel(def.item);
    return MB.Utils.formatMoney(def.money || 0);
  },

  claim() {
    this.ensure();
    const today = MB.Utils.todayKey();
    if (this.state.lastClaim === today) {
      if (MB.UI && MB.UI.toast) MB.UI.toast('НАГРАДА ЗА СЕГОДНЯ УЖЕ ЗАБРАНА', 'warn');
      return { ok: false, reason: 'claimed' };
    }
    const day = this.nextDay();
    const def = this.DAYS[day - 1];
    if (!def) return { ok: false, reason: 'day' };
    this.state.streak = day;
    this.state.lastClaim = today;
    this.save();

    let item = null;
    let freeCase = 0;
    if (def.item && MB.Cases && MB.Items && MB.Game && MB.Game.profile) {
      item = MB.Cases.roll(def.item);
      if (item) {
        MB.Items.grant(MB.Game.profile, item);
        MB.Cases.applyLoadout(MB.Player, MB.Game.profile);
      }
    }
    if (def.caseType && MB.Cases && MB.Game && MB.Game.profile) {
      freeCase = MB.Cases.grantFreeCase(MB.Game.profile, def.caseType, 1);
    }
    if (def.money && MB.Game && MB.Game.addWallet) MB.Game.addWallet(def.money);
    if (MB.Game && MB.Game.persistProfile) MB.Game.persistProfile();
    if (MB.UI && MB.UI.setProfile && MB.Game) MB.UI.setProfile(MB.Game.profile);

    this.render();
    if (MB.UI && MB.UI.toast) {
      const parts = [];
      if (def.money) parts.push(MB.Utils.formatMoney(def.money));
      if (item) parts.push(item.name.toUpperCase());
      if (def.caseType) parts.push('УЛЬТРА КЕЙС');
      MB.UI.toast('ДЕНЬ ' + day + ': ' + parts.join(' + '), 'good');
    }
    if (MB.Audio && MB.Audio.sfx) MB.Audio.sfx(def.caseType ? 'victory' : 'cash');
    return {
      ok: true, day: day, money: def.money || 0, item: item,
      freeCase: freeCase, caseType: def.caseType || null
    };
  },

  init() {
    this.load();
    if (!this.bound) {
      this.bound = true;
      const claim = document.getElementById('btn-daily-claim');
      if (claim) claim.addEventListener('click', () => this.claim());
      const open = document.getElementById('btn-daily-open');
      if (open) open.addEventListener('click', () => this.openModal());
      const close = document.getElementById('btn-daily-close');
      if (close) close.addEventListener('click', () => this.closeModal());
    }
    this.render();
  },

  openModal() {
    this.ensure();
    this.render();
    const screen = document.getElementById('screen-daily');
    if (screen) screen.classList.add('is-active');
    if (MB.Audio && MB.Audio.sfx) MB.Audio.sfx('click');
  },

  closeModal() {
    const screen = document.getElementById('screen-daily');
    if (screen) screen.classList.remove('is-active');
  },

  render() {
    const grid = document.getElementById('daily-grid');
    if (!grid) return;
    this.ensure();
    const today = MB.Utils.todayKey();
    const yesterday = MB.Utils.shiftDayKey(today, -1);
    const claimed = this.state.lastClaim === today;
    const next = this.nextDay();
    const activeStreak = claimed ? this.state.streak
      : (this.state.lastClaim === yesterday ? this.state.streak : 0);

    grid.textContent = '';
    this.DAYS.forEach((def, index) => {
      const day = index + 1;
      const done = claimed
        ? day <= this.state.streak
        : (this.state.lastClaim === yesterday && day < next);
      const isToday = !claimed && day === next;
      const card = document.createElement('div');
      card.className = 'daily-card' + (done ? ' is-done' : '') +
        (isToday ? ' is-today' : '') +
        (def.item || def.caseType ? ' is-gift' : '');

      const label = document.createElement('small');
      label.textContent = 'ДЕНЬ ' + day;
      const reward = document.createElement('b');
      reward.textContent = def.caseType ? 'УЛЬТРА КЕЙС'
        : (def.item ? this.itemLabel(def.item) : MB.Utils.formatMoney(def.money || 0));
      const note = document.createElement('em');
      note.textContent = def.caseType ? '🎁 ПОДАРОК'
        : (def.item ? '🎁 ПРЕДМЕТ'
          : (done ? 'ПОЛУЧЕНО' : (isToday ? 'СЕГОДНЯ' : 'ЗАКРЫТО')));

      card.appendChild(label);
      card.appendChild(reward);
      card.appendChild(note);
      grid.appendChild(card);
    });

    const statusText = claimed
      ? 'СЕРИЯ: ' + this.state.streak + ' · СЛЕДУЮЩАЯ НАГРАДА ЗАВТРА'
      : 'СЕРИЯ: ' + activeStreak + ' · ДОСТУПЕН ДЕНЬ ' + next;
    const status = document.getElementById('daily-status');
    if (status) status.textContent = statusText;
    const modalStatus = document.getElementById('daily-modal-status');
    if (modalStatus) modalStatus.textContent = statusText;

    const btn = document.getElementById('btn-daily-claim');
    if (btn) {
      btn.disabled = claimed;
      btn.textContent = claimed ? 'ЗАБРАНО СЕГОДНЯ'
        : 'ЗАБРАТЬ ' + this.rewardLabel(next);
    }
    const open = document.getElementById('btn-daily-open');
    if (open) {
      open.textContent = claimed
        ? 'ЕЖЕДНЕВНЫЕ НАГРАДЫ · СЕГОДНЯ ЗАБРАНО'
        : 'ПОСМОТРЕТЬ ЕЖЕДНЕВНЫЕ НАГРАДЫ · ДЕНЬ ' + next;
      open.classList.toggle('is-ready', !claimed);
    }
  }
};
