/* ============================================================================
   properties.js — покупки Биста: машина, остров, особняк и приют для собак.
   ========================================================================== */
window.MB = window.MB || {};

MB.Properties = {
  INCOME: 100000,
  INCOME_MS: 30 * 60 * 1000,
  LIST: [
    {
      id: 'lamborghini', name: 'ЛАМБОРГИНИ', icon: '🏎', cost: 500000,
      effect: '+10% СКОРОСТИ ИГРОКА',
      desc: 'Гиперкар Биста. Работает в бою и в хабе.'
    },
    {
      id: 'island', name: 'ОСТРОВ БИСТА', icon: '🏝', cost: 800000,
      effect: '$100 000 КАЖДЫЕ 30 МИНУТ',
      desc: 'Пассивный доход, начисляется автоматически.'
    },
    {
      id: 'mansion', name: 'ОСОБНЯК БИСТА', icon: '🏰', cost: 400000,
      effect: 'ЭЛИТНЫЕ КЕЙСЫ',
      desc: 'Открывает доступ к девяти элитным кейсам с артефактами.'
    },
    {
      id: 'dog_shelter', name: 'ПРИЮТ ДЛЯ СОБАК «БИСТ»', icon: '🐕', cost: 200000,
      effect: '+15% УРОНА · СОБАКА-НАПАРНИК',
      desc: 'Золотистый ретривер бегает по арене и приносит бонусы.'
    }
  ],
  timer: 0,
  dog: null,
  dogT: 0,
  fetchT: 18,
  fetchTarget: null,
  bone: null,

  def(id) {
    return this.LIST.filter(function (item) { return item.id === id; })[0] || null;
  },

  ensureProfile(profile) {
    const target = profile || (MB.Game && MB.Game.profile);
    if (!target) return null;
    if (!target.properties || typeof target.properties !== 'object') target.properties = {};
    this.LIST.forEach(function (item) {
      target.properties[item.id] = target.properties[item.id] === true;
    });
    const last = Number(target.islandLast);
    target.islandLast = isFinite(last) && last > 0 ? last : 0;
    return target;
  },

  owned(profile, id) {
    const target = this.ensureProfile(profile);
    return !!(target && target.properties[id]);
  },

  speedMul(profile) {
    return this.owned(profile, 'lamborghini') ? 1.1 : 1;
  },

  damageMul(profile) {
    return this.owned(profile, 'dog_shelter') ? 1.15 : 1;
  },

  applyToPlayer(player, profile) {
    const unit = player || MB.Player;
    if (!unit) return;
    unit.propertySpeedMul = this.speedMul(profile || (MB.Game && MB.Game.profile));
    unit.propertyDamageMul = this.damageMul(profile || (MB.Game && MB.Game.profile));
  },

  buy(profile, id) {
    const target = this.ensureProfile(profile);
    const def = this.def(id);
    if (!target || !def) return { ok: false, reason: 'item' };
    if (this.owned(target, id)) return { ok: false, reason: 'owned' };
    const wallet = Math.max(0, Number(target.wallet) || 0);
    if (wallet < def.cost) {
      if (MB.UI && MB.UI.toast) {
        MB.UI.toast('НЕ ХВАТАЕТ ' + MB.Utils.formatMoney(def.cost - wallet), 'warn');
      }
      return { ok: false, reason: 'money', missing: def.cost - wallet };
    }
    target.wallet = wallet - def.cost;
    target.spent = Math.max(0, parseInt(target.spent, 10) || 0) + def.cost;
    target.properties[id] = true;
    if (id === 'island') target.islandLast = Date.now();
    if (MB.Game && MB.Game.persistProfile) MB.Game.persistProfile();
    this.applyToPlayer(MB.Player, target);
    if (MB.Game && MB.Game.profile === target && MB.UI && MB.UI.setProfile) {
      MB.UI.setProfile(target);
    }
    this.render();
    if (MB.UI && MB.UI.toast) {
      MB.UI.toast(def.name + ' КУПЛЕНО · ' + def.effect, 'good');
    }
    if (MB.Audio && MB.Audio.sfx) MB.Audio.sfx('cash');
    return { ok: true, property: def, wallet: target.wallet };
  },

  islandRemaining(profile) {
    const target = this.ensureProfile(profile);
    if (!target || !this.owned(target, 'island') || !target.islandLast) return 0;
    const elapsed = Date.now() - target.islandLast;
    return Math.max(0, this.INCOME_MS - (elapsed % this.INCOME_MS));
  },

  // Начисляем доход за все прошедшие 30-минутные отрезки.
  collectIsland(profile, silent) {
    const target = this.ensureProfile(profile);
    if (!target || !this.owned(target, 'island')) return 0;
    if (!target.islandLast) {
      target.islandLast = Date.now();
      if (MB.Game && MB.Game.persistProfile) MB.Game.persistProfile();
      return 0;
    }
    const periods = Math.floor((Date.now() - target.islandLast) / this.INCOME_MS);
    if (periods <= 0) return 0;
    const amount = periods * this.INCOME;
    target.islandLast += periods * this.INCOME_MS;
    if (MB.Game && MB.Game.addWallet) MB.Game.addWallet(amount);
    else target.wallet += amount;
    if (MB.Game && MB.Game.persistProfile) MB.Game.persistProfile();
    if (!silent && MB.UI && MB.UI.toast) {
      MB.UI.toast('ОСТРОВ БИСТА: +' + MB.Utils.formatMoney(amount), 'good');
    }
    if (!silent && MB.Audio && MB.Audio.sfx) MB.Audio.sfx('cash');
    return amount;
  },

  init() {
    const profile = MB.Game && MB.Game.profile;
    this.ensureProfile(profile);
    this.collectIsland(profile, true);
    this.applyToPlayer(MB.Player, profile);
    this.render();
  },

  // Вызывается из Game.update каждый кадр, внутри — раз в секунду.
  update(dt) {
    this.timer += dt || 0;
    this.updateDog(dt || 0);
    if (this.timer < 1) return;
    this.timer = 0;
    const profile = MB.Game && MB.Game.profile;
    if (!profile) return;
    this.collectIsland(profile, false);
    this.updateTimer();
  },

  render() {
    const box = document.getElementById('menu-properties');
    if (!box) return;
    const profile = MB.Game && MB.Game.profile;
    if (!profile) return;
    this.ensureProfile(profile);
    const self = this;
    box.textContent = '';
    this.LIST.forEach(function (def) {
      const owned = self.owned(profile, def.id);
      const card = document.createElement('article');
      card.className = 'property-card' + (owned ? ' is-owned' : '');

      const icon = document.createElement('span');
      icon.className = 'property-icon';
      icon.textContent = def.icon;

      const info = document.createElement('div');
      info.className = 'property-info';
      const name = document.createElement('b');
      name.textContent = def.name;
      const effect = document.createElement('small');
      effect.textContent = def.effect;
      const desc = document.createElement('em');
      desc.textContent = def.desc;
      info.appendChild(name);
      info.appendChild(effect);
      info.appendChild(desc);

      const side = document.createElement('div');
      side.className = 'property-side';
      if (!owned) {
        const price = document.createElement('b');
        price.className = 'property-price';
        price.textContent = MB.Utils.formatMoney(def.cost);
        const buy = document.createElement('button');
        buy.type = 'button';
        buy.className = 'btn btn-primary property-buy';
        buy.textContent = 'КУПИТЬ';
        buy.disabled = (Number(profile.wallet) || 0) < def.cost;
        buy.addEventListener('click', function () {
          if (MB.Audio && MB.Audio.sfx) MB.Audio.sfx('click');
          self.buy(profile, def.id);
        });
        side.appendChild(price);
        side.appendChild(buy);
      } else {
        const badge = document.createElement('small');
        badge.className = 'property-owned';
        badge.textContent = 'КУПЛЕНО';
        side.appendChild(badge);
        if (def.id === 'island') {
          const timer = document.createElement('small');
          timer.id = 'property-island-timer';
          timer.className = 'property-timer';
          side.appendChild(timer);
        } else if (def.id === 'mansion') {
          const elite = document.createElement('button');
          elite.type = 'button';
          elite.className = 'btn btn-ghost property-buy';
          elite.textContent = 'ЭЛИТНЫЕ КЕЙСЫ';
          elite.addEventListener('click', function () {
            if (MB.Audio && MB.Audio.sfx) MB.Audio.sfx('click');
            if (MB.UI && MB.UI.showEliteCases) MB.UI.showEliteCases(profile);
          });
          side.appendChild(elite);
        } else if (def.id === 'dog_shelter') {
          const note = document.createElement('small');
          note.className = 'property-timer';
          note.textContent = 'СОБАКА В БОЮ';
          side.appendChild(note);
        } else if (def.id === 'lamborghini') {
          const note = document.createElement('small');
          note.className = 'property-timer';
          note.textContent = 'АКТИВНО';
          side.appendChild(note);
        }
      }

      card.appendChild(icon);
      card.appendChild(info);
      card.appendChild(side);
      box.appendChild(card);
    });
    this.updateTimer();
  },

  updateTimer() {
    const node = document.getElementById('property-island-timer');
    if (!node) return;
    const profile = MB.Game && MB.Game.profile;
    if (!profile || !this.owned(profile, 'island')) return;
    const total = Math.ceil(this.islandRemaining(profile) / 1000);
    const minutes = Math.floor(total / 60);
    const seconds = total % 60;
    node.textContent = 'СЛЕДУЮЩИЕ $100 000 ЧЕРЕЗ ' + minutes + ':' +
      (seconds < 10 ? '0' : '') + seconds;
  },

  attachDog() {
    if (this.dog) {
      if (this.dog.root) this.dog.root.setEnabled(true);
      return this.dog;
    }
    if (!MB.Game || !MB.Game.scene || !MB.Models || !MB.Models.createDog) return null;
    this.dog = MB.Models.createDog(MB.Game.scene);
    this.dog.root.setEnabled(true);
    this.fetchT = 18;
    this.fetchTarget = null;
    this.bone = null;
    const player = MB.Player;
    if (player) {
      this.dog.root.position.set(player.pos.x + 1.8, player.pos.y, player.pos.z + 1.2);
    }
    return this.dog;
  },

  clearDog() {
    if (this.bone) this.bone.dispose();
    this.bone = null;
    this.fetchTarget = null;
    if (this.dog && this.dog.root) this.dog.root.dispose(false, true);
    this.dog = null;
  },

  dogBonus(amount) {
    const run = MB.Game && MB.Game.run;
    if (!run) return 0;
    run.money = Math.max(0, (Number(run.money) || 0) + amount);
    if (MB.UI && MB.UI.setMoney) MB.UI.setMoney(run.money, false);
    if (MB.UI && MB.UI.toast) {
      MB.UI.toast('СОБАКА ПРИНЕСЛА БОНУС +' + MB.Utils.formatMoney(amount), 'good');
    }
    if (MB.Audio && MB.Audio.sfx) MB.Audio.sfx('cash');
    return amount;
  },

  updateDog(dt) {
    const profile = MB.Game && MB.Game.profile;
    const active = MB.Game && MB.Game.state === 'fight';
    if (!this.dog) {
      if (active && this.owned(profile, 'dog_shelter')) this.attachDog();
      return;
    }
    if (!active) {
      this.dog.root.setEnabled(false);
      if (this.bone) this.bone.setEnabled(false);
      return;
    }
    this.dog.root.setEnabled(true);
    const player = MB.Player;
    if (!player) return;

    const root = this.dog.root;
    if (!this.fetchTarget) {
      const angle = performance.now() / 1400;
      const tx = player.pos.x + Math.cos(angle) * 2.6;
      const tz = player.pos.z + Math.sin(angle) * 2.6;
      const k = Math.min(1, dt * 7);
      root.position.x += (tx - root.position.x) * k;
      root.position.z += (tz - root.position.z) * k;
    } else {
      const k = Math.min(1, dt * 9);
      root.position.x += (this.fetchTarget.x - root.position.x) * k;
      root.position.z += (this.fetchTarget.z - root.position.z) * k;
      const distance = Math.hypot(this.fetchTarget.x - root.position.x,
        this.fetchTarget.z - root.position.z);
      if (distance < 1.2) {
        if (this.bone) {
          MB.Effects.spark(this.bone.position, '#ffd400', 14, 5);
          this.bone.dispose();
          this.bone = null;
        }
        this.dogBonus(5000);
        this.fetchTarget = null;
        this.fetchT = 20 + Math.random() * 10;
      }
    }
    root.position.y = player.pos.y;
    const dx = (this.fetchTarget ? this.fetchTarget.x : player.pos.x) - root.position.x;
    const dz = (this.fetchTarget ? this.fetchTarget.z : player.pos.z) - root.position.z;
    if (Math.abs(dx) + Math.abs(dz) > 0.05) root.rotation.y = Math.atan2(dx, dz);
    if (this.dog.update) this.dog.update(dt, true, performance.now() / 1000);

    this.fetchT -= dt;
    if (!this.fetchTarget && this.fetchT <= 0) {
      const half = (MB.Game.arena && MB.Game.arena.half) || 20;
      const x = Math.max(-half + 2, Math.min(half - 2,
        player.pos.x + (Math.random() - 0.5) * 14));
      const z = Math.max(-half + 2, Math.min(half - 2,
        player.pos.z + (Math.random() - 0.5) * 14));
      this.fetchTarget = new BABYLON.Vector3(x, player.pos.y, z);
      this.bone = MB.Models.sphere(MB.Game.scene, 'dogBonus', 0.6, '#ffd400',
        null, x, player.pos.y + 0.5, z, { glow: '#ffd400', segments: 8 });
      this.fetchT = 30;
    }
    if (this.bone && this.fetchTarget) {
      this.bone.position.y = player.pos.y + 0.45 +
        Math.sin(performance.now() / 260) * 0.12;
    }
  }
};
