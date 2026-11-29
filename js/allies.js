/* ============================================================================
   allies.js — помощники MrBeast и Nolan: AI, здоровье и воскрешение.
   ========================================================================== */
window.MB = window.MB || {};

MB.Allies = {
  scene: null,
  list: [],
  reviveCost: 10000,

  init(scene) {
    this.scene = scene;
    this.list = [];
  },

  clear() {
    this.list.forEach(function (ally) {
      if (ally.model && ally.model.root) ally.model.root.dispose(false, false);
    });
    this.list = [];
    if (MB.UI && MB.UI.setAllies) MB.UI.setAllies([]);
  },

  spawn(player) {
    this.clear();
    if (!this.scene || !player) return;
    const defs = [
      { type: 'mrbeast', name: 'MR BEAST', offset: -2.5 },
      { type: 'nolan', name: 'NOLAN', offset: 2.5 }
    ];
    defs.forEach(function (def, i) {
      const model = MB.Models.createAlly(MB.Allies.scene, def.type);
      model.root.position.set(player.pos.x + def.offset, 0, player.pos.z + 2);
      MB.Allies.list.push({
        id: def.type, name: def.name, model: model,
        hp: player.maxHp, maxHp: player.maxHp, downed: false,
        cd: 0.5 + i * 0.3, t: i * 1.7, reviveCd: 0
      });
    });
    if (MB.UI && MB.UI.setAllies) MB.UI.setAllies(this.list);
  },

  damage(ally, amount, kind) {
    if (!ally || ally.downed) return;
    ally.hp = Math.max(0, ally.hp - Math.max(1, Math.round(amount)));
    if (ally.hp <= 0) {
      ally.downed = true;
      ally.model.setDowned(true);
      MB.UI.toast(ally.name + ' ПАЛ. ВОСКРЕСИ ЗА $10 000', 'bad');
      MB.Audio.sfx('death');
    }
    if (MB.UI && MB.UI.setAllies) MB.UI.setAllies(this.list);
  },

  damageArea(pos, radius, amount, kind) {
    if (!this.list.length) return;
    this.list.forEach(function (ally) {
      if (ally.downed) return;
      if (MB.Utils.dist2D(pos, ally.model.root.position) <= radius) {
        MB.Allies.damage(ally, amount, kind);
      }
    });
  },

  instantDown(ally) {
    if (!ally || ally.downed) return false;
    ally.hp = 0;
    ally.downed = true;
    ally.model.setDowned(true);
    MB.UI.toast(ally.name + ' ПАЛ ОТ КРИСТАЛЛА. ВОСКРЕСИ ЗА $10 000', 'bad');
    MB.Audio.sfx('death');
    if (MB.UI && MB.UI.setAllies) MB.UI.setAllies(this.list);
    return true;
  },

  instantDownArea(pos, radius) {
    if (!this.list.length) return 0;
    let count = 0;
    this.list.forEach(function (ally) {
      if (ally.downed) return;
      if (MB.Utils.dist2D(pos, ally.model.root.position) <= radius) {
        if (MB.Allies.instantDown(ally)) count += 1;
      }
    });
    return count;
  },

  nearestDowned(pos, range) {
    let best = null;
    let bestD = range == null ? 4 : range;
    this.list.forEach(function (ally) {
      if (!ally.downed) return;
      const d = MB.Utils.dist2D(pos, ally.model.root.position);
      if (d < bestD) { best = ally; bestD = d; }
    });
    return best;
  },

  revive(ally, run) {
    if (!ally || !ally.downed) return { ok: false, reason: 'alive' };
    if (!run || run.money < this.reviveCost) return { ok: false, reason: 'money' };
    run.money -= this.reviveCost;
    ally.downed = false;
    ally.hp = ally.maxHp;
    ally.reviveCd = 1;
    ally.model.setDowned(false);
    MB.UI.toast(ally.name + ' ВОСКРЕШЁН ЗА $10 000', 'good');
    MB.Effects.spark(ally.model.root.position.add(new BABYLON.Vector3(0, 1, 0)), '#ffd400', 16, 5);
    if (MB.UI && MB.UI.setAllies) MB.UI.setAllies(this.list);
    return { ok: true };
  },

  update(dt, player, boss) {
    if (!player) return;
    this.list.forEach(function (ally) {
      if (ally.downed) return;
      const model = ally.model;
      const root = model.root;
      const bx = boss && boss.alive ? boss.root.position.x : player.pos.x;
      const bz = boss && boss.alive ? boss.root.position.z : player.pos.z;
      const dx = bx - root.position.x;
      const dz = bz - root.position.z;
      const dist = Math.hypot(dx, dz);
      const px = player.pos.x;
      const pz = player.pos.z;
      const playerDist = Math.hypot(px - root.position.x, pz - root.position.z);
      const danger = !!(boss && boss.alive && boss.animName &&
        (boss.animName === 'stomp' || boss.animName === 'storm' ||
          boss.animName === 'claw' || boss.animName === 'pounce'));
      const lowHp = ally.hp < ally.maxHp * 0.3;
      const flee = danger || lowHp;
      let moving = false;
      let vx = 0;
      let vz = 0;

      if (playerDist > 15) {
        vx = (px - root.position.x) / (playerDist || 1) * 5.2;
        vz = (pz - root.position.z) / (playerDist || 1) * 5.2;
      } else if (flee && boss && boss.alive) {
        const away = dist || 1;
        vx = -dx / away * 5.0;
        vz = -dz / away * 5.0;
      } else if (boss && boss.alive) {
        if (dist > 9) {
          vx = dx / (dist || 1) * 4.2;
          vz = dz / (dist || 1) * 4.2;
        } else if (dist < 5) {
          vx = 0; vz = 0;
        } else {
          const side = ally.id === 'nolan' ? 1 : -1;
          vx = (-dz / (dist || 1)) * side * 1.7;
          vz = (dx / (dist || 1)) * side * 1.7;
        }
      } else {
        const followX = px + (ally.id === 'nolan' ? 2.2 : -2.2);
        const followZ = pz + 2.0;
        const fd = Math.hypot(followX - root.position.x, followZ - root.position.z);
        if (fd > 3.5) {
          vx = (followX - root.position.x) / fd * 3.6;
          vz = (followZ - root.position.z) / fd * 3.6;
        }
      }

      if (vx || vz) {
        root.position.x += vx * dt;
        root.position.z += vz * dt;
        moving = true;
      }
      root.position.x = MB.Utils.clamp(root.position.x, -44, 44);
      root.position.z = MB.Utils.clamp(root.position.z, -44, 44);
      root.rotation.y = Math.atan2(bx - root.position.x, bz - root.position.z);
      ally.t += dt;
      model.update(dt, { t: ally.t, moving: moving, attack: ally.attackT > 0 });
      ally.cd -= dt;
      ally.attackT = Math.max(0, (ally.attackT || 0) - dt);

      if (!boss || !boss.alive || flee || ally.cd > 0) return;
      if (dist < 5) {
        ally.cd = 1.0;
        ally.attackT = 0.25;
        const damage = 24 + Math.round(player.maxHp * 0.05);
        boss.takeDamage(damage, 'ally-melee', new BABYLON.Vector3(bx, boss.root.position.y + 1.2, bz));
        MB.Effects.spark(new BABYLON.Vector3(bx, boss.root.position.y + 1.2, bz), '#8ef0ff', 8, 4);
        MB.Effects.shake(0.16);
      } else if (dist > 9 && dist < 28) {
        ally.cd = 1.45;
        ally.attackT = 0.2;
        const damage = 16 + Math.round(player.maxHp * 0.03);
        boss.takeDamage(damage, 'ally-bow', new BABYLON.Vector3(bx, boss.root.position.y + 1.4, bz));
        MB.Effects.beam(
          new BABYLON.Vector3(root.position.x, 1.4, root.position.z),
          new BABYLON.Vector3(bx, boss.root.position.y + 1.4, bz),
          ally.id === 'nolan' ? '#dfe8ff' : '#8ef0ff', 0.18
        );
        MB.Effects.spark(new BABYLON.Vector3(bx, boss.root.position.y + 1.4, bz), '#8ef0ff', 4, 3);
      }
    });
  }
};
