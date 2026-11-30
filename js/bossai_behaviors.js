/* ============================================================================
   bossai_behaviors.js — паттерны девяти исполинских боссов.
   Босс получает (b, player, dt, H), где H — помощники MB.BossAI.H.
   ========================================================================== */
window.MB = window.MB || {};

function cycleMove(b, p, dt, H, opts) {
  const o = opts || {};
  const style = H.moveStyle(b, dt, o);
  const speed = o.speed || 7;
  if (style === 'approach') {
    H.moveTo(b, p.pos, speed, o.stop || 6, dt);
  } else if (style === 'strafe') {
    H.strafe(b, p, o.dist || 14, speed * 0.75, dt, b.styleSign);
  }
  return style;
}

MB.BossAI.behaviors.default = function (b, p, dt, H) {
  b.flyY = 0;
  cycleMove(b, p, dt, H, { speed: 5, stop: 4 });
  if (H.cool(b, 'attack', 2)) H.hitPlayer(b, 5, 12);
};

// ---------- 1. Огненный дракон ----------
// ТЗ: Ranged_Projectile (залп фаерболов по дуге с поджогом),
//      AoE_Breath (дыхание с воздуха + горящие зоны),
//      Aerial_Dash (пикирование с отбрасыванием).
MB.BossAI.behaviors.fire_dragon = function (b, p, dt, H) {
  b.flyY = b.state === 'dive' ? 1.2 : 4.2;
  const d = H.dist(b, p);

  // --- AoE_Breath: потоковое дыхание с воздуха ---
  if (b.state === 'breath') {
    b.flyY = 5.0;
    if (b.stateT < 3.2) {
      const head = H.headPos(b);
      const dir = new BABYLON.Vector3(
        p.pos.x - head.x, p.pos.y + 1.0 - head.y, p.pos.z - head.z
      );
      const len = dir.length();
      if (len > 0.1) dir.normalize();
      if (b.breathTick == null) b.breathTick = 0;
      b.breathTick -= dt;
      if (b.breathTick <= 0) {
        b.breathTick = 0.22;
        const toPlayer = new BABYLON.Vector3(p.pos.x - head.x, 0, p.pos.z - head.z).normalize();
        const flat = new BABYLON.Vector3(dir.x, 0, dir.z).normalize();
        const angle = Math.acos(MB.Utils.clamp(flat.x * toPlayer.x + flat.z * toPlayer.z, -1, 1));
        if (!p.dead && len < 30 && angle < 0.44) {
          p.takeDamage(9, 'fire');
          if (p.applyBurn) p.applyBurn(4, 4);
        }
        for (let i = 0; i < 3; i += 1) {
          const t = MB.Utils.rand(1, 24);
          MB.Effects.spark(new BABYLON.Vector3(
            head.x + dir.x * t + MB.Utils.rand(-1.2, 1.2),
            head.y + dir.y * t + MB.Utils.rand(-0.8, 0.8),
            head.z + dir.z * t + MB.Utils.rand(-1.2, 1.2)
          ), i % 2 ? '#ff9a3c' : '#ffd400', 2, 3);
        }
        MB.Effects.shake(0.12);
      }
    } else {
      // После дыхания на арене остаются горящие пятна.
      const head = H.headPos(b);
      for (let i = 0; i < 2; i += 1) {
        H.lingering(b, {
          x: head.x + MB.Utils.rand(-7, 7),
          z: head.z + MB.Utils.rand(-7, 7)
        }, 3.4, 4.5, 8, '#ff7a3c');
      }
      b.state = 'air';
      b.stateT = 0;
      b.breathTick = 0;
    }
    return;
  }

  // --- Aerial_Dash: пикирование на игрока ---
  if (b.state === 'dive') return;
  if (H.cool(b, 'dive', b.phase > 1 ? 6.5 : 8.5)) {
    b.state = 'dive';
    b.stateT = 0;
    const target = { x: p.pos.x, z: p.pos.z };
    MB.Effects.telegraphCircle(target, 12, 1.0, '#ff6a2a');
    MB.UI.toast('ДРАКОН ПИКИРУЕТ — ОТБРОСИТ!', 'bad');
    H.anim(b, 'breath', 1.4);
    H.delayed(b, 1.0, function () {
      H.teleport(b, { x: target.x, z: target.z });
      H.shockwave(b, 12, 20, '#ff9a3c');
      const victim = b.target;
      if (victim && !victim.dead && MB.Utils.dist2D(victim.pos, target) < 13) {
        H.knockAway(b, target, 26);
        if (victim.applyBurn) victim.applyBurn(3, 4);
      }
      H.lingering(b, target, 9, 6, 10, '#ff7a3c');
    });
    H.delayed(b, 2.0, function () {
      b.state = 'air';
      b.stateT = 0;
    });
    return;
  }

  cycleMove(b, p, dt, H, { approach: 0.35, strafe: 0.4, speed: 8, stop: 14, dist: 20 });

  // --- Ranged_Projectile: залп фаерболов по дуге ---
  if (H.cool(b, 'fireballs', b.phase > 1 ? 4.5 : 5.5)) {
    H.windup(b, 'throw', 0.45, function () {
      const count = b.phase > 1 ? 5 : 3;
      const origin = H.headPos(b);
      const base = new BABYLON.Vector3(p.pos.x - origin.x, 0, p.pos.z - origin.z).normalize();
      for (let i = 0; i < count; i += 1) {
        const spread = (i - (count - 1) / 2) * 0.12;
        const dir = new BABYLON.Vector3(
          base.x * Math.cos(spread) + base.z * Math.sin(spread),
          0.42,
          -base.x * Math.sin(spread) + base.z * Math.cos(spread)
        ).normalize();
        H.shoot(b, {
          pos: origin.clone(), dir: dir, kind: 'fire', color: '#ff8a3c',
          speed: 27, damage: 14, gravity: 13, radius: 0.85,
          effect: 'ignite', splashRadius: 5.0, zoneTime: 5, zoneDps: 7
        });
      }
      MB.UI.toast('ОГНЕННЫЕ ШАРЫ — НЕ СТОЙ В ЛУЖАХ!', 'warn');
    });
  }

  // --- AoE_Breath: запуск ---
  if (H.cool(b, 'breath', 8)) {
    b.state = 'breath';
    b.stateT = 0;
    b.breathTick = 0;
    H.anim(b, 'breath', 3.2);
    MB.UI.toast('ДРАКОН ДЫШИТ ОГНЁМ С ВОЗДУХА!', 'bad');
    return;
  }

  // --- Огненные торнадо: медленно движутся по арене ---
  if (H.cool(b, 'tornado', b.phase > 1 ? 9 : 12)) {
    const count = b.phase > 1 ? 3 : 2;
    for (let i = 0; i < count; i += 1) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * MB.Utils.rand(13, 22);
      const z = MB.Utils.rand(-16, 16);
      H.movingZone(b, { x: x, z: z }, 3.8, 8, 7, '#ff7a3c',
        MB.Utils.rand(-1.3, 1.3), MB.Utils.rand(-1.3, 1.3));
    }
    MB.UI.toast('ОГНЕННЫЕ ТОРНАДО — НЕ ВХОДИ В НИХ!', 'bad');
  }

  if (d < 16 && H.cool(b, 'wing', 6)) {
    H.shockwave(b, 8, 12, '#ffd400');
    // Крылья отбрасывают, если игрок пытается стоять вплотную.
    if (d < 10) H.knockAway(b, b.root.position, 18);
  }
};

// ---------- 3. Колоссальный каменный голем ----------
// ТЗ: Melee_Slam (волна + подброс и урон от падения),
//      Projectile_Throw (вырывает блоки арены и метает валуны),
//      Stomp_Quake (землетрясение с замедлением).
MB.BossAI.behaviors.stone_golem = function (b, p, dt, H) {
  b.flyY = 0;
  const d = H.dist(b, p);
  cycleMove(b, p, dt, H, { approach: 0.55, strafe: 0.2, speed: 7, stop: 10, dist: 16 });

  // --- Melee_Slam: удар обеими руками ---
  if (H.cool(b, 'slam', b.phase > 1 ? 4.5 : 6)) {
    const pos = { x: b.root.position.x, z: b.root.position.z };
    H.anim(b, 'slam', 1.3);
    MB.Effects.telegraphCircle(pos, 13, 1.1, '#4bd6ff');
    MB.UI.toast('ГОЛЕМ БЬЁТ ОБЕИМИ РУКАМИ — ПОДБРОС!', 'bad');
    H.delayed(b, 1.1, function () {
      H.shockwave(b, 13, 20, '#8a8d92', { minHearts: 3 });
      const victim = b.target;
      if (victim && !victim.dead && MB.Utils.dist2D(b.root.position, victim.pos) < 14) {
        H.launchPlayer(b, 17);
        MB.UI.toast('УДАР ПОДБРАСЫВАЕТ — ДЕРЖИСЬ!', 'bad');
      }
      MB.Effects.shake(0.9);
    });
    H.delayed(b, 1.35, function () {
      H.shockwave(b, 9, 12, '#6f7377');
    });
  }

  // --- Projectile_Throw: валуны из арены ---
  if (H.cool(b, 'throw', b.phase > 1 ? 3.4 : 4.8)) {
    H.windup(b, 'throw', 0.8, function () {
      const count = b.phase > 1 ? 3 : 2;
      for (let i = 0; i < count; i += 1) {
        const pt = {
          x: p.pos.x + MB.Utils.rand(-7, 7),
          z: p.pos.z + MB.Utils.rand(-7, 7)
        };
        MB.Effects.telegraphCircle(pt, 4.0, 1.1, '#ff3b3b');
        H.delayed(b, 1.1 + i * 0.18, function () {
          H.fallingRock(b, pt, 0.55, 24, 4.2, '#8a8d92');
        });
      }
      MB.UI.toast('ГОЛЕМ ВЫРЫВАЕТ ВАЛУНЫ ИЗ АРЕНЫ!', 'bad');
    });
  }

  // --- Stomp_Quake: землетрясение + замедление ---
  if (H.cool(b, 'quake', 7.5)) {
    H.quake(b, 16, 14, '#8a8d92', { minHearts: 2 });
    MB.UI.toast('ЗЕМЛЕТРЯСЕНИЕ — ТЫ ЗАМЕДЛЕН!', 'warn');
  }

  if (d < 11 && H.cool(b, 'sweep', 5)) {
    H.hitPlayer(b, 12, 16, { minHearts: 1.5 });
  }
};

