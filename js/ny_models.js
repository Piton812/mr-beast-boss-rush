/* ============================================================================
   ny_models.js — воксельные модели новогодних боссов (только для ивента).
   ========================================================================== */
window.MB = window.MB || {};

MB.Models.bossMakers.ny_santa = function (scene) {
  const root = new BABYLON.TransformNode('b_ny_santa', scene);
  const p = { arms: [], legs: [], bag: null };
  const red = '#c8342a';
  const white = '#f2f0e8';
  const skin = '#e8b48a';
  const dark = '#3a1a14';

  p.body = this.box(scene, 'santaBody', 5.0, 5.2, 3.6, red, root, 0, 3.4, 0);
  this.box(scene, 'santaTrim', 5.2, 0.7, 3.8, white, root, 0, 1.0, 0);
  this.box(scene, 'santaBelt', 5.2, 0.6, 3.8, dark, root, 0, 2.6, 0);
  p.head = this.box(scene, 'santaHead', 3.2, 2.8, 3.0, skin, root, 0, 6.9, 0.4);
  this.box(scene, 'santaBeard', 2.8, 2.2, 1.2, white, p.head, 0, -1.1, 1.6);
  this.box(scene, 'santaEyeL', 0.3, 0.3, 0.12, '#101010', p.head, -0.8, 0.4, 1.55);
  this.box(scene, 'santaEyeR', 0.3, 0.3, 0.12, '#101010', p.head, 0.8, 0.4, 1.55);
  this.box(scene, 'santaHat', 3.6, 1.0, 3.4, red, root, 0, 8.6, 0.2);
  this.box(scene, 'santaHatBand', 3.7, 0.4, 3.5, white, root, 0, 8.2, 0.2);
  this.box(scene, 'santaPom', 0.9, 0.9, 0.9, white, root, 1.5, 9.1, 0.2,
    { glow: '#ffffff' });
  p.arms.push(this.box(scene, 'santaArmL', 1.4, 3.6, 1.4, red, root, -3.1, 3.6, 0));
  p.arms.push(this.box(scene, 'santaArmR', 1.4, 3.6, 1.4, red, root, 3.1, 3.6, 0));
  p.legs.push(this.box(scene, 'santaLegL', 1.6, 2.0, 1.8, dark, root, -1.3, 1.0, 0));
  p.legs.push(this.box(scene, 'santaLegR', 1.6, 2.0, 1.8, dark, root, 1.3, 1.0, 0));
  p.bag = this.box(scene, 'santaBag', 2.6, 2.6, 2.2, '#8a5a2a', root, 3.4, 2.6, -1.6);
  this.box(scene, 'santaBagTie', 1.2, 0.6, 1.0, '#5a3a1a', p.bag, 0, 1.6, 0);

  return {
    root: root, parts: p, height: 9.6,
    update(dt, s) {
      const sw = Math.sin(s.t * 3) * 0.2 * (s.moving ? 1 : 0);
      p.legs[0].rotation.x = sw;
      p.legs[1].rotation.x = -sw;
      p.arms[0].rotation.x = -sw * 0.6;
      p.arms[1].rotation.x = sw * 0.6;
      p.head.rotation.y = Math.sin(s.t * 1.2) * 0.15;
      if (s.anim && s.animDur > 0) {
        const k = Math.min(1, 1 - s.animT / s.animDur);
        p.arms[1].rotation.x = -Math.sin(k * Math.PI) * 2.1;
      }
    }
  };
};

