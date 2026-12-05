/* ============================================================================
   ny_behaviors.js — поведение новогодних боссов (только для ивента).
   ========================================================================== */
window.MB = window.MB || {};

function nyMove(b, p, dt, H, speed, stop) {
  const style = H.moveStyle(b, dt, { approach: 0.55, strafe: 0.25 });
  if (style === 'approach') H.moveTo(b, p.pos, speed, stop || 7, dt);
  else if (style === 'strafe') H.strafe(b, p, stop || 12, speed * 0.7, dt, b.styleSign);
  return style;
}

function nyGiftVolley(b, p, H) {
  H.windup(b, 'slam', 0.7);
  for (let i = 0; i < 3; i += 1) {
    H.delayed(b, 0.75 + i * 0.35, function () {
      if (!b.alive) return;
      const tx = p.pos.x + MB.Utils.rand(-7, 7);
      const tz = p.pos.z + MB.Utils.rand(-7, 7);
      MB.Effects.telegraphCircle({ x: tx, z: tz }, 4.6, 0.7, '#ff3b3b');
      H.delayed(b, 0.7, function () {
        if (!b.alive) return;
        MB.Effects.burst(new BABYLON.Vector3(tx, 0.6, tz), '#ff3b3b', 1.4);
        MB.Audio.sfx('explosion');
        const near = MB.Utils.dist2D({ x: tx, z: tz }, p.pos) < 2.6;
        if (near) {
          if (p.heal) p.heal(12);
          if (MB.UI && MB.UI.toast) MB.UI.toast('ПОДАРОК ПОЙМАН! +12 HP', 'good');
        } else if (!p.dead && MB.Utils.dist2D({ x: tx, z: tz }, p.pos) < 4.6) {
          p.takeDamage(18, 'gift');
        }
      });
    });
  }
}

function nySnowball(b, p, H, dmg, slow) {
  H.windup(b, 'slam', 0.6);
  const tx = p.pos.x;
  const tz = p.pos.z;
  MB.Effects.telegraphCircle({ x: tx, z: tz }, 5, 0.9, '#8ef0ff');
  H.delayed(b, 0.9, function () {
    if (!b.alive) return;
    MB.Effects.burst(new BABYLON.Vector3(tx, 0.6, tz), '#8ef0ff', 1.6);
    MB.Audio.sfx('explosion');
    if (!p.dead && MB.Utils.dist2D({ x: tx, z: tz }, p.pos) < 5.2) {
      p.takeDamage(dmg || 14, 'snow');
      if (slow && p.applySlow) p.applySlow(slow, 0.55);
    }
  });
}

function nyDash(b, p, H, dmg) {
  H.chargeAt(b, p, { delay: 0.7, speed: 16, duration: 0.6,
    damage: dmg || 22, minHearts: 2, color: '#8ef0ff' });
}

function nyKnives(b, p, H) {
  H.windup(b, 'slam', 0.45);
  for (let i = -1; i <= 1; i += 1) {
    const tx = p.pos.x + i * 4;
    const tz = p.pos.z + i * 3;
    MB.Effects.telegraphCircle({ x: tx, z: tz }, 2.4, 0.8, '#c8d2e0');
    H.delayed(b, 0.8 + i * 0.1, function () {
      if (!b.alive) return;
      MB.Effects.burst(new BABYLON.Vector3(tx, 1, tz), '#c8d2e0', 1);
      if (!p.dead && MB.Utils.dist2D({ x: tx, z: tz }, p.pos) < 2.6) {
        p.takeDamage(10, 'knife');
      }
    });
  }
}

function nySpikes(b, p, H) {
  H.windup(b, 'slam', 0.7);
  H.lingering(b, { x: p.pos.x, z: p.pos.z }, 5.5, 3.5, 12, '#3ddc84');
  H.delayed(b, 0.6, function () {
    if (!b.alive) return;
    for (let i = 0; i < 4; i += 1) {
      const ang = Math.random() * Math.PI * 2;
      const r = 4 + Math.random() * 12;
      MB.Effects.crystalSpike({
        x: b.root.position.x + Math.sin(ang) * r,
        z: b.root.position.z + Math.cos(ang) * r
      }, 3 + Math.random() * 3, '#5a4326', 2.2);
    }
  });
}

function nyMeteors(b, p, H) {
  for (let i = 0; i < 3; i += 1) {
    H.fallingRock(b, {
      x: p.pos.x + MB.Utils.rand(-7, 7),
      z: p.pos.z + MB.Utils.rand(-7, 7)
    }, 1.0 + i * 0.3, 16, 3.2, '#bfe8ff', { shape: 'cone', size: 2.4 });
  }
}