// ---------- 4. Гигантская пчела ----------
// ТЗ: Swarm_Summon (волны пчёл-миньонов), Stinger_Dash (рывок с ядом),
//      Honey_Slow (липкие снаряды и зоны).
MB.BossAI.behaviors.giant_bee = function (b, p, dt, H) {
  b.flyY = b.phase > 1 ? 5.8 : 4.0;
  if (!b.styleSign) b.styleSign = Math.random() < 0.5 ? -1 : 1;
  const d = H.dist(b, p);

  H.keepDistance(b, p, 14, 24, 9, dt);
  H.moveStyle(b, dt, { approach: 0.3, strafe: 0.45 });
  if (b.style !== 'wait') H.strafe(b, p, 18, 6, dt, b.styleSign);

  // --- Swarm_Summon: три волны пчёл ---
  if (H.cool(b, 'swarm', b.phase > 1 ? 7 : 9)) {
    H.summonWave(b, [
      { type: 'bee', count: 3, delay: 0 },
      { type: 'bee', count: 3, delay: 1.1 },
      { type: 'bee', count: b.phase > 1 ? 2 : 1, delay: 2.2 }
    ]);
    MB.Effects.spark(b.root.position, '#ffd400', 12, 5);
    MB.UI.toast('УЛЕЙ ПРОСЫПАЕТСЯ — ВОЛНЫ ПЧЁЛ!', 'bad');
  }

  // --- Stinger_Dash: рывок жалом с ядом ---
  if (H.cool(b, 'stingDash', b.phase > 1 ? 4.5 : 6)) {
    const from = { x: b.root.position.x, z: b.root.position.z };
    const target = { x: p.pos.x, z: p.pos.z };
    MB.Effects.telegraphLine(from, target, 3.0, 0.8, '#ffe36a');
    MB.UI.toast('ПЧЕЛА РАЗГОНЯЕТСЯ ЖАЛОМ!', 'warn');
    H.windup(b, 'sting', 0.55, function () {
      H.chargeAt(b, p, {
        speed: 30, damage: 16, duration: 0.55, delay: 0.2,
        width: 2.4, color: '#ffe36a'
      });
      H.delayed(b, 0.5, function () {
        const victim = b.target;
        if (victim && !victim.dead &&
          MB.Utils.dist2D(b.root.position, victim.pos) < b.radius + 3.5) {
          if (victim.applyPoison) victim.applyPoison(6, 3);
          victim.takeDamage(10, 'sting', { minHearts: 1.5 });
          MB.UI.toast('ЖАЛО ОТРАВИЛО ТЕБЯ!', 'bad');
        }
      });
    });
  }

  // --- Honey_Slow: вязкие снаряды ---
  if (H.cool(b, 'honey', 3.2)) {
    H.volley(b, p, {
      count: b.phase > 1 ? 6 : 4, spread: 0.26, speed: 18,
      damage: 10, kind: 'honey', color: '#ffd400', radius: 0.6,
      slowT: 3.5, slowFactor: 0.5
    });
  }

  // --- Липкие лужи мёда ---
  if (H.cool(b, 'honeyPool', 6.5)) {
    H.honeyZone(b, { x: p.pos.x, z: p.pos.z }, 5.5, 6);
    MB.UI.toast('МЁД НА ЗЕМЛЕ — ЗАМЕДЛЯЕТ!', 'warn');
  }

  if (d < 10 && H.cool(b, 'bite', 3.5)) {
    H.hitPlayer(b, 10, 12, { minHearts: 1.5 });
    if (!p.dead && p.applyPoison) p.applyPoison(4, 2);
  }
};

// ---------- 5. Некромант ----------
// ТЗ: Minion_Resurrection (волны нежити), Dark_Orb (самонаводящиеся сферы
//      с иссушением/слепотой), Teleport_Blink (уход при уроне вблизи).
MB.BossAI.behaviors.necromancer = function (b, p, dt, H) {
  b.flyY = 0;
  if (!b.styleSign) b.styleSign = Math.random() < 0.5 ? -1 : 1;
  const d = H.dist(b, p);

  H.keepDistance(b, p, 15, 24, 8, dt);
  H.moveStyle(b, dt, { approach: 0.2, strafe: 0.5 });
  if (b.style !== 'wait') H.strafe(b, p, 18, 5, dt, b.styleSign);

  // --- Teleport_Blink: уход после удара вплотную ---
  if (b.lastHp == null) b.lastHp = b.hp;
  if (b.hp < b.lastHp && d < 12 && H.cool(b, 'blinkHit', 3.5)) {
    H.teleport(b, H.randomPoint(b, 18, 28));
    MB.Effects.burst(p.pos.add(new BABYLON.Vector3(0, 1, 0)), '#b06cff', 1.1);
    MB.UI.toast('НЕКРОМАНТ УСКОЛЬЗНУЛ ОТ УДАРА!', 'warn');
  }
  b.lastHp = b.hp;

  // --- Dark_Beam: тёмный луч во второй фазе ---
  if (b.phase > 1 && H.cool(b, 'darkBeam', 8)) {
    H.beam(b, {
      damage: 22, delay: 0.9, width: 2.2, color: '#b06cff', hitWidth: 2.0
    });
    MB.UI.toast('ТЁМНЫЙ ЛУЧ НЕКРОМАНТА!', 'bad');
  }

  // --- Minion_Resurrection: волны нежити ---
  if (H.cool(b, 'summon', b.phase > 1 ? 7 : 9.5)) {
    H.summonWave(b, [
      { type: 'zombie', count: 2, delay: 0 },
      { type: 'skeleton_armor', count: 1, delay: 1.3 },
      { type: 'wither_skeleton', count: b.phase > 1 ? 2 : 1, delay: 2.6 }
    ]);
    MB.Effects.waterRing({ x: b.root.position.x, z: b.root.position.z }, 9, 0.9, '#5a3f80');
    MB.UI.toast('НЕКРОМАНТ ПОДНИМАЕТ НЕЖИТЬ!', 'bad');
  }

  // --- Dark_Orb: самонаводящиеся сферы ---
  if (H.cool(b, 'orbs', b.phase > 1 ? 3.2 : 4.2)) {
    H.windup(b, 'skulls', 0.5, function () {
      const count = b.phase > 1 ? 4 : 2;
      for (let i = 0; i < count; i += 1) {
        const blind = i % 2 === 1;
        const origin = H.headPos(b);
        origin.x += MB.Utils.rand(-1.6, 1.6);
        origin.y += MB.Utils.rand(-0.6, 1.2);
        origin.z += MB.Utils.rand(-1.6, 1.6);
        H.shoot(b, {
          pos: origin,
          dir: new BABYLON.Vector3(
            p.pos.x - b.root.position.x, 0.4, p.pos.z - b.root.position.z
          ).normalize(),
          kind: 'orb', color: blind ? '#c9a7ff' : '#5a3f80',
          homing: true, speed: 13, damage: 12, radius: 0.6, life: 6,
          effect: blind ? 'blind' : 'wither',
          effectTime: blind ? 4 : 5,
          effectDps: 3,
          effectPower: 0.82
        });
      }
    });
    MB.UI.toast('ТЁМНЫЕ СФЕРЫ ИЩУТ ТЕБЯ!', 'bad');
  }

  if (d < 11 && H.cool(b, 'scythe', 4.5)) {
    MB.Effects.telegraphCircle({ x: p.pos.x, z: p.pos.z }, 7, 0.9, '#4d8dff');
    MB.UI.toast('КОСА!', 'bad');
    H.delayed(b, 0.95, function () {
      if (MB.Utils.dist2D(b.root.position, p.pos) < 13) {
        H.throwPlayer(b, 20, { minHearts: 2.5 });
        if (p.applyWither) p.applyWither(4, 3, 0.4);
      }
    });
  }
};

// ---------- 6. Зевс ----------
// Молнии с упреждением, электрические заряды, грозовой рывок и погодный контроль.
MB.BossAI.behaviors.zeus = function (b, p, dt, H) {
  b.flyY = b.phase > 1 ? 4.2 : 2.8;
  if (!b.styleSign) b.styleSign = Math.random() < 0.5 ? -1 : 1;
  if (!b.mech) b.mech = { stormT: 0, stormActive: false };
  const d = H.dist(b, p);

  H.keepDistance(b, p, 18, 27, 8, dt);
  H.moveStyle(b, dt, { approach: 0.25, strafe: 0.5 });
  if (b.style !== 'wait') H.strafe(b, p, 21, 6, dt, b.styleSign);

  // --- Weather_Control: гроза ухудшает видимость ---
  b.mech.stormT = Math.max(0, (b.mech.stormT || 0) - dt);
  if (b.mech.stormT <= 0 && H.cool(b, 'storm', b.phase > 1 ? 14 : 18)) {
    b.mech.stormT = 10;
    b.mech.stormActive = true;
    if (MB.World && MB.World.setVisibility) MB.World.setVisibility(0.65);
    MB.UI.toast('ГРОЗА — ВИДИМОСТЬ ПАДАЕТ!', 'bad');
    H.delayed(b, 10, function () {
      b.mech.stormActive = false;
      if (MB.World && MB.World.setVisibility) MB.World.setVisibility(1);
      if (!b.alive) return;
    });
  }

  // --- Lightning_Strikes: бьёт по текущей и упреждённой точке ---
  if (H.cool(b, 'bolt', b.phase > 1 ? 2.8 : 4.2)) {
    H.windup(b, 'bolt', 0.55, function () {
      const vx = p.vel ? p.vel.x : 0;
      const vz = p.vel ? p.vel.z : 0;
      const points = [
        { x: p.pos.x, z: p.pos.z },
        { x: p.pos.x + vx * 0.55, z: p.pos.z + vz * 0.55 },
        { x: p.pos.x + vx * 1.05 + MB.Utils.rand(-2, 2), z: p.pos.z + vz * 1.05 + MB.Utils.rand(-2, 2) }
      ];
      if (b.phase > 1) {
        points.push({ x: p.pos.x + MB.Utils.rand(-7, 7), z: p.pos.z + MB.Utils.rand(-7, 7) });
      }
      points.forEach(function (pt, i) {
        const delay = 0.75 + i * 0.16;
        MB.Effects.telegraphCircle(pt, 3.4, delay, '#dfe8ff');
        H.delayed(b, delay, function () {
          MB.Effects.beam(
            new BABYLON.Vector3(pt.x, 40, pt.z),
            new BABYLON.Vector3(pt.x, 0.4, pt.z),
            '#dfe8ff', 0.38
          );
          MB.Effects.burst(new BABYLON.Vector3(pt.x, 0.7, pt.z), '#dfe8ff', 1.3);
          MB.Effects.shake(0.65);
          MB.Audio.sfx('laser');
          if (!p.dead && MB.Utils.dist2D(pt, p.pos) < 3.8) {
            p.takeDamage(18, 'lightning', { minHearts: 2 });
            if (p.applySlow) p.applySlow(2.0, 0.6);
          }
        });
        H.lingering(b, pt, 3.4, 4.0, 8, '#ffe36a');
      });
    });
  }

  // --- Chain_Lightning: электрические заряды с замедлением ---
  if (H.cool(b, 'chain', b.phase > 1 ? 4.5 : 6.5)) {
    H.volley(b, p, {
      count: b.phase > 1 ? 4 : 2, spread: 0.2, speed: 20,
      damage: 12, kind: 'orb', color: '#dfe8ff', radius: 0.6,
      slowT: 2.5, slowFactor: 0.55
    });
    MB.UI.toast('ЦЕПНАЯ МОЛНИЯ — ЗАМЕДЛЕНИЕ!', 'warn');
  }

  // --- Storm_Rush: рывок и круговой электрический взрыв ---
  if (d < 15 && H.cool(b, 'rush', b.phase > 1 ? 7 : 9)) {
    const target = { x: p.pos.x, z: p.pos.z };
    MB.Effects.telegraphCircle(target, 6, 0.65, '#dfe8ff');
    MB.UI.toast('ЗЕВС ДЕЛАЕТ ГРОЗОВОЙ РЫВОК!', 'bad');
    H.delayed(b, 0.65, function () {
      H.lunge(b, target, 0.35, 4);
      H.delayed(b, 0.38, function () {
        H.shockwave(b, 9, 22, '#dfe8ff', { minHearts: 2 });
        if (!p.dead && MB.Utils.dist2D(target, p.pos) < 9.5) {
          if (p.applySlow) p.applySlow(2.2, 0.55);
          H.knockAway(b, target, 14);
        }
      });
    });
  }

  if (H.cool(b, 'wall', 7)) {
    const lim = b.bounds;
    const from = { x: -lim, z: p.pos.z };
    const to = { x: lim, z: p.pos.z };
    H.lineZone(b, from, to, 3.2, 5, 12, '#ffe36a');
    H.delayed(b, 1.1, function () {
      MB.Effects.beam(
        new BABYLON.Vector3(from.x, 1.4, from.z),
        new BABYLON.Vector3(to.x, 1.4, to.z),
        '#ffe36a', 0.6
      );
      MB.Effects.shake(1.1);
      MB.Audio.sfx('laser');
    });
    MB.UI.toast('СТЕНА МОЛНИИ!', 'bad');
  }

  if (d < 12 && H.cool(b, 'push', 5)) {
    H.shockwave(b, 8, 16, '#dfe8ff');
  }
};

