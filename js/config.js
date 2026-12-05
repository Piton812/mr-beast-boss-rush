/* ============================================================================
   config.js — настройки и баланс «MR BEAST: БОСС-РАШ».
   Все числа, которые хочется крутить, живут здесь.
   ========================================================================== */
window.MB = window.MB || {};

MB.Config = {
  version: '1.0.0',
  title: 'MR BEAST: БОСС-РАШ',
  subtitle: 'ЧЕЛЛЕНДЖ МИСТЕРА БИСТА',
  adminPassword: '17092014',
  adminPassHash: 'a9d449a41bdad87c7b3813cf8ded9fc4da0277facc1dc26c7118bed66eb19e71',
  adminOwnerHash: '79b74d540120c31048588047b4f189fe87c64c2a117095d9715a21aa719d9ac2',

  // ---------- Экономика челленджа ----------
  reward: 10000,          // долларов за каждого побеждённого босса
  attempts: 1,            // попыток на весь забег
  maxAttempts: 1,         // дополнительных попыток нет
  hitsToDie: 10,          // сколько «сердец» у игрока (для HUD)

  // ---------- Игрок ----------
  player: {
    maxHp: 100,
    radius: 0.42,
    height: 1.8,
    eye: 1.62,

    speed: 9,
    hubSpeed: 6,
    accel: 52,
    jump: 9,
    gravity: 23,

    sword: { damage: 40, range: 6.5, arc: 1.3, cooldown: 0.45, knock: 1.2 },
    bow: { minDamage: 18, maxDamage: 55, chargeTime: 0.8, cooldown: 0.5, speed: 55 },
    // Обрез (класс «Охотник»): дробь вместо одной стрелы.
    shotgun: { pellets: 7, pelletMul: 0.45, spread: 0.14, life: 0.55, cooldown: 0.85, speed: 42 },
    // Миниган (класс «Ветеран»): очередь при зажатой кнопке.
    minigun: { damage: 3, cooldown: 0.05, spread: 0.03, speed: 70, life: 1.6 },
    dash: { speed: 24, duration: 0.22, cooldown: 1.5, iframes: 0.3 },
    shield: { slow: 0.45, reduce: 0.75 },
    potion: { count: 5, heal: 100, full: true, cooldown: 1.1 },
    invulnAfterHit: 0.6,

    // ---------- Вода: плавание, ныряние и кислород ----------
    water: {
      floatLevel: 1.0,      // тело погружено на столько ниже поверхности
      swimSpeed: 5.5,       // скорость всплытия и погружения
      moveScale: 0.65,      // горизонтальная скорость в воде
      buoyancy: 2.2,        // мягкое возвращение к ватерлинии
      oxygenMax: 100,
      oxygenDrain: 2.5,     // ≈40 секунд под водой
      oxygenRefill: 12,     // восстановление на поверхности
      oxygenDamage: 7,      // урон в секунду при нуле кислорода
      seabed: -11           // глубина дна вокруг острова
    }
  },

  // ---------- Боссы ----------
  boss: {
    phase2: 0.5,            // доля HP, на которой включается вторая фаза
    enrage: 0.2,            // доля HP, на которой босс впадает в ярость
    introTime: 2.4,         // секунд на карточку босса
    startDelay: 0.8,        // пауза перед первой атакой после интро
    // Кат-сцена Крота: скоростная поездка над пропастью, прыжок в вагонетку,
    // 10 секунд взрывов, динамит и падение в бездну.
    moleCinematic: {
      duration: 23.6,
      explosions: 12,
      // Вагонетка едет в 3 раза быстрее прежнего и в 4 раза дольше:
      // 119 единиц за 21.6 с ≈ 5.5 ед/с против прежних 1.84 ед/с.
      rideStartZ: 34,
      rideEndZ: -85,
      rideSpeedScale: 3,
      jumpAt: 3.6,
      boomStart: 5.6,
      boomEnd: 20.2,
      throwAt: 20.6,
      fallAt: 21.6,
      chasm: { railY: 12, depth: 40, halfWidth: 13 }
    },
    minionLimit: 8,
    speedScale: 0.2,        // все боссы двигаются в 5 раз медленнее
    attackRateScale: 2.0,   // атаки реже (в 2 раза), чтобы бой не был пассивным
    zoneTick: 0.35          // как часто зоны урона (молнии, огонь, корни) бьют игрока
  },

  // ---------- Мир ----------
  arena: {
    half: 40,               // базовый размер, если у арены не указан свой
    wall: 2.0,
    hubHalf: 29,
    spawnOffset: 0.55
  },

  // ---------- Камера ----------
  camera: {
    fov: 1.2,
    minZ: 0.05,
    maxZ: 1400,
    sensitivity: 0.0022,
    minPitch: -1.25,
    maxPitch: 1.25,
    thirdDistance: 6.5,
    thirdHeight: 3.2
  },

  // ---------- Геймпад ----------
  gamepad: {
    deadzone: 0.22,
    lookSpeed: 2.6,
    lookSpeedY: 1.9
  },

  // ---------- Музыка ----------
  music: {
    enabled: true,
    volume: 0.45,
    // Трек: cYsmix — Peer Gynt (Newgrounds, CC BY-SA).
    track: 'audio/cysmix-peer-gynt.mp3',
    menuTrack: 'audio/cysmix-peer-gynt.mp3',
    fightTrack: 'audio/cysmix-peer-gynt.mp3',
    credit: 'cYsmix — Peer Gynt',
    creditUrl: 'https://www.newgrounds.com/audio/listen/724710'
  },

  // ---------- Качество графики ----------
  quality: {
    shadows: true,
    shadowSize: 1024,
    glow: true,
    fog: true,
    maxPixelRatio: 1,
    lowFps: 30,
    safeMode: false
  },

  // ---------- Сенсорное управление (телефон) ----------
  touch: {
    lookScale: 2.2,      // множитель свайпа для обзора
    deadzone: 0.18       // мёртвая зона джойстика
  },

  // ---------- Ключи localStorage ----------
  save: {
    best: 'mb_best_cash',
    total: 'mb_total_earned',
    runs: 'mb_runs',
    kills: 'mb_kills',
    settings: 'mb_settings',
    profile: 'mb_profile',
    quests: 'mb_quests_v1',
    daily: 'mb_daily_v1'
  },

  // ---------- Палитра интерфейса ----------
  colors: {
    gold: '#ffd400',
    red: '#e8262a',
    green: '#3ddc84',
    money: '#8ef0a1',
    ink: '#0b0d12'
  }
};
