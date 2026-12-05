/* ============================================================================
   finisher.js — кинематографичный добивающий удар.
   Замедление, подлёт камеры, взмахи мечом, вспышка и смерть босса.
   ========================================================================== */
window.MB = window.MB || {};

MB.Finisher = {
  active: false,
  boss: null,
  t: 0,
  dur: 1.5,
  swings: 0,
  saved: null,
  point: null,
  slowFactor: 0.3,

  canUse(boss, kind) {
    if (!boss || !boss.alive || boss.finishing) return false;
    if (!MB.Game || MB.Game.mp || MB.Game.godMode) return false;
    if (MB.FinalBlow && MB.FinalBlow.active) return false;
    const def = boss.def || {};
    if (def.army || def.winCondition) return false;
    if (!kind) return false;
    const blocked = ['dev', 'spectator', 'burn', 'poison', 'bleed', 'wither',
      'reflect', 'fall', 'drown', 'void', 'lava', 'hazard', 'smoke',
      'dynamite', 'cannon', 'water', 'qte', 'army', 'duel'];
    if (blocked.indexOf(kind) >= 0) return false;
    return true;
  },

  play(boss, opts) {
    if (!boss || this.active) return false;
    const o = opts || {};
    this.active = true;
    this.boss = boss;
    this.t = 0;
    this.dur = o.qte ? 1.15 : 1.5;
    this.swings = 0;
    boss.finishing = true;
    boss.frozen = true;
    if (boss.hp > 1) boss.hp = 1;
    const cam = MB.Game && MB.Game.camera;
    this.saved = null;
    if (cam) {
      this.saved = {
        pos: cam.position.clone(),
        target: cam.target ? cam.target.clone() : null
      };
    }
    const bp = boss.root.position;
    this.point = new BABYLON.Vector3(
      bp.x, bp.y + (boss.height || 6) * 0.5, bp.z
    );
    if (MB.Input) {
      MB.Input.setEnabled(false);
      MB.Input.setLook(false);
    }
    if (MB.Audio && MB.Audio.sfx) MB.Audio.sfx('finisher');
    if (MB.Effects) MB.Effects.shake(0.5);
    return true;
  },

  update(dt) {
    if (!this.active) return;
    this.t += dt;
    const k = Math.min(1, this.t / this.dur);
    const cam = MB.Game && MB.Game.camera;
    if (cam && this.point) {
      const ang = k * Math.PI * 0.7;
      const radius = 6.2 - k * 1.6;
      cam.position.x = this.point.x + Math.sin(ang) * radius;
      cam.position.z = this.point.z + Math.cos(ang) * radius;
      cam.position.y = this.point.y + 1.8 - k * 0.6;
      cam.setTarget(this.point);
    }
    if (this.t > 0.22 && this.swings === 0) {
      this.swings = 1;
      if (MB.Player && MB.Player.hand && MB.Player.hand.swing) MB.Player.hand.swing();
      if (MB.Audio && MB.Audio.sfx) MB.Audio.sfx('swing');
      if (MB.Effects) MB.Effects.spark(this.point, '#ffffff', 10, 6);
    }
    if (this.t > 0.55 && this.swings === 1) {
      this.swings = 2;
      if (MB.Player && MB.Player.hand && MB.Player.hand.swing) MB.Player.hand.swing();
      if (MB.Effects) {
        MB.Effects.beam(
          new BABYLON.Vector3(this.point.x + 4, this.point.y + 3, this.point.z + 4),
          this.point, '#ffffff', 0.28
        );
        MB.Effects.shake(0.6);
      }
    }
    if (this.t > 0.85 && this.swings === 2) {
      this.swings = 3;
      if (MB.Effects) {
        MB.Effects.burst(this.point, '#ffd400', 3.4);
        MB.Effects.shake(1.1);
      }
      if (MB.UI) {
        MB.UI.flash('#ffffff', 0.55);
        if (MB.UI.floatText) MB.UI.floatText(this.point, 'ДОБИВАНИЕ!', '#ffd400');
      }
      if (MB.Audio && MB.Audio.sfx) MB.Audio.sfx('explosion');
    }
    if (this.t >= this.dur) this.finish();
  },

  finish() {
    const boss = this.boss;
    this.active = false;
    this.boss = null;
    this.t = 0;
    if (MB.Game && MB.Game.state === 'fight') {
      if (MB.Input) {
        MB.Input.setEnabled(true);
        MB.Input.setLook(true);
      }
    }
    if (MB.Player && MB.Player.applyCamera) MB.Player.applyCamera();
    else if (this.saved && this.saved.target && MB.Game && MB.Game.camera) {
      MB.Game.camera.setTarget(this.saved.target);
    }
    this.saved = null;
    if (boss && boss.alive) {
      boss.finishing = false;
      boss.frozen = false;
      boss.hp = 0;
      boss.die();
    }
  },

  cancel() {
    if (!this.active) return;
    const boss = this.boss;
    this.active = false;
    this.boss = null;
    this.t = 0;
    if (boss && boss.alive) {
      boss.finishing = false;
      boss.frozen = false;
      if (!boss.hp) boss.hp = 1;
    }
    if (MB.Player && MB.Player.applyCamera) MB.Player.applyCamera();
    this.saved = null;
    if (MB.Game && MB.Game.state === 'fight') {
      if (MB.Input) {
        MB.Input.setEnabled(true);
        MB.Input.setLook(true);
      }
    }
  }
};
