/* ============================================================================
   bossai_core.js — каркас боссов: фазы, снаряды, миньоны, зоны, помощники.
   Поведения конкретных боссов лежат в bossai_behaviors.js.
   ========================================================================== */
window.MB = window.MB || {};

MB.BossAI = {
  behaviors: {},

  create(scene, def, arena, hooks) {
    const model = MB.Models.createBoss(scene, def);
    const root = model.root;
    const half = arena.half;
    // Уровень земли арены: террасы амфитеатра или парящий остров.
    const baseY = arena.bossSpawn.y || 0;
    // def.spawn позволяет поставить босса в фиксированную точку арены.
    const spawnX = def.spawn ? def.spawn.x : arena.bossSpawn.x;
    const spawnZ = def.spawn ? def.spawn.z : arena.bossSpawn.z;
    root.position.set(spawnX, baseY, spawnZ);
    root.rotation.y = 0;

    const b = {
      def: def, scene: scene, arena: arena, hooks: hooks || {},
      model: model, root: root,
      hp: def.hp, maxHp: def.hp,
      alive: true, frozen: true, dying: false, deathT: 0,
      phase: 1, state: 'intro', stateT: 0, t: 0, cd: 1.6,
      radius: def.radius || 1.6, height: model.height || 3,
      bounds: half - 3,
      groundY: baseY,
      homeX: spawnX, homeZ: spawnZ, stationary: !!def.stationary,
      flyY: 0, moving: false, target: null,
      projectiles: [], minions: [], crystals: [], pending: [], cool: {},
      zones: [],
      rocks: [],
      charge: null, hitFlash: 0, baseScale: def.scale || 1,
      hitShake: 0, style: null, styleT: 0, styleSign: 1,
      animName: null, animT: 0, animDur: 0,
      lunge: null, lungeY: 0,
      burnT: 0, burnDps: 0, burnTick: 0,
      stunT: 0, freezeT: 0, timeStopT: 0,
      qteLock: false, finalBlowArmed: false, finalBlowDone: false,
      artifactSlowT: 0, artifactSlowFactor: 1,

      takeDamage(n, kind, point) {
        if (!b.alive) return 0;
        if (b.finishing) return 0;
        if (b.qteLock) return 0;
        // Иммунитет к типам урона (например, чешуя Дракона Края не пробивается луком).
        if (def.immune && def.immune.indexOf(kind) >= 0) {
          if (b.t - (b.immuneHintAt || -9) > 2.5) {
            b.immuneHintAt = b.t;
            MB.UI.toast('ЭТОТ УРОН НЕ ПРОБИВАЕТ БРОНЮ БОССА', 'warn');
          }
          return 0;
        }
        // Рунный голем: щит держится, пока не расстреляны все руны.
        if (def.shieldUntil === 'runes' && kind !== 'dev' && kind !== 'spectator') {
          if (!b.mech || b.mech.runesLeft > 0) {
            if (b.t - (b.runeHintAt || -9) > 2.5) {
              b.runeHintAt = b.t;
              MB.UI.toast('ЩИТ РУН: СТРЕЛЯЙ В РУНЫ (' +
                (b.mech ? b.mech.runesLeft : 4) + ')', 'warn');
            }
            return 0;
          }
        }
        // Богомол: неуязвим, пока живы миньоны.
        if (def.shieldWhileMinions && kind !== 'dev' && kind !== 'spectator') {
          const live = (b.minions || []).filter(function (m) { return !m.dead; }).length;
          if (live > 0) {
            if (b.t - (b.minionHintAt || -9) > 2.5) {
              b.minionHintAt = b.t;
              MB.UI.toast('СНАЧАЛА УБЕЙ ПОМОЩНИКОВ БОГОМОЛА (' + live + ')', 'warn');
            }
            return 0;
          }
        }
        // Скорпион: обычный урон не работает, нужен динамит на скале.
        if (def.winCondition === 'dynamite' && kind !== 'dynamite' &&
          kind !== 'dev' && kind !== 'spectator') {
          if (b.t - (b.dynamiteHintAt || -9) > 2.5) {
            b.dynamiteHintAt = b.t;
            MB.UI.toast('СКОРПИОН НЕУЯЗВИМ — БЕГИ И ВЗОРВИ ДИНАМИТ!', 'warn');
          }
          return 0;
        }
        // Упавший рунный голем: корпус не пробить, пока целы глаза.
        if (b.mech && b.mech.fallen && b.mech.eyesLeft > 0 &&
          kind !== 'dev' && kind !== 'spectator') {
          if (b.t - (b.eyeHintAt || -9) > 2.5) {
            b.eyeHintAt = b.t;
            MB.UI.toast('СТРЕЛЯЙ В ГЛАЗА (' + b.mech.eyesLeft + ')', 'warn');
          }
          return 0;
        }
        // Дирижабль разбойников получает урон только от пушки.
        if (def.winCondition === 'cannon' && kind !== 'cannon' &&
          kind !== 'dev' && kind !== 'spectator') {
          if (b.t - (b.cannonHintAt || -9) > 2.5) {
            b.cannonHintAt = b.t;
            MB.UI.toast('СТРЕЛЯЙ ИЗ ПУШКИ ФЕЙЕРВЕРКАМИ!', 'warn');
          }
          return 0;
        }
        // Дракон Края: пока кристаллы целы, урон по боссу не проходит.
        if (def.winCondition === 'crystals' && kind !== 'dev' && kind !== 'spectator') {
          const crystalsLeft = (b.crystals || []).filter(function (c) {
            return c.alive;
          }).length;
          if (!b.mech || !b.mech.heartOpen) {
            if (b.t - (b.crystalHintAt || -9) > 2.5) {
              b.crystalHintAt = b.t;
              MB.UI.toast('СНАЧАЛА РАЗБЕЙ КРИСТАЛЛЫ (' + crystalsLeft + ')', 'warn');
            }
            return 0;
          }
          if (kind === 'melee') n = 300;
        }
        // У Дёрновой армии нет единой цели: урон получают только блоки.
        if (def.army && kind !== 'army') {
          if (b.t - (b.armyHintAt || -9) > 2.5) {
            b.armyHintAt = b.t;
            MB.UI.toast('ЭТО АРМИЯ — РУБИ ДЁРНОВЫЕ БЛОКИ!', 'warn');
          }
          return 0;
        }
        let mult = 1;
        // Новогодние боссы: большой запас HP уравновешивается масштабом урона.
        if (def.damageScale && kind !== 'dev' && kind !== 'spectator') {
          n *= def.damageScale;
        }
        // Уклонение (Олень Рудольф).
        if (def.dodgeChance && kind !== 'dev' && kind !== 'spectator' &&
          b.t - (b.dodgeHintAt || -9) > 1.2) {
          if (Math.random() < def.dodgeChance) {
            b.dodgeHintAt = b.t;
            MB.UI.toast(def.name.toUpperCase() + ': УКЛОНИЛСЯ', 'warn');
            return 0;
          }
        }
        // Особенности боссов: слабые места, огонь и дальность стрел.
        if (def.arrowMul && kind === 'arrow') {
          n *= def.arrowMul;
        }
        if (def.meleeMul && kind && kind.indexOf('melee') >= 0) {
          n *= def.meleeMul;
        }
        if (def.fireWeakness && (kind === 'fire' || kind === 'fire-arrow' || kind === 'fire-melee')) {
          n *= def.fireWeakness;
        }
        if (def.arrowRange && kind === 'arrow' && MB.Game && MB.Game.Player) {
          const range = MB.Utils.dist2D(b.root.position, MB.Game.Player.pos);
          if (range > def.arrowRange) n *= (def.arrowRangeMul == null ? 0.25 : def.arrowRangeMul);
        }
        if (def.id === 'wither' && b.phase >= 2) mult = 0.72;
        if (def.id === 'ravager' && b.state === 'stunned') mult = 1.5;
        if (def.id === 'warden' && b.phase >= 2) mult = 0.88;
        const dmg = Math.max(1, Math.round(n * mult));
        if (!b.damageBy) b.damageBy = {};
        const damageKind = kind || 'unknown';
        b.damageBy[damageKind] = (b.damageBy[damageKind] || 0) + dmg;
        b.hp -= dmg;
        b.hitFlash = 0.12;
        const flashPoint = point || new BABYLON.Vector3(
          root.position.x, root.position.y + b.height * 0.6, root.position.z
        );
        MB.UI.floatText(flashPoint, '-' + dmg, '#ffe36a');
        MB.Audio.sfx('bossHurt');
        MB.Effects.spark(flashPoint, '#ffd400', 5, 3);
        if (b.hooks.onHp) b.hooks.onHp(b);

        if (b.phase === 1 && b.hp <= b.maxHp * MB.Config.boss.phase2) {
          b.phase = 2;
          MB.Audio.sfx('phase');
          MB.Effects.shake(0.85);
          MB.Effects.burst(root.position.add(new BABYLON.Vector3(0, b.height * 0.5, 0)), def.accent, 1.6);
          MB.UI.toast(def.name + ': ВТОРАЯ ФАЗА', 'warn');
        } else if (b.phase === 2 && b.hp <= b.maxHp * MB.Config.boss.enrage) {
          b.phase = 3;
          MB.Audio.sfx('phase');
          MB.Effects.shake(1.1);
          MB.Effects.burst(root.position.add(new BABYLON.Vector3(0, b.height * 0.5, 0)), '#ff3b3b', 2);
          MB.UI.toast(def.name + ': ЯРОСТЬ', 'bad');
        }

        if (!b.finalBlowArmed && b.hp <= b.maxHp * 0.1 && MB.FinalBlow &&
          MB.FinalBlow.canUse && MB.FinalBlow.canUse(b, kind)) {
          b.finalBlowArmed = true;
          if (b.hp <= 0) b.hp = 1;
          MB.FinalBlow.trigger(b);
        }
        if (b.hp <= 0) {
          if (MB.Finisher && MB.Finisher.canUse(b, kind) &&
            MB.Finisher.play(b, { kind: kind, point: flashPoint })) {
            b.hp = 1;
          } else {
            b.die();
          }
        }
        return dmg;
      },

      applyBurn(seconds, dps) {
        if (!b.alive) return;
        b.burnT = Math.max(b.burnT, seconds || 4);
        b.burnDps = Math.max(b.burnDps, dps || 4);
        b.burnTick = 0;
        MB.Effects.spark(
          new BABYLON.Vector3(b.root.position.x, b.root.position.y + b.height * 0.35, b.root.position.z),
          '#ff8a3c', 10, 4
        );
      },

      die() {
        if (!b.alive) return;
        b.alive = false;
        b.dying = true;
        b.deathT = 0;
        b.hp = 0;
        b.charge = null;
        b.projectiles.forEach(function (p) { p.mesh.dispose(); });
        b.projectiles = [];
        b.minions.forEach(function (m) { if (m.root) m.root.dispose(false, false); });
        b.minions = [];
        b.crystals.forEach(function (c) {
          c.alive = false;
          if (c.root) c.root.dispose(false, false);
        });
        b.crystals = [];
        b.rocks.forEach(function (rock) { if (rock && !rock.isDisposed()) rock.dispose(); });
        b.rocks = [];
        (b.zones || []).forEach(function (zone) {
          if (zone && zone.mesh && !zone.mesh.isDisposed()) zone.mesh.dispose();
        });
        b.zones = [];
        if (MB.World && MB.World.setVisibility) MB.World.setVisibility(1);
        MB.Effects.burst(root.position.add(new BABYLON.Vector3(0, b.height * 0.5, 0)), def.accent, 2.4);
        MB.Effects.burst(root.position.add(new BABYLON.Vector3(0, 1, 0)), '#ffffff', 1.4);
        MB.Effects.shake(1.2);
        MB.Audio.sfx('explosion');
        if (b.hooks.onDeath) b.hooks.onDeath(b);
      },

      update(dt, player) {
        b.t += dt;
        b.stateT += dt;
        if (b.animT > 0) {
          b.animT = Math.max(0, b.animT - dt);
          if (b.animT <= 0) {
            b.animT = 0;
            b.animName = null;
          }
        }
        b.target = player;

        if (b.hitFlash > 0) {
          b.hitFlash -= dt;
          if (b.hitFlash <= 0) b.setFlash(false);
        }
        if (b.burnT > 0 && b.alive) {
          b.burnT = Math.max(0, b.burnT - dt);
          b.burnTick -= dt;
          if (b.burnTick <= 0) {
            b.burnTick = 0.5;
            b.takeDamage(Math.max(1, b.burnDps * 0.5), 'burn');
            MB.Effects.spark(
              new BABYLON.Vector3(b.root.position.x, b.root.position.y + b.height * 0.35, b.root.position.z),
              '#ff8a3c', 3, 2
            );
          }
          if (b.burnT <= 0) b.burnDps = 0;
        }

        if (!b.alive) {
          b.deathT += dt;
          const k = Math.min(1, b.deathT / 1.3);
          b.root.scaling.setAll(b.baseScale * (1 - k * 0.55));
          b.root.position.y = Math.max(-3, b.root.position.y - dt * 1.4);
          b.root.rotation.y += dt * 1.4;
          if (k >= 1) b.root.setEnabled(false);
          return;
        }

        b.stunT = Math.max(0, (b.stunT || 0) - dt);
        b.freezeT = Math.max(0, (b.freezeT || 0) - dt);
        b.timeStopT = Math.max(0, (b.timeStopT || 0) - dt);
        if (b.artifactSlowT > 0) {
          b.artifactSlowT = Math.max(0, b.artifactSlowT - dt);
          if (b.artifactSlowT <= 0) b.artifactSlowFactor = 1;
        }
        const stopped = b.stunT > 0 || b.freezeT > 0 || b.timeStopT > 0;
        if (b.frozen || stopped) {
          b.model.update(dt, {
            t: b.t, moving: false, phase: b.phase, state: b.state,
            anim: b.animName, animT: b.animT, animDur: b.animDur
          });
          if (stopped && Math.random() < 0.2) {
            MB.Effects.spark(
              new BABYLON.Vector3(b.root.position.x,
                b.root.position.y + b.height * 0.45, b.root.position.z),
              b.freezeT > 0 ? '#8ef0ff' : '#ffe36a', 2, 2);
          }
          return;
        }

        Object.keys(b.cool).forEach(function (key) {
          if (b.cool[key] > 0) b.cool[key] = Math.max(0, b.cool[key] - dt);
        });

        for (let i = b.pending.length - 1; i >= 0; i -= 1) {
          const item = b.pending[i];
          item.t -= dt;
          if (item.t <= 0) {
            b.pending.splice(i, 1);
            item.fn();
          }
        }

        const prevX = b.root.position.x;
        const prevZ = b.root.position.z;
        b.moving = false;
        if (b.charge) {
          const c = b.charge;
          c.t -= dt;
          b.moving = true;
          b.root.position.x += c.dir.x * c.speed * dt;
          b.root.position.z += c.dir.z * c.speed * dt;
          if (!c.hit) {
            const d = MB.Utils.dist2D(b.root.position, player.pos);
            if (d < b.radius + 1.0 && player.pos.y < b.height + 1.6) {
              c.hit = true;
              player.takeDamage(c.damage, 'charge', { minHearts: c.minHearts || 0 });
              MB.Effects.shake(0.7);
            }
          }
          if (Math.random() < 0.7) {
            MB.Effects.spark(
              b.root.position.add(new BABYLON.Vector3(0, 1, 0)),
              b.def.accent, 1, 2
            );
          }
          if (c.t <= 0) b.charge = null;
        }

        const behavior = MB.BossAI.behaviors[b.def.ai];
        if (behavior) behavior(b, player, dt, MB.BossAI.H);

        b.lungeY = 0;
        if (b.lunge) {
          const l = b.lunge;
          l.t = Math.max(0, l.t - dt);
          const k = 1 - l.t / l.dur;
          b.root.position.x = l.from.x + (l.to.x - l.from.x) * k;
          b.root.position.z = l.from.z + (l.to.z - l.from.z) * k;
          b.lungeY = Math.sin(k * Math.PI) * (l.height || 5);
          if (l.t <= 0) b.lunge = null;
        }

        if (b.artifactSlowT > 0) {
          const k = b.artifactSlowFactor == null ? 0.5 : b.artifactSlowFactor;
          b.root.position.x = prevX + (b.root.position.x - prevX) * k;
          b.root.position.z = prevZ + (b.root.position.z - prevZ) * k;
        }

        // Неподвижные боссы (ифрит, кракен, магмовый голем) не смещаются:
        // любые попытки поведения сдвинуть их откатываются к домашней точке.
        if (b.stationary) {
          b.root.position.x = b.homeX;
          b.root.position.z = b.homeZ;
        }

        b.root.position.y = MB.Utils.damp(b.root.position.y, b.groundY + b.flyY + b.lungeY, 10, dt);
        const lim = b.bounds;
        b.root.position.x = MB.Utils.clamp(b.root.position.x, -lim, lim);
        b.root.position.z = MB.Utils.clamp(b.root.position.z, -lim, lim);

        const faceOffset = {
          fire_dragon: 0.45, void_panther: 0.55
        };
        const face = Math.atan2(
          player.pos.x - b.root.position.x,
          player.pos.z - b.root.position.z
        ) + (faceOffset[b.def.id] || 0);
        b.root.rotation.y += MB.Utils.angleDiff(face, b.root.rotation.y) * Math.min(1, 7 * dt);

        b.updateProjectiles(dt, player);
        b.updateMinions(dt, player);
        b.updateCrystals(dt);
        b.updateZones(dt, player);

        b.model.update(dt, {
          t: b.t, moving: b.moving, phase: b.phase, state: b.state, player: player,
          anim: b.animName, animT: b.animT, animDur: b.animDur
        });
      },

      setFlash(on) {
        const meshes = b.root.getChildMeshes(false);
        for (let i = 0; i < meshes.length; i += 1) {
          meshes[i].renderOverlay = !!on;
          if (on) {
            meshes[i].overlayColor = new BABYLON.Color3(1, 1, 1);
            meshes[i].overlayAlpha = 0.45;
          }
        }
      },

      updateProjectiles(dt, player) {
        for (let i = b.projectiles.length - 1; i >= 0; i -= 1) {
          const p = b.projectiles[i];
          p.life -= dt;
          if (p.homing) {
            const chest = new BABYLON.Vector3(player.pos.x, player.pos.y + 1.0, player.pos.z);
            const dir = chest.subtract(p.mesh.position).normalize();
            p.vel.x = MB.Utils.damp(p.vel.x, dir.x * p.speed, 2.2, dt);
            p.vel.y = MB.Utils.damp(p.vel.y, dir.y * p.speed, 2.2, dt);
            p.vel.z = MB.Utils.damp(p.vel.z, dir.z * p.speed, 2.2, dt);
          }
          if (p.gravity) p.vel.y -= p.gravity * dt;
          p.mesh.position.x += p.vel.x * dt;
          p.mesh.position.y += p.vel.y * dt;
          p.mesh.position.z += p.vel.z * dt;

          if (p.kind === 'arrow' || p.kind === 'skull') {
            p.mesh.rotation.y = Math.atan2(p.vel.x, p.vel.z);
            p.mesh.rotation.x = -Math.atan2(p.vel.y, Math.hypot(p.vel.x, p.vel.z));
          }
          p.mesh.rotation.z += dt * 4;

          const chest = new BABYLON.Vector3(player.pos.x, player.pos.y + 1.0, player.pos.z);
          const hit = BABYLON.Vector3.Distance(p.mesh.position, chest) < (p.radius + 0.75);
          const grounded = p.mesh.position.y < 0.15;

          if (hit || grounded || p.life <= 0) {
            if (hit) {
              player.takeDamage(p.damage, p.effect === 'poison' ? 'poison' : 'projectile');
              if (MB.Allies) MB.Allies.damageArea(p.mesh.position, 2.0, p.damage * 0.6, 'projectile');
              if (p.kind === 'honey') player.applySlow(3, 0.5);
              if (p.slowT > 0) player.applySlow(p.slowT, p.slowFactor || 0.55);
              if (p.effect === 'poison' && player.applyPoison) {
                player.applyPoison(p.effectTime || 5, p.effectDps || 2);
              }
              if (p.effect === 'wither' && player.applyWither) {
                player.applyWither(p.effectTime || 5, p.effectDps || 3, 0.5);
              }
              if (p.effect === 'blind' && player.applyBlind) {
                player.applyBlind(p.effectTime || 3.5, p.effectPower || 0.82);
              }
              if (p.effect === 'freeze' && player.applyFreeze) {
                player.applyFreeze(p.effectTime || 3, p.effectPower || 0.5);
              }
              if (p.effect === 'explode' && p.splashRadius > 0) {
                MB.Effects.burst(p.mesh.position, '#b06cff', 1.8);
                MB.Effects.shake(0.6);
                if (player.applyPull && p.effectPower > 0) {
                  player.applyPull({ x: p.mesh.position.x, z: p.mesh.position.z },
                    p.effectPower, 0.5);
                }
              }
              MB.Effects.shake(0.35);
            } else if (grounded && p.effect === 'ignite') {
              // Фаербол поджигает поверхность арены.
              MB.BossAI.H.lingering(b, {
                x: p.mesh.position.x, z: p.mesh.position.z
              }, p.splashRadius || 4.5, p.zoneTime || 5, p.zoneDps || 6, '#ff7a3c');
            }
            MB.Effects.burst(p.mesh.position, p.color || b.def.accent, 0.6);
            p.mesh.dispose();
            b.projectiles.splice(i, 1);
          }
        }
      },

      updateMinions(dt, player) {
        const H = MB.BossAI.H;
        for (let i = b.minions.length - 1; i >= 0; i -= 1) {
          const m = b.minions[i];
          if (m.dead) {
            if (m.root) m.root.dispose(false, false);
            b.minions.splice(i, 1);
            continue;
          }
          m.t += dt;
          m.cd -= dt;
          const d = MB.Utils.dist2D(m.root.position, player.pos);
          const toPlayer = new BABYLON.Vector3(
            player.pos.x - m.root.position.x, 0, player.pos.z - m.root.position.z
          );

          // Телепортирующийся миньон: прыгает к игроку.
          if (m.kind === 'enderman') {
            if (m.teleportCd == null) m.teleportCd = 3 + Math.random() * 2;
            m.teleportCd -= dt;
            if (m.teleportCd <= 0 && d > 7) {
              m.teleportCd = 4 + Math.random() * 2;
              MB.Effects.burst(m.root.position.clone(), '#b06cff', 1.2);
              const ang = Math.random() * Math.PI * 2;
              m.root.position.set(
                player.pos.x + Math.cos(ang) * 4, 0,
                player.pos.z + Math.sin(ang) * 4
              );
              MB.Effects.burst(m.root.position.clone(), '#b06cff', 1.2);
            }
          }

          if (m.kind === 'creeper') {
            if (!m.armed && d < 12) {
              m.armed = true;
              m.t = 0;
            }
            if (d > 2.4 && (!m.armed || m.t < 1.5)) {
              if (toPlayer.lengthSquared() > 0.001) {
                toPlayer.normalize();
                m.root.position.x += toPlayer.x * m.speed * dt;
                m.root.position.z += toPlayer.z * m.speed * dt;
                m.root.rotation.y = Math.atan2(toPlayer.x, toPlayer.z);
              }
            }
            if (d <= 2.8 || (m.armed && m.t >= 1.5)) {
              MB.Effects.burst(m.root.position, '#b9ff4d', 1.5);
              MB.Effects.shake(0.5);
              MB.Audio.sfx('explosion');
              if (!player.dead && MB.Utils.dist2D(m.root.position, player.pos) < 3.6) {
                player.takeDamage(20, 'creeper');
              }
              m.root.dispose(false, false);
              b.minions.splice(i, 1);
              continue;
            }
            m.root.position.y = Math.abs(Math.sin(m.t * 9)) * 0.12;
            m.root.rotation.z = Math.sin(m.t * 9) * 0.08;
            continue;
          }

          if (m.kind === 'archer' || m.kind === 'wither_skeleton') {
            if (d < 9) {
              if (toPlayer.lengthSquared() > 0.001) {
                toPlayer.normalize();
                m.root.position.x -= toPlayer.x * m.speed * dt;
                m.root.position.z -= toPlayer.z * m.speed * dt;
              }
            } else if (d > 15) {
              if (toPlayer.lengthSquared() > 0.001) {
                toPlayer.normalize();
                m.root.position.x += toPlayer.x * m.speed * dt;
                m.root.position.z += toPlayer.z * m.speed * dt;
              }
            }
            if (d > 0.2) m.root.rotation.y = Math.atan2(toPlayer.x, toPlayer.z);
            if (m.cd <= 0 && d < 28) {
              m.cd = 2.4;
              const origin = m.root.position.add(new BABYLON.Vector3(0, 1.2, 0));
              const dir = new BABYLON.Vector3(
                player.pos.x - origin.x,
                player.pos.y + 1.0 - origin.y,
                player.pos.z - origin.z
              ).normalize();
              const wither = m.kind === 'wither_skeleton';
              H.shoot(b, {
                pos: origin, dir: dir,
                speed: wither ? 16 : 22,
                damage: wither ? 10 : 8,
                kind: 'arrow',
                color: wither ? '#5a3f80' : '#ffe36a',
                gravity: 0.6,
                effect: wither ? 'wither' : null,
                effectTime: 4,
                effectDps: 3
              });
            }
          } else if (d > 1.4) {
            if (toPlayer.lengthSquared() > 0.001) {
              toPlayer.normalize();
              m.root.position.x += toPlayer.x * m.speed * dt;
              m.root.position.z += toPlayer.z * m.speed * dt;
              m.root.rotation.y = Math.atan2(toPlayer.x, toPlayer.z);
            }
          } else if (m.cd <= 0) {
            m.cd = 1.3;
            player.takeDamage(m.dmg, m.kind === 'dirt' ? 'dirt' : 'minion');
          }

          if (m.flying) {
            m.root.position.y = 1.5 + Math.sin(m.t * 6) * 0.25;
          } else {
            m.root.position.y = Math.abs(Math.sin(m.t * 9)) * 0.12;
          }
          m.root.rotation.z = Math.sin(m.t * 9) * 0.06;
        }
      },

      updateZones(dt, player) {
        const tick = MB.Config.boss.zoneTick || 0.35;
        for (let i = b.zones.length - 1; i >= 0; i -= 1) {
          const z = b.zones[i];
          z.t -= dt;
          z.tick -= dt;
          if (z.vx || z.vz) {
            z.x = MB.Utils.clamp(z.x + z.vx * dt, -b.bounds, b.bounds);
            z.z = MB.Utils.clamp(z.z + z.vz * dt, -b.bounds, b.bounds);
            if (z.mesh && !z.mesh.isDisposed()) {
              z.mesh.position.x = z.x;
              z.mesh.position.z = z.z;
            }
          }

          // Притяжение (водоворот Левиафана): работает постоянно, не по тикам урона.
          if (z.kind === 'pull' && !player.dead && player.applyPull) {
            player.applyPull({ x: z.x, z: z.z }, z.dps || 9, 0.25);
            if (z.t <= 0) b.zones.splice(i, 1);
            continue;
          }
          // Землетрясение: замедляет всех в радиусе.
          if (z.kind === 'quake' && !player.dead && player.applySlow) {
            if (MB.Utils.dist2D({ x: z.x, z: z.z }, player.pos) <= z.radius) {
              player.applySlow(0.5, z.slowFactor || 0.6);
            }
          }

          let inside = false;
          if (z.kind === 'line') {
            inside = MB.Utils.distToSegment(
              player.pos.x, player.pos.z,
              z.from.x, z.from.z, z.to.x, z.to.z
            ) <= z.width / 2;
          } else {
            inside = MB.Utils.dist2D({ x: z.x, z: z.z }, player.pos) <= z.radius;
          }
          if (inside && !player.dead && z.tick <= 0) {
            z.tick = tick;
            if (z.dps > 0) {
              player.takeDamage(z.dps * tick, z.damageKind || 'zone');
              if (MB.Allies) MB.Allies.damageArea(
                { x: player.pos.x, z: player.pos.z }, 4, z.dps * tick * 0.7, 'zone'
              );
            }
            // Дополнительные эффекты зон.
            if (z.effect === 'burn' && player.applyBurn) player.applyBurn(2.5, 4);
            if (z.effect === 'poison' && player.applyPoison) player.applyPoison(3, 2);
            if (z.effect === 'wither' && player.applyWither) player.applyWither(3, 3, 0.4);
            if (z.effect === 'honey' && player.applySlow) player.applySlow(2.4, 0.45);
            if (z.effect === 'freeze' && player.applyFreeze) player.applyFreeze(2.2, 0.5);
            if (z.effect === 'void' && player.applyPull) {
              player.applyPull({ x: z.x, z: z.z }, z.pullPower || 10, 0.4);
            }
          }
          if (z.t <= 0) {
            if (z.mesh && !z.mesh.isDisposed()) z.mesh.dispose();
            b.zones.splice(i, 1);
          }
        }
      },

      updateCrystals(dt) {
        if (!b.crystals.length) return;
        let aliveCount = 0;
        for (let i = 0; i < b.crystals.length; i += 1) {
          const c = b.crystals[i];
          if (!c.alive) continue;
          aliveCount += 1;
          c.root.rotation.y += dt * 0.7;
          c.root.position.y = Math.sin(b.t * 1.6 + i) * 0.08;
        }
        if (aliveCount > 0 && b.alive) {
          const heal = MB.Config.boss.crystalHeal || 0;
          if (heal > 0) {
            b.hp = Math.min(b.maxHp, b.hp + b.maxHp * heal * dt);
            if (b.hooks.onHp) b.hooks.onHp(b);
          }
        }
      },

      // Есть ли ещё части (руны, глаза, динамит), которые принимают только стрелы.
      hasAliveArrowParts() {
        const parts = (b.mech && b.mech.parts) || [];
        for (let i = 0; i < parts.length; i += 1) {
          const part = parts[i];
          if (!part || part.done) continue;
          if (part.only && part.only !== 'arrow') continue;
          const node = part.node;
          if (!node || (node.isDisposed && node.isDisposed())) continue;
          return true;
        }
        return false;
      },

      // Стрельба по отдельным частям: руны голема, глаза, динамит скорпиона.
      tryHitPart(point, kind, damage) {
        const parts = (b.mech && b.mech.parts) || [];
        for (let i = 0; i < parts.length; i += 1) {
          const part = parts[i];
          if (!part || part.done) continue;
          if (part.only && part.only !== kind) continue;
          const node = part.node;
          if (!node || node.isDisposed()) continue;
          const wp = node.getAbsolutePosition
            ? node.getAbsolutePosition()
            : new BABYLON.Vector3(node.position.x, node.position.y, node.position.z);
          const dist = Math.hypot(point.x - wp.x, point.y - wp.y, point.z - wp.z);
          if (dist > (part.radius || 1.4)) continue;
          const label = part.label || 'ЧАСТЬ';
          if (part.hits != null) {
            part.hits -= 1;
            MB.UI.floatText(new BABYLON.Vector3(wp.x, wp.y + 0.5, wp.z),
              label + ' ' + Math.max(0, part.hits), '#8ef0ff');
            MB.Effects.spark(new BABYLON.Vector3(wp.x, wp.y, wp.z), '#8ef0ff', 8, 4);
            if (part.hits > 0) return true;
          } else if (part.hp != null) {
            part.hp -= damage;
            MB.UI.floatText(new BABYLON.Vector3(wp.x, wp.y + 0.5, wp.z),
              '-' + Math.round(damage), '#ff9a3c');
            MB.Effects.spark(new BABYLON.Vector3(wp.x, wp.y, wp.z), '#ff9a3c', 8, 4);
            if (part.hp > 0) {
              if (part.onHit) part.onHit(kind, damage);
              return true;
            }
          }
          part.done = true;
          MB.Effects.burst(new BABYLON.Vector3(wp.x, wp.y, wp.z), '#d8f4ff', 1.2);
          MB.Audio.sfx('hit');
          if (part.onDone) part.onDone();
          return true;
        }
        return false;
      },

      tryHitCrystal(point, radius, damage) {
        for (let i = 0; i < b.crystals.length; i += 1) {
          const c = b.crystals[i];
          if (!c.alive) continue;
          const center = new BABYLON.Vector3(c.root.position.x, 1.6, c.root.position.z);
          if (BABYLON.Vector3.Distance(point, center) < radius + 1.0) {
            if (c.hits != null) {
              // Кристаллы Дракона Края ломаются за фиксированное число ударов мечом.
              c.hits -= 1;
              MB.UI.floatText(center, 'КРИСТАЛЛ ' + Math.max(0, c.hits) + '/10', '#d9b6ff');
              if (c.hits > 0) {
                MB.Effects.spark(center, '#b06cff', 8, 4);
                MB.Audio.sfx('hit');
                return true;
              }
              c.hp = 0;
            } else {
              c.hp -= damage;
              MB.UI.floatText(center, '-' + Math.round(damage), '#d9b6ff');
              MB.Effects.spark(center, '#b06cff', 8, 4);
            }
            if (c.hp <= 0) {
              c.alive = false;
              c.root.dispose(false, false);
              MB.Effects.burst(center, '#b06cff', 1.4);
              MB.Audio.sfx('explosion');
              MB.UI.toast('Кристалл уничтожен', 'good');
              if (b.def.winCondition === 'crystals') {
                const left = b.crystals.filter(function (item) { return item.alive; }).length;
                if (left === 0 && b.mech) {
                  b.mech.heartOpen = true;
                  if (b.mech.barrier && !b.mech.barrier.isDisposed()) {
                    b.mech.barrier.dispose();
                    b.mech.barrier = null;
                  }
                  b.mech.heart = MB.Models.sphere(b.scene, 'enderHeart', 3.4, '#ff3b8a',
                    b.root, 0, b.height * 0.55, 0, { glow: '#ff8ac8' });
                  MB.UI.toast('СЕРДЦЕ КРАЯ ОТКРЫТО — БЕЙ МЕЧОМ!', 'good');
                }
              }
            }
            return true;
          }
        }
        return false;
      },

      registerArmyKill() {
        b.armyKilled = (b.armyKilled || 0) + 1;
        b.hp = Math.max(0, (b.def.units || 100) - b.armyKilled);
        if (b.hooks.onHp) b.hooks.onHp(b);
        if (b.hp <= 0 && b.alive) {
          b.hp = 0;
          b.die();
        }
      },

      tryHitMinion(point, radius, damage, kind) {
        for (let i = 0; i < b.minions.length; i += 1) {
          const m = b.minions[i];
          if (m.dead) continue;
          const center = new BABYLON.Vector3(m.root.position.x, 1.0, m.root.position.z);
          if (BABYLON.Vector3.Distance(point, center) < radius + 0.9) {
            if (m.kind === 'dirt' || m.kind === 'mantis_spawn') {
              // Дёрн — 3 удара, мелкий богомол — 5 ударов любым мечом.
              if (kind === 'arrow') return false;
              const maxHits = m.kind === 'dirt' ? 3 : 5;
              const label = m.kind === 'dirt' ? 'ДЁРН' : 'БОГОМОЛ';
              const color = m.kind === 'dirt' ? '#7aff9a' : '#8ef07a';
              m.hits -= 1;
              MB.UI.floatText(center, label + ' ' + Math.max(0, m.hits) + '/' + maxHits, color);
              if (m.hits <= 0) {
                m.dead = true;
                MB.Effects.burst(center, color, 0.8);
                MB.Audio.sfx('hit');
                if (m.kind === 'dirt') b.registerArmyKill();
              }
              return true;
            }
            m.hp -= damage;
            MB.UI.floatText(center, '-' + Math.round(damage), '#ffe36a');
            if (m.hp <= 0) {
              m.dead = true;
              MB.Effects.burst(center, '#3f7a3a', 0.8);
              MB.Audio.sfx('hit');
            }
            return true;
          }
        }
        return false;
      },

      damageMinions(origin, radius, damage) {
        for (let i = 0; i < b.minions.length; i += 1) {
          const m = b.minions[i];
          if (m.dead) continue;
          if (MB.Utils.dist2D(origin, m.root.position) < radius + 0.6) {
            if (m.kind === 'dirt' || m.kind === 'mantis_spawn') {
              const maxHits = m.kind === 'dirt' ? 3 : 5;
              const label = m.kind === 'dirt' ? 'ДЁРН' : 'БОГОМОЛ';
              const color = m.kind === 'dirt' ? '#7aff9a' : '#8ef07a';
              m.hits -= 1;
              MB.UI.floatText(
                new BABYLON.Vector3(m.root.position.x, 1.2, m.root.position.z),
                label + ' ' + Math.max(0, m.hits) + '/' + maxHits, color
              );
              if (m.hits <= 0) {
                m.dead = true;
                MB.Effects.burst(m.root.position, color, 0.8);
                if (m.kind === 'dirt') b.registerArmyKill();
              }
              continue;
            }
            m.hp -= damage;
            if (m.hp <= 0) {
              m.dead = true;
              MB.Effects.burst(m.root.position, '#3f7a3a', 0.7);
            }
          }
        }
      },

      dispose() {
        b.projectiles.forEach(function (p) { p.mesh.dispose(); });
        b.minions.forEach(function (m) { if (m.root) m.root.dispose(false, false); });
        b.crystals.forEach(function (c) { if (c.root) c.root.dispose(false, false); });
        b.rocks.forEach(function (rock) { if (rock && !rock.isDisposed()) rock.dispose(); });
        // Убираем платформы, созданные боссом, из темы арены.
        if (b.platforms && b.platforms.length && MB.World && MB.World.theme &&
          MB.World.theme.platforms) {
          b.platforms.forEach(function (p) {
            const idx = MB.World.theme.platforms.indexOf(p);
            if (idx >= 0) MB.World.theme.platforms.splice(idx, 1);
          });
        }
        b.platforms = [];
        b.projectiles = [];
        b.minions = [];
        b.crystals = [];
        b.rocks = [];
        if (b.root) b.root.dispose(false, false);
      }


    };

    return b;
  },

  H: {
    dist(b, p) { return MB.Utils.dist2D(b.root.position, p.pos); },

    face(b, pos) {
      b.root.rotation.y = Math.atan2(pos.x - b.root.position.x, pos.z - b.root.position.z);
    },

    headPos(b) {
      return new BABYLON.Vector3(
        b.root.position.x,
        b.root.position.y + b.height * 0.62,
        b.root.position.z
      );
    },

    cool(b, key, seconds) {
      const ready = (b.cool[key] || 0) <= 0;
      if (ready && seconds != null) {
        b.cool[key] = seconds * (MB.Config.boss.attackRateScale || 1);
      }
      return ready;
    },

    moveStyle(b, dt, opts) {
      const o = opts || {};
      b.styleT -= dt;
      if (!b.style || b.styleT <= 0) {
        b.styleT = MB.Utils.rand(3, 6);
        const approach = o.approach == null ? 0.5 : o.approach;
        const strafe = o.strafe == null ? 0.3 : o.strafe;
        const roll = Math.random();
        b.style = roll < approach ? 'approach' : (roll < approach + strafe ? 'strafe' : 'wait');
        b.styleSign = Math.random() < 0.5 ? -1 : 1;
      }
      return b.style;
    },

    delayed(b, seconds, fn) {
      b.pending.push({ t: seconds, fn: fn });
    },

    anim(b, name, duration) {
      b.animName = name;
      b.animDur = duration || 0.5;
      b.animT = b.animDur;
    },

    windup(b, name, duration, fn) {
      this.anim(b, name, duration);
      if (fn) this.delayed(b, duration, fn);
    },

    lunge(b, pos, duration, height) {
      b.lunge = {
        from: { x: b.root.position.x, z: b.root.position.z },
        to: { x: pos.x, z: pos.z },
        t: duration || 0.45,
        dur: duration || 0.45,
        height: height == null ? 5 : height
      };
      b.animName = 'pounce';
      b.animDur = duration || 0.45;
      b.animT = b.animDur;
    },

    moveTo(b, pos, speed, stop, dt) {
      const dx = pos.x - b.root.position.x;
      const dz = pos.z - b.root.position.z;
      const d = Math.hypot(dx, dz);
      if (d <= (stop || 0.1)) return;
      const v = speed * (MB.Config.boss.speedScale || 1) * (b.def.speedMul || 1);
      b.root.position.x += (dx / d) * v * dt;
      b.root.position.z += (dz / d) * v * dt;
      b.moving = true;
    },

    keepDistance(b, p, minDist, maxDist, speed, dt) {
      const d = this.dist(b, p);
      if (d < minDist) this.moveTo(b, p.pos, speed, minDist, dt);
      else if (d > maxDist) this.moveTo(b, p.pos, speed, maxDist, dt);
    },

    strafe(b, p, dist, speed, dt, sign) {
      const angle = Math.atan2(p.pos.x - b.root.position.x, p.pos.z - b.root.position.z);
      const a = angle + (Math.PI / 2) * (sign || 1);
      const tx = p.pos.x - Math.sin(angle) * dist + Math.sin(a) * 6;
      const tz = p.pos.z - Math.cos(angle) * dist + Math.cos(a) * 6;
      const dx = tx - b.root.position.x;
      const dz = tz - b.root.position.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.2) {
        const v = speed * (MB.Config.boss.speedScale || 1) * (b.def.speedMul || 1);
        b.root.position.x += (dx / d) * v * dt;
        b.root.position.z += (dz / d) * v * dt;
        b.moving = true;
      }
    },

    circle(b, pos, radius, delay, damage, color, opts) {
      const target = b.target;
      const col = color || '#ff5d6c';
      MB.Effects.telegraphCircle(pos, radius, delay, col, function () {
        MB.Effects.burst(new BABYLON.Vector3(pos.x, 0.5, pos.z), col, 1.3);
        MB.Effects.shake(0.5);
        MB.Audio.sfx('explosion');
        if (target && !target.dead && MB.Utils.dist2D(pos, target.pos) <= radius + 0.35) {
          target.takeDamage(damage, 'aoe', opts);
        }
        if (MB.Allies) MB.Allies.damageArea(pos, radius + 0.4, damage * 0.75, 'aoe');
      });
    },

    slamAtPlayer(b, radius, delay, damage, color) {
      const p = b.target;
      if (!p) return;
      this.circle(b, { x: p.pos.x, z: p.pos.z }, radius, delay, damage, color);
    },

    fallingRock(b, pos, delay, damage, radius, color, opts) {
      const o = opts || {};
      const size = o.size || MB.Utils.rand(3.2, 4.8);
      const skyY = o.skyY == null ? 36 : o.skyY;
      const col = color || '#8a8d92';
      const shape = o.shape || 'box';
      let rock;
      if (shape === 'cone') {
        rock = MB.Models.cone(b.scene, 'baFallingRock', size * 0.7, size * 1.5, col,
          null, pos.x, skyY, pos.z, { rot: [MB.Utils.rand(0, 0.6), MB.Utils.rand(0, 1), 0] });
      } else if (shape === 'sphere') {
        rock = MB.Models.sphere(b.scene, 'baFallingRock', size, col,
          null, pos.x, skyY, pos.z, { glow: col });
      } else {
        rock = MB.Models.box(b.scene, 'baFallingRock', size, size * 0.9, size,
          col, null, pos.x, skyY, pos.z, {
            rot: [MB.Utils.rand(0, 1), MB.Utils.rand(0, 1), MB.Utils.rand(0, 1)]
          });
      }
      rock.isPickable = false;
      rock.applyFog = false;
      b.rocks.push(rock);
      const frames = Math.max(1, Math.round(delay * 60));
      BABYLON.Animation.CreateAndStartAnimation('baRockFall', rock, 'position.y', 60, frames,
        skyY, 0.4, BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT);
      MB.Effects.telegraphCircle(pos, radius, delay, col);
      const target = b.target;
      this.delayed(b, delay, function () {
        const index = b.rocks.indexOf(rock);
        if (index >= 0) b.rocks.splice(index, 1);
        if (rock && !rock.isDisposed()) rock.dispose();
        MB.Effects.burst(new BABYLON.Vector3(pos.x, 0.6, pos.z), col, 1.8);
        MB.Effects.shake(0.8);
        MB.Audio.sfx('explosion');
        if (target && !target.dead && MB.Utils.dist2D(pos, target.pos) <= radius) {
          target.takeDamage(damage, 'boulder', o);
        }
        if (MB.Allies) MB.Allies.damageArea(pos, radius + 0.5, damage * 0.7, 'boulder');
      });
    },

    shockwave(b, radius, damage, color, opts) {
      const pos = { x: b.root.position.x, z: b.root.position.z };
      const target = b.target;
      const col = color || '#ff3b3b';
      MB.Effects.telegraphCircle(pos, radius, 0.32, col, function () {
        MB.Effects.burst(new BABYLON.Vector3(pos.x, 0.6, pos.z), col, 1.5);
        MB.Effects.shake(0.65);
        MB.Audio.sfx('explosion');
        if (target && !target.dead && MB.Utils.dist2D(pos, target.pos) <= radius) {
          target.takeDamage(damage, 'shockwave', opts);
        }
        if (MB.Allies) MB.Allies.damageArea(pos, radius, damage * 0.75, 'shockwave');
      });
    },

    beam(b, opts) {
      const o = opts || {};
      const from = this.headPos(b);
      const p = b.target;
      if (!p) return;
      const dir = new BABYLON.Vector3(p.pos.x - from.x, 0, p.pos.z - from.z);
      if (dir.lengthSquared() < 0.01) dir.set(0, 0, 1);
      dir.normalize();
      const end = new BABYLON.Vector3(from.x + dir.x * 32, 1.2, from.z + dir.z * 32);
      const target = b.target;
      const col = o.color || '#ff5d6c';
      MB.Effects.telegraphLine(from, end, o.width || 1.5, o.delay || 1.0, col, function () {
        MB.Effects.beam(from, end, col, o.duration || 0.45);
        MB.Effects.shake(0.7);
        MB.Audio.sfx('laser');
        if (target && !target.dead) {
          const d = MB.Utils.distToSegment(
            target.pos.x, target.pos.z, from.x, from.z, end.x, end.z
          );
          if (d < (o.hitWidth || 1.2)) target.takeDamage(o.damage || 24, 'beam', o);
        }
      });
    },

    chargeAt(b, player, opts) {
      const o = opts || {};
      const from = b.root.position;
      const dir = new BABYLON.Vector3(
        player.pos.x - from.x, 0, player.pos.z - from.z
      );
      if (dir.lengthSquared() < 0.01) dir.set(0, 0, 1);
      dir.normalize();
      const dist = this.dist(b, player);
      const end = {
        x: from.x + dir.x * (dist + 6),
        z: from.z + dir.z * (dist + 6)
      };
      MB.Effects.telegraphLine(from, end, o.width || 1.8, o.delay || 0.8, o.color || '#ff3b3b', function () {
        b.charge = {
          dir: dir,
          speed: (o.speed || 17) * (MB.Config.boss.speedScale || 1) * (b.def.speedMul || 1),
          t: (o.duration || 0.7) / (MB.Config.boss.speedScale || 1),
          damage: o.damage || 20,
          minHearts: o.minHearts || 0,
          hit: false
        };
        MB.Audio.sfx('dash');
      });
    },

    lingering(b, pos, radius, duration, dps, color) {
      MB.Effects.telegraphCircle(pos, radius, duration, color || '#ff9a3c');
      b.zones.push({
        kind: 'circle', x: pos.x, z: pos.z, radius: radius,
        t: duration, tick: 0, dps: dps, color: color || '#ff9a3c'
      });
    },

    // Движущаяся огненная зона: торнадо/электрическая буря.
    movingZone(b, pos, radius, duration, dps, color, vx, vz) {
      const mesh = MB.Models.sphere(b.scene, 'movingZone', Math.max(1.4, radius * 0.8),
        color || '#ff7a3c', null, pos.x, 0.8, pos.z, { glow: color || '#ff7a3c' });
      if (mesh) mesh.isPickable = false;
      b.zones.push({
        kind: 'circle', x: pos.x, z: pos.z, radius: radius,
        t: duration, tick: 0, dps: dps, color: color || '#ff7a3c',
        vx: vx || 0, vz: vz || 0, mesh: mesh
      });
    },

    slowZone(b, pos, radius, duration, dps, color, effect) {
      MB.Effects.telegraphCircle(pos, radius, Math.min(0.8, duration), color || '#8ef0ff');
      b.zones.push({
        kind: 'circle', x: pos.x, z: pos.z, radius: radius,
        t: duration, tick: 0, dps: dps || 0, color: color || '#8ef0ff',
        effect: effect || 'freeze'
      });
    },

    lineZone(b, from, to, width, duration, dps, color) {
      MB.Effects.telegraphLine(from, to, width, duration, color || '#ffe36a');
      b.zones.push({
        kind: 'line',
        from: { x: from.x, z: from.z },
        to: { x: to.x, z: to.z },
        width: width, t: duration, tick: 0, dps: dps, color: color || '#ffe36a'
      });
    },

    teleport(b, pos) {
      const old = b.root.position.clone();
      MB.Effects.burst(old.add(new BABYLON.Vector3(0, b.height * 0.3, 0)), '#d8f4ff', 2);
      b.root.position.set(pos.x, b.groundY + b.flyY, pos.z);
      MB.Effects.burst(b.root.position.add(new BABYLON.Vector3(0, b.height * 0.3, 0)), '#d8f4ff', 2);
      MB.Effects.shake(0.5);
      MB.Audio.sfx('portal');
    },

    launchPlayer(b, power) {
      const p = b.target;
      if (!p || p.dead) return;
      p.launch(power || 12);
      MB.Effects.shake(0.8);
    },

    throwPlayer(b, power, opts) {
      const p = b.target;
      if (!p || p.dead) return;
      const dx = p.pos.x - b.root.position.x;
      const dz = p.pos.z - b.root.position.z;
      const len = Math.hypot(dx, dz) || 1;
      p.knockback(dx / len, dz / len, power || 16);
      p.takeDamage(18, 'throw', opts);
      MB.Effects.shake(0.7);
    },

    // Волна призыва: план вида [{ type: 'bee', count: 4, delay: 0 }, ...]
    summonWave(b, plan) {
      const steps = plan || [];
      let offset = 0;
      for (let i = 0; i < steps.length; i += 1) {
        const step = steps[i];
        offset += step.delay || 0;
        const type = step.type;
        const count = step.count || 1;
        this.delayed(b, offset, function () {
          MB.BossAI.H.summon(b, count, type);
        });
      }
    },

    // Левитация: подброс игрока (аномалия Пустоты).
    levitatePlayer(b, height, seconds) {
      const p = b.target;
      if (!p || p.dead || !p.applyLevitate) return;
      p.applyLevitate(height || 12, seconds || 1.1);
      MB.Effects.shake(0.6);
      MB.Audio.sfx('dash');
    },

    // Отбрасывание от точки (пикирование дракона, удар щупальца).
    knockAway(b, from, power) {
      const p = b.target;
      if (!p || p.dead) return;
      const dx = p.pos.x - (from.x || 0);
      const dz = p.pos.z - (from.z || 0);
      const len = Math.hypot(dx, dz) || 1;
      if (p.knockback) p.knockback(dx / len, dz / len, power || 16);
      MB.Effects.shake(0.5);
    },

    // Липкая зона мёда: замедляет и слегка бьёт.
    honeyZone(b, pos, radius, duration) {
      MB.Effects.telegraphCircle(pos, radius, 0.45, '#ffd400');
      b.zones.push({
        kind: 'circle', x: pos.x, z: pos.z, radius: radius,
        t: duration || 6, tick: 0, dps: 2, color: '#ffd400', effect: 'honey'
      });
    },

    // Водоворот: тянет игрока к центру.
    pullZone(b, pos, radius, duration, power) {
      MB.Effects.telegraphCircle(pos, radius, 0.6, '#4dc9ff');
      b.zones.push({
        kind: 'pull', x: pos.x, z: pos.z, radius: radius,
        t: duration || 3.5, tick: 0, dps: power || 10, color: '#4dc9ff'
      });
      MB.UI.toast('ВОДОВОРОТ — ТЕБЯ ТЯНЕТ В ВОДУ!', 'bad');
    },

    // Землетрясение: урон и замедление в радиусе.
    quake(b, radius, damage, color, opts) {
      const pos = { x: b.root.position.x, z: b.root.position.z };
      const target = b.target;
      MB.Effects.telegraphCircle(pos, radius, 0.4, color || '#8a8d92', function () {
        MB.Effects.shake(1.0);
        MB.Audio.sfx('explosion');
        if (target && !target.dead && MB.Utils.dist2D(pos, target.pos) <= radius) {
          target.takeDamage(damage || 16, 'quake', opts);
          if (target.applySlow) target.applySlow(3, 0.55);
        }
        if (MB.Allies) MB.Allies.damageArea(pos, radius, (damage || 16) * 0.7, 'quake');
      });
      b.zones.push({
        kind: 'quake', x: pos.x, z: pos.z, radius: radius * 0.9,
        t: 3.2, tick: 1, dps: 0, slowFactor: 0.55, color: color || '#8a8d92'
      });
    },

    // Линия ледяных шипов: телеграфы по прямой от босса до игрока на любой дистанции.
    spikeLine(b, opts) {
      const o = opts || {};
      const p = b.target;
      if (!p) return;
      const from = { x: b.root.position.x, z: b.root.position.z };
      const dir = new BABYLON.Vector3(p.pos.x - from.x, 0, p.pos.z - from.z);
      const span = dir.length();
      if (span < 0.01) return;
      dir.normalize();
      const count = o.count || 6;
      const startDist = Math.min(o.start || 5, span * 0.3);
      const step = Math.max(1.2, (span - startDist) / Math.max(1, count - 1));
      for (let i = 0; i < count; i += 1) {
        const dist = startDist + i * step;
        const pos = { x: from.x + dir.x * dist, z: from.z + dir.z * dist };
        const delay = (o.delay || 0.9) + i * (o.stagger || 0.12);
        MB.Effects.telegraphCircle(pos, o.radius || 2.6, delay, o.color || '#8ef0ff');
        this.delayed(b, delay, function () {
          MB.Effects.crystalSpike(
            new BABYLON.Vector3(pos.x, 0, pos.z), o.height || 7, '#bff0ff', 1.4
          );
          MB.Effects.shake(0.35);
          const target = b.target;
          if (target && !target.dead && MB.Utils.dist2D(pos, target.pos) <= (o.radius || 2.6)) {
            target.takeDamage(o.damage || 18, 'ice', o);
            if (target.applyFreeze) target.applyFreeze(2.2, 0.5);
          }
        });
      }
      MB.UI.toast('ЛЕДЯНЫЕ ШИПЫ — УХОДИ С ЛИНИИ!', 'bad');
    },

    // Платформа на ходу: ступени к мечу голема, маршрут скорпиона.
    addPlatform(b, opts) {
      const o = opts || {};
      const theme = MB.World && MB.World.theme;
      const p = {
        x: o.x || 0, z: o.z || 0, y: o.y || 0.6, r: o.r || 3.0,
        thick: o.thick || 0.8, color: o.color || '#4a4a52'
      };
      if (theme) {
        if (!theme.platforms) theme.platforms = [];
        theme.platforms.push(p);
      }
      if (!b.platforms) b.platforms = [];
      b.platforms.push(p);
      const scene = b.scene;
      const disc = BABYLON.MeshBuilder.CreateCylinder('bossPlatform' + (Math.random() * 1e6 | 0), {
        diameter: p.r * 2, height: p.thick, tessellation: 18
      }, scene);
      disc.position.set(p.x, p.y - p.thick / 2, p.z);
      disc.material = MB.Models.mat(scene, p.color);
      disc.isPickable = false;
      disc.receiveShadows = true;
      if (MB.World && MB.World.root) disc.parent = MB.World.root;
      b.rocks.push(disc);
      return p;
    },

    // Луч из глаза (магмовый голем) с поджогом на месте попадания.
    eyeBeam(b, opts) {
      const o = opts || {};
      const eye = (b.mech && b.mech.eyeNode) ? b.mech.eyeNode : null;
      const from = eye && eye.getAbsolutePosition
        ? eye.getAbsolutePosition().clone()
        : this.headPos(b);
      const p = b.target;
      if (!p) return;
      const dir = new BABYLON.Vector3(p.pos.x - from.x, 0, p.pos.z - from.z);
      if (dir.lengthSquared() < 0.01) dir.set(0, 0, 1);
      dir.normalize();
      const end = new BABYLON.Vector3(from.x + dir.x * 36, 1.1, from.z + dir.z * 36);
      const col = o.color || '#ff9a3c';
      const target = b.target;
      const self = this;
      MB.Effects.telegraphLine(from, end, o.width || 2.2, o.delay || 1.0, col, function () {
        MB.Effects.beam(from, end, col, o.duration || 0.5);
        MB.Effects.shake(0.8);
        MB.Audio.sfx('laser');
        if (target && !target.dead) {
          const d = MB.Utils.distToSegment(
            target.pos.x, target.pos.z, from.x, from.z, end.x, end.z
          );
          if (d < (o.hitWidth || 1.6)) {
            target.takeDamage(o.damage || 20, 'magma', o);
            if (target.applyBurn) target.applyBurn(3, 5);
          }
        }
        if (o.zone) self.lingering(b, { x: target ? target.pos.x : from.x, z: target ? target.pos.z : from.z },
          o.zoneRadius || 5, o.zoneTime || 4, o.zoneDps || 6, col);
      });
    },

    // Магмовый дождь: шары падают с неба волнами и оставляют огонь.
    magmaRain(b, count, delay, opts) {
      const o = opts || {};
      const total = count || 4;
      const gap = delay || 1.6;
      const self = this;
      for (let i = 0; i < total; i += 1) {
        (function (index) {
          self.delayed(b, gap * index, function () {
            const p = b.target;
            if (!p || p.dead) return;
            const pt = {
              x: p.pos.x + MB.Utils.rand(-9, 9),
              z: p.pos.z + MB.Utils.rand(-9, 9)
            };
            self.fallingRock(b, pt, 0.9, o.damage || 24, o.radius || 4.6, '#ff7a3c', {
              shape: 'sphere', size: 3.8
            });
            self.delayed(b, 0.9, function () {
              self.lingering(b, pt, o.zoneRadius || 4.2, o.zoneTime || 5, o.zoneDps || 6, '#ff7a3c');
            });
          });
        })(i);
      }
      MB.UI.toast('МАГМОВЫЙ ДОЖДЬ — БЕГИ ОТ КРУГОВ!', 'bad');
    },

    // Разрушение укрытий (луч Пустоты).
    shatterCover(b, radius) {
      const world = MB.World;
      if (!world || !world.coverBlocks || !world.coverBlocks.length) return 0;
      const pos = b.root.position;
      let broken = 0;
      for (let i = world.coverBlocks.length - 1; i >= 0; i -= 1) {
        const block = world.coverBlocks[i];
        if (!block || block.isDisposed()) {
          world.coverBlocks.splice(i, 1);
          continue;
        }
        if (MB.Utils.dist2D(pos, block.position) <= radius) {
          MB.Effects.burst(block.position.clone(), '#b06cff', 1.3);
          block.dispose();
          world.coverBlocks.splice(i, 1);
          broken += 1;
        }
      }
      return broken;
    },

    shoot(b, opts) {
      const o = opts || {};
      const pos = o.pos || this.headPos(b);
      const dir = (o.dir ? o.dir.clone() : new BABYLON.Vector3(0, 0, 1)).normalize();
      const kind = o.kind || 'skull';
      const mesh = MB.Models.projectile(b.scene, kind, o.color || b.def.accent);
      mesh.position.copyFrom(pos);
      const speed = o.speed || 14;
      b.projectiles.push({
        mesh: mesh,
        vel: dir.scale(speed),
        speed: speed,
        damage: o.damage || 10,
        gravity: o.gravity || 0,
        homing: !!o.homing,
        life: o.life || 3.6,
        radius: o.radius || 0.45,
        kind: kind,
        color: o.color || b.def.accent,
        slowT: o.slowT || 0,
        slowFactor: o.slowFactor || 1,
        effect: o.effect || null,
        effectTime: o.effectTime || 0,
        effectDps: o.effectDps || 0,
        effectPower: o.effectPower || 0,
        splashRadius: o.splashRadius || 0,
        zoneTime: o.zoneTime || 0,
        zoneDps: o.zoneDps || 0
      });
      MB.Audio.sfx(kind === 'arrow' ? 'arrow' : 'bow');
    },

    volley(b, player, opts) {
      const o = opts || {};
      const origin = o.pos || this.headPos(b);
      const base = new BABYLON.Vector3(
        player.pos.x - origin.x,
        player.pos.y + 1.0 - origin.y,
        player.pos.z - origin.z
      ).normalize();
      const count = o.count || 3;
      const spread = o.spread == null ? 0.16 : o.spread;
      for (let i = 0; i < count; i += 1) {
        const a = (i - (count - 1) / 2) * spread;
        const cos = Math.cos(a);
        const sin = Math.sin(a);
        const dir = new BABYLON.Vector3(
          base.x * cos + base.z * sin,
          base.y,
          -base.x * sin + base.z * cos
        ).normalize();
        this.shoot(b, {
          pos: origin,
          dir: dir,
          kind: o.kind || 'skull',
          speed: o.speed || 14,
          damage: o.damage || 10,
          gravity: o.gravity || 0,
          homing: !!o.homing,
          color: o.color,
          radius: o.radius,
          life: o.life,
          slowT: o.slowT,
          slowFactor: o.slowFactor,
          effect: o.effect,
          effectTime: o.effectTime,
          effectDps: o.effectDps,
          effectPower: o.effectPower,
          splashRadius: o.splashRadius,
          zoneTime: o.zoneTime,
          zoneDps: o.zoneDps
        });
      }
    },

    hitPlayer(b, range, damage, opts) {
      const p = b.target;
      if (!p || p.dead) return false;
      if (this.dist(b, p) <= range) {
        p.takeDamage(damage, 'melee', opts);
        if (MB.Allies) MB.Allies.damageArea(p.pos, 4.5, damage * 0.55, 'melee');
        MB.Effects.shake(0.4);
        return true;
      }
      return false;
    },

    randomPoint(b, minR, maxR) {
      const angle = Math.random() * Math.PI * 2;
      const radius = MB.Utils.rand(minR || 5, maxR || 18);
      return {
        x: Math.cos(angle) * radius,
        z: Math.sin(angle) * radius
      };
    },

    summon(b, count, type) {
      const limit = b.def.minionLimit || MB.Config.boss.minionLimit;
      const free = Math.max(0, limit - b.minions.length);
      const n = Math.min(count || 2, free);
      const scene = b.scene;
      for (let i = 0; i < n; i += 1) {
        const angle = Math.random() * Math.PI * 2;
        const radius = MB.Utils.rand(3, 7);
        const root = new BABYLON.TransformNode('minion_' + type, scene);
        root.position.set(
          b.root.position.x + Math.sin(angle) * radius,
          0,
          b.root.position.z + Math.cos(angle) * radius
        );
        let hp = 46;
        let speed = 3.4;
        let dmg = 8;
        let kind = 'zombie';
        let color = '#4f8a3d';

        if (type === 'mantis_spawn') {
          kind = 'mantis_spawn';
          hp = 26;
          speed = 4.6;
          dmg = 5;
          color = '#4fa84a';
          MB.Models.box(scene, 'msBody', 0.5, 0.7, 0.9, color, root, 0, 0.9, 0);
          MB.Models.box(scene, 'msHead', 0.45, 0.4, 0.4, '#2f7a3a', root, 0, 1.35, 0.4);
          MB.Models.box(scene, 'msEyeL', 0.1, 0.1, 0.05, '#000000', root, -0.11, 1.4, 0.6,
            { glow: '#ff8a3c' });
          MB.Models.box(scene, 'msEyeR', 0.1, 0.1, 0.05, '#000000', root, 0.11, 1.4, 0.6,
            { glow: '#ff8a3c' });
          MB.Models.box(scene, 'msClawL', 0.12, 0.6, 0.12, '#d8f4ff', root, -0.3, 0.9, 0.5,
            { rot: [0.4, 0, 0] });
          MB.Models.box(scene, 'msClawR', 0.12, 0.6, 0.12, '#d8f4ff', root, 0.3, 0.9, 0.5,
            { rot: [0.4, 0, 0] });
        } else if (type === 'archer') {
          kind = 'archer';
          hp = 40;
          speed = 3.2;
          dmg = 0;
          color = '#d8d2c0';
          MB.Models.box(scene, 'aBody', 0.45, 0.9, 0.3, color, root, 0, 1.0, 0);
          MB.Models.box(scene, 'aHead', 0.42, 0.4, 0.4, color, root, 0, 1.65, 0);
          MB.Models.box(scene, 'aEyeL', 0.08, 0.08, 0.04, '#000000', root, -0.11, 1.68, 0.21, { glow: '#4d8dff' });
          MB.Models.box(scene, 'aEyeR', 0.08, 0.08, 0.04, '#000000', root, 0.11, 1.68, 0.21, { glow: '#4d8dff' });
          MB.Models.box(scene, 'aBow', 0.08, 1.1, 0.08, '#7a5230', root, 0.36, 1.05, 0.1, { rot: [0, 0, 0.2] });
          MB.Models.box(scene, 'aLegL', 0.14, 0.75, 0.14, color, root, -0.13, 0.38, 0);
          MB.Models.box(scene, 'aLegR', 0.14, 0.75, 0.14, color, root, 0.13, 0.38, 0);
        } else if (type === 'creeper') {
          kind = 'creeper';
          hp = 30;
          speed = 4.2;
          dmg = 20;
          color = '#4caf50';
          MB.Models.box(scene, 'cBody', 0.7, 0.95, 0.5, color, root, 0, 0.65, 0);
          MB.Models.box(scene, 'cHead', 0.6, 0.6, 0.6, color, root, 0, 1.4, 0);
          MB.Models.box(scene, 'cEyeL', 0.14, 0.14, 0.04, '#0a0a0a', root, -0.14, 1.44, 0.31);
          MB.Models.box(scene, 'cEyeR', 0.14, 0.14, 0.04, '#0a0a0a', root, 0.14, 1.44, 0.31);
          MB.Models.box(scene, 'cMouth', 0.18, 0.26, 0.04, '#0a0a0a', root, 0, 1.28, 0.31);
          for (let k = 0; k < 4; k += 1) {
            const side = k < 2 ? -1 : 1;
            MB.Models.box(scene, 'cLeg' + k, 0.22, 0.4, 0.22, '#2f7a34', root,
              side * 0.24, 0.2, (k % 2 ? -0.16 : 0.16));
          }
        } else if (type === 'sapling') {
          kind = 'sapling';
          hp = 34;
          speed = 3.6;
          dmg = 7;
          color = '#5a8f3a';
          MB.Models.box(scene, 'spTrunk', 0.42, 0.9, 0.42, '#6b4326', root, 0, 0.55, 0);
          MB.Models.box(scene, 'spHead', 0.85, 0.55, 0.85, color, root, 0, 1.25, 0);
          MB.Models.box(scene, 'spLeafL', 0.5, 0.28, 0.6, '#7aff9a', root, -0.35, 1.1, 0);
          MB.Models.box(scene, 'spLeafR', 0.5, 0.28, 0.6, '#7aff9a', root, 0.35, 1.1, 0);
          MB.Models.box(scene, 'spEyeL', 0.1, 0.1, 0.04, '#071007', root, -0.16, 1.28, 0.44);
          MB.Models.box(scene, 'spEyeR', 0.1, 0.1, 0.04, '#071007', root, 0.16, 1.28, 0.44);
        } else if (type === 'bee') {
          kind = 'bee';
          hp = 25;
          speed = 7;
          dmg = 6;
          color = '#f2b544';
          MB.Models.box(scene, 'bBody', 0.5, 0.45, 0.8, color, root, 0, 1.5, 0);
          MB.Models.box(scene, 'bStripe1', 0.53, 0.46, 0.14, '#1a1a1a', root, 0, 1.5, 0.16);
          MB.Models.box(scene, 'bStripe2', 0.53, 0.46, 0.14, '#1a1a1a', root, 0, 1.5, -0.16);
          MB.Models.box(scene, 'bHead', 0.4, 0.4, 0.4, '#1a1a1a', root, 0, 1.5, 0.5);
          MB.Models.box(scene, 'bSting', 0.1, 0.1, 0.35, '#ffd400', root, 0, 1.5, -0.55, { glow: '#ffd400' });
          MB.Models.box(scene, 'bWingL', 0.5, 0.06, 0.4, '#d8f4ff', root, -0.35, 1.75, 0, { glow: '#8ef0ff' });
          MB.Models.box(scene, 'bWingR', 0.5, 0.06, 0.4, '#d8f4ff', root, 0.35, 1.75, 0, { glow: '#8ef0ff' });
        } else if (type === 'dirt') {
          kind = 'dirt';
          hp = 3;
          speed = 3.0;
          dmg = 3;
          color = '#6b8f3a';
          MB.Models.box(scene, 'dirtBody', 1.5, 1.3, 1.5, '#6a4a2a', root, 0, 0.7, 0);
          MB.Models.box(scene, 'dirtGrass', 1.56, 0.38, 1.56, '#5fa33a', root, 0, 1.42, 0);
          MB.Models.box(scene, 'dirtGrassCap', 1.62, 0.14, 1.62, '#7aff6a', root, 0, 1.64, 0,
            { glow: '#2f6b2a' });
          MB.Models.box(scene, 'dirtEyeL', 0.22, 0.2, 0.06, '#12160c', root, -0.3, 0.92, 0.78);
          MB.Models.box(scene, 'dirtEyeR', 0.22, 0.2, 0.06, '#12160c', root, 0.3, 0.92, 0.78);
          MB.Models.box(scene, 'dirtBrowL', 0.36, 0.12, 0.06, '#3f2a16', root, -0.3, 1.08, 0.79,
            { rot: [0, 0, -0.3] });
          MB.Models.box(scene, 'dirtBrowR', 0.36, 0.12, 0.06, '#3f2a16', root, 0.3, 1.08, 0.79,
            { rot: [0, 0, 0.3] });
          MB.Models.box(scene, 'dirtMouth', 0.55, 0.1, 0.06, '#3f2a16', root, 0, 0.62, 0.78);
        } else if (type === 'bandit') {
          kind = 'bandit';
          hp = 40;
          speed = 3.6;
          dmg = 7;
          color = '#4a4a55';
          MB.Models.box(scene, 'bdBody', 0.55, 0.85, 0.34, color, root, 0, 1.0, 0);
          MB.Models.box(scene, 'bdHead', 0.46, 0.46, 0.46, '#c68b59', root, 0, 1.66, 0);
          MB.Models.box(scene, 'bdBand', 0.48, 0.14, 0.48, '#ff7a3c', root, 0, 1.86, 0);
          MB.Models.box(scene, 'bdEyeL', 0.09, 0.09, 0.05, '#000000', root, -0.11, 1.68, 0.24, { glow: '#ff3b3b' });
          MB.Models.box(scene, 'bdEyeR', 0.09, 0.09, 0.05, '#000000', root, 0.11, 1.68, 0.24, { glow: '#ff3b3b' });
          MB.Models.box(scene, 'bdArmL', 0.16, 0.7, 0.16, color, root, -0.36, 0.95, 0);
          MB.Models.box(scene, 'bdArmR', 0.16, 0.7, 0.16, color, root, 0.36, 0.95, 0);
          MB.Models.box(scene, 'bdLegL', 0.18, 0.72, 0.18, '#2f2f3a', root, -0.14, 0.36, 0);
          MB.Models.box(scene, 'bdLegR', 0.18, 0.72, 0.18, '#2f2f3a', root, 0.14, 0.36, 0);
        } else if (type === 'skeleton_armor') {
          kind = 'skeleton_armor';
          hp = 90;
          speed = 2.6;
          dmg = 14;
          color = '#9aa3ad';
          MB.Models.box(scene, 'saBody', 0.55, 0.85, 0.36, '#8a8d92', root, 0, 1.0, 0);
          MB.Models.box(scene, 'saHead', 0.44, 0.44, 0.44, '#d8d2c0', root, 0, 1.62, 0);
          MB.Models.box(scene, 'saEyeL', 0.1, 0.1, 0.05, '#000000', root, -0.11, 1.66, 0.23, { glow: '#ff3b3b' });
          MB.Models.box(scene, 'saEyeR', 0.1, 0.1, 0.05, '#000000', root, 0.11, 1.66, 0.23, { glow: '#ff3b3b' });
          MB.Models.box(scene, 'saPlate', 0.62, 0.35, 0.42, '#b7c2d0', root, 0, 1.16, 0);
          MB.Models.box(scene, 'saArmL', 0.16, 0.7, 0.16, '#8a8d92', root, -0.38, 0.95, 0);
          MB.Models.box(scene, 'saArmR', 0.16, 0.7, 0.16, '#8a8d92', root, 0.38, 0.95, 0);
          MB.Models.box(scene, 'saSword', 0.1, 1.05, 0.1, '#c8d2e0', root, 0.52, 1.0, 0.12, { rot: [0, 0, 0.2] });
          MB.Models.box(scene, 'saLegL', 0.18, 0.72, 0.18, '#7a828c', root, -0.16, 0.36, 0);
          MB.Models.box(scene, 'saLegR', 0.18, 0.72, 0.18, '#7a828c', root, 0.16, 0.36, 0);
        } else if (type === 'wither_skeleton') {
          kind = 'wither_skeleton';
          hp = 60;
          speed = 2.8;
          dmg = 0;
          color = '#2b2b2b';
          MB.Models.box(scene, 'wsBody', 0.5, 0.85, 0.32, '#2b2b2b', root, 0, 1.0, 0);
          MB.Models.box(scene, 'wsHead', 0.44, 0.44, 0.44, '#3a3a3a', root, 0, 1.62, 0);
          MB.Models.box(scene, 'wsEyeL', 0.1, 0.1, 0.05, '#000000', root, -0.11, 1.66, 0.23, { glow: '#b06cff' });
          MB.Models.box(scene, 'wsEyeR', 0.1, 0.1, 0.05, '#000000', root, 0.11, 1.66, 0.23, { glow: '#b06cff' });
          MB.Models.box(scene, 'wsRib1', 0.44, 0.1, 0.36, '#4a4a4a', root, 0, 0.9, 0);
          MB.Models.box(scene, 'wsRib2', 0.44, 0.1, 0.36, '#4a4a4a', root, 0, 1.06, 0);
          MB.Models.box(scene, 'wsBow', 0.08, 1.15, 0.08, '#2a1a10', root, 0.34, 1.05, 0.1, { rot: [0, 0, 0.2] });
          MB.Models.box(scene, 'wsLegL', 0.16, 0.72, 0.16, '#252525', root, -0.14, 0.36, 0);
          MB.Models.box(scene, 'wsLegR', 0.16, 0.72, 0.16, '#252525', root, 0.14, 0.36, 0);
        } else if (type === 'keeper_clone') {
          kind = 'keeper_clone';
          hp = 55;
          speed = 3.8;
          dmg = 12;
          color = '#c9a227';
          MB.Models.box(scene, 'kcBody', 0.6, 1.0, 0.4, color, root, 0, 1.05, 0);
          MB.Models.box(scene, 'kcHead', 0.48, 0.48, 0.48, '#e0b84a', root, 0, 1.78, 0);
          MB.Models.box(scene, 'kcEyeL', 0.1, 0.1, 0.05, '#ffd400', root, -0.12, 1.82, 0.25,
            { glow: '#ffd400' });
          MB.Models.box(scene, 'kcEyeR', 0.1, 0.1, 0.05, '#ffd400', root, 0.12, 1.82, 0.25,
            { glow: '#ffd400' });
          MB.Models.box(scene, 'kcTie', 0.14, 0.55, 0.06, '#14100a', root, 0, 1.2, 0.23);
          MB.Models.box(scene, 'kcSafe', 0.32, 0.32, 0.08, '#ffd400', root, 0, 1.05, 0.24,
            { glow: '#8a5f10' });
          MB.Models.box(scene, 'kcArmL', 0.16, 0.75, 0.16, color, root, -0.4, 1.0, 0);
          MB.Models.box(scene, 'kcArmR', 0.16, 0.75, 0.16, color, root, 0.4, 1.0, 0);
          MB.Models.box(scene, 'kcLegL', 0.2, 0.75, 0.2, '#2a1e08', root, -0.16, 0.38, 0);
          MB.Models.box(scene, 'kcLegR', 0.2, 0.75, 0.2, '#2a1e08', root, 0.16, 0.38, 0);
        } else if (type === 'enderman') {
          kind = 'enderman';
          hp = 70;
          speed = 4.6;
          dmg = 15;
          color = '#150f22';
          MB.Models.box(scene, 'eBody', 0.5, 1.35, 0.34, '#150f22', root, 0, 1.3, 0);
          MB.Models.box(scene, 'eHead', 0.52, 0.5, 0.5, '#0d0916', root, 0, 2.2, 0);
          MB.Models.box(scene, 'eEyeL', 0.16, 0.09, 0.05, '#000000', root, -0.13, 2.25, 0.26, { glow: '#c9a7ff' });
          MB.Models.box(scene, 'eEyeR', 0.16, 0.09, 0.05, '#000000', root, 0.13, 2.25, 0.26, { glow: '#c9a7ff' });
          MB.Models.box(scene, 'eArmL', 0.13, 1.25, 0.13, '#150f22', root, -0.34, 1.2, 0);
          MB.Models.box(scene, 'eArmR', 0.13, 1.25, 0.13, '#150f22', root, 0.34, 1.2, 0);
          MB.Models.box(scene, 'eLegL', 0.16, 1.2, 0.16, '#0f0a18', root, -0.14, 0.6, 0);
          MB.Models.box(scene, 'eLegR', 0.16, 1.2, 0.16, '#0f0a18', root, 0.14, 0.6, 0);
        } else {
          MB.Models.box(scene, 'mBody', 0.55, 0.75, 0.4, color, root, 0, 0.85, 0);
          MB.Models.box(scene, 'mHead', 0.45, 0.45, 0.45, color, root, 0, 1.4, 0.1);
          MB.Models.box(scene, 'mEyeL', 0.1, 0.1, 0.05, '#000000', root, -0.12, 1.45, 0.33, { glow: '#ff3b3b' });
          MB.Models.box(scene, 'mEyeR', 0.1, 0.1, 0.05, '#000000', root, 0.12, 1.45, 0.33, { glow: '#ff3b3b' });
          MB.Models.box(scene, 'mArmL', 0.16, 0.7, 0.16, color, root, -0.36, 0.9, 0);
          MB.Models.box(scene, 'mArmR', 0.16, 0.7, 0.16, color, root, 0.36, 0.9, 0);
          MB.Models.box(scene, 'mLegL', 0.2, 0.75, 0.2, '#2d3f6b', root, -0.15, 0.38, 0);
          MB.Models.box(scene, 'mLegR', 0.2, 0.75, 0.2, '#2d3f6b', root, 0.15, 0.38, 0);
        }

        b.minions.push({
          root: root,
          kind: kind,
          hp: hp,
          speed: speed,
          dmg: dmg,
          cd: kind === 'archer' ? 1.2 + Math.random() : 0.8 + Math.random() * 0.8,
          t: 0,
          armed: false,
          radius: 0.45,
          flying: kind === 'bee',
          hits: kind === 'dirt' ? 3 : (kind === 'mantis_spawn' ? 5 : null),
          dead: false
        });
        MB.Effects.spark(root.position, color, 6, 3);
      }
      return n;
    },

    addCrystals(b, count, opts) {
      const o = opts || {};
      const total = count || 3;
      const radius = o.radius || 15;
      for (let i = 0; i < total; i += 1) {
        const angle = (i / total) * Math.PI * 2 + 0.4;
        const root = o.kind === 'ender'
          ? MB.Models.enderCrystal(b.scene)
          : MB.Models.crystal(b.scene);
        root.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
        b.crystals.push({ root: root, hp: 55, alive: true, kind: o.kind || 'crystal' });
        MB.Effects.spark(new BABYLON.Vector3(root.position.x, 1.6, root.position.z), '#b06cff', 6, 3);
      }
    }
  }
};