MB.Models.bossMakers.ny_snowman = function (scene) {
  const root = new BABYLON.TransformNode('b_ny_snowman', scene);
  const p = { arms: [], eyes: [] };
  const snow = '#e8f4ff';
  const coal = '#1a1a20';

  p.base = this.sphere(scene, 'snowBase', 5.4, snow, root, 0, 2.4, 0);
  p.body = this.sphere(scene, 'snowBody', 4.2, snow, root, 0, 5.6, 0);
  p.head = this.sphere(scene, 'snowHead', 3.0, snow, root, 0, 8.2, 0.3);
  p.eyes.push(this.box(scene, 'snowEyeL', 0.5, 0.5, 0.2, coal, p.head, -0.8, 0.3, 1.4));
  p.eyes.push(this.box(scene, 'snowEyeR', 0.5, 0.5, 0.2, coal, p.head, 0.8, 0.3, 1.4));
  this.box(scene, 'snowNose', 0.5, 0.5, 2.0, '#ff8a3c', p.head, 0, -0.1, 2.0);
  this.box(scene, 'snowButtons', 0.5, 0.5, 0.3, coal, p.body, 0, 0.4, 1.9);
  for (let i = -1; i <= 1; i += 2) {
    p.arms.push(this.box(scene, 'snowArm' + i, 0.3, 4.4, 0.3, '#5a4326', root,
      i * 3.2, 6.2, 0, { rot: [0, 0, i * 0.7] }));
    this.box(scene, 'snowTwig' + i, 1.8, 0.25, 0.25, '#5a4326', root, i * 4.2, 7.3, 0,
      { rot: [0, 0, i * -0.5] });
  }
  this.box(scene, 'snowHat', 2.4, 1.0, 2.4, '#2a2a33', p.head, 0, 1.6, 0);
  this.box(scene, 'snowScarf', 3.4, 0.6, 3.4, '#c8342a', root, 0, 7.0, 0);

  return {
    root: root, parts: p, height: 9.6,
    update(dt, s) {
      p.base.rotation.y = Math.sin(s.t * 0.7) * 0.1;
      p.head.rotation.z = Math.sin(s.t * 1.4) * 0.08;
      p.arms[0].rotation.z = 0.7 + Math.sin(s.t * 2) * 0.18;
      p.arms[1].rotation.z = -0.7 - Math.sin(s.t * 2) * 0.18;
      if (s.anim && s.animDur > 0) {
        const k = Math.min(1, 1 - s.animT / s.animDur);
        p.arms[0].rotation.x = -Math.sin(k * Math.PI) * 2.4;
      }
    }
  };
};

MB.Models.bossMakers.ny_reindeer = function (scene) {
  const root = new BABYLON.TransformNode('b_ny_reindeer', scene);
  const p = { legs: [], antlers: [], nose: null };
  const fur = '#8a5a32';
  const dark = '#5a3a1e';
  const red = '#ff3b3b';

  p.body = this.box(scene, 'deerBody', 3.0, 3.0, 7.0, fur, root, 0, 4.4, 0);
  p.neck = this.box(scene, 'deerNeck', 2.0, 3.6, 2.0, fur, root, 0, 6.4, 2.6);
  p.head = this.box(scene, 'deerHead', 2.2, 2.0, 3.0, fur, root, 0, 8.4, 3.8);
  p.nose = this.box(scene, 'deerNose', 0.9, 0.9, 0.9, red, p.head, 0, -0.3, 1.7,
    { glow: red });
  this.box(scene, 'deerEyeL', 0.3, 0.3, 0.12, '#101010', p.head, -0.7, 0.4, 1.5);
  this.box(scene, 'deerEyeR', 0.3, 0.3, 0.12, '#101010', p.head, 0.7, 0.4, 1.5);
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < 2; i += 1) {
      p.antlers.push(this.cone(scene, 'deerAntler' + side + i, 0.5, 2.4 + i * 0.8,
        '#d9c9a0', p.head, side * (0.9 + i * 0.5), 1.6 + i * 0.4, 0,
        { rot: [0, 0, side * (0.3 + i * 0.25)] }));
    }
    p.legs.push(this.box(scene, 'deerLegF' + side, 1.0, 3.6, 1.0, dark, root,
      side * 1.1, 1.8, 2.4));
    p.legs.push(this.box(scene, 'deerLegB' + side, 1.0, 3.6, 1.0, dark, root,
      side * 1.1, 1.8, -2.4));
  }
  this.box(scene, 'deerTail', 0.6, 0.6, 0.6, '#f2f0e8', root, 0, 4.6, -3.7);

  return {
    root: root, parts: p, height: 10,
    update(dt, s) {
      const sw = Math.sin(s.t * 12) * 0.5 * (s.moving ? 1 : 0);
      p.legs.forEach(function (leg, i) { leg.rotation.x = (i % 2 ? sw : -sw); });
      p.head.rotation.x = Math.sin(s.t * 2) * 0.08;
      p.nose.scaling.setAll(1 + Math.sin(s.t * 5) * 0.15);
    }
  };
};

