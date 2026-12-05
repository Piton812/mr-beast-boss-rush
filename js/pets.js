/* ============================================================================
   pets.js — питомцы-эволюционеры: дроп из кейсов, опыт за боссов, бонусы.
   Питомец хранится в profile.pets = { owned: { id: level }, active: id }.
   ========================================================================== */
window.MB = window.MB || {};

MB.Pets = {
  DROP_CHANCE: 0.03,
  MAX_LEVEL: 25,

  PETS: [
    {
      id: 'puppy', name: 'Щенок', icon: '🐶', color: '#ffd400',
      desc: 'Верный щенок. Растёт вместе с тобой и превращается в волка-альфу.',
      forms: [
        { at: 1, name: 'Щенок', icon: '🐶', bonus: '+5% урона', damageMul: 1.05 },
        { at: 10, name: 'Волк-альфа', icon: '🐺', bonus: '+15% урона · +10% скорости', damageMul: 1.15, speedMul: 1.10 },
        { at: 25, name: 'Волк-альфа', icon: '🐺', bonus: '+30% урона · шанс оглушения', damageMul: 1.30, speedMul: 1.10, stunChance: 0.15 }
      ]
    },
    {
      id: 'kitten', name: 'Котёнок', icon: '🐱', color: '#4de8d0',
      desc: 'Ловкий котёнок. Уклоняется от атак и в финале бьёт в ответ.',
      forms: [
        { at: 1, name: 'Котёнок', icon: '🐱', bonus: '+5% уклонения', dodge: 0.05 },
        { at: 10, name: 'Котёнок', icon: '🐱', bonus: '+15% уклонения', dodge: 0.15 },
        { at: 25, name: 'Лев', icon: '🦁', bonus: '+30% уклонения · контратака', dodge: 0.30, counter: 0.35 }
      ]
    },
    {
      id: 'dragon', name: 'Дракончик', icon: '🐉', color: '#ff6a2a',
      desc: 'Огненный малыш. Жжёт босса и в финале даёт полёт.',
      forms: [
        { at: 1, name: 'Дракончик', icon: '🐉', bonus: '+10% урона огнём', fireDps: 15 },
        { at: 10, name: 'Дракончик', icon: '🐉', bonus: '+25% урона огнём', fireDps: 35 },
        { at: 25, name: 'Древний дракон', icon: '🐲', bonus: '+50% урона огнём · полёт', fireDps: 70, fly: true }
      ]
    },
    {
      id: 'ghost', name: 'Призрак', icon: '👻', color: '#b06cff',
      desc: 'Почти невидим. В финале крадёт HP у босса.',
      forms: [
        { at: 1, name: 'Призрак', icon: '👻', bonus: '+10% невидимости', dodge: 0.10 },
        { at: 10, name: 'Призрак', icon: '👻', bonus: '+25% невидимости', dodge: 0.25 },
        { at: 25, name: 'Дух тьмы', icon: '👹', bonus: '+50% невидимости · кража HP', dodge: 0.50, lifesteal: 0.20 }
      ]
    }
  ],

  fireCd: 0,

  ensureProfile(profile) {
    if (!profile) return profile;
    if (!profile.pets || typeof profile.pets !== 'object') profile.pets = {};
    const pets = profile.pets;
    if (!pets.owned || typeof pets.owned !== 'object') pets.owned = {};
    Object.keys(pets.owned).forEach(function (id) {
      if (!MB.Pets.def(id)) {
        delete pets.owned[id];
        return;
      }
      const level = Math.max(1, Math.min(MB.Pets.MAX_LEVEL,
        parseInt(pets.owned[id], 10) || 0));
      pets.owned[id] = level;
    });
    if (pets.active && !pets.owned[pets.active]) pets.active = null;
    if (pets.active === undefined) pets.active = null;
    return profile;
  },

  def(id) {
    for (let i = 0; i < this.PETS.length; i += 1) {
      if (this.PETS[i].id === id) return this.PETS[i];
    }
    return null;
  },

  level(profile, id) {
    this.ensureProfile(profile);
    return Math.max(0, parseInt(profile.pets.owned[id], 10) || 0);
  },

  owned(profile, id) {
    return this.level(profile, id) > 0;
  },

  formIndex(level) {
    if (level >= 25) return 2;
    if (level >= 10) return 1;
    return 0;
  },

  form(profile, id) {
    const pet = this.def(id);
    if (!pet) return null;
    const level = this.level(profile, id);
    return pet.forms[this.formIndex(level)] || pet.forms[0];
  },

  nextEvolution(level) {
    if (level < 10) return 10;
    if (level < 25) return 25;
    return null;
  },

  activeDef(profile) {
    this.ensureProfile(profile);
    if (!profile.pets.active) return null;
    return this.owned(profile, profile.pets.active) ? this.def(profile.pets.active) : null;
  },

  setActive(profile, id) {
    this.ensureProfile(profile);
    if (!this.owned(profile, id)) return { ok: false, reason: 'locked' };
    if (profile.pets.active === id) {
      profile.pets.active = null;
      this.refresh(profile);
      if (MB.UI && MB.UI.toast) MB.UI.toast('ПИТОМЕЦ ОТПРАВЛЕН ОТДЫХАТЬ', 'info');
      return { ok: true, active: null };
    }
    profile.pets.active = id;
    this.refresh(profile);
    const pet = this.def(id);
    if (pet && MB.UI && MB.UI.toast) {
      MB.UI.toast('АКТИВНЫЙ ПИТОМЕЦ: ' + pet.icon + ' ' + pet.name.toUpperCase(), 'good');
    }
    return { ok: true, active: id };
  },

  refresh(profile) {
    if (MB.Game && MB.Game.persistProfile) MB.Game.persistProfile();
    if (MB.UI && MB.UI.setProfile) MB.UI.setProfile(profile);
    else this.renderMenu(profile);
    this.renderHud(profile);
  },

  // 3% шанс питомца при открытии любого кейса.
  rollCaseDrop(profile, random) {
    if (!profile) return null;
    this.ensureProfile(profile);
    const rnd = typeof random === 'function' ? random : Math.random;
    if (rnd() >= this.DROP_CHANCE) return null;
    const pick = this.PETS[Math.floor(rnd() * this.PETS.length)];
    if (!pick) return null;
    const before = this.level(profile, pick.id);
    let duplicate = false;
    let level = 1;
    if (before > 0) {
      duplicate = true;
      level = Math.min(this.MAX_LEVEL, before + 2);
      profile.pets.owned[pick.id] = level;
    } else {
      profile.pets.owned[pick.id] = level;
      if (!profile.pets.active) profile.pets.active = pick.id;
    }
    const evolved = this.formIndex(level) > this.formIndex(before);
    return {
      pet: pick, duplicate: duplicate, level: level, before: before,
      evolved: evolved, form: this.form(profile, pick.id)
    };
  },

  bossKilled(game) {
    const host = game || MB.Game;
    if (!host || !host.profile) return null;
    const profile = host.profile;
    const pet = this.activeDef(profile);
    if (!pet) return null;
    const before = this.level(profile, pet.id);
    if (before >= this.MAX_LEVEL) return null;
    const level = Math.min(this.MAX_LEVEL, before + 1);
    profile.pets.owned[pet.id] = level;
    const oldForm = this.formIndex(before);
    const newForm = this.formIndex(level);
    if (newForm > oldForm && MB.UI && MB.UI.toast) {
      const form = this.form(profile, pet.id);
      MB.UI.toast('ПИТОМЕЦ ЭВОЛЮЦИОНИРОВАЛ: ' + form.icon + ' ' +
        form.name.toUpperCase() + ' · ' + form.bonus, 'good');
      if (MB.Audio && MB.Audio.sfx) MB.Audio.sfx('victory');
    }
    if (host.persistProfile) host.persistProfile();
    this.renderHud(profile);
    this.renderMenu(profile);
    return {
      pet: pet, level: level, evolved: newForm > oldForm,
      form: this.form(profile, pet.id)
    };
  },

  applyToPlayer(player, profile) {
    if (!player) return null;
    player.petDamageMul = 1;
    player.petSpeedMul = 1;
    player.petDodge = 0;
    player.petCounter = 0;
    player.petLifesteal = 0;
    player.petFireDps = 0;
    player.petStunChance = 0;
    player.petFly = false;
    const pet = this.activeDef(profile);
    if (!pet) return null;
    const form = this.form(profile, pet.id);
    if (!form) return pet;
    player.petDamageMul = form.damageMul || 1;
    player.petSpeedMul = form.speedMul || 1;
    player.petDodge = form.dodge || 0;
    player.petCounter = form.counter || 0;
    player.petLifesteal = form.lifesteal || 0;
    player.petFireDps = form.fireDps || 0;
    player.petStunChance = form.stunChance || 0;
    player.petFly = !!form.fly;
    return pet;
  },

  update(dt) {
    const game = MB.Game;
    const player = MB.Player;
    if (!game || !player || game.state !== 'fight') return;
    if (!game.boss || !game.boss.alive) return;
    this.fireCd = Math.max(0, (this.fireCd || 0) - dt);
    if (!(player.petFireDps > 0) || this.fireCd > 0) return;
    this.fireCd = 1;
    const boss = game.boss;
    const point = new BABYLON.Vector3(boss.root.position.x,
      boss.root.position.y + boss.height * 0.5, boss.root.position.z);
    boss.takeDamage(Math.round(player.petFireDps), 'fire', point);
    if (MB.Effects) MB.Effects.spark(point, '#ff8a3c', 10, 4);
  },

  onDodge(player) {
    const game = MB.Game;
    if (!game || !game.boss || !game.boss.alive) return;
    if (!player || !(player.petCounter > 0)) return;
    if (Math.random() >= player.petCounter) return;
    const base = player.swordDamage ? player.swordDamage() : 40;
    const damage = Math.max(20, Math.round(base * 0.8));
    const boss = game.boss;
    const point = new BABYLON.Vector3(boss.root.position.x,
      boss.root.position.y + boss.height * 0.5, boss.root.position.z);
    boss.takeDamage(damage, 'pet', point);
    if (MB.Effects) MB.Effects.spark(point, '#4dc9ff', 16, 7);
    if (MB.UI && MB.UI.toast) MB.UI.toast('🦁 КОНТРАТАКА ПИТОМЦА: ' + damage, 'good');
  },

  onDealDamage(dealt) {
    const player = MB.Player;
    if (!player || !(player.petLifesteal > 0) || !(dealt > 0)) return 0;
    const heal = Math.max(1, Math.round(dealt * player.petLifesteal));
    const healed = player.heal(heal);
    if (healed > 0 && MB.Effects) {
      MB.Effects.spark(player.pos.add(new BABYLON.Vector3(0, 1, 0)), '#b06cff', 4, 3);
    }
    return healed;
  },

  onHitBoss() {
    const player = MB.Player;
    const game = MB.Game;
    if (!player || !(player.petStunChance > 0)) return;
    if (!game || !game.boss || !game.boss.alive) return;
    if (Math.random() >= player.petStunChance) return;
    game.boss.stunT = Math.max(game.boss.stunT || 0, 1.5);
    if (MB.UI && MB.UI.toast) MB.UI.toast('🐺 ВОЛК ОГЛУШИЛ БОССА!', 'good');
    if (MB.Audio && MB.Audio.sfx) MB.Audio.sfx('phase');
  },

  init() {
    const profile = MB.Game && MB.Game.profile;
    this.ensureProfile(profile);
    this.renderMenu(profile);
    this.renderHud(profile);
  },

  renderMenu(profile) {
    const box = document.getElementById('menu-pets');
    if (!box) return;
    const target = profile || (MB.Game && MB.Game.profile);
    if (!target) return;
    this.ensureProfile(target);
    const ownedCount = Object.keys(target.pets.owned).length;
    const status = document.getElementById('pets-status');
    if (status) {
      status.textContent = 'СОБРАНО ' + ownedCount + ' / ' + this.PETS.length +
        ' · ДРОП 3% ИЗ КЕЙСОВ';
    }
    box.textContent = '';
    const self = this;
    this.PETS.forEach(function (pet) {
      const level = self.level(target, pet.id);
      const owned = level > 0;
      const active = target.pets.active === pet.id;
      const form = self.form(target, pet.id);
      const next = self.nextEvolution(level);
      const card = document.createElement('div');
      card.className = 'pet-card' + (owned ? ' is-owned' : '') +
        (active ? ' is-active' : '');
      card.style.setProperty('--pet-color', pet.color || 'var(--gold)');

      const icon = document.createElement('span');
      icon.className = 'pet-icon';
      icon.textContent = owned ? form.icon : '❔';

      const info = document.createElement('span');
      info.className = 'pet-info';
      const name = document.createElement('b');
      name.textContent = owned ? form.name : pet.name;
      const bonus = document.createElement('em');
      bonus.textContent = owned ? form.bonus : 'НЕ НАЙДЕН · 3% ИЗ КЕЙСОВ';
      const lvl = document.createElement('small');
      lvl.className = 'pet-level';
      lvl.textContent = owned
        ? ('УРОВЕНЬ ' + level + ' / ' + self.MAX_LEVEL +
          (next ? ' · ЭВОЛЮЦИЯ НА ' + next : ' · МАКСИМУМ'))
        : 'ОТКРОЙ КЕЙС, ЧТОБЫ НАЙТИ';
      info.appendChild(name);
      info.appendChild(bonus);
      info.appendChild(lvl);

      if (owned && next) {
        const track = document.createElement('div');
        track.className = 'pet-progress';
        const fill = document.createElement('i');
        const prev = level < 10 ? 0 : 10;
        const span = Math.max(1, next - prev);
        const pct = Math.min(1, Math.max(0, (level - prev) / span));
        fill.style.width = Math.round(pct * 100) + '%';
        track.appendChild(fill);
        info.appendChild(track);
      }

      const side = document.createElement('span');
      side.className = 'pet-side';
      if (owned) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn ' + (active ? 'btn-ghost' : 'btn-primary') + ' pet-equip';
        btn.textContent = active ? 'АКТИВЕН' : 'АКТИВИРОВАТЬ';
        btn.addEventListener('click', function () {
          if (MB.Audio) {
            if (MB.Audio.forceResume) MB.Audio.forceResume();
            MB.Audio.sfx('click');
          }
          self.setActive(target, pet.id);
        });
        side.appendChild(btn);
      } else {
        const badge = document.createElement('span');
        badge.className = 'pet-badge';
        badge.textContent = 'ЗАКРЫТ';
        side.appendChild(badge);
      }

      card.appendChild(icon);
      card.appendChild(info);
      card.appendChild(side);
      box.appendChild(card);
    });
  },

  renderHud(profile) {
    const node = document.getElementById('pet-hud');
    if (!node) return;
    const target = profile || (MB.Game && MB.Game.profile);
    const pet = target ? this.activeDef(target) : null;
    if (!pet) {
      node.classList.add('is-hidden');
      node.textContent = '';
      return;
    }
    const level = this.level(target, pet.id);
    const form = this.form(target, pet.id);
    node.classList.remove('is-hidden');
    node.textContent = form.icon + ' ' + form.name + ' · ур. ' + level;
    node.title = form.bonus;
  }
};
