/* ============================================================================
   classes.js — постоянные классы героя.
   Класс открывается один раз по накопительному прогрессу профиля и даёт
   пассивный бонус навсегда. Прогресс живёт в profile.progress.
   ========================================================================== */
window.MB = window.MB || {};

MB.Classes = {
  // «Повалитель»: полсердца (5 HP при 100 HP) за 11 секунд.
  REGEN_HP: 5,
  REGEN_SECONDS: 11,

  LIST: [
    {
      id: 'novice', name: 'Новичок', icon: '🌱', color: '#3ddc84',
      effect: 'Урон ×1.5 навсегда',
      condition: 'Победи двух начальных боссов',
      hint: 'Огненный дракон и Левиафан',
      unlock: { type: 'bosses', ids: ['fire_dragon', 'leviathan'] },
      effects: { damageMul: 1.5 }
    },
    {
      id: 'hunter', name: 'Охотник', icon: '🔫', color: '#ff9a3c',
      effect: 'Обрез вместо лука',
      condition: 'Пройди половину 1 этажа',
      hint: '5 боссов из 10',
      unlock: { type: 'floorProgress', floor: 1, need: 5 },
      effects: { bowMode: 'shotgun' }
    },
    {
      id: 'eagle', name: 'Орёл', icon: '🦅', color: '#b06cff',
      effect: 'Урон ×2 · видит босса в фиолетовом тумане и чернилах',
      condition: 'Пройди режим наблюдателя',
      hint: '3 этаж → РЕЖИМ НАБЛЮДАТЕЛЯ',
      unlock: { type: 'observerDone' },
      effects: { damageMul: 2, trueSight: true }
    },
    {
      id: 'instigator', name: 'Зачинщик', icon: '💥', color: '#ff7a3c',
      effect: 'Рывок ×2 навсегда',
      condition: 'Пройди 1 этаж полностью',
      hint: '10 боссов первого этажа',
      unlock: { type: 'floorCleared', floor: 1 },
      effects: { dashMul: 2 }
    },
    {
      id: 'keeper_hunter', name: 'Охотник за хранителем', icon: '🗝', color: '#ffd400',
      effect: 'Урон ×2 навсегда',
      condition: 'Победи Хранителя арены',
      hint: 'Секретный босс первого этажа',
      unlock: { type: 'bosses', ids: ['contract_keeper'] },
      effects: { damageMul: 2 }
    },
    {
      id: 'chin', name: 'Чин', icon: '🏹', color: '#8ef0a1',
      effect: '+2 стрелы навсегда',
      condition: 'Пройди 2 этаж полностью',
      hint: '4 босса этажа Карла',
      unlock: { type: 'floorCleared', floor: 2 },
      effects: { extraArrows: 2 }
    },
    {
      id: 'general', name: 'Генерал', icon: '🎖', color: '#4dc9ff',
      effect: '1 мифический бокс: любая вещь этой редкости',
      condition: 'Пройди 3 этаж полностью',
      hint: '5 титанов',
      unlock: { type: 'floorCleared', floor: 3 },
      effects: { mythicBox: true }
    },
    {
      id: 'legend', name: 'Легенда', icon: '👑', color: '#ffd400',
      effect: 'Урон ×2.5 · рывок ×3 · +15% уклонения',
      condition: 'Пройди 4 этаж полностью',
      hint: '6 исполинов',
      unlock: { type: 'floorCleared', floor: 4 },
      effects: { damageMul: 2.5, dashMul: 3, dodge: 0.15 }
    },
    {
      id: 'toppler', name: 'Повалитель', icon: '💀', color: '#b06cff',
      effect: 'Регенерация: полсердца за 11 секунд',
      condition: 'Победи всех боссов',
      hint: '25 боссов',
      unlock: { type: 'allBosses' },
      effects: { regen: true }
    },
    {
      id: 'veteran', name: 'Ветеран', icon: '⚙', color: '#9fb4c8',
      effect: 'Миниган: очередь при зажатой кнопке, 3 урона за патрон',
      condition: 'Пройди режим ветерана',
      hint: '4 этаж → РЕЖИМ ВЕТЕРАНА',
      unlock: { type: 'veteranCleared' },
      effects: { bowMode: 'minigun' }
    },
    {
      id: 'worn_samurai', name: 'Ветхий самурай', icon: '⚔', color: '#ffffff',
      effect: 'Ветхий фламберг · рывок ×2 · урон ×2 · +2 стрелы',
      condition: 'Пройди наблюдателя и ветерана, убей всех боссов',
      hint: 'Наблюдатель + ветеран + 25 боссов',
      unlock: { type: 'composite', need: ['observerDone', 'veteranCleared', 'allBosses'] },
      effects: { swordId: 'ancient_flamberge', dashMul: 2, damageMul: 2, extraArrows: 2 }
    },
    {
      id: 'stubborn', name: 'Упорный', icon: '🛡', color: '#8ef0ff',
      effect: '+10% к уклонению',
      condition: 'Победи любого босса безупречно',
      hint: 'Без единого удара по тебе',
      unlock: { type: 'flawlessKill' },
      effects: { dodge: 0.1 }
    }
  ],

  emptyProgress() {
    return {
      kills: {},
      flawless: {},
      floors: [],
      observer: {},
      observerDone: false,
      veteranCleared: false,
      classes: [],
      equippedClass: null,
      classUnequipped: false,
      mythicBoxUsed: false
    };
  },

  def(id) {
    for (let i = 0; i < this.LIST.length; i += 1) {
      if (this.LIST[i].id === id) return this.LIST[i];
    }
    return null;
  },

  // Приводит profile.progress к безопасному виду (старые сохранения тоже).
  ensureProfile(profile) {
    if (!profile) return profile;
    let p = profile.progress;
    if (!p || typeof p !== 'object') p = profile.progress = {};
    if (!p.kills || typeof p.kills !== 'object') p.kills = {};
    if (!p.flawless || typeof p.flawless !== 'object') p.flawless = {};
    if (!Array.isArray(p.floors)) p.floors = [];
    if (!p.observer || typeof p.observer !== 'object') p.observer = {};
    p.observerDone = !!p.observerDone;
    p.veteranCleared = !!p.veteranCleared;
    if (!Array.isArray(p.classes)) p.classes = [];
    const clean = [];
    p.classes.forEach(function (id) {
      if (!MB.Classes.def(id)) return;
      if (clean.indexOf(id) >= 0) return;
      clean.push(id);
    });
    p.classes = clean;
    // Старые сохранения: класс был «автоматическим» — надеваем последний открытый.
    if (p.equippedClass === undefined) {
      p.equippedClass = clean.length ? clean[clean.length - 1] : null;
    }
    if (p.equippedClass && clean.indexOf(p.equippedClass) < 0) p.equippedClass = null;
    p.classUnequipped = !!p.classUnequipped;
    p.mythicBoxUsed = !!p.mythicBoxUsed;
    return profile;
  },

  progressOf(profile) {
    this.ensureProfile(profile);
    return profile.progress;
  },

  has(profile, id) {
    const p = this.progressOf(profile);
    return p.classes.indexOf(id) >= 0;
  },

  // Надетый класс (ровно один) или null.
  equipped(profile) {
    const p = this.progressOf(profile);
    return p.equippedClass ? this.def(p.equippedClass) : null;
  },

  // Надеть/снять класс. Повторный клик по надетому классу снимает его.
  equip(profile, id) {
    if (!profile) return { ok: false, reason: 'profile' };
    const p = this.progressOf(profile);
    if (!id) {
      p.equippedClass = null;
      p.classUnequipped = true;
      return { ok: true, equipped: null, removed: true };
    }
    if (p.classes.indexOf(id) < 0) {
      return { ok: false, reason: 'locked', equipped: p.equippedClass || null };
    }
    if (p.equippedClass === id) {
      p.equippedClass = null;
      p.classUnequipped = true;
      return { ok: true, equipped: null, removed: true };
    }
    p.equippedClass = id;
    p.classUnequipped = false;
    return { ok: true, equipped: id };
  },

  activeList(profile) {
    const def = this.equipped(profile);
    return def ? [def] : [];
  },

  // ---------- Условия ----------
  floorKilled(p, floor) {
    const ids = (MB.Rules && MB.Rules.floorIds) ? MB.Rules.floorIds(floor) : [];
    let done = 0;
    ids.forEach(function (id) {
      if ((parseInt(p.kills[id], 10) || 0) > 0) done += 1;
    });
    return { done: done, total: ids.length };
  },

  allBossKilled(p) {
    const ids = (MB.Rules && MB.Rules.allIds) ? MB.Rules.allIds() : [];
    let done = 0;
    ids.forEach(function (id) {
      if ((parseInt(p.kills[id], 10) || 0) > 0) done += 1;
    });
    return { done: done, total: ids.length };
  },

  observerSeen(p) {
    const ids = Object.keys(MB.Data.spectator || {});
    let done = 0;
    ids.forEach(function (id) {
      if (p.observer[id]) done += 1;
    });
    return { done: done, total: ids.length };
  },

  flagOf(p, key) {
    if (key === 'observerDone') return !!p.observerDone;
    if (key === 'veteranCleared') return !!p.veteranCleared;
    if (key === 'allBosses') {
      const stat = this.allBossKilled(p);
      return stat.total > 0 && stat.done >= stat.total;
    }
    if (key === 'flawlessKill') return Object.keys(p.flawless).length > 0;
    return false;
  },

  unlockedBy(profile, def) {
    const p = this.progressOf(profile);
    const u = def.unlock || {};
    if (u.type === 'bosses') {
      const ids = u.ids || [];
      for (let i = 0; i < ids.length; i += 1) {
        if ((parseInt(p.kills[ids[i]], 10) || 0) <= 0) return false;
      }
      return ids.length > 0;
    }
    if (u.type === 'floorProgress') {
      const stat = this.floorKilled(p, u.floor || 1);
      return stat.done >= (u.need || stat.total);
    }
    if (u.type === 'floorCleared') return p.floors.indexOf(u.floor) >= 0;
    if (u.type === 'observerDone') return !!p.observerDone;
    if (u.type === 'veteranCleared') return !!p.veteranCleared;
    if (u.type === 'allBosses') {
      const stat = this.allBossKilled(p);
      return stat.total > 0 && stat.done >= stat.total;
    }
    if (u.type === 'flawlessKill') return Object.keys(p.flawless).length > 0;
    if (u.type === 'composite') {
      const need = u.need || [];
      for (let i = 0; i < need.length; i += 1) {
        if (!this.flagOf(p, need[i])) return false;
      }
      return need.length > 0;
    }
    return false;
  },

  progressText(profile, def) {
    const p = this.progressOf(profile);
    const u = def.unlock || {};
    if (u.type === 'bosses') {
      const ids = u.ids || [];
      let done = 0;
      ids.forEach(function (id) {
        if ((parseInt(p.kills[id], 10) || 0) > 0) done += 1;
      });
      return done + ' / ' + ids.length;
    }
    if (u.type === 'floorProgress') {
      const stat = this.floorKilled(p, u.floor || 1);
      return stat.done + ' / ' + (u.need || stat.total);
    }
    if (u.type === 'floorCleared') {
      return p.floors.indexOf(u.floor) >= 0 ? 'этаж пройден' : 'этаж не пройден';
    }
    if (u.type === 'observerDone') {
      const stat = this.observerSeen(p);
      return 'просмотрено ' + stat.done + ' / ' + stat.total;
    }
    if (u.type === 'veteranCleared') {
      return p.veteranCleared ? 'режим пройден' : 'режим не пройден';
    }
    if (u.type === 'allBosses') {
      const stat = this.allBossKilled(p);
      return stat.done + ' / ' + stat.total;
    }
    if (u.type === 'flawlessKill') {
      const done = Object.keys(p.flawless).length;
      return done > 0 ? 'безупречных боёв: ' + done : 'пока нет';
    }
    if (u.type === 'composite') {
      const self = this;
      return (u.need || []).map(function (key) {
        if (key === 'observerDone') {
          const stat = self.observerSeen(p);
          return 'наблюдатель ' + stat.done + '/' + stat.total;
        }
        if (key === 'veteranCleared') return p.veteranCleared ? 'ветеран ✓' : 'ветеран ✗';
        if (key === 'allBosses') {
          const stat = self.allBossKilled(p);
          return 'боссы ' + stat.done + '/' + stat.total;
        }
        return key;
      }).join(' · ');
    }
    return '';
  },

  // ---------- Запись событий ----------
  recordBoss(profile, data) {
    const p = this.progressOf(profile);
    const d = data || {};
    if (!d.bossId) return p;
    p.kills[d.bossId] = (parseInt(p.kills[d.bossId], 10) || 0) + 1;
    if (d.flawless) p.flawless[d.bossId] = true;
    const floor = parseInt(d.floor, 10) || 0;
    if (d.floorCleared && floor && p.floors.indexOf(floor) < 0) p.floors.push(floor);
    return p;
  },

  markObserver(profile, bossId) {
    const p = this.progressOf(profile);
    const wasDone = !!p.observerDone;
    if (bossId) p.observer[bossId] = true;
    const stat = this.observerSeen(p);
    p.observerDone = stat.total > 0 && stat.done >= stat.total;
    return { done: p.observerDone, isNew: p.observerDone && !wasDone };
  },

  markVeteranCleared(profile) {
    const p = this.progressOf(profile);
    const isNew = !p.veteranCleared;
    p.veteranCleared = true;
    return isNew;
  },

  // ---------- Выдача классов ----------
  grantMythicBox(profile, p) {
    if (!p || p.mythicBoxUsed) return null;
    if (!MB.Items || !MB.Items.catalog) return null;
    const pool = [];
    Object.keys(MB.Items.catalog).forEach(function (id) {
      const item = MB.Items.catalog[id];
      if (item && item.rarity === 'mythic') pool.push(item);
    });
    if (!pool.length) return null;
    const item = pool[Math.floor(Math.random() * pool.length)];
    p.mythicBoxUsed = true;
    const granted = MB.Items.grant(profile, item, false);
    if (MB.UI && MB.UI.toast) {
      MB.UI.toast('МИФИЧЕСКИЙ БОКС: ' + item.name.toUpperCase() +
        (granted && granted.duplicate ? ' · ПОВТОРКА' : ''), 'good');
    }
    return granted;
  },

  grant(profile, def) {
    const p = this.progressOf(profile);
    const eff = def.effects || {};
    if (eff.mythicBox) this.grantMythicBox(profile, p);
    if (eff.swordId && MB.Items) {
      const item = MB.Items.byId(eff.swordId);
      if (item) MB.Items.grant(profile, item, false);
    }
  },

  // Проверяет все условия, выдаёт новые классы. Возвращает список новых.
  check(profile) {
    if (!profile) return [];
    const p = this.progressOf(profile);
    const out = [];
    this.LIST.forEach((def) => {
      if (p.classes.indexOf(def.id) >= 0) return;
      if (!this.unlockedBy(profile, def)) return;
      p.classes.push(def.id);
      if (!p.equippedClass && !p.classUnequipped) p.equippedClass = def.id;
      this.grant(profile, def);
      out.push(def);
    });
    if (out.length && MB.UI && MB.UI.toast) {
      out.forEach(function (def) {
        MB.UI.toast('НОВЫЙ КЛАСС: ' + def.name.toUpperCase() + ' · ' + def.effect, 'good');
      });
    }
    return out;
  },

  // ---------- Суммарные бонусы ----------
  // Работает ровно один класс — тот, что надет.
  effects(profile) {
    const p = this.progressOf(profile);
    const out = {
      damageMul: 1, dashMul: 1, extraArrows: 0, dodge: 0,
      regen: 0, bowMode: null, trueSight: false, swordId: null,
      classes: p.equippedClass ? [p.equippedClass] : [],
      classId: p.equippedClass || null
    };
    const def = p.equippedClass ? this.def(p.equippedClass) : null;
    if (!def) return out;
    const e = def.effects || {};
    if (e.damageMul) out.damageMul *= e.damageMul;
    if (e.dashMul) out.dashMul = Math.max(out.dashMul, e.dashMul);
    if (e.extraArrows) out.extraArrows += e.extraArrows;
    if (e.dodge) out.dodge += e.dodge;
    if (e.regen) out.regen = MB.Classes.REGEN_HP / MB.Classes.REGEN_SECONDS;
    if (e.bowMode) out.bowMode = e.bowMode;
    if (e.trueSight) out.trueSight = true;
    if (e.swordId) out.swordId = e.swordId;
    out.dodge = Math.min(0.75, out.dodge);
    return out;
  },

  // Переносит бонусы в игрока. Админские настройки применяются после.
  applyToPlayer(player, profile) {
    if (!player) return null;
    const eff = this.effects(profile);
    player.classDamageMul = eff.damageMul;
    player.dashMul = eff.dashMul;
    player.extraArrows = eff.extraArrows;
    player.classDodge = eff.dodge;
    player.regenRate = eff.regen;
    player.bowMode = eff.bowMode;
    player.trueSight = eff.trueSight;
    player.classSwordId = eff.swordId;
    if (eff.swordId && MB.Items) {
      const item = MB.Items.byId(eff.swordId);
      if (item && (!player.swordItem || (player.swordItem.damage || 0) < (item.damage || 0))) {
        player.swordItem = item;
        if (player.hand && player.hand.setSwordItem) player.hand.setSwordItem(item);
        if (MB.UI && MB.UI.setGear) {
          MB.UI.setGear(item, player.armorItem, player.quiverItem, player.robotItem);
        }
      }
    }
    if (MB.UI && MB.UI.setClassChip) MB.UI.setClassChip(eff.classes);
    return eff;
  }
};