// ---------- 7. Пустотная пантера ----------
MB.BossAI.behaviors.void_panther = function (b, p, dt, H) {
  b.flyY = 0;
  const d = H.dist(b, p);

  if (b.state === 'retreat') {
    if (b.stateT > 2.2) {
      b.state = 'chase';
      b.stateT = 0;
      H.lunge(b, { x: p.pos.x + MB.Utils.rand(-4, 4), z: p.pos.z + MB.Utils.rand(-4, 4) }, 0.55, 6);
      H.delayed(b, 0.55, function () {
        H.shockwave(b, 8, 22, '#b06cff');
      });
      MB.UI.toast('ПАНТЕРА ВЫПРЫГИВАЕТ ИЗ ПЕЩЕРЫ!', 'bad');
    }
    return;
  }

  if (!b.retreated && b.phase > 1) {
    b.retreated = true;
    b.state = 'retreat';
    b.stateT = 0;
    H.teleport(b, H.randomPoint(b, 22, 30));
    MB.UI.toast('ПАНТЕРА УХОДИТ В ПЕЩЕРУ', 'warn');
    return;
  }

  cycleMove(b, p, dt, H, { approach: 0.65, strafe: 0.2, speed: 11, stop: 7, dist: 12 });

  if (H.cool(b, 'pounce', 4)) {
    const target = { x: p.pos.x, z: p.pos.z };
    MB.Effects.telegraphCircle(target, 5, 1.0, '#b06cff');
    MB.UI.toast('ПАНТЕРА ПРЫГАЕТ!', 'warn');
    H.windup(b, 'pounce', 0.55, function () {
      H.lunge(b, target, 0.45, 7);
      H.delayed(b, 0.45, function () {
        H.shockwave(b, 5.5, 22, '#b06cff');
      });
    });
  }

  // --- Дальний рывок через арену ---
  if (H.cool(b, 'arenaDash', b.phase > 1 ? 7 : 10)) {
    H.chargeAt(b, p, {
      speed: b.phase > 1 ? 34 : 28, damage: 26, duration: 0.75,
      width: 2.8, color: '#b06cff', minHearts: 2
    });
    MB.UI.toast('ПАНТЕРА ГОТОВИТ РЫВОК ЧЕРЕЗ АРЕНУ!', 'bad');
  }

  if (d < 10 && H.cool(b, 'claw', 4.5)) {
    const pt = { x: p.pos.x, z: p.pos.z };
    MB.Effects.telegraphCircle(pt, 4.5, 0.55, '#ff3b3b');
    MB.UI.toast('ПАНТЕРА ЗАНОСИТ КОГТИ!', 'bad');
    H.windup(b, 'claw', 0.55, function () {
      MB.Effects.spark(H.headPos(b), '#ff3b3b', 18, 8);
      MB.Effects.shake(0.55);
      MB.Audio.sfx('hit');
      if (!p.dead && MB.Utils.dist2D(b.root.position, p.pos) < 10.5) {
        p.takeDamage(30, 'claw', { minHearts: 3 });
        p.applyBleed(4, 4);
        p.applySlow(1.8, 0.65);
        p.knockback(
          (p.pos.x - b.root.position.x) / Math.max(1, d),
          (p.pos.z - b.root.position.z) / Math.max(1, d), 9
        );
        MB.UI.toast('КОГТИ ПАНТЕРЫ — КРОВОТЕЧЕНИЕ!', 'bad');
      }
    });
  }

  if (d < 9 && H.cool(b, 'bite', 2.5)) {
    MB.Effects.spark(H.headPos(b), '#b06cff', 8, 5);
    H.hitPlayer(b, 9.5, 20, { minHearts: 2 });
  }

  if (d < 10 && H.cool(b, 'grab', 6)) {
    MB.Effects.telegraphCircle({ x: p.pos.x, z: p.pos.z }, 6, 0.6, '#b06cff');
    H.delayed(b, 0.65, function () {
      if (MB.Utils.dist2D(b.root.position, p.pos) < 11) {
        H.throwPlayer(b, 22, { minHearts: 2.5 });
        MB.UI.toast('ПАНТЕРА ШВЫРЯЕТ ТЕБЯ!', 'bad');
      }
    });
  }
};

// ---------- 8. Древний энт ----------
// Корневые шипы, лесные миньоны, удар по земле, броня и огненная уязвимость.
MB.BossAI.behaviors.ancient_ent = function (b, p, dt, H) {
  b.flyY = 0; // энт не двигается
  if (!b.mech) b.mech = { regenT: 8, spikeT: 0 };
  const d = H.dist(b, p);

  // Регенерация коры: работает только на земле и прерывается огнём.
  b.mech.regenT = Math.max(0, (b.mech.regenT || 0) - dt);
  if (b.mech.regenT <= 0 && b.burnT <= 0 && b.hp < b.maxHp && b.alive) {
    b.mech.regenT = 10;
    b.hp = Math.min(b.maxHp, b.hp + b.maxHp * 0.012);
    MB.UI.floatText(
      new BABYLON.Vector3(b.root.position.x, b.root.position.y + b.height * 0.55, b.root.position.z),
      'КОРА ВОССТАНАВЛИВАЕТСЯ', '#7aff9a'
    );
    if (b.hooks.onHp) b.hooks.onHp(b);
  }

  // Корневые шипы: линия последовательных разломов к игроку.
  if (H.cool(b, 'roots', b.phase > 1 ? 4.2 : 6.2)) {
    H.anim(b, 'roots', 1.0);
    MB.UI.toast('КОРНИ ИДУТ ПО ЛИНИИ — УХОДИ В СТОРОНУ!', 'warn');
    const from = { x: b.root.position.x, z: b.root.position.z };
    const to = { x: p.pos.x, z: p.pos.z };
    const dx = to.x - from.x;
    const dz = to.z - from.z;
    const len = Math.hypot(dx, dz) || 1;
    const stepX = dx / len;
    const stepZ = dz / len;
    H.lineZone(b, from, { x: p.pos.x, z: p.pos.z }, 3.2, 0.15, 0, '#7aff9a');
    for (let i = 0; i < 5; i += 1) {
      const pt = { x: from.x + stepX * (5 + i * 4), z: from.z + stepZ * (5 + i * 4) };
      (function (point, index) {
        MB.Effects.telegraphCircle(point, 3.4, 0.5 + index * 0.18, '#7aff9a');
        H.delayed(b, 0.5 + index * 0.18, function () {
          MB.Effects.burst(new BABYLON.Vector3(point.x, 0.55, point.z), '#7aff9a', 1.2);
          MB.Effects.shake(0.35);
          if (!p.dead && MB.Utils.dist2D(point, p.pos) < 3.8) {
            p.takeDamage(12, 'roots', { minHearts: 1 });
            p.applySlow(2.0, 0.5);
            if (p.knockback) p.knockback(stepX, stepZ, 10);
          }
        });
      }(pt, i));
    }
  }

  // Лесные миньоны: саженцы, затем криперы.
  if (H.cool(b, 'saplings', 10)) {
    H.summon(b, b.phase > 1 ? 4 : 3, 'sapling');
    MB.UI.toast('ЭНТ ПОДНИМАЕТ ЛЕСНЫХ САЖЕНЦЕВ', 'bad');
  }
  if (H.cool(b, 'creepers', 13)) {
    H.summon(b, b.phase > 1 ? 2 : 1, 'creeper');
  }

  // Удар по земле: сильное отбрасывание и подброс.
  if (d < 18 && H.cool(b, 'slam', b.phase > 1 ? 4.4 : 6.2)) {
    const pt = { x: p.pos.x, z: p.pos.z };
    H.anim(b, 'slam', 1.1);
    MB.Effects.telegraphCircle(pt, 12, 1.1, '#5a4a2a');
    MB.UI.toast('ЭНТ БЬЁТ ПО ЗЕМЛЕ — ОТБРОС!', 'bad');
    H.delayed(b, 1.1, function () {
      MB.Effects.burst(new BABYLON.Vector3(pt.x, 0.7, pt.z), '#5a4a2a', 2.0);
      MB.Effects.shake(1.0);
      if (!p.dead && MB.Utils.dist2D(pt, p.pos) < 12.5) {
        p.takeDamage(24, 'fist', { minHearts: 2 });
        if (p.knockback) {
          const kx = p.pos.x - b.root.position.x;
          const kz = p.pos.z - b.root.position.z;
          const kl = Math.hypot(kx, kz) || 1;
          p.knockback(kx / kl, kz / kl, 22);
        }
        if (p.launch) p.launch(9);
        MB.UI.toast('УДАР ПО ЗЕМЛЕ ПОДБРАСЫВАЕТ!', 'bad');
      }
    });
  }

  if (b.phase > 1 && H.cool(b, 'barrage', 12)) {
    for (let i = 0; i < 3; i += 1) {
      const pt = {
        x: p.pos.x + MB.Utils.rand(-8, 8),
        z: p.pos.z + MB.Utils.rand(-8, 8)
      };
      H.fallingRock(b, pt, 1.2, 18, 3.4, '#7aff9a', { shape: 'sphere', size: 2.8 });
    }
  }
};