MB.Models.bossMakers.ny_elf = function (scene) {
  const root = new BABYLON.TransformNode('b_ny_elf', scene);
  const p = { arms: [], legs: [], knives: [] };
  const green = '#2f7a3a';
  const red = '#c8342a';
  const skin = '#e8b48a';

  p.body = this.box(scene, 'elfBody', 2.6, 3.0, 2.0, green, root, 0, 3.0, 0);
  this.box(scene, 'elfBelt', 2.8, 0.4, 2.2, '#5a4326', root, 0, 2.2, 0);
  p.head = this.box(scene, 'elfHead', 2.0, 2.0, 2.0, skin, root, 0, 5.4, 0.2);
  for (let side = -1; side <= 1; side += 2) {
    this.box(scene, 'elfEar' + side, 0.4, 1.2, 0.7, skin, p.head, side * 1.2, 0.2, 0,
      { rot: [0, 0, side * -0.4] });
    p.arms.push(this.box(scene, 'elfArm' + side, 0.8, 2.4, 0.8, green, root,
      side * 1.7, 3.2, 0));
    p.legs.push(this.box(scene, 'elfLeg' + side, 0.9, 1.8, 0.9, red, root,
      side * 0.7, 0.9, 0));
  }
  this.box(scene, 'elfEyeL', 0.25, 0.25, 0.1, '#101010', p.head, -0.5, 0.3, 1.0);
  this.box(scene, 'elfEyeR', 0.25, 0.25, 0.1, '#101010', p.head, 0.5, 0.3, 1.0);
  this.box(scene, 'elfHat', 2.2, 0.9, 2.2, red, p.head, 0, 1.4, 0);
  this.box(scene, 'elfHatTip', 0.7, 0.7, 0.7, '#f2f0e8', p.head, 0, 2.0, 0,
    { glow: '#ffffff' });
  p.knives.push(this.box(scene, 'elfKnife1', 0.2, 1.4, 0.5, '#c8d2e0', root,
    1.9, 4.4, 0.8, { rot: [0, 0, 0.4] }));
  p.knives.push(this.box(scene, 'elfKnife2', 0.2, 1.4, 0.5, '#c8d2e0', root,
    -1.9, 4.4, 0.8, { rot: [0, 0, -0.4] }));

  return {
    root: root, parts: p, height: 6.6,
    update(dt, s) {
      const sw = Math.sin(s.t * 6) * 0.4 * (s.moving ? 1 : 0);
      p.legs[0].rotation.x = sw;
      p.legs[1].rotation.x = -sw;
      p.head.rotation.y = Math.sin(s.t * 2.2) * 0.2;
      p.arms[0].rotation.x = -sw * 0.5;
      p.arms[1].rotation.x = sw * 0.5;
      if (s.anim && s.animDur > 0) {
        const k = Math.min(1, 1 - s.animT / s.animDur);
        p.arms[1].rotation.x = -Math.sin(k * Math.PI) * 2.6;
      }
    }
  };
};

