/* ============================================================================
   secrets.js — пасхалки: звезда Terraria, сундук Dead Cells, скамейка Hollow Knight.
   ========================================================================== */
window.MB = window.MB || {};

MB.Secrets = {
  LIST: [
    {
      id: 'star', icon: '⭐', name: 'ПАДАЮЩАЯ ЗВЕЗДА',
      hint: 'Раз в день упади в хаб и забери звезду.',
      source: 'TERRARIA'
    },
    {
      id: 'chest', icon: '🧰', name: 'ПРОКЛЯТЫЙ СУНДУК',
      hint: 'Деньги вперёд, но следующий босс бьёт больнее.',
      source: 'DEAD CELLS'
    },
    {
      id: 'bench', icon: '🪑', name: 'СКАМЕЙКА',
      hint: 'Отдохни один раз за забег: лечение и зелье.',
      source: 'HOLLOW KNIGHT'
    }
  ],

  def(id) {
    return this.LIST.filter(function (item) { return item.id === id; })[0] || null;
  },

  ensureProfile(profile) {
    const target = profile || (MB.Game && MB.Game.profile);
    if (!target) return null;
    if (!target.secrets || typeof target.secrets !== 'object') target.secrets = {};
    if (!Array.isArray(target.secrets.found)) target.secrets.found = [];
    if (typeof target.secrets.starDay !== 'string') target.secrets.starDay = '';
    return target;
  },

  ensureRun(run) {
    const target = run || (MB.Game && MB.Game.run);
    if (!target) return null;
    if (!target.secrets || typeof target.secrets !== 'object') {
      target.secrets = { chest: false, bench: false };
    }
    return target;
  },

  found(profile, id) {
    const target = this.ensureProfile(profile);
    return !!(target && target.secrets.found.indexOf(id) >= 0);
  },

  markFound(profile, id) {
    const target = this.ensureProfile(profile);
    if (!target || !id) return;
    if (target.secrets.found.indexOf(id) < 0) target.secrets.found.push(id);
  },

  available(id, run, profile) {
    const targetProfile = this.ensureProfile(profile);
    const targetRun = this.ensureRun(run);
    if (!targetProfile) return false;
    if (id === 'star') {
      return targetProfile.secrets.starDay !== MB.Utils.todayKey();
    }
    if (id === 'chest') return !!(targetRun && !targetRun.secrets.chest);
    if (id === 'bench') return !!(targetRun && !targetRun.secrets.bench);
    return false;
  },

  prompt(id, can) {
    if (id === 'star') {
      return can ? 'E — ПОДОБРАТЬ ЗВЕЗДУ' : 'ЗВЕЗДА УЖЕ УПАЛА СЕГОДНЯ';
    }
    if (id === 'chest') {
      return can ? 'E — ОТКРЫТЬ ПРОКЛЯТЫЙ СУНДУК' : 'СУНДУК ПУСТ';
    }
    if (id === 'bench') {
      return can ? 'E — ОТДОХНУТЬ НА СКАМЕЙКЕ' : 'СКАМЕЙКА УЖЕ ИСПОЛЬЗОВАНА';
    }
    return '';
  },

  damageMul() {
    const run = MB.Game && MB.Game.run;
    return run && run.curse && run.curse.mul ? run.curse.mul : 1;
  },

  clearCurse(run) {
    const target = run || (MB.Game && MB.Game.run);
    if (target) target.curse = null;
  },

  interact(id, game) {
    const host = game || MB.Game;
    if (!host) return null;
    const profile = this.ensureProfile(host.profile);
    const run = this.ensureRun(host.run);
    if (!profile || !run) return null;
    if (!this.available(id, run, profile)) return { ok: false, reason: 'used' };

    if (id === 'star') {
      profile.secrets.starDay = MB.Utils.todayKey();
      if (MB.Player) {
        MB.Player.potions = Math.min(MB.Config.player.potion.count,
          (MB.Player.potions || 0) + 1);
      }
      run.money = Math.max(0, (Number(run.money) || 0) + 10000);
      if (MB.UI) {
        MB.UI.setMoney(run.money, false);
        MB.UI.toast('ЗВЕЗДА УПАЛА… +$10 000 И +1 ЗЕЛЬЕ', 'good');
      }
      if (MB.Effects && MB.Player) {
        MB.Effects.spark(MB.Player.pos.add(new BABYLON.Vector3(0, 1, 0)),
          '#ffd400', 18, 6);
      }
    } else if (id === 'chest') {
      run.secrets.chest = true;
      run.money = Math.max(0, (Number(run.money) || 0) + 25000);
      run.curse = { mul: 1.5, bossId: host.currentBossId || null };
      if (MB.UI) {
        MB.UI.setMoney(run.money, false);
        MB.UI.toast('ПРОКЛЯТЫЙ СУНДУК: +$25 000 · СЛЕДУЮЩИЙ БОСС БЬЁТ ×1.5', 'warn');
      }
      if (MB.Effects && MB.Player) MB.Effects.burst(MB.Player.pos, '#e8262a', 2);
    } else if (id === 'bench') {
      run.secrets.bench = true;
      if (MB.Player) {
        MB.Player.hp = MB.Player.maxHp;
        MB.Player.potions = Math.min(MB.Config.player.potion.count,
          (MB.Player.potions || 0) + 1);
        MB.Player.invulnT = Math.max(MB.Player.invulnT || 0, 0.8);
      }
      if (MB.UI) {
        MB.UI.toast('ОТДОХНИ, СТРАННИК · ЗДОРОВЬЕ И ЗЕЛЬЕ ВОССТАНОВЛЕНЫ', 'good');
      }
    } else {
      return { ok: false, reason: 'id' };
    }

    this.markFound(profile, id);
    if (host.persistProfile) host.persistProfile();
    if (MB.Audio && MB.Audio.sfx) MB.Audio.sfx(id === 'bench' ? 'portal' : 'cash');
    this.renderMenu();
    return { ok: true, secret: id };
  },

  init() {
    this.ensureProfile();
    this.ensureRun();
    this.renderMenu();
  },

  renderMenu() {
    const box = document.getElementById('menu-secrets');
    if (!box) return;
    const profile = this.ensureProfile();
    box.textContent = '';
    const self = this;
    this.LIST.forEach(function (def) {
      const found = self.found(profile, def.id);
      const card = document.createElement('div');
      card.className = 'secret-card' + (found ? ' is-found' : '');

      const icon = document.createElement('span');
      icon.className = 'secret-icon';
      icon.textContent = def.icon;
      const info = document.createElement('div');
      info.className = 'secret-info';
      const name = document.createElement('b');
      name.textContent = def.name;
      const hint = document.createElement('small');
      hint.textContent = found ? 'НАЙДЕНО · ' + def.source : def.hint;
      const source = document.createElement('em');
      source.textContent = def.source;
      info.appendChild(name);
      info.appendChild(hint);
      info.appendChild(source);
      card.appendChild(icon);
      card.appendChild(info);
      box.appendChild(card);
    });
    const status = document.getElementById('secrets-status');
    if (status) {
      const total = this.LIST.length;
      const count = profile ? profile.secrets.found.length : 0;
      status.textContent = 'НАЙДЕНО ' + Math.min(total, count) + ' / ' + total;
    }
  }
};
