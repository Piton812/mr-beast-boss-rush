/* ============================================================================
   finalblow.js — кинематографичные добивания боссов (QTE).
   Удар молнии, прыжок веры и комбо-серия. Успех даёт x2 к награде.
   ========================================================================== */
window.MB = window.MB || {};

MB.FinalBlow = {
  active: false,
  boss: null,
  type: null,
  t: 0,
  dur: 3.2,
  marker: 0,
  phase: 0,
  zone: { start: 0.4, end: 0.62 },
  wasDown: false,
  holdStarted: false,
  sequence: [],
  seqIndex: 0,
  seqEls: [],
  bound: false,
  slowFactor: 0.35,

  SEQUENCE: ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown',
    'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'KeyB', 'KeyA'],
  SEQ_LABEL: ['↑', '↑', '↓', '↓', '←', '→', '←', '→', 'B', 'A'],

  init() {
    if (this.bound) return;
    this.bound = true;
    const action = document.getElementById('qte-action');
    if (action) {
      action.addEventListener('pointerdown', (event) => {
        if (!this.active) return;
        event.preventDefault();
        if (this.type === 'strike') this.resolve(this.inZone());
        else if (this.type === 'hold') {
          this.holdStarted = true;
          this.wasDown = true;
        }
      });
      action.addEventListener('pointerup', (event) => {
        if (!this.active || this.type !== 'hold') return;
        event.preventDefault();
        this.resolve(this.inZone());
      });
      action.addEventListener('pointercancel', () => {
        if (!this.active || this.type !== 'hold') return;
        this.resolve(this.inZone());
      });
    }
  },

  canUse(boss, kind) {
    if (!boss || !boss.alive) return false;
    if (boss.finalBlowArmed || boss.finalBlowDone || boss.qteLock) return false;
    if (this.active) return false;
    if (!MB.Game || MB.Game.state !== 'fight') return false;
    if (MB.Game.mp || MB.Game.godMode) return false;
    const def = boss.def || {};
    if (def.army) return false;
    if (def.winCondition && def.winCondition !== 'hp') return false;
    if (!(boss.maxHp >= 100)) return false;
    const blocked = ['dev', 'spectator', 'dynamite', 'cannon', 'water', 'qte', 'army', 'duel'];
    if (kind && blocked.indexOf(kind) >= 0) return false;
    return true;
  },

  trigger(boss) {
    if (this.active || !boss) return;
    this.active = true;
    this.boss = boss;
    this.t = 0;
    this.marker = 0;
    this.seqIndex = 0;
    this.seqEls = [];
    this.sequence = this.SEQUENCE.slice();
    this.wasDown = !!(MB.Input && MB.Input.down('Space'));
    this.holdStarted = this.wasDown;
    this.type = ['strike', 'hold', 'sequence'][Math.floor(Math.random() * 3)];
    this.phase = Math.random() * Math.PI * 2;
    boss.finalBlowArmed = true;
    boss.qteLock = true;
    boss.frozen = true;
    if (boss.hooks && boss.hooks.onHp) boss.hooks.onHp(boss);
    this.setupType();
    this.showUi(true);
    this.renderMarker();
    this.renderTimer();
    if (MB.Audio && MB.Audio.sfx) MB.Audio.sfx('warn');
    if (MB.UI && MB.UI.toast) MB.UI.toast('ФИНАЛЬНЫЙ УДАР! НЕ ПРОМАХНИСЬ!', 'bad');
    if (MB.Stream) MB.Stream.event('qteStart');
  },

  setupType() {
    const track = document.getElementById('qte-track');
    const seq = document.getElementById('qte-seq');
    const action = document.getElementById('qte-action');
    const typeNode = document.getElementById('qte-type');
    const hint = document.getElementById('qte-hint');
    const self = this;

    if (this.type === 'strike') {
      this.dur = 3.2;
      this.zone = { start: 0.4, end: 0.62 };
      if (typeNode) typeNode.textContent = 'УДАР МОЛНИИ';
      if (hint) hint.textContent = 'Нажми F или ЛКМ, когда бегунок в зелёной зоне';
      if (action) action.textContent = 'УДАР';
    } else if (this.type === 'hold') {
      this.dur = 4.0;
      this.zone = { start: 0.35, end: 0.65 };
      if (typeNode) typeNode.textContent = 'ПРЫЖОК ВЕРЫ';
      if (hint) hint.textContent = 'Зажми SPACE и отпусти в зелёной зоне';
      if (action) action.textContent = 'ЗАЖМИ И ОТПУСТИ';
    } else {
      this.dur = 6.0;
      this.zone = { start: 0.4, end: 0.62 };
      if (typeNode) typeNode.textContent = 'КОМБО-СЕРИЯ';
      if (hint) hint.textContent = 'Введи последовательность: ↑↑↓↓←→←→BA';
      if (action) action.textContent = 'СЕЙЧАС!';
    }

    if (track) {
      track.classList.toggle('is-hidden', this.type === 'sequence');
      const zone = document.getElementById('qte-zone');
      if (zone) {
        zone.style.left = (this.zone.start * 100).toFixed(1) + '%';
        zone.style.width = ((this.zone.end - this.zone.start) * 100).toFixed(1) + '%';
      }
    }
    if (seq) {
      seq.classList.toggle('is-hidden', this.type !== 'sequence');
      seq.textContent = '';
      this.seqEls = [];
      if (this.type === 'sequence') {
        this.SEQUENCE.forEach(function (code, index) {
          const token = document.createElement('button');
          token.type = 'button';
          token.className = 'qte-token';
          token.textContent = self.SEQ_LABEL[index];
          token.dataset.code = code;
          token.addEventListener('click', function (event) {
            event.preventDefault();
            self.pressSeq(code);
          });
          seq.appendChild(token);
          self.seqEls.push(token);
        });
        this.renderSequence();
      }
    }
    if (action) action.classList.toggle('is-hidden', this.type === 'sequence');
  },

  showUi(visible) {
    const overlay = document.getElementById('qte-overlay');
    if (overlay) {
      overlay.classList.toggle('is-hidden', !visible);
      overlay.setAttribute('aria-hidden', visible ? 'false' : 'true');
    }
  },

  renderMarker() {
    const marker = document.getElementById('qte-marker');
    if (marker) marker.style.left = (this.marker * 100).toFixed(2) + '%';
  },

  renderTimer() {
    const fill = document.getElementById('qte-timer-fill');
    if (!fill) return;
    const left = Math.max(0, 1 - this.t / this.dur);
    fill.style.width = (left * 100).toFixed(1) + '%';
    fill.classList.toggle('is-low', left < 0.3);
  },

  renderSequence() {
    this.seqEls.forEach(function (token, index) {
      token.classList.toggle('is-done', index < MB.FinalBlow.seqIndex);
      token.classList.toggle('is-next', index === MB.FinalBlow.seqIndex);
    });
  },

  inZone() {
    return this.marker >= this.zone.start && this.marker <= this.zone.end;
  },

  update(dt) {
    if (!this.active) return;
    this.t += dt;
    if (this.type !== 'sequence') {
      this.marker = (Math.sin(this.t * 5.5 + this.phase) + 1) / 2;
      this.renderMarker();
    }
    this.renderTimer();
    if (this.t < 0.45) return;

    if (this.type === 'strike') {
      if (MB.Input.pressedOnce('KeyF') || MB.Input.clickedOnce(0)) {
        this.resolve(this.inZone());
        return;
      }
    } else if (this.type === 'hold') {
      const down = !!MB.Input.down('Space');
      if (down && !this.wasDown) this.holdStarted = true;
      if (!down && this.wasDown && this.holdStarted) {
        this.resolve(this.inZone());
        return;
      }
      this.wasDown = down;
    } else {
      this.handleSequence();
      if (!this.active) return;
    }

    if (this.t >= this.dur) {
      if (this.type === 'hold' && this.holdStarted) this.resolve(this.inZone());
      else this.resolve(false);
    }
  },

  handleSequence() {
    const keys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyB', 'KeyA'];
    for (let i = 0; i < keys.length; i += 1) {
      if (MB.Input.pressedOnce(keys[i])) {
        this.pressSeq(keys[i]);
        return;
      }
    }
  },

  pressSeq(code) {
    if (!this.active || this.type !== 'sequence') return;
    if (code === this.sequence[this.seqIndex]) {
      this.seqIndex += 1;
      this.renderSequence();
      if (this.seqIndex >= this.sequence.length) this.resolve(true);
    } else {
      this.resolve(false);
    }
  },

  resolve(success) {
    if (!this.active) return;
    const boss = this.boss;
    this.active = false;
    this.boss = null;
    this.type = null;
    this.showUi(false);
    if (!boss) return;
    boss.qteLock = false;
    boss.finalBlowDone = true;

    if (success) {
      if (MB.Game) MB.Game.finalBlowBonus = 2;
      const point = new BABYLON.Vector3(
        boss.root.position.x,
        boss.root.position.y + boss.height * 0.5,
        boss.root.position.z
      );
      if (MB.Effects) {
        MB.Effects.burst(point, '#ffd400', 2.6);
        MB.Effects.shake(1.4);
      }
      if (MB.UI) {
        MB.UI.flash('#ffd400', 0.8);
        MB.UI.toast('ФИНАЛЬНЫЙ УДАР! НАГРАДА ×2', 'good');
      }
      if (MB.Audio && MB.Audio.sfx) MB.Audio.sfx('explosion');
      if (MB.Stream) MB.Stream.event('qteSuccess');
      if (MB.Achievements) MB.Achievements.track('qteSuccess', 1);
      boss.hp = 0;
      if (!(MB.Finisher && MB.Finisher.play(boss, { qte: true }))) boss.die();
    } else {
      boss.frozen = false;
      boss.hp = Math.min(boss.maxHp, Math.max(1, boss.hp) + boss.maxHp * 0.1);
      if (boss.hooks && boss.hooks.onHp) boss.hooks.onHp(boss);
      if (MB.UI) {
        MB.UI.flash('#e8262a', 0.45);
        MB.UI.toast('ПРОМАХ! БОСС ВОССТАНОВИЛ 10% HP', 'bad');
      }
      if (MB.Audio && MB.Audio.sfx) MB.Audio.sfx('phase');
      if (MB.Effects) MB.Effects.shake(0.5);
      if (MB.Stream) MB.Stream.event('qteFail');
      if (MB.Achievements) MB.Achievements.track('qteFail', 1);
    }
  },

  cancel() {
    if (!this.active) return;
    const boss = this.boss;
    this.active = false;
    this.boss = null;
    this.type = null;
    this.showUi(false);
    if (boss && boss.alive) {
      boss.qteLock = false;
      boss.frozen = false;
      boss.finalBlowDone = true;
      boss.hp = Math.min(boss.maxHp, Math.max(1, boss.hp) + boss.maxHp * 0.1);
      if (boss.hooks && boss.hooks.onHp) boss.hooks.onHp(boss);
    }
  }
};