// ---------- Левиафан ----------
// ТЗ: Water_Wave (водяной вал сбивает с платформ и в воду),
//      Ink_Cloud (чернила: слепота), Pull_Vortex (затягивает в воду).
MB.BossAI.behaviors.leviathan = function (b, p, dt, H) {
  b.flyY = 1.9;
  if (!b.styleSign) b.styleSign = Math.random() < 0.5 ? -1 : 1;
  const d = H.dist(b, p);

  H.keepDistance(b, p, 22, 36, 7, dt);
  H.moveStyle(b, dt, { approach: 0.35, strafe: 0.4 });
  if (b.style !== 'wait') H.strafe(b, p, 27, 5, dt, b.styleSign);

  // --- Укус острова (фирменная механика волны) ---
  if (b.biteTimer == null) b.biteTimer = 1.5;
  b.biteTimer -= dt;
  if (b.biteTimer <= 0) {
    const count = b.phase > 1 ? 2 : 1;
    b.biteTimer = b.phase > 1 ? 10 : 14;
    const angle = Math.atan2(p.pos.z, p.pos.x);
    const picked = (MB.World && MB.World.warnBite) ? MB.World.warnBite(count, angle) : [];
    MB.UI.toast('ЛЕВИАФАН ОТКУСЫВАЕТ ОСТРОВ!', 'bad');
    H.anim(b, 'bite', 2.0);
    MB.Effects.shake(0.8);
    H.delayed(b, 2.0, function () {
      const removed = (MB.World && MB.World.biteIsland)
        ? MB.World.biteIsland(count, angle) : [];
      removed.forEach(function (sector) {
        MB.Effects.waterRing(sector.center, 16, 1.2, '#4dc9ff');
        if (!p.dead && MB.Utils.dist2D(sector.center, p.pos) < 15) {
          p.takeDamage(20, 'leviathan-bite', { minHearts: 2 });
          if (p.applySlow) p.applySlow(2.5, 0.55);
        }
      });
      H.shockwave(b, 18, 14, '#4dc9ff', { minHearts: 1 });
      MB.UI.toast(removed.length
        ? 'ЧАСТЬ ОСТРОВА УШЛА ПОД ВОДУ!'
        : 'ЛЕВИАФАН ПРОМАХНУЛСЯ — ОСТРОВ ПОЧТИ СЪЕДЕН', removed.length ? 'bad' : 'warn');
    });
    if (!picked.length && MB.World && MB.World.pendingBite === null) {
      MB.UI.toast('ОСТРОВ УЖЕ ИЗГРЫЗЕН — ДЕРЖИСЬ НА ЦЕНТРЕ', 'warn');
    }
  }

  // --- Водяной вал: бьёт по площадкам, сбивает в воду ---
  if (H.cool(b, 'wave', b.phase > 1 ? 4.5 : 6)) {
    const count = b.phase > 1 ? 3 : 2;
    for (let i = 0; i < count; i += 1) {
      const pt = {
        x: p.pos.x + MB.Utils.rand(-7, 7),
        z: p.pos.z + MB.Utils.rand(-7, 7)
      };
      MB.Effects.telegraphCircle(pt, 5.0, 1.0 + i * 0.2, '#4dc9ff');
      H.delayed(b, 1.0 + i * 0.2, function () {
        MB.Effects.waterRing(pt, 6.5, 0.8, '#8ef0ff');
        MB.Effects.shake(0.6);
        MB.Audio.sfx('hit');
        const victim = b.target;
        if (victim && !victim.dead && MB.Utils.dist2D(pt, victim.pos) < 5.6) {
          victim.takeDamage(18, 'wave', { minHearts: 2 });
          H.knockAway(b, { x: b.root.position.x, z: b.root.position.z }, 22);
          MB.UI.toast('ВОДЯНОЙ ВАЛ СБИВАЕТ ТЕБЯ!', 'bad');
        }
      });
    }
    MB.UI.toast('ЛЕВИАФАН ОБРУШИВАЕТ ВОДЯНОЙ ВАЛ!', 'bad');
  }

  // --- Ink_Cloud: чернильное облако ---
  if (H.cool(b, 'ink', b.phase > 1 ? 8 : 11)) {
    const pt = { x: p.pos.x, z: p.pos.z };
    MB.Effects.telegraphCircle(pt, 9, 0.7, '#101028');
    H.delayed(b, 0.7, function () {
      MB.Effects.burst(new BABYLON.Vector3(pt.x, 1.2, pt.z), '#101028', 2.4);
      MB.World.setVisibility(0.4);
      if (!p.dead && MB.Utils.dist2D(b.root.position, p.pos) < 30 && p.applyBlind) {
        p.applyBlind(4, 0.8);
        MB.UI.toast('ЧЕРНИЛА — ТЫ ОСЛЕПЛЕН!', 'bad');
      }
      H.delayed(b, 4.5, function () { MB.World.setVisibility(1); });
    });
  }

  // --- Pull_Vortex: затягивает в воду ---
  if (H.cool(b, 'vortex', 9)) {
    H.pullZone(b, {
      x: b.root.position.x + MB.Utils.rand(-4, 4),
      z: p.pos.z + MB.Utils.rand(-4, 4)
    }, 12, 3.4, 11);
    MB.Effects.waterRing({ x: b.root.position.x, z: p.pos.z }, 12, 1.0, '#4dc9ff');
  }

  // --- Breach_Slam: выпрыгивает из воды и обрушивается на платформу ---
  if (H.cool(b, 'breach', b.phase > 1 ? 7 : 9)) {
    const target = { x: p.pos.x, z: p.pos.z };
    MB.Effects.telegraphCircle(target, 9, 1.0, '#4dc9ff');
    MB.UI.toast('ЛЕВИАФАН ВЫПРЫГИВАЕТ ИЗ ВОДЫ!', 'bad');
    H.anim(b, 'bite', 1.2);
    H.delayed(b, 1.0, function () {
      H.lunge(b, target, 0.45, 7);
      H.delayed(b, 0.55, function () {
        H.shockwave(b, 10, 24, '#4dc9ff', { minHearts: 2 });
        MB.Effects.waterRing(target, 12, 1.0, '#8ef0ff');
        if (!p.dead && MB.Utils.dist2D(target, p.pos) < 10) {
          if (p.knockback) p.knockback(0, 1, 16);
          if (p.applySlow) p.applySlow(2, 0.55);
        }
      });
    });
  }

  // --- Мощный укус вблизи ---
  if (d < 15 && H.cool(b, 'bite', b.phase > 1 ? 4 : 6)) {
    MB.Effects.telegraphCircle({ x: p.pos.x, z: p.pos.z }, 6, 0.6, '#ff3b3b');
    H.windup(b, 'bite', 0.7, function () {
      if (!p.dead && MB.Utils.dist2D(b.root.position, p.pos) < 16) {
        p.takeDamage(30, 'leviathan-bite', { minHearts: 3 });
        if (p.knockback) p.knockback(0, 1, 14);
        MB.UI.toast('УКУС ЛЕВИАФАНА!', 'bad');
      }
    });
  }

  if (H.cool(b, 'water', 4.2)) {
    H.volley(b, p, {
      count: b.phase > 1 ? 6 : 4, spread: 0.24, speed: 16,
      damage: 12, kind: 'water', color: '#4dc9ff', radius: 0.6
    });
  }

  if (H.cool(b, 'beam', 7)) {
    H.beam(b, {
      damage: 20, delay: 0.9, width: 2.0, color: '#4dc9ff', hitWidth: 1.9
    });
    MB.UI.toast('ЛЕВИАФАН БЬЁТ ВОДЯНЫМ ЛУЧОМ!', 'bad');
  }

  if (d < 24 && H.cool(b, 'headbutt', 8)) {
    const target = { x: p.pos.x, z: p.pos.z };
    MB.Effects.telegraphCircle(target, 6, 0.8, '#4dc9ff');
    H.windup(b, 'bite', 0.8, function () {
      H.lunge(b, target, 0.55, 7);
      H.delayed(b, 0.55, function () {
        H.shockwave(b, 8, 22, '#4dc9ff', { minHearts: 2 });
        MB.UI.toast('ЛЕВИАФАН БЬЁТ ГОЛОВОЙ!', 'bad');
      });
    });
  }
};

// ---------- Мерзость Пустоты (финальный босс) ----------
// ТЗ: Gravity_Anomaly (левитация и сброс), Void_Beam (разрушает укрытия),
//      Phase_Shift (телепорт, фантомы-эндермены, взрывные снаряды).
MB.BossAI.behaviors.contract_keeper = function (b, p, dt, H) {
  b.flyY = 3.0;
  if (!b.styleSign) b.styleSign = Math.random() < 0.5 ? -1 : 1;
  const d = H.dist(b, p);

  H.keepDistance(b, p, 16, 26, 8, dt);
  H.moveStyle(b, dt, { approach: 0.3, strafe: 0.45 });
  if (b.style !== 'wait') H.strafe(b, p, 20, 6, dt, b.styleSign);

  // --- Gravity_Anomaly ---
  if (H.cool(b, 'gravity', b.phase > 1 ? 7 : 9)) {
    const pt = { x: p.pos.x, z: p.pos.z };
    MB.Effects.telegraphCircle(pt, 8, 0.8, '#b06cff');
    MB.UI.toast('АНОМАЛИЯ ГРАВИТАЦИИ — ТЕБЯ ПОДБРОСИТ!', 'bad');
    H.delayed(b, 0.8, function () {
      if (!p.dead && MB.Utils.dist2D(b.root.position, p.pos) < 34) {
        H.levitatePlayer(b, 15, 1.2);
        MB.Effects.burst(new BABYLON.Vector3(p.pos.x, 1, p.pos.z), '#b06cff', 2);
      }
      H.lingering(b, pt, 6, 3.5, 10, '#8ef0ff');
    });
  }

  // --- Void_Beam: луч разрушает укрытия ---
  if (H.cool(b, 'voidBeam', 6.5)) {
    H.beam(b, {
      damage: 24, delay: 1.0, width: 2.6, color: '#b06cff', hitWidth: 2.2,
      minHearts: 2.5
    });
    H.delayed(b, 1.05, function () {
      const broken = H.shatterCover(b, 26);
      if (broken > 0) {
        MB.Effects.shake(0.7);
        MB.UI.toast('ЛУЧ ПУСТОТЫ РАЗРУШИЛ УКРЫТИЯ: ' + broken, 'warn');
      }
    });
    MB.UI.toast('ЛУЧ ПУСТОТЫ!', 'bad');
  }

  // --- Phase_Shift: телепорт, фантомы, взрывные сферы ---
  if (b.phase > 1 && H.cool(b, 'shift', 10)) {
    H.teleport(b, H.randomPoint(b, 14, 26));
    H.summon(b, 2, 'enderman');
    MB.Effects.burst(b.root.position, '#8ef0ff', 2);
    MB.UI.toast('ФАЗОВЫЙ СДВИГ — ФАНТОМЫ ПУСТОТЫ!', 'bad');
    for (let i = 0; i < (b.phase > 2 ? 4 : 2); i += 1) {
      H.delayed(b, 0.6 + i * 0.25, function () {
        H.shoot(b, {
          pos: H.headPos(b),
          dir: new BABYLON.Vector3(
            p.pos.x - b.root.position.x,
            p.pos.y + 1 - b.root.position.y,
            p.pos.z - b.root.position.z
          ).normalize(),
          kind: 'orb', color: '#b06cff', speed: 20, damage: 16,
          radius: 0.7, effect: 'explode', effectPower: 10, splashRadius: 5
        });
      });
    }
  }

  // --- Тёмные сферы с иссушением ---
  if (H.cool(b, 'orbs', 3.4)) {
    H.volley(b, p, {
      count: b.phase > 1 ? 5 : 3, spread: 0.2, speed: 19,
      damage: 12, kind: 'orb', color: '#b06cff', radius: 0.55,
      effect: 'wither', effectTime: 4, effectDps: 3
    });
  }

  if (d < 12 && H.cool(b, 'slam', 5)) {
    H.shockwave(b, 10, 20, '#b06cff', { minHearts: 2 });
    if (!p.dead && p.applyPull) {
      p.applyPull({ x: b.root.position.x, z: b.root.position.z }, 9, 0.6);
    }
  }
};

