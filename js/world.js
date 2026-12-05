/* ============================================================================
   world.js — блочные арены, небо, декор, водная гладь, хаб с двумя этажами.
   ========================================================================== */
window.MB = window.MB || {};

MB.World = {
  scene: null,
  camera: null,
  sun: null,
  hemi: null,
  shadow: null,
  root: null,
  sky: null,
  water: null,
  waterBaseY: 0,
  theme: null,
  time: 0,
  hub: false,
  orbitAngle: 0,
  portals: [],
  trackedTextures: [],
  trackedMaterials: [],
  islandSectors: null,
  islandRadius: 0,
  seabed: null,
  seabedY: -11,
  biteWarnings: [],
  pendingBite: null,
  underwater: false,
  _surfaceLook: null,
  hubButton: null,
  hubBridges: [],
  escapeDynamite: null,
  escapeCrushRock: null,
  hubPortalPlatforms: [],
  cameoRoots: [],
  hubFloor: 1,
  hubBaseY: 0,
  hubCenterRadius: 70,
  hubBounds: 520,
  hubSpawn: { x: 0, y: 0, z: 12 },
  hubLastSafe: { x: 0, z: 12 },
  PORTAL_SCALE: 50,
  PORTAL_COLORS: {
    fire_dragon: { top: '#ff6a2a', bottom: '#ffd400' },
    stone_golem: { top: '#8a8d92', bottom: '#5f6368' },
    giant_bee: { top: '#ffd400', bottom: '#ff9a3c' },
    necromancer: { top: '#c9a7ff', bottom: '#7d5cff' },
    zeus: { top: '#b8860b', bottom: '#ffe36a' },
    void_panther: { top: '#b06cff', bottom: '#4dc9ff' },
    ancient_ent: { top: '#3ddc84', bottom: '#7aff9a' },
    ice_knight: { top: '#1d4ed8', bottom: '#8ef0ff' },
    contract_keeper: { top: '#b06cff', bottom: '#1c1426' },
    dirt_army: { top: '#6b8f3a', bottom: '#7aff9a' },
    traffic_robot: { top: '#2f6fd0', bottom: '#ffd400' },
    mole: { top: '#8a6a3a', bottom: '#d9c49a' },
    godzilla: { top: '#15151c', bottom: '#b06cff' },
    buff_villager: { top: '#c68b59', bottom: '#8ef0a1' },
    end_assassin: { top: '#14101f', bottom: '#b06cff' },
    bandit_airship: { top: '#3a3340', bottom: '#ff7a3c' },
    inferno_titan: { top: '#3a1a10', bottom: '#ffd400' },
    ender_dragon_titan: { top: '#100c18', bottom: '#e0c0ff' },
    rune_golem: { top: '#3a3f47', bottom: '#4dc9ff' },
    sand_worm: { top: '#e0cf9a', bottom: '#c9a24a' },
    mantis: { top: '#2f7a3a', bottom: '#ff8a3c' },
    scorpion: { top: '#1a1a20', bottom: '#b06cff' },
    kraken: { top: '#2f6fd0', bottom: '#b06cff' },
    magma_golem: { top: '#141418', bottom: '#ff7a3c' }
  },

  init(scene, camera, sun, hemi, shadow) {
    this.scene = scene;
    this.camera = camera;
    this.sun = sun;
    this.hemi = hemi;
    this.shadow = shadow;

    scene.fogMode = BABYLON.Scene.FOGMODE_EXP2;
    scene.fogColor = new BABYLON.Color3(0.8, 0.9, 0.96);
    scene.fogDensity = 0.006;
    scene.ambientColor = new BABYLON.Color3(0.25, 0.28, 0.3);
  },

  clear() {
    this.setUnderwater(false);
    // Камео-персонажи создаются отдельными узлами — убираем их вместе со сценой,
    // иначе Гид и Ко остаются висеть в арене (и дублируются каждый заход в хаб).
    const scene = this.scene;
    const disposeCameo = function (node) {
      if (node && !node.isDisposed()) node.dispose(false, false);
    };
    this.cameoRoots.forEach(disposeCameo);
    this.cameoRoots = [];
    if (scene && Array.isArray(scene.transformNodes)) {
      scene.transformNodes.slice().forEach(function (node) {
        if (!node || node.isDisposed()) return;
        if (node.name && node.name.indexOf('cameo') === 0) disposeCameo(node);
      });
    }
    this.biteWarnings = [];
    this.pendingBite = null;
    this.seabed = null;
    this.coverBlocks = [];
    this.obstacles = [];
    this.visibility = 1;
    this.interactables = [];
    this.fireworks = [];
    this.animated = [];
    this.hubElevator = null;
    this.cannon = null;
    this.waterButton = null;
    this.tower = null;
    this.escapeDynamite = null;
    this.escapeDynamiteFuse = null;
    this.escapeCrushRock = null;
    if (this.root) {
      this.root.dispose(false, false);
      this.root = null;
    }
    if (this.sky) {
      this.sky.dispose();
      this.sky = null;
    }
    this.trackedTextures.forEach(function (texture) {
      try { texture.dispose(); } catch (error) { /* пусто */ }
    });
    this.trackedMaterials.forEach(function (material) {
      try { material.dispose(); } catch (error) { /* пусто */ }
    });
    this.trackedTextures = [];
    this.trackedMaterials = [];
    this.water = null;
    this.portals = [];
    this.hub = false;
    this.hubButton = null;
    this.hubBridges = [];
    this.hubPortalPlatforms = [];
    this.hubFloor = 1;
    this.hubBaseY = 0;
    this.islandSectors = null;
    this.islandRadius = 0;
  },

  trackMaterial(material) {
    if (material && this.trackedMaterials.indexOf(material) < 0) {
      this.trackedMaterials.push(material);
    }
    return material;
  },

  trackTexture(texture) {
    if (texture && this.trackedTextures.indexOf(texture) < 0) {
      this.trackedTextures.push(texture);
    }
    return texture;
  },

  trackLabel(plane) {
    if (!plane) return plane;
    this.trackMaterial(plane.material);
    if (plane.material && plane.material.diffuseTexture) {
      this.trackTexture(plane.material.diffuseTexture);
    }
    return plane;
  },

  buildArena(id) {
    this.clear();
    let theme = MB.Data.arenas[id];
    if (!theme && MB.NewYear && MB.NewYear.ARENAS) theme = MB.NewYear.ARENAS[id];
    if (!theme) throw new Error('Неизвестная арена: ' + id);
    this.theme = theme;
    const half = theme.half || MB.Config.arena.half;
    this.root = new BABYLON.TransformNode('arena_' + id, this.scene);
    this.applyTheme(theme);
    this.makeSky(theme);
    if (theme.island) {
      this.makeIsland(theme);
      this.makeSeabed(theme);
    } else if (!theme.noGround) this.makeGround(theme);
    if (!theme.escape) this.makeProps(theme);
    if (theme.terraces) this.makeTerraces(theme);
    if (theme.coverBlocks) this.makeCover(theme);
    if (theme.obstacles) this.makeObstacles(theme.obstacles);
    if (theme.islands) this.makeVoidIslands(theme);
    if (theme.rails) this.makeRails(theme);
    if (theme.rubble) this.makeRubble(theme);
    if (theme.clouds) this.makeClouds(theme);
    if (theme.obelisks) this.makeObelisks(theme);
    this.interactables = [];
    this.fireworks = [];
    this.animated = [];
    if (theme.waterButton) this.defineWaterTower(theme);
    if (theme.escape) this.defineEscape(theme);
    if (theme.platforms) this.makePlatforms(theme);
    if (theme.cannon) this.makeCannon(theme);
    if (theme.waterButton) this.makeWaterButton(theme);
    if (theme.waterButton) this.makeParkourExtras(theme);
    if (theme.fireworks) this.makeFireworks(theme);
    if (theme.water) this.makeWater(theme);
    if (theme.lavaSea) this.makeLavaSea(theme);

    const spawn = theme.arenaSpawn
      ? { x: theme.arenaSpawn.x, y: theme.arenaSpawn.y || 0, z: theme.arenaSpawn.z }
      : (theme.island
        ? { x: 0, y: 0.05, z: 12 }
        : { x: 0, y: 0, z: half * MB.Config.arena.spawnOffset });
    const bossSpawn = theme.island
      ? { x: 0, y: 0, z: -(theme.islandRadius + 10) }
      : { x: 0, y: 0, z: -half * 0.5 };

    // Высота рельефа: террасы амфитеатра и парящие острова Пустоты.
    const spawnGround = this.groundAt(spawn.x, spawn.z);
    if (spawnGround != null) spawn.y = spawnGround;
    const bossGround = this.groundAt(bossSpawn.x, bossSpawn.z);
    if (bossGround != null) bossSpawn.y = bossGround;

    return {
      id: id,
      name: theme.name,
      half: half,
      spawn: spawn,
      bossSpawn: bossSpawn,
      island: !!theme.island,
      islandRadius: theme.islandRadius || 0,
      escape: theme.escape ? {
        length: theme.escape.length,
        width: theme.escape.width,
        startZ: theme.escape.startZ,
        endZ: theme.escape.endZ,
        bounds: Math.max(Math.abs(theme.escape.startZ || 0), Math.abs(theme.escape.endZ || 0)) + 40
      } : null
    };
  },

  buildHub(run, floor) {
    this.clear();
    const scene = this.scene;
    const level = floor || (run && run.floor) || 1;
    this.hub = true;
    this.hubFloor = level;
    this.hubBaseY = (level - 1) * 46;
    const baseY = this.hubBaseY;
    this.hubSpawn = { x: 0, y: baseY, z: 12 };
    this.theme = level === 2 ? {
      skyTop: '#190d2e', skyBottom: '#d9a426', fog: '#4a3018',
      fogDensity: 0.0014, hemi: 1.35, sun: 4.1, light: '#ffe9a8', stars: true
    } : {
      skyTop: '#0b1020', skyBottom: '#3b2a63', fog: '#171a2e',
      fogDensity: 0.0012, hemi: 1.25, sun: 3.8, light: '#ffe9a8', stars: true
    };
    this.root = new BABYLON.TransformNode('hub', scene);
    this.applyTheme(this.theme);
    this.makeSky(this.theme);

    // Центральная платформа. За её пределами — пустота и мосты.
    const platform = BABYLON.MeshBuilder.CreateCylinder('hubCenter', {
      diameter: this.hubCenterRadius * 2, height: 2, tessellation: 64
    }, scene);
    platform.parent = this.root;
    platform.position.y = baseY - 1;
    const tex = new BABYLON.DynamicTexture('hubTex', { width: 256, height: 256 }, scene, false);
    const ctx = tex.getContext();
    ctx.fillStyle = level === 2 ? '#2a1e10' : '#15121f';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4; i += 1) {
      for (let j = 0; j < 4; j += 1) {
        ctx.fillStyle = level === 2
          ? ((i + j) % 2 === 0 ? '#3a2a14' : '#2f2110')
          : ((i + j) % 2 === 0 ? '#1b1729' : '#221c33');
        ctx.fillRect(i * 64 + 3, j * 64 + 3, 58, 58);
      }
    }
    ctx.strokeStyle = '#ffd400';
    ctx.lineWidth = 2;
    ctx.strokeRect(4, 4, 248, 248);
    tex.update();
    const mat = new BABYLON.StandardMaterial('hubFloorMat', scene);
    mat.diffuseTexture = tex;
    tex.uScale = 4;
    tex.vScale = 4;
    mat.specularColor = new BABYLON.Color3(0, 0, 0);
    platform.material = mat;
    platform.receiveShadows = true;
    this.trackMaterial(mat);
    this.trackTexture(tex);

    // Бездна под мостами.
    const voidFloor = BABYLON.MeshBuilder.CreateGround('hubVoid', {
      width: 2200, height: 2200
    }, scene);
    voidFloor.parent = this.root;
    voidFloor.position.y = -120;
    voidFloor.isPickable = false;
    voidFloor.receiveShadows = false;
    voidFloor.material = MB.Models.mat(scene, '#05040a', '#010104');

    MB.Models.box(scene, 'pedestal', 6, 1.2, 6, '#2b2416', this.root, 0, baseY + 0.6, 0);
    MB.Models.box(scene, 'pedestalTop', 4.6, 0.5, 4.6, '#ffd400', this.root, 0, baseY + 1.4, 0, { glow: '#8a5f10' });

    // Красная кнопка на столе: забирает деньги и завершает забег.
    const buttonBase = BABYLON.MeshBuilder.CreateCylinder('hubButtonBase', {
      diameter: 1.9, height: 0.22, tessellation: 24
    }, scene);
    buttonBase.parent = this.root;
    buttonBase.position.set(0, baseY + 1.76, 0);
    buttonBase.material = MB.Models.mat(scene, '#2a0c0c', '#1a0505');
    buttonBase.isPickable = false;

    const button = BABYLON.MeshBuilder.CreateCylinder('hubButton', {
      diameter: 1.25, height: 0.32, tessellation: 24
    }, scene);
    button.parent = this.root;
    button.position.set(0, baseY + 1.96, 0);
    button.material = MB.Models.glow(scene, '#ff2b2b');
    button.isPickable = false;

    const buttonRing = BABYLON.MeshBuilder.CreateTorus('hubButtonRing', {
      diameter: 1.55, thickness: 0.12, tessellation: 28
    }, scene);
    buttonRing.parent = this.root;
    buttonRing.rotation.x = Math.PI / 2;
    buttonRing.position.set(0, baseY + 1.72, 0);
    buttonRing.material = MB.Models.glow(scene, '#ffd400');
    buttonRing.isPickable = false;
    this.hubButton = { x: 0, y: baseY + 1.9, z: 0, radius: 3.2 };

    // Огромный открытый холл: колонны по краю и световые шахты сверху.
    const hallRadius = 500;
    const columnColor = level === 2 ? '#3a2a14' : '#2a2540';
    for (let i = 0; i < 16; i += 1) {
      const a = (i / 16) * Math.PI * 2;
      const x = Math.sin(a) * hallRadius;
      const z = Math.cos(a) * hallRadius;
      MB.Models.box(scene, 'hubColumn' + i, 12, 420, 12, columnColor, this.root, x, baseY + 210, z);
      MB.Models.box(scene, 'hubColumnCap' + i, 20, 10, 20, level === 2 ? '#8a5f10' : '#4b416d',
        this.root, x, baseY + 425, z);
      MB.Models.box(scene, 'hubColumnGlow' + i, 1.2, 360, 1.2,
        level === 2 ? '#ffd400' : '#9fe8ff', this.root,
        x, baseY + 210, z + 6.2, { glow: level === 2 ? '#ffd400' : '#9fe8ff' });
    }

    const beamMat = new BABYLON.StandardMaterial('hubBeamMat', scene);
    beamMat.diffuseColor = new BABYLON.Color3(0, 0, 0);
    beamMat.emissiveColor = BABYLON.Color3.FromHexString(level === 2 ? '#ffd400' : '#dceeff');
    beamMat.alpha = 0.10;
    beamMat.disableLighting = true;
    beamMat.backFaceCulling = false;
    this.trackMaterial(beamMat);
    const lightRing = BABYLON.MeshBuilder.CreateTorus('hubLightRing', {
      diameter: 880, thickness: 12, tessellation: 64
    }, scene);
    lightRing.parent = this.root;
    lightRing.position.y = baseY + 430;
    lightRing.rotation.x = Math.PI / 2;
    lightRing.isPickable = false;
    lightRing.material = MB.Models.glow(scene, level === 2 ? '#ffd400' : '#dceeff', 0.8);
    const beamPoints = [[-220, 150], [220, 150], [-150, -220], [150, -220]];
    beamPoints.forEach(function (pt, i) {
      const beam = BABYLON.MeshBuilder.CreateCylinder('hubLightBeam' + i, {
        diameterTop: 180, diameterBottom: 34, height: 520, tessellation: 24
      }, scene);
      beam.parent = MB.World.root;
      beam.position.set(pt[0], baseY + 260, pt[1]);
      beam.material = beamMat;
      beam.isPickable = false;
      beam.applyFog = false;
    });

    const sign = MB.Models.textPlane(scene, 'ЗАБРАТЬ ДЕНЬГИ', {
      width: 9, height: 2.2, color: '#ffd400', stroke: '#3a2400', fontSize: 56
    });
    sign.parent = this.root;
    sign.position.set(0, baseY + 5.0, 0);
    this.trackLabel(sign);

    if (level >= 2) {
      const floorDef = (MB.Data.floors || [])[level - 1] || null;
      const floorTitle = MB.Models.textPlane(scene,
        floorDef ? floorDef.title : ('ЭТАЖ ' + level), {
          width: 18, height: 3.2, color: '#ffd400', stroke: '#5a3600', fontSize: 72
        });
      floorTitle.parent = this.root;
      floorTitle.position.set(0, baseY + 12.5, 0);
      this.trackLabel(floorTitle);
      const floorSub = MB.Models.textPlane(scene,
        floorDef ? floorDef.subtitle : 'НОВЫЙ ЭТАЖ', {
          width: 19, height: 1.5, color: '#ffe9a8', stroke: '#3a2400', fontSize: 38
        });
      floorSub.parent = this.root;
      floorSub.position.set(0, baseY + 9.4, 0);
      this.trackLabel(floorSub);
    }

    const money = run ? run.money : 0;
    const sign2 = MB.Models.textPlane(scene, MB.Utils.formatMoney(money) + ' НА КОНУ', {
      width: 8.5, height: 1.7, color: '#8ef0a1', stroke: '#03230c', fontSize: 48
    });
    sign2.parent = this.root;
    sign2.position.set(0, baseY + 3.2, 0);
    this.trackLabel(sign2);

    const portals = [];
    const radius = 430;
    let normalCleared = 0;
    if (level >= 2) {
      const floorDef = (MB.Data.floors || [])[level - 1] || null;
      const ids = floorDef ? floorDef.bosses.slice() : [];
      const soon = floorDef && floorDef.comingSoon ? floorDef.comingSoon : 0;
      const ringSlots = ids.length + soon;
      for (let i = 0; i < ids.length; i += 1) {
        const id = ids[i];
        const def = MB.Data.bosses[id];
        if (!def) continue;
        const angle = (i / ringSlots) * Math.PI * 2;
        const pos = { x: Math.sin(angle) * radius, z: Math.cos(angle) * radius };
        const done = run && run.cleared.indexOf(id) >= 0;
        this.makeHubPlatform(pos, i, baseY);
        this.makeHubBridge(pos, i, baseY);
        portals.push(this.makePortal(pos, def, i, done, {
          scale: this.PORTAL_SCALE, y: baseY
        }));
      }
      for (let j = 0; j < soon; j += 1) {
        const index = ids.length + j;
        const angle = (index / ringSlots) * Math.PI * 2;
        const pos = { x: Math.sin(angle) * radius, z: Math.cos(angle) * radius };
        const def = {
          id: 'coming_soon_' + (j + 1), name: 'COMING SOON', short: 'COMING SOON',
          difficulty: 0, color: '#08080c', accent: '#08080c'
        };
        this.makeHubPlatform(pos, index, baseY);
        this.makeHubBridge(pos, index, baseY);
        const portal = this.makePortal(pos, def, index, false, {
          scale: this.PORTAL_SCALE,
          y: baseY,
          locked: true,
          comingSoon: true,
          lockText: 'COMING SOON'
        });
        portal.comingSoon = true;
        portal.locked = true;
        portals.push(portal);
      }
    } else {
      const secretId = (MB.Data.secret || [])[0];
      const secretDef = secretId ? MB.Data.bosses[secretId] : null;
      const ringSlots = MB.Data.portals.length + (secretDef ? 1 : 0);
      for (let i = 0; i < MB.Data.portals.length; i += 1) {
        const id = MB.Data.portals[i];
        const def = MB.Data.bosses[id];
        const angle = (i / ringSlots) * Math.PI * 2;
        const pos = { x: Math.sin(angle) * radius, z: Math.cos(angle) * radius };
        const done = run && run.cleared.indexOf(id) >= 0;
        this.makeHubPlatform(pos, i, baseY);
        this.makeHubBridge(pos, i, baseY);
        portals.push(this.makePortal(pos, def, i, done, { scale: this.PORTAL_SCALE, y: baseY }));
      }

      const normalIds = MB.Data.story.concat(MB.Data.portals);
      normalCleared = run ? normalIds.filter(function (id) {
        return run.cleared.indexOf(id) >= 0;
      }).length : 0;
      if (secretDef) {
        const secretDone = run && run.cleared.indexOf(secretDef.id) >= 0;
        const secretUnlocked = normalCleared >= normalIds.length - 2;
        const angle = (MB.Data.portals.length / ringSlots) * Math.PI * 2;
        const pos = { x: Math.sin(angle) * radius, z: Math.cos(angle) * radius };
        this.makeHubPlatform(pos, MB.Data.portals.length, baseY);
        this.makeHubBridge(pos, MB.Data.portals.length, baseY);
        const secret = this.makePortal(
          pos, secretDef, MB.Data.portals.length, secretDone,
          {
            scale: this.PORTAL_SCALE,
            y: baseY,
            locked: !secretUnlocked,
            lockText: 'ЗАКРЫТО: ' + normalCleared + ' / ' + normalIds.length
          }
        );
        secret.secret = true;
        secret.locked = !secretUnlocked;
        portals.push(secret);
      }
    }
    // Старые площадки-лифты удалены: переезд между этажами — только через
    // железную коробку с тросом (makeElevatorBridge).
    this.hubLift = [];

    // Новый мост с железной коробкой: внутри — кнопки всех этажей.
    this.makeElevatorBridge(baseY);

    // Камео-персонажи пасхалок.
    const cameos = [];
    if (this.hubElevator) {
      const guide = MB.Models.createGuide(scene);
      const gx = this.hubElevator.x - 9.5;
      const gz = this.hubElevator.z + 16;
      guide.root.parent = this.root;
      guide.root.position.set(gx, baseY, gz);
      guide.root.rotation.y = Math.PI * 0.2;
      this.cameoRoots.push(guide.root);
      cameos.push({ id: 'guide', x: gx, z: gz, radius: 4.2, mesh: guide.root });
    }

    // Кнопка режима болельщика — только на третьем этаже.
    this.hubSpectatorButton = null;
    if (level === 3) {
      const pos = { x: 0, z: -this.hubCenterRadius * 0.62 };
      this.makeHubPlatform(pos, 60, baseY);
      MB.Models.box(scene, 'hubSpecPillar', 4, 3.0, 4, '#2a1a3e', this.root,
        pos.x, baseY + 1.5, pos.z);
      MB.Models.box(scene, 'hubSpecTop', 3.2, 0.5, 3.2, '#b06cff', this.root,
        pos.x, baseY + 3.2, pos.z, { glow: '#b06cff' });
      const label = MB.Models.textPlane(scene, 'РЕЖИМ БОЛЕЛЬЩИКА', {
        width: 14, height: 1.8, color: '#e0c0ff', stroke: '#1a0a2a', fontSize: 44
      });
      label.parent = this.root;
      label.position.set(pos.x, baseY + 4.6, pos.z);
      this.trackLabel(label);
      this.hubSpectatorButton = { x: pos.x, y: baseY + 3.4, z: pos.z, radius: 6 };
    }

    // Кнопка режима ветерана — только на четвёртом этаже.
    this.hubVeteranButton = null;
    if (level === 4) {
      const pos = { x: 0, z: -this.hubCenterRadius * 0.62 };
      this.makeHubPlatform(pos, 61, baseY);
      MB.Models.box(scene, 'hubVetPillar', 4, 3.0, 4, '#1e2a3a', this.root,
        pos.x, baseY + 1.5, pos.z);
      MB.Models.box(scene, 'hubVetTop', 3.2, 0.5, 3.2, '#9fb4c8', this.root,
        pos.x, baseY + 3.2, pos.z, { glow: '#dfe8ff' });
      const label = MB.Models.textPlane(scene, 'РЕЖИМ ВЕТЕРАНА', {
        width: 14, height: 1.8, color: '#dfe8ff', stroke: '#0a1420', fontSize: 44
      });
      label.parent = this.root;
      label.position.set(pos.x, baseY + 4.6, pos.z);
      this.trackLabel(label);
      this.hubVeteranButton = { x: pos.x, y: baseY + 3.4, z: pos.z, radius: 6 };
    }

    // Пасхалки: звезда Terraria, сундук Dead Cells, скамейка Hollow Knight.
    const secrets = [];
    if (level === 1) {
      const star = MB.Models.sphere(scene, 'hubStarSecret', 1.5, '#ffd400',
        this.root, 16, baseY + 2.6, -16, { glow: '#ffd400', segments: 8 });
      const starRing = MB.Models.sphere(scene, 'hubStarHalo', 2.4, '#ffd400',
        this.root, 16, baseY + 2.6, -16, { glow: '#8a5f10', alpha: 0.22, segments: 8 });
      starRing.isPickable = false;
      if (MB.Secrets && MB.Game &&
        !MB.Secrets.available('star', run, MB.Game.profile)) {
        star.setEnabled(false);
      }
      secrets.push({ id: 'star', x: 16, y: baseY, z: -16, radius: 4.2, mesh: star });

      MB.Models.box(scene, 'hubChestBody', 2.0, 1.2, 1.2, '#3a2412',
        this.root, -18, baseY + 0.6, 12);
      MB.Models.box(scene, 'hubChestLid', 2.1, 0.4, 1.3, '#5a3418',
        this.root, -18, baseY + 1.3, 12);
      MB.Models.box(scene, 'hubChestSeal', 0.5, 0.5, 0.1, '#e8262a',
        this.root, -18, baseY + 1.0, 12.65, { glow: '#e8262a' });
      secrets.push({ id: 'chest', x: -18, y: baseY, z: 12, radius: 3.6 });
    }

    // Рыцарь сидит на скамейке возле секретного портала.
    const secretPortal = portals.filter(function (portal) { return portal.secret; })[0];
    if (secretPortal) {
      const bx = secretPortal.pos.x * 0.93;
      const bz = secretPortal.pos.z * 0.93;
      MB.Models.box(scene, 'hubBenchSeat', 2.8, 0.3, 0.9, '#4e3520',
        this.root, bx, baseY + 0.8, bz);
      MB.Models.box(scene, 'hubBenchBack', 2.8, 0.9, 0.22, '#6b4326',
        this.root, bx, baseY + 1.35, bz - 0.35);
      MB.Models.box(scene, 'hubBenchLegL', 0.22, 0.8, 0.22, '#2f2110',
        this.root, bx - 1.1, baseY + 0.4, bz);
      MB.Models.box(scene, 'hubBenchLegR', 0.22, 0.8, 0.22, '#2f2110',
        this.root, bx + 1.1, baseY + 0.4, bz);
      const knight = MB.Models.createKnightSeated(scene);
      knight.root.parent = this.root;
      knight.root.position.set(bx + 0.7, baseY + 0.85, bz + 0.1);
      knight.root.rotation.y = Math.atan2(-bx, -bz);
      this.cameoRoots.push(knight.root);
      cameos.push({ id: 'knight', x: bx, z: bz, radius: 3.8, mesh: knight.root });
      secrets.push({ id: 'bench', x: bx, z: bz, radius: 3.8 });
    }

    // Четвёртый этаж: Квиррел на крыше и мавзолей Безголового.
    let mausoleum = null;
    if (level === 4) {
      const roofY = baseY + 28;
      MB.Models.box(scene, 'hubRoofPerch', 14, 1, 10, '#2a2540',
        this.root, 0, roofY, -60);
      MB.Models.box(scene, 'hubRoofSupportL', 1, 28, 1, '#2a2540',
        this.root, -6, baseY + 14, -60);
      MB.Models.box(scene, 'hubRoofSupportR', 1, 28, 1, '#2a2540',
        this.root, 6, baseY + 14, -60);
      const landing = { x: 24, z: -24 };
      const foundQuirrel = !!(MB.Cameos && MB.Game &&
        MB.Cameos.found(MB.Game.profile, 'quirrel'));
      const quirrel = MB.Models.createQuirrel(scene);
      quirrel.root.parent = this.root;
      this.cameoRoots.push(quirrel.root);
      if (foundQuirrel) {
        quirrel.root.position.set(landing.x, baseY, landing.z);
        quirrel.root.rotation.y = Math.PI;
      } else {
        quirrel.root.position.set(0, roofY + 0.5, -60);
        quirrel.root.rotation.y = Math.PI;
      }
      cameos.push({
        id: 'quirrel',
        x: foundQuirrel ? landing.x : 0,
        z: foundQuirrel ? landing.z : -60,
        radius: 4.2,
        mesh: quirrel.root,
        down: foundQuirrel,
        landing: landing
      });

      // Мавзолей за дверью.
      const doorZ = 106;
      this.makeHubPlatform({ x: 0, z: doorZ }, 81, baseY);
      this.makeHubBridge({ x: 0, z: doorZ }, 81, baseY);
      const roomZ = 120;
      MB.Models.box(scene, 'mausFloor', 28, 1, 28, '#2a2418',
        this.root, 0, baseY - 0.5, roomZ);
      MB.Models.box(scene, 'mausRoof', 28, 1, 28, '#1a1610',
        this.root, 0, baseY + 9.5, roomZ);
      MB.Models.box(scene, 'mausWallL', 1, 9, 28, '#3a3226',
        this.root, -14, baseY + 5, roomZ);
      MB.Models.box(scene, 'mausWallR', 1, 9, 28, '#3a3226',
        this.root, 14, baseY + 5, roomZ);
      MB.Models.box(scene, 'mausWallBack', 28, 9, 1, '#3a3226',
        this.root, 0, baseY + 5, roomZ + 14);
      MB.Models.box(scene, 'mausWallFrontL', 9, 9, 1, '#3a3226',
        this.root, -9.5, baseY + 5, roomZ - 14);
      MB.Models.box(scene, 'mausWallFrontR', 9, 9, 1, '#3a3226',
        this.root, 9.5, baseY + 5, roomZ - 14);
      MB.Models.box(scene, 'mausAltar', 5, 1.4, 3, '#4a3a20',
        this.root, 0, baseY + 1.2, roomZ + 6);
      MB.Models.box(scene, 'mausSarc1', 5, 1.2, 2.2, '#3a3226',
        this.root, -8, baseY + 1.1, roomZ + 2);
      MB.Models.box(scene, 'mausSarc2', 5, 1.2, 2.2, '#3a3226',
        this.root, 8, baseY + 1.1, roomZ + 2);
      [ -10, -5, 5, 10 ].forEach(function (x, i) {
        MB.Models.box(scene, 'mausCandle' + i, 0.2, 0.8, 0.2, '#ffd400',
          MB.World.root, x, baseY + 5.4, roomZ + 12, { glow: '#ff8a3c' });
      });
      const open = !!(run && run.cleared.indexOf('magma_golem') >= 0);
      const door = MB.Models.box(scene, 'mausDoor', 8, 7, 0.6,
        open ? '#8a6a1a' : '#1a140c', this.root, 0, baseY + 3.5, doorZ + 0.3,
        open ? { glow: '#8a5f10' } : {});
      if (open) door.setEnabled(false);
      const beheaded = MB.Models.createBeheaded(scene);
      beheaded.root.parent = this.root;
      beheaded.root.position.set(0, baseY, roomZ + 6);
      beheaded.root.rotation.y = Math.PI;
      this.cameoRoots.push(beheaded.root);
      cameos.push({
        id: 'beheaded', x: 0, z: roomZ + 6, radius: 4.5, mesh: beheaded.root
      });
      mausoleum = {
        door: { x: 0, z: doorZ, radius: 5.5 },
        open: open,
        spawn: { x: 0, y: baseY, z: roomZ + 4 },
        exit: { x: 0, y: baseY, z: roomZ - 6 },
        outside: { x: 0, y: baseY, z: doorZ - 6 }
      };
    }

    this.hubLastSafe = { x: this.hubSpawn.x, y: baseY, z: this.hubSpawn.z };
    return {
      spawn: this.hubSpawn,
      portals: portals,
      radius: radius,
      bounds: this.hubBounds,
      portalScale: this.PORTAL_SCALE,
      bridges: this.hubBridges,
      floor: level,
      baseY: baseY,
      lift: this.hubLift || [],
      elevator: this.hubElevator || null,
      spectatorButton: this.hubSpectatorButton || null,
      veteranButton: this.hubVeteranButton || null,
      secrets: secrets,
      cameos: cameos,
      mausoleum: mausoleum,
      secretUnlocked: level !== 1
        ? false
        : normalCleared >= (MB.Data.story.length + MB.Data.portals.length - 2),
      normalCleared: normalCleared
    };
  },

  makeHubPlatform(pos, index, baseY) {
    const scene = this.scene;
    const y = baseY || 0;
    const platform = BABYLON.MeshBuilder.CreateCylinder('hubPortalPlatform' + index, {
      diameter: 90, height: 2, tessellation: 32
    }, scene);
    platform.parent = this.root;
    platform.position.set(pos.x, y - 1, pos.z);
    platform.material = MB.Models.mat(scene, this.hubFloor === 2 ? '#3a2a14' : '#26213a',
      this.hubFloor === 2 ? '#1a1208' : '#0d0b14');
    platform.receiveShadows = true;
    this.hubPortalPlatforms.push({ x: pos.x, z: pos.z, y: y, radius: 45 });
    return platform;
  },

  makeHubBridge(pos, index, baseY) {
    const scene = this.scene;
    const y = baseY || 0;
    const length = Math.hypot(pos.x, pos.z);
    const angle = Math.atan2(pos.x, pos.z);
    const midX = pos.x * 0.5;
    const midZ = pos.z * 0.5;
    const bridge = MB.Models.box(scene, 'hubBridge' + index, 22, 1.2, length,
      this.hubFloor === 2 ? '#3a2a14' : '#2c2640', this.root, midX, y - 0.6, midZ, { rot: [0, angle, 0] });
    MB.Models.box(scene, 'hubBridgeGlow' + index, 0.7, 0.12, length,
      this.hubFloor === 2 ? '#ffd400' : '#8ef0ff', bridge, -9, 0.68, 0,
      { glow: this.hubFloor === 2 ? '#ffd400' : '#8ef0ff' });
    MB.Models.box(scene, 'hubBridgeGlowR' + index, 0.7, 0.12, length,
      this.hubFloor === 2 ? '#ff9a3c' : '#b06cff', bridge, 9, 0.68, 0,
      { glow: this.hubFloor === 2 ? '#ff9a3c' : '#b06cff' });
    MB.Models.box(scene, 'hubRailL' + index, 0.8, 2.4, length,
      this.hubFloor === 2 ? '#6a4a1a' : '#4b416d', bridge, -11, 1.2, 0);
    MB.Models.box(scene, 'hubRailR' + index, 0.8, 2.4, length,
      this.hubFloor === 2 ? '#6a4a1a' : '#4b416d', bridge, 11, 1.2, 0);
    this.hubBridges.push({
      x1: 0, z1: 0, x2: pos.x, z2: pos.z, width: 22, y: y
    });
    return bridge;
  },

  // Мост к железной коробке с тросом и кнопками этажей.
  makeElevatorBridge(baseY) {
    const scene = this.scene;
    const y = baseY || 0;
    const pos = { x: 0, z: -170 };
    this.makeHubPlatform(pos, 70, y);
    this.makeHubBridge(pos, 70, y);
    const root = new BABYLON.TransformNode('hubElevator', scene);
    root.parent = this.root;
    root.position.set(pos.x, y, pos.z);
    MB.Models.box(scene, 'elevatorBox', 4.4, 4.6, 4.4, '#3a3f47', root, 0, 2.3, 0);
    MB.Models.box(scene, 'elevatorTrim', 4.8, 0.36, 4.8, '#6b7280', root, 0, 4.7, 0,
      { glow: '#8a8f99' });
    MB.Models.box(scene, 'elevatorDoor', 2.6, 3.2, 0.24, '#2a2f38', root, 0, 1.7, 2.28);
    MB.Models.box(scene, 'elevatorCable', 0.28, 70, 0.28, '#8a8f99', root, 0, 39, 0);
    MB.Models.box(scene, 'elevatorHook', 1.4, 0.6, 1.4, '#ffd400', root, 0, 5.2, 0,
      { glow: '#ffd400' });
    const floors = MB.Data.floors || [];
    for (let i = 0; i < floors.length; i += 1) {
      const active = floors[i].index === this.hubFloor;
      const bx = (i - (floors.length - 1) / 2) * 1.0;
      MB.Models.box(scene, 'elevatorBtn' + i, 0.72, 0.14, 0.42,
        active ? '#3ddc84' : '#ffd400', root, bx, 2.9, 2.34,
        { glow: active ? '#3ddc84' : '#ffd400' });
      const label = MB.Models.textPlane(scene, String(floors[i].index), {
        width: 0.7, height: 0.5, color: '#ffffff', stroke: '#101014', fontSize: 96
      });
      label.parent = root;
      label.position.set(bx, 2.05, 2.36);
      this.trackLabel(label);
    }
    this.hubElevator = { x: pos.x, z: pos.z, radius: 7.5 };
  },

  hubGroundAt(x, z) {
    if (!this.hub) return 0;
    const y = this.hubBaseY || 0;
    if (Math.hypot(x, z) <= this.hubCenterRadius + 0.5) return y;
    for (let i = 0; i < this.hubPortalPlatforms.length; i += 1) {
      const p = this.hubPortalPlatforms[i];
      if (MB.Utils.dist2D({ x: x, z: z }, p) <= p.radius + 0.5) return y;
    }
    for (let i = 0; i < this.hubBridges.length; i += 1) {
      const b = this.hubBridges[i];
      // Небольшой запас по краям: визуальный мост и опора не расходятся.
      if (this.distanceToSegment(x, z, b.x1, b.z1, b.x2, b.z2) <= b.width * 0.5 + 1.25) {
        return y;
      }
    }
    return null;
  },

  hubClampPosition(x, z) {
    if (!this.hub) return { x: x, z: z };
    // Не тянем игрока к ближайшему мосту: все мосты сходятся в центре,
    // и такое «притяжение» ошибочно возвращало игрока назад.
    // Опора определяется только через hubGroundAt(), а за перила можно упасть.
    return { x: x, z: z };
  },

  distanceToSegment(x, z, x1, z1, x2, z2) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len2 = dx * dx + dz * dz;
    if (len2 <= 0.0001) return Math.hypot(x - x1, z - z1);
    let t = ((x - x1) * dx + (z - z1) * dz) / len2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(x - (x1 + dx * t), z - (z1 + dz * t));
  },

  applyTheme(theme) {
    const scene = this.scene;
    scene.clearColor = BABYLON.Color4.FromHexString(theme.skyTop + 'ff');
    scene.fogMode = MB.Config.quality.fog ? BABYLON.Scene.FOGMODE_EXP2 : BABYLON.Scene.FOGMODE_NONE;
    scene.fogColor = BABYLON.Color3.FromHexString(theme.fog || theme.skyBottom);
    scene.fogDensity = theme.fogDensity || 0.007;

    if (this.hemi) {
      this.hemi.intensity = theme.hemi || 0.7;
      this.hemi.diffuse = BABYLON.Color3.FromHexString(theme.skyBottom || '#ffffff');
      this.hemi.groundColor = BABYLON.Color3.FromHexString(theme.fog || '#444444');
    }
    if (this.sun) {
      this.sun.intensity = theme.sun || 2.6;
      this.sun.diffuse = BABYLON.Color3.FromHexString(theme.light || '#ffffff');
      this.sun.specular = BABYLON.Color3.FromHexString(theme.light || '#ffffff');
    }
  },

  makeSky(theme) {
    const scene = this.scene;
    const cv = document.createElement('canvas');
    cv.width = 16;
    cv.height = 256;
    const ctx = cv.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, theme.skyTop);
    grad.addColorStop(0.62, theme.skyBottom);
    grad.addColorStop(1, theme.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 16, 256);
    if (theme.stars) {
      for (let i = 0; i < 130; i += 1) {
        const x = Math.random() * 16;
        const y = Math.random() * 150;
        const s = Math.random() > 0.85 ? 1.6 : 1;
        ctx.fillStyle = 'rgba(255,255,255,' + (0.4 + Math.random() * 0.6) + ')';
        ctx.fillRect(x, y, s, s);
      }
    }
    const tex = new BABYLON.DynamicTexture('skyTex', cv, scene, false);
    const span = Math.max(80, (this.theme && this.theme.half) || 40);
    const domeSize = this.hub ? 1800 : Math.max(620, span * 4.2);
    const dome = BABYLON.MeshBuilder.CreateSphere('skyDome', {
      diameter: domeSize, segments: 16, sideOrientation: BABYLON.Mesh.BACKSIDE
    }, scene);
    const mat = new BABYLON.StandardMaterial('skyMat', scene);
    mat.emissiveTexture = tex;
    mat.diffuseColor = new BABYLON.Color3(0, 0, 0);
    mat.specularColor = new BABYLON.Color3(0, 0, 0);
    mat.disableLighting = true;
    mat.backFaceCulling = false;
    dome.material = mat;
    dome.isPickable = false;
    dome.infiniteDistance = true;
    dome.applyFog = false;
    this.trackMaterial(mat);
    this.trackTexture(tex);
    this.sky = dome;
  },

  makeIsland(theme) {
    const scene = this.scene;
    const radius = theme.islandRadius || 26;
    const count = theme.sectors || 6;
    const step = (Math.PI * 2) / count;
    this.islandRadius = radius;
    this.islandSectors = [];

    const tex = new BABYLON.DynamicTexture('islandTex', { width: 128, height: 128 }, scene, false);
    const ctx = tex.getContext();
    const rng = MB.Utils.rng(theme.seed || 1);
    ctx.fillStyle = theme.ground;
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 18; i += 1) {
      ctx.fillStyle = i % 3 === 0 ? theme.groundAlt : (i % 3 === 1 ? '#6fa84a' : theme.ground);
      ctx.fillRect(Math.floor(rng() * 120), Math.floor(rng() * 120), 8 + Math.floor(rng() * 10), 8 + Math.floor(rng() * 10));
    }
    tex.update();
    tex.uScale = 5;
    tex.vScale = 5;
    const mat = new BABYLON.StandardMaterial('islandMat', scene);
    mat.diffuseTexture = tex;
    mat.specularColor = new BABYLON.Color3(0, 0, 0);
    mat.backFaceCulling = false;
    this.trackMaterial(mat);
    this.trackTexture(tex);

    for (let i = 0; i < count; i += 1) {
      const pivot = new BABYLON.TransformNode('sectorPivot' + i, scene);
      pivot.parent = this.root;
      pivot.rotation.y = i * step;
      const mesh = BABYLON.MeshBuilder.CreateDisc('islandSector' + i, {
        radius: radius,
        tessellation: 28,
        arc: step,
        sideOrientation: BABYLON.Mesh.DOUBLESIDE
      }, scene);
      mesh.rotation.x = Math.PI / 2;
      mesh.position.y = 0.04;
      mesh.parent = pivot;
      mesh.material = mat;
      mesh.receiveShadows = true;
      mesh.isPickable = false;
      const angle = (i + 0.5) * step;
      this.islandSectors.push({
        index: i,
        pivot: pivot,
        mesh: mesh,
        removed: false,
        angle: angle,
        center: { x: Math.cos(angle) * radius * 0.62, z: Math.sin(angle) * radius * 0.62 }
      });
    }

    const center = BABYLON.MeshBuilder.CreateDisc('islandCenter', {
      radius: 7, tessellation: 36, sideOrientation: BABYLON.Mesh.DOUBLESIDE
    }, scene);
    center.rotation.x = Math.PI / 2;
    center.position.y = 0.05;
    center.parent = this.root;
    center.material = mat;
    center.receiveShadows = true;
    center.isPickable = false;

    const rim = BABYLON.MeshBuilder.CreateTorus('islandRim', {
      diameter: radius * 2, thickness: 1.6, tessellation: 48
    }, scene);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = -0.12;
    rim.parent = this.root;
    rim.material = MB.Models.mat(scene, theme.rim);
    rim.isPickable = false;
  },

  // Дно вокруг острова: без него под водой видна только пустота.
  makeSeabed(theme) {
    const scene = this.scene;
    const waterCfg = MB.Config.player.water;
    const seabedY = waterCfg.seabed;
    this.seabedY = seabedY;
    const size = (theme.half || MB.Config.arena.half) * 2 + 80;

    const floor = BABYLON.MeshBuilder.CreateGround('seabed', {
      width: size, height: size, subdivisions: 2
    }, scene);
    floor.parent = this.root;
    floor.position.y = seabedY;
    floor.receiveShadows = true;
    floor.isPickable = false;
    const floorMat = new BABYLON.StandardMaterial('seabedMat', scene);
    floorMat.diffuseColor = BABYLON.Color3.FromHexString('#7a6b4c');
    floorMat.emissiveColor = BABYLON.Color3.FromHexString('#0d1f26');
    floorMat.specularColor = new BABYLON.Color3(0, 0, 0);
    floor.material = floorMat;
    this.trackMaterial(floorMat);
    this.seabed = floor;

    const rng = MB.Utils.rng((theme.seed || 1) + 77);
    const rockColors = ['#59646a', '#46565c', '#6d777c'];
    for (let i = 0; i < 30; i += 1) {
      const angle = rng() * Math.PI * 2;
      const radius = 12 + rng() * 58;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const w = 1.4 + rng() * 4.2;
      const h = 0.8 + rng() * 2.6;
      const d = 1.4 + rng() * 4.2;
      MB.Models.box(scene, 'seabedRock' + i, w, h, d,
        rockColors[i % rockColors.length], this.root,
        x, seabedY + h / 2, z,
        { rot: [0, rng() * Math.PI, 0] });
    }
    for (let i = 0; i < 18; i += 1) {
      const angle = rng() * Math.PI * 2;
      const radius = 10 + rng() * 54;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const h = 2.4 + rng() * 4.6;
      MB.Models.box(scene, 'seabedWeed' + i, 0.28, h, 0.28,
        i % 2 ? '#2f7a5a' : '#3c8f68', this.root,
        x, seabedY + h / 2, z,
        { rot: [0, rng() * Math.PI, (rng() - 0.5) * 0.28] });
    }
  },

  isOnIsland(x, z) {
    if (!this.islandSectors || this.islandSectors.length === 0) return true;
    const r = Math.hypot(x, z);
    if (r <= 7) return true;
    if (r > this.islandRadius) return false;
    let angle = Math.atan2(z, x);
    if (angle < 0) angle += Math.PI * 2;
    const step = (Math.PI * 2) / this.islandSectors.length;
    const index = Math.floor(angle / step) % this.islandSectors.length;
    return !this.islandSectors[index].removed;
  },

  pickIslandSectors(count, angle) {
    if (!this.islandSectors) return [];
    const alive = this.islandSectors.filter(function (sector) { return !sector.removed; });
    const take = Math.min(count || 1, Math.max(0, alive.length - 2));
    if (take <= 0) return [];
    if (typeof angle === 'number' && isFinite(angle)) {
      const target = ((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      return alive.slice().sort(function (a, b) {
        function distance(sector) {
          return Math.abs(Math.atan2(
            Math.sin(sector.angle - target),
            Math.cos(sector.angle - target)
          ));
        }
        return distance(a) - distance(b);
      }).slice(0, take);
    }
    return MB.Utils.shuffle(alive).slice(0, take);
  },

  // Красные клинья-предупреждение: показывают опасные сектора.
  warnBite(count, angle) {
    this.clearWarn();
    const picked = this.pickIslandSectors(count, angle);
    if (!picked.length) return [];
    const scene = this.scene;
    this.pendingBite = picked.map(function (sector) { return sector.index; });
    const step = (Math.PI * 2) / this.islandSectors.length;
    const mat = new BABYLON.StandardMaterial('biteWarnMat', scene);
    mat.diffuseColor = new BABYLON.Color3(0.2, 0, 0);
    mat.emissiveColor = BABYLON.Color3.FromHexString('#ff2b2b');
    mat.specularColor = new BABYLON.Color3(0, 0, 0);
    mat.alpha = 0.45;
    mat.disableLighting = true;
    mat.backFaceCulling = false;
    mat.zOffset = -8;
    this.trackMaterial(mat);

    picked.forEach(function (sector) {
      const mesh = BABYLON.MeshBuilder.CreateDisc('biteWarn' + sector.index, {
        radius: this.islandRadius * 0.96,
        tessellation: 28,
        arc: step,
        sideOrientation: BABYLON.Mesh.DOUBLESIDE
      }, scene);
      mesh.rotation.x = Math.PI / 2;
      mesh.position.y = 0.12;
      mesh.parent = sector.pivot;
      mesh.material = mat;
      mesh.isPickable = false;
      this.biteWarnings.push({ sector: sector, mesh: mesh, mat: mat });
    }, this);
    return picked;
  },

  clearWarn() {
    this.biteWarnings.forEach(function (warning) {
      if (warning.mesh) warning.mesh.dispose(false, false);
      if (warning.mat) {
        try { warning.mat.dispose(); } catch (error) { /* пусто */ }
      }
    });
    this.biteWarnings = [];
    this.pendingBite = null;
  },

  hasBiteWarning() {
    return this.biteWarnings.length > 0;
  },

  biteIsland(count, angle) {
    if (!this.islandSectors) return [];
    const pending = this.pendingBite ? this.pendingBite.slice() : null;
    let picked = null;
    if (pending && pending.length) {
      const byIndex = {};
      this.islandSectors.forEach(function (sector) { byIndex[sector.index] = sector; });
      picked = pending.map(function (index) { return byIndex[index]; })
        .filter(function (sector) { return sector && !sector.removed; });
    }
    if (!picked || !picked.length) picked = this.pickIslandSectors(count, angle);
    if (!picked.length) {
      this.clearWarn();
      return [];
    }
    this.clearWarn();
    picked.forEach(function (sector) {
      sector.removed = true;
      if (sector.mesh) sector.mesh.dispose(false, false);
      MB.Effects.burst(
        new BABYLON.Vector3(sector.center.x, 0.8, sector.center.z),
        '#8ef0ff', 2.4
      );
      MB.Effects.spark(
        new BABYLON.Vector3(sector.center.x, 0.8, sector.center.z),
        '#d8f4ff', 20, 8
      );
    });
    MB.Effects.shake(1.4);
    MB.Audio.sfx('explosion');
    return picked;
  },

  makeGround(theme) {
    const scene = this.scene;
    const half = theme.half || MB.Config.arena.half;
    const size = half * 2;
    const floor = BABYLON.MeshBuilder.CreateGround('arenaFloor', { width: size, height: size }, scene);
    floor.parent = this.root;
    floor.receiveShadows = true;

    const tex = new BABYLON.DynamicTexture('groundTex', { width: 256, height: 256 }, scene, false);
    const ctx = tex.getContext();
    const rng = MB.Utils.rng(theme.seed || 1);
    for (let i = 0; i < 4; i += 1) {
      for (let j = 0; j < 4; j += 1) {
        ctx.fillStyle = (i + j) % 2 === 0 ? theme.ground : theme.groundAlt;
        ctx.fillRect(i * 64, j * 64, 64, 64);
        for (let k = 0; k < 10; k += 1) {
          const a = 0.04 + rng() * 0.1;
          ctx.fillStyle = rng() > 0.5 ? 'rgba(0,0,0,' + a + ')' : 'rgba(255,255,255,' + a * 0.7 + ')';
          ctx.fillRect(i * 64 + Math.floor(rng() * 58), j * 64 + Math.floor(rng() * 58), 4 + Math.floor(rng() * 5), 4 + Math.floor(rng() * 5));
        }
      }
    }
    tex.update();
    tex.uScale = size / 4;
    tex.vScale = size / 4;
    const mat = new BABYLON.StandardMaterial('groundMat', scene);
    mat.diffuseTexture = tex;
    mat.specularColor = new BABYLON.Color3(0, 0, 0);
    floor.material = mat;
    this.trackMaterial(mat);
    this.trackTexture(tex);

    const wallH = 2.6;
    const t = MB.Config.arena.wall;
    const edges = [
      { x: 0, z: half + t / 2, w: size + t * 2, d: t },
      { x: 0, z: -half - t / 2, w: size + t * 2, d: t },
      { x: half + t / 2, z: 0, w: t, d: size },
      { x: -half - t / 2, z: 0, w: t, d: size }
    ];
    edges.forEach(function (e, i) {
      MB.Models.box(scene, 'wall' + i, e.w, wallH, e.d, theme.rim, this.root, e.x, wallH / 2, e.z);
      MB.Models.box(scene, 'wallTop' + i, e.w, 0.4, e.d + 0.04, theme.ground, this.root, e.x, wallH + 0.15, e.z);
    }, this);
  },

  makeWater(theme) {
    const scene = this.scene;
    const half = theme.half || MB.Config.arena.half;
    const extra = theme.island ? 60 : 2;
    const plane = BABYLON.MeshBuilder.CreateGround('water', {
      width: half * 2 + extra, height: half * 2 + extra
    }, scene);
    plane.parent = this.root;
    const waterY = theme.island ? -0.2 : theme.water;
    plane.position.y = waterY;
    plane.isPickable = false;
    const mat = new BABYLON.StandardMaterial('waterMat', scene);
    mat.diffuseColor = BABYLON.Color3.FromHexString('#2f8fb8');
    mat.emissiveColor = BABYLON.Color3.FromHexString('#0a2b3a');
    mat.specularColor = new BABYLON.Color3(0.2, 0.4, 0.5);
    mat.alpha = theme.island ? 0.75 : 0.55;
    mat.backFaceCulling = false;
    plane.material = mat;
    this.trackMaterial(mat);
    this.water = plane;
    this.waterBaseY = waterY;
  },

  // Подводный туман и цвет; при всплытии возвращается вид арены.
  setUnderwater(value) {
    if (!this.scene) return;
    const on = !!value;
    if (this.underwater === on) return;
    const scene = this.scene;
    if (on) {
      this._surfaceLook = {
        fogColor: scene.fogColor ? scene.fogColor.clone() : null,
        fogDensity: scene.fogDensity,
        fogMode: scene.fogMode,
        clearColor: scene.clearColor ? scene.clearColor.clone() : null
      };
      scene.fogMode = BABYLON.Scene.FOGMODE_EXP2;
      scene.fogColor = BABYLON.Color3.FromHexString('#0a3a52');
      scene.fogDensity = 0.085;
      scene.clearColor = BABYLON.Color4.FromHexString('#0a3a52ff');
    } else if (this._surfaceLook) {
      const look = this._surfaceLook;
      if (look.fogColor) scene.fogColor = look.fogColor;
      scene.fogDensity = look.fogDensity;
      scene.fogMode = look.fogMode;
      if (look.clearColor) scene.clearColor = look.clearColor;
      this._surfaceLook = null;
    }
    this.underwater = on;
  },

  makePortal(pos, def, index, done, opts) {
    const options = opts || {};
    // Колоссальный каменный голем всегда доступен: никаких замков и цепей.
    const forceUnlocked = def.id === 'stone_golem';
    const locked = forceUnlocked ? false : !!options.locked;
    const comingSoon = !!options.comingSoon;
    const scale = options.scale || 1;
    const baseY = options.y || 0;
    const scene = this.scene;
    const node = new BABYLON.TransformNode('portal_' + def.id, scene);
    node.parent = this.root;
    node.position.set(pos.x, baseY, pos.z);
    node.rotation.y = Math.atan2(pos.x, pos.z);

    const visual = new BABYLON.TransformNode('portalVisual_' + def.id, scene);
    visual.parent = node;
    visual.scaling.setAll(scale);
    visual.position.y = -0.4 * scale;

    const frameColor = comingSoon ? '#050508' : (done ? '#1f5a3a' : '#241f38');
    MB.Models.box(scene, 'pfL', 0.3, 5.8, 0.5, frameColor, visual, -2.55, 3.1, 0);
    MB.Models.box(scene, 'pfR', 0.3, 5.8, 0.5, frameColor, visual, 2.55, 3.1, 0);
    MB.Models.box(scene, 'pfT', 5.4, 0.3, 0.5, frameColor, visual, 0, 5.85, 0);
    MB.Models.box(scene, 'pfB', 5.4, 0.3, 0.5, frameColor, visual, 0, 0.45, 0);

    const palette = this.PORTAL_COLORS[def.id] || { top: '#8ef0ff', bottom: '#8ef0ff' };
    const topColor = comingSoon ? '#050508' : (locked ? '#6a6a7a' : (done ? '#3ddc84' : palette.top));
    const bottomColor = comingSoon ? '#0a0a10' : (locked ? '#555566' : (done ? '#7aff9a' : palette.bottom));

    function makeInner(name, color, y) {
      const inner = BABYLON.MeshBuilder.CreatePlane(name, {
        width: 4.0, height: 2.62, sideOrientation: BABYLON.Mesh.DOUBLESIDE
      }, scene);
      inner.parent = visual;
      inner.position.set(0, y, 0);
      inner.isPickable = false;
      const innerMat = new BABYLON.StandardMaterial('portalMat_' + def.id + '_' + name, scene);
      innerMat.emissiveColor = BABYLON.Color3.FromHexString(color);
      innerMat.diffuseColor = new BABYLON.Color3(0, 0, 0);
      innerMat.specularColor = new BABYLON.Color3(0, 0, 0);
      innerMat.alpha = comingSoon ? 0.94 : 0.55;
      innerMat.disableLighting = true;
      innerMat.backFaceCulling = false;
      inner.material = innerMat;
      MB.World.trackMaterial(innerMat);
      return inner;
    }

    const innerTop = makeInner('portalInnerTop', topColor, 4.51);
    const innerBottom = makeInner('portalInnerBottom', bottomColor, 1.89);

    const ring = BABYLON.MeshBuilder.CreateTorus('portalRing', {
      diameter: 5.2, thickness: 0.09, tessellation: 32
    }, scene);
    ring.parent = visual;
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 3.2, 0);
    ring.isPickable = false;
    ring.material = MB.Models.glow(scene, topColor, 0.9);

    const labelText = comingSoon ? 'COMING SOON' : (locked ? options.lockText : def.name);
    const label = MB.Models.textPlane(scene, labelText, {
      width: comingSoon ? 8 : 7, height: 1.4,
      color: comingSoon ? '#7a7a88' : (locked ? '#9a9aa8' : (done ? '#7aff9a' : '#ffd400')),
      stroke: '#000000', fontSize: 44
    });
    label.parent = node;
    label.position.set(0, 5.6 * scale + 34, 0);
    label.scaling.setAll(Math.max(1, scale * 0.08));
    label.rotation.y = Math.PI;
    this.trackLabel(label);

    const subText = comingSoon ? 'ПОРТАЛ ЗАКРЫТ'
      : MB.Utils.formatMoney(MB.Config.reward) + ' · ' + MB.Utils.stars(def.difficulty);
    const sub = MB.Models.textPlane(scene, subText, {
      width: 6, height: 1.1,
      color: comingSoon ? '#555566' : (done ? '#9fe8b5' : '#f2e3b3'),
      stroke: '#000000', fontSize: 38
    });
    sub.parent = node;
    sub.position.set(0, 5.6 * scale + 16, 0);
    sub.scaling.setAll(Math.max(1, scale * 0.065));
    sub.rotation.y = Math.PI;
    this.trackLabel(sub);

    const icon = this.makePortalIcon(def.id, node, topColor);
    icon.position.set(0, 3.2 * scale - 0.4 * scale, -1.2);
    icon.rotation.y = Math.PI;
    icon.scaling.setAll(Math.max(4, scale * 0.32));
    const iconScale = Math.max(4, scale * 0.32);

    let check = null;
    if (done && !comingSoon) {
      icon.setEnabled(false);
      check = MB.Models.textPlane(scene, '✔', {
        width: 3.2, height: 3.2, color: '#7aff9a', stroke: '#003d1a', fontSize: 120
      });
      check.parent = node;
      check.position.set(0, 3.2 * scale - 0.4 * scale, -1.2);
      check.scaling.setAll(iconScale);
      check.rotation.y = Math.PI;
      this.trackLabel(check);
    }

    if (locked) {
      const chainColor = comingSoon ? '#1a1a22' : '#8a8a96';
      for (let i = 0; i < 3; i += 1) {
        MB.Models.box(scene, 'portalChain' + i, 4.4, 0.28, 0.28, chainColor,
          visual, 0, 1.7 + i * 1.5, 0.2, { rot: [0, 0, i % 2 ? 0.14 : -0.14] });
      }
      MB.Models.box(scene, 'portalLock', 1.4, 1.6, 0.5, comingSoon ? '#111118' : '#3a3a46',
        visual, 0, 3.2, 0.45);
      MB.Models.box(scene, 'portalLockGlow', 0.5, 0.5, 0.1, comingSoon ? '#2a2a34' : '#ff3b3b',
        visual, 0, 3.3, 0.72, { glow: comingSoon ? '#2a2a34' : '#ff3b3b' });
    }

    return {
      id: def.id, node: node, pos: { x: pos.x, z: pos.z },
      inner: innerTop, innerTop: innerTop, innerBottom: innerBottom,
      ring: ring, label: label, sub: sub, icon: icon, check: check,
      iconScale: iconScale, scale: scale, baseY: baseY,
      colors: { top: topColor, bottom: bottomColor },
      done: !!done, locked: locked, comingSoon: comingSoon
    };
  },

  makePortalIcon(kind, parent, glow) {
    const scene = this.scene;
    const icon = new BABYLON.TransformNode('portalIcon_' + kind, scene);
    icon.parent = parent;
    const bone = '#f2ede2';
    const dark = '#17131f';
    const box = function (name, w, h, d, color, x, y, z, opts) {
      return MB.Models.box(scene, name, w, h, d, color, icon, x, y, z, opts);
    };
    const cone = function (name, diameter, height, color, x, y, z, opts) {
      return MB.Models.cone(scene, name, diameter, height, color, icon, x, y, z, opts);
    };
    function eyes(color) {
      box('piEyeL', 0.7, 0.55, 0.16, dark, -0.8, 0.35, 1.14);
      box('piEyeR', 0.7, 0.55, 0.16, dark, 0.8, 0.35, 1.14);
      box('piGlowEyeL', 0.32, 0.24, 0.08, color, -0.8, 0.35, 1.23, { glow: color });
      box('piGlowEyeR', 0.32, 0.24, 0.08, color, 0.8, 0.35, 1.23, { glow: color });
    }
    function skull(color) {
      box('piSkull', 3.4, 2.6, 2.2, bone, 0, 0, 0, { glow: '#d8d2c0' });
      box('piJaw', 2.2, 0.8, 1.6, bone, 0, -1.55, 0.2, { glow: '#d8d2c0' });
      box('piNose', 0.36, 0.34, 0.16, dark, 0, -0.38, 1.14);
      eyes(color || glow);
    }

    if (kind.indexOf('coming_soon') === 0) {
      box('piSoonBlock', 3.0, 3.0, 0.4, '#08080c', 0, 0, 0, { glow: '#050508' });
      const q = MB.Models.textPlane(scene, '?', {
        width: 0.8, height: 1.1, color: '#5a5a66', stroke: '#000000', fontSize: 96
      });
      q.parent = icon;
      q.position.set(0, 0, 0.26);
    } else if (kind === 'dirt_army') {
      box('piDirtBlock', 3.2, 2.5, 2.2, '#6a4a2a', 0, 0, 0);
      box('piDirtGrass', 3.3, 0.7, 2.3, '#5fa33a', 0, 1.5, 0, { glow: '#7aff9a' });
      eyes('#7aff9a');
    } else if (kind === 'traffic_robot') {
      box('piBaHead', 3.0, 2.4, 2.0, '#2f6fd0', 0, 0.2, 0);
      box('piBaFace', 2.2, 1.0, 0.2, dark, 0, 0.15, 1.02);
      eyes('#ffd400');
      box('piBaStop', 2.0, 2.0, 0.18, '#ff2b2b', 0, -1.3, 0.2, { glow: '#7a0000' });
      const sign = MB.Models.textPlane(scene, 'STOP!', {
        width: 1.5, height: 0.6, color: '#ffffff', stroke: '#5a0000', fontSize: 58
      });
      sign.parent = icon;
      sign.position.set(0, -1.3, 0.35);
    } else if (kind === 'giant_bee') {
      box('piBeeBody', 2.4, 1.4, 1.6, '#ffd400', 0, -0.2, 0);
      box('piBeeStripeL', 0.34, 1.48, 1.66, '#1c1822', -0.55, -0.2, 0);
      box('piBeeStripeR', 0.34, 1.48, 1.66, '#1c1822', 0.55, -0.2, 0);
      box('piBeeHead', 1.2, 1.0, 1.0, '#ffd400', 0, 1.05, 0.3);
      box('piBeeEyeL', 0.22, 0.22, 0.1, dark, -0.28, 1.15, 0.85);
      box('piBeeEyeR', 0.22, 0.22, 0.1, dark, 0.28, 1.15, 0.85);
      box('piWingL', 1.5, 0.8, 0.12, '#e8f4ff', -1.25, 0.75, -0.4, { alpha: 0.65, rot: [0, 0, 0.35] });
      box('piWingR', 1.5, 0.8, 0.12, '#e8f4ff', 1.25, 0.75, -0.4, { alpha: 0.65, rot: [0, 0, -0.35] });
    } else if (kind === 'stone_golem') {
      skull('#8a8d92');
      cone('piStone', 1.7, 1.5, '#8a8d92', 0, 1.75, 0);
    } else if (kind === 'void_panther') {
      skull('#b06cff');
      cone('piFangL', 0.28, 1.1, bone, -0.6, -2.0, 0.7, { rot: [Math.PI, 0, 0] });
      cone('piFangR', 0.28, 1.1, bone, 0.6, -2.0, 0.7, { rot: [Math.PI, 0, 0] });
      cone('piEarL', 0.5, 1.1, '#b06cff', -1.1, 1.5, 0, { rot: [0, 0, -0.35] });
      cone('piEarR', 0.5, 1.1, '#b06cff', 1.1, 1.5, 0, { rot: [0, 0, 0.35] });
    } else if (kind === 'zeus') {
      skull('#ffe36a');
      box('piBoltL', 0.22, 1.1, 0.12, '#ffe36a', -0.95, 0.05, 1.24, { glow: '#ffe36a', rot: [0, 0, 0.6] });
      box('piBoltR', 0.22, 1.1, 0.12, '#ffe36a', 0.95, 0.05, 1.24, { glow: '#ffe36a', rot: [0, 0, -0.6] });
      cone('piBeard', 1.1, 1.8, '#f2ede2', 0, -2.25, 0.65, { rot: [Math.PI, 0, 0] });
    } else if (kind === 'ancient_ent') {
      skull('#7aff9a');
      box('piMushStemL', 0.3, 1.0, 0.3, '#d8d2c0', -0.85, 1.45, 0.1);
      box('piMushCapL', 1.0, 0.32, 1.0, '#7aff9a', -0.85, 2.0, 0.1, { glow: '#7aff9a' });
      box('piMushStemR', 0.36, 1.3, 0.36, '#d8d2c0', 0.8, 1.55, 0.1);
      box('piMushCapR', 1.2, 0.36, 1.2, '#3ddc84', 0.8, 2.25, 0.1, { glow: '#3ddc84' });
    } else if (kind === 'ice_knight') {
      skull('#4d9dff');
      for (let i = -1; i <= 1; i += 1) {
        cone('piIce' + i, 0.4, 1.4, '#4d9dff', i * 1.25, 1.6, 0,
          { glow: '#9fe8ff', rot: [0, 0, i * 0.35] });
      }
    } else if (kind === 'fire_dragon') {
      skull('#ff6a2a');
      cone('piHornL', 0.5, 1.5, '#d8d2c0', -0.9, 1.9, 0, { rot: [0, 0, -0.35] });
      cone('piHornR', 0.5, 1.5, '#d8d2c0', 0.9, 1.9, 0, { rot: [0, 0, 0.35] });
      box('piSnout', 1.8, 0.6, 1.0, '#ff6a2a', 0, -0.7, 1.45);
    } else if (kind === 'necromancer') {
      box('piHood', 4.0, 3.4, 2.8, '#4a3268', 0, 0.2, -0.5);
      skull('#c9a7ff');
    } else if (kind === 'contract_keeper') {
      skull('#b06cff');
      for (let i = -2; i <= 2; i += 1) {
        cone('piVoidShard' + i, 0.3, 1.2 + Math.abs(i) * 0.15, '#b06cff', i * 0.5, 1.9, 0,
          { glow: '#b06cff', rot: [0, 0, i * 0.12] });
      }
      box('piVoidCore', 0.9, 0.9, 0.3, '#8ef0ff', 0, -0.2, 0.9, { glow: '#8ef0ff' });
    } else if (kind === 'mole') {
      box('piMoleHead', 3.4, 2.6, 2.4, '#7d7d84', 0, 0.2, 0);
      box('piMoleSnout', 1.6, 1.0, 1.4, '#9a9aa2', 0, -0.9, 1.2);
      box('piMoleNose', 0.6, 0.4, 0.3, '#e88a9a', 0, -1.0, 1.95);
      eyes('#c9a24a');
      box('piMolePickHandle', 0.3, 2.8, 0.3, '#8a6a3a', 1.9, 0.4, 0.2);
      box('piMolePickHead', 1.8, 0.4, 0.4, '#c8d0d8', 1.9, 1.8, 0.2, { glow: '#8ef0ff' });
    } else if (kind === 'godzilla') {
      box('piGodHead', 3.8, 2.8, 2.6, '#15151c', 0, 0.2, 0);
      box('piGodSnout', 2.0, 1.0, 1.6, '#22222c', 0, -0.9, 1.4);
      eyes('#b06cff');
      for (let i = -1; i <= 1; i += 1) {
        cone('piGodSpike' + i, 0.6, 1.4, '#b06cff', i * 0.9, 1.9, -0.2,
          { glow: '#b06cff', rot: [0, 0, i * 0.2] });
      }
    } else if (kind === 'buff_villager') {
      box('piBuffHead', 3.0, 2.6, 2.2, '#c68b59', 0, 0.3, 0);
      box('piBuffNose', 0.7, 0.7, 1.8, '#c68b59', 0, -0.2, 1.8);
      box('piBuffShirt', 3.4, 1.8, 1.8, '#8ef0a1', 0, -1.9, 0);
      eyes('#2a1a10');
      box('piBuffDumbbellBar', 3.0, 0.3, 0.3, '#8a8f99', 0, 2.1, 0.2);
      box('piBuffWeightL', 1.0, 1.0, 0.8, '#3a3a44', -1.7, 2.1, 0.2);
      box('piBuffWeightR', 1.0, 1.0, 0.8, '#3a3a44', 1.7, 2.1, 0.2);
    } else if (kind === 'end_assassin') {
      skull('#b06cff');
      box('piEndHood', 3.8, 3.2, 2.6, '#14101f', 0, 0.2, -0.5);
      box('piEndBlade', 0.25, 3.4, 0.14, '#c9a7ff', 1.9, -0.1, 0.2,
        { glow: '#b06cff', rot: [0, 0, -0.3] });
    } else if (kind === 'bandit_airship') {
      box('piAirBalloon', 4.2, 2.0, 2.4, '#3a3340', 0, 1.1, 0);
      box('piAirBasket', 2.0, 1.0, 1.6, '#6a4a2a', 0, -1.2, 0);
      box('piAirFlag', 1.4, 1.0, 0.1, '#ff7a3c', 0, 2.6, 0, { glow: '#ff7a3c' });
      box('piAirRopeL', 0.1, 1.0, 0.1, '#c8c8d0', -0.7, -0.2, 0);
      box('piAirRopeR', 0.1, 1.0, 0.1, '#c8c8d0', 0.7, -0.2, 0);
    } else if (kind === 'inferno_titan') {
      skull('#ffd400');
      cone('piIfHornL', 0.7, 1.8, '#3a1a10', -1.0, 2.0, 0, { rot: [0, 0, -0.4] });
      cone('piIfHornR', 0.7, 1.8, '#3a1a10', 1.0, 2.0, 0, { rot: [0, 0, 0.4] });
      box('piIfCore', 1.0, 1.0, 0.3, '#ff7a3c', 0, -0.6, 1.1, { glow: '#ff7a3c' });
    } else if (kind === 'ender_dragon_titan') {
      box('piEdHead', 3.6, 2.6, 3.0, '#100c18', 0, 0.2, 0);
      box('piEdSnout', 1.8, 1.0, 1.6, '#22222c', 0, -0.8, 1.5);
      eyes('#e0c0ff');
      cone('piEdHornL', 0.5, 1.6, '#100c18', -1.2, 1.8, -0.4, { rot: [0, 0, -0.35] });
      cone('piEdHornR', 0.5, 1.6, '#100c18', 1.2, 1.8, -0.4, { rot: [0, 0, 0.35] });
      box('piEdCrystal', 1.0, 1.0, 0.4, '#b06cff', 0, -1.9, 1.0, { glow: '#b06cff' });
    } else if (kind === 'rune_golem') {
      skull('#4dc9ff');
      box('piRuneL', 0.8, 0.8, 0.2, '#4dc9ff', -1.0, 0.9, 1.2, { glow: '#4dc9ff' });
      box('piRuneR', 0.8, 0.8, 0.2, '#4dc9ff', 1.0, 0.9, 1.2, { glow: '#4dc9ff' });
      box('piRuneKnee', 1.2, 0.4, 0.2, '#4dc9ff', 0, -2.0, 0.8, { glow: '#4dc9ff' });
    } else if (kind === 'sand_worm') {
      box('piWormHead', 3.4, 3.0, 2.6, '#e0cf9a', 0, 0, 0);
      box('piWormMouth', 2.4, 2.2, 0.6, '#3a1a12', 0, 0, 1.35);
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        cone('piWormTooth' + i, 0.4, 0.9, '#f6f2e2',
          Math.sin(a) * 1.0, Math.cos(a) * 1.0, 1.6, { rot: [Math.PI / 2, 0, 0] });
      }
    } else if (kind === 'mantis') {
      box('piMantisHead', 3.0, 2.4, 2.2, '#2f7a3a', 0, 0.2, 0);
      eyes('#ff8a3c');
      cone('piMantisAntL', 0.3, 1.6, '#2f7a3a', -0.9, 2.0, 0, { rot: [0, 0, -0.5] });
      cone('piMantisAntR', 0.3, 1.6, '#2f7a3a', 0.9, 2.0, 0, { rot: [0, 0, 0.5] });
      box('piMantisClawL', 1.4, 0.5, 0.5, '#4fa84a', -1.8, -1.2, 0.3, { rot: [0, 0, 0.5] });
      box('piMantisClawR', 1.4, 0.5, 0.5, '#4fa84a', 1.8, -1.2, 0.3, { rot: [0, 0, -0.5] });
    } else if (kind === 'scorpion') {
      box('piScorpBody', 2.6, 1.4, 2.0, '#1a1a20', 0, -0.6, 0);
      box('piScorpClawL', 1.4, 0.8, 1.0, '#1a1a20', -1.9, -0.4, 0.8);
      box('piScorpClawR', 1.4, 0.8, 1.0, '#1a1a20', 1.9, -0.4, 0.8);
      for (let i = 0; i < 3; i += 1) {
        box('piScorpTail' + i, 0.7, 0.7, 0.7, '#1a1a20', 0, 0.2 + i * 0.8, -1.0 - i * 0.5);
      }
      cone('piScorpStinger', 0.5, 1.2, '#b06cff', 0, 2.8, -2.4,
        { glow: '#b06cff', rot: [Math.PI, 0, 0] });
    } else if (kind === 'kraken') {
      box('piKrakenHead', 3.2, 2.6, 2.4, '#2f6fd0', 0, 0.2, 0);
      box('piKrakenEye', 0.9, 0.7, 0.2, '#ffffff', 0, 0.5, 1.25, { glow: '#8ef0ff' });
      for (let i = -1; i <= 1; i += 1) {
        cone('piKrakenTent' + i, 0.5, 1.8, '#1d4a92', i * 1.1, -1.9, 0.4,
          { rot: [Math.PI, 0, i * 0.2] });
      }
    } else if (kind === 'magma_golem') {
      box('piMagmaHead', 3.6, 2.8, 2.6, '#141418', 0, 0.2, 0);
      box('piMagmaEye', 1.0, 0.7, 0.2, '#ff7a3c', 0, 0.8, 1.32, { glow: '#ff7a3c' });
      box('piMagmaCrackL', 0.25, 1.6, 0.2, '#ff7a3c', -1.2, -0.6, 1.3,
        { glow: '#ff7a3c', rot: [0, 0, 0.4] });
      box('piMagmaCrackR', 0.25, 1.6, 0.2, '#ff7a3c', 1.2, -0.6, 1.3,
        { glow: '#ff7a3c', rot: [0, 0, -0.4] });
    } else {
      skull(glow);
    }
    return icon;
  },

  // ---------- Рельеф, опасные зоны, укрытия и острова Пустоты ----------

  // Высота поверхности в точке: террасы амфитеатра, платформы башни и острова.
  // y — текущая высота игрока (выбираем опору не выше неё), null — самая высокая.
  // null в результате означает «поверхности нет» (бездна).
  groundAt(x, z, y) {
    const theme = this.theme;
    if (!theme) return 0;
    if (theme.platforms && theme.platforms.length) {
      let best = null;
      for (let i = 0; i < theme.platforms.length; i += 1) {
        const p = theme.platforms[i];
        if (Math.hypot(x - (p.x || 0), z - (p.z || 0)) > p.r) continue;
        // Тайминги: часть платформ исчезает по циклу (маршрут скорпиона).
        if (p.cycle) {
          const c = p.cycle;
          const span = c.period || 2.6;
          const onPart = (c.on || 0.62) * span;
          if (((this.time + (c.phase || 0)) % span) > onPart) continue;
        }
        const height = p.y || 0;
        if (y != null && height > y + 1.6) continue;
        if (best == null || height > best) best = height;
      }
      if (best != null) return best;
    }
    if (theme.islands && theme.islands.length) {
      for (let i = 0; i < theme.islands.length; i += 1) {
        const isl = theme.islands[i];
        if (Math.hypot(x - (isl.x || 0), z - (isl.z || 0)) <= isl.r) return isl.y || 0;
      }
      return theme.abyss ? null : 0;
    }
    if (theme.terraces && theme.terraces.length) {
      const dist = Math.hypot(x, z);
      for (let i = 0; i < theme.terraces.length; i += 1) {
        if (dist <= theme.terraces[i].r) return theme.terraces[i].y || 0;
      }
      return 0;
    }
    return 0;
  },

  // Опасная зона арены (лава, мёд): { dps, kind } или null.
  hazardAt(x, z) {
    const theme = this.theme;
    if (!theme || !theme.hazards || !theme.hazards.length) return null;
    for (let i = 0; i < theme.hazards.length; i += 1) {
      const h = theme.hazards[i];
      // Тайминговые зоны (гейзеры коридора): активны только в своём окне.
      if (h.window) {
        const w = h.window;
        const span = w.period || 2.4;
        const onPart = w.on == null ? 0.4 : w.on;
        const phase = ((this.time + (w.phase || 0)) % span) / span;
        if (phase > onPart) continue;
      }
      if (h.radius) {
        const dist = Math.hypot(x - (h.x || 0), z - (h.z || 0));
        // Кольцевая зона: inner — безопасная середина (площадка над лавой).
        if (h.inner && dist <= h.inner) continue;
        if (dist <= h.radius) return h;
      } else if (h.rect) {
        if (Math.abs(x - (h.x || 0)) <= h.rect[0] &&
          Math.abs(z - (h.z || 0)) <= h.rect[1]) return h;
      }
    }
    return null;
  },

  // Видимость арены: 1 — норма, меньше — гуще туман (буран, чернила).
  // Нижний предел 0.02 нужен для фиолетового тумана Убийцы Края.
  setVisibility(level) {
    const target = MB.Utils.clamp(level == null ? 1 : level, 0.02, 3);
    this.visibility = target;
    if (!this.scene || !this.theme) return;
    const base = this.theme.fogDensity || 0.006;
    this.scene.fogDensity = base / target;
  },

  // Цвет тумана (фиолетовый туман Убийцы Края). null — вернуть исходный.
  setFogTint(color) {
    if (!this.scene) return;
    if (color) {
      if (this._fogTintSaved == null) {
        this._fogTintSaved = this.scene.fogColor ? this.scene.fogColor.clone() : null;
      }
      this.scene.fogColor = BABYLON.Color3.FromHexString(color);
    } else if (this._fogTintSaved) {
      this.scene.fogColor = this._fogTintSaved;
      this._fogTintSaved = null;
    }
  },

  // ---------- Декор арен второго и третьего этажей ----------
  makeRails(theme) {
    const scene = this.scene;
    const half = theme.half || 40;
    for (let side = -1; side <= 1; side += 2) {
      MB.Models.box(scene, 'rail' + side, 0.35, 0.2, half * 1.7, '#c8d2e0', this.root,
        side * 2.2, 0.35, 0, { glow: '#5a6470' });
    }
    for (let i = -8; i <= 8; i += 1) {
      MB.Models.box(scene, 'sleeper' + i, 6.4, 0.22, 0.7, '#5a4326', this.root,
        0, 0.2, i * 4.2);
    }
    const cart = new BABYLON.TransformNode('minecartIntro', scene);
    cart.parent = this.root;
    cart.position.set(0, 0.95, 14);
    MB.Models.box(scene, 'cartBody', 3.0, 1.5, 4.4, '#3a3340', cart, 0, 0, 0);
    MB.Models.box(scene, 'cartBottom', 2.6, 0.3, 4.0, '#2a2430', cart, 0, -0.7, 0);
    for (let w = -1; w <= 1; w += 2) {
      for (let n = -1; n <= 1; n += 2) {
        MB.Models.box(scene, 'cartWheel' + w + '_' + n, 0.9, 0.9, 0.3, '#8a97a8', cart,
          w * 1.1, -0.9, n * 1.3);
      }
    }
    MB.Models.box(scene, 'cartLamp', 0.5, 0.5, 0.5, '#ffd400', cart, 0, 1.0, 1.9,
      { glow: '#ffd400' });
    this.minecart = cart;

    // Вторая вагонетка (для кат-сцены: в неё прыгает Крот).
    const cart2 = new BABYLON.TransformNode('minecartIntro2', scene);
    cart2.parent = this.root;
    cart2.position.set(-4.6, 0.95, 6);
    MB.Models.box(scene, 'cart2Body', 3.0, 1.5, 4.4, '#3a3340', cart2, 0, 0, 0);
    MB.Models.box(scene, 'cart2Bottom', 2.6, 0.3, 4.0, '#2a2430', cart2, 0, -0.7, 0);
    for (let w2 = -1; w2 <= 1; w2 += 2) {
      for (let n2 = -1; n2 <= 1; n2 += 2) {
        MB.Models.box(scene, 'cart2Wheel' + w2 + '_' + n2, 0.9, 0.9, 0.3, '#8a97a8', cart2,
          w2 * 1.1, -0.9, n2 * 1.3);
      }
    }
    MB.Models.box(scene, 'cart2Lamp', 0.5, 0.5, 0.5, '#ffd400', cart2, 0, 1.0, 1.9,
      { glow: '#ffd400' });
    this.minecart2 = cart2;

    // Тёмная пещера, из которой выходит Крот.
    const cave = new BABYLON.TransformNode('mineCave', scene);
    cave.parent = this.root;
    cave.position.set(0, 0, -30);
    MB.Models.box(scene, 'caveWallL', 8, 14, 3, '#1a1109', cave, -7, 7, 0);
    MB.Models.box(scene, 'caveWallR', 8, 14, 3, '#1a1109', cave, 7, 7, 0);
    MB.Models.box(scene, 'caveRoof', 22, 4, 3, '#241708', cave, 0, 13, 0);
    MB.Models.box(scene, 'caveGlow', 6, 0.4, 0.4, '#ff7a3c', cave, 0, 0.4, 1.2,
      { glow: '#ff7a3c' });
    this.caveMouth = cave;

    // Лавовые трещины вдоль рельсов.
    for (let i = 0; i < 6; i += 1) {
      const z = -half * 0.6 + (i * (half * 1.2)) / 5;
      const crack = MB.Models.box(scene, 'lavaCrack' + i,
        7.2 + (i % 2) * 2.2, 0.25, 1.1, '#ff7a3c', this.root,
        (i % 2 ? 1 : -1) * 3.4, 0.18, z, { glow: '#ff7a3c' });
      this.animated.push({ mesh: crack, kind: 'pulse', phase: i * 0.9 });
    }
  },

  makeRubble(theme) {
    const scene = this.scene;
    const rng = MB.Utils.rng((theme.seed || 1) + 51);
    for (let i = 0; i < 14; i += 1) {
      const angle = rng() * Math.PI * 2;
      const radius = 14 + rng() * Math.max(6, (theme.half || 50) - 24);
      const x = Math.sin(angle) * radius;
      const z = Math.cos(angle) * radius;
      const h = 3 + rng() * 9;
      MB.Models.box(scene, 'rubbleWall' + i, 4 + rng() * 4, h, 1.6,
        i % 2 ? '#3a3a44' : '#2c2c34', this.root, x, h / 2, z,
        { rot: [0, rng() * 1.2, (rng() - 0.5) * 0.18] });
      if (i % 4 === 0) {
        const lamp = MB.Models.box(scene, 'rubbleGlow' + i, 0.5, 0.5, 0.5, '#b06cff',
          this.root, x, h + 1.2, z, { glow: '#b06cff' });
        this.animated.push({ mesh: lamp, kind: 'flicker', phase: i });
      }
    }
  },

  makeClouds(theme) {
    const scene = this.scene;
    const rng = MB.Utils.rng((theme.seed || 1) + 61);
    for (let i = 0; i < 12; i += 1) {
      const angle = rng() * Math.PI * 2;
      const radius = 20 + rng() * 26;
      const x = Math.sin(angle) * radius;
      const z = Math.cos(angle) * radius;
      const y = 6 + rng() * 12;
      for (let k = 0; k < 3; k += 1) {
        const baseY = y + k * 0.9;
        const puff = MB.Models.box(scene, 'cloudPuff' + i + '_' + k,
          8 + rng() * 5, 2.2, 6 + rng() * 4, '#eef6ff', this.root,
          x + (rng() - 0.5) * 6, baseY, z + (rng() - 0.5) * 6,
          { emissive: '#c8e0ff', alpha: 0.55 });
        this.animated.push({ mesh: puff, kind: 'bob', phase: i + k, baseY: baseY, amp: 0.4 });
      }
    }
  },

  makeObelisks(theme) {
    const scene = this.scene;
    const rng = MB.Utils.rng((theme.seed || 1) + 71);
    for (let i = 0; i < 8; i += 1) {
      const angle = (i / 8) * Math.PI * 2 + 0.2;
      const radius = 22 + rng() * 8;
      const x = Math.sin(angle) * radius;
      const z = Math.cos(angle) * radius;
      const h = 9 + rng() * 7;
      MB.Models.box(scene, 'obelisk' + i, 2.2, h, 2.2, '#241a2e', this.root,
        x, h / 2, z, { rot: [0, rng() * 0.6, (rng() - 0.5) * 0.1] });
      MB.Models.box(scene, 'obeliskGlow' + i, 0.7, 1.6, 0.7, '#b06cff', this.root,
        x, h + 0.8, z, { glow: '#b06cff' });
    }
  },

  makePlatforms(theme) {
    const scene = this.scene;
    const list = theme.platforms || [];
    for (let i = 0; i < list.length; i += 1) {
      const p = list[i];
      const thick = p.thick || 1.2;
      const disc = BABYLON.MeshBuilder.CreateCylinder('platform' + i, {
        diameter: (p.r || 4) * 2, height: thick, tessellation: 20
      }, scene);
      disc.parent = this.root;
      disc.position.set(p.x || 0, (p.y || 0) - thick / 2, p.z || 0);
      disc.material = MB.Models.mat(scene, p.color || theme.groundAlt || '#5a4a3a');
      disc.isPickable = false;
      disc.receiveShadows = true;
      if (p.cycle) {
        // Платформы с таймингом мигают: игрок видит, когда можно прыгать.
        this.animated.push({ mesh: disc, kind: 'cycle', phase: p.cycle.phase || 0,
          period: p.cycle.period || 2.6, on: p.cycle.on || 0.62 });
      }
    }
  },

  makeCannon(theme) {
    const scene = this.scene;
    const cfg = theme.cannon;
    const root = new BABYLON.TransformNode('cannon', scene);
    root.parent = this.root;
    root.position.set(cfg.x || 0, 0, cfg.z || 0);
    MB.Models.box(scene, 'cnBase', 6, 1.2, 6, '#3a3340', root, 0, 0.6, 0);
    MB.Models.box(scene, 'cnBody', 3.0, 3.0, 5.0, '#2a2430', root, 0, 2.6, 0);
    const barrel = new BABYLON.TransformNode('cnBarrel', scene);
    barrel.parent = root;
    barrel.position.set(0, 3.6, 1.2);
    barrel.rotation.x = -0.55;
    MB.Models.box(scene, 'cnTube', 1.8, 1.8, 6.5, '#4a4048', barrel, 0, 0, 1.6);
    MB.Models.box(scene, 'cnMouth', 2.1, 2.1, 0.6, '#ffd400', barrel, 0, 0, 4.9,
      { glow: '#ff9a3c' });
    this.cannon = { x: cfg.x || 0, z: cfg.z || 0, radius: 7, barrel: barrel };
    this.interactables.push({ type: 'cannon', x: cfg.x || 0, z: cfg.z || 0, radius: 7 });
  },

  defineWaterTower(theme) {
    const cfg = theme.waterButton === true ? {} : theme.waterButton;
    const height = cfg.height || 24;
    const steps = cfg.steps || 16;
    const radius = cfg.radius || 11;
    const cx = cfg.x || 0;
    const cz = cfg.z || 0;
    const discR = (cfg.platformScale || 1) * 3.0;
    const platforms = [];
    for (let i = 0; i < steps; i += 1) {
      const a = (i / steps) * Math.PI * 4;
      const y = 1.4 + (i * (height - 1.4)) / Math.max(1, steps - 1);
      platforms.push({
        x: cx + Math.sin(a) * radius, z: cz + Math.cos(a) * radius, r: discR,
        y: y, thick: 0.8, color: i % 2 ? '#5a2a1a' : '#6a341e'
      });
    }
    platforms.push({
      x: cx, z: cz, r: discR * 2.2, y: height, thick: 1.4, color: '#4a2418'
    });
    theme.platforms = platforms;
    theme.towerHeight = height;
    theme.towerX = cx;
    theme.towerZ = cz;
    theme.towerDiscR = discR;
  },

  // Побег по коридору (скорпион): ровный пол, стены, гейзеры, камнепад,
  // завал и динамит на скале. Длина задаётся в data.js (×10 от старой).
  defineEscape(theme) {
    const scene = this.scene;
    const esc = theme.escape || {};
    const width = esc.width || 18;
    const startZ = esc.startZ != null ? esc.startZ : 22;
    const endZ = esc.endZ != null ? esc.endZ : -34;
    const length = Math.max(10, startZ - endZ);
    const midZ = (startZ + endZ) / 2;
    const halfW = width / 2;
    const segments = Math.max(3, esc.segments || 10);
    this.escapeDynamite = null;
    this.escapeDynamiteFuse = null;
    this.escapeCrushRock = null;

    // Гейзеры и камнепад генерируются на всю длину коридора.
    if (!esc.bars || !esc.bars.length) {
      esc.bars = [];
      const count = segments * 3;
      for (let i = 1; i <= count; i += 1) {
        esc.bars.push({
          z: startZ - (length * i) / (count + 1),
          period: 2.4, on: 0.9, phase: (i * 0.37) % 2.4, dps: 16
        });
      }
    }
    if (!esc.rocks || !esc.rocks.length) {
      esc.rocks = [];
      const count = segments * 2;
      for (let i = 0; i < count; i += 1) {
        esc.rocks.push({
          x: (i % 2 ? 1 : -1) * (3.5 + (i % 3) * 0.6),
          z: startZ - 20 - ((length - 70) * i) / Math.max(1, count - 1),
          r: 4, period: 3.2 + (i % 3) * 0.2,
          phase: (i * 0.7) % 3.2, damage: 22
        });
      }
    }

    // Пол коридора: плита чуть выше земли, чтобы маршрут читался.
    const floor = MB.Models.box(scene, 'escapeFloor', width, 0.12, length, '#3a3a42',
      this.root, 0, 0.06, midZ);
    floor.receiveShadows = true;
    for (let i = 0; i < segments; i += 1) {
      const z = startZ - 4 - i * ((length - 8) / segments);
      MB.Models.box(scene, 'escapeRune' + i, width * 0.9, 0.05, 0.5, '#6a5ac8',
        this.root, 0, 0.13, z, { glow: '#6a5ac8', alpha: 0.55 });
    }

    // Стены и колонны пещеры.
    for (let side = -1; side <= 1; side += 2) {
      MB.Models.box(scene, 'escapeWall' + side, 1.6, 7, length, '#2a2a33',
        this.root, side * (halfW + 0.8), 3.5, midZ);
      const pillars = Math.max(5, segments);
      for (let i = 0; i < pillars; i += 1) {
        const z = startZ - 6 - i * ((length - 12) / Math.max(1, pillars - 1));
        MB.Models.box(scene, 'escapePillar' + side + '_' + i, 1.0, 8, 1.0, '#33333d',
          this.root, side * (halfW + 1.6), 4, z, { glow: '#4a3a6a' });
      }
    }

    // Фонари вдоль коридора: в длинной пещере видно, куда бежать.
    for (let z = startZ - 18; z > endZ + 12; z -= 42) {
      for (let side = -1; side <= 1; side += 2) {
        MB.Models.box(scene, 'escapeLamp', 0.9, 0.9, 0.9, '#8ef0ff', this.root,
          side * (halfW - 1.0), 5.2, z, { glow: '#8ef0ff' });
      }
    }

    // Гейзеры: пластины, которые включаются по таймингу (окно для пробега).
    const bars = esc.bars || [];
    this.theme.hazards = (this.theme.hazards || []).filter(function (h) {
      return !h.escape;
    });
    for (let i = 0; i < bars.length; i += 1) {
      const bar = bars[i];
      const plate = MB.Models.box(scene, 'escapeGeyser' + i, width - 1, 0.1, 2.0,
        '#7aff9a', this.root, 0, 0.17, bar.z, { glow: '#7aff9a', alpha: 0.4 });
      this.animated.push({
        mesh: plate, kind: 'cycle', phase: bar.phase || 0,
        period: bar.period || 2.4, on: bar.on || 0.9
      });
      for (let k = -1; k <= 1; k += 1) {
        MB.Models.cone(scene, 'escapeGeyserHole' + i + '_' + k, 0.9, 0.6, '#2f5a3a',
          this.root, k * (width / 3), 0.3, bar.z);
      }
      this.theme.hazards.push({
        kind: 'poison', x: 0, z: bar.z, rect: [halfW - 0.5, 1.1], dps: bar.dps || 16,
        escape: true,
        window: { period: bar.period || 2.4, on: bar.on || 0.9, phase: bar.phase || 0 }
      });
    }

    // Камнепад: отметки на полу, сами удары запускает поведение скорпиона.
    const rocks = esc.rocks || [];
    for (let i = 0; i < rocks.length; i += 1) {
      const r = rocks[i];
      MB.Models.box(scene, 'escapeRockMark' + i, (r.r || 4) * 1.6, 0.06, (r.r || 4) * 1.6,
        '#5a4a3a', this.root, r.x, 0.14, r.z, { glow: '#8a6a3a', alpha: 0.45 });
    }

    // Каменные завалы/сталагмиты по бокам коридора: игрок обходит,
    // центральная линия остаётся свободной для забега.
    if (esc.obstacles && esc.obstacles.length) this.makeObstacles(esc.obstacles);

    // Завал-«пробка»: скорпион упирается, игрок проходит.
    const barrierZ = esc.barrierZ != null ? esc.barrierZ : -26;
    for (let side = -1; side <= 1; side += 2) {
      MB.Models.box(scene, 'escapeCrack' + side, 5.2, 8, 3.2, '#3a3a44',
        this.root, side * (halfW - 2.6), 4, barrierZ);
    }
    MB.Models.box(scene, 'escapeCrackTop', width + 2, 1.2, 3.2, '#2a2a33',
      this.root, 0, 8.4, barrierZ);

    // Скала с динамитом в конце коридора. Динамит стоит на отдельной
    // каменной тумбе и светится — его видно издалека.
    const dynZ = esc.dynZ != null ? esc.dynZ : -33;
    const dynY = esc.dynY != null ? esc.dynY : 7;
    this.escapeCrushRock = MB.Models.box(scene, 'escapeEndRock', width + 6, 7, 6,
      '#3f3f49', this.root, 0, 3.5, dynZ - 4);
    MB.Models.box(scene, 'escapeDynPedestal', 4.2, 7, 4.2, '#34343e',
      this.root, 0, 3.5, dynZ);
    const dyn = MB.Models.box(scene, 'scorpDynamite', 2.0, 2.6, 2.0, '#c8342a',
      this.root, 0, dynY, dynZ, { glow: '#ff7a3c' });
    this.escapeDynamiteFuse = MB.Models.box(scene, 'scorpDynFuse', 0.3, 0.9, 0.3,
      '#ffd400', this.root, 0, dynY + 1.7, dynZ, { glow: '#ffd400' });
    const dynLabel = MB.Models.textPlane(scene, 'ДИНАМИТ', {
      width: 6, height: 1.4, color: '#ffd400', stroke: '#3a0000', fontSize: 56
    });
    dynLabel.parent = this.root;
    dynLabel.position.set(0, dynY + 3.4, dynZ);
    dynLabel.rotation.y = Math.PI;
    this.trackLabel(dynLabel);
    this.escapeDynamite = dyn;

    theme.escapeStart = { x: 0, z: startZ };
  },

  // Держит игрока в ширине коридора (без прыжков и обходов по краю).
  clampEscape(pos) {
    const esc = this.theme && this.theme.escape;
    if (!esc) return pos;
    const halfW = (esc.width || 18) * 0.5 - 0.7;
    const startZ = esc.startZ != null ? esc.startZ : 22;
    const endZ = esc.endZ != null ? esc.endZ : -34;
    pos.z = MB.Utils.clamp(pos.z, endZ - 1.5, startZ + 8);
    pos.x = MB.Utils.clamp(pos.x, -halfW, halfW);
    return pos;
  },

  // Лестницы, канаты и батуты: паркур — не только круглые платформы.
  makeParkourExtras(theme) {
    const scene = this.scene;
    const height = theme.towerHeight || 24;
    const cx = theme.towerX || 0;
    const cz = theme.towerZ || 0;
    const radius = (theme.waterButton && theme.waterButton.radius) || 11;
    const ladders = theme.ladders || 0;
    for (let i = 0; i < ladders; i += 1) {
      const a = (i / Math.max(1, ladders)) * Math.PI * 2 + 0.4;
      const y = 3 + (i * (height - 6)) / Math.max(1, ladders - 1);
      const lx = cx + Math.sin(a) * (radius + 2.4);
      const lz = cz + Math.cos(a) * (radius + 2.4);
      const ladder = new BABYLON.TransformNode('ladder' + i, scene);
      ladder.parent = this.root;
      ladder.position.set(lx, y, lz);
      ladder.rotation.y = a;
      MB.Models.box(scene, 'ladderRailL' + i, 0.18, 3.6, 0.18, '#8a6a3a', ladder, -0.55, 0, 0);
      MB.Models.box(scene, 'ladderRailR' + i, 0.18, 3.6, 0.18, '#8a6a3a', ladder, 0.55, 0, 0);
      for (let r = 0; r < 6; r += 1) {
        MB.Models.box(scene, 'ladderStep' + i + '_' + r, 1.2, 0.14, 0.22, '#a8845a',
          ladder, 0, -1.5 + r * 0.6, 0);
      }
    }
    const pads = theme.jumpPads || [];
    for (let i = 0; i < pads.length; i += 1) {
      const p = pads[i];
      const pad = BABYLON.MeshBuilder.CreateCylinder('jumpPad' + i, {
        diameter: (p.r || 3) * 2, height: 0.35, tessellation: 18
      }, scene);
      pad.parent = this.root;
      pad.position.set(p.x, 0.18, p.z);
      pad.material = MB.Models.glow(scene, '#4dc9ff');
      pad.isPickable = false;
      MB.Models.box(scene, 'jumpPadRing' + i, (p.r || 3) * 2.1, 0.12, (p.r || 3) * 2.1,
        '#8ef0ff', this.root, p.x, 0.4, p.z, { glow: '#8ef0ff' });
    }
  },

  jumpPadAt(x, z) {
    const pads = (this.theme && this.theme.jumpPads) || [];
    for (let i = 0; i < pads.length; i += 1) {
      const p = pads[i];
      if (Math.hypot(x - p.x, z - p.z) <= (p.r || 3)) return p;
    }
    return null;
  },

  makeWaterButton(theme) {
    const scene = this.scene;
    const top = (theme.towerHeight || 24) + 0.7;
    const cx = theme.towerX || 0;
    const cz = theme.towerZ || 0;
    MB.Models.box(scene, 'wbBase', 2.4, 0.6, 2.4, '#2a1a12', this.root, cx, top, cz);
    MB.Models.box(scene, 'wbButton', 1.4, 0.6, 1.4, '#4dc9ff', this.root, cx, top + 0.6, cz,
      { glow: '#8ef0ff' });
    this.waterButton = { x: cx, z: cz, y: top, radius: 4.2 };
    this.interactables.push({ type: 'water-button', x: cx, z: cz, radius: 4.2 });
  },

  makeFireworks(theme) {
    const scene = this.scene;
    const count = (theme.fireworks && theme.fireworks.count) || 12;
    const rng = MB.Utils.rng((theme.seed || 1) + 77);
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2 + 0.4;
      const radius = 12 + rng() * 10;
      const x = Math.sin(a) * radius;
      const z = Math.cos(a) * radius;
      const root = new BABYLON.TransformNode('firework' + i, scene);
      root.parent = this.root;
      root.position.set(x, 0.9, z);
      MB.Models.box(scene, 'fwBody' + i, 1.0, 1.6, 1.0, '#ff3b3b', root, 0, 0, 0);
      MB.Models.box(scene, 'fwCap' + i, 1.1, 0.3, 1.1, '#ffd400', root, 0, 0.95, 0,
        { glow: '#ffd400' });
      MB.Models.box(scene, 'fwStick' + i, 0.15, 1.2, 0.15, '#8a6a3a', root, 0, -1.3, 0);
      this.fireworks.push({ x: x, z: z, root: root, alive: true });
      this.interactables.push({ type: 'firework', index: i, x: x, z: z, radius: 4 });
    }
  },

  makeTerraces(theme) {
    const scene = this.scene;
    const list = theme.terraces || [];
    for (let i = 0; i < list.length; i += 1) {
      const t = list[i];
      const height = t.y > 0 ? t.y : 0.6;
      const ring = BABYLON.MeshBuilder.CreateCylinder('terrace' + i, {
        diameter: t.r * 2, height: height, tessellation: 32
      }, scene);
      ring.parent = this.root;
      ring.position.y = t.y > 0 ? t.y - height / 2 : -0.3;
      ring.material = MB.Models.mat(scene, t.color || theme.groundAlt || '#6a675e');
      ring.isPickable = false;
      ring.receiveShadows = true;
    }
  },

  makeCover(theme) {
    const scene = this.scene;
    const count = theme.coverBlocks || 6;
    const rng = MB.Utils.rng((theme.seed || 1) + 31);
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2 + 0.3;
      const radius = 12 + rng() * 10;
      const x = Math.sin(angle) * radius;
      const z = Math.cos(angle) * radius;
      const block = MB.Models.box(scene, 'cover' + i, 3.2, 4.4, 3.2,
        theme.propColor2 || '#2a2438', this.root, x, 2.2, z, { glow: '#1a1428' });
      this.coverBlocks.push(block);
    }
  },

  // Физические препятствия: колонны Ифрита и завалы в коридоре Скорпиона.
  makeObstacles(list) {
    const scene = this.scene;
    for (let i = 0; i < list.length; i += 1) {
      const o = list[i];
      const radius = o.r || 2.2;
      const height = o.h || 3;
      const mesh = MB.Models.box(scene, 'obstacle' + i, radius * 1.7, height, radius * 1.7,
        o.color || '#33333d', this.root, o.x || 0, height * 0.5, o.z || 0,
        { glow: o.glow || '#6a5ac8' });
      this.obstacles.push({
        x: o.x || 0,
        z: o.z || 0,
        r: radius,
        h: height,
        mesh: mesh
      });
    }
  },

  resolveObstacles(pos, radius) {
    const pad = radius == null ? 0.55 : radius;
    if (!this.obstacles || !this.obstacles.length) return pos;
    for (let i = 0; i < this.obstacles.length; i += 1) {
      const o = this.obstacles[i];
      const dx = pos.x - o.x;
      const dz = pos.z - o.z;
      const min = o.r + pad;
      const d2 = dx * dx + dz * dz;
      if (d2 >= min * min) continue;
      const d = Math.sqrt(d2);
      if (d < 0.0001) {
        pos.x = o.x + min;
      } else {
        pos.x = o.x + (dx / d) * min;
        pos.z = o.z + (dz / d) * min;
      }
    }
    return pos;
  },

  makeVoidIslands(theme) {
    const scene = this.scene;
    const list = theme.islands || [];
    for (let i = 0; i < list.length; i += 1) {
      const isl = list[i];
      const disc = BABYLON.MeshBuilder.CreateCylinder('voidIsland' + i, {
        diameter: isl.r * 2, height: 2.2, tessellation: 40
      }, scene);
      disc.parent = this.root;
      disc.position.set(isl.x || 0, (isl.y || 0) - 1.1, isl.z || 0);
      disc.material = MB.Models.mat(scene, isl.color || theme.ground || '#3a2b52');
      disc.isPickable = false;
      disc.receiveShadows = true;
      for (let k = 0; k < 3; k += 1) {
        MB.Models.box(scene, 'islCrystal' + i + '_' + k, 1.2, 3 + k, 1.2,
          theme.propColor || '#c98aff', this.root,
          (isl.x || 0) + MB.Utils.rand(-isl.r * 0.6, isl.r * 0.6),
          (isl.y || 0) + 1.5,
          (isl.z || 0) + MB.Utils.rand(-isl.r * 0.6, isl.r * 0.6),
          { glow: theme.propColor || '#c98aff' });
      }
    }
  },

  makeObsidian(x, z, theme, rng) {
    const scene = this.scene;
    const s = 2.2 + rng() * 1.6;
    MB.Models.box(scene, 'obsid', s, s * 1.4, s, theme.propColor || '#241a2e',
      this.root, x, s * 0.7, z, { rot: [0, rng() * 1.5, 0], glow: '#3a1f4a' });
    MB.Models.box(scene, 'obsidGlow', s * 0.5, s * 0.5, s * 0.5,
      theme.propColor2 || '#ff7a3c', this.root, x, s * 1.6, z,
      { glow: theme.propColor2 || '#ff7a3c' });
  },

  makeShipwreck(x, z, theme, rng) {
    const scene = this.scene;
    const hull = theme.propColor || '#4a3a28';
    const deck = theme.propColor2 || '#6a5636';
    MB.Models.box(scene, 'wreckHull', 10, 2.4, 3.6, hull, this.root, x, 0.6, z,
      { rot: [0, rng() * 1.2, 0.06] });
    MB.Models.box(scene, 'wreckDeck', 9.2, 0.35, 3.0, deck, this.root, x, 1.9, z);
    MB.Models.box(scene, 'wreckMast', 0.5, 7.5, 0.5, hull, this.root, x + 2.2, 5.2, z,
      { rot: [0.12, 0, 0.08] });
    MB.Models.box(scene, 'wreckSail', 4.4, 3.2, 0.16, '#8a8577', this.root,
      x + 2.2, 6.2, z + 0.6, { rot: [0, 0.2, 0.1] });
    MB.Models.box(scene, 'wreckRibL', 0.4, 2.2, 0.4, deck, this.root, x - 3.4, 1.6, z + 1.4,
      { rot: [0, 0, 0.3] });
    MB.Models.box(scene, 'wreckRibR', 0.4, 2.2, 0.4, deck, this.root, x - 3.4, 1.6, z - 1.4,
      { rot: [0, 0, -0.3] });
  },

  makeHoneyBlock(x, z, theme, rng) {
    const scene = this.scene;
    const s = 2.6 + rng() * 1.2;
    MB.Models.box(scene, 'honeyBlock', s, s * 0.8, s, theme.propColor || '#f2b544',
      this.root, x, s * 0.4, z, { glow: '#ffd400', alpha: 0.96 });
    MB.Models.box(scene, 'honeyDrip', 0.4, 1.6, 0.4, '#ffd400', this.root,
      x + s * 0.35, s * 0.9, z, { glow: '#ffe36a' });
  },

  makeLavaSea(theme) {
    const scene = this.scene;
    const inner = theme.lavaInner || 24;
    const sea = BABYLON.MeshBuilder.CreateCylinder('lavaSea', {
      diameter: 300, height: 0.8, tessellation: 48
    }, scene);
    sea.parent = this.root;
    sea.position.y = -0.4;
    sea.material = MB.Models.glow(scene, theme.propColor2 || '#ff5a1e');
    sea.isPickable = false;
    const shore = BABYLON.MeshBuilder.CreateTorus('lavaShore', {
      diameter: inner * 2, thickness: 1.4, tessellation: 48
    }, scene);
    shore.parent = this.root;
    shore.rotation.x = Math.PI / 2;
    shore.position.y = 0.2;
    shore.material = MB.Models.glow(scene, '#ffb15a');
    shore.isPickable = false;
    this.animated.push({ mesh: shore, kind: 'pulse', phase: 0.6 });
  },

  makeProps(theme) {
    const scene = this.scene;
    const half = theme.half || MB.Config.arena.half;
    const maxR = theme.propRadius || Math.max(12, half - 7);
    const rng = MB.Utils.rng((theme.seed || 1) + 7);
    const count = 15;
    for (let i = 0; i < count; i += 1) {
      const angle = rng() * Math.PI * 2;
      const radius = 9 + rng() * Math.max(3, maxR - 9);
      const x = Math.sin(angle) * radius;
      const z = Math.cos(angle) * radius;
      const kind = theme.prop;
      if (kind === 'tree') this.makeTree(x, z, theme, rng);
      else if (kind === 'rock') this.makeRock(x, z, theme, rng);
      else if (kind === 'bone') this.makeBone(x, z, theme, rng);
      else if (kind === 'ice') this.makeIce(x, z, theme, rng);
      else if (kind === 'crystal') this.makeCrystal(x, z, theme, rng);
      else if (kind === 'coral') this.makeCoral(x, z, theme, rng);
      else if (kind === 'lava') this.makeLava(x, z, theme, rng);
      else if (kind === 'pillar') this.makePillar(x, z, theme, rng);
      else if (kind === 'hive') this.makeHive(x, z, theme, rng);
      else if (kind === 'grave') this.makeGrave(x, z, theme, rng);
      else if (kind === 'mushroom') this.makeMushroom(x, z, theme, rng);
      else if (kind === 'obsidian') this.makeObsidian(x, z, theme, rng);
      else if (kind === 'shipwreck') this.makeShipwreck(x, z, theme, rng);
      else if (kind === 'honey') this.makeHoneyBlock(x, z, theme, rng);
      else if (kind === 'rune') this.makeRuneStone(x, z, theme, rng);
      else if (kind === 'dune') this.makeDune(x, z, theme, rng);
      else if (kind === 'vine') this.makeVine(x, z, theme, rng);
      else if (kind === 'stalactite') this.makeStalactite(x, z, theme, rng);
      else if (kind === 'mast') this.makeMast(x, z, theme, rng);
      else if (kind === 'magma') this.makeMagmaRock(x, z, theme, rng);
      else this.makeSculk(x, z, theme, rng);
    }
    if (theme.prop === 'tree' && !theme.island) {
      this.makeTree(-half + 4, -half + 5, theme, Math.random);
      this.makeTree(half - 4, -half + 6, theme, Math.random);
    }
  },

  makeRuneStone(x, z, theme, rng) {
    const scene = this.scene;
    const h = 2.6 + rng() * 2.2;
    MB.Models.box(scene, 'runeStone', 1.6, h, 1.6, theme.propColor, this.root,
      x, h / 2, z, { rot: [0, rng() * 0.6, 0] });
    MB.Models.box(scene, 'runeGlowA', 1.8, 0.3, 0.3, theme.propColor2, this.root,
      x, h * 0.45, z + 0.82, { glow: theme.propColor2 });
    MB.Models.box(scene, 'runeGlowB', 0.3, 0.4, 0.3, theme.propColor2, this.root,
      x, h * 0.7, z + 0.82, { glow: theme.propColor2 });
  },

  makeDune(x, z, theme, rng) {
    const scene = this.scene;
    const w = 7 + rng() * 5;
    MB.Models.box(scene, 'dune', w, 1.4 + rng(), w * 0.7, theme.propColor, this.root,
      x, 0.7, z, { rot: [0, rng() * 3, 0] });
    MB.Models.box(scene, 'duneTop', w * 0.7, 0.8, w * 0.5, theme.propColor2, this.root,
      x + 1.2, 1.6, z - 0.6, { rot: [0, rng() * 3, 0] });
  },

  makeVine(x, z, theme, rng) {
    const scene = this.scene;
    const h = 7 + rng() * 5;
    MB.Models.box(scene, 'vineTrunk', 0.9, h, 0.9, theme.propColor2, this.root, x, h / 2, z);
    for (let i = 0; i < 4; i += 1) {
      MB.Models.box(scene, 'vineLeaf' + i, 2.4, 0.6, 2.4, theme.propColor, this.root,
        x + (rng() - 0.5) * 2, 2 + i * (h / 5), z + (rng() - 0.5) * 2);
    }
    MB.Models.box(scene, 'vineHang', 0.22, 4 + rng() * 3, 0.22, theme.propColor, this.root,
      x + 1.4, h * 0.7, z, { rot: [0, 0, 0.12] });
  },

  makeStalactite(x, z, theme, rng) {
    const scene = this.scene;
    const h = 3 + rng() * 4;
    MB.Models.cone(scene, 'stalagmite', 1.4 + rng(), h, theme.propColor, this.root,
      x, h / 2, z, { tessellation: 5 });
    MB.Models.cone(scene, 'stalactiteDown', 1.2, h * 0.8, theme.propColor2, this.root,
      x + 2, 26 - h * 0.4, z, { tessellation: 5, rot: [Math.PI, 0, 0] });
  },

  makeMast(x, z, theme, rng) {
    const scene = this.scene;
    const h = 9 + rng() * 4;
    MB.Models.box(scene, 'mastPole', 0.6, h, 0.6, theme.propColor2, this.root, x, h / 2, z);
    MB.Models.box(scene, 'mastYard', 6, 0.35, 0.35, theme.propColor2, this.root, x, h * 0.72, z);
    MB.Models.box(scene, 'mastSail', 5, 3.6, 0.16, theme.propColor, this.root,
      x, h * 0.55, z + 0.3, { alpha: 0.9 });
  },

  makeMagmaRock(x, z, theme, rng) {
    const scene = this.scene;
    const s = 3 + rng() * 2.4;
    MB.Models.box(scene, 'magmaRock', s, s * 0.8, s, theme.propColor, this.root,
      x, s * 0.35, z, { rot: [0, rng() * 2, 0] });
    const crack = MB.Models.box(scene, 'magmaCrack', s * 1.02, 0.34, 0.5, theme.propColor2,
      this.root, x, s * 0.55, z + s * 0.42, { glow: theme.propColor2 });
    this.animated.push({ mesh: crack, kind: 'pulse', phase: rng() * 3 });
  },

  makeTree(x, z, theme, rng) {
    const scene = this.scene;
    const h = 3.6 + rng() * 1.6;
    MB.Models.box(scene, 'trunk', 1.05, h, 1.05, theme.propColor2, this.root, x, h / 2, z);
    MB.Models.box(scene, 'leaf1', 4.2, 1.8, 4.2, theme.propColor, this.root, x, h + 0.6, z);
    MB.Models.box(scene, 'leaf2', 3.2, 1.6, 3.2, theme.propColor, this.root, x, h + 1.8, z);
    MB.Models.box(scene, 'leaf3', 2.0, 1.4, 2.0, theme.propColor, this.root, x, h + 2.9, z);
  },

  makeRock(x, z, theme, rng) {
    const scene = this.scene;
    const s = 2.2 + rng() * 1.6;
    MB.Models.box(scene, 'rock1', s, s * 0.8, s * 0.9, theme.propColor, this.root, x, s * 0.4, z, { rot: [0, rng() * 1.5, 0] });
    MB.Models.box(scene, 'rock2', s * 0.6, s * 0.55, s * 0.6, theme.propColor2, this.root, x + s * 0.6, s * 0.26, z + s * 0.3);
  },

  makeBone(x, z, theme, rng) {
    const scene = this.scene;
    MB.Models.box(scene, 'bone1', 4.2, 0.45, 0.45, theme.propColor, this.root, x, 0.4, z, { rot: [0, rng() * 2, 0.1] });
    MB.Models.box(scene, 'bone2', 3.0, 0.4, 0.4, theme.propColor2, this.root, x + 0.6, 0.3, z + 1.2, { rot: [0, rng() * 2, 0] });
    MB.Models.box(scene, 'boneSkull', 1.0, 0.9, 1.0, theme.propColor, this.root, x - 1.6, 0.75, z - 0.6);
  },

  makeIce(x, z, theme, rng) {
    const scene = this.scene;
    const n = 3;
    for (let i = 0; i < n; i += 1) {
      const h = 1.8 + rng() * 2.6;
      MB.Models.cone(scene, 'ice' + i, 1.2 + rng() * 0.8, h, theme.propColor, this.root,
        x + (rng() - 0.5) * 2.4, h / 2, z + (rng() - 0.5) * 2.4, { tessellation: 5 });
    }
  },

  makeCrystal(x, z, theme, rng) {
    const scene = this.scene;
    const h = 2.4 + rng() * 2.4;
    MB.Models.box(scene, 'cryBase', 2.4, 0.6, 2.4, theme.propColor2, this.root, x, 0.3, z);
    MB.Models.box(scene, 'cry1', 0.7, h, 0.7, theme.propColor, this.root, x, h / 2 + 0.4, z, { glow: theme.propColor });
    MB.Models.box(scene, 'cry2', 0.45, h * 0.7, 0.45, theme.propColor, this.root, x + 0.8, h * 0.35 + 0.4, z - 0.4, { glow: theme.propColor, rot: [0, 0, 0.25] });
  },

  makeCoral(x, z, theme, rng) {
    const scene = this.scene;
    for (let i = 0; i < 4; i += 1) {
      const h = 1.2 + rng() * 2.0;
      MB.Models.box(scene, 'coral' + i, 0.35, h, 0.35, i % 2 ? theme.propColor : theme.propColor2, this.root,
        x + (rng() - 0.5) * 1.6, h / 2, z + (rng() - 0.5) * 1.6, { rot: [0, 0, (rng() - 0.5) * 0.5] });
    }
  },

  makeLava(x, z, theme) {
    const scene = this.scene;
    MB.Models.box(scene, 'lavaBase', 3.6, 0.5, 3.6, theme.propColor2, this.root, x, 0.25, z);
    MB.Models.box(scene, 'lavaTop', 3.0, 0.2, 3.0, theme.propColor, this.root, x, 0.55, z, { glow: theme.propColor });
    MB.Models.box(scene, 'lavaRock', 1.1, 0.9, 1.1, '#2a0c0c', this.root, x + 1.8, 0.45, z - 0.6);
  },

  makePillar(x, z, theme, rng) {
    const scene = this.scene;
    const h = 7 + rng() * 4;
    MB.Models.box(scene, 'pillar', 2.2, h, 2.2, theme.propColor, this.root, x, h / 2, z);
    MB.Models.box(scene, 'pillarGlow', 1.2, 0.9, 1.2, theme.propColor2, this.root, x, h + 0.5, z, { glow: theme.propColor2 });
  },

  makeSculk(x, z, theme, rng) {
    const scene = this.scene;
    MB.Models.box(scene, 'sculkBase', 3.4, 0.45, 3.4, theme.propColor, this.root, x, 0.22, z);
    for (let i = 0; i < 4; i += 1) {
      MB.Models.box(scene, 'sculkDot' + i, 0.28, 0.28, 0.28, theme.propColor2, this.root,
        x + (rng() - 0.5) * 2.6, 0.5, z + (rng() - 0.5) * 2.6, { glow: theme.propColor2 });
    }
  },

  makeHive(x, z, theme, rng) {
    const scene = this.scene;
    const h = 4 + rng() * 3;
    MB.Models.box(scene, 'hiveBody', 3.6, h, 3.6, theme.propColor, this.root, x, h / 2, z);
    for (let i = 0; i < 3; i += 1) {
      MB.Models.box(scene, 'hiveRidge' + i, 4.0, 0.35, 4.0, theme.propColor2, this.root,
        x, 1 + i * (h / 3), z);
    }
    MB.Models.box(scene, 'hiveEntrance', 1.2, 1.5, 0.3, '#2a1a08', this.root, x, 1.2, z + 1.85);
    MB.Models.box(scene, 'hiveGlow', 0.8, 0.25, 0.8, '#ffd400', this.root, x, h + 0.2, z, { glow: '#ffd400' });
  },

  makeGrave(x, z, theme, rng) {
    const scene = this.scene;
    MB.Models.box(scene, 'graveMound', 2.4, 0.5, 1.3, theme.propColor2, this.root, x, 0.25, z);
    MB.Models.box(scene, 'graveSlab', 1.6, 2.3, 0.4, theme.propColor, this.root, x, 1.15, z, { rot: [0, rng() * 0.6 - 0.3, 0] });
    MB.Models.box(scene, 'graveCrossH', 1.4, 0.28, 0.34, theme.propColor, this.root, x, 1.7, z + 0.02);
    MB.Models.box(scene, 'graveCrossV', 0.28, 1.1, 0.34, theme.propColor, this.root, x, 1.1, z + 0.02);
  },

  makeMushroom(x, z, theme, rng) {
    const scene = this.scene;
    const h = 2.2 + rng() * 2.2;
    MB.Models.box(scene, 'mushStem', 0.7, h, 0.7, '#d8d2c0', this.root, x, h / 2, z);
    MB.Models.box(scene, 'mushCap', 2.8, 0.7, 2.8, theme.propColor, this.root, x, h + 0.3, z);
    MB.Models.box(scene, 'mushCap2', 1.7, 0.55, 1.7, theme.propColor2, this.root, x, h + 0.85, z);
    MB.Models.box(scene, 'mushGlow', 0.35, 0.35, 0.35, '#b06cff', this.root, x + 0.5, h + 0.65, z + 0.4, { glow: '#b06cff' });
  },

  update(dt) {
    this.time += dt;

    if (this.water) {
      this.water.position.y = this.waterBaseY + Math.sin(this.time * 1.4) * 0.03;
      this.water.material.alpha = 0.5 + Math.sin(this.time * 1.1) * 0.05;
    }

    if (this.biteWarnings.length) {
      const pulse = 0.34 + (Math.sin(this.time * 7.5) * 0.5 + 0.5) * 0.34;
      const scale = 1 + Math.sin(this.time * 7.5) * 0.012;
      for (let w = 0; w < this.biteWarnings.length; w += 1) {
        const warning = this.biteWarnings[w];
        if (warning.mat) warning.mat.alpha = pulse;
        if (warning.mesh) warning.mesh.scaling.setAll(scale);
      }
    }

    for (let i = 0; i < this.animated.length; i += 1) {
      const item = this.animated[i];
      if (!item || !item.mesh || item.mesh.isDisposed()) continue;
      if (item.kind === 'pulse') {
        item.mesh.scaling.setAll(1 + Math.sin(this.time * 2.6 + item.phase) * 0.05);
      } else if (item.kind === 'bob') {
        item.mesh.position.y = item.baseY + Math.sin(this.time * 0.9 + item.phase) * item.amp;
      } else if (item.kind === 'cycle') {
        const span = item.period || 2.6;
        const onPart = (item.on || 0.62) * span;
        item.mesh.setEnabled(((this.time + (item.phase || 0)) % span) <= onPart);
      } else if (item.kind === 'flicker') {
        item.mesh.setEnabled(Math.sin(this.time * 9 + item.phase) > -0.65);
      }
    }

    for (let i = 0; i < this.portals.length; i += 1) {
      const p = this.portals[i];
      if (!p || !p.ring) continue;
      const pulse = 1 + Math.sin(this.time * 2.2 + i) * 0.04;
      p.ring.scaling.setAll(pulse);
      if (p.innerTop && p.innerTop.material) {
        p.innerTop.material.alpha = 0.45 + Math.sin(this.time * 3 + i * 0.8) * 0.12;
      }
      if (p.innerBottom && p.innerBottom.material) {
        p.innerBottom.material.alpha = 0.45 + Math.sin(this.time * 3 + i * 0.8 + 0.7) * 0.12;
      }
      if (p.icon) {
        p.icon.scaling.setAll(p.iconScale * (1 + Math.sin(this.time * 1.8 + i) * 0.035));
      }
    }

    if (this.hubButton) {
      const t = this.time * 3.2;
      this.hubButton.pulse = 1 + Math.sin(t) * 0.06;
    }
  }
};