function nyFreezeBurst(b, p, H) {
  H.windup(b, 'slam', 0.8);
  MB.Effects.waterRing({ x: p.pos.x, z: p.pos.z }, 14, 1.1, '#8ef0ff');
  H.delayed(b, 0.95, function () {
    if (!b.alive) return;
    MB.Effects.burst(new BABYLON.Vector3(p.pos.x, 1, p.pos.z), '#8ef0ff', 2);
    MB.Audio.sfx('phase');
    if (!p.dead && MB.Utils.dist2D(b.root.position, p.pos) < 20) {
      p.takeDamage(10, 'frost');
      if (p.applySlow) p.applySlow(3, 0.45);
    }
  });
  for (let i = 0; i < 3; i += 1) {
    H.delayed(b, 1.1 + i * 0.35, function () {
      if (!b.alive) return;
      H.circle(b, {
        x: p.pos.x + MB.Utils.rand(-8, 8),
        z: p.pos.z + MB.Utils.rand(-8, 8)
      }, 3.4, 0.6, 12, '#8ef0ff');
    });
  }
}

MB.BossAI.behaviors.ny_santa = function (b, p, dt, H) {
  b.flyY = 0;
  nyMove(b, p, dt, H, 5, 9);
  H.face(b, p.pos);
  if (H.cool(b, 'gifts', 4.5)) nyGiftVolley(b, p, H);
  if (H.cool(b, 'slam', 9)) H.slamAtPlayer(b, 6, 0.9, 20, '#ffd400');
};

MB.BossAI.behaviors.ny_snowman = function (b, p, dt, H) {
  b.flyY = 0;
  nyMove(b, p, dt, H, 3.4, 10);
  H.face(b, p.pos);
  if (H.cool(b, 'snow', 3.2)) nySnowball(b, p, H, 14, 4);
  if (H.cool(b, 'slam', 8)) {
    H.windup(b, 'slam', 0.8);
    H.shockwave(b, 10, 18, '#8ef0ff', { minHearts: 2 });
  }
};

MB.BossAI.behaviors.ny_reindeer = function (b, p, dt, H) {
  b.flyY = b.state === 'dash' ? 1.2 : 0;
  nyMove(b, p, dt, H, 11, 6);
  H.face(b, p.pos);
  if (H.cool(b, 'dash', 3.5)) nyDash(b, p, H, 20);
  if (H.cool(b, 'hoof', 6)) {
    H.windup(b, 'slam', 0.5);
    H.shockwave(b, 7, 12, '#ff3b3b');
  }
};

MB.BossAI.behaviors.ny_elf = function (b, p, dt, H) {
  b.flyY = 0;
  nyMove(b, p, dt, H, 7, 6);
  H.face(b, p.pos);
  if (H.cool(b, 'steal', 8)) {
    if (MB.Game && MB.Game.stealForFight) MB.Game.stealForFight(b);
    H.windup(b, 'slam', 0.5);
  }
  if (H.cool(b, 'knives', 4)) nyKnives(b, p, H);
};

MB.BossAI.behaviors.ny_tree = function (b, p, dt, H) {
  b.flyY = 0;
  b.root.position.x = b.homeX;
  b.root.position.z = b.homeZ;
  if (!b.mech) b.mech = { regen: 0 };
  b.mech.regen += dt;
  if (b.mech.regen >= 1) {
    b.mech.regen = 0;
    if (b.alive) b.hp = Math.min(b.maxHp, b.hp + b.maxHp * 0.01);
  }
  H.face(b, p.pos);
  if (H.cool(b, 'spikes', 5)) nySpikes(b, p, H);
  if (H.cool(b, 'rocks', 7)) nyMeteors(b, p, H);
};

MB.BossAI.behaviors.ny_snow_queen = function (b, p, dt, H) {
  b.flyY = 0;
  nyMove(b, p, dt, H, 4, 12);
  H.face(b, p.pos);
  if (H.cool(b, 'freeze', 5)) nyFreezeBurst(b, p, H);
  if (H.cool(b, 'beam', 8)) {
    H.beam(b, { delay: 1.1, damage: 22, color: '#8ef0ff', width: 1.6, minHearts: 2 });
  }
  if (H.cool(b, 'snow', 6.5)) nySnowball(b, p, H, 12, 5);
};

MB.BossAI.behaviors.ny_beast_frost = function (b, p, dt, H) {
  b.flyY = 0;
  nyMove(b, p, dt, H, 5, 9);
  H.face(b, p.pos);
  const phase = b.phase || 1;
  if (phase === 1) {
    if (H.cool(b, 'gifts', 4)) nyGiftVolley(b, p, H);
    if (H.cool(b, 'snow', 5)) nySnowball(b, p, H, 16, 4);
  } else if (phase === 2) {
    if (H.cool(b, 'dash', 3.5)) nyDash(b, p, H, 24);
    if (H.cool(b, 'steal', 9)) {
      if (MB.Game && MB.Game.stealForFight) MB.Game.stealForFight(b);
    }
    if (H.cool(b, 'knives', 5)) nyKnives(b, p, H);
  } else {
    if (H.cool(b, 'freeze', 4.5)) nyFreezeBurst(b, p, H);
    if (H.cool(b, 'meteors', 5)) nyMeteors(b, p, H);
    if (H.cool(b, 'beam', 7)) {
      H.beam(b, { delay: 0.9, damage: 26, color: '#ffd400', width: 1.8, minHearts: 3 });
    }
    if (H.cool(b, 'gifts', 6)) nyGiftVolley(b, p, H);
  }
};
