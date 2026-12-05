/* ============================================================================
   cameos.js — Гид, Рыцарь, Квиррел и Безголовый: диалоги и коллекция.
   ========================================================================== */
window.MB = window.MB || {};

MB.Cameos = {
  LIST: [
    {
      id: 'guide', game: 'TERRARIA', name: 'ГИД',
      quote: 'Попробуй воду из озера — она лечит. И не забывай про факелы.'
    },
    {
      id: 'knight', game: 'HOLLOW KNIGHT', name: 'РЫЦАРЬ',
      quote: '…\nМОЛЧАНИЕ — ТОЖЕ ОТВЕТ.'
    },
    {
      id: 'quirrel', game: 'HOLLOW KNIGHT', name: 'КВИРРЕЛ',
      quote: 'Я не боюсь. Я просто… устал.'
    },
    {
      id: 'beheaded', game: 'DEAD CELLS', name: 'БЕЗГОЛОВЫЙ',
      quote: 'Ты снова умер. Начни заново.\nКЛЕТКИ ПОМНЯТ ВСЁ.'
    }
  ],
  bound: false,

  def(id) {
    return this.LIST.filter(function (item) { return item.id === id; })[0] || null;
  },

  ensureProfile(profile) {
    const target = profile || (MB.Game && MB.Game.profile);
    if (!target) return null;
    if (!target.cameos || typeof target.cameos !== 'object') target.cameos = {};
    if (!Array.isArray(target.cameos.found)) target.cameos.found = [];
    return target;
  },

  found(profile, id) {
    const target = this.ensureProfile(profile);
    return !!(target && target.cameos.found.indexOf(id) >= 0);
  },

  markFound(profile, id) {
    const target = this.ensureProfile(profile);
    if (!target || !id) return;
    if (target.cameos.found.indexOf(id) < 0) target.cameos.found.push(id);
  },

  talk(id) {
    const def = this.def(id);
    if (!def) return null;
    const profile = this.ensureProfile();
    this.markFound(profile, id);
    if (MB.Game && MB.Game.persistProfile) MB.Game.persistProfile();
    this.renderMenu();
    this.showDialog(def);
    if (MB.Audio && MB.Audio.sfx) MB.Audio.sfx('click');
    return def;
  },

  showDialog(def) {
    if (!def) return;
    const screen = document.getElementById('screen-cameo');
    const game = document.getElementById('cameo-game');
    const name = document.getElementById('cameo-name');
    const quote = document.getElementById('cameo-quote');
    if (game) game.textContent = def.game;
    if (name) name.textContent = def.name;
    if (quote) quote.textContent = def.quote;
    if (screen) screen.classList.add('is-active');
    if (MB.Input) {
      MB.Input.setEnabled(false);
      MB.Input.setLook(false);
    }
  },

  hideDialog() {
    const screen = document.getElementById('screen-cameo');
    if (screen) screen.classList.remove('is-active');
    if (MB.Input) {
      MB.Input.setEnabled(true);
      MB.Input.setLook(MB.Game && MB.Game.state === 'hub');
    }
  },

  init() {
    this.ensureProfile();
    if (!this.bound) {
      this.bound = true;
      const close = document.getElementById('btn-cameo-close');
      if (close) close.addEventListener('click', () => this.hideDialog());
    }
    this.renderMenu();
  },

  renderMenu() {
    const box = document.getElementById('menu-cameos');
    if (!box) return;
    const profile = this.ensureProfile();
    box.textContent = '';
    const self = this;
    this.LIST.forEach(function (def) {
      const found = self.found(profile, def.id);
      const card = document.createElement('div');
      card.className = 'cameo-card' + (found ? ' is-found' : '');
      const game = document.createElement('small');
      game.textContent = def.game;
      const name = document.createElement('b');
      name.textContent = found ? def.name : '???';
      const quote = document.createElement('em');
      quote.textContent = found ? def.quote : 'НАЙДИ ПЕРСОНАЖА В ХАБЕ';
      card.appendChild(game);
      card.appendChild(name);
      card.appendChild(quote);
      box.appendChild(card);
    });
    const status = document.getElementById('cameos-status');
    if (status) {
      const total = this.LIST.length;
      const count = profile ? profile.cameos.found.length : 0;
      status.textContent = 'НАЙДЕНО ' + Math.min(total, count) + ' / ' + total;
    }
  },

  // Стрела попала в Квиррела на крыше.
  hitArrow(pos) {
    if (!MB.Game || MB.Game.state !== 'hub' || !pos) return false;
    const arena = MB.Game.arena;
    if (!arena || !arena.cameos) return false;
    const cameo = arena.cameos.filter(function (item) {
      return item.id === 'quirrel';
    })[0];
    if (!cameo || !cameo.mesh || cameo.down) return false;
    const root = cameo.mesh.root || cameo.mesh;
    if (!root || root.position.y < arena.baseY + 5) return false;
    const target = root.position;
    if (Math.abs(pos.y - (target.y + 1.2)) > 2.4) return false;
    if (MB.Utils.dist2D(pos, target) > 2.6) return false;

    const landing = cameo.landing || { x: 24, z: -24 };
    root.position.set(landing.x, arena.baseY, landing.z);
    root.rotation.y = Math.PI;
    cameo.x = landing.x;
    cameo.z = landing.z;
    cameo.down = true;
    if (MB.Game.run) MB.Game.run.quirrelDown = true;
    if (MB.Effects) MB.Effects.spark(root.position.add(new BABYLON.Vector3(0, 1.5, 0)),
      '#8ef0ff', 16, 5);
    if (MB.UI && MB.UI.toast) MB.UI.toast('КВИРРЕЛ СПУСТИЛСЯ ВНИЗ', 'info');
    if (MB.Audio && MB.Audio.sfx) MB.Audio.sfx('hit');
    return true;
  }
};
