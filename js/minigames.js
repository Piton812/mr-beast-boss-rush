/* ============================================================================
   minigames.js — четыре новогодние мини-игры.
   Запускаются случайно после победы над боссом или из экрана ивента.
   ========================================================================== */
window.MB = window.MB || {};

MB.Minigames = {
  active: false,
  id: null,
  t: 0,
  loop: null,
  items: [],
  score: 0,
  errors: 0,
  catches: 0,
  reward: null,

  LIST: [
    { id: 'tree', icon: '🎄', name: 'Укрась ёлку',
      hint: 'Кликай по игрушкам — вешай на ёлку. Бомбы не трогай! Цель: 100 очков.' },
    { id: 'santa', icon: '🎅', name: 'Поймай Санту',
      hint: 'Санта бегает 30 секунд. Кликни 10 раз. Монеты тоже собирай!' },
    { id: 'gifts', icon: '🎁', name: 'Упакуй подарки',
      hint: 'Выбери коробку правильного размера. Три ошибки — подарок взорвётся.' },
    { id: 'fireworks', icon: '🎇', name: 'Фейерверк-шоу',
      hint: 'Повтори последовательность кнопок. Точность = красота шоу.' }
  ],

  def(id) {
    for (let i = 0; i < this.LIST.length; i += 1) {
      if (this.LIST[i].id === id) return this.LIST[i];
    }
    return null;
  },

  el(id) {
    return document.getElementById(id);
  },

  // Сколько мини-игра должна сыграть за забег: максимум одна.
  maybeAfterBoss() {
    const game = MB.Game;
    if (!game || game.mp) return false;
    if (!MB.NewYear || !MB.NewYear.active()) return false;
    if (game.minigamePlayed) return false;
    if (Math.random() >= 0.25) return false;
    game.minigamePlayed = true;
    const ids = this.LIST.map(function (row) { return row.id; });
    this.launch(ids[Math.floor(Math.random() * ids.length)]);
    return true;
  },

  launch(id) {
    if (this.active) return false;
    const def = this.def(id);
    if (!def) return false;
    if (!MB.NewYear || !MB.NewYear.active()) {
      if (MB.UI && MB.UI.toast) MB.UI.toast('МИНИ-ИГРЫ ТОЛЬКО В НОВОГОДНИЙ ИВЕНТ', 'warn');
      return false;
    }
    this.active = true;
    this.id = id;
    this.t = 0;
    this.finished = false;
    this.prevScreen = (MB.Game && MB.Game.state === 'victory') ? 'victory'
      : ((MB.Game && MB.Game.state === 'fight') ? 'hud' : 'menu');
    this.items = [];
    this.score = 0;
    this.errors = 0;
    this.catches = 0;
    this.reward = null;
    this.sequence = [];
    this.inputSequence = [];
    if (MB.Input) {
      MB.Input.setEnabled(false);
      MB.Input.setLook(false);
    }
    const title = this.el('mg-title');
    if (title) title.textContent = def.icon + ' ' + def.name.toUpperCase();
    const banner = this.el('mg-banner');
    if (banner) {
      banner.textContent = 'МИНИ-ИГРА «' + def.name.toUpperCase() + '» НАЧАЛАСЬ';
      banner.classList.remove('is-out');
    }
    const hint = this.el('mg-hint');
    if (hint) hint.textContent = def.hint;
    const result = this.el('mg-result');
    if (result) {
      result.classList.add('is-hidden');
      result.textContent = '';
    }
    if (MB.UI) MB.UI.show('minigame');
    if (MB.Audio && MB.Audio.sfx) MB.Audio.sfx('victory');
    this.clearStage();
    const self = this;
    if (id === 'tree') this.startTree();
    else if (id === 'santa') this.startSanta();
    else if (id === 'gifts') this.startGifts();
    else this.startFireworks();
    this.tick = window.setInterval(function () { self.update(0.1); }, 100);
    return true;
  },

  clearStage() {
    const stage = this.el('mg-stage');
    if (stage) stage.textContent = '';
  },

  addItem(node) {
    this.items.push(node);
    return node;
  },

  update(dt) {
    if (!this.active) return;
    this.t += dt;
    const self = this;
    this.items.forEach(function (node) {
      if (!node || !node.style) return;
      if (node.dataset.kind === 'fall') {
        const y = Number(node.dataset.y || 0) + dt * Number(node.dataset.speed || 20);
        node.dataset.y = String(y);
        node.style.top = y + '%';
        if (y > 104) self.removeItem(node, false);
      } else if (node.dataset.kind === 'santa') {
        if (self.t > Number(node.dataset.nextMove || 0)) {
          node.dataset.nextMove = String(self.t + 0.7 + Math.random() * 0.5);
          node.style.left = (6 + Math.random() * 78) + '%';
          node.style.top = (12 + Math.random() * 66) + '%';
        }
      }
    });
    if (this.id === 'tree' && this.t > 30) this.finish();
    if (this.id === 'santa' && this.t > 30) this.finish();
    if (this.id === 'fireworks' && this.t > 60) this.finish();
    this.renderHud();
  },

  removeItem(node, clicked) {
    const index = this.items.indexOf(node);
    if (index >= 0) this.items.splice(index, 1);
    if (node && node.parentNode) node.parentNode.removeChild(node);
    if (clicked && MB.Audio) MB.Audio.sfx('click');
  },

  renderHud() {
    const hud = this.el('mg-hud');
    if (!hud) return;
    let text = '';
    if (this.id === 'tree') text = 'ОЧКИ: ' + this.score + ' / 100 · ОШИБКИ: ' + this.errors;
    else if (this.id === 'santa') text = 'ПОЙМАНО: ' + this.catches + ' / 10 · МОНЕТЫ: ' + this.score;
    else if (this.id === 'gifts') text = 'ВЕРНО: ' + this.score + ' · ОШИБКИ: ' + this.errors + ' / 3';
    else if (this.id === 'fireworks') text = 'ШАГ: ' + this.inputSequence.length + ' / ' + this.sequence.length;
    hud.textContent = text;
  },

  // ---------- 🎄 Укрась ёлку ----------
  startTree() {
    const stage = this.el('mg-stage');
    if (!stage) return;
    const tree = document.createElement('div');
    tree.className = 'mg-tree';
    tree.textContent = '🎄';
    stage.appendChild(tree);
    this.tree = tree;
    const self = this;
    this.spawnT = 0;
    this.spawnTimer = window.setInterval(function () {
      if (!self.active || self.id !== 'tree') return;
      const node = document.createElement('button');
      node.type = 'button';
      const bomb = Math.random() < 0.22;
      node.className = 'mg-fall' + (bomb ? ' is-bomb' : '');
      node.textContent = bomb ? '💣' : ['🔴', '🔵', '🟡', '🟣', '⭐'][Math.floor(Math.random() * 5)];
      node.dataset.kind = 'fall';
      node.dataset.y = '0';
      node.dataset.speed = String(24 + Math.random() * 18);
      node.style.left = (4 + Math.random() * 84) + '%';
      node.style.top = '0%';
      node.addEventListener('click', function () {
        if (!self.active) return;
        if (bomb) {
          self.errors += 1;
          self.score = Math.max(0, self.score - 5);
          if (MB.Audio) MB.Audio.sfx('hurt');
          if (MB.Effects) MB.Effects.shake(0.4);
        } else {
          self.score += 2;
          if (MB.Audio) MB.Audio.sfx('money');
          if (self.score >= 100 && !self.finished) self.finish();
        }
        self.removeItem(node, true);
        self.renderHud();
      });
      self.addItem(node);
      stage.appendChild(node);
    }, 620);
  },

  // ---------- 🎅 Поймай Санту ----------
  startSanta() {
    const stage = this.el('mg-stage');
    if (!stage) return;
    const self = this;
    const santa = document.createElement('button');
    santa.type = 'button';
    santa.className = 'mg-santa';
    santa.textContent = '🎅';
    santa.dataset.kind = 'santa';
    santa.dataset.nextMove = '0';
    santa.style.left = '40%';
    santa.style.top = '40%';
    santa.addEventListener('click', function () {
      if (!self.active) return;
      self.catches += 1;
      if (MB.Audio) MB.Audio.sfx('money');
      self.pay(50000, 'САНТА ПОЙМАН · +' + MB.Utils.formatMoney(50000));
      self.renderHud();
      if (self.catches >= 10 && !self.finished) self.finish();
    });
    stage.appendChild(santa);
    this.addItem(santa);
    this.coinTimer = window.setInterval(function () {
      if (!self.active || self.id !== 'santa') return;
      const coin = document.createElement('button');
      coin.type = 'button';
      coin.className = 'mg-coin';
      coin.textContent = '🪙';
      coin.dataset.kind = 'still';
      coin.style.left = (8 + Math.random() * 80) + '%';
      coin.style.top = (14 + Math.random() * 68) + '%';
      coin.addEventListener('click', function () {
        if (!self.active) return;
        self.score += 1;
        self.pay(5000, 'МОНЕТА · +' + MB.Utils.formatMoney(5000));
        self.removeItem(coin, true);
        self.renderHud();
      });
      stage.appendChild(coin);
      self.addItem(coin);
      window.setTimeout(function () { self.removeItem(coin, false); }, 6000);
    }, 1500);
  },

  // ---------- 🎁 Упакуй подарки ----------
  startGifts() {
    const stage = this.el('mg-stage');
    if (!stage) return;
    this.nextGift();
  },

  nextGift() {
    const stage = this.el('mg-stage');
    if (!stage || !this.active) return;
    stage.textContent = '';
    this.items = [];
    const sizes = ['small', 'medium', 'large'];
    const names = { small: 'МАЛАЯ', medium: 'СРЕДНЯЯ', large: 'БОЛЬШАЯ' };
    const icons = { small: '🎁', medium: '🎁', large: '🎁' };
    const correct = sizes[Math.floor(Math.random() * sizes.length)];
    const gift = document.createElement('div');
    gift.className = 'mg-gift mg-gift-' + correct;
    gift.textContent = icons[correct];
    stage.appendChild(gift);
    const self = this;
    const row = document.createElement('div');
    row.className = 'mg-box-row';
    sizes.forEach(function (size) {
      const box = document.createElement('button');
      box.type = 'button';
      box.className = 'mg-box mg-box-' + size;
      box.textContent = names[size];
      box.addEventListener('click', function () {
        if (!self.active) return;
        if (size === correct) {
          self.score += 1;
          if (MB.Audio) MB.Audio.sfx('money');
          if (self.score >= 10 && !self.finished) { self.finish(); return; }
          self.nextGift();
        } else {
          self.errors += 1;
          if (MB.Audio) MB.Audio.sfx('hurt');
          if (self.errors >= 3) {
            self.explodeGift();
          } else {
            self.renderHud();
          }
        }
      });
      row.appendChild(box);
    });
    stage.appendChild(row);
    this.renderHud();
  },

  explodeGift() {
    if (this.finished) return;
    if (MB.Effects) MB.Effects.shake(0.8);
    if (MB.Audio) MB.Audio.sfx('explosion');
    if (MB.Player && MB.Player.takeDamage) MB.Player.takeDamage(25, 'minigame');
    if (MB.UI && MB.UI.toast) MB.UI.toast('ПОДАРОК ВЗОРВАЛСЯ! −25 HP', 'bad');
    this.finish();
  },

  // ---------- 🎇 Фейерверк-шоу ----------
  startFireworks() {
    const stage = this.el('mg-stage');
    if (!stage) return;
    const buttons = ['А', 'Б', 'В', 'Г'];
    this.sequence = [];
    const length = 5 + Math.floor(Math.random() * 4);
    for (let i = 0; i < length; i += 1) {
      this.sequence.push(buttons[Math.floor(Math.random() * buttons.length)]);
    }
    this.inputSequence = [];
    const self = this;
    const row = document.createElement('div');
    row.className = 'mg-box-row';
    buttons.forEach(function (label) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mg-box mg-fw';
      btn.textContent = label;
      btn.addEventListener('click', function () {
        if (!self.active) return;
        const index = self.inputSequence.length;
        const expected = self.sequence[index];
        self.inputSequence.push(label);
        if (label !== expected) {
          self.errors += 1;
          if (MB.Audio) MB.Audio.sfx('hurt');
          self.finish();
          return;
        }
        if (MB.Audio) MB.Audio.sfx('click');
        if (self.inputSequence.length >= self.sequence.length) self.finish();
        self.renderHud();
      });
      row.appendChild(btn);
    });
    stage.appendChild(row);
    const seq = document.createElement('div');
    seq.className = 'mg-sequence';
    seq.textContent = 'ПОСЛЕДОВАТЕЛЬНОСТЬ: ' + this.sequence.join(' · ');
    stage.appendChild(seq);
    this.renderHud();
  },

  pay(amount, text) {
    const p = MB.Game && MB.Game.profile;
    if (p) {
      p.wallet = Math.max(0, (parseInt(p.wallet, 10) || 0) + amount);
      this.reward = (this.reward || 0) + amount;
      if (MB.Game.persistProfile) MB.Game.persistProfile();
      if (MB.UI && MB.UI.setProfile) MB.UI.setProfile(p);
    }
    if (MB.UI && MB.UI.toast) MB.UI.toast(text, 'good');
  },

  grantCase(caseId) {
    const p = MB.Game && MB.Game.profile;
    if (!p || !MB.Cases || !MB.Cases.grantFreeCase) return null;
    const def = MB.Cases.caseById ? MB.Cases.caseById(caseId) : null;
    MB.Cases.grantFreeCase(p, caseId, 1);
    if (MB.Game.persistProfile) MB.Game.persistProfile();
    if (MB.UI) {
      MB.UI.toast('НОВОГОДНИЙ КЕЙС: ' + (def ? def.name : caseId.toUpperCase()), 'good');
      if (MB.UI.setProfile) MB.UI.setProfile(p);
    }
    return def;
  },

  finish() {
    if (this.finished) return;
    this.finished = true;
    this.active = false;
    if (this.tick) window.clearInterval(this.tick);
    if (this.spawnTimer) window.clearInterval(this.spawnTimer);
    if (this.coinTimer) window.clearInterval(this.coinTimer);
    this.tick = null;
    this.spawnTimer = null;
    this.coinTimer = null;
    const p = MB.NewYear && MB.NewYear.ensureProfile();
    const record = p ? p.ny.minigames[this.id] : null;
    if (record) {
      record.plays += 1;
      record.best = Math.max(record.best, this.score);
      if (MB.Game && MB.Game.persistProfile) MB.Game.persistProfile();
    }
    let text = '';
    if (this.id === 'tree') {
      if (this.score >= 100) {
        this.grantCase('ny_santa_case');
        text = 'ЁЛКА УКРАШЕНА! НАГРАДА: КЕЙС «МЕШОК САНТЫ»';
      } else {
        text = 'ОЧКОВ: ' + this.score + ' / 100 — нужен кейс? Попробуй ещё!';
      }
    } else if (this.id === 'santa') {
      text = 'ПОЙМАНО САНТ: ' + this.catches + ' · ЗАРАБОТАНО: ' +
        MB.Utils.formatMoney(this.reward || 0);
    } else if (this.id === 'gifts') {
      if (this.score >= 10) {
        this.grantCase('ny_frost_case');
        text = 'ВСЕ ПОДАРКИ УПАКОВАНЫ! НАГРАДА: КЕЙС «ЗИМНЯЯ СКАЗКА»';
      } else {
        text = 'ВЕРНО УПАКОВАНО: ' + this.score + ' · ОШИБОК: ' + this.errors;
      }
    } else if (this.id === 'fireworks') {
      const total = Math.max(1, this.sequence.length);
      const accuracy = Math.round((this.inputSequence.length - this.errors) / total * 100);
      if (this.errors === 0 && this.inputSequence.length >= this.sequence.length) {
        this.grantCase('ny_fireworks_case');
        text = 'ИДЕАЛЬНОЕ ШОУ 100%! НАГРАДА: КЕЙС «ФЕЙЕРВЕРКИ»';
      } else if (accuracy >= 60) {
        this.grantCase('ny_santa_case');
        text = 'ШОУ ' + Math.max(0, accuracy) + '% · НАГРАДА: КЕЙС «МЕШОК САНТЫ»';
      } else {
        this.pay(50000, 'УТЕШИТЕЛЬНЫЙ ПРИЗ');
        text = 'ТОЧНОСТЬ ' + Math.max(0, accuracy) + '% · +' +
          MB.Utils.formatMoney(50000);
      }
    }
    const box = this.el('mg-result');
    if (box) {
      box.classList.remove('is-hidden');
      box.textContent = text;
    }
    const banner = this.el('mg-banner');
    if (banner) banner.classList.add('is-out');
    if (MB.Audio && MB.Audio.sfx) MB.Audio.sfx('victory');
    if (MB.Achievements) MB.Achievements.check(MB.Game && MB.Game.profile);
    this.renderHud();
  },

  close() {
    if (this.active) this.finish();
    this.clearStage();
    this.items = [];
    this.finished = false;
    this.id = null;
    if (MB.UI) MB.UI.show(this.prevScreen || 'menu');
    this.prevScreen = null;
    if (MB.Game && MB.Game.state === 'fight') {
      if (MB.Input) {
        MB.Input.setEnabled(true);
        MB.Input.setLook(true);
      }
    }
  }
};
