/* ============================================================================
   data.js — ростер: 10 боссов первого этажа, 4 босса этажа Карла,
   5 титанов третьего этажа и 6 исполинов четвёртого, 25 арен.
   Максимальный приз: 25 × $10 000 = $250 000.
   ========================================================================== */
window.MB = window.MB || {};

MB.Data = {
  story: ['fire_dragon', 'leviathan'],
  portals: [
    'stone_golem', 'giant_bee', 'necromancer', 'zeus',
    'void_panther', 'ancient_ent', 'ice_knight'
  ],
  secret: ['contract_keeper'],

  // Второй этаж открывается после победы над всеми боссами первого.
  floor2: ['dirt_army', 'traffic_robot', 'mole', 'godzilla'],
  floor2ComingSoon: 0,

  // Третий этаж: этаж титанов + режим болельщика.
  floor3: ['buff_villager', 'end_assassin', 'bandit_airship', 'inferno_titan', 'ender_dragon_titan'],
  floor3ComingSoon: 0,

  // Четвёртый этаж: этаж рун — шесть исполинов.
  floor4: ['rune_golem', 'sand_worm', 'mantis', 'scorpion', 'kraken', 'magma_golem'],
  floor4ComingSoon: 0,

  // Все этажи доступны с самого начала (лифт в хабе).
  floors: [
    {
      index: 1, title: 'ЭТАЖ 1', subtitle: '10 БОССОВ · КЛАССИКА',
      bosses: ['fire_dragon', 'leviathan', 'stone_golem', 'giant_bee', 'necromancer',
        'zeus', 'void_panther', 'ancient_ent', 'ice_knight', 'contract_keeper'],
      comingSoon: 0
    },
    {
      index: 2, title: 'ЭТАЖ КАРЛА', subtitle: '4 БОССА · ДЁРН, ТРАФИК, КРОТ, ГОДЗИЛЛА',
      bosses: ['dirt_army', 'traffic_robot', 'mole', 'godzilla'],
      comingSoon: 0
    },
    {
      index: 3, title: 'ЭТАЖ ТИТАНОВ', subtitle: '5 БОССОВ · РЕЖИМ БОЛЕЛЬЩИКА',
      bosses: ['buff_villager', 'end_assassin', 'bandit_airship', 'inferno_titan', 'ender_dragon_titan'],
      comingSoon: 0, spectator: true
    },
    {
      index: 4, title: 'ЭТАЖ РУН', subtitle: '6 БОССОВ · РУНЫ, ПЕСОК, МАГМА',
      bosses: ['rune_golem', 'sand_worm', 'mantis', 'scorpion', 'kraken', 'magma_golem'],
      comingSoon: 0
    }
  ],

  // Составы для режима наблюдателя (сколько «игроков» против босса).
  // Порядок ключей = порядок карточек в панели наблюдателя.
  spectator: {
    buff_villager: 1,
    end_assassin: 10,
    bandit_airship: 25,
    inferno_titan: 50,
    ender_dragon_titan: 100
  },

  bosses: {
    fire_dragon: {
      id: 'fire_dragon', name: 'Огненный дракон', short: 'ДРАКОН',
      hp: 2200, difficulty: 2, arena: 'volcano', ai: 'fire_dragon',
      radius: 9, scale: 2.6, color: '#d95f1e', accent: '#ff9a3c',
      arrowMul: 0.55, meleeMul: 1.35,
      desc: 'Тёмно-красный дракон с крыльями, сегментированным хвостом и светящейся пастью. Залпы фаерболов по дуге поджигают арену, дыхание с воздуха оставляет огненные зоны, пикирование отбрасывает. Огненные торнадо движутся по арене, а меч по брюху наносит повышенный урон.'
    },
    leviathan: {
      id: 'leviathan', name: 'Левиафан', short: 'ЛЕВИАФАН',
      hp: 3200, difficulty: 5, arena: 'lagoon', ai: 'leviathan',
      radius: 11, scale: 2.4, color: '#1d4ed8', accent: '#4dc9ff',
      desc: 'Головоногий гигант в затопленной лагуне: водяной вал сбивает с платформ в воду, чернильное облако ослепляет, водоворот затягивает на глубину, а остров он откусывает секторами.'
    },
    stone_golem: {
      id: 'stone_golem', name: 'Колоссальный каменный голем', short: 'ГОЛЕМ',
      hp: 5200, difficulty: 3, arena: 'quarry', ai: 'stone_golem',
      radius: 10, scale: 3.2, color: '#6f7377', accent: '#8a8d92',
      arrowRange: 24, arrowRangeMul: 0.25,
      desc: 'Гигант из замшелого булыжника и глубинного сланца с руническими прожилками. Бьёт обеими руками с подбросом, вырывает валуны из арены и устраивает землетрясение с замедлением. С дальней дистанции стрелы почти не пробивают камень — нужно подойти ближе.'
    },
    giant_bee: {
      id: 'giant_bee', name: 'Гигантская пчела', short: 'ПЧЕЛА',
      hp: 5200, difficulty: 4, arena: 'hive', ai: 'giant_bee',
      radius: 6, scale: 3.2, color: '#f2b544', accent: '#ffe36a',
      desc: 'Королева улья в десять раз больше обычной пчелы. Выпускает волны пчёл-миньонов, таранит жалом с ядом и разбрызгивает мёд, сковывающий движение.'
    },
    necromancer: {
      id: 'necromancer', name: 'Некромант', short: 'НЕКРОМАНТ',
      hp: 5200, difficulty: 4, arena: 'graveyard', ai: 'necromancer',
      radius: 5.5, scale: 2.5, color: '#6a5236', accent: '#4d8dff',
      desc: 'Скелет в рваной мантии с костяным посохом. Поднимает волны нежити, пускает самонаводящиеся сферы с иссушением и слепотой, а от удара вплотную ускользает телепортом.'
    },
    zeus: {
      id: 'zeus', name: 'Зевс', short: 'ЗЕВС',
      hp: 5000, difficulty: 5, arena: 'olympus', ai: 'zeus',
      radius: 6, scale: 2.4, color: '#dfe8ff', accent: '#ffe36a',
      desc: 'Громовержец с двумя молниями. Призывает молнии с упреждением, пускает электрические заряды с замедлением, делает грозовой рывок с ударной волной и вызывает грозу. След молнии жжёт 5 секунд, а стена тока пересекает всю арену.'
    },
    void_panther: {
      id: 'void_panther', name: 'Пустотная пантера', short: 'ПАНТЕРА',
      hp: 5000, difficulty: 4, arena: 'void_cave', ai: 'void_panther',
      radius: 7, scale: 3.6, color: '#2a1e3a', accent: '#b06cff',
      desc: 'Чёрная пантера с фиолетовыми глазами и когтями. Прыгает, бьёт когтями с кровотечением, кусает и швыряет игрока. На половине HP уходит в пещеру.'
    },
    ancient_ent: {
      id: 'ancient_ent', name: 'Древний энт', short: 'ЭНТ',
      hp: 5000, difficulty: 5, arena: 'dark_forest', ai: 'ancient_ent',
      radius: 8, scale: 1.8, color: '#6a5636', accent: '#7aff9a',
      arrowMul: 0.5, fireWeakness: 1.5,
      desc: 'Исполинское дерево с грибами и зелёной плесенью. Выпускает корневые шипы, призывает саженцев и криперов, бьёт по земле с отбрасыванием. Корпус защищён от обычных стрел, но огонь и огненный меч наносят повышенный урон.'
    },
    ice_knight: {
      id: 'ice_knight', name: 'Замороженный гигант', short: 'ЛЕДЯНОЙ ГИГАНТ',
      hp: 5600, difficulty: 5, arena: 'ice_castle', ai: 'ice_knight',
      radius: 6.5, scale: 2.4, color: '#26324a', accent: '#8ef0ff',
      desc: 'Король из полупрозрачного синего льда и плотного снега с ледяной короной и двуручным клинком. Вызывает шипы по линии, накрывает арену бураном и бьёт размашистым ударом.'
    },
    contract_keeper: {
      id: 'contract_keeper', name: 'Мерзость Пустоты', short: 'ПУСТОТА',
      hp: 7000, difficulty: 5, arena: 'void_dimension', ai: 'contract_keeper',
      radius: 8, scale: 2.6, color: '#3a2b52', accent: '#b06cff',
      desc: 'Финальный босс: многорукое существо из обсидиана и бедрока с левитирующими фрагментами тела. Подбрасывает аномалией гравитации, разрушает укрытия лучом Пустоты и в ярости комбинирует телепорт, фантомов и взрывные сферы.'
    },

    // ---------- Второй этаж: этаж Карла ----------
    dirt_army: {
      id: 'dirt_army', name: 'Дёрновая армия', short: 'АРМИЯ ДЁРНА',
      hp: 100, difficulty: 2, arena: 'dirt_field', ai: 'dirt_army',
      radius: 2.2, scale: 1, color: '#6b8f3a', accent: '#7aff9a',
      army: true, units: 100, floor: 2,
      desc: 'Не один босс, а армия из 100 дёрновых блоков. Каждый дёрн выдерживает 3 удара любым мечом и снимает 3 здоровья даже через броню.'
    },
    traffic_robot: {
      id: 'traffic_robot', name: 'Трафик робот', short: 'ТРАФИК',
      hp: 7000, difficulty: 5, arena: 'robot_yard', ai: 'traffic_robot',
      radius: 5.5, scale: 1, color: '#2f6fd0', accent: '#ffd400',
      floor: 2,
      desc: 'Огромный трафик-робот в синей форме с жёлтой лентой и красным знаком STOP!. Бьёт знаком, взлетает на красном пропеллере и обстреливает замедляющими снарядами, а затем обрушивает гигантские глыбы.'
    },

    // ---------- Второй этаж: новые боссы ----------
    mole: {
      id: 'mole', name: 'Крот', short: 'КРОТ',
      hp: 3000, difficulty: 3, arena: 'mole_pit', ai: 'mole',
      radius: 1.6, scale: 0.26, color: '#7d7d84', accent: '#c9a24a', floor: 2,
      introCinematic: 'minecart',
      desc: 'Серый крот-шахтёр с киркой и динамитом за спиной. Появляется из вагонетки: всё взрывается, и ты падаешь в яму. Разгон сносит три сердца, во второй фазе сверху падают вагонетки с динамитом.'
    },
    godzilla: {
      id: 'godzilla', name: 'Годзилла', short: 'ГОДЗИЛЛА',
      hp: 6000, difficulty: 5, arena: 'godzilla_city', ai: 'godzilla',
      radius: 12, scale: 3.4, color: '#15151c', accent: '#b06cff', floor: 2,
      restrictions: { onlyBow: true, noSword: true, noRobot: true, elytra: true },
      desc: 'Чёрная громадина с фиолетовыми глазами и пастью. Бьёт когтями и прыгает, как пантера, а во второй фазе стреляет фиолетовым лучом. Бой только на элитрах и с луком.'
    },

    // ---------- Третий этаж: этаж титанов ----------
    buff_villager: {
      id: 'buff_villager', name: 'Качок-житель', short: 'КАЧОК',
      hp: 1000, difficulty: 3, arena: 'villager_gym', ai: 'buff_villager',
      radius: 1.1, scale: 1.9, color: '#c68b59', accent: '#8ef0a1', floor: 3,
      desc: 'Накачанный житель с длинным носом, кубиками пресса и пляжным мячом. Вдвое выше игрока, ширина как у игрока, 1000 HP. Бьёт рукой и кидает мяч, который отскакивает от земли.'
    },
    end_assassin: {
      id: 'end_assassin', name: 'Убийца Края', short: 'УБИЙЦА',
      hp: 6000, difficulty: 5, arena: 'end_wastes', ai: 'end_assassin',
      radius: 1.2, scale: 0.3, color: '#14101f', accent: '#b06cff', floor: 3,
      desc: 'Чёрный силуэт с фиолетовыми глазами, длинным мечом и колчаном на спине. Прыжок с вращением даёт волну, рывок оставляет след, а после телепорта он рисует кольца и бьёт молнией. Во второй фазе накрывает арену туманом на 10 секунд.'
    },
    bandit_airship: {
      id: 'bandit_airship', name: 'Дирижабль разбойников', short: 'ДИРИЖАБЛЬ',
      hp: 10000, difficulty: 5, arena: 'bandit_sky', ai: 'bandit_airship',
      radius: 14, scale: 3.0, color: '#3a3340', accent: '#ff7a3c', floor: 3,
      winCondition: 'cannon',
      desc: 'Дирижабль под флагом разбойников сбрасывает бандитов. Стрелять по нему из лука бесполезно: фейерверки нужно затаскивать в пушку и целиться в небо — одно попадание снимает 1000 HP.'
    },
    inferno_titan: {
      id: 'inferno_titan', name: 'Гигантский титан Ифрит', short: 'ИФРИТ',
      hp: 9999, difficulty: 5, arena: 'nether_tower', ai: 'inferno_titan',
      radius: 10, scale: 3.2, color: '#3a1a10', accent: '#ffd400', floor: 3,
      winCondition: 'water-button', stationary: true, spawn: { x: -24, z: 0 },
      restrictions: { noRobot: true },
      desc: 'Огромный ифрит с черепом-рогачом, светящимися палками и обугленной корой. Швыряет взрывающиеся палки с фитилём на 5 секунд и огненные шары. Победа — паркур на башню и кнопка воды на самом верху.'
    },
    ender_dragon_titan: {
      id: 'ender_dragon_titan', name: 'Гигантский титан дракон Края', short: 'ДРАКОН КРАЯ',
      hp: 6000, difficulty: 5, arena: 'end_dimension', ai: 'ender_dragon_titan',
      radius: 14, scale: 3.4, color: '#100c18', accent: '#b06cff', floor: 3,
      winCondition: 'crystals',
      restrictions: { noRobot: true },
      immune: ['arrow'],
      desc: 'Исполин с чёрной чешуёй и фиолетовым пузом: лук не пробивает броню. Лазеры окружают игрока — спасает только рывок. После этого открываются кристаллы (10 ударов мечом), а разрушенный кристалл снимает барьер с Сердца Края: каждый удар по сердцу — 300 урона дракону.'
    },

    // ---------- Четвёртый этаж: этаж рун ----------
    rune_golem: {
      id: 'rune_golem', name: 'Рунный голем', short: 'РУННЫЙ ГОЛЕМ',
      hp: 8000, difficulty: 5, arena: 'rune_hall', ai: 'rune_golem',
      radius: 10, scale: 1.6, color: '#3a3f47', accent: '#4dc9ff', floor: 4,
      shieldUntil: 'runes', simBonus: 1.6,
      desc: 'Огромный железный голем с рунами на коленях, руках и плечах и чёрным рунным мечом. Пока руны целы, стрелы не наносят урона: в каждую руну нужно попасть 4 раза. После этого голем падает, и по его мечу можно забраться, чтобы расстрелять глаза.'
    },
    sand_worm: {
      id: 'sand_worm', name: 'Пустынный червь', short: 'ЧЕРВЬ',
      hp: 6500, difficulty: 4, arena: 'desert_dunes', ai: 'sand_worm',
      radius: 6, scale: 2.0, color: '#e0cf9a', accent: '#c9a24a', floor: 4,
      desc: 'Очень длинный песчаный червь с зубами вместо лица. Почти всегда выныривает из песка: прыгает на игрока и вылетает вверх. Во второй фазе меняет форму и бьёт только по прямой, без прыжков.'
    },
    mantis: {
      id: 'mantis', name: 'Богомол', short: 'БОГОМОЛ',
      hp: 7000, difficulty: 5, arena: 'jungle', ai: 'mantis',
      radius: 7, scale: 2.0, color: '#2f7a3a', accent: '#ff8a3c', floor: 4,
      minionLimit: 50, shieldWhileMinions: true,
      desc: 'Гигантский богомол с оранжевыми глазами. Сначала выпускает 50 помощников — пока они живы, он неуязвим. Первая фаза: стоит и стреляет кислотой. Вторая: прыгает по арене, бьёт когтем, а под ним остаётся яд на 5 секунд.'
    },
    scorpion: {
      id: 'scorpion', name: 'Скорпион', short: 'СКОРПИОН',
      hp: 9999, difficulty: 5, arena: 'cave_rock', ai: 'scorpion',
      radius: 6, scale: 2.2, color: '#1a1a20', accent: '#b06cff', floor: 4,
      winCondition: 'dynamite', speedMul: 2.2, spawn: { x: 0, z: 26 },
      desc: 'Огромный чёрный скорпион с жалом и клешнями. Он не атакует и медленнее игрока — от него надо убегать по коридору длиной 560 м с гейзерами и камнепадом. В конце маршрута на скале висит динамит: попади в него, и скала обрушится на скорпиона. Не успел — смерть.'
    },
    kraken: {
      id: 'kraken', name: 'Кракен', short: 'КРАКЕН',
      hp: 7500, difficulty: 5, arena: 'pirate_ship', ai: 'kraken',
      radius: 12, scale: 2.4, color: '#2f6fd0', accent: '#b06cff', floor: 4,
      stationary: true, simBonus: 1.5,
      desc: 'Гигантская синяя рука с зубастой ладонью и щупальцами, усеянными фиолетовыми шипами. Стоит у корабля: хлещет щупальцами по палубе, разливает яд, а во второй фазе кидает пузыри, которые наносят урон.'
    },
    magma_golem: {
      id: 'magma_golem', name: 'Магмовый голем', short: 'МАГМА',
      hp: 9000, difficulty: 5, arena: 'magma_pit', ai: 'magma_golem',
      radius: 15, scale: 1.15, color: '#141418', accent: '#ff7a3c', floor: 4,
      speedMul: 0.45, spawn: { x: 0, z: 18 }, stationary: true, simBonus: 1.5,
      desc: 'Самый большой босс: чёрная скала с оранжевыми трещинами и одним глазом, стоит у лавы. Кулак сносит три сердца сквозь любую броню, во второй фазе — огонь из глаза и рука с каменной наковальней, в третьей с неба падают магмовые шары.'
    }
  },

  // ---------- Кейсы: мечи и броня ----------
  cases: {
    swords: {
      id: 'swords', name: 'КЕЙС МЕЧЕЙ', kind: 'sword', icon: '⚔',
      cost: 20000, color: '#8ef0ff',
      desc: 'Случайный меч. Чем выше редкость — тем сильнее удар и ульта.',
      items: [
        {
          id: 'diamond_sword', kind: 'sword', name: 'Алмазный меч',
          rarity: 'common', rarityName: 'ОБЫЧНЫЙ', color: '#4de8d0',
          weight: 50, damage: 52,
          desc: 'Крепкий клинок с ультой «ПОРЫВ».',
          ult: { name: 'ПОРЫВ', damage: 65, range: 10, arc: 1.5, cooldown: 9 }
        },
        {
          id: 'netherite_sword', kind: 'sword', name: 'Незеритовый меч',
          rarity: 'uncommon', rarityName: 'НЕОБЫЧНЫЙ', color: '#9fb4c8',
          weight: 40, damage: 66,
          desc: 'Тяжелее алмазного и бьёт больнее.',
          ult: { name: 'ТЯЖЁЛЫЙ ПОРЫВ', damage: 82, range: 10, arc: 1.6, cooldown: 9 }
        },
        {
          id: 'emerald_sword', kind: 'sword', name: 'Изумрудный меч',
          rarity: 'rare', rarityName: 'РЕДКИЙ', color: '#4de8a0',
          weight: 20, damage: 75,
          desc: 'Изумрудный клинок — сильнее незеритового, но слабее аметистового.',
          ult: { name: 'ИЗУМРУДНЫЙ ПОРЫВ', damage: 92, range: 11, arc: 1.65, cooldown: 9 }
        },
        {
          id: 'amethyst_sword', kind: 'sword', name: 'Аметистовый меч',
          rarity: 'epic', rarityName: 'ЭПИЧЕСКИЙ', color: '#b06cff',
          weight: 30, damage: 84,
          desc: 'Урон выше, появляется ульта «Порыв вперёд».',
          ult: { name: 'ПОРЫВ', damage: 100, range: 11, arc: 1.6, cooldown: 9, ignoreHits: 0 }
        },
        {
          id: 'crimson_sword', kind: 'sword', name: 'Багряный меч',
          rarity: 'mythic', rarityName: 'МИФИЧЕСКИЙ', color: '#ff3b3b',
          weight: 20, damage: 108,
          desc: 'Сильнее эпического меча, мощная ульта.',
          ult: { name: 'БАГРЯНЫЙ ПОРЫВ', damage: 130, range: 13, arc: 1.7, cooldown: 8, ignoreHits: 0 }
        },
        {
          id: 'holy_sword', kind: 'sword', name: 'Святой меч',
          rarity: 'legendary', rarityName: 'ЛЕГЕНДАРНЫЙ', color: '#ffd400',
          weight: 10, damage: 136,
          desc: 'Урон и ульта выше багряного меча.',
          ult: { name: 'СВЯТОЙ ПОРЫВ', damage: 165, range: 15, arc: 1.8, cooldown: 7, ignoreHits: 0 }
        },
        {
          id: 'ancient_flamberge', kind: 'sword', name: 'Ветхий фламберг',
          rarity: 'ultra', rarityName: 'УЛЬТРА', color: '#ffffff',
          weight: 5, damage: 272,
          desc: 'Двойной урон и двойная ульта. После ульты 3 удара игнорируются.',
          ult: { name: 'ФЛАМБЕРГ', damage: 320, range: 17, arc: 2.0, cooldown: 9, ignoreHits: 3 }
        }
      ]
    },
    armor: {
      id: 'armor', name: 'КЕЙС БРОНИ', kind: 'armor', icon: '🛡',
      cost: 30000, color: '#ff8a3c',
      desc: 'Случайная броня. Снижает входящий урон; сердца и регенерацию не даёт.',
      items: [
        {
          id: 'iron_armor', kind: 'armor', name: 'Железная броня',
          rarity: 'common', rarityName: 'ОБЫЧНАЯ', color: '#9aa3ad',
          weight: 50, reduce: 0.10, hearts: 1, regen: 0,
          desc: 'Снижает урон на 10% и даёт 1 доп. сердце.'
        },
        {
          id: 'chain_armor', kind: 'armor', name: 'Кольчужная броня',
          rarity: 'uncommon', rarityName: 'НЕОБЫЧНАЯ', color: '#b7c2d0',
          weight: 30, reduce: 0.15, hearts: 1, regen: 0,
          desc: 'Снижает урон на 15% и даёт 1 доп. сердце.'
        },
        {
          id: 'diamond_armor', kind: 'armor', name: 'Алмазная броня',
          rarity: 'rare', rarityName: 'РЕДКАЯ', color: '#4de8d0',
          weight: 40, reduce: 0.20, hearts: 2, regen: 0,
          desc: 'Снижает урон на 20% и даёт 2 доп. сердца.'
        },
        {
          id: 'amethyst_armor', kind: 'armor', name: 'Аметистовая броня',
          rarity: 'epic', rarityName: 'ЭПИЧЕСКАЯ', color: '#b06cff',
          weight: 30, reduce: 0.40, hearts: 3, regen: 0,
          desc: 'Снижает урон на 40% и даёт 3 доп. сердца.'
        },
        {
          id: 'crimson_armor', kind: 'armor', name: 'Багряная броня',
          rarity: 'mythic', rarityName: 'МИФИЧЕСКАЯ', color: '#ff3b3b',
          weight: 20, reduce: 0.60, hearts: 4, regen: 7,
          desc: 'Снижает урон на 60%, +4 сердца, регенерация сердца раз в 7 с.'
        },
        {
          id: 'holy_armor', kind: 'armor', name: 'Святая броня',
          rarity: 'legendary', rarityName: 'ЛЕГЕНДАРНАЯ', color: '#ffd400',
          weight: 10, reduce: 0.75, hearts: 5, regen: 6,
          desc: 'Снижает урон на 75%, +5 сердец, регенерация сердца раз в 6 с.'
        },
        {
          id: 'titan_armor', kind: 'armor', name: 'Броня титана',
          rarity: 'ultra', rarityName: 'УЛЬТРА', color: '#ffffff',
          weight: 2, reduce: 0.82, hearts: 6, regen: 4,
          desc: 'Снижает урон на 82%, +6 сердец, регенерация сердца раз в 4 с.'
        }
      ]
    },
    future: {
      id: 'future', name: 'БРОНЯ ИЗ БУДУЩЕГО', kind: 'robot', icon: '🤖',
      cost: 500000, color: '#8ef0ff',
      desc: 'Семь роботов будущего: полёт, баллоны, встроенный меч и лазер.',
      items: [
        {
          id: 'brass_robot', kind: 'robot', name: 'Латунный робот',
          rarity: 'common', rarityName: 'ОБЫЧНЫЙ', color: '#c9a24a',
          weight: 40, flight: 5, balloonCost: 10000, reduce: 0.10, hearts: 1,
          sword: { name: 'Эпический меч', damage: 84, ult: { name: 'ПОРЫВ', damage: 100, range: 11, arc: 1.6, cooldown: 9, type: 'five' } },
          desc: 'Полёт 5 с, эпический меч. Баллон покупается за $10 000.'
        },
        {
          id: 'copper_robot', kind: 'robot', name: 'Медный робот',
          rarity: 'uncommon', rarityName: 'НЕОБЫЧНЫЙ', color: '#d07a3a',
          weight: 20, flight: 7, balloonCost: 10000, reduce: 0.15, hearts: 1,
          sword: { name: 'Кольчужный меч', damage: 92, ult: { name: 'МЕДНЫЙ ПОРЫВ', damage: 112, range: 12, arc: 1.65, cooldown: 9, type: 'five' } },
          desc: 'Полёт 7 с, кольчужный меч. Баллон покупается за $10 000.'
        },
        {
          id: 'diamond_robot', kind: 'robot', name: 'Алмазный робот',
          rarity: 'rare', rarityName: 'РЕДКИЙ', color: '#4de8d0',
          weight: 25, flight: 10, balloonCost: 10000, reduce: 0.20, hearts: 2,
          sword: { name: 'Мифический меч', damage: 108, ult: { name: 'АЛМАЗНЫЙ ПОРЫВ', damage: 130, range: 12, arc: 1.7, cooldown: 8, type: 'five' } },
          desc: 'Полёт 10 с, мифический меч. Баллон за $10 000.'
        },
        {
          id: 'amethyst_robot', kind: 'robot', name: 'Аметистовый робот',
          rarity: 'epic', rarityName: 'ЭПИЧЕСКИЙ', color: '#b06cff',
          weight: 20, flight: 15, balloonCost: 10000, reduce: 0.35, hearts: 3,
          sword: { name: 'Багряный меч', damage: 108, ult: { name: 'БАГРЯНЫЙ ПОРЫВ', damage: 130, range: 12, arc: 1.7, cooldown: 8, type: 'five' } },
          laser: { damage: 100, color: '#b06cff' },
          desc: 'Полёт 15 с, багряный меч и лазер. Баллон за $10 000.'
        },
        {
          id: 'crimson_robot', kind: 'robot', name: 'Багряный робот',
          rarity: 'mythic', rarityName: 'МИФИЧЕСКИЙ', color: '#ff3b3b',
          weight: 10, flight: 20, refill: 4, reduce: 0.50, hearts: 4,
          sword: { name: 'Легендарный меч', damage: 136, ult: { name: 'ЛЕГЕНДАРНЫЙ ПОРЫВ', damage: 165, range: 14, arc: 1.8, cooldown: 7, type: 'five' } },
          laser: { damage: 120, color: '#ff3b3b' },
          desc: 'Полёт 20 с, легендарный меч и багряный лазер. Баллон сам за 4 с.'
        },
        {
          id: 'holy_robot', kind: 'robot', name: 'Святой робот',
          rarity: 'legendary', rarityName: 'ЛЕГЕНДАРНЫЙ', color: '#ffd400',
          weight: 5, flight: 25, refill: 2, reduce: 0.65, hearts: 5,
          sword: { name: 'Ультра-меч', damage: 272, ult: { name: 'СВЯТОЙ ПОРЫВ', damage: 300, range: 16, arc: 2.0, cooldown: 8, type: 'five' } },
          laser: { damage: 160, color: '#ffd400' },
          desc: 'Полёт 25 с, ультра-меч и легендарный лазер. Баллон сам за 2 с.'
        },
        {
          id: 'cosmic_robot', kind: 'robot', name: 'Космический робот',
          rarity: 'ultra', rarityName: 'УЛЬТРА', color: '#8ef0ff',
          weight: 2, flight: 30, refill: 2, reduce: 0.75, hearts: 6,
          sword: { name: 'Космический меч', damage: 320, ult: { name: 'СВЕРХНОВАЯ', damage: 380, range: 17, arc: 2.0, cooldown: 8, type: 'five' } },
          laser: { damage: 200, color: '#8ef0ff' },
          desc: 'Полёт 30 с, космический меч и лазер. Баллон сам за 2 с.'
        }
      ]
    },
    quivers: {
      id: 'quivers', name: 'КЕЙС КОЛЧАНОВ', kind: 'quiver', icon: '🏹',
      cost: 35000, color: '#7aff9a',
      desc: 'Случайный колчан. Больше стрел, молнии, черепа или огонь.',
      items: [
        {
          id: 'hunter_quiver', kind: 'quiver', name: 'Охотничий колчан',
          rarity: 'common', rarityName: 'ОБЫЧНЫЙ', color: '#9a6a3a',
          weight: 40, shots: 2, arrowKind: 'arrow',
          style: { shape: 'quiver', blade: '#6b4326', guard: '#3b2a1a', glow: '#d9c49a' },
          desc: '2 обычные стрелы за выстрел.'
        },
        {
          id: 'iron_quiver', kind: 'quiver', name: 'Железный колчан',
          rarity: 'uncommon', rarityName: 'НЕОБЫЧНЫЙ', color: '#9aa3ad',
          weight: 25, shots: 3, arrowKind: 'arrow',
          style: { shape: 'quiver', blade: '#6f7377', guard: '#3f4348', glow: '#d8d8d8' },
          desc: '3 обычные стрелы за выстрел.'
        },
        {
          id: 'emerald_quiver', kind: 'quiver', name: 'Изумрудный колчан',
          rarity: 'rare', rarityName: 'РЕДКИЙ', color: '#4de8a0',
          weight: 15, shots: 2, arrowKind: 'lightning',
          style: { shape: 'quiver', blade: '#1f8a5a', guard: '#0f4a30', glow: '#7aff9a' },
          desc: '2 стрелы-молнии за выстрел.'
        },
        {
          id: 'amethyst_quiver', kind: 'quiver', name: 'Аметистовый колчан',
          rarity: 'epic', rarityName: 'ЭПИЧЕСКИЙ', color: '#b06cff',
          weight: 10, shots: 3, arrowKind: 'skull',
          style: { shape: 'quiver', blade: '#4a3268', guard: '#2a1e3a', glow: '#d9b6ff' },
          desc: '3 стрелы-черепа за выстрел.'
        },
        {
          id: 'crimson_quiver', kind: 'quiver', name: 'Багряный колчан',
          rarity: 'mythic', rarityName: 'МИФИЧЕСКИЙ', color: '#ff3b3b',
          weight: 7, shots: 3, arrowKind: 'arrow', effect: 'fire', burn: 4,
          style: { shape: 'quiver', blade: '#6a1e1e', guard: '#3a0e0e', glow: '#ff8a3c' },
          desc: '3 огненные стрелы, горение 4 секунды.'
        },
        {
          id: 'holy_quiver', kind: 'quiver', name: 'Святой колчан',
          rarity: 'legendary', rarityName: 'ЛЕГЕНДАРНЫЙ', color: '#ffd400',
          weight: 3, shots: 4, arrowKind: 'lightning', effect: 'fire', burn: 4,
          style: { shape: 'quiver', blade: '#ffd400', guard: '#fff3b2', glow: '#ffffff' },
          desc: '4 стрелы-молнии, поджигают на 4 секунды.'
        },
        {
          id: 'abyss_quiver', kind: 'quiver', name: 'Колчан бездны',
          rarity: 'ultra', rarityName: 'УЛЬТРА', color: '#4dc9ff',
          weight: 2, shots: 5, arrowKind: 'lightning', effect: 'fire', burn: 5,
          style: { shape: 'quiver', blade: '#0b1f4a', guard: '#4dc9ff', glow: '#ffffff' },
          desc: '5 стрел-молний, поджигают на 5 секунд.'
        }
      ]
    },
    abyss: {
      id: 'abyss', name: 'КЕЙС «ГЛУБИНА»', kind: 'sword', icon: '🌊',
      cost: 60000, color: '#4dc9ff',
      desc: 'Семь клинков бездны: трезубцы, гарпуны и клыки Левиафана.',
      items: [
        {
          id: 'tide_blade', kind: 'sword', name: 'Приливный клинок',
          rarity: 'common', rarityName: 'ОБЫЧНЫЙ', color: '#4dc9ff',
          weight: 40, damage: 90,
          ult: { name: 'ПРИЛИВ', damage: 110, range: 12, arc: 1.6, cooldown: 9, type: 'five' },
          style: { shape: 'straight', blade: '#4dc9ff', guard: '#0b1f4a', glow: '#8ef0ff' },
          desc: 'Клинок из морской соли.'
        },
        {
          id: 'coral_saber', kind: 'sword', name: 'Коралловый тесак',
          rarity: 'uncommon', rarityName: 'НЕОБЫЧНЫЙ', color: '#ff7a8a',
          weight: 25, damage: 104,
          ult: { name: 'КОРАЛЛОВЫЙ УДАР', damage: 130, range: 13, arc: 1.7, cooldown: 8, type: 'slam' },
          style: { shape: 'curved', blade: '#ff7a8a', guard: '#4a1e2a', glow: '#ffd4dc' },
          desc: 'Тесак из кораллов.'
        },
        {
          id: 'tide_trident', kind: 'sword', name: 'Трезубец прилива',
          rarity: 'rare', rarityName: 'РЕДКИЙ', color: '#8ef0ff',
          weight: 15, damage: 120,
          ult: { name: 'ВОЛНА', damage: 150, range: 14, arc: 1.8, cooldown: 8, type: 'slam' },
          style: { shape: 'trident', blade: '#8ef0ff', guard: '#1d4ed8', glow: '#ffffff' },
          desc: 'Трезубец, поднимающий волну.'
        },
        {
          id: 'abyss_fang', kind: 'sword', name: 'Клык бездны',
          rarity: 'epic', rarityName: 'ЭПИЧЕСКИЙ', color: '#4d8dff',
          weight: 10, damage: 140, effect: 'lifesteal', lifesteal: 0.2,
          ult: { name: 'ГЛУБИННЫЙ УКУС', damage: 175, range: 15, arc: 1.8, cooldown: 8, type: 'five' },
          style: { shape: 'trident', blade: '#4d8dff', guard: '#071226', glow: '#8ef0ff' },
          desc: 'Крадёт 20% урона в здоровье.'
        },
        {
          id: 'storm_harpoon', kind: 'sword', name: 'Штормовой гарпун',
          rarity: 'mythic', rarityName: 'МИФИЧЕСКИЙ', color: '#8a7aff',
          weight: 7, damage: 160,
          ult: { name: 'ГАРПУН ШТОРМА', damage: 195, range: 17, arc: 1.5, cooldown: 8, type: 'leap' },
          style: { shape: 'spear', blade: '#8a7aff', guard: '#2a1e5a', glow: '#d8d2ff' },
          desc: 'Гарпун, притягивающий бурю.'
        },
        {
          id: 'deep_king_blade', kind: 'sword', name: 'Клинок морского короля',
          rarity: 'legendary', rarityName: 'ЛЕГЕНДАРНЫЙ', color: '#ffd400',
          weight: 3, damage: 190,
          ult: { name: 'МОРСКОЙ КОРОЛЬ', damage: 230, range: 17, arc: 2.0, cooldown: 7, type: 'slam' },
          style: { shape: 'winged', blade: '#ffd400', guard: '#4d9dff', glow: '#ffffff' },
          desc: 'Золотой клинок глубин.'
        },
        {
          id: 'abyss_trident', kind: 'sword', name: 'Трезубец бездны',
          rarity: 'ultra', rarityName: 'УЛЬТРА', color: '#4dc9ff',
          weight: 2, damage: 240,
          ult: { name: 'БЕЗДНА', damage: 300, range: 18, arc: 2.1, cooldown: 7, type: 'slam' },
          style: { shape: 'trident', blade: '#4dc9ff', guard: '#071226', glow: '#ffffff' },
          desc: 'Сильнейший трезубец глубин.'
        }
      ]
    }
  },

  // ---------- Наём команды NPC ----------
  team: {
    karl: {
      id: 'karl', name: 'КАРЛ', icon: '🧰', color: '#ffd400',
      cost: 15000, passive: 'КЕЙСЫ −10%',
      desc: 'Торговец команды: все кейсы в меню стоят на 10% дешевле.',
      effects: { caseDiscount: 0.10 }
    },
    chris: {
      id: 'chris', name: 'КРИС', icon: '🎯', color: '#4dc9ff',
      cost: 20000, passive: '15% УКЛОНЕНИЕ',
      desc: 'Рефлексы: 15% шанс полностью уклониться от атаки босса.',
      effects: { dodgeChance: 0.15 }
    },
    nolan: {
      id: 'nolan', name: 'НОЛАН', icon: '🕶', color: '#dfe8ff',
      cost: 30000, passive: 'ЛУК +15%',
      desc: 'Снайпер: урон из лука увеличен на 15%.',
      effects: { bowDamage: 0.15 }
    },
    chandler: {
      id: 'chandler', name: 'ЧЕНДЛЕР', icon: '🍀', color: '#7aff9a',
      cost: 25000, passive: 'РЕДКИЙ ДРОП +25%',
      desc: 'Талисман: эпические и более редкие дропы с боссов выпадают чаще.',
      effects: { rareDrop: 0.25 }
    }
  },

  // ---------- Дропы боссов ----------
  bossDrops: {
    fire_dragon: {
      chance: 0.10,
      item: {
        id: 'flame_sword', kind: 'sword', name: 'Огненный меч',
        rarity: 'mythic', rarityName: 'МИФИЧЕСКИЙ', color: '#ff6a2a',
        damage: 112, effect: 'fire', desc: 'Поджигает врага на 4 секунды.',
        ult: { name: 'ОГНЕННЫЙ ПОРЫВ', damage: 140, range: 14, arc: 1.7, cooldown: 8, type: 'five' },
        style: { shape: 'flame', blade: '#ff6a2a', guard: '#7a2a10', glow: '#ffb15a' }
      }
    },
    stone_golem: {
      chance: 0.20,
      item: {
        id: 'forest_quiver', kind: 'quiver', name: 'Лесной колчан',
        rarity: 'epic', rarityName: 'ЭПИЧЕСКИЙ', color: '#7aff9a',
        shots: 3, arrowKind: 'arrow', desc: 'Выпускает 3 стрелы за один выстрел.',
        style: { shape: 'quiver', blade: '#4f8f3a', guard: '#2f5c24', glow: '#7aff9a' }
      }
    },
    necromancer: {
      chance: 0.05,
      item: {
        id: 'necro_scythe', kind: 'sword', name: 'Коса некроманта',
        rarity: 'ultra', rarityName: 'УЛЬТРА', color: '#b06cff',
        damage: 160, effect: 'lifesteal', lifesteal: 0.30,
        desc: 'Забирает жизнь врага и возвращает 30% игроку.',
        ult: { name: 'ЖАТВА', damage: 200, range: 15, arc: 1.9, cooldown: 8, type: 'five' },
        style: { shape: 'scythe', blade: '#b06cff', guard: '#2a2230', glow: '#d9b6ff' }
      }
    },
    giant_bee: {
      chance: 0.25,
      item: {
        id: 'sting_daggers', kind: 'sword', name: 'Шквальные жала',
        rarity: 'mythic', rarityName: 'МИФИЧЕСКИЙ', color: '#ffe36a',
        damage: 108, desc: 'Парные кинжалы с ультой на 5 ударов.',
        ult: { name: 'ШКВАЛ', damage: 130, range: 10, arc: 1.8, cooldown: 8, type: 'five' },
        style: { shape: 'daggers', blade: '#ffe36a', guard: '#2a1a10', glow: '#fff3b2' }
      }
    },
    ice_knight: {
      chance: 0.10,
      item: {
        id: 'mutation_sword', kind: 'sword', name: 'Мутационный меч',
        rarity: 'ultra', rarityName: 'УЛЬТРА', color: '#8ef0ff',
        damage: 150, effect: 'mutation', desc: 'Каждый удар может поджечь или украсть жизнь.',
        ult: { name: 'МУТАЦИЯ', damage: 180, range: 15, arc: 1.8, cooldown: 8, type: 'slam' },
        style: { shape: 'mutation', blade: '#8ef0ff', guard: '#26324a', glow: '#ffffff' }
      }
    },
    ancient_ent: {
      chance: 0.30,
      item: {
        id: 'ent_root', kind: 'sword', name: 'Корень энта',
        rarity: 'epic', rarityName: 'ЭПИЧЕСКИЙ', color: '#7aff9a',
        damage: 84, desc: 'Урон аметистового меча, ульта притягивает врага.',
        ult: { name: 'ПРИТЯЖЕНИЕ', damage: 100, range: 14, arc: 1.4, cooldown: 8, type: 'pull' },
        style: { shape: 'root', blade: '#6a5636', guard: '#3f8f3a', glow: '#7aff9a' }
      }
    },
    void_panther: {
      chance: 0.20,
      item: {
        id: 'panther_claw', kind: 'sword', name: 'Коготь пантеры',
        rarity: 'legendary', rarityName: 'ЛЕГЕНДАРНЫЙ', color: '#b06cff',
        damage: 136, desc: 'Урон святого меча, ульта — прыжок на врага.',
        ult: { name: 'ПРЫЖОК', damage: 160, range: 16, arc: 1.5, cooldown: 7, type: 'leap' },
        style: { shape: 'claw', blade: '#b06cff', guard: '#332a4a', glow: '#d9b6ff' }
      }
    },
    zeus: {
      chance: 0.15,
      item: {
        id: 'sky_quiver', kind: 'quiver', name: 'Небесный колчан',
        rarity: 'legendary', rarityName: 'ЛЕГЕНДАРНЫЙ', color: '#dfe8ff',
        shots: 1, arrowKind: 'lightning', effect: 'fire', burn: 4,
        desc: 'Стрелы-молнии поджигают цель на 4 секунды.',
        style: { shape: 'quiver', blade: '#dfe8ff', guard: '#ffd400', glow: '#ffffff' }
      }
    }
  },

  // ---------- Полные таблицы дропа ----------
  dropTables: {
    fire_dragon: [
      { chance: 0.50, itemId: 'fire_armor' },
      { chance: 0.10, itemId: 'fire_robot' },
      { chance: 0.20, itemId: 'flame_sword' },
      { chance: 0.20, itemId: 'fire_quiver' }
    ],
    leviathan: [
      { chance: 0.45, itemId: 'abyss_armor' },
      { chance: 0.10, itemId: 'tide_robot' },
      { chance: 0.15, itemId: 'leviathan_fang' },
      { chance: 0.20, itemId: 'tide_quiver' }
    ],
    necromancer: [
      { chance: 0.40, itemId: 'necro_robe' },
      { chance: 0.03, itemId: 'death_robot' },
      { chance: 0.05, itemId: 'necro_scythe' },
      { chance: 0.20, itemId: 'magic_orb' }
    ],
    stone_golem: [
      { chance: 0.40, itemId: 'stone_armor' },
      { chance: 0.10, itemId: 'stone_titan' },
      { chance: 0.15, itemId: 'golem_club' },
      { chance: 0.20, itemId: 'magic_quiver' }
    ],
    giant_bee: [
      { chance: 0.40, itemId: 'honey_armor' },
      { chance: 0.08, itemId: 'hive_robot' },
      { chance: 0.25, itemId: 'sting_daggers' },
      { chance: 0.20, itemId: 'hive_quiver' }
    ],
    zeus: [
      { chance: 0.35, itemId: 'storm_armor' },
      { chance: 0.07, itemId: 'thunder_robot' },
      { chance: 0.10, itemId: 'thunder_spear' },
      { chance: 0.15, itemId: 'sky_quiver' }
    ],
    void_panther: [
      { chance: 0.40, itemId: 'void_armor' },
      { chance: 0.08, itemId: 'shadow_robot' },
      { chance: 0.20, itemId: 'panther_claw' },
      { chance: 0.20, itemId: 'void_quiver' }
    ],
    ancient_ent: [
      { chance: 0.40, itemId: 'bark_armor' },
      { chance: 0.10, itemId: 'forest_robot' },
      { chance: 0.30, itemId: 'ent_root' },
      { chance: 0.20, itemId: 'seed_quiver' }
    ],
    ice_knight: [
      { chance: 0.40, itemId: 'frost_armor' },
      { chance: 0.08, itemId: 'ice_robot' },
      { chance: 0.10, itemId: 'mutation_sword' },
      { chance: 0.20, itemId: 'frost_quiver' }
    ],
    contract_keeper: [
      { chance: 0.40, itemId: 'contract_armor' },
      { chance: 0.05, itemId: 'gold_robot' },
      { chance: 0.10, itemId: 'contract_blade' },
      { chance: 0.20, itemId: 'gold_quiver' }
    ],
    dirt_army: [
      { chance: 0.40, itemId: 'dirt_army_armor_rare' },
      { chance: 0.10, itemId: 'dirt_army_robot' },
      { chance: 0.20, itemId: 'dirt_army_sword_rare' },
      { chance: 0.20, itemId: 'dirt_army_quiver_rare' }
    ],
    traffic_robot: [
      { chance: 0.40, itemId: 'traffic_robot_armor_epic' },
      { chance: 0.10, itemId: 'traffic_robot_robot' },
      { chance: 0.20, itemId: 'traffic_robot_sword_epic' },
      { chance: 0.20, itemId: 'traffic_robot_quiver_epic' }
    ],
    mole: [
      { chance: 0.40, itemId: 'mole_armor_rare' },
      { chance: 0.10, itemId: 'mole_robot' },
      { chance: 0.20, itemId: 'mole_sword_epic' },
      { chance: 0.20, itemId: 'mole_quiver_rare' }
    ],
    godzilla: [
      { chance: 0.40, itemId: 'godzilla_armor_mythic' },
      { chance: 0.10, itemId: 'godzilla_robot' },
      { chance: 0.20, itemId: 'godzilla_sword_mythic' },
      { chance: 0.20, itemId: 'godzilla_quiver_epic' }
    ],
    buff_villager: [
      { chance: 0.40, itemId: 'buff_villager_armor_rare' },
      { chance: 0.10, itemId: 'buff_villager_robot' },
      { chance: 0.20, itemId: 'buff_villager_sword_rare' },
      { chance: 0.20, itemId: 'buff_villager_quiver_rare' }
    ],
    end_assassin: [
      { chance: 0.40, itemId: 'end_assassin_armor_legendary' },
      { chance: 0.08, itemId: 'end_assassin_robot' },
      { chance: 0.20, itemId: 'end_assassin_sword_legendary' },
      { chance: 0.20, itemId: 'end_assassin_quiver_epic' }
    ],
    bandit_airship: [
      { chance: 0.40, itemId: 'bandit_airship_armor_epic' },
      { chance: 0.10, itemId: 'bandit_airship_robot' },
      { chance: 0.20, itemId: 'bandit_airship_sword_epic' },
      { chance: 0.20, itemId: 'bandit_airship_quiver_epic' }
    ],
    inferno_titan: [
      { chance: 0.40, itemId: 'inferno_titan_armor_mythic' },
      { chance: 0.10, itemId: 'inferno_titan_robot' },
      { chance: 0.20, itemId: 'inferno_titan_sword_mythic' },
      { chance: 0.20, itemId: 'inferno_titan_quiver_mythic' }
    ],
    ender_dragon_titan: [
      { chance: 0.40, itemId: 'ender_dragon_titan_armor_ultra' },
      { chance: 0.10, itemId: 'ender_dragon_titan_robot' },
      { chance: 0.20, itemId: 'ender_dragon_titan_sword_ultra' },
      { chance: 0.20, itemId: 'ender_dragon_titan_quiver_legendary' }
    ],
    rune_golem: [
      { chance: 0.40, itemId: 'rune_golem_armor_ultra' },
      { chance: 0.10, itemId: 'rune_golem_robot' },
      { chance: 0.20, itemId: 'rune_golem_sword_ultra' },
      { chance: 0.20, itemId: 'rune_golem_quiver_ultra' }
    ],
    sand_worm: [
      { chance: 0.40, itemId: 'sand_worm_armor_legendary' },
      { chance: 0.10, itemId: 'sand_worm_robot' },
      { chance: 0.20, itemId: 'sand_worm_sword_legendary' },
      { chance: 0.20, itemId: 'sand_worm_quiver_legendary' }
    ],
    mantis: [
      { chance: 0.40, itemId: 'mantis_armor_ultra' },
      { chance: 0.10, itemId: 'mantis_robot' },
      { chance: 0.20, itemId: 'mantis_sword_ultra' },
      { chance: 0.20, itemId: 'mantis_quiver_ultra' }
    ],
    scorpion: [
      { chance: 0.40, itemId: 'scorpion_armor_ultra' },
      { chance: 0.10, itemId: 'scorpion_robot' },
      { chance: 0.20, itemId: 'scorpion_sword_ultra' },
      { chance: 0.20, itemId: 'scorpion_quiver_ultra' }
    ],
    kraken: [
      { chance: 0.40, itemId: 'kraken_armor_ultra' },
      { chance: 0.10, itemId: 'kraken_robot' },
      { chance: 0.20, itemId: 'kraken_sword_ultra' },
      { chance: 0.20, itemId: 'kraken_quiver_ultra' }
    ],
    magma_golem: [
      { chance: 0.40, itemId: 'magma_golem_armor_ultra' },
      { chance: 0.10, itemId: 'magma_golem_robot' },
      { chance: 0.20, itemId: 'magma_golem_sword_ultra' },
      { chance: 0.20, itemId: 'magma_golem_quiver_ultra' }
    ]
  },

  // ---------- Арены ----------
  arenas: {
    lagoon: {
      name: 'ЛАГУНА ЛЕВИАФАНА', half: 62,
      skyTop: '#082845', skyBottom: '#47b5d1', fog: '#1d6078',
      fogDensity: 0.006, ground: '#c9b681', groundAlt: '#a99464', rim: '#5a4a2a',
      prop: 'shipwreck', propColor: '#4a3a28', propColor2: '#6a5636',
      water: 1, island: true, islandRadius: 34, sectors: 8,
      hemi: 1.15, sun: 3.6, light: '#effcff', seed: 212
    },
    volcano: {
      name: 'ВУЛКАНИЧЕСКИЙ КРАТЕР', half: 46, skyTop: '#3a1208', skyBottom: '#d0602a',
      fog: '#5a2414', fogDensity: 0.008, ground: '#6a3a24', groundAlt: '#4e2a1a',
      rim: '#2a0c0c', prop: 'obsidian', propColor: '#241a2e', propColor2: '#ff7a3c',
      water: 0,
      hazards: [
        { kind: 'lava', x: 0, z: -8, radius: 10, dps: 8 },
        { kind: 'lava', x: 24, z: 14, radius: 6, dps: 7 },
        { kind: 'lava', x: -22, z: 16, radius: 7, dps: 7 }
      ],
      hemi: 0.9, sun: 3.2, light: '#ffd9a8', seed: 201
    },
    quarry: {
      name: 'СКАЛИСТЫЙ АМФИТЕАТР', half: 46, skyTop: '#5a5954', skyBottom: '#c8bba6',
      fog: '#9a8f7e', fogDensity: 0.007, ground: '#7d7a70', groundAlt: '#6a675e',
      rim: '#3b352e', prop: 'rock', propColor: '#8a8d92', propColor2: '#5e6c73', water: 0,
      terraces: [
        { r: 10, y: 3.2, color: '#8a8d92' },
        { r: 18, y: 1.8, color: '#7d7a70' },
        { r: 30, y: 0.8, color: '#6a675e' }
      ],
      hemi: 0.85, sun: 2.9, light: '#fff0d0', seed: 203
    },
    hive: {
      name: 'ГИГАНТСКИЙ УЛЕЙ', half: 40, skyTop: '#c98a2a', skyBottom: '#ffe3a1', fog: '#e6b45c',
      fogDensity: 0.007, ground: '#6fae3a', groundAlt: '#5b8f2f', rim: '#7a5230',
      prop: 'honey', propColor: '#f2b544', propColor2: '#7a5230', water: 0,
      hazards: [
        { kind: 'honey', x: 14, z: -10, radius: 6, dps: 2 },
        { kind: 'honey', x: -16, z: 12, radius: 5, dps: 2 }
      ],
      hemi: 0.85, sun: 2.8, light: '#fff0b8', seed: 204
    },
    graveyard: {
      name: 'КЛАДБИЩЕ', half: 44, skyTop: '#1a2433', skyBottom: '#5a6f8a', fog: '#34445a',
      fogDensity: 0.008, ground: '#5c6e5a', groundAlt: '#4a5c48', rim: '#1d2620',
      prop: 'grave', propColor: '#9a9f96', propColor2: '#4a5548', water: 0,
      hemi: 1.0, sun: 3.4, light: '#cfe0ff', seed: 205, stars: true
    },
    olympus: {
      name: 'ОЛИМП', half: 46, skyTop: '#1a2240', skyBottom: '#5a6fae', fog: '#2a3557',
      fogDensity: 0.007, ground: '#dfe6f2', groundAlt: '#c8d2e4', rim: '#3a4666',
      prop: 'pillar', propColor: '#3a4666', propColor2: '#ffd400', water: 0,
      hemi: 0.9, sun: 3.1, light: '#dfe8ff', seed: 206, stars: true
    },
    void_cave: {
      name: 'ПУСТОТНАЯ ПЕЩЕРА', half: 42, skyTop: '#241640', skyBottom: '#5a3f80', fog: '#33244e',
      fogDensity: 0.008, ground: '#5a4a78', groundAlt: '#43365e', rim: '#0c0714',
      prop: 'crystal', propColor: '#c98aff', propColor2: '#4a3268', water: 0,
      hemi: 1.0, sun: 3.4, light: '#f0e8ff', seed: 207, stars: true
    },
    dark_forest: {
      name: 'ТЁМНЫЙ ЛЕС', half: 44, skyTop: '#1a2a1e', skyBottom: '#4a6b3e', fog: '#243a26',
      fogDensity: 0.009, ground: '#526f44', groundAlt: '#3f5c34', rim: '#162414',
      prop: 'mushroom', propColor: '#7a4a8a', propColor2: '#2f6b2a', water: 0,
      hemi: 0.95, sun: 3.0, light: '#d8ffd0', seed: 208
    },
    ice_castle: {
      name: 'ЗАМЁРЗШЕЕ ОЗЕРО', half: 46, skyTop: '#5a7fa8', skyBottom: '#dcecf5',
      fog: '#b8d4e4', fogDensity: 0.008, ground: '#bcd7e2', groundAlt: '#9fc0cf',
      rim: '#5d7f92', prop: 'ice', propColor: '#d8f4ff', propColor2: '#7fa4b3',
      water: 0, slippery: 0.6,
      hemi: 0.8, sun: 2.8, light: '#eaf6ff', seed: 209
    },
    dirt_field: {
      name: 'ДЁРНОВОЕ ПОЛЕ', half: 44, skyTop: '#20351c', skyBottom: '#9fcf6a', fog: '#4b6b36',
      fogDensity: 0.007, ground: '#6b8f3a', groundAlt: '#55772f', rim: '#2f3f1c',
      prop: 'tree', propColor: '#4fa33d', propColor2: '#6a4a2a', water: 0,
      hemi: 1.0, sun: 3.2, light: '#f0ffd0', seed: 213
    },
    robot_yard: {
      name: 'ЗАВОД ТРАФИКА', half: 46, skyTop: '#111c33', skyBottom: '#54779e', fog: '#26364f',
      fogDensity: 0.007, ground: '#5c636d', groundAlt: '#49505a', rim: '#20242c',
      prop: 'pillar', propColor: '#2f6fd0', propColor2: '#ffd400', water: 0,
      hemi: 0.95, sun: 3.4, light: '#dceaff', seed: 214, stars: true
    },
    vault: {
      name: 'ХРАНИЛИЩЕ', half: 44, skyTop: '#2a1e08', skyBottom: '#d9a426', fog: '#6a4a12',
      fogDensity: 0.008, ground: '#8a6a1a', groundAlt: '#6a4e12', rim: '#3a2608',
      prop: 'pillar', propColor: '#ffd400', propColor2: '#4a3208', water: 0,
      hemi: 0.9, sun: 3.2, light: '#ffe9a8', seed: 210
    },
    // Финальная арена: парящие острова и бездна под ними.
    void_dimension: {
      name: 'ИЗМЕРЕНИЕ ПУСТОТЫ', half: 54,
      skyTop: '#0a0414', skyBottom: '#3a1a5e', fog: '#1a0f2a', fogDensity: 0.006,
      ground: '#2a1e3a', groundAlt: '#1a1226', rim: '#07030c',
      prop: 'crystal', propColor: '#c98aff', propColor2: '#4a3268', water: 0,
      noGround: true, abyss: true, coverBlocks: 6, stars: true,
      islands: [
        { x: 0, z: 0, r: 18, y: 0, color: '#3a2b52' },
        { x: 27, z: 0, r: 9, y: 3.2, color: '#43305e' },
        { x: -26, z: 8, r: 9, y: 3.2, color: '#43305e' },
        { x: 0, z: -27, r: 10, y: 5.0, color: '#4a3670' },
        { x: 15, z: 25, r: 8, y: 2.4, color: '#3f2c5a' }
      ],
      hemi: 1.05, sun: 3.6, light: '#e8d8ff', seed: 215
    },

    // ---------- Арены второго и третьего этажей ----------
    mole_pit: {
      name: 'ШАХТА КРОТА', half: 42, skyTop: '#120a06', skyBottom: '#3a2414',
      fog: '#1a0f08', fogDensity: 0.012, ground: '#4a3a2a', groundAlt: '#3a2c1f',
      rim: '#140c06', prop: 'rock', propColor: '#6a5a48', propColor2: '#8a6a3a', water: 0,
      rails: true,
      hazards: [{ kind: 'lava', x: 18, z: -12, radius: 5, dps: 6 }],
      hemi: 0.75, sun: 2.4, light: '#ffd9a8', seed: 216
    },
    godzilla_city: {
      name: 'РУИНЫ ГОРОДА', half: 60, skyTop: '#120c1c', skyBottom: '#4a2a5e',
      fog: '#2a1a38', fogDensity: 0.007, ground: '#3a3a44', groundAlt: '#2c2c34',
      rim: '#14141c', prop: 'pillar', propColor: '#2a2a33', propColor2: '#b06cff', water: 0,
      rubble: true,
      hemi: 0.9, sun: 3.0, light: '#e8d8ff', seed: 217, stars: true
    },
    villager_gym: {
      name: 'ПЛЯЖНЫЙ ЗАЛ', half: 40, skyTop: '#3a86c8', skyBottom: '#ffe3a1',
      fog: '#dfeaf2', fogDensity: 0.005, ground: '#e8d8a8', groundAlt: '#d8c48c',
      rim: '#8a6a3a', prop: 'pillar', propColor: '#c68b59', propColor2: '#8ef0a1', water: 0,
      hemi: 1.05, sun: 3.4, light: '#fff6d8', seed: 218
    },
    end_wastes: {
      name: 'ПУСТОШИ КРАЯ', half: 50, skyTop: '#0a0614', skyBottom: '#2a1a44',
      fog: '#1a1028', fogDensity: 0.008, ground: '#d8d0a0', groundAlt: '#c4bc8c',
      rim: '#2a2244', prop: 'crystal', propColor: '#b06cff', propColor2: '#2a1a44', water: 0,
      obelisks: true,
      hemi: 0.95, sun: 3.2, light: '#e0d0ff', seed: 219, stars: true
    },
    bandit_sky: {
      name: 'НЕБЕСНАЯ ГАВАНЬ', half: 55, skyTop: '#4a7fb8', skyBottom: '#dceaf5',
      fog: '#c8dcec', fogDensity: 0.004, ground: '#cfd8e8', groundAlt: '#b8c4d8',
      rim: '#6a7a92', prop: 'pillar', propColor: '#3a3340', propColor2: '#ff7a3c', water: 0,
      cannon: { x: 0, z: 22 }, fireworks: { count: 12 }, clouds: true,
      hemi: 1.1, sun: 3.6, light: '#ffffff', seed: 220
    },
    nether_tower: {
      name: 'БАШНЯ ИФРИТА', half: 46, skyTop: '#2a0606', skyBottom: '#8a2a12',
      fog: '#4a1408', fogDensity: 0.009, ground: '#5a2a1a', groundAlt: '#421e12',
      rim: '#1a0604', prop: 'lava', propColor: '#ff7a3c', propColor2: '#2a0c08', water: 0,
      waterButton: { x: 16, z: 0, height: 34, steps: 24, radius: 14, platformScale: 1.3 },
      ladders: 6,
      jumpPads: [
        { x: 16, z: 10, r: 3.4, power: 15 },
        { x: 16, z: -10, r: 3.4, power: 15 }
      ],
      obstacles: [
        { x: -12, z: 20, r: 2.8, h: 3.4, color: '#2a0c08', glow: '#ff7a3c' },
        { x: 12, z: 22, r: 2.4, h: 2.8, color: '#3a1208', glow: '#ff9a3c' },
        { x: -27, z: 9, r: 3.0, h: 4.0, color: '#241a2e', glow: '#ff7a3c' },
        { x: 28, z: -13, r: 2.6, h: 3.2, color: '#2a0c08', glow: '#ffd400' },
        { x: -13, z: -19, r: 2.5, h: 3.0, color: '#3a1208', glow: '#ff9a3c' },
        { x: 0, z: -34, r: 2.2, h: 2.6, color: '#241a2e', glow: '#ff7a3c' }
      ],
      hazards: [
        { kind: 'lava', x: 0, z: -36, radius: 6, dps: 8 },
        { kind: 'lava', x: 0, z: 36, radius: 6, dps: 8 }
      ],
      hemi: 0.8, sun: 2.6, light: '#ffb87a', seed: 221
    },
    end_dimension: {
      name: 'ИЗМЕРЕНИЕ КРАЯ', half: 56, skyTop: '#07040e', skyBottom: '#221436',
      fog: '#120a1e', fogDensity: 0.007, ground: '#2a2240', groundAlt: '#1e1830',
      rim: '#0a0614', prop: 'crystal', propColor: '#b06cff', propColor2: '#2a1a44', water: 0,
      noGround: true, abyss: true, stars: true,
      islands: [
        { x: 0, z: 0, r: 22, y: 0, color: '#3a3058' },
        { x: 34, z: 0, r: 8, y: 4.0, color: '#4a3a6a' },
        { x: -34, z: 0, r: 8, y: 4.0, color: '#4a3a6a' },
        { x: 0, z: 34, r: 9, y: 5.0, color: '#44356a' },
        { x: 0, z: -34, r: 9, y: 5.0, color: '#44356a' }
      ],
      hemi: 1.0, sun: 3.4, light: '#e0d0ff', seed: 222
    },
    rune_hall: {
      name: 'ЗАЛ РУН', half: 50, skyTop: '#101826', skyBottom: '#3a5570',
      fog: '#1c2a3a', fogDensity: 0.007, ground: '#3a4048', groundAlt: '#2e343c',
      rim: '#161a20', prop: 'rune', propColor: '#3a4048', propColor2: '#4dc9ff',
      water: 0, stars: true,
      hemi: 0.85, sun: 2.8, light: '#bfe8ff', seed: 224
    },
    desert_dunes: {
      name: 'ПУСТЫНЯ', half: 52, skyTop: '#7a5a2a', skyBottom: '#ffd88a',
      fog: '#d8b97a', fogDensity: 0.007, ground: '#e0cf9a', groundAlt: '#cdb982',
      rim: '#8a6a3a', prop: 'dune', propColor: '#e6d6a2', propColor2: '#c9b078',
      water: 0,
      terraces: [
        { r: 14, y: 1.6, color: '#dcc890' },
        { r: 26, y: 0.8, color: '#e0cf9a' }
      ],
      hemi: 1.1, sun: 3.6, light: '#fff2c8', seed: 225
    },
    jungle: {
      name: 'ДЖУНГЛИ', half: 48, skyTop: '#1a3a24', skyBottom: '#7fc07a',
      fog: '#2f5a38', fogDensity: 0.010, ground: '#4a7a3a', groundAlt: '#3a6330',
      rim: '#1d2f1c', prop: 'vine', propColor: '#4f9a3a', propColor2: '#3a5a28',
      water: 0,
      hemi: 1.0, sun: 3.2, light: '#d8ffc8', seed: 226
    },
    cave_rock: {
      name: 'ПЕЩЕРА СКОРПИОНА', half: 600, skyTop: '#0c0c12', skyBottom: '#3a3a48',
      fog: '#1a1a22', fogDensity: 0.0022, ground: '#4a4a52', groundAlt: '#3a3a42',
      rim: '#101014', prop: 'stalactite', propColor: '#5a5a64', propColor2: '#3a3a44',
      water: 0, stars: true,
      arenaSpawn: { x: 0, z: 18 },
      // Побег по длинному ровному коридору: тайминги гейзеров и камнепада.
      escape: {
        length: 560, width: 18, startZ: 22, endZ: -538,
        barrierZ: -530, dynZ: -537, dynY: 8.5,
        segments: 10,
        fallbackTimer: 180,
        obstacles: [
          { x: -5.8, z: -70, r: 2.2, h: 2.8, color: '#33333d', glow: '#6a5ac8' },
          { x: 5.8, z: -120, r: 2.4, h: 3.1, color: '#2a2a33', glow: '#8a6ad8' },
          { x: -5.6, z: -174, r: 2.0, h: 2.5, color: '#3a3a44', glow: '#6a5ac8' },
          { x: 5.6, z: -228, r: 2.3, h: 2.9, color: '#2f2f39', glow: '#7a5ad0' },
          { x: -5.9, z: -282, r: 2.2, h: 2.7, color: '#33333d', glow: '#6a5ac8' },
          { x: 5.8, z: -336, r: 2.5, h: 3.0, color: '#2a2a33', glow: '#8a6ad8' },
          { x: -5.6, z: -390, r: 2.1, h: 2.6, color: '#3a3a44', glow: '#6a5ac8' },
          { x: 5.7, z: -444, r: 2.3, h: 2.8, color: '#2f2f39', glow: '#7a5ad0' }
        ]
      },
      hemi: 0.92, sun: 2.6, light: '#c8c8ff', seed: 227
    },
    pirate_ship: {
      name: 'КОРАБЛЬ КРАКЕНА', half: 48, skyTop: '#0a2440', skyBottom: '#5aa0c8',
      fog: '#1d4a66', fogDensity: 0.006, ground: '#8a6a42', groundAlt: '#6f5330',
      rim: '#3a2a18', prop: 'mast', propColor: '#d8d0b8', propColor2: '#6a4a2a',
      water: 0,
      hemi: 1.0, sun: 3.2, light: '#e8f8ff', seed: 228
    },
    magma_pit: {
      name: 'МАГМОВОЕ ОЗЕРО', half: 54, skyTop: '#1a0604', skyBottom: '#8a2a10',
      fog: '#3a1208', fogDensity: 0.009, ground: '#191418', groundAlt: '#241a1e',
      rim: '#0a0506', prop: 'magma', propColor: '#2a2024', propColor2: '#ff7a3c',
      water: 0, lavaSea: true, lavaInner: 24, stars: true,
      noGround: true,
      islands: [
        { x: 0, z: 0, r: 24, y: 0, color: '#191418' }
      ],
      arenaSpawn: { x: 0, z: 12 },
      hazards: [
        { kind: 'lava', inner: 24, radius: 130, instant: true }
      ],
      hemi: 0.7, sun: 2.4, light: '#ff9a3c', seed: 229
    }
  },

  // ---------- Ранги по итогам забега ----------
  ranks: [
    { min: 0, title: 'МЕЧТАТЕЛЬ', note: 'Ты только пришёл на челлендж.' },
    { min: 18000, title: 'БОЕЦ', note: 'Два исполина — уже характер.' },
    { min: 36000, title: 'ОХОТНИК', note: 'Половина порталов пройдена.' },
    { min: 54000, title: 'ЧЕМПИОН', note: 'Серьёзная заявка на победу.' },
    { min: 80000, title: 'ЛЕГЕНДА', note: 'Мистер Бист уже смотрит.' },
    { min: 100000, title: 'ЛЕГЕНДА ПЕРВОГО ЭТАЖА', note: 'Все десять боссов первого этажа повержены.' },
    { min: 120000, title: 'МИСТЕР БИСТ ЖМЁТ РУКУ', note: 'Все двенадцать боссов первых двух этажей. $120 000 твои.' },
    { min: 150000, title: 'ХОЗЯИН ЭТАЖЕЙ', note: 'Пятнадцать боссов. Лифт больше не пугает.' },
    { min: 170000, title: 'ВЛАСТЕЛИН ТИТАНОВ', note: 'Семнадцать побед: титаны падают один за другим.' },
    { min: 190000, title: 'АБСОЛЮТ', note: 'Девятнадцать боссов. $190 000. Больше нечего доказывать.' },
    { min: 200000, title: 'ПОКОРИТЕЛЬ РУН', note: 'Двадцать боссов. Рунный голем пал вместе со щитом.' },
    { min: 220000, title: 'ГРОЗА ДЮН', note: 'Двадцать два: песок, яд и магма больше не страшны.' },
    { min: 230000, title: 'ОХОТНИК НА КРАКЕНА', note: 'Двадцать три победы. Кракен ушёл на дно.' },
    { min: 250000, title: 'ИМПЕРАТОР 25 БОССОВ', note: 'Все двадцать пять боссов. $250 000. Челлендж закрыт.' }
  ]
};


