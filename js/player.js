/* ============================================================================
   player.js — контроллер игрока: движение, камера, меч, лук, рывок, щит.
   ========================================================================== */
window.MB = window.MB || {};

MB.Player = {
  scene: null,
  camera: null,
  world: null,
  hand: null,
  steve: null,
  hooks: {},

  pos: null,
  vel: null,
  yaw: 0,
  pitch: 0,
  hp: 100,
  maxHp: 100,
  dead: false,
  mode: 'menu',
  moving: false,
  t: 0,

  swordCd: 0,
  bowCd: 0,
  weapon: 'sword',
  dashCd: 0,
  potionCd: 0,
  dashT: 0,
  dashDir: null,
  invulnT: 0,
  slowT: 0,
  slowFactor: 1,
  bowCharging: false,
  bowCharge: 0,
  potions: 2,
  shielding: false,
  thirdPerson: false,
  bounds: 25,
  speedMul: 1,
  damageMul: 1,
  bowMul: 1,
  teamDodge: 0,
  classDamageMul: 1,
  classDodge: 0,
  propertySpeedMul: 1,
  propertyDamageMul: 1,
  petDamageMul: 1,
  petSpeedMul: 1,
  petDodge: 0,
  petCounter: 0,
  petLifesteal: 0,
  petFireDps: 0,
  petStunChance: 0,
  petFly: false,
  comboDamageMul: 1,
  streamDamageMul: 1,
  artifactDamageMul: 1,
  artifactSpeedMul: 1,
  artifactAttackSpeedFactor: 1,
  artifactInvulnT: 0,
  artifactShield: 0,
  artifactReflectT: 0,
  artifactReflectPercent: 0,
  artifactExecute: false,
  artifactExecuteT: 0,
  artifactDragonT: 0,
  artifactDragonDps: 0,
  artifactHpSaved: 0,
  artifactHpRestoreT: 0,
  dashMul: 1,
  extraArrows: 0,
  regenRate: 0,
  regenAcc: 0,
  bowMode: null,
  trueSight: false,
  classSwordId: null,
  adminBossDamage: 1,
  adminPotions: 0,
  adminAutoPotions: false,
  adminFlight: false,

  inWater: false,
  underwater: false,
  waterY: 0,
  groundY: 0,
  oxygen: 100,
  oxygenMax: 100,
  drownT: 0,
  wasInWater: false,
  waterMsgCd: 0,

  swordItem: null,
  armorItem: null,
  quiverItem: null,
  robotItem: null,
  robotFuel: 0,
  robotActive: false,
  robotRefillT: 0,
  robotLaserCd: 0,
  robotMsgCd: 0,
  ultCd: 0,
  ultT: 0,
  ultDir: null,
  ignoreHits: 0,
  armorRegenT: 0,
  armorReduction: 0,
  burnT: 0,
  burnDps: 0,
  burnTick: 0,
  bleedT: 0,
  bleedDps: 0,
  bleedTick: 0,

  // ---------- Статусы боссов: яд, иссушение, слепота, заморозка, левитация ----------
  poisonT: 0,
  poisonDps: 0,
  poisonTick: 0,
  witherT: 0,
  witherDps: 0,
  witherTick: 0,
  witherHealCut: 0,
  blindT: 0,
  blindStrength: 0,
  freezeT: 0,
  freezeFactor: 1,
  levitateT: 0,
  levitatePower: 0,
  pullT: 0,
  pullVec: null,
  pullPower: 0,
  slippery: 0,
  fallPeak: 0,

  // ---------- Ограничения боя по ТЗ босса ----------
  onlyBow: false,
  noSword: false,
  noRobot: false,
  elytra: false,
  adminFlight: false,
  fireworks: 0,

  init(scene, camera, world) {
    this.scene = scene;
    this.camera = camera;
    this.world = world;
    this.pos = new BABYLON.Vector3(0, 0, MB.Config.arena.spawnZ);
    this.vel = new BABYLON.Vector3(0, 0, 0);
    this.dashDir = new BABYLON.Vector3(0, 0, 1);
    this.ultDir = new BABYLON.Vector3(0, 0, 1);
    this.hand = MB.Models.createHands(scene, camera);
    this.steve = MB.Models.createSteve(scene);
    this.hand.root.setEnabled(false);
    this.bounds = MB.Config.arena.half - 1.2;
  },

  setHooks(hooks) {
    this.hooks = hooks || {};
  },

  reset(spawn) {
    this.pos.set(spawn.x, spawn.y || 0, spawn.z);
    this.vel.set(0, 0, 0);
    this.hp = MB.Config.player.maxHp;
    this.maxHp = MB.Config.player.maxHp;
    this.dead = false;
    this.moving = false;
    this.t = 0;
    this.yaw = Math.PI;              // смотрим в центр арены (ось -Z)
    this.pitch = 0;
    this.swordCd = 0;
    this.bowCd = 0;
    this.weapon = 'sword';
    this.dashCd = 0;
    this.potionCd = 0;
    this.dashT = 0;
    this.invulnT = 0;
    this.teamDodge = 0;
    this.bowMul = 1;
    this.petDamageMul = 1;
    this.petSpeedMul = 1;
    this.petDodge = 0;
    this.petCounter = 0;
    this.petLifesteal = 0;
    this.petFireDps = 0;
    this.petStunChance = 0;
    this.petFly = false;
    this.comboDamageMul = 1;
    this.streamDamageMul = 1;
    this.regenAcc = 0;
    this.robotActive = false;
    this.robotRefillT = 0;
    this.robotLaserCd = 0;
    if (this.robotItem) this.robotFuel = this.robotItem.flight || 0;
    this.slowT = 0;
    this.slowFactor = 1;
    this.bowCharging = false;
    this.bowCharge = 0;
    this.potions = MB.Config.player.potion.count;
    if (this.adminAutoPotions) this.potions = this.adminPotions;
    if (this.adminFlight) {
      this.robotActive = true;
      this.robotFuel = 999;
    }
    this.shielding = false;
    this.thirdPerson = false;
    this.inWater = false;
    this.underwater = false;
    this.waterY = 0;
    this.groundY = 0;
    this.oxygenMax = MB.Config.player.water.oxygenMax;
    this.oxygen = this.oxygenMax;
    this.drownT = 0;
    this.wasInWater = false;
    this.waterMsgCd = 0;
    this.ultCd = 0;
    this.ultT = 0;
    this.ignoreHits = 0;
    this.armorRegenT = 0;
    this.armorReduction = this.armorItem ? (this.armorItem.reduce || 0) : 0;
    this.burnT = 0;
    this.burnDps = 0;
    this.burnTick = 0;
    this.bleedT = 0;
    this.bleedDps = 0;
    this.bleedTick = 0;
    this.poisonT = 0;
    this.poisonDps = 0;
    this.poisonTick = 0;
    this.witherT = 0;
    this.witherDps = 0;
    this.witherTick = 0;
    this.witherHealCut = 0;
    this.blindT = 0;
    this.blindStrength = 0;
    this.freezeT = 0;
    this.freezeFactor = 1;
    this.levitateT = 0;
    this.levitatePower = 0;
    this.pullT = 0;
    this.pullVec = null;
    this.pullPower = 0;
    this.slippery = 0;
    this.fallPeak = this.pos.y;
    if (this.hand) {
      this.hand.root.setEnabled(false);
      this.hand.setBowVisible(false);
    }
    if (this.steve) this.steve.root.setEnabled(false);
    this.applyCamera(0);
  },

  setMode(mode) {
    this.mode = mode;
    const playable = mode === 'fight' || mode === 'hub';
    MB.Input.setLook(playable);
    MB.Input.setEnabled(playable);
    if (mode !== 'fight') {
      this.vel.x = 0;
      this.vel.z = 0;
      this.bowCharging = false;
      this.bowCharge = 0;
      this.shielding = false;
      this.ultT = 0;
    }
    if (this.hand) {
      this.hand.root.setEnabled(mode === 'fight' && !this.thirdPerson);
      this.hand.setBowVisible(mode === 'fight' && this.weapon === 'bow' && !this.thirdPerson);
    }
    if (this.steve) {
      this.steve.root.setEnabled(mode === 'fight' && this.thirdPerson);
    }
  },

  setWeapon(name) {
    if ((this.onlyBow || this.noSword) && name !== 'bow') {
      MB.UI.toast('В ЭТОМ БОЮ ТОЛЬКО ЛУК', 'warn');
      name = 'bow';
    }
    const weapon = name === 'bow' ? 'bow' : 'sword';
    if (this.weapon === weapon) return;
    this.weapon = weapon;
    this.bowCharging = false;
    this.bowCharge = 0;
    if (this.hand) this.hand.setBowVisible(weapon === 'bow');
    MB.Audio.sfx('click');
    if (this.hooks.onWeapon) this.hooks.onWeapon(weapon);
  },

  setLoadout(swordItem, armorItem, quiverItem, robotItem) {
    this.swordItem = swordItem || null;
    this.armorItem = armorItem || null;
    this.quiverItem = quiverItem || null;
    this.robotItem = robotItem || null;
    this.armorReduction = (this.armorItem ? (this.armorItem.reduce || 0) : 0) +
      (this.robotItem ? (this.robotItem.reduce || 0) : 0);
    this.armorReduction = Math.min(0.85, this.armorReduction);
    const base = MB.Config.player.maxHp;
    this.maxHp = base;
    if (!this.dead) this.hp = this.maxHp;
    this.ultCd = 0;
    this.ultT = 0;
    this.ignoreHits = 0;
    this.armorRegenT = 0;
    this.robotFuel = this.robotItem ? (this.robotItem.flight || 0) : 0;
    this.robotActive = false;
    this.robotRefillT = 0;
    this.robotLaserCd = 0;
    if (this.hand && this.hand.setSwordItem) this.hand.setSwordItem(this.activeSword());
    if (MB.UI) {
      MB.UI.setGear(this.activeSword(), this.armorItem, this.quiverItem, this.robotItem);
      MB.UI.setUltimate(this.activeSword(), 0);
      MB.UI.setGuard(0);
      MB.UI.setRobot(this.robotItem, this.robotFuel, false, 0);
    }
    if (this.hooks.onLoadout) this.hooks.onLoadout(this.swordItem, this.armorItem, this.quiverItem, this.robotItem);
  },

  // Правила боя конкретного босса (только лук, элитры, запрет робота).
  applyBossRules(def) {
    const r = (def && def.restrictions) || {};
    this.onlyBow = !!r.onlyBow;
    this.noSword = !!r.noSword;
    this.noRobot = !!r.noRobot && !this.adminFlight;
    this.elytra = !!r.elytra;
    this.fireworks = 0;
    if (this.onlyBow || this.noSword || this.elytra) this.setWeapon('bow');
    if (this.noRobot) {
      this.robotActive = false;
      MB.UI.toast('РОБОТ НЕДОСТУПЕН В ЭТОМ БОЮ', 'warn');
    }
    if (this.elytra) MB.UI.toast('ЭЛИТРЫ: Space — вверх, Shift/Ctrl — вниз', 'info');
    if (this.onlyBow) MB.UI.toast('ТОЛЬКО ЛУК — МЕЧ ЗАПРЕЩЁН', 'warn');
  },

  clearBossRules() {
    this.onlyBow = false;
    this.noSword = false;
    this.noRobot = false;
    this.elytra = false;
    this.fireworks = 0;
  },

  // Робот работает только на первом этаже (этажи 2-4 без робота).
  forceNoRobot() {
    if (this.adminFlight) return;
    if (!this.robotActive && this.noRobot) return;
    this.noRobot = true;
    this.robotActive = false;
    if (MB.UI) MB.UI.toast('РОБОТ РАБОТАЕТ ТОЛЬКО НА 1 ЭТАЖЕ', 'warn');
  },

  activeSword() {
    if (this.robotItem && this.robotItem.sword) {
      if (this.swordItem && (this.swordItem.damage || 0) >= this.robotItem.sword.damage) {
        return this.swordItem;
      }
      const robot = this.robotItem;
      return {
        id: robot.id + '_sword', kind: 'sword', name: robot.sword.name,
        damage: robot.sword.damage, ult: robot.sword.ult,
        color: robot.color, rarity: robot.rarity, rarityName: robot.rarityName,
        style: { shape: 'robot', blade: robot.color, guard: '#2a2230', glow: robot.color }
      };
    }
    return this.swordItem;
  },

  // Суммарный множитель урона: админский (может быть 0) и классовый.
  damageScale() {
    const admin = this.damageMul == null ? 1 : this.damageMul;
    const cls = this.classDamageMul == null ? 1 : this.classDamageMul;
    const property = this.propertyDamageMul == null ? 1 : this.propertyDamageMul;
    if (this.artifactExecute) return 1000000;
    const artifact = this.artifactDamageMul == null ? 1 : this.artifactDamageMul;
    const pet = this.petDamageMul == null ? 1 : this.petDamageMul;
    const combo = this.comboDamageMul == null ? 1 : this.comboDamageMul;
    const stream = this.streamDamageMul == null ? 1 : this.streamDamageMul;
    return admin * cls * property * artifact * pet * combo * stream;
  },

  swordDamage() {
    const sword = this.activeSword();
    const base = sword ? (sword.damage || 0) : MB.Config.player.sword.damage;
    return Math.max(0, Math.round(base * this.damageScale()));
  },

  refillRobot() {
    if (!this.robotItem) return false;
    this.robotFuel = this.robotItem.flight || 0;
    this.robotRefillT = 0;
    if (MB.UI) MB.UI.setRobot(this.robotItem, this.robotFuel, this.robotActive, 0);
    return true;
  },

  launch(power) {
    if (this.dead) return;
    this.vel.y = Math.max(this.vel.y, power);
    if (!this.inWater && this.pos.y < 0.05) this.pos.y = 0.05;
  },

  knockback(dx, dz, power) {
    if (this.dead) return;
    this.vel.x = dx * power;
    this.vel.z = dz * power;
    this.launch(power * 0.55);
  },

  getForward() {
    return new BABYLON.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
  },

  getAimDir() {
    const cp = Math.cos(this.pitch);
    return new BABYLON.Vector3(Math.sin(this.yaw) * cp, -Math.sin(this.pitch), Math.cos(this.yaw) * cp);
  },

  getEyePosition() {
    return new BABYLON.Vector3(this.pos.x, this.pos.y + MB.Config.player.eye, this.pos.z);
  },

  takeDamage(amount, kind, opts) {
    // Режим наблюдателя: босс не может задеть зрителя.
    if (MB.Spectator && MB.Spectator.active) return false;
    if (this.dead || this.mode !== 'fight') return false;
    if (MB.Game && MB.Game.godMode) return false;
    if (this.dashT > 0 || this.invulnT > 0) return false;
    if (this.artifactInvulnT > 0) {
      MB.Effects.spark(this.pos.add(new BABYLON.Vector3(0, 1, 0)), '#ffffff', 8, 4);
      return false;
    }
    if (this.artifactShield > 0 && kind !== 'artifact') {
      this.artifactShield -= 1;
      this.invulnT = 0.25;
      MB.Effects.spark(this.pos.add(new BABYLON.Vector3(0, 1, 0)), '#8ef0ff', 12, 5);
      MB.UI.toast('ЩИТ АРТЕФАКТА! ОСТАЛОСЬ: ' + this.artifactShield, 'good');
      return false;
    }
    const noDodge = kind === 'fall' || kind === 'drown' || kind === 'void' ||
      kind === 'lava' || kind === 'hazard' || kind === 'darkness';
    const dodge = Math.min(0.75, (this.teamDodge || 0) + (this.classDodge || 0) +
      (this.petDodge || 0));
    if (dodge > 0 && !noDodge && Math.random() < dodge) {
      this.invulnT = 0.28;
      MB.Effects.spark(this.pos.add(new BABYLON.Vector3(0, 1, 0)), '#4dc9ff', 12, 5);
      if (this.petDodge > 0) {
        MB.UI.toast('ПИТОМЕЦ: УКЛОНЕНИЕ!', 'good');
      } else {
        MB.UI.toast(this.teamDodge > 0 ? 'КРИС: УКЛОНЕНИЕ!' : 'УКЛОНЕНИЕ!', 'good');
      }
      MB.Audio.sfx('dash');
      if (MB.Pets) MB.Pets.onDodge(this);
      if (MB.Stream) MB.Stream.event('dodge');
      if (this.hooks.onDodge) this.hooks.onDodge();
      return false;
    }
    const cfg = MB.Config.player;
    const o = opts || {};
    if (this.adminBossDamage != null && this.adminBossDamage <= 0) return false;
    if (this.ignoreHits > 0) {
      this.ignoreHits -= 1;
      this.invulnT = 0.25;
      MB.Effects.spark(this.pos.add(new BABYLON.Vector3(0, 1, 0)), '#ffffff', 10, 5);
      MB.UI.toast('Фламберг поглотил удар. Зарядов: ' + this.ignoreHits, 'good');
      if (this.hooks.onGuard) this.hooks.onGuard(this.ignoreHits);
      return false;
    }
    let dmg = amount * (this.adminBossDamage == null ? 1 : this.adminBossDamage);
    if (MB.Secrets) dmg *= MB.Secrets.damageMul();
    // Дёрновая армия, магмовые удары и лава бьют сквозь любую броню:
    // только щит может смягчить удар.
    const armorBypass = kind === 'dirt' || kind === 'magma' || kind === 'lava' ||
      kind === 'pierce' || o.bypassArmor;
    if (this.armorReduction > 0 && !armorBypass) dmg *= (1 - this.armorReduction);
    // Тяжёлые фирменные удары боссов: минимальный урон в сердцах,
    // чтобы броня не превращала удар в половину сердца.
    if (o.minHearts > 0) {
      dmg = Math.max(dmg, o.minHearts * 10 *
        (this.adminBossDamage == null ? 1 : this.adminBossDamage));
    }
    if (this.shielding) {
      dmg *= (1 - cfg.shield.reduce);
      if (this.hooks.onBlock) this.hooks.onBlock();
    }
    dmg = Math.max(1, Math.round(dmg));
    const reflect = this.armorItem ? (this.armorItem.reflect || 0) : 0;
    if (reflect > 0 && MB.Game && MB.Game.boss && MB.Game.boss.alive && kind !== 'reflect') {
      MB.Game.boss.takeDamage(Math.max(1, Math.round(dmg * reflect)), 'reflect',
        new BABYLON.Vector3(this.pos.x, this.pos.y + 1, this.pos.z));
    }
    if (this.artifactReflectT > 0 && MB.Game && MB.Game.boss && MB.Game.boss.alive &&
      kind !== 'reflect' && kind !== 'artifact') {
      MB.Game.boss.takeDamage(Math.max(1, Math.round(dmg * (this.artifactReflectPercent || 0.5))),
        'reflect', new BABYLON.Vector3(this.pos.x, this.pos.y + 1, this.pos.z));
    }
    this.hp -= dmg;
    this.invulnT = cfg.invulnAfterHit;
    MB.Effects.shake(dmg > 18 ? 0.65 : 0.38);
    MB.UI.flash('#e8262a', dmg > 20 ? 0.55 : 0.32);
    MB.Audio.sfx('hurt');
    if (this.hooks.onHurt) this.hooks.onHurt(dmg, kind);
    if (this.hp <= 0) {
      this.hp = 0;
      this.dead = true;
      if (this.hooks.onDeath) this.hooks.onDeath();
    }
    return true;
  },

  instantKill(kind) {
    if (this.dead || this.mode !== 'fight') return false;
    if (MB.Game && MB.Game.godMode) return false;
    this.hp = 0;
    this.dead = true;
    this.robotActive = false;
    this.vel.x = 0; this.vel.y = 0; this.vel.z = 0;
    MB.Effects.shake(1.2);
    MB.UI.flash('#8ef0ff', 0.8);
    MB.Audio.sfx('hurt');
    MB.UI.toast('КРИСТАЛЛ ПРОНЗИЛ НАСКВОЗЬ!', 'bad');
    if (this.hooks.onDeath) this.hooks.onDeath(kind || 'crystal');
    return true;
  },

  heal(value) {
    if (this.dead) return 0;
    // Иссушение некроманта/Мерзости ослабляет любое лечение.
    const cut = this.witherT > 0 ? Math.max(0, 1 - this.witherHealCut) : 1;
    const amount = Math.max(0, value * cut);
    const before = this.hp;
    this.hp = Math.min(this.maxHp, this.hp + amount);
    return this.hp - before;
  },

  addPotion(count) {
    this.potions += (count || 1);
    if (this.hooks.onPotionCount) this.hooks.onPotionCount(this.potions);
  },

  applyBurn(seconds, dps) {
    this.burnT = Math.max(this.burnT, seconds || 4);
    this.burnDps = Math.max(this.burnDps, dps || 4);
    this.burnTick = 0;
    if (this.hooks.onBurn) this.hooks.onBurn(this.burnT);
  },

  applyBleed(seconds, dps) {
    this.bleedT = Math.max(this.bleedT, seconds || 4);
    this.bleedDps = Math.max(this.bleedDps, dps || 3);
    this.bleedTick = 0;
    if (this.hooks.onBleed) this.hooks.onBleed(this.bleedT);
  },

  applySlow(seconds, factor) {
    this.slowT = Math.max(this.slowT, seconds);
    this.slowFactor = Math.min(this.slowFactor, factor);
  },

  // Яд пчелы: тикающий урон, который не добивает ниже 1 HP (как в Minecraft).
  applyPoison(seconds, dps) {
    this.poisonT = Math.max(this.poisonT, seconds || 5);
    this.poisonDps = Math.max(this.poisonDps, dps || 2);
    this.poisonTick = 0;
    if (this.hooks.onPoison) this.hooks.onPoison(this.poisonT);
  },

  // Иссушение: урон и ослабление лечения (некромант, визер-скелеты).
  applyWither(seconds, dps, healCut) {
    this.witherT = Math.max(this.witherT, seconds || 5);
    this.witherDps = Math.max(this.witherDps, dps || 3);
    this.witherHealCut = Math.max(this.witherHealCut, healCut == null ? 0.5 : healCut);
    this.witherTick = 0;
    if (this.hooks.onWither) this.hooks.onWither(this.witherT);
  },

  // Слепота: затемняет экран, телеграфы атак остаются видимыми.
  // Класс «Орёл» видит сквозь туман и чернила — эффект слабее в 2 раза.
  applyBlind(seconds, strength) {
    const vision = this.trueSight ? 0.5 : 1;
    this.blindT = Math.max(this.blindT, (seconds || 3) * vision);
    this.blindStrength = Math.max(
      this.blindStrength,
      MB.Utils.clamp((strength == null ? 0.82 : strength) * vision, 0, 0.95)
    );
    if (this.hooks.onBlind) this.hooks.onBlind(this.blindT);
  },

  // Заморозка и «рыхлый снег»: замедляет движение и прыжки.
  applyFreeze(seconds, factor) {
    this.freezeT = Math.max(this.freezeT, seconds || 3);
    this.freezeFactor = Math.min(this.freezeFactor, factor == null ? 0.45 : factor);
    if (this.hooks.onFreeze) this.hooks.onFreeze(this.freezeT);
  },

  // Левитация Пустоты: подъём и короткое зависание, затем обычное падение.
  applyLevitate(height, seconds) {
    this.levitateT = Math.max(this.levitateT, seconds || 1.1);
    this.levitatePower = Math.max(this.levitatePower, height || 12);
    this.vel.y = Math.max(this.vel.y, this.levitatePower);
    MB.Effects.spark(this.pos.add(new BABYLON.Vector3(0, 1, 0)), '#b06cff', 10, 4);
  },

  // Притяжение (водоворот Левиафана, аномалия Пустоты).
  applyPull(target, strength, seconds) {
    const dx = (target.x || 0) - this.pos.x;
    const dz = (target.z || 0) - this.pos.z;
    const len = Math.hypot(dx, dz) || 1;
    this.pullVec = new BABYLON.Vector3(dx / len, 0, dz / len);
    this.pullPower = Math.max(this.pullPower, strength || 8);
    this.pullT = Math.max(this.pullT, seconds || 1.2);
  },

  // Скользкая поверхность арены (лёд): влияет на разгон и торможение.
  setSlippery(value) {
    this.slippery = MB.Utils.clamp(value || 0, 0, 1);
  },

  update(dt, active) {
    const cfg = MB.Config.player;
    this.t += dt;
    const attackDt = dt * (this.artifactAttackSpeedFactor || 1);
    this.swordCd = Math.max(0, this.swordCd - attackDt);
    this.bowCd = Math.max(0, this.bowCd - attackDt);
    this.dashCd = Math.max(0, this.dashCd - dt);
    this.potionCd = Math.max(0, this.potionCd - dt);
    if (this.adminAutoPotions && !this.dead &&
      (this.mode === 'fight' || this.mode === 'hub')) {
      this.potions = Math.max(this.potions, this.adminPotions || 0);
    }
    this.invulnT = Math.max(0, this.invulnT - dt);
    // Класс «Повалитель»: полсердца (5 HP) за 11 секунд.
    if (this.regenRate > 0 && this.mode === 'fight' && !this.dead &&
      this.hp > 0 && this.hp < this.maxHp && !(this.witherT > 0)) {
      this.regenAcc = (this.regenAcc || 0) + this.regenRate * dt;
      if (this.regenAcc >= 1) {
        const whole = Math.floor(this.regenAcc);
        this.regenAcc -= whole;
        this.hp = Math.min(this.maxHp, this.hp + whole);
        if (MB.UI && MB.UI.setHearts) MB.UI.setHearts(this.hp, this.maxHp);
      }
    } else if (this.hp >= this.maxHp) {
      this.regenAcc = 0;
    }
    this.ultCd = Math.max(0, this.ultCd - dt);
    this.robotLaserCd = Math.max(0, this.robotLaserCd - dt);
    if (this.robotMsgCd > 0) this.robotMsgCd = Math.max(0, this.robotMsgCd - dt);
    if (this.slowT > 0) {
      this.slowT -= dt;
      if (this.slowT <= 0) this.slowFactor = 1;
    }
    if (this.burnT > 0 && this.mode === 'fight' && !this.dead) {
      this.burnT = Math.max(0, this.burnT - dt);
      this.burnTick -= dt;
      if (this.burnTick <= 0) {
        this.burnTick = 0.5;
        this.takeDamage(Math.max(1, this.burnDps * 0.5), 'burn');
        MB.Effects.spark(this.pos.add(new BABYLON.Vector3(0, 1, 0)), '#ff8a3c', 4, 3);
      }
    }

    if (this.bleedT > 0 && this.mode === 'fight' && !this.dead) {
      this.bleedT = Math.max(0, this.bleedT - dt);
      this.bleedTick -= dt;
      if (this.bleedTick <= 0) {
        this.bleedTick = 0.6;
        this.takeDamage(Math.max(1, this.bleedDps * 0.6), 'bleed');
        MB.Effects.spark(this.pos.add(new BABYLON.Vector3(0, 1, 0)), '#ff3b3b', 5, 3);
      }
    }
    if (this.bleedT <= 0) this.bleedDps = 0;
    if (MB.UI) MB.UI.setBleed(this.bleedT);

    // ---------- Яд, иссушение, слепота, заморозка, притяжение ----------
    if (this.poisonT > 0 && this.mode === 'fight' && !this.dead) {
      this.poisonT = Math.max(0, this.poisonT - dt);
      this.poisonTick -= dt;
      if (this.poisonTick <= 0) {
        this.poisonTick = 0.5;
        if (this.hp > 1) {
          const dmg = Math.max(1, Math.round(this.poisonDps * 0.5));
          this.takeDamage(Math.min(dmg, this.hp - 1), 'poison');
        }
        MB.Effects.spark(this.pos.add(new BABYLON.Vector3(0, 1, 0)), '#7aff9a', 4, 2);
      }
      if (this.poisonT <= 0) this.poisonDps = 0;
    }

    if (this.witherT > 0 && this.mode === 'fight' && !this.dead) {
      this.witherT = Math.max(0, this.witherT - dt);
      this.witherTick -= dt;
      if (this.witherTick <= 0) {
        this.witherTick = 0.6;
        this.takeDamage(Math.max(1, this.witherDps * 0.6), 'wither');
        MB.Effects.spark(this.pos.add(new BABYLON.Vector3(0, 1, 0)), '#5a3f80', 4, 2);
      }
    }
    if (this.witherT <= 0) {
      this.witherDps = 0;
      this.witherHealCut = 0;
    }

    if (this.blindT > 0) {
      this.blindT = Math.max(0, this.blindT - dt);
      if (this.blindT <= 0) this.blindStrength = 0;
    }
    if (this.freezeT > 0) {
      this.freezeT = Math.max(0, this.freezeT - dt);
      if (this.freezeT <= 0) this.freezeFactor = 1;
    }
    if (this.levitateT > 0) this.levitateT = Math.max(0, this.levitateT - dt);
    if (this.pullT > 0) {
      this.pullT = Math.max(0, this.pullT - dt);
      if (this.pullT <= 0) {
        this.pullVec = null;
        this.pullPower = 0;
      }
    }
    if (MB.UI) {
      if (MB.UI.setPoison) MB.UI.setPoison(this.poisonT);
      if (MB.UI.setWither) MB.UI.setWither(this.witherT);
      if (MB.UI.setBlind) MB.UI.setBlind(this.blindT, this.blindStrength);
      if (MB.UI.setFreeze) MB.UI.setFreeze(this.freezeT);
    }

    const canControl = active && (this.mode === 'fight' || this.mode === 'hub') && !this.dead;
    const combat = this.mode === 'fight';

    if (canControl && this.robotItem && !this.noRobot && MB.Input.pressedOnce('KeyR')) {
      if (this.robotActive) {
        this.robotActive = false;
      } else if (this.robotFuel > 0.05) {
        this.robotActive = true;
        this.robotRefillT = 0;
        MB.UI.toast('Робот: полёт включён. Space — вверх, Ctrl — вниз, R — выключить', 'good');
      } else {
        MB.UI.toast(this.robotItem.refill ? 'Баллон заряжается...' : 'Баллон пуст — нажми B и купи новый за $10 000', 'info');
      }
    }
    if (this.adminFlight && !this.dead &&
      (this.mode === 'fight' || this.mode === 'hub')) {
      this.robotActive = true;
      this.robotFuel = Math.max(this.robotFuel, 1);
    }
    if (this.robotActive && !this.adminFlight) {
      this.robotFuel = Math.max(0, this.robotFuel - dt);
      if (this.robotFuel <= 0) {
        this.robotActive = false;
        if (this.robotItem && this.robotItem.refill) this.robotRefillT = this.robotItem.refill;
        else if (this.hooks.onBalloonNeeded) this.hooks.onBalloonNeeded(this.robotItem);
        MB.UI.toast('Баллон закончился!', 'bad');
      }
    } else if (!this.adminFlight && this.robotItem && this.robotItem.refill && this.robotFuel < (this.robotItem.flight || 0) && this.robotRefillT > 0) {
      this.robotRefillT = Math.max(0, this.robotRefillT - dt);
      if (this.robotRefillT <= 0) {
        this.robotFuel = this.robotItem.flight || 0;
        MB.UI.toast('Баллон автоматически заправлен', 'good');
      }
    }
    if (MB.UI) MB.UI.setRobot(this.robotItem, this.robotFuel, this.robotActive, this.robotRefillT);
    const wcfg = cfg.water;
    const world = this.world;
    const overWater = !!(world && world.water &&
      !world.isOnIsland(this.pos.x, this.pos.z));
    this.waterY = world && world.water ? world.waterBaseY : 0;
    this.inWater = overWater && this.pos.y <= this.waterY + 0.35;
    this.groundY = overWater ? this.waterY - wcfg.floatLevel : 0;
    // Высота рельефа арены (террасы амфитеатра, платформы).
    if (world && !overWater && world.groundAt) {
      const surface = world.groundAt(this.pos.x, this.pos.z, this.pos.y);
      this.groundY = surface == null ? -1000 : surface;
    }
    // Скользкая арена (замёрзшее озеро Замороженного гиганта).
    this.setSlippery(world && world.theme ? world.theme.slippery : 0);
    if (world && world.hub) {
      const surface = world.hubGroundAt(this.pos.x, this.pos.z);
      this.groundY = surface == null ? -1000 : surface;
    }
    if (this.waterMsgCd > 0) this.waterMsgCd = Math.max(0, this.waterMsgCd - dt);
    if (!this.inWater) this.underwater = false;
    const sens = MB.Config.camera.sensitivity *
      ((MB.Game && MB.Game.settings ? MB.Game.settings.sensitivity : 1) || 1);
    const invert = MB.Game && MB.Game.settings ? MB.Game.settings.invertY : false;

    if (canControl) {
      const look = MB.Input.consumeMouse();
      this.yaw += look.dx * sens;
      this.pitch += look.dy * sens * (invert ? -1 : 1);
      const padLook = MB.Input.padLook;
      if (padLook && (padLook.x || padLook.y)) {
        const padCfg = MB.Config.gamepad || { lookSpeed: 2.6, lookSpeedY: 1.9 };
        this.yaw += (padLook.x || 0) * padCfg.lookSpeed * dt;
        this.pitch += (padLook.y || 0) * padCfg.lookSpeedY * dt * (invert ? -1 : 1);
      }
      this.pitch = MB.Utils.clamp(this.pitch, MB.Config.camera.minPitch, MB.Config.camera.maxPitch);
    } else {
      MB.Input.consumeMouse();
    }

    if (this.dead) {
      this.vel.y -= cfg.gravity * dt;
      this.pos.y = Math.max(0, this.pos.y + this.vel.y * dt);
      this.applyCamera();
      if (this.hand) this.hand.update(dt, false, 0);
      return;
    }

    const padMove = MB.Input.padMove || { x: 0, y: 0 };
    let ix = (MB.Input.down('KeyD') || MB.Input.down('ArrowRight') ? 1 : 0) -
      (MB.Input.down('KeyA') || MB.Input.down('ArrowLeft') ? 1 : 0) + (padMove.x || 0);
    let iz = (MB.Input.down('KeyW') || MB.Input.down('ArrowUp') ? 1 : 0) -
      (MB.Input.down('KeyS') || MB.Input.down('ArrowDown') ? 1 : 0) + (padMove.y || 0);
    const wishLen = Math.hypot(ix, iz);
    if (wishLen > 1) {
      ix /= wishLen;
      iz /= wishLen;
    }

    const fwd = this.getForward();
    const right = new BABYLON.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const wish = new BABYLON.Vector3(
      fwd.x * iz + right.x * ix, 0, fwd.z * iz + right.z * ix
    );
    if (wish.lengthSquared() > 0.0001) wish.normalize();

    this.shielding = canControl && !this.inWater &&
      (MB.Input.down('ControlLeft') || MB.Input.down('ControlRight'));
    let speed = cfg.speed * (this.mode === 'hub' ? (cfg.hubSpeed || 1) : 1) *
      (this.shielding ? cfg.shield.slow : 1) * this.slowFactor * this.freezeFactor *
      (this.speedMul == null ? 1 : this.speedMul) *
      (this.propertySpeedMul == null ? 1 : this.propertySpeedMul) *
      (this.artifactSpeedMul == null ? 1 : this.artifactSpeedMul) *
      (this.petSpeedMul == null ? 1 : this.petSpeedMul) *
      (this.winterBoost ? 1.15 : 1);
    if (this.inWater) speed *= wcfg.moveScale;
    // Лёд: выше максимальная скорость, но инерция сильнее (см. grip ниже).
    speed *= 1 + this.slippery * 0.35;

    if (canControl && this.dashCd <= 0 &&
      (MB.Input.pressedOnce('ShiftLeft') || MB.Input.pressedOnce('ShiftRight') ||
        MB.Input.clickedOnce(2))) {
      if (wish.lengthSquared() > 0.001) this.dashDir.copyFrom(wish);
      else this.dashDir.copyFrom(fwd);
      this.dashT = cfg.dash.duration;
      this.dashCd = cfg.dash.cooldown;
      this.invulnT = Math.max(this.invulnT, cfg.dash.iframes);
      MB.Audio.sfx('dash');
      MB.Effects.spark(this.pos.add(new BABYLON.Vector3(0, 0.9, 0)), '#d8f4ff', 8, 4);
      if (this.hooks.onDash) this.hooks.onDash();
    }

    if (this.dashT > 0) {
      this.dashT -= dt;
      const dashSpeed = cfg.dash.speed * (this.dashMul || 1);
      this.vel.x = this.dashDir.x * dashSpeed;
      this.vel.z = this.dashDir.z * dashSpeed;
      speed = dashSpeed;
    } else {
      const grip = Math.max(2.5, 14 * (1 - this.slippery * 0.9));
      this.vel.x = MB.Utils.damp(this.vel.x, wish.x * speed, grip, dt);
      this.vel.z = MB.Utils.damp(this.vel.z, wish.z * speed, grip, dt);
    }
    if (this.ultT > 0) {
      this.ultT -= dt;
      this.vel.x = this.ultDir.x * 26;
      this.vel.z = this.ultDir.z * 26;
    }

    if (this.elytra && !this.inWater) {
      // Элитры: планирование по направлению взгляда, без топлива.
      const upE = canControl && MB.Input.down('Space');
      const dive = canControl && (MB.Input.down('ControlLeft') ||
        MB.Input.down('ShiftLeft') || MB.Input.down('KeyC'));
      const lift = MB.Utils.clamp(-this.pitch * 16, -18, 10);
      this.vel.y = MB.Utils.damp(this.vel.y, lift + (upE ? 8 : 0) - (dive ? 10 : 0), 2.5, dt);
      this.vel.x = MB.Utils.damp(this.vel.x, fwd.x * 20, 2.0, dt);
      this.vel.z = MB.Utils.damp(this.vel.z, fwd.z * 20, 2.0, dt);
    } else if (this.petFly && !this.inWater) {
      const up = canControl && MB.Input.down('Space');
      const down = canControl && (MB.Input.down('ControlLeft') ||
        MB.Input.down('ControlRight') || MB.Input.down('KeyC') ||
        MB.Input.down('ShiftLeft'));
      let targetVy = 0;
      if (up) targetVy = 7.5;
      else if (down) targetVy = -7.5;
      this.vel.y = MB.Utils.damp(this.vel.y, targetVy, 8, dt);
    } else if (this.robotActive) {
      const up = canControl && MB.Input.down('Space');
      const down = canControl && (MB.Input.down('ControlLeft') || MB.Input.down('ControlRight') || MB.Input.down('KeyC'));
      let targetVy = 0;
      if (up) targetVy = 7.5;
      else if (down) targetVy = -7.5;
      this.vel.y = MB.Utils.damp(this.vel.y, targetVy, 8, dt);
    } else if (this.inWater) {
      const up = canControl && MB.Input.down('Space');
      const down = canControl &&
        (MB.Input.down('ControlLeft') || MB.Input.down('ControlRight') ||
          MB.Input.down('KeyC'));
      let targetVy = 0;
      if (up) targetVy = wcfg.swimSpeed;
      else if (down) targetVy = -wcfg.swimSpeed;
      else if (this.pos.y < this.groundY - 0.05) targetVy = wcfg.buoyancy;
      else if (this.pos.y > this.groundY + 0.25) targetVy = -wcfg.buoyancy * 0.6;
      this.vel.y = MB.Utils.damp(this.vel.y, targetVy, 7, dt);
    } else if (this.levitateT > 0) {
      // Аномалия гравитации: игрок висит в воздухе, затем падает.
      this.vel.y = MB.Utils.damp(this.vel.y, 0, 4, dt);
    } else {
      if (canControl && MB.Input.pressedOnce('Space') && this.pos.y <= this.groundY + 0.01) {
        this.vel.y = cfg.jump;
        MB.Audio.sfx('jump');
        if (this.hooks.onJump) this.hooks.onJump();
      }
      this.vel.y -= cfg.gravity * dt;
    }

    const prevX = this.pos.x;
    const prevZ = this.pos.z;
    this.pos.x += this.vel.x * dt;
    this.pos.z += this.vel.z * dt;
    this.pos.y += this.vel.y * dt;
    // Притяжение (водоворот Левиафана, аномалия Пустоты).
    if (this.pullT > 0 && this.pullVec && this.pullPower > 0) {
      this.pos.x += this.pullVec.x * this.pullPower * dt;
      this.pos.z += this.pullVec.z * this.pullPower * dt;
    }
    if (this.pos.y > this.fallPeak) this.fallPeak = this.pos.y;
    if (world && world.hub && !this.robotActive) {
      const clamped = world.hubClampPosition(this.pos.x, this.pos.z, prevX, prevZ);
      this.pos.x = clamped.x;
      this.pos.z = clamped.z;
      const surface = world.hubGroundAt(this.pos.x, this.pos.z);
      this.groundY = surface == null ? -1000 : surface;
      if (surface != null && this.pos.y <= surface + 0.08) {
        this.pos.y = surface;
        if (this.vel.y < 0) this.vel.y = 0;
        if (world.hubLastSafe) {
          world.hubLastSafe.x = this.pos.x;
          world.hubLastSafe.z = this.pos.z;
        }
      }
    }
    if (overWater && this.pos.y <= this.waterY + 0.35) this.inWater = true;
    if (this.inWater || this.robotActive) {
      this.fallPeak = Math.min(this.fallPeak, this.pos.y);
    }
    if (this.robotActive) {
      const flightBase = (world && world.hub) ? (world.hubBaseY || 0) : 0;
      this.pos.y = MB.Utils.clamp(this.pos.y, flightBase + 0.15, flightBase + 34);
      if (this.pos.y >= flightBase + 33.9 && this.vel.y > 0) this.vel.y = 0;
    } else if (this.inWater) {
      const seabedY = (world && world.seabedY ? world.seabedY : wcfg.seabed) + 1;
      this.pos.y = MB.Utils.clamp(this.pos.y, seabedY, this.waterY + 0.5);
      if (this.pos.y >= this.waterY + 0.5 && this.vel.y > 0) this.vel.y = 0;
    } else if (this.pos.y <= this.groundY) {
      const drop = this.fallPeak - this.groundY;
      this.pos.y = this.groundY;
      if (this.vel.y < 0) this.vel.y = 0;
      // Батуты паркура (башня ифрита, маршрут скорпиона).
      this.padCd = Math.max(0, (this.padCd || 0) - dt);
      const pad = world && world.jumpPadAt ? world.jumpPadAt(this.pos.x, this.pos.z) : null;
      let padBoosted = false;
      if (pad && this.padCd <= 0 && !this.dead) {
        padBoosted = true;
        this.padCd = 0.6;
        this.vel.y = pad.power || 15;
        this.fallPeak = this.pos.y;
        MB.Audio.sfx('jump');
        MB.Effects.spark(this.pos, '#8ef0ff', 8, 4);
      }
      // Урон от падения: нужен для слэма голема и аномалии Пустоты.
      if (drop > 7 && !padBoosted && !this.dead && this.mode === 'fight') {
        const fallDmg = Math.max(1, Math.round((drop - 7) * 3));
        this.hp = Math.max(0, this.hp - fallDmg);
        MB.Effects.shake(0.6);
        MB.UI.flash('#e8262a', 0.4);
        MB.Audio.sfx('hurt');
        MB.UI.toast('УРОН ОТ ПАДЕНИЯ: -' + fallDmg, 'bad');
        if (this.hooks.onHurt) this.hooks.onHurt(fallDmg, 'fall');
        if (this.hp <= 0) {
          this.hp = 0;
          this.dead = true;
          if (this.hooks.onDeath) this.hooks.onDeath();
        }
      }
      this.fallPeak = this.pos.y;
    }
    const b = this.bounds;
    this.pos.x = MB.Utils.clamp(this.pos.x, -b, b);
    this.pos.z = MB.Utils.clamp(this.pos.z, -b, b);
    // Препятствия арены (колонны Ифрита, завалы Скорпиона).
    if (world && world.resolveObstacles && this.mode === 'fight') {
      world.resolveObstacles(this.pos, 0.55);
    }
    // Коридор скорпиона: держим игрока между стенами.
    if (world && world.clampEscape && this.mode === 'fight') world.clampEscape(this.pos);

    this.moving = Math.hypot(this.vel.x, this.vel.z) > 0.8;
    this.updateWaterState(dt, wcfg);
    this.updateHazards(dt, world);
    // Бездна Пустоты: падение в пустоту убивает.
    if (world && world.theme && world.theme.abyss &&
      this.pos.y < -28 && !this.dead && this.mode === 'fight') {
      MB.UI.toast('ТЫ УПАЛ В БЕЗДНУ!', 'bad');
      this.instantKill('void');
    }

    this.handleWeapons(dt, canControl);
    this.applyCamera();

    if (this.hand) {
      this.hand.setBowVisible(this.weapon === 'bow' || this.bowCharging);
      this.hand.update(dt, this.moving, this.bowCharge);
    }
    if (this.steve && this.steve.root.isEnabled()) {
      this.steve.root.position.set(this.pos.x, this.pos.y, this.pos.z);
      this.steve.root.rotation.y = this.yaw;
      this.steve.update(dt, this.moving, this.t);
    }
  },

  // Опасные зоны арены: лава поджигает, мёд замедляет.
  updateHazards(dt, world) {
    if (!world || !world.hazardAt || this.mode !== 'fight' || this.dead) return;
    const hazard = world.hazardAt(this.pos.x, this.pos.z);
    if (!hazard) {
      this.hazardTick = 0;
      return;
    }
    // Мгновенная смерть: лава в арене магмового голема, бездна.
    if (hazard.instant) {
      MB.UI.toast('ТЫ УПАЛ В ЛАВУ!', 'bad');
      this.instantKill(hazard.kind || 'lava');
      return;
    }
    this.hazardTick = (this.hazardTick || 0) + dt;
    if (this.hazardTick < 0.4) return;
    this.hazardTick = 0;
    this.takeDamage(Math.max(1, Math.round((hazard.dps || 6) * 0.4)), hazard.kind || 'hazard');
    if (hazard.kind === 'lava' && this.applyBurn) this.applyBurn(2.5, 4);
    if (hazard.kind === 'honey' && this.applySlow) this.applySlow(1.5, 0.5);
    // Ядовитые гейзеры в коридоре скорпиона.
    if (hazard.kind === 'poison' && this.applyPoison) this.applyPoison(5, 2);
    MB.Effects.spark(
      this.pos.add(new BABYLON.Vector3(0, 0.4, 0)),
      hazard.kind === 'lava' ? '#ff7a3c' : '#ffd400', 5, 3
    );
  },

  updateWaterState(dt, wcfg) {
    if (this.inWater && !this.wasInWater) {
      MB.Effects.splash(new BABYLON.Vector3(this.pos.x, this.waterY + 0.05, this.pos.z), 1.4);
      MB.Effects.shake(0.22);
      if (this.waterMsgCd <= 0) {
        this.waterMsgCd = 4;
        MB.UI.toast('Ты в воде: Space — всплыть, Ctrl/C — нырнуть', 'info');
      }
    } else if (!this.inWater && this.wasInWater) {
      if (this.waterMsgCd <= 0) {
        this.waterMsgCd = 3;
        MB.UI.toast('Ты выбрался на берег', 'good');
      }
    }
    this.wasInWater = this.inWater;

    this.underwater = this.inWater &&
      (this.pos.y + MB.Config.player.eye) < this.waterY - 0.02;
    if (this.underwater) {
      this.oxygen = Math.max(0, this.oxygen - wcfg.oxygenDrain * dt);
      if (this.oxygen <= 0) {
        this.drownT += dt;
        if (this.drownT >= 1) {
          this.drownT = 0;
          this.takeDamage(wcfg.oxygenDamage, 'drown');
          MB.UI.flash('#0a3a52', 0.5);
          if (this.waterMsgCd <= 0) {
            this.waterMsgCd = 3;
            MB.UI.toast('КИСЛОРОД ЗАКОНЧИЛСЯ — ВСПЛЫВАЙ!', 'bad');
          }
        }
      } else {
        this.drownT = 0;
      }
    } else {
      this.oxygen = Math.min(this.oxygenMax, this.oxygen + wcfg.oxygenRefill * dt);
      this.drownT = 0;
    }
  },

  fireRobotLaser() {
    if (!this.robotItem || !this.robotItem.laser || this.robotLaserCd > 0 || this.dead) return;
    this.robotLaserCd = 0.85;
    const laser = this.robotItem.laser;
    const origin = this.getEyePosition();
    const dir = this.getAimDir();
    const end = origin.add(dir.scale(46));
    MB.Effects.beam(origin, end, laser.color || '#8ef0ff', 0.22);
    MB.Effects.spark(end, laser.color || '#8ef0ff', 12, 7);
    MB.Audio.sfx('laser');
    MB.Effects.shake(0.25);
    if (this.hooks.onLaser) {
      this.hooks.onLaser({
        damage: Math.max(0, Math.round(laser.damage * this.damageScale())),
        color: laser.color, origin: origin, dir: dir
      });
    }
  },

  handleWeapons(dt, canControl) {
    const cfg = MB.Config.player;

    if (MB.Input.pressedOnce('KeyT') && this.mode === 'fight' && !this.dead) {
      this.thirdPerson = !this.thirdPerson;
      this.hand.root.setEnabled(!this.thirdPerson);
      this.steve.root.setEnabled(this.thirdPerson);
      this.hand.setBowVisible(this.weapon === 'bow');
      MB.UI.toast(this.thirdPerson ? 'Вид от третьего лица' : 'Вид от первого лица', 'info');
    }

    if (canControl && MB.Input.pressedOnce('KeyV')) {
      this.useUltimate();
    }

    if (canControl && this.robotItem && MB.Input.pressedOnce('KeyB')) {
      if (this.hooks.onBalloon) this.hooks.onBalloon(this.robotItem);
    }
    if (canControl && this.robotItem && this.robotItem.laser && MB.Input.pressedOnce('KeyF')) {
      this.fireRobotLaser();
    }

    if (canControl && (MB.Input.pressedOnce('Digit1') || MB.Input.pressedOnce('Numpad1'))) {
      this.setWeapon('sword');
    }
    if (canControl && (MB.Input.pressedOnce('Digit2') || MB.Input.pressedOnce('Numpad2'))) {
      this.setWeapon('bow');
    }

    if (this.weapon === 'sword') {
      this.bowCharging = false;
      this.bowCharge = 0;
      if (canControl && MB.Input.mouse[0] && this.swordCd <= 0) {
        this.swordCd = cfg.sword.cooldown;
        this.hand.swing();
        MB.Audio.sfx('swing');
        if (this.hooks.onMelee) {
          this.hooks.onMelee({
            damage: this.swordDamage(),
            range: cfg.sword.range,
            arc: cfg.sword.arc,
            origin: this.getEyePosition(),
            dir: this.getForward()
          });
        }
      }
      this.hand.setBowVisible(false);
    } else if (this.bowMode === 'minigun') {
      // Миниган: очередь при зажатой кнопке, 3 урона за патрон.
      this.bowCharging = false;
      this.bowCharge = 0;
      const mg = cfg.minigun || { damage: 3, cooldown: 0.05, speed: 70 };
      if (canControl && MB.Input.mouse[0] && this.bowCd <= 0) {
        this.bowCd = mg.cooldown;
        const damage = Math.max(0, Math.round(mg.damage * this.damageScale()));
        MB.Audio.sfx('bow');
        if (this.hooks.onShoot) {
          this.hooks.onShoot({
            mode: 'minigun',
            damage: damage,
            speed: mg.speed,
            origin: this.getEyePosition(),
            dir: this.getAimDir(),
            charge: 1,
            quiver: null
          });
        }
      }
      this.hand.setBowVisible(true);
    } else {
      const wantBow = canControl && !!MB.Input.mouse[0];
      if (wantBow) {
        this.bowCharging = true;
        this.bowCharge = Math.min(1, this.bowCharge + dt / cfg.bow.chargeTime);
      } else if (this.bowCharging) {
        const charge = this.bowCharge;
        this.bowCharging = false;
        this.bowCharge = 0;
        if (canControl && this.bowCd <= 0) {
          const shotgun = this.bowMode === 'shotgun';
          const sg = cfg.shotgun || { cooldown: 0.85, speed: 42 };
          this.bowCd = shotgun ? sg.cooldown : cfg.bow.cooldown;
          const damage = Math.max(0, Math.round(
            MB.Utils.lerp(cfg.bow.minDamage, cfg.bow.maxDamage, charge) *
            (this.bowMul == null ? 1 : this.bowMul) * this.damageScale()
          ));
          MB.Audio.sfx('bow');
          if (this.hooks.onShoot) {
            this.hooks.onShoot({
              mode: shotgun ? 'shotgun' : 'bow',
              damage: damage,
              speed: shotgun ? sg.speed : cfg.bow.speed,
              origin: this.getEyePosition(),
              dir: this.getAimDir(),
              charge: charge,
              quiver: shotgun ? null : this.quiverItem
            });
          }
        }
      }
      this.hand.setBowVisible(true);
    }

    if (canControl && MB.Input.pressedOnce('KeyE') && this.potions > 0 && this.potionCd <= 0) {
      this.potions -= 1;
      this.potionCd = cfg.potion.cooldown;
      const healed = cfg.potion.full ? this.heal(this.maxHp) : this.heal(cfg.potion.heal);
      MB.Audio.sfx('potion');
      MB.Effects.spark(this.pos.add(new BABYLON.Vector3(0, 1, 0)), '#ff5d6c', 10, 3);
      if (this.hooks.onPotion) this.hooks.onPotion(healed, this.potions);
      if (MB.Quests) MB.Quests.track('potion', 1);
    }
  },

  useUltimate() {
    if (this.noSword) {
      MB.UI.toast('УЛЬТА МЕЧА ЗАПРЕЩЕНА В ЭТОМ БОЮ', 'warn');
      return;
    }
    const weapon = this.activeSword();
    const ult = weapon && weapon.ult;
    if (!ult) {
      MB.UI.toast('У этого меча нет ульты', 'warn');
      return false;
    }
    if (this.ultCd > 0) {
      MB.UI.toast('Ульта перезаряжается: ' + this.ultCd.toFixed(1) + ' с', 'warn');
      return false;
    }
    const dir = this.getForward();
    this.ultDir.copyFrom(dir);
    this.ultT = 0.2;
    this.ultCd = ult.cooldown;
    this.invulnT = Math.max(this.invulnT, 0.4);
    if (ult.ignoreHits) this.ignoreHits = ult.ignoreHits;
    const origin = this.getEyePosition();
    const target = new BABYLON.Vector3(
      this.pos.x + dir.x * ult.range,
      this.pos.y + 1.2,
      this.pos.z + dir.z * ult.range
    );
    MB.Effects.beam(origin, target, weapon.color || '#8ef0ff', 0.35);
    MB.Effects.spark(origin, weapon.color || '#8ef0ff', 18, 7);
    MB.Effects.shake(0.65);
    MB.Audio.sfx('laser');
    MB.UI.toast(ult.name + '!', 'good');
    if (this.hooks.onUltimate) {
      this.hooks.onUltimate({
        name: ult.name,
        damage: Math.max(0, Math.round(ult.damage * this.damageScale())),
        range: ult.range,
        arc: ult.arc || 1.6,
        type: ult.type || null,
        dir: dir,
        origin: origin,
        color: weapon.color || '#8ef0ff'
      });
    }
    if (MB.Quests) MB.Quests.track('ult', 1);
    return true;
  },

  applyCamera() {
    if (this.mode === 'menu') return;
    const shake = MB.Effects.offset();
    if (!this.thirdPerson) {
      this.camera.position.set(
        this.pos.x + shake.x,
        this.pos.y + MB.Config.player.eye + shake.y,
        this.pos.z + shake.z
      );
      this.camera.rotation.set(this.pitch, this.yaw, 0);
    } else {
      const back = new BABYLON.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
      const dist = MB.Config.camera.thirdDistance;
      this.camera.position.set(
        this.pos.x + back.x * dist + shake.x,
        this.pos.y + MB.Config.camera.thirdHeight + shake.y,
        this.pos.z + back.z * dist + shake.z
      );
      this.camera.setTarget(new BABYLON.Vector3(this.pos.x, this.pos.y + 1.4, this.pos.z));
    }
  }
};