// ---------- 11. Дёрновая армия ----------
MB.BossAI.behaviors.dirt_army = function (b, p, dt, H) {
  b.flyY = 0;
  const total = b.def.units || 100;
  if (b.armyKilled == null) {
    b.armyKilled = 0;
    b.armySpawned = 0;
    b.maxHp = total;
    b.hp = total;
  }

  const alive = b.minions.filter(function (m) {
    return m && !m.dead;
  }).length;
  const remaining = total - b.armyKilled;
  const maxAlive = Math.min(8, remaining);
  if (alive < maxAlive && b.armySpawned < total) {
    const need = Math.min(maxAlive - alive, total - b.armySpawned);
    const spawned = H.summon(b, need, 'dirt');
    b.armySpawned += spawned;
    if (spawned > 0) {
      MB.Effects.spark(b.root.position, '#7aff9a', 10, 4);
      MB.Audio.sfx('portal');
    }
  }

  if (H.cool(b, 'army-taunt', 7)) {
    MB.UI.toast('ДЁРНОВАЯ АРМИЯ: ОСТАЛОСЬ ' + Math.max(0, remaining) + ' БЛОКОВ', 'bad');
  }
};

// ---------- 12. Трафик-робот ----------
MB.BossAI.behaviors.traffic_robot = function (b, p, dt, H) {
  const d = H.dist(b, p);

  if (b.phase <= 1) {
    b.flyY = 0;
    cycleMove(b, p, dt, H, { approach: 0.6, strafe: 0.2, speed: 6, stop: 7, dist: 12 });
    if (H.cool(b, 'sign', 4.2)) {
      const target = { x: p.pos.x, z: p.pos.z };
      MB.Effects.telegraphCircle(target, 8.5, 0.8, '#ffd400');
      MB.UI.toast('ТРАФИК-РОБОТ ЗАМАХИВАЕТСЯ ЗНАКОМ STOP!', 'bad');
      H.windup(b, 'sign', 0.8, function () {
        if (!p.dead && MB.Utils.dist2D(b.root.position, p.pos) < 11.5) {
          p.takeDamage(24, 'stop-sign', { minHearts: 2.5 });
        }
        H.circle(b, target, 7.5, 0.1, 18, '#ffd400');
        MB.Effects.shake(0.8);
        MB.Audio.sfx('hit');
      });
    }
    if (d < 9 && H.cool(b, 'stomp', 6)) {
      H.shockwave(b, 8, 16, '#ffd400', { minHearts: 1.5 });
    }
    return;
  }

  if (b.phase === 2) {
    b.flyY = 15;
    H.keepDistance(b, p, 14, 24, 8, dt);
    H.moveStyle(b, dt, { approach: 0.25, strafe: 0.5 });
    if (b.style !== 'wait') H.strafe(b, p, 18, 6, dt, b.styleSign);

    if (H.cool(b, 'cannon', 2.4)) {
      const origin = new BABYLON.Vector3(
        b.root.position.x, b.root.position.y + b.height * 0.45, b.root.position.z
      );
      H.volley(b, p, {
        pos: origin,
        count: b.phase > 2 ? 5 : 3,
        spread: 0.2,
        speed: 18,
        damage: 10,
        kind: 'rock',
        color: '#8a8d92',
        radius: 0.7,
        slowT: 3,
        slowFactor: 0.5
      });
      MB.UI.toast('ПУШКА ТРАФИК-РОБОТА ЗАМЕДЛЯЕТ!', 'warn');
    }

    if (H.cool(b, 'air-bomb', 5.5)) {
      const bomb = {
        x: p.pos.x + MB.Utils.rand(-5, 5),
        z: p.pos.z + MB.Utils.rand(-5, 5)
      };
      H.fallingRock(b, bomb, 1.0, 18, 4.5, '#ffd400', { shape: 'sphere', size: 3.4 });
    }
    return;
  }

  // Фаза 3: робот спускается и обрушивает огромные глыбы.
  b.flyY = 0;
  cycleMove(b, p, dt, H, { approach: 0.4, strafe: 0.3, speed: 4, stop: 10, dist: 16 });
  if (H.cool(b, 'boulders', 3.8)) {
    const count = 4;
    for (let i = 0; i < count; i += 1) {
      H.fallingRock(b, {
        x: p.pos.x + MB.Utils.rand(-12, 12),
        z: p.pos.z + MB.Utils.rand(-12, 12)
      }, 0.9 + i * 0.18, 28, 4.2, '#8a8d92');
    }
    MB.UI.toast('ТРАФИК-РОБОТ ОБРУШИВАЕТ ГИГАНТСКИЕ ГЛЫБЫ!', 'bad');
    MB.Effects.shake(0.7);
  }
  if (H.cool(b, 'sign3', 5.5)) {
    MB.Effects.telegraphCircle({ x: p.pos.x, z: p.pos.z }, 8, 0.8, '#ffd400');
    H.windup(b, 'sign', 0.8, function () {
      if (!p.dead && MB.Utils.dist2D(b.root.position, p.pos) < 11) {
        p.takeDamage(22, 'stop-sign', { minHearts: 2.5 });
      }
      MB.Effects.shake(0.7);
    });
  }
};

// Совместимость со старым id.
MB.BossAI.behaviors.ba_robot = MB.BossAI.behaviors.traffic_robot;

// ---------- Рунный голем ----------
// 4 руны по 4 стрелы снимают щит, затем падение, ступени по мечу и глаза.
MB.BossAI.behaviors.rune_golem = function (b, p, dt, H) {
  b.flyY = 0;
  const d = H.dist(b, p);

  function damageEye(boss) {
    boss.mech.eyesLeft -= 1;
    MB.UI.toast('ГЛАЗ ВЫБИТ · ОСТАЛОСЬ ' + boss.mech.eyesLeft, 'good');
    if (boss.mech.eyesLeft <= 0) {
      boss.mech.eyesLeft = 0;
      boss.hp = 0;
      boss.die();
    }
  }

  if (!b.mech) {
    b.mech = { parts: [], runesLeft: 4, fallen: false, eyesLeft: 2 };
    const runes = (b.model.parts && b.model.parts.runes) || [];
    runes.forEach(function (node, i) {
      b.mech.parts.push({
        id: 'rune' + i, node: node, radius: i < 2 ? 3.2 : 2.8, hits: 4, only: 'arrow',
        label: 'РУНА ' + (i + 1),
        onDone: function () {
          b.mech.runesLeft -= 1;
          MB.Effects.burst(node.getAbsolutePosition(), '#4dc9ff', 1.6);
          if (node.setEnabled) node.setEnabled(false);
          if (b.mech.runesLeft > 0) {
            MB.UI.toast('РУНА УНИЧТОЖЕНА · ОСТАЛОСЬ ' + b.mech.runesLeft, 'good');
          } else {
            MB.UI.toast('ЩИТ РУН ПАЛ — СТРЕЛЯЙ В ГОЛЕМА!', 'good');
          }
        }
      });
    });
    MB.UI.toast('РУННЫЙ ГОЛЕМ: РАССТРЕЛЯЙ 4 РУНЫ (ПО 4 СТРЕЛЫ)', 'warn');
  }

  if (!b.mech.fallen) {
    cycleMove(b, p, dt, H, { approach: 0.4, strafe: 0.1, speed: 4, stop: 8, dist: 14 });
    if (d < 24 && H.cool(b, 'slam', 5.5)) {
      MB.UI.toast('РУННЫЙ ГОЛЕМ ЗАМАХИВАЕТСЯ МЕЧОМ!', 'bad');
      MB.Effects.telegraphCircle({ x: p.pos.x, z: p.pos.z }, 11, 1.0, '#4dc9ff');
      H.windup(b, 'slam', 1.0, function () {
        MB.Effects.shake(0.9);
        MB.Audio.sfx('explosion');
        H.shockwave(b, 13, 22, '#4dc9ff', { minHearts: 2.5 });
        if (!p.dead && MB.Utils.dist2D(b.root.position, p.pos) < 15) {
          p.takeDamage(22, 'blade', { minHearts: 2.5 });
        }
      });
    }
    if (b.hp <= b.maxHp * 0.55) {
      b.mech.fallen = true;
      b.stationary = true;
      MB.UI.toast('ГОЛЕМ УПАЛ — ЗАБЕРИСЬ ПО МЕЧУ И СТРЕЛЯЙ В ГЛАЗА!', 'warn');
      MB.Effects.shake(1.2);
      for (let i = 0; i < 5; i += 1) {
        H.addPlatform(b, {
          x: b.root.position.x + 2.0 + i * 0.6,
          z: b.root.position.z + 3.0 + i * 2.4,
          y: b.groundY + 1.6 + i * 2.4,
          r: 2.6, color: '#2a2f38'
        });
      }
      const head = b.model.parts.head;
      b.mech.parts.push({
        id: 'eyeL', node: head, radius: 6.0, hp: 260, only: 'arrow', label: 'ГЛАЗ',
        onDone: function () { damageEye(b); }
      });
      b.mech.parts.push({
        id: 'eyeR', node: head, radius: 6.0, hp: 260, only: 'arrow', label: 'ГЛАЗ',
        onDone: function () { damageEye(b); }
      });
    }
    return;
  }

  if (H.cool(b, 'fallenCry', 6)) {
    MB.UI.toast('СТРЕЛЯЙ В ГЛАЗА · ОСТАЛОСЬ ' + b.mech.eyesLeft, 'info');
  }
};


// ТЗ: Ice_Spikes (шипы линией с заморозкой), Blizzard_Aura (буран: видимость + заморозка),
//      Cleave_Swing (широкий размашистый удар высокого урона).
MB.BossAI.behaviors.ice_knight = function (b, p, dt, H) {
  b.flyY = 0;
  const d = H.dist(b, p);
  cycleMove(b, p, dt, H, { approach: 0.55, strafe: 0.25, speed: 6.5, stop: 8, dist: 15 });

  // --- Ice_Spikes: линия шипов от босса к игроку ---
  if (H.cool(b, 'spikes', b.phase > 1 ? 5 : 6.5)) {
    H.anim(b, 'stomp', 1.1);
    H.delayed(b, 0.35, function () {
      H.spikeLine(b, {
        count: b.phase > 1 ? 8 : 6,
        radius: 2.7, height: 8, damage: 20, minHearts: 1.5,
        delay: 0.75, stagger: 0.1, color: '#8ef0ff'
      });
    });
  }

  // --- Blizzard_Aura: буран ---
  if (H.cool(b, 'blizzard', b.phase > 1 ? 9 : 12)) {
    H.windup(b, 'storm', 1.1, function () {
      MB.World.setVisibility(0.42);
      MB.Effects.waterRing({ x: b.root.position.x, z: b.root.position.z }, 26, 1.4, '#d8f4ff');
      MB.Effects.shake(0.9);
      if (!p.dead && p.applyFreeze) p.applyFreeze(5, 0.45);
      MB.UI.toast('БУРАН — ВИДИМОСТЬ ПАДАЕТ, ТЫ ЗАМЕРЗАЕШЬ!', 'bad');
      H.delayed(b, 5.0, function () { MB.World.setVisibility(1); });
      H.delayed(b, 1.4, function () {
        const count = b.phase > 1 ? 9 : 6;
        for (let i = 0; i < count; i += 1) {
          H.fallingRock(b, {
            x: p.pos.x + MB.Utils.rand(-16, 16),
            z: p.pos.z + MB.Utils.rand(-16, 16)
          }, 0.85 + i * 0.12, 16, 3.2, '#d8f4ff', { shape: 'cone', size: 2.8 });
        }
      });
    });
  }

  // --- Ice_Field: замедляющие ледяные зоны на полу ---
  if (H.cool(b, 'iceField', b.phase > 1 ? 6 : 8)) {
    H.slowZone(b, {
      x: p.pos.x + MB.Utils.rand(-5, 5),
      z: p.pos.z + MB.Utils.rand(-5, 5)
    }, 5.0, 6, 3, '#8ef0ff', 'freeze');
  }

  // --- Cleave_Swing: широкий удар ледяным клинком ---
  if (d < 13 && H.cool(b, 'cleave', b.phase > 1 ? 4 : 5.5)) {
    const pt = { x: p.pos.x, z: p.pos.z };
    MB.Effects.telegraphCircle(pt, 9.5, 0.9, '#4d9dff');
    MB.UI.toast('ГИГАНТ ЗАНОСИТ ЛЕДЯНОЙ КЛИНОК!', 'bad');
    H.windup(b, 'cleave', 0.9, function () {
      MB.Effects.shake(0.8);
      MB.Audio.sfx('hit');
      if (!p.dead && MB.Utils.dist2D(b.root.position, p.pos) < 13.5) {
        p.takeDamage(34, 'cleave', { minHearts: 3 });
        if (p.applyFreeze) p.applyFreeze(3, 0.5);
        H.knockAway(b, { x: b.root.position.x, z: b.root.position.z }, 16);
        MB.UI.toast('РАЗМАШИСТЫЙ УДАР!', 'bad');
      }
      H.shockwave(b, 10, 12, '#4d9dff');
    });
  }

  if (d < 12 && H.cool(b, 'slash', 6)) {
    MB.Effects.spark(H.headPos(b), '#4d9dff', 10, 6);
    H.hitPlayer(b, 12, 18, { minHearts: 2 });
  }
};