MB.Models.bossMakers.ny_tree = function (scene) {
  const root = new BABYLON.TransformNode('b_ny_tree', scene);
  const p = { tiers: [], lights: [], branches: [] };
  const trunk = '#5a4326';
  const green = '#1f6b32';
  const green2 = '#2f8a42';

  p.trunk = this.box(scene, 'treeTrunk', 3.0, 8.0, 3.0, trunk, root, 0, 4.0, 0);
  p.tiers.push(this.cone(scene, 'treeTier0', 10.0, 5.0, green, root, 0, 8.0, 0));
  p.tiers.push(this.cone(scene, 'treeTier1', 8.0, 4.4, green2, root, 0, 10.6, 0));
  p.tiers.push(this.cone(scene, 'treeTier2', 5.6, 3.8, green, root, 0, 12.8, 0));
  this.box(scene, 'treeStar', 1.4, 1.4, 0.5, '#ffd400', root, 0, 15.2, 0,
    { glow: '#ffd400' });
  const colors = ['#ff3b3b', '#8ef0ff', '#ffd400', '#b06cff', '#7aff9a'];
  for (let i = 0; i < 10; i += 1) {
    const ang = (i / 10) * Math.PI * 2;
    const r = 3.2 + (i % 3) * 0.9;
    const node = this.sphere(scene, 'treeLight' + i, 0.8, colors[i % colors.length],
      root, Math.sin(ang) * r, 7.4 + (i % 4) * 1.0, Math.cos(ang) * r,
      { glow: colors[i % colors.length] });
    p.lights.push(node);
  }
  for (let side = -1; side <= 1; side += 2) {
    p.branches.push(this.box(scene, 'treeBranch' + side, 0.5, 5.0, 0.5, trunk, root,
      side * 3.4, 8.4, 0, { rot: [0, 0, side * 0.9] }));
  }

  return {
    root: root, parts: p, height: 15.6,
    update(dt, s) {
      p.lights.forEach(function (light, i) {
        light.scaling.setAll(1 + Math.sin(s.t * 2 + i) * 0.2);
      });
      p.tiers[0].rotation.y = Math.sin(s.t * 0.4) * 0.1;
      p.tiers[1].rotation.y = -Math.sin(s.t * 0.5) * 0.12;
      if (s.anim && s.animDur > 0) {
        const k = Math.min(1, 1 - s.animT / s.animDur);
        p.branches[0].rotation.x = -Math.sin(k * Math.PI) * 1.2;
        p.branches[1].rotation.x = -Math.sin(k * Math.PI) * 1.2;
      }
    }
  };
};

MB.Models.bossMakers.ny_snow_queen = function (scene) {
  const root = new BABYLON.TransformNode('b_ny_queen', scene);
  const p = { arms: [], crown: [], staff: null, glow: null };
  const ice = '#bfefff';
  const dress = '#4d9dff';
  const skin = '#f0d8e8';

  p.dress = this.cone(scene, 'queenDress', 6.0, 8.0, dress, root, 0, 4.0, 0);
  this.cone(scene, 'queenDress2', 4.4, 4.0, '#8ef0ff', root, 0, 8.0, 0);
  p.body = this.box(scene, 'queenBody', 3.0, 3.0, 2.2, ice, root, 0, 8.6, 0);
  p.head = this.box(scene, 'queenHead', 2.2, 2.2, 2.0, skin, root, 0, 11.0, 0.2);
  this.box(scene, 'queenEyeL', 0.28, 0.28, 0.1, '#4d9dff', p.head, -0.5, 0.3, 1.05,
    { glow: '#8ef0ff' });
  this.box(scene, 'queenEyeR', 0.28, 0.28, 0.1, '#4d9dff', p.head, 0.5, 0.3, 1.05,
    { glow: '#8ef0ff' });
  for (let i = -1; i <= 1; i += 1) {
    p.crown.push(this.cone(scene, 'queenCrown' + i, 0.5, 1.6 + Math.abs(i) * 0.4,
      '#8ef0ff', p.head, i * 0.8, 1.6, 0, { glow: '#8ef0ff' }));
  }
  for (let side = -1; side <= 1; side += 2) {
    p.arms.push(this.box(scene, 'queenArm' + side, 0.9, 3.4, 0.9, ice, root,
      side * 2.2, 8.4, 0, { rot: [0, 0, side * 0.35] }));
  }
  p.staff = new BABYLON.TransformNode('queenStaff', scene);
  p.staff.parent = root;
  p.staff.position.set(-3.2, 8.0, 0.6);
  this.box(scene, 'queenStaffShaft', 0.3, 6.0, 0.3, '#3a5f8a', p.staff, 0, 0, 0);
  p.glow = this.sphere(scene, 'queenStaffOrb', 1.3, '#8ef0ff', p.staff, 0, 3.2, 0,
    { glow: '#8ef0ff' });

  return {
    root: root, parts: p, height: 12.4,
    update(dt, s) {
      p.glow.scaling.setAll(1 + Math.sin(s.t * 3) * 0.18);
      p.head.rotation.y = Math.sin(s.t * 1.3) * 0.12;
      p.arms[0].rotation.z = 0.35 + Math.sin(s.t * 2) * 0.1;
      p.arms[1].rotation.z = -0.35 - Math.sin(s.t * 2) * 0.1;
      if (s.anim && s.animDur > 0) {
        const k = Math.min(1, 1 - s.animT / s.animDur);
        p.staff.rotation.x = -Math.sin(k * Math.PI) * 1.4;
      }
    }
  };
};

