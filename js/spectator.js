/* ============================================================================
   spectator.js — режим болельщика (только третий этаж).
   Голосуешь за боссов или игроков и смотришь бой: толпа ботов против босса.
   ========================================================================== */
window.MB = window.MB || {};

MB.Spectator = {
  active: false,
  game: null,
  boss: null,
  proxy: null,
  bots: [],
  arena: null,
  bossId: null,
  side: 'players',
  count: 1,
  pool: 100,
  poolMax: 100,
  elapsed: 0,
  angle: 0,
  result: null,
  points: 0,
  stats: {},
  stake: 100,
  duel: null,
  duelFirst: null,
  bossB: null,
  proxyA: null,
  proxyB: null,
  league: null,
  crowd: false,

  POINTS_KEY: 'mb_spec_points',
  STATS_KEY: 'mb_spec_stats',
  REWARD: 100,
  STAKE_OPTIONS: [50, 100, 200],

  el(id) { return document.getElementById(id); },

  loadProgress() {
    try {
      const points = parseInt(localStorage.getItem(this.POINTS_KEY) || '0', 10);
      this.points = isNaN(points) ? 0 : points;
      this.stats = JSON.parse(localStorage.getItem(this.STATS_KEY) || '{}') || {};
    } catch (error) {
      this.points = 0;
      this.stats = {};
    }
  },

  saveProgress() {
    try {
      localStorage.setItem(this.POINTS_KEY, String(this.points));
      localStorage.setItem(this.STATS_KEY, JSON.stringify(this.stats));
    } catch (error) { /* приватный режим — просто ничего не сохраняем */ }
  },

  statFor(bossId) {
    return this.stats[bossId] || { wins: 0, losses: 0 };
  },

  // Начисление очков за угаданную сторону и запись статистики по боссу.
  award(winner) {
    const youWin = this.side === winner;
    const bet = this.validStake();
    const key = this.bossId || 'unknown';
    const stat = this.statFor(key);
    if (youWin) {
      stat.wins += 1;
      this.points += bet;
      if (this.duel && MB.Achievements) MB.Achievements.track('duelWins', 1);
    } else {
      stat.losses += 1;
      this.points = Math.max(0, this.points - bet);
    }
    this.stats[key] = stat;
    this.saveProgress();
    return {
      youWin: youWin, stat: stat, points: this.points,
      reward: youWin ? bet : 0, loss: youWin ? 0 : bet, bet: bet
    };
  },

  validStake() {
    const value = parseInt(this.stake, 10);
    if (this.STAKE_OPTIONS.indexOf(value) >= 0) return value;
    return this.REWARD;
  },

  setStake(value) {
    const stake = parseInt(value, 10);
    if (this.STAKE_OPTIONS.indexOf(stake) < 0) return;
    this.stake = stake;
    this.updateStakeUi();
  },

  updateStakeUi() {
    const box = this.el('spec-stake');
    if (!box) return;
    box.textContent = '';
    const self = this;
    const label = document.createElement('span');
    label.className = 'spec-stake-label';
    label.textContent = 'СТАВКА: ';
    box.appendChild(label);
    this.STAKE_OPTIONS.forEach(function (value) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-ghost spec-stake-btn' +
        (self.validStake() === value ? ' is-active' : '');
      btn.textContent = String(value);
      btn.addEventListener('click', function () { self.setStake(value); });
      box.appendChild(btn);
    });
    const note = document.createElement('span');
    note.className = 'spec-stake-note';
    note.textContent = 'победа +' + this.validStake() + ' · проигрыш −' +
      Math.min(this.validStake(), this.points);
    box.appendChild(note);
  },

  matchups() {
    return MB.Data.spectator || {};
  },

  open(game) {
    if (!game || game.state !== 'hub') {
      MB.UI.toast('РЕЖИМ БОЛЕЛЬЩИКА — ТОЛЬКО ИЗ ХАБА', 'warn');
      return;
    }
    if ((game.run && game.run.floor) !== 3) {
      MB.UI.toast('РЕЖИМ БОЛЕЛЬЩИКА ОТКРЫВАЕТСЯ НА ТРЕТЬЕМ ЭТАЖЕ', 'warn');
      return;
    }
    this.game = game;
    this.loadProgress();
    this.buildPanel();
    const hubBtn = this.el('btn-spec-hub');
    if (hubBtn && !hubBtn.dataset.bound) {
      hubBtn.dataset.bound = '1';
      hubBtn.addEventListener('click', () => this.exitToHub());
    }
    const result = this.el('spec-result-text');
    if (result) result.textContent = '';
    MB.UI.show('spectator');
    MB.Input.setEnabled(true);
    MB.Input.setLook(false);
    MB.Input.unlock();
    const exitBtn = this.el('btn-spec-exit');
    if (exitBtn && !exitBtn.dataset.bound) {
      exitBtn.dataset.bound = '1';
      exitBtn.addEventListener('click', () => this.exitToHub());
    }
    const leagueBtn = this.el('btn-spec-league');
    if (leagueBtn && !leagueBtn.dataset.bound) {
      leagueBtn.dataset.bound = '1';
      leagueBtn.addEventListener('click', () => this.startLeague());
    }
  },

  buildPanel() {
    const list = this.el('spec-list');
    if (!list) return;
    list.textContent = '';
    const matchups = this.matchups();
    const self = this;
    Object.keys(matchups).forEach(function (id) {
      const def = MB.Data.bosses[id];
      if (!def) return;
      const count = Math.max(1, parseInt(matchups[id], 10) || 1);
      const card = document.createElement('div');
      card.className = 'spec-card' + (self.duelFirst === id ? ' is-picked' : '');
      const name = document.createElement('b');
      name.textContent = def.name.toUpperCase() + ' ПРОТИВ ' + count +
        (count === 1 ? ' ИГРОКА' : ' ИГРОКОВ');
      const info = document.createElement('span');
      const stat = self.statFor(id);
      let seen = false;
      if (MB.Game && MB.Game.profile && MB.Classes) {
        seen = !!MB.Classes.progressOf(MB.Game.profile).observer[id];
      }
      info.textContent = 'угадано ' + stat.wins + ' / ' + (stat.wins + stat.losses) +
        (seen ? ' · просмотрено' : '');
      const row = document.createElement('div');
      row.className = 'spec-card-actions';
      const watch = document.createElement('button');
      watch.type = 'button';
      watch.className = 'btn btn-primary spec-btn';
      watch.textContent = 'СМОТРЕТЬ';
      watch.addEventListener('click', function () { self.start(id, 'players'); });
      const duelBtn = document.createElement('button');
      duelBtn.type = 'button';
      duelBtn.className = 'btn btn-ghost spec-btn spec-duel';
      duelBtn.textContent = 'VS';
      duelBtn.addEventListener('click', function () { self.pickDuel(id); });
      row.appendChild(watch);
      row.appendChild(duelBtn);
      card.appendChild(name);
      card.appendChild(info);
      card.appendChild(row);
      list.appendChild(card);
    });
    const pointsNode = this.el('spec-points');
    if (pointsNode) {
      pointsNode.textContent = 'ОЧКИ БОЛЕЛЬЩИКА: ' + this.points;
    }
    this.updateStakeUi();
  },

  start(bossId, side) {
    const game = this.game;
    const def = MB.Data.bosses[bossId];
    if (!game || !def) return;
    this.cleanup();

    this.duel = null;
    this.bossB = null;
    this.crowd = true;
    this.bossId = bossId;
    this.side = side === 'bosses' ? 'bosses' : 'players';
    this.count = Math.max(1, this.matchups()[bossId] || 1);
    this.poolMax = this.count * 100;
    this.pool = this.poolMax;
    this.elapsed = 0;
    this.angle = 0;
    this.result = null;

    MB.UI.show('hud');
    MB.UI.showBossBar(true);
    MB.UI.setCrosshair(false);
    MB.UI.setDarkness(0);
    MB.UI.toast('НАБЛЮДЕНИЕ: ' + def.name + ' ПРОТИВ ' + this.count + ' ИГР.', 'info');

    this.arena = MB.World.buildArena(def.arena);
    this.setupCamera();
    const proxy = this.makeProxy();
    this.proxy = proxy;
    proxy.pos.set(0, 0, 12);
    const self = this;
    this.boss = MB.BossAI.create(game.scene, def, this.arena, {
      onHp: function (b) { MB.UI.setBossBar(b.def, b.hp, b.maxHp, b.phase); },
      onDeath: function () { self.finish('players'); }
    });
    this.boss.frozen = false;
    this.boss.state = 'fight';
    this.boss.stateT = 0;
    this.boss.cool = {};
    if (this.camFocus) {
      this.camFocus.set(this.boss.root.position.x, 6, this.boss.root.position.z);
    }

    this.spawnBots();
    this.active = true;
    game.state = 'spectator';
    MB.Player.setMode('none');
    MB.Input.setEnabled(true);
    MB.Input.setLook(true);
    MB.UI.setCrosshair(false);
    const hud = this.el('spectator-hud');
    if (hud) hud.classList.remove('is-hidden');
    this.updateHud();
  },

  // ---------- Дуэль: босс против босса ----------
  pickDuel(id) {
    if (!this.duelFirst) {
      this.duelFirst = id;
      MB.UI.toast('ВЫБЕРИ ВТОРОГО БОССА КНОПКОЙ VS (ПОВТОР — ОТМЕНА)', 'info');
      this.buildPanel();
      return;
    }
    if (this.duelFirst === id) {
      this.duelFirst = null;
      this.buildPanel();
      return;
    }
    const first = this.duelFirst;
    this.duelFirst = null;
    this.buildPanel();
    this.startDuel(first, id);
  },

  startDuel(idA, idB) {
    const game = this.game;
    const defA = MB.Data.bosses[idA];
    const defB = MB.Data.bosses[idB];
    if (!game || !defA || !defB) return;
    this.cleanup();

    this.duel = { a: idA, b: idB };
    this.bossId = idA;
    this.side = 'bosses';
    this.crowd = false;
    this.league = null;
    this.count = 0;
    this.pool = 0;
    this.poolMax = 0;
    this.elapsed = 0;
    this.angle = 0;
    this.result = null;

    MB.UI.show('hud');
    MB.UI.showBossBar(false);
    MB.UI.setCrosshair(false);
    MB.UI.setDarkness(0);
    MB.UI.toast('ДУЭЛЬ: ' + defA.name + ' ПРОТИВ ' + defB.name, 'info');

    this.arena = MB.World.buildArena(defA.arena);
    const self = this;
    this.boss = MB.BossAI.create(game.scene, defA, this.arena, {
      onHp: function () { self.updateHud(); },
      onDeath: function () { self.finishDuel('b'); }
    });
    this.bossB = MB.BossAI.create(game.scene, defB, this.arena, {
      onHp: function () { self.updateHud(); },
      onDeath: function () { self.finishDuel('a'); }
    });
    this.bossB.root.position.set(0, this.bossB.groundY, this.arena.half * 0.45);
    [this.boss, this.bossB].forEach(function (b) {
      b.frozen = false;
      b.state = 'fight';
      b.stateT = 0;
      b.cool = {};
    });
    this.proxyA = this.makeDuelProxy(this.bossB);
    this.proxyB = this.makeDuelProxy(this.boss);

    this.active = true;
    game.state = 'spectator';
    MB.Input.setEnabled(true);
    MB.Input.setLook(false);
    const hud = this.el('spectator-hud');
    if (hud) hud.classList.remove('is-hidden');
    this.updateHud();
  },

  makeDuelProxy(other) {
    return {
      get pos() { return other.root.position; },
      get dead() { return !other.alive; },
      dashT: 0,
      takeDamage(amount, kind) {
        other.takeDamage(Math.max(1, Math.round(amount || 1)), kind || 'duel');
        return true;
      },
      applySlow() {}, applyBurn() {}, applyBleed() {}, applyPoison() {},
      applyWither() {}, applyBlind() {}, applyFreeze() {}, applyLevitate() {},
      applyPull() {}, launch() {}, knockback() {},
      instantKill() { other.takeDamage(99999, 'duel'); }
    };
  },

  updateDuel(dt) {
    if (!this.boss || !this.bossB) return;
    this.elapsed += dt;
    if (this.boss.alive) this.boss.update(dt, this.proxyA);
    if (this.bossB.alive) this.bossB.update(dt, this.proxyB);
    if (this.result) {
      MB.Effects.update(dt);
      return;
    }
    const a = this.boss.root.position;
    const b = this.bossB.root.position;
    const mid = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
    this.angle += dt * 0.18;
    const cam = this.game.camera;
    cam.position.set(
      mid.x + Math.sin(this.angle) * 50, 30, mid.z + Math.cos(this.angle) * 50
    );
    cam.setTarget(new BABYLON.Vector3(mid.x, 7, mid.z));
    MB.Effects.update(dt);
    MB.World.update(dt);
    this.updateHud();
  },

  finishDuel(winnerKey) {
    if (this.result) return;
    const a = MB.Data.bosses[this.duel.a];
    const b = MB.Data.bosses[this.duel.b];
    const label = winnerKey === 'a' ? a.name + ' ПОБЕДИЛ' : b.name + ' ПОБЕДИЛ';
    this.finish(winnerKey === 'a' ? 'bosses' : 'players', label);
  },

  // ---------- Серия из трёх боёв ----------
  startLeague() {
    if (!this.game) return;
    this.league = { step: 1, total: 3, wins: 0, baseStake: this.validStake() };
    MB.UI.toast('СЕРИЯ: 3 БОЯ, СТАВКА РАСТЁТ ×1 → ×2 → ×3', 'info');
    this.startLeagueLeg();
  },

  startLeagueLeg() {
    if (!this.league) return;
    const ids = Object.keys(this.matchups());
    if (!ids.length) return;
    const index = (this.league.step - 1) % ids.length;
    const steps = this.STAKE_OPTIONS;
    this.stake = steps[Math.min(steps.length - 1, this.league.step - 1)];
    MB.UI.toast('БОЙ ' + this.league.step + ' ИЗ 3 · СТАВКА ' + this.stake, 'warn');
    this.start(ids[index], 'players');
  },

  makeProxy() {
    const self = this;
    const proxy = {
      pos: new BABYLON.Vector3(0, 0, 12),
      dead: false,
      hp: 100,
      maxHp: 100,
      dashT: 0,
      takeDamage(amount) {
        const dmg = Math.max(1, Math.round(amount || 1));
        self.pool = Math.max(0, self.pool - dmg);
        if (self.pool <= 0 && !proxy.dead) {
          proxy.dead = true;
          self.finish('bosses');
        }
        return true;
      },
      applySlow() {}, applyBurn() {}, applyBleed() {}, applyPoison() {},
      applyWither() {}, applyBlind() {}, applyFreeze() {}, applyLevitate() {},
      applyPull() {}, launch() {}, knockback() {},
      instantKill() { proxy.takeDamage(9999); }
    };
    return proxy;
  },

  // Свободная камера наблюдателя: WASD, Space/Ctrl, мышь — обзор.
  setupCamera() {
    this.camYaw = 0;
    this.camPitch = 0.45;
    this.camFocus = new BABYLON.Vector3(0, 6, 0);
    const cam = this.game && this.game.camera;
    if (!cam) return;
    cam.position.set(0, 34, 55);
    cam.setTarget(new BABYLON.Vector3(0, 6, 0));
  },

  updateCamera(dt) {
    const cam = this.game.camera;
    if (!cam) return;
    const look = MB.Input.consumeMouse();
    const sens = MB.Config.camera.sensitivity * 1.3;
    this.camYaw -= look.dx * sens;
    this.camPitch = MB.Utils.clamp(this.camPitch + look.dy * sens, -0.15, 1.15);

    const fast = MB.Input.down('ShiftLeft') || MB.Input.down('ShiftRight');
    const speed = fast ? 46 : 24;
    const fwd = new BABYLON.Vector3(Math.sin(this.camYaw), 0, Math.cos(this.camYaw));
    const right = new BABYLON.Vector3(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw));
    let mx = 0;
    let mz = 0;
    if (MB.Input.down('KeyW') || MB.Input.down('ArrowUp')) { mx += fwd.x; mz += fwd.z; }
    if (MB.Input.down('KeyS') || MB.Input.down('ArrowDown')) { mx -= fwd.x; mz -= fwd.z; }
    if (MB.Input.down('KeyD') || MB.Input.down('ArrowRight')) { mx += right.x; mz += right.z; }
    if (MB.Input.down('KeyA') || MB.Input.down('ArrowLeft')) { mx -= right.x; mz -= right.z; }
    const focus = this.camFocus;
    focus.x += mx * speed * dt;
    focus.z += mz * speed * dt;
    if (MB.Input.down('Space')) focus.y += speed * 0.6 * dt;
    if (MB.Input.down('ControlLeft') || MB.Input.down('ControlRight') || MB.Input.down('KeyC')) {
      focus.y -= speed * 0.6 * dt;
    }
    const half = (this.arena && this.arena.half ? this.arena.half : 45) + 16;
    focus.x = MB.Utils.clamp(focus.x, -half, half);
    focus.z = MB.Utils.clamp(focus.z, -half, half);
    focus.y = MB.Utils.clamp(focus.y, 2, 70);

    const dist = 36;
    const cp = Math.cos(this.camPitch);
    cam.position.set(
      focus.x - Math.sin(this.camYaw) * cp * dist,
      focus.y + Math.sin(this.camPitch) * dist,
      focus.z - Math.cos(this.camYaw) * cp * dist
    );
    cam.setTarget(focus);
  },

  spawnBots() {
    const scene = this.game.scene;
    this.bots = [];
    const palette = ['#3ddc84', '#8ef0a1', '#4dc9ff', '#ffd400', '#ff8a3c', '#b06cff', '#ff6a6a'];
    const visible = Math.min(this.count, 40);
    for (let i = 0; i < visible; i += 1) {
      const angle = (i / visible) * Math.PI * 2;
      const radius = 11 + (i % 5) * 1.6;
      const color = palette[i % palette.length];
      const scale = 0.9 + (i % 4) * 0.07;
      const root = new BABYLON.TransformNode('specBot' + i, scene);
      MB.Models.box(scene, 'specBotBody' + i, 0.7, 1.1, 0.5, color, root, 0, 0.75, 0);
      MB.Models.box(scene, 'specBotHead' + i, 0.6, 0.6, 0.6, '#e8c9a0', root, 0, 1.55, 0);
      MB.Models.box(scene, 'specBotLegL' + i, 0.22, 0.7, 0.22, '#2f3f4a', root, -0.16, 0.35, 0);
      MB.Models.box(scene, 'specBotLegR' + i, 0.22, 0.7, 0.22, '#2f3f4a', root, 0.16, 0.35, 0);
      if (i % 3 === 0) {
        MB.Models.box(scene, 'specBotBow' + i, 0.08, 1.3, 0.08, '#7a5230', root, 0.48, 1.05, 0.15);
        MB.Models.box(scene, 'specBotBowString' + i, 0.04, 1.0, 0.04, '#e8e2d0', root, 0.42, 1.05, 0.15);
      } else {
        MB.Models.box(scene, 'specBotSword' + i, 0.12, 1.2, 0.12, '#dfe8ff', root, 0.5, 1.0, 0.2);
      }
      root.scaling.setAll(scale);
      root.position.set(Math.sin(angle) * radius, 0, 12 + Math.cos(angle) * radius);
      this.bots.push({ root: root, angle: angle, radius: radius });
    }
  },
  update(dt) {
    if (!this.active) return;
    if (MB.Input.pressedOnce('Escape')) {
      MB.Input.pressed.Escape = false;
      this.exitToHub();
      return;
    }
    if (this.duel) {
      this.updateDuel(dt);
      return;
    }
    if (!this.boss) return;
    this.elapsed += dt;

    if (this.boss.alive) {
      // Толпа наносит совокупный урон.
      const dps = Math.max(1, this.count * 5);
      this.boss.takeDamage(dps * dt, 'spectator');
      this.boss.update(dt, this.proxy);
    }

    if (this.result) {
      MB.Effects.update(dt);
      return;
    }

    const center = this.boss.root.position;
    for (let i = 0; i < this.bots.length; i += 1) {
      const bot = this.bots[i];
      const angle = this.elapsed * 0.3 + bot.angle;
      bot.root.position.set(
        center.x + Math.sin(angle) * bot.radius, 0,
        center.z + Math.cos(angle) * bot.radius
      );
      bot.root.rotation.y = angle + Math.PI;
    }

    this.angle += dt * 0.16;
    this.updateCamera(dt);

    MB.Effects.update(dt);
    MB.World.update(dt);
    this.updateHud();
  },

  updateHud() {
    if (this.duel) {
      const a = this.boss;
      const b = this.bossB;
      const aPct = a ? Math.max(0, (a.hp / Math.max(1, a.maxHp)) * 100) : 0;
      const bPct = b ? Math.max(0, (b.hp / Math.max(1, b.maxHp)) * 100) : 0;
      const af = this.el('spec-boss-fill');
      if (af) af.style.width = aPct.toFixed(1) + '%';
      const bf = this.el('spec-players-fill');
      if (bf) bf.style.width = bPct.toFixed(1) + '%';
      const al = this.el('spec-boss-label');
      if (al) {
        al.textContent = (a ? a.def.name.toUpperCase() : 'БОСС') +
          ' · ' + Math.ceil(a ? a.hp : 0);
      }
      const bl = this.el('spec-players-label');
      if (bl) {
        bl.textContent = (b ? b.def.name.toUpperCase() : 'СОПЕРНИК') +
          ' · ' + Math.ceil(b ? b.hp : 0);
      }
      const side = this.el('spec-side');
      if (side) {
        side.textContent = 'ВЫ БОЛЕЕТЕ ЗА: ' + (a ? a.def.name.toUpperCase() : 'БОССА') +
          ' · ДУЭЛЬ';
      }
      return;
    }
    const boss = this.boss;
    const bossPct = boss ? Math.max(0, (boss.hp / Math.max(1, boss.maxHp)) * 100) : 0;
    const poolPct = Math.max(0, (this.pool / Math.max(1, this.poolMax)) * 100);
    const bf = this.el('spec-boss-fill');
    if (bf) bf.style.width = bossPct.toFixed(1) + '%';
    const pf = this.el('spec-players-fill');
    if (pf) pf.style.width = poolPct.toFixed(1) + '%';
    const bl = this.el('spec-boss-label');
    if (bl) {
      bl.textContent = (boss ? boss.def.name.toUpperCase() : 'БОСС') +
        ' · ' + Math.ceil(boss ? boss.hp : 0);
    }
    const pl = this.el('spec-players-label');
    if (pl) pl.textContent = 'ИГРОКИ (' + this.count + ') · ' + Math.ceil(this.pool);
    const side = this.el('spec-side');
    if (side) {
      side.textContent = 'ВЫ БОЛЕЕТЕ ЗА: ' +
        (this.side === 'bosses' ? 'БОССА' : 'ИГРОКОВ');
    }
  },

  finish(winner, label) {
    if (this.result) return;
    this.result = winner;
    const result = this.award(winner);
    this.recordObserver();
    const base = label || (winner === 'bosses' ? 'ПОБЕДА БОССА' : 'ПОБЕДА ИГРОКОВ');
    const text = base +
      (result.youWin
        ? ' · ВЫ УГАДАЛИ (+' + result.reward + ')'
        : ' · ВЫ НЕ УГАДАЛИ (−' + result.loss + ')');
    MB.UI.toast(text, result.youWin ? 'good' : 'bad');
    const node = this.el('spec-result-text');
    if (node) node.textContent = text + ' · ВСЕГО ОЧКОВ: ' + this.points;
    MB.Effects.shake(0.8);
    MB.UI.showBossBar(false);
    const hud = this.el('spectator-hud');
    if (hud) hud.classList.add('is-hidden');

    // Серия из трёх боёв: победа ведёт к следующему бою с повышенной ставкой.
    let followUp = false;
    if (this.league && this.crowd) {
      if (result.youWin) {
        this.league.wins += 1;
        this.league.step += 1;
        if (this.league.step > this.league.total) {
          MB.UI.toast('СЕРИЯ ПРОЙДЕНА: ' + this.league.wins + ' / 3', 'good');
          this.league = null;
        } else {
          followUp = true;
          const selfNext = this;
          setTimeout(function () {
            if (selfNext.active && selfNext.league) selfNext.startLeagueLeg();
          }, 1500);
        }
      } else {
        MB.UI.toast('СЕРИЯ ПРЕРВАНА НА ШАГЕ ' + this.league.step, 'bad');
        this.league = null;
      }
    }

    if (followUp) return;
    const self = this;
    setTimeout(function () {
      if (!self.active) return;
      MB.UI.show('spectator');
    }, 900);
  },

  // Просмотр засчитывается в прогресс класса «Орёл».
  recordObserver() {
    if (this.duel) return;
    if (!this.bossId || !MB.Classes || !MB.Game || !MB.Game.profile) return;
    const state = MB.Classes.markObserver(MB.Game.profile, this.bossId);
    MB.Classes.check(MB.Game.profile);
    if (MB.Game.persistProfile) MB.Game.persistProfile();
    if (MB.UI && MB.UI.setProfile) MB.UI.setProfile(MB.Game.profile);
    if (state.isNew) {
      MB.UI.toast('РЕЖИМ НАБЛЮДАТЕЛЯ ПРОЙДЕН: ВСЕ 5 БОЁВ', 'good');
    }
  },

  stop() {
    this.active = false;
    this.cleanup();
    const hud = this.el('spectator-hud');
    if (hud) hud.classList.add('is-hidden');
  },

  cleanup() {
    if (this.boss) {
      this.boss.dispose();
      this.boss = null;
    }
    if (this.bossB) {
      this.bossB.dispose();
      this.bossB = null;
    }
    this.bots.forEach(function (bot) {
      if (bot.root) bot.root.dispose(false, false);
    });
    this.bots = [];
    this.proxy = null;
    this.proxyA = null;
    this.proxyB = null;
    this.duel = null;
    this.crowd = false;
    MB.Effects.clear();
    MB.UI.showBossBar(false);
    MB.UI.prompt('');
  },

  exitToHub() {
    this.stop();
    if (this.game) {
      this.game.state = 'hub';
      this.game.enterHub();
    }
  }
};