/* ============================================================================
   Боссы второго и третьего этажей.
   ========================================================================== */

// ---------- Крот ----------
// Разгон с ударом на три сердца, обычный удар киркой; Ф2 — вагонетки с динамитом.
MB.BossAI.behaviors.mole = function (b, p, dt, H) {
  b.flyY = 0;
  const d = H.dist(b, p);
  cycleMove(b, p, dt, H, { approach: 0.6, strafe: 0.15, speed: 8, stop: 8, dist: 12 });

  if (H.cool(b, 'charge', b.phase > 1 ? 5 : 7)) {
    const target = { x: p.pos.x, z: p.pos.z };
    MB.Effects.telegraphLine({ x: b.root.position.x, z: b.root.position.z }, target,
      3.4, 0.9, '#ff7a3c');
    MB.UI.toast('КРОТ РАЗГОНЯЕТСЯ — ТРИ СЕРДЦА ДОЛОЙ!', 'bad');
    H.windup(b, 'charge', 0.9, function () {
      H.chargeAt(b, p, {
        speed: 26, damage: 30, duration: 0.7, delay: 0.15,
        width: 3.2, color: '#ff7a3c', minHearts: 3
      });
      H.delayed(b, 0.6, function () {
        const victim = b.target;
        if (victim && !victim.dead &&
          MB.Utils.dist2D(b.root.position, victim.pos) < b.radius + 3) {
          victim.takeDamage(30, 'charge', { minHearts: 3 });
          MB.UI.toast('РАЗГОН СНЁС ТРИ СЕРДЦА!', 'bad');
        }
      });
    });
  }

  if (d < 11 && H.cool(b, 'pick', 3.4)) {
    const pt = { x: p.pos.x, z: p.pos.z };
    MB.Effects.telegraphCircle(pt, 6, 0.55, '#f2f0e8');
    H.delayed(b, 0.6, function () {
      if (!p.dead && MB.Utils.dist2D(b.root.position, p.pos) < 10) {
        p.takeDamage(14, 'pickaxe', { minHearts: 1.5 });
        MB.Effects.spark(H.headPos(b), '#f2f0e8', 10, 5);
      }
    });
  }

  if (b.phase > 1 && H.cool(b, 'carts', 4.2)) {
    for (let i = 0; i < 3; i += 1) {
      const pt = { x: p.pos.x + MB.Utils.rand(-8, 8), z: p.pos.z + MB.Utils.rand(-8, 8) };
      (function (point) {
        H.delayed(b, 0.35 * i, function () {
          H.fallingRock(b, point, 0.85, 22, 4.4, '#3a3340');
          H.delayed(b, 1.1, function () {
            MB.Effects.burst(new BABYLON.Vector3(point.x, 0.8, point.z), '#ff7a3c', 1.8);
            MB.Effects.shake(0.7);
            MB.Audio.sfx('explosion');
            if (!p.dead && MB.Utils.dist2D(point, p.pos) < 5) p.takeDamage(18, 'dynamite', { minHearts: 2 });
          });
        });
      })(pt);
    }
    MB.UI.toast('ВАГОНЕТКИ С ДИНАМИТОМ!', 'bad');
  }
};

// ---------- Годзилла ----------
// Когти, прыжок-пикирование; Ф2 — фиолетовый луч. Бой на элитрах и только с луком.
MB.BossAI.behaviors.godzilla = function (b, p, dt, H) {
  b.flyY = 0;
  const d = H.dist(b, p);
  cycleMove(b, p, dt, H, { approach: 0.6, strafe: 0.2, speed: 7, stop: 9, dist: 15 });

  if (d < 16 && H.cool(b, 'claw', 4)) {
    MB.Effects.telegraphCircle({ x: p.pos.x, z: p.pos.z }, 8, 0.6, '#b06cff');
    H.windup(b, 'claw', 0.6, function () {
      if (!p.dead && MB.Utils.dist2D(b.root.position, p.pos) < 15) {
        p.takeDamage(18, 'claw', { minHearts: 3 });
        if (p.applyBleed) p.applyBleed(4, 3);
        H.knockAway(b, b.root.position, 16);
      }
    });
  }

  if (H.cool(b, 'pounce', 6)) {
    const target = { x: p.pos.x, z: p.pos.z };
    MB.Effects.telegraphCircle(target, 9, 0.9, '#b06cff');
    MB.UI.toast('ГОДЗИЛЛА ПРЫГАЕТ!', 'warn');
    H.windup(b, 'pounce', 0.6, function () {
      H.lunge(b, target, 0.5, 9);
      H.delayed(b, 0.5, function () {
        H.shockwave(b, 10, 22, '#b06cff');
      });
    });
  }

  if (b.phase > 1 && H.cool(b, 'beam', 6.5)) {
    H.anim(b, 'beam', 1.2);
    MB.UI.toast('ФИОЛЕТОВЫЙ ЛУЧ!', 'bad');
    H.delayed(b, 0.5, function () {
      H.beam(b, { damage: 26, delay: 0.7, width: 2.6, color: '#b06cff', hitWidth: 2.2, minHearts: 2.5 });
    });
  }
};

// ---------- Убийца Края ----------
// Прыжок с вращением (волна), рывок со следом, телепорт + кольца молний; Ф2 — туман 10 с.
MB.BossAI.behaviors.end_assassin = function (b, p, dt, H) {
  b.flyY = 0;
  const d = H.dist(b, p);
  cycleMove(b, p, dt, H, { approach: 0.7, strafe: 0.2, speed: 11, stop: 6, dist: 10 });

  if (H.cool(b, 'spin', 5)) {
    const target = { x: p.pos.x, z: p.pos.z };
    MB.Effects.telegraphCircle(target, 8, 0.8, '#b06cff');
    MB.UI.toast('УБИЙЦА КРУТИТСЯ В ПРЫЖКЕ!', 'bad');
    H.windup(b, 'spin', 0.7, function () {
      H.lunge(b, target, 0.45, 6);
      H.delayed(b, 0.45, function () {
        H.shockwave(b, 9, 20, '#b06cff', { minHearts: 2 });
      });
    });
  }

  if (H.cool(b, 'dash', 4.4)) {
    MB.Effects.telegraphLine({ x: b.root.position.x, z: b.root.position.z },
      { x: p.pos.x, z: p.pos.z }, 2.6, 0.6, '#b06cff');
    H.delayed(b, 0.6, function () {
      MB.Effects.spark(H.headPos(b), '#b06cff', 14, 6);
      H.chargeAt(b, p, {
        speed: 30, damage: 18, duration: 0.5, delay: 0.1,
        width: 2.4, color: '#b06cff', minHearts: 2
      });
    });
  }

  if (H.cool(b, 'vanish', 7)) {
    H.anim(b, 'spin', 0.6);
    MB.Effects.burst(b.root.position, '#b06cff', 2);
    H.delayed(b, 0.45, function () {
      H.teleport(b, H.randomPoint(b, 12, 24));
      const center = { x: b.target.pos.x, z: b.target.pos.z };
      for (let i = 0; i < 4; i += 1) {
        const a = (i / 4) * Math.PI * 2;
        const pt = { x: center.x + Math.sin(a) * 7, z: center.z + Math.cos(a) * 7 };
        MB.Effects.telegraphCircle(pt, 2.4, 0.9 + i * 0.12, '#b06cff');
        (function (point, delay) {
          H.delayed(b, delay, function () {
            MB.Effects.beam(
              new BABYLON.Vector3(point.x, 24, point.z),
              new BABYLON.Vector3(point.x, 0.4, point.z), '#e0c0ff', 0.4
            );
            MB.Effects.shake(0.5);
            if (!p.dead && MB.Utils.dist2D(point, p.pos) < 3.2) p.takeDamage(20, 'lightning', { minHearts: 2 });
          });
        })(pt, 0.9 + i * 0.12);
      }
      MB.UI.toast('КОЛЬЦА МОЛНИЙ!', 'bad');
    });
  }

  if (b.phase > 1 && H.cool(b, 'fog', 16)) {
    // Туман в 3 раза гуще прежнего: почти ничего не видно.
    MB.World.setVisibility(0.1);
    if (MB.World.setFogTint) MB.World.setFogTint('#3a1a5e');
    MB.UI.toast('ФИОЛЕТОВЫЙ ТУМАН — НИЧЕГО НЕ ВИДНО!', 'bad');
    let ticks = 0;
    const fogTick = function () {
      ticks += 1;
      if (ticks > 20) return;
      if (p.applyBlind) p.applyBlind(1.2, 0.8);
      H.delayed(b, 0.5, fogTick);
    };
    fogTick();
    H.delayed(b, 10, function () {
      MB.World.setVisibility(1);
      if (MB.World.setFogTint) MB.World.setFogTint(null);
    });
  }

  if (d < 9 && H.cool(b, 'slash', 2.6)) {
    MB.Effects.spark(H.headPos(b), '#dfe8ff', 10, 6);
    H.hitPlayer(b, 9.5, 14, { minHearts: 2 });
  }
};

// ---------- Дирижабль разбойников ----------
// Висит в небе, сбрасывает бандитов и бомбы. Урон только от пушки (kind 'cannon').
MB.BossAI.behaviors.bandit_airship = function (b, p, dt, H) {
  b.flyY = 26;
  if (!b.styleSign) b.styleSign = Math.random() < 0.5 ? -1 : 1;
  const d = H.dist(b, p);

  H.keepDistance(b, p, 20, 34, 5, dt);
  H.strafe(b, p, 26, 4, dt, b.styleSign);

  if (H.cool(b, 'drop', 6)) {
    H.anim(b, 'drop', 1.0);
    const wave = b.phase > 1 ? 4 : 2;
    H.summonWave(b, [
      { type: 'bandit', count: wave, delay: 0.2 },
      { type: 'bandit', count: wave, delay: 1.4 }
    ]);
    b.banditsDropped = (b.banditsDropped || 0) + wave * 2;
    MB.UI.toast('РАЗБОЙНИКИ ПРЫГАЮТ С ДИРИЖАБЛЯ!', 'bad');
  }

  if (H.cool(b, 'bombs', 5)) {
    for (let i = 0; i < 2; i += 1) {
      const bomb = {
        x: p.pos.x + MB.Utils.rand(-10, 10),
        z: p.pos.z + MB.Utils.rand(-10, 10)
      };
      H.fallingRock(b, bomb, 1.2, 16, 4.2, '#ff7a3c', { shape: 'sphere', size: 3.2 });
    }
  }

  if (d < 26 && H.cool(b, 'cannonHint', 9)) {
    MB.UI.toast('ТАЩИ ФЕЙЕРВЕРКИ К ПУШКЕ И СТРЕЛЯЙ ВВЕРХ!', 'info');
  }
};