MB.Models.bossMakers.ny_beast_frost = function (scene) {
  const root = new BABYLON.TransformNode('b_ny_beast', scene);
  const p = { arms: [], horns: [], crown: [], eyes: [] };
  const ice = '#7fc8e8';
  const dark = '#1c3a52';
  const glow = '#8ef0ff';

  p.body = this.box(scene, 'beastBody', 9.0, 9.0, 6.0, dark, root, 0, 8.0, 0);
  this.box(scene, 'beastChest', 7.0, 4.0, 6.2, ice, root, 0, 9.6, 0.4);
  p.head = this.box(scene, 'beastHead', 5.0, 4.4, 4.6, ice, root, 0, 14.0, 0.8);
  this.box(scene, 'beastJaw', 4.2, 1.2, 3.6, dark, p.head, 0, -2.0, 0.6);
  p.eyes.push(this.box(scene, 'beastEyeL', 0.7, 0.5, 0.2, '#ffffff', p.head, -1.2, 0.5, 2.35,
    { glow: '#8ef0ff' }));
  p.eyes.push(this.box(scene, 'beastEyeR', 0.7, 0.5, 0.2, '#ffffff', p.head, 1.2, 0.5, 2.35,
    { glow: '#8ef0ff' }));
  for (let side = -1; side <= 1; side += 2) {
    p.arms.push(this.box(scene, 'beastArm' + side, 2.4, 7.0, 2.4, ice, root,
      side * 5.6, 8.0, 0));
    this.box(scene, 'beastClaw' + side, 3.0, 1.2, 3.4, dark, root,
      side * 5.6, 4.2, 0.4);
    for (let i = 0; i < 3; i += 1) {
      p.horns.push(this.cone(scene, 'beastHorn' + side + i, 0.7, 3.2 - i * 0.4,
        glow, p.head, side * (1.6 + i * 0.5), 2.4, -0.2,
        { rot: [0, 0, side * (0.4 + i * 0.2)], glow: glow }));
    }
  }
  for (let i = -1; i <= 1; i += 1) {
    p.crown.push(this.cone(scene, 'beastCrown' + i, 0.6, 2.0 + Math.abs(i) * 0.6,
      '#ffd400', p.head, i * 1.2, 2.9, 0, { glow: '#ffd400' }));
  }
  this.box(scene, 'beastFur', 9.2, 1.4, 6.2, '#2f5f7a', root, 0, 3.4, 0);

  return {
    root: root, parts: p, height: 16.5,
    update(dt, s) {
      const sw = Math.sin(s.t * 2.4) * 0.14 * (s.moving ? 1 : 0);
      p.arms[0].rotation.x = -sw;
      p.arms[1].rotation.x = sw;
      p.head.rotation.y = Math.sin(s.t * 0.9) * 0.12;
      p.eyes.forEach(function (eye, i) {
        eye.scaling.setAll(1 + Math.sin(s.t * 4 + i) * 0.18);
      });
      if (s.anim && s.animDur > 0) {
        const k = Math.min(1, 1 - s.animT / s.animDur);
        p.arms[0].rotation.x = -Math.sin(k * Math.PI) * 2.2;
        p.arms[1].rotation.x = -Math.sin(k * Math.PI) * 2.2;
      }
    }
  };
};
