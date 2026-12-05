/* ============================================================================
   combo.js — комбо-удары: последовательности кликов и движений мыши.
   Работает поверх обычных атак и не блокирует управление.
   ========================================================================== */
window.MB = window.MB || {};

MB.Combo = {
  clickTimes: [],
  tokens: [],
  buffT: 0,
  bannerT: 0,
  bannerText: '',
  holdT: 0,
  whirlT: 0,
  whirlAngle: 0,
  whirlMove: 0,
  lastAng: null,
  hudCache: '',

  now() {
    return (typeof performance !== 'undefined' && performance.now
      ? performance.now() : Date.now()) / 1000;
  },

  reset() {
    this.clickTimes = [];
    this.tokens = [];
    this.buffT = 0;
    this.bannerT = 0;
    this.bannerText = '';
    this.holdT = 0;
    this.whirlT = 0;
    this.whirlAngle = 0;
    this.whirlMove = 0;
    this.lastAng = null;
    this.hudCache = '';
    if (MB.Player) MB.Player.comboDamageMul = 1;
    this.renderHud();
  },

  startFight() {
    this.reset();
    this.renderHud();
  },

  resetWhirl() {
    this.whirlT = 0;
    this.whirlAngle = 0;
    this.whirlMove = 0;
    this.lastAng = null;
  },

  update(dt) {
    const game = MB.Game;
    const player = MB.Player;
    if (!game || !player || game.state !== 'fight') return;
    if (MB.FinalBlow && MB.FinalBlow.active) return;

    if (this.buffT > 0) {
      this.buffT = Math.max(0, this.buffT - dt);
      if (this.buffT <= 0) player.comboDamageMul = 1;
    }
    if (this.bannerT > 0) this.bannerT = Math.max(0, this.bannerT - dt);

    if (MB.Input.clickedOnce(0)) this.onClick();
    if (MB.Input.pressedOnce('Space')) this.pushToken('space');

    const dx = MB.Input.dx || 0;
    const dy = MB.Input.dy || 0;
    if (this.whirlT > 0) {
      this.whirlT -= dt;
      const len = Math.hypot(dx, dy);
      if (len > 1.5) {
        const ang = Math.atan2(dy, dx);
        if (this.lastAng != null) {
          let d = ang - this.lastAng;
          while (d > Math.PI) d -= Math.PI * 2;
          while (d < -Math.PI) d += Math.PI * 2;
          this.whirlAngle += Math.abs(d);
        }
        this.lastAng = ang;
        this.whirlMove += len;
      }
      if (this.whirlAngle >= Math.PI * 3 && this.whirlMove >= 220) this.whirl();
      else if (this.whirlT <= 0) this.resetWhirl();
    }

    if (player.weapon === 'sword' && MB.Input.mouse[0]) {
      this.holdT += dt;
    } else {
      if (this.holdT >= 3 && !player.dead) this.finalStrike();
      this.holdT = 0;
    }
    this.renderHud();
  },

  onClick() {
    const now = this.now();
    this.clickTimes.push(now);
    while (this.clickTimes.length && now - this.clickTimes[0] > 0.9) {
      this.clickTimes.shift();
    }
    this.pushToken('click');
    if (this.clickTimes.length >= 3) {
      this.clickTimes = [];
      this.triple();
    }
    if (this.whirlT <= 0) {
      this.whirlT = 1.2;
      this.whirlAngle = 0;
      this.whirlMove = 0;
      this.lastAng = null;
    }
  },

  pushToken(kind) {
    const now = this.now();
    this.tokens.push({ t: now, k: kind });
    while (this.tokens.length && now - this.tokens[0].t > 1.6) this.tokens.shift();
    if (this.tokens.length < 4) return;
    const last4 = this.tokens.slice(-4).map(function (token) {
      return token.k;
    }).join(',');
    if (last4 === 'click,click,space,click') {
      this.tokens = [];
      this.earthquake();
    }
  },

  banner(text) {
    this.bannerText = text;
    this.bannerT = 2.2;
    this.hudCache = '';
    this.renderHud();
  },

  triple() {
    const player = MB.Player;
    if (!player) return;
    player.comboDamageMul = 1.5;
    this.buffT = 5;
    this.banner('ТРОЙНОЙ УДАР · +50% УРОНА');
    if (MB.UI && MB.UI.toast) {
      MB.UI.toast('КОМБО: ТРОЙНОЙ УДАР · +50% УРОНА НА 5 СЕК', 'good');
    }
    if (MB.Audio && MB.Audio.sfx) MB.Audio.sfx('hit');
    if (MB.Stream) MB.Stream.event('combo');
    if (MB.Achievements) MB.Achievements.track('combos', 1);
    this.hudCache = '';
  },

  whirl() {
    const game = MB.Game;
    const player = MB.Player;
    this.resetWhirl();
    if (!game || !game.boss || !game.boss.alive || !player) return;
    const boss = game.boss;
    const dist = MB.Utils.dist2D(player.pos, boss.root.position);
    if (dist > 11) {
      if (MB.UI && MB.UI.toast) MB.UI.toast('ВИХРЬ: БОСС СЛИШКОМ ДАЛЕКО', 'warn');
      return;
    }
    const damage = Math.max(120, Math.round(player.swordDamage() * 1.5));
    const point = new BABYLON.Vector3(
      boss.root.position.x, boss.root.position.y + boss.height * 0.5, boss.root.position.z
    );
    boss.takeDamage(damage, 'combo-whirl', point);
    if (boss.damageMinions) boss.damageMinions(player.pos, 11, damage);
    if (MB.Effects) {
      MB.Effects.burst(point, '#8ef0ff', 1.6);
      MB.Effects.shake(0.5);
    }
    if (MB.Audio && MB.Audio.sfx) MB.Audio.sfx('explosion');
    this.banner('ВИХРЬ · УРОН ПО ПЛОЩАДИ');
    if (MB.UI && MB.UI.toast) {
      MB.UI.toast('КОМБО: ВИХРЬ · ' + damage + ' УРОНА ПО ПЛОЩАДИ', 'good');
    }
    if (MB.Stream) MB.Stream.event('combo');
    if (MB.Achievements) MB.Achievements.track('combos', 1);
  },

  earthquake() {
    const game = MB.Game;
    const player = MB.Player;
    if (!game || !game.boss || !game.boss.alive || !player) return;
    const boss = game.boss;
    boss.stunT = Math.max(boss.stunT || 0, 3);
    if (MB.Effects) MB.Effects.shake(0.7);
    if (MB.Audio && MB.Audio.sfx) MB.Audio.sfx('explosion');
    this.banner('ЗЕМЛЕТРЯСЕНИЕ · ОГЛУШЕНИЕ 3 СЕК');
    if (MB.UI && MB.UI.toast) {
      MB.UI.toast('КОМБО: ЗЕМЛЕТРЯСЕНИЕ · БОСС ОГЛУШЕН НА 3 СЕК', 'good');
    }
    if (MB.Stream) MB.Stream.event('combo');
    if (MB.Achievements) MB.Achievements.track('combos', 1);
  },

  finalStrike() {
    const game = MB.Game;
    const player = MB.Player;
    if (!game || !game.boss || !game.boss.alive || !player) return;
    const boss = game.boss;
    const dist = MB.Utils.dist2D(player.pos, boss.root.position);
    if (dist > 15) {
      if (MB.UI && MB.UI.toast) MB.UI.toast('ФИНАЛЬНЫЙ УДАР: ПОДОЙДИ БЛИЖЕ', 'warn');
      return;
    }
    const point = new BABYLON.Vector3(
      boss.root.position.x, boss.root.position.y + boss.height * 0.5, boss.root.position.z
    );
    boss.takeDamage(500, 'combo-final', point);
    if (MB.Effects) {
      MB.Effects.burst(point, '#ffd400', 2);
      MB.Effects.shake(1);
    }
    if (MB.Audio && MB.Audio.sfx) MB.Audio.sfx('explosion');
    this.banner('ФИНАЛЬНЫЙ УДАР · 500 УРОНА');
    if (MB.UI && MB.UI.toast) {
      MB.UI.toast('КОМБО: ФИНАЛЬНЫЙ УДАР · 500 УРОНА', 'good');
    }
    if (MB.Stream) MB.Stream.event('combo');
    if (MB.Achievements) MB.Achievements.track('combos', 1);
  },

  renderHud() {
    const box = document.getElementById('combo-hud');
    if (!box) return;
    const game = MB.Game;
    if (!game || game.state !== 'fight') {
      box.classList.add('is-hidden');
      return;
    }
    let text;
    if (this.bannerT > 0 && this.bannerText) text = '⚡ ' + this.bannerText;
    else if (this.buffT > 0) text = '⚡ +50% УРОНА · ' + this.buffT.toFixed(1) + ' С';
    else text = 'КОМБО: ЛКМ×3 · ЛКМ+КРУГ · ЛКМ-ЛКМ-SPACE-ЛКМ · ДЕРЖИ ЛКМ 3 С';
    if (this.hudCache === text) return;
    this.hudCache = text;
    box.textContent = text;
    box.classList.toggle('is-banner', this.bannerT > 0);
    box.classList.remove('is-hidden');
  }
};