// ---------- Гигантский титан Ифрит ----------
// Огненные шары и палки с фитилём на 5 секунд. Победа — кнопка воды на башне.
MB.BossAI.behaviors.inferno_titan = function (b, p, dt, H) {
  b.flyY = 0;
  const d = H.dist(b, p);
  cycleMove(b, p, dt, H, { approach: 0.25, strafe: 0.3, speed: 5, stop: 16, dist: 24 });

  if (H.cool(b, 'fireballs', 2.8)) {
    H.volley(b, p, {
      count: b.phase > 1 ? 5 : 3, spread: 0.22, speed: 20,
      damage: 14, kind: 'fire', color: '#ff9a3c', radius: 0.7, gravity: 2,
      effect: 'ignite', splashRadius: 4, zoneTime: 4, zoneDps: 6
    });
  }

  if (H.cool(b, 'sticks', 4.4)) {
    for (let i = 0; i < 3; i += 1) {
      const pt = {
        x: p.pos.x + MB.Utils.rand(-9, 9),
        z: p.pos.z + MB.Utils.rand(-9, 9)
      };
      MB.Models.box(b.scene, 'ifStick', 0.5, 1.6, 0.5, '#ffd400', MB.World.root,
        pt.x, 0.8, pt.z, { glow: '#ffb15a' });
      MB.Effects.telegraphCircle(pt, 5, 5.0, '#ff7a3c');
      (function (point) {
        H.delayed(b, 5.0, function () {
          MB.Effects.burst(new BABYLON.Vector3(point.x, 1, point.z), '#ff7a3c', 2.2);
          MB.Effects.shake(0.9);
          MB.Audio.sfx('explosion');
          if (!p.dead && MB.Utils.dist2D(point, p.pos) < 5.6) {
            p.takeDamage(24, 'explosion', { minHearts: 2 });
            if (p.applyBurn) p.applyBurn(3, 4);
          }
        });
      })(pt);
    }
    MB.UI.toast('ПАЛКИ С ФИТИЛЁМ — 5 СЕКУНД!', 'bad');
  }

  if (d < 18 && H.cool(b, 'sweep', 6)) {
    H.shockwave(b, 12, 18, '#ff9a3c', { minHearts: 2 });
  }
};

// ---------- Гигантский титан дракон Края ----------
// Лук не пробивает чешую. Лазерное кольцо спасает только рывок, затем кристаллы и Сердце.
MB.BossAI.behaviors.ender_dragon_titan = function (b, p, dt, H) {
  b.flyY = 8;
  const d = H.dist(b, p);

  if (!b.mech) {
    b.mech = { crystalsOpened: false, heartOpen: false };
    b.mech.barrier = MB.Models.sphere(b.scene, 'enderBarrier', b.radius * 2.4, '#b06cff',
      b.root, 0, b.height * 0.5, 0, { emissive: '#6a2fa0', alpha: 0.16 });
    H.addCrystals(b, 3, { kind: 'ender', radius: 18 });
    b.crystals.forEach(function (c) {
      c.hp = 400;
      c.hits = 10;
      c.alive = true;
    });
  }

  if (b.mech.heart && !b.mech.heart.isDisposed()) {
    b.mech.heart.scaling.setAll(1 + Math.sin(b.t * 3) * 0.08);
  }

  if (!b.styleSign) b.styleSign = Math.random() < 0.5 ? -1 : 1;
  H.keepDistance(b, p, 18, 30, 9, dt);
  H.strafe(b, p, 24, 6, dt, b.styleSign);

  if (H.cool(b, 'cage', b.phase > 1 ? 8 : 11)) {
    const center = { x: p.pos.x, z: p.pos.z };
    MB.UI.toast('ЛАЗЕРНОЕ КОЛЬЦО — ТОЛЬКО РЫВОК СПАСЁТ!', 'bad');
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      const pt = { x: center.x + Math.sin(a) * 9, z: center.z + Math.cos(a) * 9 };
      MB.Effects.telegraphCircle(pt, 1.8, 1.0, '#b06cff');
      (function (point) {
        H.delayed(b, 1.0, function () {
          MB.Effects.beam(
            new BABYLON.Vector3(point.x, 20, point.z),
            new BABYLON.Vector3(point.x, 0.4, point.z), '#e0c0ff', 1.6
          );
          if (!p.dead && MB.Utils.dist2D(point, p.pos) < 2.6 && !(p.dashT > 0)) {
            p.takeDamage(26, 'laser', { minHearts: 2 });
          }
        });
      })(pt);
    }
    H.delayed(b, 2.6, function () {
      if (b.mech) b.mech.crystalsOpened = true;
      MB.UI.toast('КРИСТАЛЛЫ ОТКРЫТЫ — РАЗБИВАЙ МЕЧОМ!', 'warn');
    });
  }

  if (H.cool(b, 'volley', 4.2)) {
    H.volley(b, p, {
      count: b.phase > 1 ? 4 : 2, spread: 0.2, speed: 20,
      damage: 12, kind: 'orb', color: '#b06cff', radius: 0.6
    });
  }

  if (d < 14 && H.cool(b, 'bite', 4)) {
    MB.Effects.spark(H.headPos(b), '#b06cff', 12, 6);
    H.hitPlayer(b, 14, 18, { minHearts: 2 });
  }
};

// ---------- Качок-житель ----------
// Удар рукой и пляжный мяч. 1000 HP, размер с игрока по ширине.
MB.BossAI.behaviors.buff_villager = function (b, p, dt, H) {
  b.flyY = 0;
  const d = H.dist(b, p);
  cycleMove(b, p, dt, H, { approach: 0.7, strafe: 0.15, speed: 9, stop: 2.6, dist: 5 });

  if (d < 4.2 && H.cool(b, 'punch', 2.8)) {
    MB.Effects.telegraphCircle({ x: p.pos.x, z: p.pos.z }, 2.2, 0.55, '#8ef0a1');
    H.windup(b, 'punch', 0.6, function () {
      if (!p.dead && MB.Utils.dist2D(b.root.position, p.pos) < 3.0) {
        p.takeDamage(12, 'punch', { minHearts: 1.5 });
        H.knockAway(b, b.root.position, 8);
      }
    });
  }

  if (H.cool(b, 'ball', 3.6)) {
    H.windup(b, 'throw', 0.5, function () {
      MB.UI.toast('ПЛЯЖНЫЙ МЯЧ!', 'warn');
      H.shoot(b, {
        pos: new BABYLON.Vector3(b.root.position.x, b.root.position.y + 2.2, b.root.position.z),
        dir: new BABYLON.Vector3(
          p.pos.x - b.root.position.x, 1.2, p.pos.z - b.root.position.z
        ).normalize(),
        kind: 'mine', color: '#ff6a6a', speed: 18, damage: 10, radius: 0.7,
        gravity: 9, life: 5, slowT: 1.2, slowFactor: 0.7
      });
    });
  }
};
// ---------- Пустынный червь ----------
// Прыжки из-под песка; во 2-й фазе — только прямые атаки.
MB.BossAI.behaviors.sand_worm = function (b, p, dt, H) {
  b.flyY = 0;
  if (!b.mech) b.mech = { phase2: false, burrowed: false, nextHint: 0 };

  if (b.phase >= 2 && !b.mech.phase2) {
    b.mech.phase2 = true;
    b.root.scaling.set(1, 0.7, 1.6);
    MB.UI.toast('ЧЕРВЬ МЕНЯЕТ ФОРМУ — ТОЛЬКО ПРЯМЫЕ АТАКИ!', 'bad');
  }

  if (b.mech.burrowed) {
    if (H.cool(b, 'emerge', 1.4)) {
      b.mech.burrowed = false;
      const pt = { x: p.pos.x, z: p.pos.z };
      H.anim(b, 'bite', 0.6);
      MB.Effects.telegraphCircle(pt, 4.5, 0.5, '#e0cf9a');
      H.delayed(b, 0.5, function () {
        MB.Effects.burst(new BABYLON.Vector3(pt.x, 1, pt.z), '#e0cf9a', 2);
        MB.Effects.shake(0.7);
        if (!p.dead && MB.Utils.dist2D(pt, p.pos) < 5) {
          p.takeDamage(20, 'worm', { minHearts: 2 });
          if (p.applySlow) p.applySlow(1.5, 0.6);
        }
      });
      H.delayed(b, 0.5, function () { H.teleport(b, pt); });
    }
    return;
  }

  if (!b.mech.phase2) {
    if (H.cool(b, 'jump', 4.2)) {
      H.lunge(b, p.pos, 0.5, 6);
      H.delayed(b, 0.55, function () {
        if (!p.dead && H.dist(b, p) < 6) p.takeDamage(22, 'worm', { minHearts: 2 });
      });
    }
  } else {
    if (H.cool(b, 'dash', 4.5)) {
      H.chargeAt(b, p, { speed: 22, duration: 0.6, damage: 24, color: '#e0cf9a', minHearts: 2 });
    }
    if (H.cool(b, 'line', 6)) {
      H.spikeLine(b, {
        count: 6, radius: 2.4, height: 5, damage: 16, minHearts: 1.5,
        delay: 0.6, stagger: 0.12, color: '#c9a24a'
      });
    }
  }

  if (H.cool(b, 'burrow', 8)) {
    b.mech.burrowed = true;
    b.root.setEnabled(false);
    MB.UI.toast('ЧЕРВЬ УШЁЛ ПОД ПЕСОК!', 'warn');
    H.delayed(b, 1.4, function () { b.root.setEnabled(true); });
  }
};

