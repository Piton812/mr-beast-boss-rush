/* ============================================================================
   quests.js — три ежедневных квеста: прогресс, награды и трекер в HUD.
   Сброс происходит в полночь по локальному времени.
   ========================================================================== */
window.MB = window.MB || {};

MB.Quests = {
  KEY: 'mb_quests_v1',
  COUNT: 3,
  LIST: [
    {
      id: 'boss1', icon: '💀', event: 'boss', goal: 1, reward: 10000,
      title: 'Победи 1 босса', short: 'БОСС'
    },
    {
      id: 'boss3', icon: '👑', event: 'boss', goal: 3, reward: 25000,
      title: 'Победи 3 боссов', short: 'БОСС'
    },
    {
      id: 'arrows30', icon: '🏹', event: 'arrow', goal: 30, reward: 8000,
      title: 'Выпусти 30 стрел', short: 'СТРЕЛЫ'
    },
    {
      id: 'melee25', icon: '⚔', event: 'melee', goal: 25, reward: 8000,
      title: 'Нанеси 25 ударов мечом', short: 'УДАРЫ'
    },
    {
      id: 'ult3', icon: '✨', event: 'ult', goal: 3, reward: 8000,
      title: 'Используй 3 ульты', short: 'УЛЬТЫ'
    },
    {
      id: 'potion3', icon: '🧪', event: 'potion', goal: 3, reward: 6000,
      title: 'Выпей 3 зелья', short: 'ЗЕЛЬЯ'
    },
    {
      id: 'case1', icon: '📦', event: 'case', goal: 1, reward: 10000,
      title: 'Открой 1 кейс', short: 'КЕЙС'
    },
    {
      id: 'bank30k', icon: '💵', event: 'bank', goal: 30000, reward: 15000,
      title: 'Забери $30 000 из забега', short: 'ДЕНЬГИ'
    },
    {
      id: 'flawless1', icon: '🛡', event: 'flawless', goal: 1, reward: 20000,
      title: 'Победи босса без урона', short: 'БЕЗ УРОНА'
    }
  ],
  state: null,

  def(id) {
    return this.LIST.filter(function (quest) { return quest.id === id; })[0] || null;
  },

  load() {
    const today = MB.Utils.todayKey();
    let data = null;
    try {
      data = JSON.parse(localStorage.getItem(this.KEY) || 'null');
    } catch (e) {
      data = null;
    }
    const valid = data && data.date === today &&
      Array.isArray(data.list) && data.list.length === this.COUNT;
    if (!valid) data = this.generate(today);
    data.list = data.list.map(function (entry) {
      return {
        id: entry.id,
        progress: Math.max(0, Number(entry.progress) || 0)
      };
    });
    this.state = data;
    this.save();
    return this.state;
  },

  generate(date) {
    let seed = 0;
    for (let i = 0; i < date.length; i += 1) {
      seed = (Math.imul(seed, 31) + date.charCodeAt(i)) >>> 0;
    }
    const rng = MB.Utils.rng(seed || 1);
    const pool = this.LIST.slice();
    const list = [];
    while (list.length < this.COUNT && pool.length) {
      const index = Math.floor(rng() * pool.length);
      const def = pool.splice(index, 1)[0];
      list.push({ id: def.id, progress: 0 });
    }
    return { date: date, list: list };
  },

  save() {
    try {
      localStorage.setItem(this.KEY, JSON.stringify(this.state));
    } catch (e) { /* приватный режим */ }
  },

  ensure() {
    const today = MB.Utils.todayKey();
    if (!this.state || this.state.date !== today) this.load();
    return this.state;
  },

  entry(id) {
    this.ensure();
    return (this.state.list || []).filter(function (quest) {
      return quest.id === id;
    })[0] || null;
  },

  progress(id) {
    const def = this.def(id);
    const entry = this.entry(id);
    if (!def || !entry) return 0;
    return Math.min(def.goal, Math.max(0, Number(entry.progress) || 0));
  },

  isDone(id) {
    const def = this.def(id);
    return !!def && this.progress(id) >= def.goal;
  },

  // Основная точка входа: Game/Player сообщают о событии.
  track(event, amount) {
    if (!event) return 0;
    this.ensure();
    const value = Math.max(0, Number(amount == null ? 1 : amount) || 0);
    if (!value) return 0;
    let completed = 0;
    let changed = false;
    this.state.list.forEach((entry) => {
      const def = this.def(entry.id);
      if (!def || def.event !== event) return;
      if (entry.progress >= def.goal) return;
      entry.progress = Math.min(def.goal, entry.progress + value);
      changed = true;
      if (entry.progress >= def.goal) {
        completed += 1;
        this.grant(def);
      }
    });
    if (changed) {
      this.save();
      this.renderHud();
      this.renderMenu();
    }
    return completed;
  },

  grant(def) {
    if (!def) return;
    if (MB.Game && MB.Game.addWallet) MB.Game.addWallet(def.reward);
    if (MB.Titles) MB.Titles.trackDailyQuest(MB.Game && MB.Game.profile);
    if (MB.UI && MB.UI.toast) {
      MB.UI.toast('КВЕСТ ВЫПОЛНЕН: ' + def.title.toUpperCase() +
        ' · +' + MB.Utils.formatMoney(def.reward), 'good');
    }
    if (MB.Audio && MB.Audio.sfx) MB.Audio.sfx('cash');
  },

  init() {
    this.load();
    this.renderHud();
    this.renderMenu();
  },

  // Компактный трекер в левом верхнем углу HUD.
  renderHud() {
    const box = document.getElementById('quest-tracker');
    if (!box) return;
    this.ensure();
    box.textContent = '';
    const list = this.state.list || [];
    box.classList.toggle('is-hidden', !list.length);
    list.forEach((entry) => {
      const def = this.def(entry.id);
      if (!def) return;
      const progress = Math.min(def.goal, entry.progress || 0);
      const done = progress >= def.goal;
      const row = document.createElement('div');
      row.className = 'quest-row' + (done ? ' is-done' : '');

      const top = document.createElement('div');
      top.className = 'quest-top';
      const icon = document.createElement('b');
      icon.className = 'quest-icon';
      icon.textContent = def.icon;
      const name = document.createElement('span');
      name.className = 'quest-name';
      name.textContent = def.title;
      const count = document.createElement('em');
      count.className = 'quest-count';
      count.textContent = done ? '✓' : progress + '/' + def.goal;
      top.appendChild(icon);
      top.appendChild(name);
      top.appendChild(count);

      const bar = document.createElement('div');
      bar.className = 'quest-bar';
      const fill = document.createElement('i');
      fill.style.width = Math.round((progress / def.goal) * 100) + '%';
      bar.appendChild(fill);

      row.appendChild(top);
      row.appendChild(bar);
      box.appendChild(row);
    });
  },

  // Полный список квестов в главном меню.
  renderMenu() {
    const box = document.getElementById('menu-quests');
    if (!box) return;
    this.ensure();
    box.textContent = '';
    (this.state.list || []).forEach((entry) => {
      const def = this.def(entry.id);
      if (!def) return;
      const progress = Math.min(def.goal, entry.progress || 0);
      const done = progress >= def.goal;
      const card = document.createElement('div');
      card.className = 'quest-card' + (done ? ' is-done' : '');

      const top = document.createElement('div');
      top.className = 'quest-top';
      const icon = document.createElement('b');
      icon.className = 'quest-icon';
      icon.textContent = def.icon;
      const name = document.createElement('span');
      name.className = 'quest-name';
      name.textContent = def.title;
      const count = document.createElement('em');
      count.className = 'quest-count';
      count.textContent = done ? '✓' : progress + '/' + def.goal;
      top.appendChild(icon);
      top.appendChild(name);
      top.appendChild(count);

      const bar = document.createElement('div');
      bar.className = 'quest-bar';
      const fill = document.createElement('i');
      fill.style.width = Math.round((progress / def.goal) * 100) + '%';
      bar.appendChild(fill);

      const reward = document.createElement('small');
      reward.className = 'quest-reward';
      reward.textContent = done ? 'ПОЛУЧЕНО · ' + MB.Utils.formatMoney(def.reward)
        : 'НАГРАДА: ' + MB.Utils.formatMoney(def.reward);

      card.appendChild(top);
      card.appendChild(bar);
      card.appendChild(reward);
      box.appendChild(card);
    });
  }
};
