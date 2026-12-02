/* ============================================================================
   winter.js — админ-абьюз «ЗИМА» (только владелец).
   Снегопад, ледяной туман, периодическая заморозка боссов и «Снежный шторм».
   ========================================================================== */
window.MB = window.MB || {};

MB.Winter = {
  active: false,
  cycleT: 0,
  freezeT: 0,
  stormCd: 0,
  STORM_CD: 12,

  canUse() {
    return !!(MB.Game && MB.Game.adminActive && MB.Game.adminActive());
  },

  toast(text, kind) {
    if (MB.UI && MB.UI.toast) MB.UI.toast(text, kind);
  },

  isActive() {
    return this.active;
  },

  toggle() {
    if (!this.canUse()) {
      this.toast('ЗИМА — ТОЛЬКО ДЛЯ ВЛАДЕЛЬЦА', 'warn');
      return false;
    }
    if (this.active) this.disable();
    else this.enable();
    return this.active;
  },

  enable(silent) {
    if (!this.canUse()) {
      if (!silent) this.toast('ЗИМА — ТОЛЬКО ДЛЯ ВЛАДЕЛЬЦА', 'warn');
      return false;
    }
    if (this.active) return true;
    this.active = true;
    this.cycleT = 0;
    this.freezeT = 0;
    this.stormCd = 0;
    document.body.classList.add('is-winter');
    if (MB.World && MB.World.setFogTint) MB.World.setFogTint('#cfe8ff');
    if (MB.Game && MB.Game.scene && MB.World && MB.World.theme) {
      MB.Game.scene.fogDensity = (MB.World.theme.fogDensity || 0.006) / 0.55;
    }
    if (MB.Player) MB.Player.winterBoost = true;
    if (!silent) this.toast('АДМИН-АБЬЮЗ: ЗИМА ВКЛЮЧЕНА', 'good');
    if (MB.UI && MB.UI.setWinterButton) MB.UI.setWinterButton(true);
    return true;
  },

  disable(silent) {
    if (!this.active) return;
    this.active = false;
    this.freezeT = 0;
    this.cycleT = 0;
    document.body.classList.remove('is-winter');
    if (MB.World && MB.World.setFogTint) MB.World.setFogTint(null);
    if (MB.Game && MB.Game.scene && MB.World && MB.World.theme) {
      MB.Game.scene.fogDensity = MB.World.theme.fogDensity || 0.006;
    }
    if (MB.Player) MB.Player.winterBoost = false;
    if (MB.Game && MB.Game.boss) MB.Game.boss.frozen = false;
    if (!silent) this.toast('ЗИМА ВЫКЛЮЧЕНА', 'info');
    if (MB.UI && MB.UI.setWinterButton) MB.UI.setWinterButton(false);
  },

  // Пересчитать туман под текущую арену.
  refresh() {
    if (!this.active) return;
    if (MB.Game && MB.Game.scene && MB.World && MB.World.theme) {
      MB.Game.scene.fogDensity = (MB.World.theme.fogDensity || 0.006) / 0.55;
      if (MB.World.setFogTint) MB.World.setFogTint('#cfe8ff');
    }
  },

  // «Снежный шторм»: мгновенная заморозка и урон сосульками.
  storm() {
    if (!this.canUse()) {
      this.toast('ЗИМА — ТОЛЬКО ДЛЯ ВЛАДЕЛЬЦА', 'warn');
      return false;
    }
    if (!this.active) this.enable(true);
    if (this.stormCd > 0) {
      this.toast('ШТОРМ ПЕРЕЗАРЯЖАЕТСЯ: ' + this.stormCd.toFixed(1) + ' С', 'warn');
      return false;
    }
    this.stormCd = this.STORM_CD;
    const boss = MB.Game && MB.Game.boss;
    if (!boss || !boss.alive) {
      this.toast('СНЕЖНЫЙ ШТОРМ: НЕТ БОССА', 'warn');
      return false;
    }
    this.freezeT = 6;
    boss.frozen = true;
    const pos = boss.root.position.clone();
    boss.takeDamage(300, 'dev', pos);
    MB.Effects.burst(pos, '#d8f4ff', 2.4);
    MB.Effects.shake(1.2);
    MB.Audio.sfx('explosion');
    MB.UI.flash('#d8f4ff', 0.6);
    this.toast('СНЕЖНЫЙ ШТОРМ: БОСС ЗАМОРОЖЕН НА 6 С · −300 HP', 'good');
    return true;
  },

  update(dt) {
    if (!this.active) return;
    if (!this.canUse()) {
      this.disable(true);
      return;
    }
    if (this.stormCd > 0) this.stormCd = Math.max(0, this.stormCd - dt);

    const p = MB.Player;
    if (p) {
      p.freezeT = 0;
      p.freezeFactor = 1;
      p.winterBoost = true;
    }

    const boss = MB.Game && MB.Game.boss;
    if (!boss || !boss.alive) {
      this.cycleT = 0;
      this.freezeT = 0;
      return;
    }
    if (this.freezeT > 0) {
      this.freezeT = Math.max(0, this.freezeT - dt);
      boss.frozen = true;
      if (this.freezeT <= 0) {
        boss.frozen = false;
        MB.Effects.spark(boss.root.position, '#d8f4ff', 14, 8);
      }
      return;
    }
    this.cycleT += dt;
    if (this.cycleT >= 8) {
      this.cycleT = 0;
      this.freezeT = 3;
      boss.frozen = true;
      MB.Effects.burst(boss.root.position, '#d8f4ff', 1.8);
      MB.Audio.sfx('hit');
      this.toast('ЗИМА: БОСС ЗАМОРОЖЕН НА 3 С', 'info');
    }
  }
};