// ---------- Богомол ----------
// 50 помощников → фаза 1 (стоит, кислота) → фаза 2 (прыжки, коготь, яд).
MB.BossAI.behaviors.mantis = function (b, p, dt, H) {
  b.flyY = 0;
  if (!b.mech) {
    b.mech = { summoned: true };
    MB.UI.toast('БОГОМОЛ ВЫПУСКАЕТ 50 ПОМОЩНИКОВ!', 'bad');
    for (let w = 0; w < 5; w += 1) {
      H.summonWave(b, [{ type: 'mantis_spawn', count: 10, delay: w * 0.6 }]);
    }
  }
  const live = (b.minions || []).filter(function (m) { return !m.dead; }).length;
  const d = H.dist(b, p);

  if (live > 0 && H.cool(b, 'minionCry', 8)) {
    MB.UI.toast('ПОМОЩНИКИ БОГОМОЛА: ' + live + ' — ОН НЕУЯЗВИМ', 'warn');
  }

  if (b.phase < 2) {
    if (H.cool(b, 'acid', 3.2)) {
      H.anim(b, 'spit', 0.6);
      H.volley(b, p, {
        count: 2, spread: 0.18, speed: 20, damage: 12, kind: 'orb',
        color: '#8ef07a', radius: 0.7, effect: 'poison',
        effectTime: 5, effectDps: 2
      });
    }
    if (H.cool(b, 'pool', 8)) {
      H.lingering(b, { x: p.pos.x, z: p.pos.z }, 4, 6, 3, '#8ef07a');
    }
    return;
  }

  H.keepDistance(b, p, 6, 16, 8, dt);
  if (H.cool(b, 'jump', 4.5)) {
    H.lunge(b, p.pos, 0.45, 7);
    H.delayed(b, 0.5, function () {
      if (!p.dead && H.dist(b, p) < 7) p.takeDamage(16, 'claw', { minHearts: 2 });
    });
  }
  if (d < 8 && H.cool(b, 'claw', 3)) {
    H.windup(b, 'claw', 0.5, function () {
      if (!p.dead && H.dist(b, p) < 5.5) {
        p.takeDamage(18, 'claw', { minHearts: 2 });
        H.knockAway(b, b.root.position, 10);
      }
    });
  }
  if (H.cool(b, 'acid2', 4)) {
    H.volley(b, p, {
      count: 4, spread: 0.2, speed: 20, damage: 12, kind: 'orb',
      color: '#8ef07a', radius: 0.7, effect: 'poison',
      effectTime: 5, effectDps: 2
    });
  }
  if (H.cool(b, 'haze', 6)) {
    H.lingering(b, { x: b.root.position.x, z: b.root.position.z }, 5, 5, 3, '#8ef07a');
    MB.UI.toast('ЯД ПОД БОГОМОЛОМ — НЕ НАСТУПАЙ!', 'warn');
  }
};
// ---------- Скорпион ----------
// Побег по коридору: скорпион гонится по земле, прыжки не нужны.
// Опасность — тайминги гейзеров и камнепада, в конце — динамит на скале.
MB.BossAI.behaviors.scorpion = function (b, p, dt, H) {
  b.flyY = 0;
  const esc = (MB.World.theme && MB.World.theme.escape) || {};
  if (!b.mech) {
    const barZ = esc.barrierZ != null ? esc.barrierZ : -26;
    const dynZ = esc.dynZ != null ? esc.dynZ : -33;
    const dynY = esc.dynY != null ? esc.dynY : 7;
    b.mech = {
      spd: 3.2, timer: esc.fallbackTimer || 150, nextHint: 0, parts: [],
      rockT: [], barrierZ: barZ, hintGiven: false
    };
    (esc.rocks || []).forEach(function (r) {
      b.mech.rockT.push(r.phase || 0);
    });
    b.mech.rock = (MB.World && MB.World.escapeCrushRock) ? MB.World.escapeCrushRock : null;
    if (!b.mech.rock) {
      b.mech.rock = MB.Models.box(b.scene, 'scorpRock', 7, 6, 7, '#4a4a52',
        MB.World.root, 0, dynY - 3.4, dynZ - 4);
    }
    let dyn = (MB.World && MB.World.escapeDynamite) ? MB.World.escapeDynamite : null;
    if (!dyn) {
      dyn = MB.Models.box(b.scene, 'scorpDynamite', 1.8, 2.4, 1.8, '#c8342a',
        MB.World.root, 0, dynY, dynZ, { glow: '#ff7a3c' });
      MB.Models.box(b.scene, 'scorpDynFuse', 0.2, 0.7, 0.2, '#ffd400', MB.World.root,
        0, dynY + 1.6, dynZ, { glow: '#ffd400' });
    }
    b.mech.dyn = dyn;
    b.mech.parts.push({
      id: 'dyn', node: dyn, radius: 3.6, hits: 3, only: 'arrow', label: 'ДИНАМИТ',
      onDone: function () {
        if (!b.alive) return;
        MB.Audio.sfx('explosion');
        MB.Effects.shake(1.4);
        MB.Effects.burst(new BABYLON.Vector3(b.root.position.x, 2, b.root.position.z),
          '#ff7a3c', 3);
        if (b.mech.rock && !b.mech.rock.isDisposed()) b.mech.rock.dispose();
        b.takeDamage(9999, 'dynamite');
      }
    });
    MB.UI.toast('БЕГИ! СКОРПИОН ГОНИТСЯ — В КОНЦЕ КОРИДОРА ДИНАМИТ!', 'bad');
  }
  if (!b.alive) return;

  // Камнепад по расписанию: телеграф-круг, затем удар.
  const rocks = esc.rocks || [];
  for (let i = 0; i < rocks.length; i += 1) {
    const r = rocks[i];
    b.mech.rockT[i] = (b.mech.rockT[i] || 0) + dt;
    if (b.mech.rockT[i] >= (r.period || 3.2)) {
      b.mech.rockT[i] = 0;
      H.fallingRock(b, { x: r.x || 0, z: r.z || 0 }, 0.8, r.damage || 22,
        r.r || 4, '#8a6a3a', { size: 4 });
    }
  }

  // Скорпион медленнее игрока и ускоряется очень плавно.
  b.mech.spd = Math.min(4.5, b.mech.spd + dt * 0.05);
  b.mech.timer -= dt;

  if (!b.mech.hintGiven && p.pos.z < b.mech.barrierZ - 1.5) {
    b.mech.hintGiven = true;
    MB.UI.toast('РАЗВЕРНИСЬ И СТРЕЛЯЙ В ДИНАМИТ — 3 СТРЕЛЫ!', 'warn');
  }

  if (b.t > b.mech.nextHint) {
    b.mech.nextHint = b.t + 3;
    MB.UI.toast('СКОРПИОН: ' + H.dist(b, p).toFixed(0) + ' м · ОБВАЛ ЧЕРЕЗ ' +
      Math.max(0, Math.ceil(b.mech.timer)) + ' с', 'warn');
  }
  if (b.mech.timer <= 0) {
    MB.UI.toast('СКОРПИОН ДОГНАЛ — СМЕРТЬ!', 'bad');
    p.instantKill('scorpion');
    return;
  }

  // Погоня по земле (без прыжков): просто движемся к игроку.
  const dx = p.pos.x - b.root.position.x;
  const dz = p.pos.z - b.root.position.z;
  const dist = Math.hypot(dx, dz) || 1;
  if (dist > 0.9) {
    b.root.position.x += (dx / dist) * b.mech.spd * dt;
    b.root.position.z += (dz / dist) * b.mech.spd * dt;
    b.moving = true;
  }

  // В завал скорпион не пролезает: упирается и мечется перед ним.
  const barZ = b.mech.barrierZ;
  if (b.root.position.z < barZ + 1.6) b.root.position.z = barZ + 1.6;
  const halfW = (esc.width || 18) * 0.5 - 2;
  b.root.position.x = MB.Utils.clamp(b.root.position.x, -halfW, halfW);

  if (H.dist(b, p) < 2.5 && Math.abs(p.pos.y - b.root.position.y) < 3) {
    MB.UI.toast('СКОРПИОН ЗАЦЕПИЛ — СМЕРТЬ!', 'bad');
    p.instantKill('scorpion');
  }
};

// ---------- Кракен ----------
// Стоит у корабля: щупальца с ядом, во 2-й фазе — пузыри.
MB.BossAI.behaviors.kraken = function (b, p, dt, H) {
  b.flyY = 0;
  if (!b.mech) b.mech = {};
  const d = H.dist(b, p);

  if (H.cool(b, 'whip', 5)) {
    H.anim(b, 'whip', 0.9);
    MB.UI.toast('ЩУПАЛЬЦА КРАКЕНА БЬЮТ ПО ПАЛУБЕ — УХОДИ!', 'bad');
    for (let i = 0; i < 2; i += 1) {
      const to = {
        x: p.pos.x + MB.Utils.rand(-9, 9),
        z: p.pos.z + MB.Utils.rand(-9, 9)
      };
      H.lineZone(b, b.root.position, to, 3.2, 0.9, 18, '#2f6fd0');
      (function (point) {
        H.delayed(b, 1.0, function () {
          H.knockAway(b, b.root.position, 12);
          H.lingering(b, point, 4, 6, 3, '#7aff9a');
        });
      })(to);
    }
  }

  if (b.phase > 1 && H.cool(b, 'bubbles', 4.2)) {
    MB.UI.toast('ПУЗЫРИ КРАКЕНА!', 'warn');
    H.volley(b, p, {
      count: 6, spread: 0.34, speed: 16, damage: 14, kind: 'orb',
      color: '#8ef0ff', radius: 0.8, gravity: 1.2, effect: 'explode',
      splashRadius: 2.4, effectPower: 6
    });
  }

  if (d < 18 && H.cool(b, 'bite', 6)) {
    H.shockwave(b, 10, 16, '#2f6fd0', { minHearts: 2 });
  }
};

// ---------- Магмовый голем ----------
// 1: кулак (3 сердца сквозь броню). 2: глаз-луч + наковальня. 3: магмовый дождь.
MB.BossAI.behaviors.magma_golem = function (b, p, dt, H) {
  b.flyY = 0;
  if (!b.mech) {
    b.mech = {};
    if (b.model.parts && b.model.parts.eye) b.mech.eyeNode = b.model.parts.eye;
    MB.UI.toast('МАГМОВЫЙ ГОЛЕМ ПОДНИМАЕТ КУЛАК', 'bad');
  }

  if (H.cool(b, 'slam', 5.2)) {
    MB.UI.toast('МАГМОВЫЙ КУЛАК — 3 СЕРДЦА СКВОЗЬ БРОНЮ!', 'bad');
    MB.Effects.telegraphCircle({ x: p.pos.x, z: p.pos.z }, 9, 1.1, '#ff7a3c');
    H.windup(b, 'slam', 1.1, function () {
      MB.Effects.shake(1.0);
      MB.Audio.sfx('explosion');
      MB.Effects.waterRing({ x: p.pos.x, z: p.pos.z }, 16, 0.9, '#ff7a3c');
      if (!p.dead && MB.Utils.dist2D(b.root.position, p.pos) < 17) {
        p.takeDamage(30, 'magma', { minHearts: 3 });
        H.knockAway(b, b.root.position, 12);
      }
    });
  }

  if (b.phase >= 2) {
    if (H.cool(b, 'eye', 6)) {
      H.anim(b, 'beam', 0.7);
      H.delayed(b, 0.4, function () {
        H.eyeBeam(b, {
          color: '#ff9a3c', width: 2.6, delay: 0.9, damage: 20, minHearts: 2,
          zone: true, zoneRadius: 4.5, zoneTime: 4, zoneDps: 6
        });
      });
    }
    if (H.cool(b, 'anvil', 7)) {
      MB.UI.toast('РУКА С НАКОВАЛЬНЕЙ — ОТБЕГАЙ!', 'bad');
      MB.Effects.telegraphCircle({ x: p.pos.x, z: p.pos.z }, 12, 1.2, '#4a4a52');
      H.windup(b, 'anvil', 1.2, function () {
        MB.Effects.shake(1.2);
        MB.Audio.sfx('explosion');
        if (!p.dead && MB.Utils.dist2D(b.root.position, p.pos) < 21) {
          p.takeDamage(45, 'magma', { minHearts: 3 });
        }
        H.fallingRock(b, { x: p.pos.x, z: p.pos.z }, 0.2, 20, 8, '#4a4a52');
        H.launchPlayer(b, 10);
      });
    }
  }

  if (b.phase >= 3 && H.cool(b, 'rain', 9)) {
    H.magmaRain(b, 5, 1.5, {
      radius: 4.6, damage: 24, zoneRadius: 4.2, zoneTime: 5, zoneDps: 6
    });
  }
};






