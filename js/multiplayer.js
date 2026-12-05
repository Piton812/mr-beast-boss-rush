/* ============================================================================
   multiplayer.js — клиент лобби и совместных боёв (WebSocket).
   Сервер: server.js (Node, без зависимостей).
   ========================================================================== */
window.MB = window.MB || {};

MB.Multiplayer = {
  ws: null,
  url: '',
  connected: false,
  connecting: false,
  name: '',
  playerId: null,
  lobby: null,
  you: null,
  lobbies: [],
  chat: [],
  remotes: {},
  active: false,
  bossHp: null,
  bossMaxHp: null,
  stateT: 0,
  bound: false,
  statusText: 'НЕ ПОДКЛЮЧЕНО',
  pendingCreate: null,
  createTimer: 0,

  el(id) { return document.getElementById(id); },

  // Приводит адрес сервера к ws:// или wss://.
  normalizeServer(value) {
    let text = String(value == null ? '' : value).trim();
    if (!text) return '';
    if (text.indexOf('http://') === 0) text = 'ws://' + text.slice(7);
    else if (text.indexOf('https://') === 0) text = 'wss://' + text.slice(8);
    else if (text.indexOf('ws://') !== 0 && text.indexOf('wss://') !== 0) {
      text = 'ws://' + text;
    }
    return text.replace(/\/+$/, '');
  },

  // Сервер по умолчанию: тот же origin, если страницу отдаёт наш server.js.
  defaultServer() {
    try {
      const proto = location.protocol;
      if ((proto === 'http:' || proto === 'https:') && location.port) {
        return (proto === 'https:' ? 'wss://' : 'ws://') + location.host;
      }
      if (proto === 'file:') return 'ws://127.0.0.1:8091';
    } catch (e) { /* пусто */ }
    // https-страница без порта (GitHub Pages): ws://localhost браузер заблокирует.
    return '';
  },

  // Смешанный контент: https-страница не может открыть ws://.
  mixedBlocked(target) {
    try {
      return location.protocol === 'https:' && String(target || '').indexOf('ws://') === 0;
    } catch (e) {
      return false;
    }
  },

  loadPrefs() {
    try {
      this.name = localStorage.getItem('mb_mp_name') || 'Игрок';
      const saved = localStorage.getItem('mb_mp_server');
      this.url = this.normalizeServer(saved || this.defaultServer());
    } catch (e) {
      this.name = 'Игрок';
      this.url = this.normalizeServer(this.defaultServer());
    }
  },

  savePrefs() {
    try {
      localStorage.setItem('mb_mp_name', this.name);
      localStorage.setItem('mb_mp_server', this.url);
    } catch (e) { /* приватный режим */ }
  },

  status(text, kind) {
    this.statusText = text;
    const node = this.el('mp-status');
    if (!node) return;
    node.textContent = text;
    node.classList.remove('is-good', 'is-bad');
    if (kind === 'good') node.classList.add('is-good');
    else if (kind === 'bad') node.classList.add('is-bad');
  },

  // Ссылка, по которой открывается эта же игра с экраном лобби.
  localPageUrl() {
    try {
      if ((location.protocol === 'http:' || location.protocol === 'https:') && location.port) {
        return location.origin + '/?mp=1';
      }
    } catch (e) { /* пусто */ }
    return 'http://127.0.0.1:8091/?mp=1';
  },

  copyServerLink() {
    const text = this.localPageUrl();
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text);
      }
    } catch (e) { /* пусто */ }
    if (MB.UI && MB.UI.toast) MB.UI.toast('СКОПИРОВАНО: ' + text, 'info');
  },

  hintNoServer() {
    this.status('СЕРВЕР НЕ ЗАПУЩЕН · ИНТЕРНЕТ НЕ НУЖЕН — ЗАПУСТИ start_multiplayer.bat, ' +
      'АДРЕС БУДЕТ В ЕГО ОКНЕ (обычно ' + this.localPageUrl() + ')', 'bad');
  },

  open() {
    this.loadPrefs();
    try {
      const params = new URLSearchParams(location.search);
      const fromUrl = params.get('server');
      if (fromUrl) {
        this.url = this.normalizeServer(fromUrl);
        this.savePrefs();
      }
    } catch (e) { /* пусто */ }
    this.bindUi();
    MB.UI.show('mp');
    MB.Player.setMode('none');
    MB.Input.setEnabled(false);
    MB.Input.setLook(false);
    MB.Input.unlock();
    this.fillBossSelect();
    const server = this.el('mp-server');
    if (server) server.value = this.url || 'ws://127.0.0.1:8091';
    const name = this.el('mp-name');
    if (name) name.value = this.name;
    this.renderLobby();
    this.renderLobbies();
    if (this.connected) {
      this.send({ t: 'list' });
      return;
    }
    if (this.mixedBlocked(this.url)) {
      this.status('БРАУЗЕР БЛОКИРУЕТ ws:// ИЗ https-СТРАНИЦЫ · ' +
        'ОТКРОЙ http://127.0.0.1:8091/?mp=1', 'bad');
      return;
    }
    this.connectBest();
  },

  close() {
    MB.UI.show('menu');
  },

  connect(url) {
    if (this.connecting) return;
    const target = this.normalizeServer(url);
    if (!target) {
      this.hintNoServer();
      return;
    }
    if (this.mixedBlocked(target)) {
      this.status('БРАУЗЕР БЛОКИРУЕТ ws:// ИЗ https-СТРАНИЦЫ · ' +
        'ОТКРОЙ http://127.0.0.1:8091/?mp=1', 'bad');
      return;
    }
    this.url = target;
    this.savePrefs();
    this.connecting = true;
    this.status('ПОДКЛЮЧЕНИЕ К ' + target + '…');
    let ws = null;
    try {
      ws = new WebSocket(target);
    } catch (error) {
      this.connecting = false;
      this.status('НЕВЕРНЫЙ АДРЕС: ' + error.message, 'bad');
      return;
    }
    const self = this;
    const timer = setTimeout(function () {
      if (self.connected) return;
      self.connecting = false;
      try { ws.close(); } catch (e) { /* пусто */ }
      self.hintNoServer();
    }, 6000);
    this.ws = ws;
    ws.onopen = function () {
      clearTimeout(timer);
      self.connecting = false;
      self.connected = true;
      self.status('ПОДКЛЮЧЕНО: ' + target, 'good');
      self.send({ t: 'hello', name: self.name });
    };
    ws.onmessage = function (event) { self.handle(event.data); };
    ws.onerror = function () {
      clearTimeout(timer);
      self.connecting = false;
      if (!self.connected) {
        self.status('ОШИБКА СОЕДИНЕНИЯ · СЕРВЕР НЕ ЗАПУЩЕН ИЛИ АДРЕС НЕВЕРНЫЙ', 'bad');
      }
    };
    ws.onclose = function (event) {
      clearTimeout(timer);
      self.connecting = false;
      const was = self.connected;
      self.connected = false;
      self.lobby = null;
      self.you = null;
      self.pendingCreate = null;
      clearTimeout(self.createTimer);
      self.setCreateBusy(false);
      self.renderLobby();
      if (was) {
        self.status('СОЕДИНЕНИЕ ЗАКРЫТО (' + (event.code || 1006) + ') — ПЕРЕПОДКЛЮЧИСЬ', 'bad');
      } else {
        self.hintNoServer();
      }
    };
  },

  // Возможные адреса сервера: параметр, сохранённый, свой origin, порты 8091–8096.
  candidates() {
    const list = [];
    const self = this;
    const add = function (value) {
      const target = self.normalizeServer(value);
      if (!target) return;
      if (self.mixedBlocked(target)) return;
      if (list.indexOf(target) < 0) list.push(target);
    };
    try {
      const params = new URLSearchParams(location.search);
      add(params.get('server'));
    } catch (e) { /* пусто */ }
    add(this.url);
    try {
      if ((location.protocol === 'http:' || location.protocol === 'https:') && location.port) {
        add((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host);
      }
    } catch (e) { /* пусто */ }
    if (location.protocol !== 'https:') {
      for (let port = 8091; port <= 8096; port += 1) add('ws://127.0.0.1:' + port);
      add('ws://localhost:8091');
    }
    return list;
  },

  probe(target, ms) {
    return new Promise(function (resolve) {
      let ws = null;
      try {
        ws = new WebSocket(target);
      } catch (e) {
        resolve(false);
        return;
      }
      let done = false;
      const finish = function (ok) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        try { ws.close(); } catch (e) { /* пусто */ }
        resolve(ok);
      };
      const timer = setTimeout(function () { finish(false); }, ms || 1200);
      ws.onopen = function () { finish(true); };
      ws.onerror = function () { finish(false); };
      ws.onclose = function () { finish(false); };
    });
  },

  // Автопоиск: перебирает адреса, пока какой-нибудь не ответит.
  async connectBest() {
    if (this.connected) {
      this.send({ t: 'list' });
      return;
    }
    if (this.connecting) return;
    const list = this.candidates();
    if (!list.length) {
      this.hintNoServer();
      this.pendingCreate = null;
      this.setCreateBusy(false);
      return;
    }
    this.connecting = true;
    for (let i = 0; i < list.length; i += 1) {
      this.status('ИЩУ СЕРВЕР… ' + (i + 1) + '/' + list.length + ' · ' + list[i]);
      const ok = await this.probe(list[i]);
      if (ok) {
        this.connecting = false;
        this.connect(list[i]);
        return;
      }
    }
    this.connecting = false;
    this.pendingCreate = null;
    clearTimeout(this.createTimer);
    this.setCreateBusy(false);
    this.hintNoServer();
  },

  // Ссылка-приглашение: открывает лобби и сразу подключает к этому серверу.
  inviteLink() {
    let ws = '';
    try { ws = this.connected ? this.url : ''; } catch (e) { /* пусто */ }
    try {
      if ((location.protocol === 'http:' || location.protocol === 'https:') && location.port) {
        const base = location.origin + '/?mp=1';
        if (ws && !this.mixedBlocked(ws)) {
          return base + '&server=' + encodeURIComponent(ws);
        }
        return base;
      }
    } catch (e) { /* пусто */ }
    return this.localPageUrl();
  },

  copyInvite() {
    const text = this.inviteLink();
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text);
      }
    } catch (e) { /* пусто */ }
    if (MB.UI && MB.UI.toast) {
      MB.UI.toast('ССЫЛКА-ПРИГЛАШЕНИЕ СКОПИРОВАНА: ' + text, 'info');
    }
  },

  disconnect() {
    if (this.ws) {
      try { this.ws.close(); } catch (e) { /* пусто */ }
    }
    this.ws = null;
    this.connected = false;
  },

  send(message) {
    if (!this.ws || this.ws.readyState !== 1) return false;
    try {
      this.ws.send(JSON.stringify(message));
      return true;
    } catch (error) {
      return false;
    }
  },

  bindUi() {
    if (this.bound) return;
    this.bound = true;
    const self = this;
    const click = function (id, fn) {
      const node = self.el(id);
      if (node) node.addEventListener('click', function () {
        if (MB.Audio.forceResume) MB.Audio.forceResume();
        MB.Audio.sfx('click');
        fn();
      });
    };
    click('btn-mp-connect', function () {
      const server = self.el('mp-server');
      const name = self.el('mp-name');
      if (name) {
        self.name = String(name.value || '').trim().slice(0, 16) || 'Игрок';
        self.savePrefs();
      }
      if (self.ws) self.disconnect();
      self.connect(server ? server.value : self.url);
    });
    click('btn-mp-refresh', function () { self.send({ t: 'list' }); });
    click('btn-mp-find', function () { self.connectBest(); });
    click('btn-mp-invite', function () { self.copyInvite(); });
    click('btn-mp-create', function () { self.createFromForm(); });
    click('btn-mp-leave', function () { self.leave(); });
    click('btn-mp-start', function () { self.startMatch(); });
    click('btn-mp-chat', function () { self.sendChat(); });
    click('btn-mp-close', function () { self.close(); });
    click('btn-mp-copy', function () { self.copyServerLink(); });
    const chat = this.el('mp-chat-input');
    if (chat) {
      chat.addEventListener('keydown', function (event) {
        if (event.key === 'Enter') {
          event.preventDefault();
          self.sendChat();
        }
      });
    }
  },

  setCreateBusy(on, label) {
    const btn = this.el('btn-mp-create');
    if (!btn) return;
    btn.disabled = !!on;
    btn.textContent = on ? (label || 'СОЗДАЮ…') : 'СОЗДАТЬ';
  },

  armCreateTimeout(ms) {
    const self = this;
    clearTimeout(this.createTimer);
    this.createTimer = setTimeout(function () {
      if (self.lobby) return;
      self.pendingCreate = null;
      self.setCreateBusy(false);
      MB.Multiplayer.status('ЛОББИ НЕ СОЗДАНО — СЕРВЕР НЕ ОТВЕТИЛ', 'bad');
      if (MB.UI && MB.UI.toast) {
        MB.UI.toast('СЕРВЕР НЕ ОТВЕТИЛ — ЗАПУСТИ start_multiplayer.bat', 'warn');
      }
    }, ms || 8000);
  },

  createFromForm() {
    const name = this.el('mp-create-name');
    const pass = this.el('mp-create-pass');
    const max = this.el('mp-create-max');
    const payload = {
      t: 'create',
      name: name ? String(name.value || '').trim().slice(0, 24) : '',
      password: pass ? String(pass.value || '') : '',
      maxPlayers: max ? parseInt(max.value, 10) || 4 : 4
    };
    if (this.connected && this.send(payload)) {
      if (pass) pass.value = '';
      this.pendingCreate = null;
      this.setCreateBusy(true);
      this.status('СОЗДАЮ ЛОББИ…');
      this.armCreateTimeout(8000);
      return;
    }
    // Ещё не подключены: запоминаем и создаём сразу после hello.
    this.pendingCreate = { payload: payload, at: Date.now() };
    this.setCreateBusy(true, 'ПОДКЛЮЧАЮСЬ…');
    this.status('ПОДКЛЮЧАЮСЬ, ЗАТЕМ СОЗДАМ ЛОББИ…');
    if (pass) pass.value = '';
    if (MB.UI && MB.UI.toast) {
      MB.UI.toast('ПОДКЛЮЧАЮСЬ К СЕРВЕРУ — ЛОББИ СОЗДАСТСЯ САМО', 'info');
    }
    this.armCreateTimeout(15000);
    if (!this.connecting) this.connectBest();
  },

  flushPendingCreate() {
    if (!this.pendingCreate) return;
    const payload = this.pendingCreate.payload;
    this.pendingCreate = null;
    clearTimeout(this.createTimer);
    if (this.send(payload)) {
      this.setCreateBusy(true);
      this.status('СОЗДАЮ ЛОББИ…');
      this.armCreateTimeout(8000);
    } else {
      this.setCreateBusy(false);
      if (MB.UI && MB.UI.toast) MB.UI.toast('НЕ УДАЛОСЬ ОТПРАВИТЬ СОЗДАНИЕ ЛОББИ', 'warn');
    }
  },

  sendChat() {
    const input = this.el('mp-chat-input');
    if (!input) return;
    const text = String(input.value || '').trim();
    if (!text) return;
    this.send({ t: 'chat', text: text });
    input.value = '';
  },

  fillBossSelect() {
    const sel = this.el('mp-boss');
    if (!sel || !MB.Data || sel.dataset.filled) return;
    sel.dataset.filled = '1';
    sel.textContent = '';
    (MB.Rules ? MB.Rules.allIds() : Object.keys(MB.Data.bosses)).forEach(function (id) {
      const def = MB.Data.bosses[id];
      if (!def) return;
      const option = document.createElement('option');
      option.value = id;
      option.textContent = def.name;
      sel.appendChild(option);
    });
  },

  handle(raw) {
    let msg = null;
    try {
      msg = JSON.parse(String(raw));
    } catch (error) {
      return;
    }
    if (!msg || !msg.t) return;
    if (msg.t === 'hello') {
      this.playerId = msg.id;
      if (msg.name) this.name = msg.name;
      this.flushPendingCreate();
      return;
    }
    if (msg.t === 'lobbies') {
      this.lobbies = Array.isArray(msg.list) ? msg.list : [];
      this.renderLobbies();
      return;
    }
    if (msg.t === 'joined') {
      this.lobby = msg.lobby;
      this.you = msg.you;
      clearTimeout(this.createTimer);
      this.setCreateBusy(false);
      if (this.lobby && this.lobby.name) {
        this.status('ЛОББИ: ' + this.lobby.name, 'good');
      }
      this.renderLobby();
      return;
    }
    if (msg.t === 'players') {
      if (this.lobby) {
        this.lobby.players = msg.players || [];
        this.lobby.hostId = msg.hostId;
        this.lobby.state = msg.state;
      }
      this.renderLobby();
      return;
    }
    if (msg.t === 'host' && this.lobby) {
      this.lobby.hostId = msg.hostId;
      this.you = { id: this.playerId, host: msg.hostId === this.playerId };
      this.renderLobby();
      return;
    }
    if (msg.t === 'started') {
      this.beginMatch(msg.bossId, msg.bossHp, msg.bossMaxHp);
      return;
    }
    if (msg.t === 'bossHp') {
      this.bossHp = msg.hp;
      this.bossMaxHp = msg.maxHp;
      this.applyBossHp(msg.hp);
      return;
    }
    if (msg.t === 'bossDead') {
      this.finishMatch();
      return;
    }
    if (msg.t === 'state') {
      this.applyRemoteStates(msg.players || []);
      return;
    }
    if (msg.t === 'chat') {
      this.chat.push({ from: msg.from, text: msg.text });
      if (this.chat.length > 60) this.chat.shift();
      this.renderChat();
      return;
    }
    if (msg.t === 'left') {
      this.lobby = null;
      this.you = null;
      this.active = false;
      clearTimeout(this.createTimer);
      this.setCreateBusy(false);
      this.renderLobby();
      return;
    }
    if (msg.t === 'error') {
      clearTimeout(this.createTimer);
      this.pendingCreate = null;
      this.setCreateBusy(false);
      MB.UI.toast(msg.message || 'Ошибка мультиплеера', 'warn');
    }
  },

  leave() {
    if (this.active) MB.Game.exitMpMatch();
    this.send({ t: 'leave' });
    this.lobby = null;
    this.you = null;
    this.renderLobby();
  },

  startMatch() {
    if (!this.lobby || !this.you || !this.you.host) {
      MB.UI.toast('НАЧАТЬ БОЙ МОЖЕТ ТОЛЬКО ХОСТ', 'warn');
      return;
    }
    const sel = this.el('mp-boss');
    const bossId = sel ? sel.value : 'fire_dragon';
    const def = MB.Data.bosses[bossId];
    if (!def) return;
    this.send({ t: 'start', bossId: bossId, maxHp: def.hp || 1000 });
  },

  beginMatch(bossId, hp, maxHp) {
    this.active = true;
    this.bossHp = hp;
    this.bossMaxHp = maxHp;
    this.chat = [];
    MB.UI.show('hud');
    MB.Game.startMpBoss(bossId);
  },

  // Урон босса уходит на сервер; локальные HP откатываются к серверным.
  attachBoss(boss) {
    if (!boss) return;
    const mp = this;
    const orig = boss.takeDamage.bind(boss);
    boss.takeDamage = function (amount, kind, pos) {
      if (!mp.active) return orig(amount, kind, pos);
      const before = boss.hp;
      const dealt = orig(amount, kind, pos);
      // Возвращаем HP: им управляет сервер, но побочные эффекты удара
      // (руны, кристаллы, части) должны срабатывать локально.
      if (boss.hp < before) boss.hp = before;
      const dmg = Math.max(0, Math.round(Number(dealt) || 0));
      if (dmg > 0) mp.send({ t: 'damage', amount: dmg });
      return dealt;
    };
  },

  applyBossHp(hp) {
    const boss = MB.Game && MB.Game.boss;
    if (!boss) return;
    const next = Math.max(0, Math.min(boss.maxHp, Number(hp) || 0));
    boss.hp = next;
    if (MB.UI && MB.UI.setBossBar) {
      MB.UI.setBossBar(boss.def, boss.hp, boss.maxHp, boss.phase);
    }
    if (next <= 0 && boss.alive) boss.die();
  },

  finishMatch() {
    if (!this.active) return;
    this.active = false;
    this.clearRemotes();
    MB.UI.toast('БОСС ПОВЕРЖЕН ВСЕЙ КОМАНДОЙ!', 'good');
    const self = this;
    setTimeout(function () {
      if (MB.Game) MB.Game.exitMpMatch();
      self.open();
    }, 1200);
  },

  // ---------- Другие игроки ----------
  spawnRemote(id, name) {
    if (!MB.Game || !MB.Game.scene) return null;
    if (this.remotes[id]) return this.remotes[id];
    const steve = MB.Models.createSteve(MB.Game.scene);
    let label = null;
    try {
      label = MB.Models.textPlane(MB.Game.scene, String(name || 'Игрок').toUpperCase(), {
        width: 7, height: 1.2, color: '#8ef0ff', stroke: '#06121c', fontSize: 40
      });
      if (label) {
        label.parent = steve.root;
        label.position.set(0, 2.5, 0);
        label.billboardMode = BABYLON.Mesh.BILLBOARDMODE_ALL;
      }
    } catch (e) { /* без подписи */ }
    const remote = {
      id: id,
      name: name,
      steve: steve,
      label: label,
      target: new BABYLON.Vector3(0, 0, 0),
      yaw: 0,
      hp: 100,
      weapon: 'sword'
    };
    this.remotes[id] = remote;
    return remote;
  },

  removeRemote(id) {
    const remote = this.remotes[id];
    if (!remote) return;
    if (remote.label) remote.label.dispose();
    if (remote.steve && remote.steve.root) remote.steve.root.dispose(false, false);
    delete this.remotes[id];
  },

  clearRemotes() {
    Object.keys(this.remotes).forEach((id) => this.removeRemote(id));
  },

  applyRemoteStates(list) {
    const seen = {};
    list.forEach((state) => {
      if (!state || state.id === this.playerId) return;
      const member = (this.lobby && this.lobby.players || []).filter(function (p) {
        return p.id === state.id;
      })[0];
      const remote = this.remotes[state.id] || this.spawnRemote(state.id, member ? member.name : 'Игрок');
      if (!remote) return;
      seen[state.id] = true;
      remote.target.set(state.x || 0, state.y || 0, state.z || 0);
      remote.yaw = state.yaw || 0;
      remote.hp = state.hp;
      remote.weapon = state.weapon;
    });
    Object.keys(this.remotes).forEach((id) => {
      if (!seen[id]) this.removeRemote(id);
    });
  },

  updateRemotes(dt) {
    Object.keys(this.remotes).forEach((id) => {
      const remote = this.remotes[id];
      if (!remote || !remote.steve) return;
      const root = remote.steve.root;
      const k = Math.min(1, dt * 9);
      root.position.x += (remote.target.x - root.position.x) * k;
      root.position.y += (remote.target.y - root.position.y) * k;
      root.position.z += (remote.target.z - root.position.z) * k;
      let delta = remote.yaw - root.rotation.y;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;
      root.rotation.y += delta * Math.min(1, dt * 10);
      if (remote.steve.update) {
        remote.steve.update(dt, Math.abs(delta) > 0.05,
          (MB.Game && MB.Game.t) || (Date.now() / 1000));
      }
    });
  },

  // Вызывается из Game.update.
  tick(dt) {
    if (!this.active) return;
    this.stateT += dt;
    this.updateRemotes(dt);
    if (this.stateT < 1 / 15) return;
    this.stateT = 0;
    const player = MB.Player;
    if (!player) return;
    this.send({
      t: 'state',
      x: Math.round(player.pos.x * 100) / 100,
      y: Math.round(player.pos.y * 100) / 100,
      z: Math.round(player.pos.z * 100) / 100,
      yaw: Math.round(player.yaw * 1000) / 1000,
      weapon: player.weapon,
      hp: Math.round(player.hp)
    });
  },

  // ---------- Интерфейс ----------
  renderLobbies() {
    const list = this.el('mp-lobbies');
    if (!list) return;
    list.textContent = '';
    if (!this.lobbies.length) {
      const empty = document.createElement('p');
      empty.className = 'note';
      empty.textContent = this.connected
        ? 'Лобби пока нет — создай первое.'
        : 'Нет соединения с сервером.';
      list.appendChild(empty);
      return;
    }
    const self = this;
    this.lobbies.forEach(function (lobby) {
      const card = document.createElement('div');
      card.className = 'mp-lobby-card' + (lobby.state === 'game' ? ' is-game' : '') +
        (lobby.locked ? ' is-locked' : '');
      const info = document.createElement('div');
      info.className = 'mp-lobby-info';
      const title = document.createElement('b');
      title.textContent = (lobby.locked ? '🔒 ' : '') + lobby.name;
      const meta = document.createElement('small');
      meta.textContent = lobby.players + ' / ' + lobby.max +
        (lobby.state === 'game' ? ' · В БОЮ' : ' · ОЖИДАНИЕ');
      info.appendChild(title);
      info.appendChild(meta);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn ' + (lobby.state === 'game' ? 'btn-ghost' : 'btn-primary') + ' mp-join';
      btn.textContent = lobby.locked ? 'ПО ПАРОЛЮ' : 'ВОЙТИ';
      btn.addEventListener('click', function () {
        let password = '';
        if (lobby.locked) {
          password = window.prompt('Пароль лобби «' + lobby.name + '»') || '';
          if (!password) return;
        }
        self.send({ t: 'join', id: lobby.id, password: password });
      });
      card.appendChild(info);
      card.appendChild(btn);
      list.appendChild(card);
    });
  },

  renderLobby() {
    const panel = this.el('mp-lobby-panel');
    const list = this.el('mp-players');
    const title = this.el('mp-lobby-title');
    const host = this.el('mp-host-controls');
    const chat = this.el('mp-chat');
    if (!panel) return;
    const inLobby = !!(this.lobby && this.you);
    panel.classList.toggle('is-hidden', !inLobby);
    if (host) host.classList.toggle('is-hidden', !(inLobby && this.you.host));
    if (chat) chat.classList.toggle('is-hidden', !inLobby);
    if (!inLobby) {
      if (list) list.textContent = '';
      return;
    }
    if (title) {
      title.textContent = (this.lobby.locked ? '🔒 ' : '') + this.lobby.name;
    }
    if (!list) return;
    list.textContent = '';
    const self = this;
    (this.lobby.players || []).forEach(function (member) {
      const row = document.createElement('div');
      row.className = 'mp-player' + (member.id === self.playerId ? ' is-you' : '');
      const name = document.createElement('span');
      name.textContent = member.name + (member.id === self.lobby.hostId ? ' · ХОСТ' : '');
      const state = document.createElement('small');
      state.textContent = member.ready ? 'ГОТОВ' : 'ЖДЁТ';
      row.appendChild(name);
      row.appendChild(state);
      list.appendChild(row);
    });
    this.renderChat();
  },

  renderChat() {
    const box = this.el('mp-chat');
    if (!box) return;
    box.textContent = '';
    this.chat.slice(-12).forEach(function (line) {
      const row = document.createElement('div');
      row.className = 'mp-chat-line';
      const from = document.createElement('b');
      from.textContent = line.from + ': ';
      const text = document.createElement('span');
      text.textContent = line.text;
      row.appendChild(from);
      row.appendChild(text);
      box.appendChild(row);
    });
    box.scrollTop = box.scrollHeight;
  }
};
