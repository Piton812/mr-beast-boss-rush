/* ============================================================================
   models.js — вся графика процедурная: боксы, сферы, цилиндры.
   Никаких внешних моделей и текстур.
   ========================================================================== */
window.MB = window.MB || {};

MB.Models = {
  _mats: {},
  _serial: 0,

  // Материал с кэшем: одинаковые цвета не плодят материалы.
  mat(scene, hex, emissiveHex, alpha) {
    const key = hex + '|' + (emissiveHex || '') + '|' + (alpha == null ? 1 : alpha);
    if (this._mats[key]) return this._mats[key];
    const m = new BABYLON.StandardMaterial('mat' + (this._serial++), scene);
    m.diffuseColor = BABYLON.Color3.FromHexString(hex);
    m.specularColor = new BABYLON.Color3(0.04, 0.04, 0.04);
    if (emissiveHex) m.emissiveColor = BABYLON.Color3.FromHexString(emissiveHex);
    if (alpha != null && alpha < 1) m.alpha = alpha;
    this._mats[key] = m;
    return m;
  },

  glow(scene, hex, alpha) {
    const key = 'glow|' + hex + '|' + (alpha == null ? 1 : alpha);
    if (this._mats[key]) return this._mats[key];
    const m = new BABYLON.StandardMaterial('glow' + (this._serial++), scene);
    m.diffuseColor = new BABYLON.Color3(0, 0, 0);
    m.emissiveColor = BABYLON.Color3.FromHexString(hex);
    m.specularColor = new BABYLON.Color3(0, 0, 0);
    if (alpha != null && alpha < 1) m.alpha = alpha;
    this._mats[key] = m;
    return m;
  },

  box(scene, name, w, h, d, color, parent, x, y, z, opts) {
    const o = opts || {};
    const mesh = BABYLON.MeshBuilder.CreateBox(name, { width: w, height: h, depth: d }, scene);
    mesh.position.set(x || 0, y || 0, z || 0);
    if (o.rot) mesh.rotation.set(o.rot[0] || 0, o.rot[1] || 0, o.rot[2] || 0);
    if (o.glow) mesh.material = this.glow(scene, o.glow);
    else mesh.material = this.mat(scene, color || '#ffffff', o.emissive || null, o.alpha);
    if (o.alpha != null && o.glow) mesh.material.alpha = o.alpha;
    if (parent) mesh.parent = parent;
    mesh.isPickable = false;
    mesh.receiveShadows = true;
    return mesh;
  },

  sphere(scene, name, diameter, color, parent, x, y, z, opts) {
    const o = opts || {};
    const mesh = BABYLON.MeshBuilder.CreateSphere(name, { diameter: diameter, segments: o.segments || 10 }, scene);
    mesh.position.set(x || 0, y || 0, z || 0);
    mesh.material = o.glow ? this.glow(scene, o.glow) : this.mat(scene, color || '#ffffff', o.emissive || null, o.alpha);
    if (parent) mesh.parent = parent;
    mesh.isPickable = false;
    return mesh;
  },

  cone(scene, name, diameter, height, color, parent, x, y, z, opts) {
    const o = opts || {};
    const mesh = BABYLON.MeshBuilder.CreateCylinder(name, {
      diameterTop: 0, diameterBottom: diameter, height: height, tessellation: o.tessellation || 6
    }, scene);
    mesh.position.set(x || 0, y || 0, z || 0);
    if (o.rot) mesh.rotation.set(o.rot[0] || 0, o.rot[1] || 0, o.rot[2] || 0);
    mesh.material = o.glow ? this.glow(scene, o.glow) : this.mat(scene, color || '#ffffff');
    if (parent) mesh.parent = parent;
    mesh.isPickable = false;
    return mesh;
  },

  textPlane(scene, text, opts) {
    const o = opts || {};
    const w = o.textureWidth || 512;
    const h = o.textureHeight || 128;
    const tex = new BABYLON.DynamicTexture('txt' + (this._serial++), { width: w, height: h }, scene, true);
    const ctx = tex.getContext();
    ctx.clearRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold ' + (o.fontSize || 56) + 'px "Arial Black", Arial, sans-serif';
    if (o.stroke) {
      ctx.lineWidth = o.strokeWidth || 8;
      ctx.strokeStyle = o.stroke;
      ctx.strokeText(text, w / 2, h / 2);
    }
    ctx.fillStyle = o.color || '#ffffff';
    ctx.fillText(text, w / 2, h / 2);
    tex.hasAlpha = true;
    tex.update(false);

    const plane = BABYLON.MeshBuilder.CreatePlane('label', {
      width: o.width || 6, height: o.height || 1.5
    }, scene);
    const mat = new BABYLON.StandardMaterial('labelMat' + (this._serial++), scene);
    mat.diffuseTexture = tex;
    mat.opacityTexture = tex;
    mat.emissiveColor = new BABYLON.Color3(1, 1, 1);
    mat.diffuseColor = new BABYLON.Color3(0, 0, 0);
    mat.specularColor = new BABYLON.Color3(0, 0, 0);
    mat.disableLighting = true;
    mat.backFaceCulling = false;
    plane.material = mat;
    plane.isPickable = false;
    plane.rotation.z = Math.PI;
    if (o.billboard) plane.billboardMode = BABYLON.Mesh.BILLBOARDMODE_ALL;
    return plane;
  },

  // ---------- Стив для третьего лица ----------
  createSteve(scene) {
    const root = new BABYLON.TransformNode('steve', scene);
    const parts = { legs: [], arms: [] };
    const skin = '#c68b59';
    const shirt = '#2f9e9e';
    const pants = '#3b4f8a';

    parts.body = this.box(scene, 'steveBody', 1.2, 1.3, 0.62, shirt, root, 0, 1.55, 0);
    parts.head = this.box(scene, 'steveHead', 0.86, 0.86, 0.86, skin, root, 0, 2.62, 0);
    this.box(scene, 'steveHair', 0.9, 0.18, 0.9, '#4a3324', parts.head, 0, 0.38, 0);
    this.box(scene, 'steveEyeL', 0.14, 0.14, 0.05, '#1d2b4a', parts.head, -0.2, 0.02, 0.44);
    this.box(scene, 'steveEyeR', 0.14, 0.14, 0.05, '#1d2b4a', parts.head, 0.2, 0.02, 0.44);
    this.box(scene, 'steveMouth', 0.3, 0.06, 0.05, '#7a4a35', parts.head, 0, -0.24, 0.44);

    const armL = this.box(scene, 'armL', 0.32, 1.15, 0.32, skin, root, -0.78, 1.55, 0);
    armL.setPivotPoint(new BABYLON.Vector3(0, 0.55, 0));
    const armR = this.box(scene, 'armR', 0.32, 1.15, 0.32, skin, root, 0.78, 1.55, 0);
    armR.setPivotPoint(new BABYLON.Vector3(0, 0.55, 0));
    parts.arms.push(armL, armR);

    const legL = this.box(scene, 'legL', 0.42, 1.1, 0.42, pants, root, -0.28, 0.58, 0);
    legL.setPivotPoint(new BABYLON.Vector3(0, 0.55, 0));
    const legR = this.box(scene, 'legR', 0.42, 1.1, 0.42, pants, root, 0.28, 0.58, 0);
    legR.setPivotPoint(new BABYLON.Vector3(0, 0.55, 0));
    parts.legs.push(legL, legR);

    root.setEnabled(false);
    return {
      root: root,
      parts: parts,
      update(dt, moving, t) {
        const swing = Math.sin(t * 9) * 0.7 * (moving ? 1 : 0);
        parts.legs[0].rotation.x = swing;
        parts.legs[1].rotation.x = -swing;
        parts.arms[0].rotation.x = -swing * 0.8;
        parts.arms[1].rotation.x = swing * 0.8;
        parts.head.rotation.y = Math.sin(t * 0.6) * 0.12;
        parts.body.position.y = 1.55 + Math.abs(Math.sin(t * 9)) * 0.04 * (moving ? 1 : 0);
      }
    };
  },

  // ---------- Золотистый ретривер из приюта ----------
  createDog(scene) {
    const root = new BABYLON.TransformNode('dog', scene);
    const parts = { legs: [] };
    const fur = '#d9a441';
    const dark = '#8a5a1f';
    const cream = '#f2d79a';

    parts.body = this.box(scene, 'dogBody', 1.5, 0.62, 0.62, fur, root, 0, 0.82, 0);
    parts.head = this.box(scene, 'dogHead', 0.64, 0.58, 0.6, fur, root, 0, 1.12, 0.82);
    this.box(scene, 'dogSnout', 0.34, 0.26, 0.36, cream, parts.head, 0, -0.1, 0.42);
    this.box(scene, 'dogNose', 0.15, 0.12, 0.08, '#2b1d12', parts.head, 0, -0.02, 0.62);
    this.box(scene, 'dogEyeL', 0.1, 0.1, 0.06, '#1b120a', parts.head, -0.18, 0.08, 0.32);
    this.box(scene, 'dogEyeR', 0.1, 0.1, 0.06, '#1b120a', parts.head, 0.18, 0.08, 0.32);
    this.box(scene, 'dogEarL', 0.16, 0.3, 0.1, dark, parts.head, -0.34, 0.32, 0, { rot: [0, 0, 0.25] });
    this.box(scene, 'dogEarR', 0.16, 0.3, 0.1, dark, parts.head, 0.34, 0.32, 0, { rot: [0, 0, -0.25] });
    parts.tail = this.box(scene, 'dogTail', 0.1, 0.1, 0.62, fur, root, 0, 1.02, -0.72,
      { rot: [0.35, 0, 0] });

    const spots = [
      [-0.46, 0.2], [0.46, 0.2], [-0.46, -0.2], [0.46, -0.2]
    ];
    spots.forEach(function (spot, index) {
      const leg = MB.Models.box(scene, 'dogLeg' + index, 0.18, 0.62, 0.18, fur,
        root, spot[0], 0.32, spot[1]);
      leg.setPivotPoint(new BABYLON.Vector3(0, 0.3, 0));
      parts.legs.push(leg);
    });

    root.setEnabled(false);
    return {
      root: root,
      parts: parts,
      update(dt, moving, t) {
        const swing = Math.sin(t * 12) * 0.55 * (moving ? 1 : 0);
        parts.legs[0].rotation.x = swing;
        parts.legs[1].rotation.x = -swing;
        parts.legs[2].rotation.x = -swing;
        parts.legs[3].rotation.x = swing;
        parts.tail.rotation.y = Math.sin(t * 8) * 0.45;
        parts.head.position.y = 1.12 + Math.abs(Math.sin(t * 6)) * 0.04;
      }
    };
  },

  // ---------- Камео-персонажи пасхалок ----------
  createGuide(scene) {
    const root = new BABYLON.TransformNode('cameoGuide', scene);
    const parts = {};
    const skin = '#c68b59';
    const shirt = '#3f8f4a';
    const pants = '#5a3b1e';
    parts.body = this.box(scene, 'guideBody', 1.1, 1.3, 0.6, shirt, root, 0, 1.55, 0);
    parts.head = this.box(scene, 'guideHead', 0.8, 0.8, 0.8, skin, root, 0, 2.55, 0);
    this.box(scene, 'guideBeard', 0.62, 0.46, 0.2, '#e8e2d0', parts.head, 0, -0.34, 0.42);
    this.box(scene, 'guideEyeL', 0.1, 0.1, 0.05, '#1b120a', parts.head, -0.18, 0.08, 0.42);
    this.box(scene, 'guideEyeR', 0.1, 0.1, 0.05, '#1b120a', parts.head, 0.18, 0.08, 0.42);
    this.box(scene, 'guideHatBrim', 1.15, 0.14, 1.15, '#4a3324', parts.head, 0, 0.46, 0);
    this.cone(scene, 'guideHat', 0.72, 0.65, '#4a3324', parts.head, 0, 0.82, 0);
    const armL = this.box(scene, 'guideArmL', 0.26, 1.0, 0.26, skin, root, -0.68, 1.55, 0);
    const armR = this.box(scene, 'guideArmR', 0.26, 1.0, 0.26, skin, root, 0.68, 1.55, 0);
    parts.arms = [armL, armR];
    this.box(scene, 'guideLegL', 0.34, 1.0, 0.34, pants, root, -0.25, 0.5, 0);
    this.box(scene, 'guideLegR', 0.34, 1.0, 0.34, pants, root, 0.25, 0.5, 0);
    this.box(scene, 'guideStaff', 0.1, 2.6, 0.1, '#6b4326', root, 0.86, 1.3, 0.1);
    this.box(scene, 'guideTorch', 0.22, 0.3, 0.22, '#ffd400', root, 0.86, 2.65, 0.1,
      { glow: '#ff8a3c' });
    return { root: root, parts: parts };
  },

  createKnightSeated(scene) {
    const root = new BABYLON.TransformNode('cameoKnight', scene);
    const parts = {};
    const cloak = '#1a1a22';
    const mask = '#e8e8e8';
    parts.body = this.box(scene, 'knightBody', 0.9, 1.0, 0.55, cloak, root, 0, 1.3, 0);
    this.box(scene, 'knightCloak', 1.15, 1.5, 0.3, '#101016', root, 0, 1.0, -0.3);
    parts.head = this.box(scene, 'knightHead', 0.78, 0.72, 0.7, mask, root, 0, 2.05, 0);
    this.box(scene, 'knightEyeL', 0.12, 0.16, 0.05, '#0a0a0a', parts.head, -0.17, 0.05, 0.36);
    this.box(scene, 'knightEyeR', 0.12, 0.16, 0.05, '#0a0a0a', parts.head, 0.17, 0.05, 0.36);
    this.cone(scene, 'knightHornL', 0.18, 0.85, mask, parts.head, -0.3, 0.62, 0,
      { rot: [0, 0, -0.45] });
    this.cone(scene, 'knightHornR', 0.18, 0.85, mask, parts.head, 0.3, 0.62, 0,
      { rot: [0, 0, 0.45] });
    this.box(scene, 'knightLegL', 0.3, 0.55, 0.3, cloak, root, -0.22, 0.7, 0.3,
      { rot: [1.2, 0, 0] });
    this.box(scene, 'knightLegR', 0.3, 0.55, 0.3, cloak, root, 0.22, 0.7, 0.3,
      { rot: [1.2, 0, 0] });
    this.box(scene, 'knightNail', 0.08, 2.0, 0.08, '#d8e8ff', root, 0.62, 1.3, 0.15,
      { rot: [0, 0, 0.12], glow: '#8ef0ff' });
    this.box(scene, 'knightNailGuard', 0.4, 0.08, 0.1, '#9aa3ad', root, 0.62, 2.1, 0.15);
    return { root: root, parts: parts };
  },
  createQuirrel(scene) {
    const root = new BABYLON.TransformNode('cameoQuirrel', scene);
    const parts = {};
    const cloak = '#4b6f8a';
    const mask = '#cfd8c8';
    parts.body = this.box(scene, 'quirrelBody', 1.0, 1.2, 0.55, cloak, root, 0, 1.4, 0);
    this.box(scene, 'quirrelCloak', 1.2, 1.8, 0.3, '#39536a', root, 0, 1.0, -0.3);
    parts.head = this.box(scene, 'quirrelHead', 0.8, 0.75, 0.72, mask, root, 0, 2.35, 0);
    this.box(scene, 'quirrelEyeL', 0.12, 0.16, 0.05, '#101010', parts.head, -0.17, 0.02, 0.37);
    this.box(scene, 'quirrelEyeR', 0.12, 0.16, 0.05, '#101010', parts.head, 0.17, 0.02, 0.37);
    this.cone(scene, 'quirrelHornL', 0.16, 0.55, mask, parts.head, -0.28, 0.48, 0,
      { rot: [0, 0, -0.5] });
    this.cone(scene, 'quirrelHornR', 0.16, 0.55, mask, parts.head, 0.28, 0.48, 0,
      { rot: [0, 0, 0.5] });
    this.box(scene, 'quirrelArmL', 0.22, 0.9, 0.22, cloak, root, -0.6, 1.4, 0);
    this.box(scene, 'quirrelArmR', 0.22, 0.9, 0.22, cloak, root, 0.6, 1.4, 0);
    this.box(scene, 'quirrelLegL', 0.28, 0.95, 0.28, '#263a4a', root, -0.24, 0.48, 0);
    this.box(scene, 'quirrelLegR', 0.28, 0.95, 0.28, '#263a4a', root, 0.24, 0.48, 0);
    this.box(scene, 'quirrelNail', 0.07, 1.7, 0.07, '#d8e8ff', root, 0.68, 1.3, 0.12,
      { glow: '#8ef0ff' });
    return { root: root, parts: parts };
  },

  createBeheaded(scene) {
    const root = new BABYLON.TransformNode('cameoBeheaded', scene);
    const parts = {};
    const cloak = '#2a2a34';
    parts.body = this.box(scene, 'beheadedBody', 1.0, 1.35, 0.6, cloak, root, 0, 1.35, 0);
    this.box(scene, 'beheadedCloak', 1.3, 1.8, 0.32, '#1a1a22', root, 0, 1.0, -0.32);
    this.box(scene, 'beheadedNeck', 0.3, 0.22, 0.3, '#5a3b2a', root, 0, 2.05, 0);
    parts.flame = this.sphere(scene, 'beheadedFlame', 0.72, '#ff8a3c', root,
      0, 2.4, 0, { glow: '#ff7a3c', segments: 8 });
    this.sphere(scene, 'beheadedFlameCore', 0.36, '#ffd400', root, 0, 2.4, 0,
      { glow: '#ffd400', segments: 8 });
    this.box(scene, 'beheadedEyeL', 0.1, 0.08, 0.05, '#ffd400', root, -0.15, 2.45, 0.28,
      { glow: '#ffd400' });
    this.box(scene, 'beheadedEyeR', 0.1, 0.08, 0.05, '#ffd400', root, 0.15, 2.45, 0.28,
      { glow: '#ffd400' });
    this.box(scene, 'beheadedArmL', 0.24, 1.0, 0.24, cloak, root, -0.62, 1.35, 0);
    this.box(scene, 'beheadedArmR', 0.24, 1.0, 0.24, cloak, root, 0.62, 1.35, 0);
    this.box(scene, 'beheadedLegL', 0.3, 1.0, 0.3, '#15151c', root, -0.24, 0.5, 0);
    this.box(scene, 'beheadedLegR', 0.3, 1.0, 0.3, '#15151c', root, 0.24, 0.5, 0);
    this.box(scene, 'beheadedSword', 0.08, 2.1, 0.08, '#c8d2e0', root, 0.7, 1.4, 0.1,
      { rot: [0, 0, 0.12] });
    this.box(scene, 'beheadedSwordGuard', 0.45, 0.08, 0.12, '#8a5f10', root, 0.7, 2.3, 0.1);
    return { root: root, parts: parts };
  },

  createHands(scene, camera) {
    const root = new BABYLON.TransformNode('hands', scene);
    root.parent = camera;
    root.position.set(0.5, -0.45, 0.85);
    root.scaling.setAll(0.52);

    const arm = this.box(scene, 'fpArm', 0.2, 0.2, 0.6, '#c68b59', root, 0, 0, 0);

    const sword = new BABYLON.TransformNode('sword', scene);
    sword.parent = root;
    sword.position.set(0, 0.1, 0.62);
    sword.rotation.set(-0.45, 0, -0.15);
    this.box(scene, 'swordHandle', 0.07, 0.26, 0.07, '#6b4326', sword, 0, -0.05, 0);
    this.box(scene, 'swordGuard', 0.32, 0.06, 0.08, '#9aa4ad', sword, 0, 0.09, 0);
    this.box(scene, 'swordBlade', 0.1, 0.78, 0.05, '#d8f4ff', sword, 0, 0.5, 0, { glow: '#9fe8ff' });

    const bow = new BABYLON.TransformNode('bow', scene);
    bow.parent = root;
    bow.position.set(0, 0.05, 0.48);
    bow.rotation.set(0, 0, 0.03);
    this.box(scene, 'bowGrip', 0.1, 0.24, 0.1, '#4e3520', bow, 0, 0, 0);
    // Плечи изгибаются вперёд, к цели, а тетива остаётся сзади — у игрока.
    this.box(scene, 'bowTop1', 0.09, 0.36, 0.09, '#7a5230', bow, 0, 0.22, 0.08, { rot: [-0.28, 0, 0] });
    this.box(scene, 'bowTop2', 0.09, 0.34, 0.09, '#8a6238', bow, 0, 0.46, 0.19, { rot: [-0.55, 0, 0] });
    this.box(scene, 'bowTop3', 0.08, 0.28, 0.08, '#7a5230', bow, 0, 0.65, 0.33, { rot: [-0.85, 0, 0] });
    this.box(scene, 'bowBottom1', 0.09, 0.36, 0.09, '#7a5230', bow, 0, -0.22, 0.08, { rot: [0.28, 0, 0] });
    this.box(scene, 'bowBottom2', 0.09, 0.34, 0.09, '#8a6238', bow, 0, -0.46, 0.19, { rot: [0.55, 0, 0] });
    this.box(scene, 'bowBottom3', 0.08, 0.28, 0.08, '#7a5230', bow, 0, -0.65, 0.33, { rot: [0.85, 0, 0] });
    this.box(scene, 'bowString', 0.015, 1.42, 0.015, '#e8e8e8', bow, 0, 0, -0.16);
    bow.setEnabled(false);

    const state = { swingT: 0, drawT: 0, bowVisible: false, t: 0, swordItem: null };
    const self = this;

    function buildSword(item) {
      sword.getChildMeshes(false).forEach(function (mesh) { mesh.dispose(); });
      const style = MB.Items && MB.Items.style ? MB.Items.style(item) : null;
      const blade = style ? style.blade : '#d8f4ff';
      const guard = style ? style.guard : '#9aa4ad';
      const glow = style ? style.glow : '#9fe8ff';
      const shape = style ? style.shape : 'straight';
      MB.Models.box(scene, 'swordHandle', 0.07, 0.26, 0.07, '#6b4326', sword, 0, -0.05, 0);
      MB.Models.box(scene, 'swordGuard', 0.32, 0.06, 0.08, guard, sword, 0, 0.09, 0);
      if (shape === 'scythe') {
        MB.Models.box(scene, 'scytheShaft', 0.055, 1.15, 0.055, '#4a3324', sword, 0, 0.62, 0);
        MB.Models.box(scene, 'scytheBlade', 0.09, 0.18, 0.72, blade, sword, 0, 1.12, 0.3, { glow: glow, rot: [0.35, 0, 0] });
        MB.Models.cone(scene, 'scytheTip', 0.22, 0.45, blade, sword, 0, 1.2, 0.7, { glow: glow, rot: [-1.1, 0, 0] });
      } else if (shape === 'daggers') {
        MB.Models.box(scene, 'daggerL', 0.08, 0.52, 0.05, blade, sword, -0.18, 0.42, 0, { glow: glow, rot: [0, 0, 0.18] });
        MB.Models.box(scene, 'daggerR', 0.08, 0.52, 0.05, blade, sword, 0.18, 0.42, 0, { glow: glow, rot: [0, 0, -0.18] });
        MB.Models.cone(scene, 'daggerTipL', 0.15, 0.22, blade, sword, -0.22, 0.78, 0, { glow: glow });
        MB.Models.cone(scene, 'daggerTipR', 0.15, 0.22, blade, sword, 0.22, 0.78, 0, { glow: glow });
      } else if (shape === 'root') {
        MB.Models.box(scene, 'rootBlade1', 0.13, 0.62, 0.1, blade, sword, 0, 0.45, 0, { rot: [0, 0, 0.12] });
        MB.Models.box(scene, 'rootBlade2', 0.1, 0.38, 0.09, blade, sword, -0.16, 0.78, 0, { rot: [0, 0, -0.55] });
        MB.Models.box(scene, 'rootThorn', 0.12, 0.24, 0.12, guard, sword, 0.16, 0.28, 0, { glow: glow });
      } else if (shape === 'claw') {
        for (let i = -1; i <= 1; i += 1) {
          MB.Models.cone(scene, 'claw' + i, 0.16, 0.72, blade, sword, i * 0.18, 0.45, 0, { glow: glow, rot: [0.15, 0, i * 0.22] });
        }
        MB.Models.box(scene, 'clawPalm', 0.42, 0.22, 0.18, guard, sword, 0, 0.08, 0);
      } else if (shape === 'flame') {
        MB.Models.box(scene, 'flameBlade', 0.1, 0.82, 0.06, blade, sword, 0, 0.52, 0, { glow: glow });
        MB.Models.cone(scene, 'flameTip', 0.28, 0.45, '#ffd400', sword, 0, 1.05, 0, { glow: glow });
      } else if (shape === 'winged') {
        MB.Models.box(scene, 'holyBlade', 0.1, 0.85, 0.06, blade, sword, 0, 0.52, 0, { glow: glow });
        MB.Models.box(scene, 'holyWingL', 0.28, 0.1, 0.06, guard, sword, -0.25, 0.18, 0, { rot: [0, 0, 0.45], glow: glow });
        MB.Models.box(scene, 'holyWingR', 0.28, 0.1, 0.06, guard, sword, 0.25, 0.18, 0, { rot: [0, 0, -0.45], glow: glow });
      } else if (shape === 'flamberge') {
        for (let i = 0; i < 3; i += 1) {
          MB.Models.box(scene, 'flamSeg' + i, 0.12, 0.3, 0.06, blade, sword,
            (i % 2 ? 0.06 : -0.06), 0.35 + i * 0.3, 0, { glow: glow, rot: [0, 0, i % 2 ? 0.12 : -0.12] });
        }
      } else if (shape === 'trident') {
        MB.Models.box(scene, 'tridentShaft', 0.09, 1.15, 0.09, guard, sword, 0, 0.45, 0);
        MB.Models.box(scene, 'tridentBar', 0.62, 0.1, 0.1, guard, sword, 0, 0.98, 0);
        for (let i = -1; i <= 1; i += 1) {
          MB.Models.cone(scene, 'tridentProng' + i, 0.16, 0.62, blade, sword,
            i * 0.27, 1.25, 0, { glow: glow });
        }
      } else if (shape === 'curved') {
        MB.Models.box(scene, 'curveBlade1', 0.11, 0.48, 0.06, blade, sword, 0, 0.36, 0, { glow: glow });
        MB.Models.box(scene, 'curveBlade2', 0.1, 0.38, 0.06, blade, sword, 0.16, 0.68, 0, { glow: glow, rot: [0, 0, -0.55] });
      } else if (shape === 'crystal') {
        MB.Models.box(scene, 'crystalBlade', 0.13, 0.74, 0.07, blade, sword, 0, 0.5, 0, { glow: glow });
        MB.Models.cone(scene, 'crystalTip', 0.26, 0.34, blade, sword, 0, 0.94, 0, { glow: glow });
        MB.Models.box(scene, 'crystalShard', 0.08, 0.22, 0.08, '#f0e8ff', sword, 0.17, 0.5, 0, { glow: glow, rot: [0, 0, -0.5] });
      } else {
        MB.Models.box(scene, 'swordBlade', shape === 'wide' ? 0.16 : 0.1, 0.82, 0.055, blade, sword, 0, 0.5, 0, { glow: glow });
        if (shape === 'wide') {
          MB.Models.box(scene, 'swordFuller', 0.04, 0.6, 0.02, guard, sword, 0, 0.48, 0.04);
        }
      }
      state.swordItem = item || null;
    }

    buildSword(null);

    return {
      root: root,
      sword: sword,
      bow: bow,
      state: state,

      setSwordItem(item) {
        buildSword(item || null);
        sword.setEnabled(!state.bowVisible);
      },

      setBowVisible(value) {
        state.bowVisible = !!value;
        bow.setEnabled(state.bowVisible);
        sword.setEnabled(!state.bowVisible);
      },

      swing() { state.swingT = 0.26; },

      update(dt, moving, charge) {
        state.t += dt;
        if (state.swingT > 0) state.swingT = Math.max(0, state.swingT - dt);
        const bob = (moving ? Math.sin(state.t * 9) * 0.018 : Math.sin(state.t * 2) * 0.006);
        root.position.y = -0.45 + bob;
        root.position.x = 0.5 + Math.cos(state.t * 4.5) * 0.006;
        const k = state.swingT > 0 ? 1 - state.swingT / 0.26 : 0;
        if (state.swingT > 0) {
          root.rotation.z = -Math.sin(k * Math.PI) * 1.15;
          root.rotation.x = -Math.sin(k * Math.PI) * 0.35;
          root.position.z = 0.85 - Math.sin(k * Math.PI) * 0.26;
        } else {
          root.rotation.z = MB.Utils.lerp(root.rotation.z, 0, 0.25);
          root.rotation.x = MB.Utils.lerp(root.rotation.x, 0, 0.25);
          root.position.z = MB.Utils.lerp(root.position.z, 0.85, 0.25);
        }
        // Натяжение лука: рука уходит назад и чуть вверх.
        const draw = state.bowVisible ? (charge || 0) : 0;
        bow.position.z = 0.5 - draw * 0.22;
        bow.rotation.x = draw * 0.15;
        arm.scaling.z = 1 + draw * 0.2;
      }
    };
  },

  createAlly(scene, type) {
    const root = new BABYLON.TransformNode('ally_' + type, scene);
    const parts = { legs: [], arms: [], outline: { head: null, body: null, arms: [], legs: [] } };
    const isNolan = type === 'nolan';
    const skin = isNolan ? '#f7f7f7' : '#d6a276';
    const shirt = isNolan ? '#f1f1f1' : '#74777e';
    const pants = isNolan ? '#dedede' : '#3a3d45';
    const hair = isNolan ? '#f4f4f4' : '#d9c49a';
    const red = '#ff2b2b';
    const self = this;

    function outline(mesh, w, h, d) {
      return self.box(scene, mesh.name + '_outline', w, h, d, red, mesh, 0, 0, 0, { glow: red });
    }

    parts.body = this.box(scene, 'alBody', 0.9, 1.15, 0.5, shirt, root, 0, 1.55, 0);
    if (isNolan) parts.outline.body = outline(parts.body, 1.0, 1.25, 0.44);

    if (!isNolan) {
      this.box(scene, 'alHood', 1.0, 0.34, 0.58, '#5f626a', root, 0, 2.02, -0.07);
      this.box(scene, 'alHoodEdge', 0.58, 0.18, 0.08, '#8a8d94', root, 0, 1.96, 0.27);
      this.box(scene, 'alPocket', 0.62, 0.16, 0.05, '#5c5f66', root, 0, 1.2, 0.26);
    }

    parts.head = this.box(scene, 'alHead', 0.72, 0.72, 0.72, skin, root, 0, 2.5, 0);
    if (isNolan) parts.outline.head = outline(parts.head, 0.8, 0.8, 0.64);
    this.box(scene, 'alHair', 0.78, 0.16, 0.78, hair, parts.head, 0, 0.34, 0);
    this.box(scene, 'alEyeL', 0.1, 0.1, 0.04, '#1d2b4a', parts.head, -0.16, 0.03, 0.37);
    this.box(scene, 'alEyeR', 0.1, 0.1, 0.04, '#1d2b4a', parts.head, 0.16, 0.03, 0.37);

    if (isNolan) {
      this.box(scene, 'alGlassL', 0.2, 0.16, 0.04, '#111111', parts.head, -0.16, 0.03, 0.39);
      this.box(scene, 'alGlassR', 0.2, 0.16, 0.04, '#111111', parts.head, 0.16, 0.03, 0.39);
      this.box(scene, 'alMouth', 0.48, 0.16, 0.04, '#711f2b', parts.head, 0, -0.2, 0.37);
      this.box(scene, 'alSmileL', 0.1, 0.1, 0.035, '#711f2b', parts.head, -0.24, -0.14, 0.375, { rot: [0, 0, 0.55] });
      this.box(scene, 'alSmileR', 0.1, 0.1, 0.035, '#711f2b', parts.head, 0.24, -0.14, 0.375, { rot: [0, 0, -0.55] });
      parts.teeth = [
        this.box(scene, 'alTeethL', 0.14, 0.07, 0.03, '#ffffff', parts.head, -0.08, -0.18, 0.395),
        this.box(scene, 'alTeethR', 0.14, 0.07, 0.03, '#ffffff', parts.head, 0.08, -0.18, 0.395)
      ];
    } else {
      this.box(scene, 'alMouth', 0.26, 0.055, 0.035, '#6b3a2a', parts.head, 0, -0.21, 0.37);
    }

    for (let side = -1; side <= 1; side += 2) {
      const arm = this.box(scene, 'alArm' + side, 0.24, 1.0, 0.24, skin, root, side * 0.6, 1.55, 0);
      const leg = this.box(scene, 'alLeg' + side, 0.3, 1.0, 0.3, pants, root, side * 0.22, 0.5, 0);
      parts.arms.push(arm);
      parts.legs.push(leg);
      if (isNolan) {
        parts.outline.arms.push(outline(arm, 0.3, 1.06, 0.2));
        parts.outline.legs.push(outline(leg, 0.36, 1.06, 0.26));
      }
    }
    const weapon = this.box(scene, 'alSword', 0.1, 0.8, 0.08, '#d8f4ff',
      parts.arms[1], 0, 0.55, 0.08, { glow: '#9fe8ff' });
    return {
      root: root, parts: parts, height: 2.8, weapon: weapon,
      update(dt, s) {
        const sw = Math.sin(s.t * 8) * 0.45 * (s.moving ? 1 : 0);
        parts.legs[0].rotation.x = sw;
        parts.legs[1].rotation.x = -sw;
        parts.arms[0].rotation.x = -sw * 0.7;
        parts.arms[1].rotation.x = sw * 0.7;
        parts.head.rotation.y = Math.sin(s.t * 1.2) * 0.12;
      },
      setDowned(value) {
        root.rotation.z = value ? Math.PI / 2 : 0;
        root.position.y = value ? 0.2 : 0;
      }
    };
  },

  bossMakers: {},

  createBoss(scene, def) {
    const maker = this.bossMakers[def.id] || this.bossMakers.zombie_king;
    const model = maker.call(this, scene, def);
    model.root.name = 'boss_' + def.id;
    model.root.scaling.setAll(def.scale || 1);
    model.height = (model.height || 3) * (def.scale || 1);
    return model;
  },

};

// ---------- Модели боссов (создаются лениво, по одному на бой) ----------
MB.Models.bossMakers.zombie_king = function (scene) {
  const root = new BABYLON.TransformNode('b_zombie', scene);
  const p = { legs: [], arms: [] };
  const skin = '#6d9e52';
  const shirt = '#3f7a3a';
  const pants = '#2d3f6b';

  p.body = this.box(scene, 'zBody', 1.5, 1.7, 0.85, shirt, root, 0, 1.75, 0);
  p.head = this.box(scene, 'zHead', 1.05, 1.0, 1.0, skin, root, 0, 3.05, 0);
  this.box(scene, 'zEyeL', 0.18, 0.16, 0.06, '#000000', p.head, -0.24, 0.12, 0.52, { glow: '#ff3b3b' });
  this.box(scene, 'zEyeR', 0.18, 0.16, 0.06, '#000000', p.head, 0.24, 0.12, 0.52, { glow: '#ff3b3b' });
  this.box(scene, 'zMouth', 0.34, 0.1, 0.06, '#1b2417', p.head, 0, -0.24, 0.52);
  this.box(scene, 'zCrown', 1.12, 0.16, 1.12, '#ffd400', p.head, 0, 0.62, 0, { glow: '#8a5f10' });
  const self = this;
  [-0.34, 0, 0.34].forEach(function (x, i) {
    self.box(scene, 'zSpike' + i, 0.16, 0.34, 0.16, '#ffd400', p.head, x, 0.82, 0, { glow: '#ffe36a' });
  });

  p.arms.push(this.box(scene, 'zArmL', 0.4, 1.4, 0.4, skin, root, -1.0, 1.8, 0));
  p.arms.push(this.box(scene, 'zArmR', 0.4, 1.4, 0.4, skin, root, 1.0, 1.8, 0));
  p.legs.push(this.box(scene, 'zLegL', 0.5, 1.45, 0.5, pants, root, -0.4, 0.72, 0));
  p.legs.push(this.box(scene, 'zLegR', 0.5, 1.45, 0.5, pants, root, 0.4, 0.72, 0));

  return {
    root: root, parts: p, height: 3.9,
    update(dt, s) {
      const sw = Math.sin(s.t * 8) * 0.55 * (s.moving ? 1 : 0);
      p.legs[0].rotation.x = sw;
      p.legs[1].rotation.x = -sw;
      p.arms[0].rotation.x = -sw * 0.9;
      p.arms[1].rotation.x = sw * 0.9;
      p.head.rotation.y = Math.sin(s.t * 1.3) * 0.1;
      p.body.scaling.y = 1 + Math.sin(s.t * 3) * 0.01;
    }
  };
};

MB.Models.bossMakers.skeleton_king = function (scene) {
  const root = new BABYLON.TransformNode('b_skeleton', scene);
  const p = { legs: [], arms: [] };
  const bone = '#d8d2c0';
  const dark = '#8a8271';

  p.head = new BABYLON.TransformNode('skHead', scene);
  p.head.parent = root;
  p.head.position.set(0, 3.0, 0);
  this.box(scene, 'skSkull', 0.95, 0.85, 0.9, bone, p.head, 0, 0, 0);
  this.box(scene, 'skJaw', 0.7, 0.2, 0.6, dark, p.head, 0, -0.52, 0.08);
  this.box(scene, 'skEyeL', 0.2, 0.18, 0.06, '#000000', p.head, -0.24, 0.08, 0.46, { glow: '#ff3b3b' });
  this.box(scene, 'skEyeR', 0.2, 0.18, 0.06, '#000000', p.head, 0.24, 0.08, 0.46, { glow: '#ff3b3b' });
  this.box(scene, 'skCrown', 1.0, 0.15, 0.95, '#ffd400', p.head, 0, 0.52, 0, { glow: '#8a5f10' });

  this.box(scene, 'skSpine', 0.22, 1.5, 0.22, bone, root, 0, 2.1, 0);
  for (let i = 0; i < 3; i += 1) {
    this.box(scene, 'skRib' + i, 1.05, 0.16, 0.4, bone, root, 0, 2.55 - i * 0.32, 0);
  }
  this.box(scene, 'skPelvis', 0.9, 0.3, 0.5, dark, root, 0, 1.25, 0);

  p.arms.push(this.box(scene, 'skArmL', 0.2, 1.25, 0.2, bone, root, -0.62, 2.15, 0, { rot: [0, 0, 0.12] }));
  p.arms.push(this.box(scene, 'skArmR', 0.2, 1.25, 0.2, bone, root, 0.62, 2.15, 0, { rot: [0, 0, -0.12] }));
  p.legs.push(this.box(scene, 'skLegL', 0.24, 1.2, 0.24, bone, root, -0.28, 0.62, 0));
  p.legs.push(this.box(scene, 'skLegR', 0.24, 1.2, 0.24, bone, root, 0.28, 0.62, 0));

  const bow = this.box(scene, 'skBow', 0.1, 1.25, 0.1, '#7a5230', root, 0.8, 2.0, 0.28, { rot: [0, 0, 0.25] });
  p.bow = bow;

  return {
    root: root, parts: p, height: 3.6,
    update(dt, s) {
      const sw = Math.sin(s.t * 7) * 0.5 * (s.moving ? 1 : 0);
      p.legs[0].rotation.x = sw;
      p.legs[1].rotation.x = -sw;
      p.arms[1].rotation.x = -0.5 + sw * 0.5;
      p.head.rotation.y = Math.sin(s.t * 1.1) * 0.15;
    }
  };
};

MB.Models.bossMakers.mega_creeper = function (scene) {
  const root = new BABYLON.TransformNode('b_creeper', scene);
  const p = { legs: [] };
  const green = '#4caf50';
  const dark = '#2f7a34';

  p.body = this.box(scene, 'cBody', 1.9, 2.2, 1.3, green, root, 0, 1.65, 0);
  p.head = this.box(scene, 'cHead', 1.55, 1.5, 1.55, green, root, 0, 3.15, 0);
  this.box(scene, 'cEyeL', 0.34, 0.34, 0.06, '#0a0a0a', p.head, -0.34, 0.18, 0.8);
  this.box(scene, 'cEyeR', 0.34, 0.34, 0.06, '#0a0a0a', p.head, 0.34, 0.18, 0.8);
  this.box(scene, 'cMouth', 0.42, 0.72, 0.06, '#0a0a0a', p.head, 0, -0.32, 0.8);
  this.box(scene, 'cMouthL', 0.2, 0.34, 0.06, '#0a0a0a', p.head, -0.26, -0.55, 0.8);
  this.box(scene, 'cMouthR', 0.2, 0.34, 0.06, '#0a0a0a', p.head, 0.26, -0.55, 0.8);

  const legPositions = [[-0.65, 0.42], [0.65, 0.42], [-0.65, -0.42], [0.65, -0.42]];
  legPositions.forEach(function (pos, i) {
    p.legs.push(this.box(scene, 'cLeg' + i, 0.55, 1.0, 0.55, dark, root, pos[0], 0.5, pos[1]));
  }, this);

  const fuseMat = new BABYLON.StandardMaterial('creeperFuse', scene);
  fuseMat.emissiveColor = new BABYLON.Color3(1, 1, 1);
  fuseMat.diffuseColor = new BABYLON.Color3(0, 0, 0);
  fuseMat.specularColor = new BABYLON.Color3(0, 0, 0);
  fuseMat.alpha = 0;
  fuseMat.disableLighting = true;
  const fuse = this.box(scene, 'cFuse', 1.98, 2.28, 1.38, '#ffffff', root, 0, 1.65, 0);
  fuse.material = fuseMat;
  p.fuseMat = fuseMat;

  return {
    root: root, parts: p, height: 3.9,
    update(dt, s) {
      const sw = Math.sin(s.t * 9) * 0.4 * (s.moving ? 1 : 0);
      p.legs[0].rotation.x = sw;
      p.legs[1].rotation.x = -sw;
      p.legs[2].rotation.x = -sw;
      p.legs[3].rotation.x = sw;
      fuseMat.alpha = s.state === 'fuse' ? 0.18 + Math.abs(Math.sin(s.t * 18)) * 0.42 : 0;
      const k = s.state === 'fuse' ? 1 + Math.sin(s.t * 20) * 0.04 : 1;
      p.body.scaling.set(k, k, k);
      p.head.rotation.y = Math.sin(s.t * 0.9) * 0.08;
    }
  };
};

MB.Models.bossMakers.ravager = function (scene) {
  const root = new BABYLON.TransformNode('b_ravager', scene);
  const p = { legs: [] };
  const gray = '#6f7377';
  const dark = '#4d5155';

  p.body = this.box(scene, 'rBody', 2.9, 1.5, 1.45, gray, root, 0, 1.75, 0);
  p.head = this.box(scene, 'rHead', 1.45, 1.15, 1.35, gray, root, 0, 1.95, 2.0);
  this.box(scene, 'rJaw', 1.15, 0.35, 0.9, dark, p.head, 0, -0.6, 0.25);
  this.box(scene, 'rEyeL', 0.22, 0.2, 0.07, '#000000', p.head, -0.36, 0.18, 0.7, { glow: '#ff2b2b' });
  this.box(scene, 'rEyeR', 0.22, 0.2, 0.07, '#000000', p.head, 0.36, 0.18, 0.7, { glow: '#ff2b2b' });
  this.cone(scene, 'rHornL', 0.32, 1.1, '#d8d2c0', p.head, -0.5, 0.65, 0.1, { rot: [-0.3, 0, -0.35] });
  this.cone(scene, 'rHornR', 0.32, 1.1, '#d8d2c0', p.head, 0.5, 0.65, 0.1, { rot: [-0.3, 0, 0.35] });
  this.box(scene, 'rSaddle', 1.2, 0.22, 1.1, '#7a2c24', root, 0, 2.55, -0.2);

  const legs = [[-0.95, 1.0], [0.95, 1.0], [-0.95, -1.0], [0.95, -1.0]];
  legs.forEach(function (pos, i) {
    p.legs.push(this.box(scene, 'rLeg' + i, 0.6, 1.55, 0.6, dark, root, pos[0], 0.78, pos[1]));
  }, this);

  return {
    root: root, parts: p, height: 3.1,
    update(dt, s) {
      const sw = Math.sin(s.t * 10) * 0.5 * (s.moving ? 1 : 0);
      p.legs[0].rotation.x = sw;
      p.legs[1].rotation.x = -sw;
      p.legs[2].rotation.x = -sw;
      p.legs[3].rotation.x = sw;
      p.head.rotation.x = Math.sin(s.t * 6) * 0.05;
      p.body.scaling.y = 1 + Math.sin(s.t * 4) * 0.015;
    }
  };
};

MB.Models.bossMakers.spider_matriarch = function (scene) {
  const root = new BABYLON.TransformNode('b_spider', scene);
  const p = { legs: [] };
  const body = '#3b2b22';
  const dark = '#241b16';

  p.abdomen = this.box(scene, 'spAbd', 1.7, 1.15, 2.1, body, root, 0, 1.25, -0.6);
  p.chest = this.box(scene, 'spChest', 1.25, 1.05, 1.15, body, root, 0, 1.2, 0.9);
  p.head = this.box(scene, 'spHead', 0.95, 0.85, 0.95, body, root, 0, 1.25, 1.7);
  this.box(scene, 'spEye1', 0.14, 0.14, 0.06, '#000000', p.head, -0.22, 0.12, 0.48, { glow: '#ff3b3b' });
  this.box(scene, 'spEye2', 0.14, 0.14, 0.06, '#000000', p.head, 0.22, 0.12, 0.48, { glow: '#ff3b3b' });
  this.box(scene, 'spEye3', 0.1, 0.1, 0.06, '#000000', p.head, -0.1, 0.24, 0.48, { glow: '#ff6b6b' });
  this.box(scene, 'spEye4', 0.1, 0.1, 0.06, '#000000', p.head, 0.1, 0.24, 0.48, { glow: '#ff6b6b' });
  this.box(scene, 'spFangL', 0.12, 0.3, 0.12, '#d8d2c0', p.head, -0.18, -0.36, 0.4);
  this.box(scene, 'spFangR', 0.12, 0.3, 0.12, '#d8d2c0', p.head, 0.18, -0.36, 0.4);

  for (let i = 0; i < 8; i += 1) {
    const side = i < 4 ? 1 : -1;
    const idx = i % 4;
    const pivot = new BABYLON.TransformNode('spLegPivot' + i, scene);
    pivot.parent = root;
    pivot.position.set(side * 0.55, 1.3, 0.9 - idx * 0.5);
    pivot.rotation.y = side * (0.5 + idx * 0.35);
    const leg = this.box(scene, 'spLeg' + i, 0.14, 0.14, 2.0, dark, pivot, 0, 0, 0.9);
    leg.rotation.x = side * 0.25;
    p.legs.push(pivot);
  }

  return {
    root: root, parts: p, height: 2.3,
    update(dt, s) {
      for (let i = 0; i < p.legs.length; i += 1) {
        p.legs[i].rotation.x = Math.sin(s.t * 8 + i * 0.8) * 0.18 * (s.moving ? 1 : 0.3);
      }
      p.abdomen.rotation.x = Math.sin(s.t * 2.4) * 0.05;
      p.head.rotation.y = Math.sin(s.t * 1.4) * 0.12;
    }
  };
};

MB.Models.bossMakers.elder_guardian = function (scene) {
  const root = new BABYLON.TransformNode('b_guardian', scene);
  const p = {};
  const teal = '#2f8f8a';
  const dark = '#1f5f5c';

  p.body = this.box(scene, 'gBody', 2.6, 2.3, 2.6, teal, root, 0, 2.1, 0);
  p.eye = this.sphere(scene, 'gEye', 1.2, '#ffffff', root, 0, 2.1, 1.45, { glow: '#ff9f1c' });
  this.sphere(scene, 'gPupil', 0.55, '#1a0d00', root, 0, 2.1, 2.0);
  this.box(scene, 'gMouth', 1.2, 0.2, 0.15, dark, root, 0, 1.25, 1.5);
  this.cone(scene, 'gSpike1', 0.5, 1.1, dark, root, -1.35, 2.4, 0, { rot: [0, 0, 1.0] });
  this.cone(scene, 'gSpike2', 0.5, 1.1, dark, root, 1.35, 2.4, 0, { rot: [0, 0, -1.0] });
  this.cone(scene, 'gSpike3', 0.45, 0.9, dark, root, 0, 3.3, 0);
  this.cone(scene, 'gSpike4', 0.45, 0.9, dark, root, 0, 0.9, 0, { rot: [Math.PI, 0, 0] });
  this.box(scene, 'gFinL', 0.15, 1.0, 1.4, dark, root, -1.4, 2.0, -0.7);
  this.box(scene, 'gFinR', 0.15, 1.0, 1.4, dark, root, 1.4, 2.0, -0.7);
  this.box(scene, 'gFinT', 0.15, 0.9, 1.4, dark, root, 0, 3.35, -0.8);

  return {
    root: root, parts: p, height: 3.5,
    update(dt, s) {
      p.body.position.y = 2.1 + Math.sin(s.t * 1.6) * 0.18;
      p.eye.position.y = 2.1 + Math.sin(s.t * 1.6) * 0.18;
      p.eye.scaling.setAll(1 + Math.sin(s.t * 3) * 0.03);
      p.body.rotation.y = Math.sin(s.t * 0.8) * 0.06;
    }
  };
};

MB.Models.bossMakers.wither = function (scene) {
  const root = new BABYLON.TransformNode('b_wither', scene);
  const p = { heads: [] };
  const bone = '#3a3a3a';
  const dark = '#242424';

  function head(x, y, scale) {
    const node = new BABYLON.TransformNode('wHead', scene);
    node.parent = root;
    node.position.set(x, y, 0.3);
    node.scaling.setAll(scale);
    MB.Models.box(scene, 'wSkull', 1.15, 1.05, 1.1, bone, node, 0, 0, 0);
    MB.Models.box(scene, 'wEyeL', 0.2, 0.18, 0.07, '#000000', node, -0.26, 0.12, 0.57, { glow: '#ff3b3b' });
    MB.Models.box(scene, 'wEyeR', 0.2, 0.18, 0.07, '#000000', node, 0.26, 0.12, 0.57, { glow: '#ff3b3b' });
    MB.Models.box(scene, 'wBrow', 0.9, 0.16, 0.1, dark, node, 0, 0.42, 0.55);
    return node;
  }

  p.center = head(0, 3.15, 1.15);
  p.left = head(-1.05, 2.95, 0.9);
  p.right = head(1.05, 2.95, 0.9);
  p.heads.push(p.center, p.left, p.right);

  this.box(scene, 'wSpine', 0.3, 1.9, 0.3, dark, root, 0, 2.1, -0.1);
  for (let i = 0; i < 3; i += 1) {
    this.box(scene, 'wRib' + i, 1.7 - i * 0.15, 0.18, 0.9, bone, root, 0, 2.5 - i * 0.4, -0.1);
  }
  this.box(scene, 'wTail', 0.4, 0.35, 1.6, dark, root, 0, 1.55, -1.2);

  return {
    root: root, parts: p, height: 3.9,
    update(dt, s) {
      p.center.position.y = 3.15 + Math.sin(s.t * 1.8) * 0.12;
      p.left.position.y = 2.95 + Math.sin(s.t * 1.8 + 0.6) * 0.1;
      p.right.position.y = 2.95 + Math.sin(s.t * 1.8 - 0.6) * 0.1;
      p.left.rotation.y = 0.18 + Math.sin(s.t * 1.2) * 0.1;
      p.right.rotation.y = -0.18 - Math.sin(s.t * 1.2) * 0.1;
      p.center.rotation.y = Math.sin(s.t * 0.9) * 0.08;
    }
  };
};

MB.Models.bossMakers.ender_dragon = function (scene) {
  const root = new BABYLON.TransformNode('b_dragon', scene);
  const p = { wings: [] };
  const black = '#241b33';
  const dark = '#171020';

  p.body = this.box(scene, 'dBody', 3.2, 1.5, 1.7, black, root, 0, 1.2, 0);
  this.box(scene, 'dSpine', 0.5, 0.45, 2.2, dark, root, 0, 2.0, -0.2);

  const neck1 = this.box(scene, 'dNeck1', 1.0, 1.0, 1.4, black, root, 0, 1.6, 1.6);
  const neck2 = this.box(scene, 'dNeck2', 0.9, 0.9, 1.2, black, root, 0, 2.0, 2.4);
  p.head = this.box(scene, 'dHead', 1.5, 1.15, 1.6, black, root, 0, 2.35, 3.3);
  this.box(scene, 'dJaw', 1.15, 0.32, 1.25, dark, p.head, 0, -0.62, 0.28);
  this.box(scene, 'dEyeL', 0.24, 0.2, 0.08, '#000000', p.head, -0.38, 0.18, 0.82, { glow: '#b06cff' });
  this.box(scene, 'dEyeR', 0.24, 0.2, 0.08, '#000000', p.head, 0.38, 0.18, 0.82, { glow: '#b06cff' });
  this.cone(scene, 'dHornL', 0.3, 1.0, dark, p.head, -0.45, 0.7, -0.1, { rot: [-0.4, 0, -0.25] });
  this.cone(scene, 'dHornR', 0.3, 1.0, dark, p.head, 0.45, 0.7, -0.1, { rot: [-0.4, 0, 0.25] });

  for (let side = -1; side <= 1; side += 2) {
    const pivot = new BABYLON.TransformNode('dWing' + side, scene);
    pivot.parent = root;
    pivot.position.set(side * 1.4, 1.9, 0.1);
    pivot.rotation.z = side * -0.25;
    this.box(scene, 'dWingIn' + side, 2.4, 0.16, 1.5, dark, pivot, side * 1.1, 0.1, 0);
    this.box(scene, 'dWingOut' + side, 2.6, 0.12, 1.2, black, pivot, side * 3.0, 0.1, -0.2);
    p.wings.push({ node: pivot, side: side });
  }

  p.tail = [];
  for (let i = 0; i < 4; i += 1) {
    const t = this.box(scene, 'dTail' + i, 0.9 - i * 0.16, 0.7 - i * 0.12, 1.3, i % 2 ? dark : black, root, 0, 1.3 - i * 0.08, -1.6 - i * 1.1);
    p.tail.push(t);
  }

  return {
    root: root, parts: p, height: 3.6,
    update(dt, s) {
      const flap = Math.sin(s.t * 2.2) * 0.35;
      p.wings.forEach(function (w) {
        w.node.rotation.z = w.side * (-0.25 - flap);
      });
      p.head.position.y = 2.35 + Math.sin(s.t * 1.8) * 0.1;
      p.head.rotation.y = Math.sin(s.t * 0.8) * 0.08;
      for (let i = 0; i < p.tail.length; i += 1) {
        p.tail[i].position.x = Math.sin(s.t * 1.6 - i * 0.5) * 0.28;
      }
      p.body.scaling.y = 1 + Math.sin(s.t * 2.2) * 0.02;
    }
  };
};

MB.Models.bossMakers.warden = function (scene) {
  const root = new BABYLON.TransformNode('b_warden', scene);
  const p = {};
  const dark = '#16383a';
  const deep = '#0c2224';

  p.body = this.box(scene, 'wdBody', 1.8, 2.4, 1.25, dark, root, 0, 1.85, 0);
  p.head = this.box(scene, 'wdHead', 1.35, 1.2, 1.35, dark, root, 0, 3.35, 0);
  this.box(scene, 'wdEyeL', 0.16, 0.32, 0.08, '#000000', p.head, -0.28, 0.08, 0.7, { glow: '#4de8d0' });
  this.box(scene, 'wdEyeR', 0.16, 0.32, 0.08, '#000000', p.head, 0.28, 0.08, 0.7, { glow: '#4de8d0' });
  this.box(scene, 'wdMouth', 0.8, 0.14, 0.08, deep, p.head, 0, -0.34, 0.7);
  this.cone(scene, 'wdHornL', 0.3, 1.0, deep, p.head, -0.5, 0.62, 0, { rot: [0, 0, -0.3] });
  this.cone(scene, 'wdHornR', 0.3, 1.0, deep, p.head, 0.5, 0.62, 0, { rot: [0, 0, 0.3] });
  this.box(scene, 'wdEarL', 0.15, 0.55, 0.8, deep, p.head, -0.75, 0.2, -0.1);
  this.box(scene, 'wdEarR', 0.15, 0.55, 0.8, deep, p.head, 0.75, 0.2, -0.1);

  p.core = this.box(scene, 'wdCore', 0.7, 0.9, 0.25, '#000000', root, 0, 2.1, 0.68, { glow: '#2fbfae' });
  p.arms = [];
  p.arms.push(this.box(scene, 'wdArmL', 0.48, 2.2, 0.48, dark, root, -1.12, 1.95, 0));
  p.arms.push(this.box(scene, 'wdArmR', 0.48, 2.2, 0.48, dark, root, 1.12, 1.95, 0));
  p.legs = [];
  p.legs.push(this.box(scene, 'wdLegL', 0.62, 1.25, 0.62, deep, root, -0.45, 0.62, 0));
  p.legs.push(this.box(scene, 'wdLegR', 0.62, 1.25, 0.62, deep, root, 0.45, 0.62, 0));

  return {
    root: root, parts: p, height: 4.3,
    update(dt, s) {
      const sw = Math.sin(s.t * 6) * 0.35 * (s.moving ? 1 : 0);
      p.legs[0].rotation.x = sw;
      p.legs[1].rotation.x = -sw;
      p.arms[0].rotation.x = -sw * 0.5;
      p.arms[1].rotation.x = sw * 0.5;
      p.core.scaling.setAll(0.85 + Math.abs(Math.sin(s.t * 2.2)) * 0.3);
      p.head.rotation.y = Math.sin(s.t * 0.7) * 0.1;
      p.body.scaling.y = 1 + Math.sin(s.t * 1.6) * 0.015;
    }
  };
};

// ---------- Снаряды, кристаллы и мелкие объекты ----------
MB.Models.projectile = function (scene, kind, color) {
  let mesh;
  if (kind === 'arrow') {
    mesh = BABYLON.MeshBuilder.CreateBox('arrow', { width: 0.09, height: 0.09, depth: 0.85 }, scene);
    mesh.material = this.mat(scene, '#d8d2c0', '#ffffff');
    const tip = BABYLON.MeshBuilder.CreateBox('arrowTip', { width: 0.13, height: 0.13, depth: 0.18 }, scene);
    tip.parent = mesh;
    tip.position.z = 0.5;
    tip.material = this.glow(scene, '#9fe8ff');
    tip.isPickable = false;
  } else if (kind === 'bullet') {
    mesh = BABYLON.MeshBuilder.CreateBox('bullet', { width: 0.12, height: 0.12, depth: 0.55 }, scene);
    mesh.material = this.glow(scene, color || '#ffe36a');
  } else if (kind === 'fire') {
    mesh = BABYLON.MeshBuilder.CreateSphere('fire', { diameter: 0.9, segments: 8 }, scene);
    mesh.material = this.glow(scene, color || '#ff9a3c');
  } else if (kind === 'water') {
    mesh = BABYLON.MeshBuilder.CreateSphere('water', { diameter: 0.8, segments: 8 }, scene);
    mesh.material = this.glow(scene, color || '#6fd6ff');
  } else if (kind === 'mine') {
    mesh = BABYLON.MeshBuilder.CreateSphere('mine', { diameter: 0.7, segments: 8 }, scene);
    mesh.material = this.glow(scene, color || '#ffd400');
  } else if (kind === 'honey') {
    mesh = BABYLON.MeshBuilder.CreateSphere('honey', { diameter: 0.8, segments: 8 }, scene);
    mesh.material = this.glow(scene, color || '#ffd400');
  } else if (kind === 'lightning') {
    mesh = BABYLON.MeshBuilder.CreateBox('lightning', { width: 0.32, height: 0.32, depth: 1.6 }, scene);
    mesh.material = this.glow(scene, color || '#dfe8ff');
  } else if (kind === 'orb') {
    mesh = BABYLON.MeshBuilder.CreateSphere('orb', { diameter: 0.95, segments: 10 }, scene);
    mesh.material = this.glow(scene, color || '#b06cff');
  } else if (kind === 'coin') {
    mesh = BABYLON.MeshBuilder.CreateCylinder('coin', {
      diameter: 0.8, height: 0.12, tessellation: 16
    }, scene);
    mesh.rotation.x = Math.PI / 2;
    mesh.material = this.glow(scene, color || '#ffd400');
  } else if (kind === 'rock') {
    mesh = BABYLON.MeshBuilder.CreateBox('rock', { width: 1.0, height: 0.9, depth: 1.0 }, scene);
    mesh.material = this.mat(scene, '#6f7377', '#000000');
  } else {
    mesh = BABYLON.MeshBuilder.CreateBox('skull', { width: 0.7, height: 0.65, depth: 0.65 }, scene);
    mesh.material = this.mat(scene, '#3a3a3a', color || '#ff3b3b');
    const eye = BABYLON.MeshBuilder.CreateBox('skullEye', { width: 0.45, height: 0.14, depth: 0.05 }, scene);
    eye.parent = mesh;
    eye.position.set(0, 0.05, 0.34);
    eye.material = this.glow(scene, '#ff3b3b');
    eye.isPickable = false;
  }
  mesh.isPickable = false;
  return mesh;
};

MB.Models.crystal = function (scene) {
  const root = new BABYLON.TransformNode('crystal', scene);
  this.box(scene, 'crBase', 1.1, 0.35, 1.1, '#241f38', root, 0, 0.18, 0);
  this.box(scene, 'crCore', 0.55, 2.6, 0.55, '#b06cff', root, 0, 1.6, 0, { glow: '#8a3cff', rot: [0, 0.6, 0] });
  this.box(scene, 'crShard1', 0.3, 1.4, 0.3, '#d9b6ff', root, 0.5, 1.1, 0.2, { glow: '#b06cff', rot: [0.2, 0, 0.25] });
  this.box(scene, 'crShard2', 0.3, 1.2, 0.3, '#d9b6ff', root, -0.45, 1.0, -0.2, { glow: '#b06cff', rot: [-0.15, 0, -0.3] });
  return root;
};







// ============================================================================
// Новый ростер: десять исполинских боссов
// ============================================================================
MB.Models.bossMakers.fire_dragon = function (scene) {
  const root = new BABYLON.TransformNode('b_fire_dragon', scene);
  const p = { wings: [], tail: [], legs: [] };
  const body = '#b8461a';
  const belly = '#ff7a2a';
  const dark = '#4a1408';
  const glow = '#ffd400';

  p.body = this.box(scene, 'fdBody', 4.6, 2.2, 6.5, body, root, 0, 3.4, 0);
  this.box(scene, 'fdBelly', 3.6, 0.9, 5.8, '#ff8c2a', root, 0, 1.85, 0.6);
  this.box(scene, 'fdSpine', 0.7, 0.6, 5.8, dark, root, 0, 4.6, -0.2);
  for (let i = 0; i < 5; i += 1) {
    this.cone(scene, 'fdSpike' + i, 0.55, 1.2 - i * 0.12, dark, root, 0, 5.0, 1.8 - i * 1.2,
      { rot: [-0.25, 0, 0] });
  }
  this.box(scene, 'fdScale1', 3.8, 0.25, 1.0, '#c95516', root, 0, 3.0, 2.0);
  this.box(scene, 'fdScale2', 3.2, 0.22, 1.0, '#c95516', root, 0, 2.9, 0.0);
  this.box(scene, 'fdScale3', 2.6, 0.2, 0.9, '#c95516', root, 0, 2.9, -1.8);
  this.box(scene, 'fdNeck', 1.9, 1.7, 2.4, body, root, 0, 4.1, 2.0);
  p.head = this.box(scene, 'fdHead', 2.6, 1.9, 2.8, body, root, 0, 4.7, 3.9);
  this.box(scene, 'fdSnout', 1.7, 1.0, 1.7, body, p.head, 0, -0.2, 1.7);
  p.jaw = new BABYLON.TransformNode('fdJawPivot', scene);
  p.jaw.parent = p.head;
  p.jaw.position.set(0, -0.82, 1.1);
  this.box(scene, 'fdJaw', 1.5, 0.4, 1.5, dark, p.jaw, 0, 0, 0.55);
  for (let i = 0; i < 4; i += 1) {
    this.cone(scene, 'fdToothL' + i, 0.12, 0.28, '#f2f0e8', p.jaw,
      (i % 2 ? 0.45 : -0.45), 0.18, 0.25 + Math.floor(i / 2) * 0.45, { glow: '#ffffff' });
    this.cone(scene, 'fdToothU' + i, 0.12, 0.28, '#f2f0e8', p.head,
      (i % 2 ? 0.45 : -0.45), -0.62, 1.55 + Math.floor(i / 2) * 0.35,
      { glow: '#ffffff', rot: [Math.PI, 0, 0] });
  }
  this.box(scene, 'fdEyeL', 0.34, 0.22, 0.08, '#000000', p.head, -0.45, 0.05, 2.58, { glow: glow });
  this.box(scene, 'fdEyeR', 0.34, 0.22, 0.08, '#000000', p.head, 0.45, 0.05, 2.58, { glow: glow });
  // Светящаяся пасть: разгорается при дыхании огнём.
  p.maw = this.box(scene, 'fdThroat', 0.95, 0.9, 0.45, '#ffb15a', p.head, 0, -0.45, 1.15,
    { glow: '#ff7a1a' });
  this.box(scene, 'fdMawGlow', 1.2, 0.5, 1.2, '#ff7a1a', p.jaw, 0, 0.22, 0.3, { glow: glow });
  this.cone(scene, 'fdHornL', 0.4, 1.3, dark, p.head, -0.8, 0.95, 0.1, { rot: [-0.5, 0, -0.25] });
  this.cone(scene, 'fdHornR', 0.4, 1.3, dark, p.head, 0.8, 0.95, 0.1, { rot: [-0.5, 0, 0.25] });

  [[-1.6, 2.2], [1.6, 2.2], [-1.6, -1.9], [1.6, -1.9]].forEach(function (pos, i) {
    p.legs.push(MB.Models.box(scene, 'fdLeg' + i, 0.75, 1.8, 0.75, dark, root, pos[0], 0.9, pos[1]));
  });

  for (let side = -1; side <= 1; side += 2) {
    const pivot = new BABYLON.TransformNode('fdWing' + side, scene);
    pivot.parent = root;
    pivot.position.set(side * 2.1, 4.4, 0);
    pivot.rotation.z = side * -0.2;
    this.box(scene, 'fdWingIn' + side, 5.0, 3.0, 0.25, dark, pivot, side * 2.4, 0.8, -0.2);
    this.box(scene, 'fdWingOut' + side, 4.0, 2.2, 0.22, body, pivot, side * 5.9, 0.4, -0.35);
    this.cone(scene, 'fdWingTip' + side, 0.5, 1.6, dark, pivot, side * 8.0, 0.2, -0.45, { rot: [0, 0, side * -1.4] });
    p.wings.push({ node: pivot, side: side });
  }

  for (let i = 0; i < 5; i += 1) {
    p.tail.push(this.box(scene, 'fdTail' + i,
      1.7 - i * 0.26, 1.2 - i * 0.15, 2.2, i % 2 ? dark : body, root,
      0, 3.3 - i * 0.08, -4.6 - i * 2.0));
  }

  return {
    root: root, parts: p, height: 7,
    update(dt, s) {
      const flap = Math.sin(s.t * 2.4) * 0.4;
      p.wings.forEach(function (w) {
        w.node.rotation.z = w.side * (-0.2 - flap);
      });
      for (let i = 0; i < p.tail.length; i += 1) {
        p.tail[i].position.x = Math.sin(s.t * 1.8 - i * 0.6) * 0.4;
      }
      const sw = Math.sin(s.t * 6) * 0.35 * (s.moving ? 1 : 0);
      p.legs[0].rotation.x = sw;
      p.legs[1].rotation.x = -sw;
      p.legs[2].rotation.x = -sw;
      p.legs[3].rotation.x = sw;
      p.head.rotation.y = Math.sin(s.t * 0.9) * 0.08;
      p.head.position.y = 4.7 + Math.sin(s.t * 1.5) * 0.12;
      const open = s.anim === 'breath' && s.animDur > 0
        ? Math.sin(Math.min(1, 1 - s.animT / s.animDur) * Math.PI) : 0;
      p.jaw.rotation.x = open * 0.62;
      if (p.maw) p.maw.scaling.setAll(0.85 + open * 0.55);
    }
  };
};

MB.Models.bossMakers.stone_golem = function (scene) {
  const root = new BABYLON.TransformNode('b_golem', scene);
  const p = { legs: [], arms: [], staff: null };
  const stone = '#6f7377';
  const dark = '#4e5358';
  const glow = '#8a8d92';

  p.body = this.box(scene, 'goBody', 5.0, 5.0, 3.6, stone, root, 0, 6.0, 0);
  this.box(scene, 'goChest', 4.2, 1.4, 3.8, dark, root, 0, 7.0, 0.2);
  this.box(scene, 'goPlateL', 2.1, 2.0, 0.35, '#7a7f84', root, -1.4, 6.2, 1.85);
  this.box(scene, 'goPlateR', 2.1, 2.0, 0.35, '#7a7f84', root, 1.4, 6.2, 1.85);
  this.box(scene, 'goCrackL', 0.14, 1.6, 0.08, '#2f3438', root, -0.9, 5.8, 2.05, { rot: [0, 0, 0.25] });
  this.box(scene, 'goCrackR', 0.14, 1.2, 0.08, '#2f3438', root, 1.1, 6.4, 2.05, { rot: [0, 0, -0.3] });
  this.box(scene, 'goMossL', 0.7, 0.35, 0.3, '#3f6b3a', root, -1.8, 7.6, 1.8);
  this.box(scene, 'goMossR', 0.9, 0.3, 0.3, '#4b7a44', root, 1.6, 5.0, 1.85);
  this.box(scene, 'goRune', 0.7, 0.7, 0.12, '#9aa0a6', root, 0, 6.1, 2.1, { glow: glow });
  p.head = this.box(scene, 'goHead', 3.4, 3.0, 3.2, stone, root, 0, 9.8, 0, { rot: [0, 0.3, 0] });
  this.box(scene, 'goEyeL', 0.32, 0.26, 0.1, '#000000', p.head, -0.7, 0.2, 1.65, { glow: glow });
  this.box(scene, 'goEyeR', 0.32, 0.26, 0.1, '#000000', p.head, 0.7, 0.2, 1.65, { glow: glow });
  this.cone(scene, 'goHornL', 0.55, 1.6, dark, p.head, -1.1, 1.2, 0, { rot: [0, 0, -0.35] });
  this.cone(scene, 'goHornR', 0.55, 1.6, dark, p.head, 1.1, 1.2, 0, { rot: [0, 0, 0.35] });

  p.arms.push(this.box(scene, 'goArmL', 1.5, 4.6, 1.5, stone, root, -3.4, 6.0, 0));
  p.arms.push(this.box(scene, 'goArmR', 1.5, 4.6, 1.5, stone, root, 3.4, 6.0, 0));
  this.box(scene, 'goFistL', 1.8, 1.4, 1.8, dark, root, -3.4, 3.4, 0);
  this.box(scene, 'goFistR', 1.8, 1.4, 1.8, dark, root, 3.4, 3.4, 0);
  for (let i = -1; i <= 1; i += 1) {
    this.box(scene, 'goFingerL' + i, 0.3, 0.8, 0.3, stone, root, -3.4 + i * 0.45, 2.5, 0.35);
    this.box(scene, 'goFingerR' + i, 0.3, 0.8, 0.3, stone, root, 3.4 + i * 0.45, 2.5, 0.35);
  }
  p.legs.push(this.box(scene, 'goLegL', 1.7, 3.2, 1.7, dark, root, -1.4, 1.6, 0));
  p.legs.push(this.box(scene, 'goLegR', 1.7, 3.2, 1.7, dark, root, 1.4, 1.6, 0));

  const staff = new BABYLON.TransformNode('goStaff', scene);
  staff.parent = root;
  staff.position.set(3.4, 5.8, 0.6);
  staff.rotation.z = -0.06;
  this.box(scene, 'goStaffShaft', 0.45, 8.0, 0.45, '#4a3324', staff, 0, 0, 0);
  this.box(scene, 'goStaffRing', 1.3, 0.3, 1.3, dark, staff, 0, 3.2, 0);
  this.box(scene, 'goStaffCrystal', 1.4, 2.0, 1.4, '#9aa0a6', staff, 0, 4.4, 0, { glow: glow });
  this.cone(scene, 'goStaffHornL', 0.35, 1.2, dark, staff, -0.55, 0.3, 0, { rot: [0, 0, -0.5] });
  this.cone(scene, 'goStaffHornR', 0.35, 1.2, dark, staff, 0.55, 0.3, 0, { rot: [0, 0, 0.5] });
  p.staff = staff;

  return {
    root: root, parts: p, height: 11.4,
    update(dt, s) {
      const sw = Math.sin(s.t * 4) * 0.25 * (s.moving ? 1 : 0);
      p.legs[0].rotation.x = sw;
      p.legs[1].rotation.x = -sw;
      p.arms[0].rotation.x = -sw * 0.5;
      p.arms[1].rotation.x = sw * 0.5;
      if (s.anim === 'throw' && s.animDur > 0) {
        const k = Math.min(1, 1 - s.animT / s.animDur);
        const swing = k < 0.55 ? -(k / 0.55) * 1.45 : -1.45 + ((k - 0.55) / 0.45) * 2.6;
        p.arms[0].rotation.x = swing;
      }
      p.staff.rotation.z = -0.06 + Math.sin(s.t * 1.2) * 0.025;
      p.head.rotation.y = 0.3 + Math.sin(s.t * 0.7) * 0.1;
      p.body.scaling.y = 1 + Math.sin(s.t * 1.5) * 0.01;
    }
  };
};

MB.Models.bossMakers.giant_bee = function (scene) {
  const root = new BABYLON.TransformNode('b_bee', scene);
  const p = { wings: [], legs: [] };
  const yellow = '#f2b544';
  const dark = '#1a1a1a';
  const glow = '#ffe36a';

  p.body = this.box(scene, 'beeBody', 3.0, 2.2, 4.2, yellow, root, 0, 2.0, 0);
  this.box(scene, 'beeStripe1', 3.05, 2.25, 0.5, dark, root, 0, 2.0, -0.9);
  this.box(scene, 'beeStripe2', 3.05, 2.25, 0.5, dark, root, 0, 2.0, 0.4);
  p.head = this.box(scene, 'beeHead', 2.0, 1.8, 1.8, dark, root, 0, 2.2, 2.7);
  this.box(scene, 'beeEyeL', 0.35, 0.35, 0.12, '#000000', p.head, -0.55, 0.15, 0.95, { glow: glow });
  this.box(scene, 'beeEyeR', 0.35, 0.35, 0.12, '#000000', p.head, 0.55, 0.15, 0.95, { glow: glow });
  this.box(scene, 'beeAntL', 0.1, 0.9, 0.1, dark, p.head, -0.4, 0.9, 0.5, { rot: [-0.4, 0, -0.3] });
  this.box(scene, 'beeAntR', 0.1, 0.9, 0.1, dark, p.head, 0.4, 0.9, 0.5, { rot: [-0.4, 0, 0.3] });
  this.cone(scene, 'beeSting', 0.6, 1.6, glow, root, 0, 2.0, -2.9, { rot: [-Math.PI / 2, 0, 0], glow: glow });
  this.box(scene, 'beeHive', 1.9, 1.9, 1.9, '#7a5230', root, 0, 2.9, -1.2);

  for (let side = -1; side <= 1; side += 2) {
    const pivot = new BABYLON.TransformNode('beeWing' + side, scene);
    pivot.parent = root;
    pivot.position.set(side * 1.0, 3.5, 0.1);
    const wing = this.box(scene, 'beeWingMesh' + side, 3.2, 0.1, 1.8, '#d8f4ff', pivot, side * 1.7, 0, 0, { glow: '#8ef0ff' });
    wing.rotation.z = side * 0.15;
    p.wings.push({ node: pivot, side: side });
  }
  for (let i = 0; i < 6; i += 1) {
    const side = i < 3 ? -1 : 1;
    p.legs.push(this.box(scene, 'beeLeg' + i, 0.16, 1.2, 0.16, dark, root,
      side * 1.3, 1.0, 1.0 - (i % 3) * 1.0, { rot: [0, 0, side * 0.25] }));
  }

  return {
    root: root, parts: p, height: 4.6,
    update(dt, s) {
      const flap = Math.sin(s.t * 18) * 0.6;
      p.wings.forEach(function (w) {
        w.node.rotation.z = w.side * (0.15 + flap);
      });
      const sw = Math.sin(s.t * 8) * 0.3;
      for (let i = 0; i < p.legs.length; i += 1) {
        p.legs[i].rotation.x = sw * (i % 2 ? -1 : 1);
      }
      p.body.position.y = 2.0 + Math.sin(s.t * 3) * 0.15;
      p.head.position.y = 2.2 + Math.sin(s.t * 3) * 0.15;
    }
  };
};

MB.Models.bossMakers.necromancer = function (scene) {
  const root = new BABYLON.TransformNode('b_necro', scene);
  const p = { arms: [] };
  const robe = '#6a5236';
  const black = '#2a2230';
  const bone = '#f0ead8';
  const glow = '#4d8dff';

  this.cone(scene, 'ncRobe', 3.6, 4.4, robe, root, 0, 2.2, 0, { tessellation: 8 });
  this.box(scene, 'ncChest', 2.0, 2.2, 1.1, black, root, 0, 3.8, 0);
  p.head = this.box(scene, 'ncSkull', 1.5, 1.5, 1.4, bone, root, 0, 5.4, 0);
  this.box(scene, 'ncCheekL', 0.28, 0.3, 0.25, '#d8d2c0', p.head, -0.52, -0.2, 0.62);
  this.box(scene, 'ncCheekR', 0.28, 0.3, 0.25, '#d8d2c0', p.head, 0.52, -0.2, 0.62);
  this.box(scene, 'ncBrowL', 0.55, 0.16, 0.18, '#d8d2c0', p.head, -0.3, 0.42, 0.68);
  this.box(scene, 'ncBrowR', 0.55, 0.16, 0.18, '#d8d2c0', p.head, 0.3, 0.42, 0.68);
  this.box(scene, 'ncNose', 0.28, 0.38, 0.2, '#0a0a0a', p.head, 0, -0.05, 0.74);
  this.box(scene, 'ncEyeL', 0.32, 0.34, 0.06, '#0a0a0a', p.head, -0.32, 0.1, 0.73);
  this.box(scene, 'ncEyeR', 0.32, 0.34, 0.06, '#0a0a0a', p.head, 0.32, 0.1, 0.73);
  this.box(scene, 'ncPupilL', 0.12, 0.18, 0.05, '#000000', p.head, -0.32, 0.1, 0.78, { glow: glow });
  this.box(scene, 'ncPupilR', 0.12, 0.18, 0.05, '#000000', p.head, 0.32, 0.1, 0.78, { glow: glow });
  p.jaw = new BABYLON.TransformNode('ncJawPivot', scene);
  p.jaw.parent = p.head;
  p.jaw.position.set(0, -0.52, 0.2);
  this.box(scene, 'ncJaw', 1.05, 0.26, 0.78, '#d8d2c0', p.jaw, 0, 0, 0.28);
  for (let i = 0; i < 6; i += 1) {
    const x = -0.42 + i * 0.168;
    this.box(scene, 'ncToothU' + i, 0.11, 0.22, 0.08, '#fffdf2', p.head,
      x, -0.42, 0.72, { glow: '#ffffff' });
    this.box(scene, 'ncToothL' + i, 0.1, 0.18, 0.08, '#fffdf2', p.jaw,
      x, 0.16, 0.62, { glow: '#ffffff' });
  }
  this.box(scene, 'ncHood', 1.9, 0.5, 1.8, robe, root, 0, 6.2, 0);
  p.flame = this.sphere(scene, 'ncFlame', 0.8, '#000000', root, 0, 7.6, 0, { glow: glow });
  p.arms.push(this.box(scene, 'ncArmL', 0.45, 1.6, 0.45, black, root, -1.15, 3.9, 0.1));
  p.arms.push(this.box(scene, 'ncArmR', 0.45, 1.6, 0.45, black, root, 1.15, 3.9, 0.1));

  const scythe = new BABYLON.TransformNode('ncScythe', scene);
  scythe.parent = root;
  scythe.position.set(1.6, 0.2, 0.3);
  scythe.rotation.z = -0.2;
  this.box(scene, 'ncShaft', 0.18, 6.4, 0.18, '#5a4326', scythe, 0, 3.0, 0);
  this.box(scene, 'ncBlade1', 0.2, 0.7, 2.6, '#9aa4ad', scythe, 0, 6.25, 1.1, { rot: [0.5, 0, 0] });
  this.box(scene, 'ncBlade2', 0.2, 0.5, 1.7, glow, scythe, 0, 6.4, 2.4, { rot: [0.9, 0, 0], glow: glow });
  p.scythe = scythe;

  const orb = this.sphere(scene, 'ncOrb', 1.1, '#000000', root, -1.5, 4.4, 0.5, { glow: glow });
  const ring = BABYLON.MeshBuilder.CreateTorus('ncOrbRing', {
    diameter: 1.35, thickness: 0.09, tessellation: 20
  }, scene);
  ring.parent = root;
  ring.position.set(-1.5, 4.4, 0.5);
  ring.rotation.x = Math.PI / 2;
  ring.material = this.glow(scene, glow);
  ring.isPickable = false;
  p.orb = orb;

  return {
    root: root, parts: p, height: 6.4,
    update(dt, s) {
      p.head.rotation.y = Math.sin(s.t * 0.8) * 0.12;
      const jawOpen = s.anim === 'skulls' && s.animDur > 0
        ? Math.sin(Math.min(1, 1 - s.animT / s.animDur) * Math.PI) * 0.55 : 0;
      p.jaw.rotation.x = jawOpen;
      p.arms[0].rotation.x = Math.sin(s.t * 1.1) * 0.1;
      p.arms[1].rotation.x = -Math.sin(s.t * 1.1) * 0.1;
      p.scythe.rotation.z = -0.2 + Math.sin(s.t * 1.4) * 0.05;
      p.orb.position.y = 4.4 + Math.sin(s.t * 2) * 0.12;
      if (p.flame) p.flame.position.y = 7.6 + Math.sin(s.t * 3) * 0.18;
      ring.position.y = p.orb.position.y;
      ring.rotation.z += dt * 1.5;
    }
  };
};

MB.Models.bossMakers.zeus = function (scene) {
  const root = new BABYLON.TransformNode('b_zeus', scene);
  const p = { arms: [], legs: [], bolts: [] };
  const skin = '#e8c9a0';
  const white = '#f2f0e8';
  const gold = '#ffd400';
  const glow = '#dfe8ff';

  p.body = this.box(scene, 'zBody', 2.4, 3.0, 1.3, skin, root, 0, 4.0, 0);
  this.box(scene, 'zTunic', 2.6, 2.0, 1.4, white, root, 0, 4.2, 0);
  this.box(scene, 'zTunicTrim', 2.65, 0.18, 1.45, gold, root, 0, 3.3, 0);
  this.box(scene, 'zBelt', 2.55, 0.22, 1.4, '#8a5a10', root, 0, 3.15, 0);
  this.box(scene, 'zShorts', 2.5, 1.2, 1.4, white, root, 0, 2.7, 0);
  this.box(scene, 'zShortsTrim', 2.55, 0.25, 1.45, '#2f6fd8', root, 0, 2.15, 0);
  p.head = this.box(scene, 'zHead', 1.3, 1.4, 1.3, skin, root, 0, 6.0, 0);
  this.box(scene, 'zHair', 1.45, 0.5, 1.4, white, root, 0, 6.8, 0);
  this.box(scene, 'zBeard', 1.2, 1.0, 0.5, white, p.head, 0, -0.75, 0.45);
  this.box(scene, 'zEyeL', 0.18, 0.18, 0.06, '#ffffff', p.head, -0.28, 0.1, 0.68, { glow: '#ffffff' });
  this.box(scene, 'zEyeR', 0.18, 0.18, 0.06, '#ffffff', p.head, 0.28, 0.1, 0.68, { glow: '#ffffff' });

  for (let side = -1; side <= 1; side += 2) {
    const arm = this.box(scene, 'zArm' + side, 0.6, 2.4, 0.6, skin, root, side * 1.6, 4.2, 0);
    p.arms.push(arm);
    const ring = BABYLON.MeshBuilder.CreateTorus('zRing' + side, {
      diameter: 0.75, thickness: 0.12, tessellation: 16
    }, scene);
    ring.parent = root;
    ring.position.set(side * 1.6, 3.1, 0);
    ring.rotation.x = Math.PI / 2;
    ring.material = this.glow(scene, gold);
    ring.isPickable = false;
    p.legs.push(this.box(scene, 'zLeg' + side, 0.7, 2.2, 0.7, skin, root, side * 0.6, 1.4, 0));
    this.box(scene, 'zSandal' + side, 0.8, 0.22, 1.0, '#8a5a10', root, side * 0.6, 0.25, 0.15);
    const ankle = BABYLON.MeshBuilder.CreateTorus('zAnkle' + side, {
      diameter: 0.8, thickness: 0.1, tessellation: 16
    }, scene);
    ankle.parent = root;
    ankle.position.set(side * 0.6, 0.35, 0);
    ankle.rotation.x = Math.PI / 2;
    ankle.material = this.glow(scene, gold);
    ankle.isPickable = false;

    const bolt = new BABYLON.TransformNode('zBolt' + side, scene);
    bolt.parent = root;
    bolt.position.set(side * 2.1, 3.0, 0.4);
    this.box(scene, 'zBoltA' + side, 0.22, 1.0, 0.22, glow, bolt, 0, 0.3, 0, { glow: glow, rot: [0, 0, 0.4] });
    this.box(scene, 'zBoltB' + side, 0.22, 1.0, 0.22, glow, bolt, 0.18, -0.5, 0, { glow: glow, rot: [0, 0, -0.5] });
    this.box(scene, 'zBoltC' + side, 0.22, 0.8, 0.22, glow, bolt, -0.05, -1.2, 0, { glow: glow, rot: [0, 0, 0.45] });
    p.bolts.push(bolt);
  }

  return {
    root: root, parts: p, height: 7.6,
    update(dt, s) {
      const sw = Math.sin(s.t * 4) * 0.2 * (s.moving ? 1 : 0);
      p.legs[0].rotation.x = sw;
      p.legs[1].rotation.x = -sw;
      p.arms[0].rotation.x = -sw * 0.4;
      p.arms[1].rotation.x = sw * 0.4;
      p.bolts[0].rotation.z = Math.sin(s.t * 2) * 0.1;
      p.bolts[1].rotation.z = -Math.sin(s.t * 2) * 0.1;
      if (s.anim === 'bolt' && s.animDur > 0) {
        const k = Math.min(1, 1 - s.animT / s.animDur);
        const raise = Math.sin(k * Math.PI * 0.5);
        p.arms[0].rotation.x = -raise * 1.45;
        p.arms[1].rotation.x = -raise * 1.45;
        p.arms[0].position.y = 4.2 + raise * 0.8;
        p.arms[1].position.y = 4.2 + raise * 0.8;
        p.bolts[0].position.y = 3.0 + raise * 2.2;
        p.bolts[1].position.y = 3.0 + raise * 2.2;
      } else {
        p.arms[0].position.y = 4.2;
        p.arms[1].position.y = 4.2;
        p.bolts[0].position.y = 3.0;
        p.bolts[1].position.y = 3.0;
      }
      p.head.rotation.y = Math.sin(s.t * 0.8) * 0.1;
      p.body.scaling.y = 1 + Math.sin(s.t * 1.6) * 0.012;
    }
  };
};

MB.Models.bossMakers.void_panther = function (scene) {
  const root = new BABYLON.TransformNode('b_panther', scene);
  const p = { legs: [], tail: [] };
  const black = '#4a3e66';
  const dark = '#332a4a';
  const purple = '#b06cff';
  const bone = '#d8d2c0';

  p.front = this.box(scene, 'ptFront', 2.3, 1.8, 2.6, black, root, 0, 1.7, 1.4);
  p.rear = this.box(scene, 'ptRear', 2.0, 1.6, 2.0, dark, root, 0, 1.6, -1.6);
  this.box(scene, 'ptFluid', 1.7, 1.3, 1.5, purple, root, 0, 1.65, -0.15, { glow: purple });
  this.box(scene, 'ptGlowL', 0.14, 0.5, 3.0, purple, root, -1.2, 2.0, 0, { glow: purple });
  this.box(scene, 'ptGlowR', 0.14, 0.5, 3.0, purple, root, 1.2, 2.0, 0, { glow: purple });
  for (let i = 0; i < 4; i += 1) {
    this.box(scene, 'ptRib' + i, 2.0, 0.16, 0.35, bone, root, 0, 2.35 - i * 0.3, 0.1 + i * 0.15);
  }
  p.head = this.box(scene, 'ptHead', 2.0, 1.6, 2.0, black, root, 0, 2.1, 3.1);
  this.box(scene, 'ptSnout', 1.0, 0.8, 0.8, dark, p.head, 0, -0.1, 1.2);
  this.box(scene, 'ptEyeL', 0.24, 0.2, 0.08, '#000000', p.head, -0.5, 0.25, 0.98, { glow: purple });
  this.box(scene, 'ptEyeR', 0.24, 0.2, 0.08, '#000000', p.head, 0.5, 0.25, 0.98, { glow: purple });
  this.box(scene, 'ptTongue', 0.3, 0.08, 0.9, purple, p.head, 0, -0.55, 1.35, { glow: purple });
  this.cone(scene, 'ptEarL', 0.35, 0.8, black, p.head, -0.6, 0.95, 0, { rot: [0, 0, -0.2] });
  this.cone(scene, 'ptEarR', 0.35, 0.8, black, p.head, 0.6, 0.95, 0, { rot: [0, 0, 0.2] });
  this.cone(scene, 'ptFangL', 0.16, 0.55, bone, p.head, -0.3, -0.5, 1.2, { rot: [Math.PI, 0, 0] });
  this.cone(scene, 'ptFangR', 0.16, 0.55, bone, p.head, 0.3, -0.5, 1.2, { rot: [Math.PI, 0, 0] });

  const legs = [[-1.1, 2.0], [1.1, 2.0], [-1.0, -2.0], [1.0, -2.0]];
  legs.forEach(function (pos, i) {
    p.legs.push(MB.Models.box(scene, 'ptLeg' + i, 0.5, 2.0, 0.5, dark, root, pos[0], 0.9, pos[1]));
    MB.Models.box(scene, 'ptClaw' + i, 0.55, 0.2, 0.6, purple, root,
      pos[0], 0.1, pos[1] + 0.4, { glow: purple });
  });
  for (let i = 0; i < 5; i += 1) {
    this.cone(scene, 'ptSpike' + i, 0.35, 0.9, purple, root, 0, 2.8, 1.8 - i * 0.7, { rot: [-0.4, 0, 0], glow: purple });
  }
  for (let i = 0; i < 4; i += 1) {
    const t = this.box(scene, 'ptTail' + i, 0.35 - i * 0.05, 0.35 - i * 0.05, 1.1, i % 2 ? purple : black, root,
      0, 1.8 - i * 0.1, -3.0 - i * 1.0, { glow: i % 2 ? purple : null });
    p.tail.push(t);
    if (i < 3) {
      this.box(scene, 'ptTailBone' + i, 0.55, 0.16, 0.16, bone, root, 0, 2.05 - i * 0.12, -3.0 - i * 1.0);
    }
  }

  return {
    root: root, parts: p, height: 4.2,
    update(dt, s) {
      const sw = Math.sin(s.t * 8) * 0.5 * (s.moving ? 1 : 0);
      p.legs[0].rotation.x = sw;
      p.legs[1].rotation.x = -sw;
      p.legs[2].rotation.x = -sw;
      p.legs[3].rotation.x = sw;
      p.head.rotation.y = Math.sin(s.t * 1.2) * 0.12;
      for (let i = 0; i < p.tail.length; i += 1) {
        p.tail[i].position.x = Math.sin(s.t * 2.4 - i * 0.7) * 0.45;
      }
      p.front.scaling.y = 1 + Math.sin(s.t * 3) * 0.015;
      if (s.anim === 'claw' && s.animDur > 0) {
        const k = Math.min(1, 1 - s.animT / s.animDur);
        const swipe = Math.sin(k * Math.PI);
        p.legs[0].rotation.x = -swipe * 1.8;
        p.legs[1].rotation.x = -swipe * 1.5;
        p.front.position.y = 1.7 - swipe * 0.25;
        p.head.rotation.x = -swipe * 0.35;
        p.head.rotation.y = swipe * 0.25;
      } else if (s.anim === 'pounce' && s.animDur > 0) {
        const k = Math.min(1, 1 - s.animT / s.animDur);
        const crouch = Math.sin(k * Math.PI);
        p.front.position.y = 1.7 - crouch * 0.45;
        p.rear.position.y = 1.6 + crouch * 0.35;
        p.legs[0].rotation.x = -crouch * 0.9;
        p.legs[1].rotation.x = -crouch * 0.9;
        p.legs[2].rotation.x = crouch * 0.9;
        p.legs[3].rotation.x = crouch * 0.9;
      } else {
        p.front.position.y = 1.7;
        p.rear.position.y = 1.6;
      }
    }
  };
};

MB.Models.bossMakers.ancient_ent = function (scene) {
  const root = new BABYLON.TransformNode('b_ent', scene);
  const p = { branches: [] };
  const bark = '#6a5636';
  const dark = '#4a3a22';
  const leaf = '#3f8f3a';
  const mold = '#7aff9a';
  const resin = '#b06cff';

  p.trunk = this.box(scene, 'entTrunk', 3.8, 12, 3.8, bark, root, 0, 6, 0);
  this.box(scene, 'entBark1', 4.0, 0.8, 4.0, dark, root, 0, 3.0, 0);
  this.box(scene, 'entBark2', 4.0, 0.6, 4.0, dark, root, 0, 7.5, 0);
  p.head = this.box(scene, 'entHead', 3.0, 2.6, 2.6, bark, root, 0, 11.6, 0.3);
  this.box(scene, 'entEyeL', 0.3, 0.24, 0.1, '#000000', p.head, -0.7, 0.2, 1.35, { glow: mold });
  this.box(scene, 'entEyeR', 0.3, 0.24, 0.1, '#000000', p.head, 0.7, 0.2, 1.35, { glow: mold });
  this.box(scene, 'entBrowL', 1.1, 0.22, 0.3, mold, p.head, -0.65, 0.6, 1.25, { glow: mold, rot: [0, 0, -0.2] });
  this.box(scene, 'entBrowR', 1.1, 0.22, 0.3, mold, p.head, 0.65, 0.6, 1.25, { glow: mold, rot: [0, 0, 0.2] });
  p.mouth = this.box(scene, 'entMouth', 1.15, 0.36, 0.18, '#172417', p.head, 0, -0.72, 1.36);
  this.box(scene, 'entLipTop', 1.35, 0.14, 0.24, dark, p.head, 0, -0.5, 1.3);
  this.box(scene, 'entToothL', 0.18, 0.38, 0.12, '#d8d2c0', p.head, -0.42, -0.72, 1.44);
  this.box(scene, 'entToothR', 0.18, 0.38, 0.12, '#d8d2c0', p.head, 0.42, -0.72, 1.44);
  p.beard = this.box(scene, 'entBeard', 2.0, 1.8, 0.55, mold, p.head, 0, -1.35, 1.2, { glow: mold });
  this.box(scene, 'entBeardL', 0.55, 1.25, 0.4, '#4fbf58', p.head, -0.85, -1.05, 1.32, { glow: mold, rot: [0, 0, -0.2] });
  this.box(scene, 'entBeardR', 0.55, 1.25, 0.4, '#4fbf58', p.head, 0.85, -1.05, 1.32, { glow: mold, rot: [0, 0, 0.2] });
  this.box(scene, 'entBeardTip', 1.2, 0.5, 0.35, '#2f8f3a', p.head, 0, -2.35, 1.22, { glow: mold });
  for (let i = 0; i < 4; i += 1) {
    this.box(scene, 'entMush' + i, 0.9, 0.5, 0.9, i % 2 ? '#7a4a8a' : '#d8d2c0', root,
      (i % 2 ? 1.6 : -1.6), 4.0 + i * 1.4, 1.6);
  }

  const branchL = new BABYLON.TransformNode('entBranchL', scene);
  branchL.parent = root;
  branchL.position.set(-2.4, 8.5, 0);
  branchL.rotation.z = 0.5;
  this.box(scene, 'entBranchL1', 0.9, 5.0, 0.9, bark, branchL, 0, -1.0, 0);
  this.box(scene, 'entBranchL2', 0.7, 2.0, 0.7, dark, branchL, -0.7, -3.0, 0, { rot: [0, 0, -0.6] });
  p.branches.push(branchL);
  const branchR = new BABYLON.TransformNode('entBranchR', scene);
  branchR.parent = root;
  branchR.position.set(2.4, 8.2, 0.2);
  branchR.rotation.z = -0.45;
  this.box(scene, 'entBranchR1', 1.0, 5.2, 1.0, bark, branchR, 0, -1.0, 0);
  this.box(scene, 'entHand', 1.5, 1.2, 1.5, bark, branchR, 0.2, -3.6, 0.3);
  this.box(scene, 'entResin', 0.9, 0.6, 0.9, resin, branchR, 0.2, -3.3, 0.9, { glow: resin });
  p.branches.push(branchR);

  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    this.box(scene, 'entRoot' + i, 0.8, 1.6, 0.8, dark, root,
      Math.cos(a) * 1.7, 0.6, Math.sin(a) * 1.7, { rot: [0, a, 0.4] });
  }
  this.box(scene, 'entCrown1', 5.0, 1.4, 5.0, leaf, root, 0, 13.2, 0);
  this.box(scene, 'entCrown2', 3.4, 1.2, 3.4, leaf, root, 0, 14.2, 0);

  return {
    root: root, parts: p, height: 14,
    update(dt, s) {
      p.branches[0].rotation.z = 0.5 + Math.sin(s.t * 0.8) * 0.06;
      p.branches[1].rotation.z = -0.45 - Math.sin(s.t * 0.8) * 0.06;
      p.branches[0].rotation.x = 0;
      p.branches[1].rotation.x = 0;
      p.branches[0].scaling.y = 1;
      p.branches[1].scaling.y = 1;
      if (s.anim === 'orbs' && s.animDur > 0) {
        const k = Math.min(1, 1 - s.animT / s.animDur);
        const wind = Math.sin(Math.min(1, k / 0.6) * Math.PI * 0.5);
        p.branches[1].rotation.z = -0.45 - wind * 0.85;
        p.branches[1].rotation.x = wind * 0.55;
        p.branches[1].scaling.y = 1 + wind * 0.18;
      } else if (s.anim === 'roots' && s.animDur > 0) {
        const k = Math.min(1, 1 - s.animT / s.animDur);
        const reach = Math.sin(k * Math.PI);
        p.branches[0].rotation.z = 0.5 + reach * 0.9;
        p.branches[0].rotation.x = reach * 0.65;
        p.branches[0].scaling.y = 1 + reach * 0.7;
      }
      p.head.rotation.y = Math.sin(s.t * 0.5) * 0.08;
      p.trunk.scaling.x = 1 + Math.sin(s.t * 1.2) * 0.01;
    }
  };
};

MB.Models.bossMakers.leviathan = function (scene) {
  const root = new BABYLON.TransformNode('b_leviathan', scene);
  const p = { heads: [], necks: [], fins: [] };
  const blue = '#1d4ed8';
  const deep = '#0b1f4a';
  const cyan = '#4dc9ff';
  const fin = '#2a8ca8';
  const bone = '#d8e8ff';
  const dark = '#071226';

  // --- Шея и голова, поднимающиеся из воды ---
  const neck = new BABYLON.TransformNode('lvNeck', scene);
  neck.parent = root;
  neck.position.set(0, 0.2, 0);
  for (let i = 0; i < 6; i += 1) {
    const w = 3.4 - i * 0.22;
    MB.Models.box(scene, 'lvNeckSeg' + i, w, 2.4, w, blue, neck,
      0, 1.2 + i * 2.15, i * 0.16 - 0.4);
    MB.Models.box(scene, 'lvNeckGlow' + i, w * 0.28, 1.8, 0.22, cyan, neck,
      0, 1.2 + i * 2.15, i * 0.16 - 0.4 + w * 0.52, { glow: cyan });
  }
  const head = new BABYLON.TransformNode('lvHead', scene);
  head.parent = neck;
  head.position.set(0, 12.6, 0.75);
  MB.Models.box(scene, 'lvHeadBox', 4.2, 3.2, 5.0, blue, head, 0, 0, 0);
  MB.Models.box(scene, 'lvSnout', 2.9, 1.4, 2.5, deep, head, 0, -0.35, 2.8);
  MB.Models.box(scene, 'lvJaw', 3.1, 0.6, 2.8, dark, head, 0, -1.6, 1.55);
  MB.Models.box(scene, 'lvBrow', 3.4, 0.35, 0.5, deep, head, 0, 0.85, 2.25);
  MB.Models.box(scene, 'lvEyeL', 0.58, 0.36, 0.14, '#000000', head, -0.95, 0.48, 2.5, { glow: cyan });
  MB.Models.box(scene, 'lvEyeR', 0.58, 0.36, 0.14, '#000000', head, 0.95, 0.48, 2.5, { glow: cyan });
  for (let f = -1; f <= 1; f += 2) {
    MB.Models.cone(scene, 'lvHorn' + f, 0.6, 2.4, bone, head,
      f * 1.35, 1.6, -0.4, { rot: [-0.35, 0, f * 0.3] });
    MB.Models.box(scene, 'lvHeadFin' + f, 0.28, 1.8, 1.6, fin, head,
      f * 2.3, 0.1, -1.1, { rot: [0, 0, f * 0.4] });
    MB.Models.cone(scene, 'lvFang' + f, 0.24, 1.0, bone, head,
      f * 0.8, -1.9, 2.1, { rot: [Math.PI, 0, 0] });
  }
  MB.Models.cone(scene, 'lvTeeth', 1.4, 1.0, bone, head, 0, -1.95, 2.35, { rot: [Math.PI, 0, 0] });
  p.necks.push(neck);
  p.heads.push(head);

  // Щупалец нет: из воды поднимается только длинная шея с головой.

  return {
    root: root, parts: p, height: 17,
    update(dt, s) {
      const bite = s.anim === 'bite' && s.animDur > 0
        ? Math.sin(Math.min(1, 1 - s.animT / s.animDur) * Math.PI) : 0;
      const sway = Math.sin(s.t * 1.35) * 0.08;
      neck.rotation.z = sway;
      neck.rotation.x = -bite * 0.55;
      head.rotation.y = Math.sin(s.t * 0.9) * 0.14;
      head.rotation.x = -bite * 0.75;
      head.position.y = 12.6 + Math.sin(s.t * 1.7) * 0.18 - bite * 0.5;
    }
  };
};

MB.Models.bossMakers.contract_keeper = function (scene) {
  const root = new BABYLON.TransformNode('b_keeper', scene);
  const p = { arms: [], legs: [], shards: [], eyes: [] };
  const suit = '#c9a227';
  const dark = '#2a1e08';
  const gold = '#ffd400';
  const ink = '#14100a';

  p.body = this.box(scene, 'ckBody', 3.2, 4.0, 2.2, suit, root, 0, 4.6, 0);
  this.box(scene, 'ckShirt', 1.8, 2.2, 0.3, '#f2e6c8', p.body, 0, 0.4, 1.15);
  this.box(scene, 'ckTie', 0.35, 1.6, 0.12, ink, p.body, 0, 0.3, 1.32);
  p.core = this.box(scene, 'ckSafe', 1.5, 1.5, 0.5, gold, p.body, 0, 0.2, 1.25,
    { glow: '#8a5f10' });
  this.box(scene, 'ckSafeRing', 1.15, 1.15, 0.2, ink, p.core, 0, 0, 0.28);
  this.box(scene, 'ckHandle', 0.18, 0.18, 0.2, gold, p.core, 0.45, 0, 0.4);

  p.head = this.box(scene, 'ckHead', 1.8, 1.6, 1.6, suit, root, 0, 7.2, 0);
  this.box(scene, 'ckHair', 1.85, 0.4, 1.7, dark, p.head, 0, 0.75, 0);
  p.eyes.push(this.box(scene, 'ckEyeL', 0.34, 0.34, 0.1, gold,
    p.head, -0.38, 0.1, 0.82, { glow: gold }));
  p.eyes.push(this.box(scene, 'ckEyeR', 0.34, 0.34, 0.1, gold,
    p.head, 0.38, 0.1, 0.82, { glow: gold }));
  this.box(scene, 'ckMouth', 0.5, 0.08, 0.05, ink, p.head, 0, -0.35, 0.82);

  for (let i = -2; i <= 2; i += 1) {
    this.cone(scene, 'ckCrown' + i, 0.26, 0.9 + Math.abs(i) * 0.15, gold, p.head,
      i * 0.38, 1.05, -0.1, { glow: gold, rot: [0, 0, i * 0.12] });
  }

  const armL = this.box(scene, 'ckArmL', 0.7, 3.0, 0.7, suit, root, -1.95, 5.2, 0);
  armL.setPivotPoint(new BABYLON.Vector3(0, 1.4, 0));
  const armR = this.box(scene, 'ckArmR', 0.7, 3.0, 0.7, suit, root, 1.95, 5.2, 0);
  armR.setPivotPoint(new BABYLON.Vector3(0, 1.4, 0));
  this.box(scene, 'ckHandL', 0.55, 0.55, 0.55, gold, armL, 0, -1.55, 0.1,
    { glow: '#8a5f10' });
  this.box(scene, 'ckHandR', 0.55, 0.55, 0.55, gold, armR, 0, -1.55, 0.1,
    { glow: '#8a5f10' });
  p.arms.push(armL, armR);

  p.legs.push(this.box(scene, 'ckLegL', 0.8, 2.4, 0.8, dark, root, -0.7, 1.3, 0));
  p.legs.push(this.box(scene, 'ckLegR', 0.8, 2.4, 0.8, dark, root, 0.7, 1.3, 0));

  // Парящие золотые монеты вокруг хранителя.
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2;
    const coin = this.box(scene, 'ckCoin' + i, 0.55, 0.55, 0.08, gold, root,
      Math.sin(angle) * 3.2, 4.8 + Math.sin(i * 1.7) * 1.2, Math.cos(angle) * 2.6,
      { glow: gold });
    p.shards.push({ mesh: coin, angle: angle, y: coin.position.y });
  }

  return {
    root: root,
    parts: p,
    height: 8.6,
    update(dt, s) {
      p.head.rotation.y = Math.sin(s.t * 0.6) * 0.14;
      p.head.rotation.x = Math.sin(s.t * 0.45) * 0.05;
      p.core.rotation.z = Math.sin(s.t * 1.2) * 0.08;
      p.shards.forEach(function (coin, index) {
        coin.angle += dt * 0.5;
        coin.mesh.position.x = Math.sin(coin.angle) * 3.2;
        coin.mesh.position.z = Math.cos(coin.angle) * 2.6;
        coin.mesh.position.y = coin.y + Math.sin(s.t * 1.4 + index) * 0.25;
        coin.mesh.rotation.y += dt * 2.2;
      });
      if (s && s.animDur > 0) {
        const k = Math.max(0, Math.min(1, 1 - s.animT / s.animDur));
        const swing = Math.sin(k * Math.PI);
        p.arms[0].rotation.x = -swing * 0.9;
        p.arms[1].rotation.x = swing * 0.9;
      }
    }
  };
};

MB.Models.bossMakers.ice_knight = function (scene) {
  const root = new BABYLON.TransformNode('b_frozen_giant', scene);
  const p = { arms: [], legs: [], boots: [] };
  const iceBody = '#8fd8ff';
  const snow = '#eef7ff';
  const deepIce = '#2a6fb0';
  const core = '#bff0ff';

  // Полупрозрачное ледяное тело с морозным ядром.
  p.body = this.box(scene, 'fgBody', 3.4, 4.6, 1.9, iceBody, root, 0, 4.9, 0,
    { alpha: 0.86, glow: '#2a5f8a' });
  this.box(scene, 'fgChest', 3.5, 1.3, 2.0, snow, root, 0, 6.2, 0, { alpha: 0.92 });
  this.box(scene, 'fgCore', 1.1, 1.1, 0.3, core, root, 0, 5.0, 1.0, { glow: core });
  this.box(scene, 'fgBelt', 3.5, 0.4, 2.0, deepIce, root, 0, 2.9, 0);

  // Снежные наплечники.
  for (let side = -1; side <= 1; side += 2) {
    this.box(scene, 'fgPad' + side, 1.7, 0.9, 1.7, snow, root, side * 2.1, 6.6, 0, { alpha: 0.95 });
  }

  p.head = this.box(scene, 'fgHead', 2.2, 2.2, 2.2, iceBody, root, 0, 8.0, 0, { alpha: 0.9 });
  this.box(scene, 'fgJaw', 1.8, 0.7, 1.9, snow, p.head, 0, -0.7, 0.15);
  this.box(scene, 'fgEyeL', 0.3, 0.18, 0.1, '#000000', p.head, -0.45, 0.15, 1.12, { glow: core });
  this.box(scene, 'fgEyeR', 0.3, 0.18, 0.1, '#000000', p.head, 0.45, 0.15, 1.12, { glow: core });
  this.box(scene, 'fgBrow', 1.9, 0.2, 0.2, snow, p.head, 0, 0.62, 1.05);

  // Ледяная корона.
  this.box(scene, 'fgCrownBase', 2.3, 0.3, 2.3, core, p.head, 0, 1.12, 0, { glow: core });
  for (let i = -2; i <= 2; i += 1) {
    this.cone(scene, 'fgCrown' + i, 0.3, 0.9 + (2 - Math.abs(i)) * 0.35, core, p.head,
      i * 0.48, 1.6, 0, { glow: core });
  }

  for (let side = -1; side <= 1; side += 2) {
    p.arms.push(this.box(scene, 'fgArm' + side, 0.8, 3.0, 0.8, iceBody, root,
      side * 2.1, 4.9, 0, { alpha: 0.88 }));
    this.box(scene, 'fgFist' + side, 1.1, 1.1, 1.1, snow, root, side * 2.1, 3.3, 0);
    p.legs.push(this.box(scene, 'fgLeg' + side, 0.95, 2.8, 0.95, deepIce, root,
      side * 0.8, 1.5, 0));
    this.box(scene, 'fgKnee' + side, 1.0, 0.8, 1.0, iceBody, root, side * 0.8, 2.9, 0.1,
      { alpha: 0.9 });
    p.boots.push(this.box(scene, 'fgBoot' + side, 1.05, 0.8, 1.4, snow, root,
      side * 0.8, 0.4, 0.12));
  }

  // Двуручный ледяной клинок.
  const sword = new BABYLON.TransformNode('fgSword', scene);
  sword.parent = root;
  sword.position.set(2.3, 4.2, 1.0);
  sword.rotation.z = 0.08;
  this.box(scene, 'fgGrip', 0.4, 1.7, 0.4, '#1d3550', sword, 0, 0, 0);
  this.box(scene, 'fgGuard', 2.0, 0.35, 0.5, snow, sword, 0, 0.9, 0);
  this.box(scene, 'fgBlade', 1.1, 5.0, 0.26, core, sword, 0, 3.4, 0, { glow: core });
  this.cone(scene, 'fgTip', 1.1, 1.3, core, sword, 0, 6.4, 0, { glow: core });
  p.sword = sword;

  return {
    root: root, parts: p, height: 9.4,
    update(dt, s) {
      const sw = Math.sin(s.t * 3.5) * 0.2 * (s.moving ? 1 : 0);
      p.legs[0].rotation.x = sw;
      p.legs[1].rotation.x = -sw;
      p.arms[0].rotation.x = -sw * 0.4;
      p.arms[1].rotation.x = sw * 0.4;
      p.head.rotation.y = Math.sin(s.t * 0.6) * 0.08;
      p.sword.rotation.z = 0.08 + Math.sin(s.t * 1.2) * 0.03;
      p.sword.rotation.x = 0;
      p.sword.position.y = 4.2;
      if (s.anim === 'storm' && s.animDur > 0) {
        const k = Math.min(1, 1 - s.animT / s.animDur);
        const stab = Math.sin(Math.min(1, k / 0.55) * Math.PI / 2);
        p.sword.position.y = 4.2 - stab * 1.4;
        p.sword.rotation.x = stab * 1.35;
        p.sword.rotation.z = 0.08 + stab * 0.16;
      }
      p.body.scaling.y = 1 + Math.sin(s.t * 1.4) * 0.01;
      p.legs[1].position.y = 1.4;
      p.legs[1].rotation.x = 0;
      p.boots[1].position.y = 0.4;
      p.boots[1].rotation.x = 0;
      if (s.anim === 'stomp' && s.animDur > 0) {
        const k = Math.min(1, 1 - s.animT / s.animDur);
        const lift = k < 0.55 ? k / 0.55 : Math.max(0, 1 - (k - 0.55) / 0.25);
        p.legs[1].position.y = 1.4 + lift * 1.1;
        p.legs[1].rotation.x = -lift * 0.95;
        p.boots[1].position.y = 0.4 + lift * 1.1;
        p.boots[1].rotation.x = -lift * 0.95;
      }
    }
  };
};






// ---------- 11. Дёрновая армия ----------
// Главного блока нет: босс — это невидимый центр, вокруг которого
// спавнятся дёрновые блоки-миньоны.
MB.Models.bossMakers.dirt_army = function (scene) {
  const root = new BABYLON.TransformNode('b_dirt_army', scene);
  return {
    root: root, parts: { blocks: [] }, height: 1,
    update() {}
  };
};


// ---------- 12. Ба-робот ----------
/* ============================================================================
   Новые боссы: второй и третий этажи.
   ========================================================================== */

MB.Models.bossMakers.mole = function (scene) {
  const root = new BABYLON.TransformNode('b_mole', scene);
  const p = { arms: [], legs: [], sticks: [] };
  const fur = '#7d7d84';
  const dark = '#4f4f56';
  const pink = '#e8a0a0';
  const steel = '#c8d2e0';

  p.body = this.box(scene, 'moBody', 4.4, 3.4, 5.2, fur, root, 0, 2.2, 0);
  this.box(scene, 'moBelly', 3.4, 2.0, 4.6, '#9a9aa2', root, 0, 1.6, 0.2);
  p.head = this.box(scene, 'moHead', 3.2, 2.6, 3.0, fur, root, 0, 4.6, 1.9);
  this.box(scene, 'moSnout', 1.7, 1.2, 1.6, '#9a9aa2', p.head, 0, -0.4, 1.9);
  this.box(scene, 'moNose', 0.7, 0.5, 0.4, pink, p.head, 0, -0.35, 2.75);
  this.box(scene, 'moEyeL', 0.34, 0.3, 0.12, '#0a0a0a', p.head, -0.85, 0.35, 1.55, { glow: '#e8ff8a' });
  this.box(scene, 'moEyeR', 0.34, 0.3, 0.12, '#0a0a0a', p.head, 0.85, 0.35, 1.55, { glow: '#e8ff8a' });
  this.box(scene, 'moTeeth', 1.0, 0.22, 0.2, '#f2f0e8', p.head, 0, -0.75, 2.2);

  for (let side = -1; side <= 1; side += 2) {
    p.arms.push(this.box(scene, 'moArm' + side, 1.0, 2.2, 1.0, fur, root, side * 2.4, 2.2, 0.6));
    this.box(scene, 'moClaw' + side, 1.3, 0.5, 1.6, '#2a2a30', root, side * 2.4, 1.1, 1.0);
    p.legs.push(this.box(scene, 'moLeg' + side, 1.2, 1.6, 1.2, dark, root, side * 1.3, 0.8, -1.4));
  }

  // Кирка в правой лапе.
  const pick = new BABYLON.TransformNode('moPick', scene);
  pick.parent = root;
  pick.position.set(2.9, 3.4, 1.0);
  pick.rotation.z = 0.35;
  this.box(scene, 'moPickShaft', 0.3, 4.2, 0.3, '#5a4326', pick, 0, 0, 0);
  this.box(scene, 'moPickHead', 2.4, 0.4, 0.4, steel, pick, 0, 2.1, 0);
  this.cone(scene, 'moPickTipL', 0.5, 0.9, steel, pick, -1.4, 2.1, 0, { rot: [0, 0, 1.55] });
  this.cone(scene, 'moPickTipR', 0.5, 0.9, steel, pick, 1.4, 2.1, 0, { rot: [0, 0, -1.55] });
  p.pick = pick;

  // Динамит за спиной.
  for (let i = -1; i <= 1; i += 1) {
    p.sticks.push(this.box(scene, 'moDyn' + i, 0.45, 1.6, 0.45, '#c8342a', root,
      i * 0.8, 3.2, -2.9, { rot: [0.12, 0, i * 0.12] }));
    this.box(scene, 'moDynCap' + i, 0.5, 0.25, 0.5, '#2a2a30', root, i * 0.8, 4.05, -2.9);
    this.box(scene, 'moDynFuse' + i, 0.08, 0.4, 0.08, '#ffd400', root, i * 0.8, 4.3, -2.9,
      { glow: '#ff7a3c' });
  }

  return {
    root: root, parts: p, height: 7.2,
    update(dt, s) {
      const sw = Math.sin(s.t * 4) * 0.25 * (s.moving ? 1 : 0);
      p.legs[0].rotation.x = sw;
      p.legs[1].rotation.x = -sw;
      p.arms[0].rotation.x = -sw * 0.6;
      p.arms[1].rotation.x = sw * 0.6;
      p.head.rotation.y = Math.sin(s.t * 1.1) * 0.1;
      p.body.scaling.y = 1 + Math.sin(s.t * 2.2) * 0.015;
      if ((s.anim === 'slam' || s.anim === 'charge') && s.animDur > 0) {
        const k = Math.min(1, 1 - s.animT / s.animDur);
        const swing = Math.sin(k * Math.PI);
        p.pick.rotation.x = -swing * 1.3;
        p.pick.rotation.z = 0.35 + swing * 0.2;
      } else {
        p.pick.rotation.x = 0;
        p.pick.rotation.z = 0.35;
      }
    }
  };
};

MB.Models.bossMakers.godzilla = function (scene) {
  const root = new BABYLON.TransformNode('b_godzilla', scene);
  const p = { arms: [], legs: [], spines: [] };
  const skin = '#15151c';
  const char = '#2a2a33';
  const purple = '#b06cff';
  const glow = '#e0c0ff';

  p.body = this.box(scene, 'gzBody', 7.0, 7.4, 5.0, skin, root, 0, 7.0, 0);
  this.box(scene, 'gzChest', 6.0, 3.0, 5.2, char, root, 0, 8.6, 0.4);
  for (let i = 0; i < 7; i += 1) {
    p.spines.push(this.cone(scene, 'gzSpine' + i, 1.5 - i * 0.12, 2.6 - i * 0.15, char, root,
      0, 11.2 - i * 0.15, 1.2 - i * 1.0, { rot: [-0.35, 0, 0] }));
  }
  p.head = this.box(scene, 'gzHead', 3.6, 2.8, 4.0, skin, root, 0, 12.0, 3.2);
  this.box(scene, 'gzSnout', 2.8, 1.9, 2.8, char, p.head, 0, -0.4, 1.9);
  this.box(scene, 'gzJaw', 2.4, 0.7, 2.4, '#0a0a0c', p.head, 0, -1.2, 1.6);
  this.box(scene, 'gzMaw', 2.0, 0.6, 1.2, purple, p.head, 0, -0.85, 2.0, { glow: purple });
  this.box(scene, 'gzEyeL', 0.5, 0.34, 0.16, '#000000', p.head, -0.85, 0.5, 1.95, { glow: purple });
  this.box(scene, 'gzEyeR', 0.5, 0.34, 0.16, '#000000', p.head, 0.85, 0.5, 1.95, { glow: purple });

  for (let side = -1; side <= 1; side += 2) {
    p.arms.push(this.box(scene, 'gzArm' + side, 1.6, 4.6, 1.6, skin, root, side * 4.0, 7.4, 0.8));
    this.box(scene, 'gzClaw' + side, 1.8, 0.6, 2.4, glow, root, side * 4.0, 5.1, 1.6, { glow: glow });
    p.legs.push(this.box(scene, 'gzLeg' + side, 2.2, 4.6, 2.2, char, root, side * 1.9, 2.4, 0));
    this.box(scene, 'gzFoot' + side, 2.6, 0.7, 3.2, char, root, side * 1.9, 0.35, 0.5);
  }

  const tail = new BABYLON.TransformNode('gzTail', scene);
  tail.parent = root;
  tail.position.set(0, 6.0, -3.4);
  for (let i = 0; i < 4; i += 1) {
    this.box(scene, 'gzTailSeg' + i, 2.4 - i * 0.45, 2.0 - i * 0.35, 2.6,
      i % 2 ? char : skin, tail, 0, -i * 0.5, -i * 2.0);
  }
  p.tail = tail;

  return {
    root: root, parts: p, height: 14,
    update(dt, s) {
      const sw = Math.sin(s.t * 2.6) * 0.18 * (s.moving ? 1 : 0);
      p.legs[0].rotation.x = sw;
      p.legs[1].rotation.x = -sw;
      p.arms[0].rotation.x = -sw * 0.5;
      p.arms[1].rotation.x = sw * 0.5;
      p.head.rotation.y = Math.sin(s.t * 0.7) * 0.08;
      p.tail.rotation.y = Math.sin(s.t * 1.1) * 0.18;
      p.body.scaling.y = 1 + Math.sin(s.t * 1.6) * 0.012;
      if (s.anim === 'beam' && s.animDur > 0) {
        const k = Math.min(1, 1 - s.animT / s.animDur);
        const open = Math.sin(k * Math.PI);
        p.head.rotation.x = open * 0.3;
        p.body.position.y = 7.0 + open * 0.3;
      } else {
        p.head.rotation.x = 0;
        p.body.position.y = 7.0;
      }
    }
  };
};

MB.Models.bossMakers.buff_villager = function (scene) {
  const root = new BABYLON.TransformNode('b_buff_villager', scene);
  const p = { arms: [], legs: [] };
  const skin = '#c68b59';
  const shirt = '#6a8f3a';
  const pants = '#4a3a6a';
  const nose = '#b07a4a';

  // Компактная «человеческая» заготовка: при scale 1.9 получается вдвое выше
  // игрока, а ширина остаётся как у игрока. Кубики пресса — отдельными блоками.
  p.body = this.box(scene, 'bvBody', 0.46, 0.58, 0.28, shirt, root, 0, 1.05, 0);
  this.box(scene, 'bvBelt', 0.5, 0.09, 0.3, '#2a2a30', root, 0, 0.74, 0);
  const abSkin = '#d8a274';
  for (let row = 0; row < 3; row += 1) {
    for (let col = -1; col <= 1; col += 2) {
      this.box(scene, 'bvAbs' + row + '_' + col, 0.11, 0.11, 0.07, abSkin,
        root, col * 0.075, 0.86 + row * 0.135, 0.16);
    }
  }
  this.box(scene, 'bvPecL', 0.17, 0.12, 0.08, abSkin, root, -0.11, 1.245, 0.15);
  this.box(scene, 'bvPecR', 0.17, 0.12, 0.08, abSkin, root, 0.11, 1.245, 0.15);
  p.head = this.box(scene, 'bvHead', 0.42, 0.42, 0.38, skin, root, 0, 1.58, 0);
  this.box(scene, 'bvNose', 0.09, 0.22, 0.09, nose, p.head, 0, -0.02, 0.23);
  this.box(scene, 'bvBrowL', 0.11, 0.03, 0.03, '#3a2a1a', p.head, -0.09, 0.08, 0.2);
  this.box(scene, 'bvBrowR', 0.11, 0.03, 0.03, '#3a2a1a', p.head, 0.09, 0.08, 0.2);
  this.box(scene, 'bvEyeL', 0.06, 0.035, 0.02, '#f2f0e8', p.head, -0.09, 0.03, 0.2);
  this.box(scene, 'bvEyeR', 0.06, 0.035, 0.02, '#f2f0e8', p.head, 0.09, 0.03, 0.2);
  this.box(scene, 'bvMouth', 0.14, 0.03, 0.02, '#4a2a10', p.head, 0, -0.16, 0.2);

  for (let side = -1; side <= 1; side += 2) {
    p.arms.push(this.box(scene, 'bvArm' + side, 0.16, 0.5, 0.16, skin,
      root, side * 0.32, 1.05, 0));
    this.box(scene, 'bvBicep' + side, 0.2, 0.16, 0.2, abSkin, root, side * 0.32, 1.25, 0);
    p.legs.push(this.box(scene, 'bvLeg' + side, 0.19, 0.62, 0.19, pants,
      root, side * 0.12, 0.42, 0));
    this.box(scene, 'bvShoe' + side, 0.21, 0.1, 0.3, '#2a2a30', root, side * 0.12, 0.06, 0.04);
  }

  const ballHome = { x: 0.42, y: 0.95, z: 0.18 };
  const ball = this.sphere(scene, 'bvBall', 0.22, '#ff6a6a', root,
    ballHome.x, ballHome.y, ballHome.z, { glow: '#ffd400' });
  this.box(scene, 'bvBallStripe', 0.23, 0.05, 0.23, '#ffffff', ball, 0, 0, 0, { glow: '#ffffff' });
  p.ball = ball;

  return {
    root: root, parts: p, height: 1.79,
    update(dt, s) {
      const sw = Math.sin(s.t * 3.2) * 0.18 * (s.moving ? 1 : 0);
      p.legs[0].rotation.x = sw;
      p.legs[1].rotation.x = -sw;
      p.head.rotation.y = Math.sin(s.t * 0.9) * 0.1;
      p.ball.rotation.y += dt * 2;
      if (s.anim === 'throw' && s.animDur > 0) {
        const k = Math.min(1, 1 - s.animT / s.animDur);
        const swing = Math.sin(k * Math.PI);
        p.arms[1].rotation.x = -swing * 1.6;
        p.ball.position.set(
          ballHome.x - swing * 0.18,
          ballHome.y + swing * 0.32,
          ballHome.z + swing * 0.24
        );
      } else if (s.anim === 'punch' && s.animDur > 0) {
        const k = Math.min(1, 1 - s.animT / s.animDur);
        p.arms[0].rotation.x = -Math.sin(k * Math.PI) * 1.2;
        p.ball.position.set(ballHome.x, ballHome.y, ballHome.z);
      } else {
        p.arms[0].rotation.x = 0;
        p.arms[1].rotation.x = 0;
        p.ball.position.set(ballHome.x, ballHome.y, ballHome.z);
      }
    }
  };
};

MB.Models.bossMakers.end_assassin = function (scene) {
  const root = new BABYLON.TransformNode('b_end_assassin', scene);
  const p = { arms: [], legs: [], arrows: [] };
  const cloth = '#101018';
  const leather = '#4a3a2a';
  const silver = '#c8d2e0';
  const purple = '#b06cff';

  p.body = this.box(scene, 'eaBody', 1.7, 2.6, 1.1, cloth, root, 0, 3.1, 0);
  this.box(scene, 'eaCoat', 1.8, 1.4, 1.2, cloth, root, 0, 2.4, 0.05);
  p.head = this.box(scene, 'eaHead', 1.2, 1.2, 1.2, '#0a0a12', root, 0, 5.1, 0);
  this.box(scene, 'eaHood', 1.45, 0.7, 1.4, cloth, p.head, 0, 0.55, -0.05);
  this.box(scene, 'eaEyeL', 0.18, 0.1, 0.06, '#000000', p.head, -0.26, 0.12, 0.62, { glow: purple });
  this.box(scene, 'eaEyeR', 0.18, 0.1, 0.06, '#000000', p.head, 0.26, 0.12, 0.62, { glow: purple });

  for (let side = -1; side <= 1; side += 2) {
    this.box(scene, 'eaPauldron' + side, 1.0, 0.55, 1.1, silver, root, side * 1.1, 4.3, 0, { glow: '#8a97a8' });
    this.box(scene, 'eaSleeve' + side, 0.45, 0.4, 0.5, leather, root, side * 0.9, 3.9, 0);
    p.arms.push(this.box(scene, 'eaArm' + side, 0.5, 2.2, 0.5, cloth, root, side * 1.05, 3.1, 0));
    p.legs.push(this.box(scene, 'eaLeg' + side, 0.55, 2.4, 0.55, cloth, root, side * 0.42, 1.2, 0));
    this.box(scene, 'eaKneePad' + side, 0.62, 0.35, 0.62, leather, root, side * 0.42, 1.5, 0.08);
    this.box(scene, 'eaBoot' + side, 0.6, 0.4, 0.8, '#1a1a22', root, side * 0.42, 0.2, 0.1);
  }

  // Длинный меч.
  const sword = new BABYLON.TransformNode('eaSword', scene);
  sword.parent = root;
  sword.position.set(1.3, 2.4, 0.4);
  sword.rotation.z = -0.12;
  this.box(scene, 'eaGrip', 0.22, 1.1, 0.22, leather, sword, 0, 0, 0);
  this.box(scene, 'eaGuard', 1.0, 0.2, 0.26, silver, sword, 0, 0.62, 0);
  this.box(scene, 'eaBlade', 0.3, 4.6, 0.14, '#dfe8ff', sword, 0, 2.9, 0, { glow: purple });
  p.sword = sword;

  // Колчан с фиолетовыми стрелами.
  const quiver = new BABYLON.TransformNode('eaQuiver', scene);
  quiver.parent = root;
  quiver.position.set(-0.7, 3.4, -0.7);
  quiver.rotation.z = 0.3;
  this.box(scene, 'eaQuiverBody', 0.6, 1.8, 0.6, leather, quiver, 0, 0, 0);
  for (let i = -1; i <= 1; i += 1) {
    this.box(scene, 'eaArrow' + i, 0.1, 1.2, 0.1, '#e8e2ff', quiver, i * 0.16, 1.1, 0);
    this.box(scene, 'eaArrowFletch' + i, 0.24, 0.3, 0.06, purple, quiver, i * 0.16, 1.7, 0, { glow: purple });
    p.arrows.push(i);
  }
  p.quiver = quiver;

  return {
    root: root, parts: p, height: 5.9,
    update(dt, s) {
      const sw = Math.sin(s.t * 4.2) * 0.22 * (s.moving ? 1 : 0);
      p.legs[0].rotation.x = sw;
      p.legs[1].rotation.x = -sw;
      p.arms[0].rotation.x = -sw * 0.5;
      p.arms[1].rotation.x = sw * 0.5;
      p.head.rotation.y = Math.sin(s.t * 0.8) * 0.12;
      if (s.anim === 'spin' && s.animDur > 0) {
        const k = Math.min(1, 1 - s.animT / s.animDur);
        p.body.rotation.y = k * Math.PI * 2;
        p.sword.rotation.y = k * Math.PI * 2;
      } else {
        p.body.rotation.y = 0;
        p.sword.rotation.y = 0;
      }
      if (s.anim === 'dash' && s.animDur > 0) {
        p.sword.rotation.x = -0.9;
      } else {
        p.sword.rotation.x = 0;
      }
    }
  };
};

MB.Models.bossMakers.bandit_airship = function (scene) {
  const root = new BABYLON.TransformNode('b_airship', scene);
  const p = { props: [], flags: [] };
  const hull = '#3a3340';
  const wood = '#6a4a2a';
  const sail = '#8a8577';
  const orange = '#ff7a3c';

  // Оболочка дирижабля.
  const balloon = this.box(scene, 'asBalloon', 20, 9, 10, hull, root, 0, 12, 0);
  this.box(scene, 'asBalloonStripe1', 20.4, 0.9, 10.4, '#2a2430', root, 0, 12, 0);
  this.box(scene, 'asBalloonStripe2', 20.4, 0.9, 10.4, orange, root, 0, 14.4, 0, { glow: '#ff9a3c' });
  this.box(scene, 'asNose', 4, 6, 6, '#2a2430', root, 10.5, 12, 0);
  this.box(scene, 'asTailFinV', 0.6, 7, 8, hull, root, -10.4, 13.5, 0);
  this.box(scene, 'asTailFinH', 0.6, 3, 14, hull, root, -10.4, 12, 0);

  // Гондола и палуба.
  this.box(scene, 'asGondola', 11, 3.4, 5.2, wood, root, 0, 6.6, 0);
  this.box(scene, 'asDeck', 11.4, 0.5, 5.6, '#8a6a3a', root, 0, 8.5, 0);
  this.box(scene, 'asCabin', 4.2, 2.6, 3.6, '#4a3a28', root, -2.4, 10.0, 0);
  this.box(scene, 'asCabinGlow', 1.2, 0.8, 0.2, '#ffd400', root, -2.4, 10.0, 1.85, { glow: '#ffd400' });

  // Пропеллеры.
  for (let i = -1; i <= 1; i += 2) {
    const prop = new BABYLON.TransformNode('asProp' + i, scene);
    prop.parent = root;
    prop.position.set(i * 5.6, 7.6, -3.2);
    this.box(scene, 'asPropHub' + i, 0.9, 0.9, 0.6, '#2a2430', prop, 0, 0, 0);
    this.box(scene, 'asPropBladeA' + i, 4.4, 0.3, 0.16, sail, prop, 0, 0, 0.2);
    this.box(scene, 'asPropBladeB' + i, 0.3, 4.4, 0.16, sail, prop, 0, 0, 0.2);
    p.props.push(prop);
  }

  // Флаг разбойников.
  const flagPole = new BABYLON.TransformNode('asFlagPole', scene);
  flagPole.parent = root;
  flagPole.position.set(0, 16.8, 0);
  this.box(scene, 'asPole', 0.4, 6, 0.4, wood, flagPole, 0, 0, 0);
  this.box(scene, 'asFlag', 7.2, 4.0, 0.18, '#1a1a22', flagPole, 3.6, 2.0, 0);
  this.box(scene, 'asFlagStripe', 7.2, 0.5, 0.22, orange, flagPole, 3.6, 0.6, 0.02, { glow: orange });
  const label = MB.Models.textPlane(scene, 'РАЗБОЙНИКИ', {
    width: 6.4, height: 1.2, color: '#ff7a3c', stroke: '#3a1400', fontSize: 48
  });
  label.parent = flagPole;
  label.position.set(3.6, 2.2, 0.14);
  p.flags.push(label);

  return {
    root: root, parts: p, height: 22,
    update(dt, s) {
      root.position.y += Math.sin(s.t * 0.9) * 0.004;
      root.rotation.z = Math.sin(s.t * 0.6) * 0.015;
      for (let i = 0; i < p.props.length; i += 1) p.props[i].rotation.z += dt * 9;
      balloon.scaling.x = 1 + Math.sin(s.t * 1.2) * 0.01;
      if (s.anim === 'drop' && s.animDur > 0) {
        const k = Math.min(1, 1 - s.animT / s.animDur);
        root.rotation.x = Math.sin(k * Math.PI) * 0.12;
      } else {
        root.rotation.x = 0;
      }
    }
  };
};

MB.Models.bossMakers.inferno_titan = function (scene) {
  const root = new BABYLON.TransformNode('b_ifrit', scene);
  const p = { rods: [], arms: [], legs: [] };
  const char = '#2a1a12';
  const ember = '#3a1a10';
  const bone = '#e8e2d0';
  const gold = '#ffd400';
  const glow = '#ffb15a';

  p.body = this.box(scene, 'ifBody', 6.4, 8.0, 4.4, char, root, 0, 7.6, 0);
  this.box(scene, 'ifRibs', 5.4, 3.2, 4.6, bone, root, 0, 8.2, 0.4);
  for (let i = 0; i < 4; i += 1) {
    this.box(scene, 'ifRib' + i, 5.6, 0.35, 4.7, bone, root, 0, 9.4 - i * 1.0, 0.4);
  }
  this.box(scene, 'ifChar1', 6.6, 1.4, 4.6, ember, root, 0, 4.4, 0);
  p.head = this.box(scene, 'ifSkull', 3.4, 3.0, 3.2, bone, root, 0, 12.8, 0.4);
  this.box(scene, 'ifJaw', 2.8, 0.9, 2.8, '#d8d2c0', p.head, 0, -1.4, 0.6);
  this.box(scene, 'ifEyeL', 0.6, 0.4, 0.16, '#000000', p.head, -0.8, 0.2, 1.5, { glow: gold });
  this.box(scene, 'ifEyeR', 0.6, 0.4, 0.16, '#000000', p.head, 0.8, 0.2, 1.5, { glow: gold });
  for (let side = -1; side <= 1; side += 2) {
    this.cone(scene, 'ifHorn' + side, 0.7, 2.6, bone, p.head, side * 1.3, 1.5, -0.2,
      { rot: [0, 0, side * 0.5], glow: glow });
    p.arms.push(this.box(scene, 'ifArm' + side, 1.6, 5.2, 1.6, char, root, side * 3.8, 7.4, 0.4));
    p.legs.push(this.box(scene, 'ifLeg' + side, 2.0, 4.2, 2.0, ember, root, side * 1.6, 2.2, 0));
    this.box(scene, 'ifFoot' + side, 2.4, 0.7, 3.0, char, root, side * 1.6, 0.35, 0.4);
  }

  // Вращающиеся ярко-жёлтые палки.
  for (let i = 0; i < 6; i += 1) {
    const rod = new BABYLON.TransformNode('ifRod' + i, scene);
    rod.parent = root;
    rod.position.set(0, 8.0, 0);
    this.box(scene, 'ifRodMesh' + i, 0.6, 5.0, 0.6, gold, rod, 6.2, 0, 0, { glow: gold });
    this.cone(scene, 'ifRodTip' + i, 0.9, 1.3, glow, rod, 6.2, 3.1, 0, { glow: glow });
    p.rods.push({ node: rod, phase: (i / 6) * Math.PI * 2 });
  }

  return {
    root: root, parts: p, height: 15,
    update(dt, s) {
      p.head.rotation.y = Math.sin(s.t * 0.8) * 0.12;
      p.body.scaling.y = 1 + Math.sin(s.t * 1.7) * 0.012;
      for (let i = 0; i < p.rods.length; i += 1) {
        const rod = p.rods[i];
        rod.node.rotation.y = s.t * 1.6 + rod.phase;
        rod.node.position.y = 8.0 + Math.sin(s.t * 2.0 + rod.phase) * 0.6;
      }
      if (s.anim === 'throw' && s.animDur > 0) {
        const k = Math.min(1, 1 - s.animT / s.animDur);
        p.arms[1].rotation.x = -Math.sin(k * Math.PI) * 1.1;
      } else {
        p.arms[1].rotation.x = 0;
      }
    }
  };
};

MB.Models.bossMakers.ender_dragon_titan = function (scene) {
  const root = new BABYLON.TransformNode('b_edt', scene);
  const p = { wings: [], tail: [], legs: [] };
  const scale = '#100c18';
  const belly = '#b06cff';
  const dark = '#0a0710';
  const glow = '#e0c0ff';

  p.body = this.box(scene, 'edBody', 6.0, 4.4, 10.0, scale, root, 0, 9.0, 0);
  this.box(scene, 'edBelly', 4.8, 2.0, 9.2, belly, root, 0, 7.2, 0.4, { glow: '#7a3fbf' });
  this.box(scene, 'edSpine', 1.0, 1.2, 9.0, dark, root, 0, 11.4, 0);
  for (let i = 0; i < 6; i += 1) {
    this.cone(scene, 'edSpike' + i, 0.7, 1.6 - i * 0.1, dark, root, 0, 12.0,
      3.0 - i * 1.3, { rot: [-0.3, 0, 0] });
  }
  p.head = this.box(scene, 'edHead', 3.4, 2.6, 4.6, scale, root, 0, 10.6, 6.2);
  this.box(scene, 'edSnout', 2.4, 1.4, 2.0, dark, p.head, 0, -0.4, 2.4);
  this.box(scene, 'edMaw', 1.8, 0.5, 1.4, belly, p.head, 0, -0.85, 2.2, { glow: belly });
  this.box(scene, 'edEyeL', 0.5, 0.3, 0.16, '#000000', p.head, -0.8, 0.5, 1.9, { glow: glow });
  this.box(scene, 'edEyeR', 0.5, 0.3, 0.16, '#000000', p.head, 0.8, 0.5, 1.9, { glow: glow });
  for (let f = -1; f <= 1; f += 2) {
    this.cone(scene, 'edHorn' + f, 0.5, 2.2, dark, p.head, f * 1.3, 1.5, -0.6,
      { rot: [-0.4, 0, f * 0.25] });
  }

  for (let side = -1; side <= 1; side += 2) {
    const wing = new BABYLON.TransformNode('edWing' + side, scene);
    wing.parent = root;
    wing.position.set(side * 2.8, 10.0, 0.6);
    wing.rotation.z = side * -0.25;
    this.box(scene, 'edWingIn' + side, 7.0, 3.6, 0.4, dark, wing, side * 3.4, 0.8, 0);
    this.box(scene, 'edWingOut' + side, 6.0, 2.6, 0.32, scale, wing, side * 8.8, 0.4, -0.2);
    this.cone(scene, 'edWingTip' + side, 0.7, 2.2, dark, wing, side * 11.8, 0.2, -0.3,
      { rot: [0, 0, side * -1.4] });
    p.wings.push({ node: wing, side: side });
    p.legs.push(this.box(scene, 'edLeg' + side, 1.4, 4.0, 1.4, dark, root, side * 2.0, 4.4, 1.4));
    this.box(scene, 'edClaw' + side, 1.6, 0.6, 2.2, belly, root, side * 2.0, 2.6, 2.2, { glow: belly });
  }

  for (let i = 0; i < 6; i += 1) {
    p.tail.push(this.box(scene, 'edTail' + i, 3.2 - i * 0.4, 2.6 - i * 0.32, 3.0,
      i % 2 ? dark : scale, root, 0, 8.4 - i * 0.3, -6.0 - i * 2.4));
  }

  return {
    root: root, parts: p, height: 14,
    update(dt, s) {
      const flap = Math.sin(s.t * 2.0) * 0.35;
      for (let i = 0; i < p.wings.length; i += 1) {
        const w = p.wings[i];
        w.node.rotation.z = w.side * (-0.25 - flap);
      }
      for (let i = 0; i < p.tail.length; i += 1) {
        p.tail[i].position.x = Math.sin(s.t * 1.5 - i * 0.5) * 0.5;
      }
      const sw = Math.sin(s.t * 5) * 0.3 * (s.moving ? 1 : 0);
      p.legs[0].rotation.x = sw;
      p.legs[1].rotation.x = -sw;
      p.head.rotation.y = Math.sin(s.t * 0.6) * 0.1;
      p.head.position.y = 10.6 + Math.sin(s.t * 1.3) * 0.15;
      if (s.anim === 'breath' && s.animDur > 0) {
        const k = Math.min(1, 1 - s.animT / s.animDur);
        const open = Math.sin(k * Math.PI);
        p.head.rotation.x = open * 0.35;
      } else {
        p.head.rotation.x = 0;
      }
    }
  };
};

MB.Models.bossMakers.traffic_robot = function (scene) {
  const self = this;
  const root = new BABYLON.TransformNode('b_traffic_robot', scene);
  const p = { legs: [], arms: [] };
  const blue = '#2f6fd0';
  const deep = '#1b3f78';
  const yellow = '#ffd400';
  const red = '#ff2b2b';
  const dark = '#111827';
  const metal = '#8a8f99';

  p.body = this.box(scene, 'baBody', 3.0, 1.7, 1.8, blue, root, 0, 2.35, 0);
  this.box(scene, 'baChest', 2.2, 1.0, 0.18, yellow, root, 0, 2.35, 0.96, { glow: '#8a5f10' });
  this.box(scene, 'baChestCore', 0.72, 0.72, 0.12, red, root, 0, 2.35, 1.08, { glow: red });
  // Сине-жёлтая лента, которой обмотан корпус.
  p.ribbon = [];
  for (let i = 0; i < 6; i += 1) {
    const band = this.box(scene, 'baRibbon' + i, 3.18, 0.3, 0.18,
      i % 2 ? yellow : blue, root, 0, 1.72 + i * 0.26, 0.93,
      { rot: [0, 0, i % 2 ? 0.08 : -0.08], glow: i % 2 ? '#8a5f10' : null });
    p.ribbon.push(band);
    this.box(scene, 'baRibbonBack' + i, 3.18, 0.26, 0.14,
      i % 2 ? blue : yellow, root, 0, 1.72 + i * 0.26, -0.93,
      { rot: [0, 0, i % 2 ? -0.08 : 0.08] });
  }

  p.head = this.box(scene, 'baHead', 1.8, 1.15, 1.55, blue, root, 0, 3.75, 0);
  this.box(scene, 'baFace', 1.4, 0.68, 0.16, dark, p.head, 0, -0.03, 0.82);
  this.box(scene, 'baEyeL', 0.38, 0.2, 0.08, yellow, p.head, -0.35, 0.08, 0.92, { glow: yellow });
  this.box(scene, 'baEyeR', 0.38, 0.2, 0.08, yellow, p.head, 0.35, 0.08, 0.92, { glow: yellow });
  this.box(scene, 'baMouth', 0.72, 0.12, 0.08, red, p.head, 0, -0.3, 0.93, { glow: red });
  this.cone(scene, 'baAntenna', 0.16, 0.7, metal, p.head, 0, 0.92, 0);

  p.propeller = new BABYLON.TransformNode('baPropeller', scene);
  p.propeller.parent = root;
  p.propeller.position.set(0, 4.62, 0);
  this.sphere(scene, 'baPropHub', 0.42, red, p.propeller, 0, 0, 0, { glow: red });
  for (let i = 0; i < 3; i += 1) {
    const blade = this.box(scene, 'baPropBlade' + i, 2.6, 0.1, 0.34, red,
      p.propeller, 0, 0, 0, { glow: '#8a0000' });
    blade.rotation.y = (i / 3) * Math.PI * 2;
    blade.position.x = Math.sin(blade.rotation.y) * 1.15;
    blade.position.z = Math.cos(blade.rotation.y) * 1.15;
    blade.rotation.z = 0.08;
  }

  for (let side = -1; side <= 1; side += 2) {
    p.legs.push(this.box(scene, 'baLeg' + side, 0.82, 1.55, 0.82, deep, root,
      side * 0.72, 0.82, 0));
    this.box(scene, 'baKnee' + side, 0.9, 0.34, 0.9, yellow, root, side * 0.72, 1.52, 0.02,
      { glow: '#8a5f10' });
    this.box(scene, 'baBoot' + side, 1.02, 0.42, 1.24, dark, root, side * 0.72, 0.22, 0.18);
    const arm = new BABYLON.TransformNode('baArmPivot' + side, scene);
    arm.parent = root;
    arm.position.set(side * 1.8, 3.04, 0);
    this.box(scene, 'baArm' + side, 0.55, 1.5, 0.55, blue, arm, 0, -0.72, 0);
    this.box(scene, 'baHand' + side, 0.66, 0.45, 0.66, deep, arm, 0, -1.48, 0);
    p.arms.push(arm);
  }


  p.signPivot = new BABYLON.TransformNode('baSignPivot', scene);
  p.signPivot.parent = p.arms[1];
  p.signPivot.position.set(0, -1.55, 0.42);
  const rim = BABYLON.MeshBuilder.CreateCylinder('baStopRim', {
    diameter: 2.45, height: 0.13, tessellation: 8
  }, scene);
  rim.parent = p.signPivot;
  rim.rotation.x = Math.PI / 2;
  rim.position.z = -0.08;
  rim.material = this.mat(scene, '#f5f5ef', '#ffffff');
  rim.isPickable = false;
  const stop = BABYLON.MeshBuilder.CreateCylinder('baStopSign', {
    diameter: 2.1, height: 0.16, tessellation: 8
  }, scene);
  stop.parent = p.signPivot;
  stop.rotation.x = Math.PI / 2;
  stop.material = this.mat(scene, red, '#7a0000');
  stop.isPickable = false;
  p.stop = stop;
  p.stopText = this.textPlane(scene, 'STOP!', {
    width: 1.65, height: 0.72, color: '#ffffff', stroke: '#5a0000', fontSize: 62
  });
  p.stopText.parent = p.signPivot;
  p.stopText.position.set(0, 0, 0.14);

  p.cannon = new BABYLON.TransformNode('baCannon', scene);
  p.cannon.parent = p.arms[0];
  p.cannon.position.set(0, -1.55, 0.45);
  const cannonBody = BABYLON.MeshBuilder.CreateCylinder('baCannonBody', {
    diameter: 0.78, height: 1.85, tessellation: 12
  }, scene);
  cannonBody.parent = p.cannon;
  cannonBody.rotation.x = Math.PI / 2;
  cannonBody.position.z = 0.55;
  cannonBody.material = this.mat(scene, metal, '#2a2f38');
  cannonBody.isPickable = false;
  this.box(scene, 'baCannonRing', 0.95, 0.95, 0.22, yellow, p.cannon, 0, 0, 1.48,
    { glow: '#8a5f10' });
  this.box(scene, 'baCannonMouth', 0.6, 0.6, 0.12, dark, p.cannon, 0, 0, 1.62);
  p.cannonMuzzle = this.box(scene, 'baCannonMuzzleGlow', 0.34, 0.34, 0.08, red,
    p.cannon, 0, 0, 1.7, { glow: red });

  return {
    root: root, parts: p, height: 5.1,
    update(dt, s) {
      const phase = s.phase || 1;
      const sw = Math.sin(s.t * 4.2) * 0.32 * (s.moving ? 1 : 0);
      p.legs[0].rotation.x = sw;
      p.legs[1].rotation.x = -sw;
      p.arms[0].rotation.x = -sw * 0.4 + (phase === 2 ? -0.55 : 0);
      p.arms[1].rotation.x = sw * 0.4;
      p.propeller.rotation.y += dt * (phase >= 2 ? 32 : 2.2);
      p.head.rotation.y = Math.sin(s.t * 0.8) * 0.08;
      p.body.rotation.z = Math.sin(s.t * 1.6) * 0.012;

      const signK = s.anim === 'sign' && s.animDur > 0
        ? Math.min(1, 1 - s.animT / s.animDur) : 0;
      p.arms[1].rotation.x = s.anim === 'sign'
        ? -1.25 + Math.sin(Math.min(1, signK) * Math.PI) * 2.4
        : 0;
      p.arms[1].rotation.z = s.anim === 'sign' ? -0.35 + signK * 0.7 : 0;
      p.signPivot.rotation.x = s.anim === 'sign' ? 0.35 - signK * 0.9 : 0.15;

      if (s.anim === 'cannon') {
        p.cannon.position.z = 0.45 + Math.sin(Math.min(1, signK) * Math.PI) * 0.22;
      } else {
        p.cannon.position.z = 0.45;
      }
      p.cannonMuzzle.material = self.glow(scene, phase >= 2 ? red : '#5a0000');
      if (phase === 2) {
        p.legs[0].rotation.x = 0.35;
        p.legs[1].rotation.x = -0.35;
        p.body.position.y = 2.35 + Math.sin(s.t * 3) * 0.05;
      } else {
        p.body.position.y = s.anim === 'sign' ? 2.3 : 2.35;
      }
    }
  };
};

// Отличимые кристаллы Дракона Края: обсидиановая база, кольца и луч вверх.
MB.Models.enderCrystal = function (scene) {
  const root = new BABYLON.TransformNode('enderCrystal', scene);
  const purple = '#b06cff';
  MB.Models.box(scene, 'ecBase', 2.2, 0.6, 2.2, '#1a1224', root, 0, 0.3, 0);
  MB.Models.box(scene, 'ecBaseGlow', 2.4, 0.16, 2.4, purple, root, 0, 0.62, 0,
    { glow: '#6a2fa0' });
  const pillar = MB.Models.box(scene, 'ecPillar', 0.9, 3.4, 0.9, purple, root, 0, 2.3, 0,
    { glow: '#7a3fbf' });
  MB.Models.box(scene, 'ecTip', 0.5, 1.0, 0.5, '#e0c0ff', root, 0, 4.3, 0, { glow: '#e0c0ff' });
  const ringA = BABYLON.MeshBuilder.CreateTorus('ecRingA', {
    diameter: 2.6, thickness: 0.14, tessellation: 24
  }, scene);
  ringA.parent = root;
  ringA.position.y = 2.4;
  ringA.rotation.x = 0.5;
  ringA.material = MB.Models.glow(scene, '#e0c0ff');
  ringA.isPickable = false;
  const ringB = BABYLON.MeshBuilder.CreateTorus('ecRingB', {
    diameter: 3.2, thickness: 0.12, tessellation: 24
  }, scene);
  ringB.parent = root;
  ringB.position.y = 3.2;
  ringB.rotation.z = 0.9;
  ringB.material = MB.Models.glow(scene, '#8ef0ff');
  ringB.isPickable = false;
  MB.Models.box(scene, 'ecBeam', 0.3, 14, 0.3, '#c9a7ff', root, 0, 11, 0,
    { glow: '#b06cff', alpha: 0.55 });
  root.parts = { pillar: pillar, ringA: ringA, ringB: ringB };
  return root;
};

/* ============================================================================
   Четвёртый этаж: рунный голем, червь, богомол, скорпион, кракен, магмовый голем.
   ========================================================================== */

MB.Models.bossMakers.rune_golem = function (scene) {
  const root = new BABYLON.TransformNode('b_rune_golem', scene);
  const p = { arms: [], legs: [], runes: [] };
  const metal = '#3a3f47';
  const dark = '#22262c';
  const rune = '#4dc9ff';

  p.body = this.box(scene, 'rgBody', 5.6, 6.4, 3.6, metal, root, 0, 7.0, 0);
  this.box(scene, 'rgChest', 4.4, 1.0, 3.9, dark, root, 0, 8.6, 0);
  this.box(scene, 'rgBelt', 4.8, 0.7, 3.8, dark, root, 0, 4.4, 0);
  p.head = this.box(scene, 'rgHead', 2.4, 2.2, 2.2, metal, root, 0, 11.3, 0.5);
  this.box(scene, 'rgEyeL', 0.5, 0.22, 0.12, '#000000', p.head, -0.55, 0.12, 1.16,
    { glow: rune });
  this.box(scene, 'rgEyeR', 0.5, 0.22, 0.12, '#000000', p.head, 0.55, 0.12, 1.16,
    { glow: rune });

  for (let side = -1; side <= 1; side += 2) {
    p.arms.push(this.box(scene, 'rgArm' + side, 1.9, 5.0, 1.9, metal, root,
      side * 3.6, 7.0, 0));
    this.box(scene, 'rgFist' + side, 2.4, 2.0, 2.4, dark, root, side * 3.6, 4.2, 0.2);
    p.legs.push(this.box(scene, 'rgLeg' + side, 2.2, 4.6, 2.2, metal, root,
      side * 1.5, 2.4, 0));
    this.box(scene, 'rgFoot' + side, 2.6, 0.7, 3.0, dark, root, side * 1.5, 0.35, 0.4);
  }

  // Четыре руны: два плеча и два колена (вынесены на лицевую сторону).
  p.runes.push(this.box(scene, 'rgRuneSL', 1.7, 1.7, 0.34, rune, root, -3.6, 9.4, 1.95,
    { glow: rune }));
  p.runes.push(this.box(scene, 'rgRuneSR', 1.7, 1.7, 0.34, rune, root, 3.6, 9.4, 1.95,
    { glow: rune }));
  p.runes.push(this.box(scene, 'rgRuneKL', 1.3, 1.3, 0.3, rune, root, -1.5, 2.9, 1.25,
    { glow: rune }));
  p.runes.push(this.box(scene, 'rgRuneKR', 1.3, 1.3, 0.3, rune, root, 1.5, 2.9, 1.25,
    { glow: rune }));

  // Чёрный рунный меч.
  const sword = new BABYLON.TransformNode('rgSword', scene);
  sword.parent = root;
  sword.position.set(4.6, 5.4, 0.8);
  sword.rotation.z = -0.18;
  this.box(scene, 'rgGrip', 0.6, 2.2, 0.6, '#1a1d22', sword, 0, 0, 0);
  this.box(scene, 'rgGuard', 2.6, 0.5, 0.8, dark, sword, 0, 1.2, 0);
  this.box(scene, 'rgBlade', 1.5, 10.5, 0.55, '#14161a', sword, 0, 6.6, 0,
    { glow: '#1a3a4a' });
  this.box(scene, 'rgBladeRune', 0.35, 7.0, 0.2, rune, sword, 0, 6.4, 0.35, { glow: rune });
  p.sword = sword;

  return {
    root: root, parts: p, height: 12.4,
    update(dt, s) {
      const sw = Math.sin(s.t * 2.2) * 0.12 * (s.moving ? 1 : 0);
      p.legs[0].rotation.x = sw;
      p.legs[1].rotation.x = -sw;
      p.head.rotation.y = Math.sin(s.t * 0.7) * 0.1;
      p.body.scaling.y = 1 + Math.sin(s.t * 1.4) * 0.01;
      const swing = s.anim === 'slam' && s.animDur > 0
        ? Math.sin((1 - s.animT / s.animDur) * Math.PI) : 0;
      p.sword.rotation.x = -swing * 1.5;
    }
  };
};

MB.Models.bossMakers.sand_worm = function (scene) {
  const root = new BABYLON.TransformNode('b_sand_worm', scene);
  const p = { segments: [], teeth: [] };
  const sand = '#e0cf9a';
  const dark = '#c9b078';
  const tooth = '#f6f2e2';

  const count = 8;
  for (let i = 0; i < count; i += 1) {
    const size = 2.6 - i * 0.22;
    p.segments.push(this.box(scene, 'swSeg' + i, size, size * 0.9, 2.4,
      i % 2 ? sand : dark, root, 0, 1.6, 2.4 - i * 2.2));
  }
  p.head = this.box(scene, 'swHead', 2.9, 2.5, 2.9, sand, root, 0, 1.8, 4.4);
  p.mouth = this.box(scene, 'swMouth', 2.1, 2.0, 0.6, '#3a1a12', p.head, 0, 0, 1.5);
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2;
    p.teeth.push(this.cone(scene, 'swTooth' + i, 0.42, 0.95, tooth, p.head,
      Math.sin(a) * 0.95, Math.cos(a) * 0.95, 1.7, { rot: [Math.PI / 2, 0, 0] }));
  }

  return {
    root: root, parts: p, height: 3.4,
    update(dt, s) {
      const wave = Math.sin(s.t * 3.4);
      for (let i = 0; i < p.segments.length; i += 1) {
        p.segments[i].position.y = 1.6 + Math.sin(s.t * 3.4 - i * 0.5) * 0.35;
        p.segments[i].rotation.x = wave * 0.06;
      }
      p.head.position.y = 1.8 + Math.sin(s.t * 3.4 + 0.6) * 0.3;
      const bite = s.anim === 'bite' && s.animDur > 0
        ? Math.sin((1 - s.animT / s.animDur) * Math.PI) : 0;
      for (let i = 0; i < p.teeth.length; i += 1) {
        p.teeth[i].position.z = 1.7 - bite * 0.5;
      }
    }
  };
};

MB.Models.bossMakers.mantis = function (scene) {
  const root = new BABYLON.TransformNode('b_mantis', scene);
  const p = { arms: [], legs: [], wings: [] };
  const green = '#2f7a3a';
  const light = '#4fa84a';
  const orange = '#ff8a3c';

  p.body = this.box(scene, 'mtThorax', 2.4, 2.6, 3.2, green, root, 0, 5.2, 0.4);
  this.box(scene, 'mtAbdomen', 2.0, 1.8, 4.6, light, root, 0, 4.8, -2.8);
  p.head = this.box(scene, 'mtHead', 2.0, 1.8, 1.8, light, root, 0, 7.0, 1.0);
  this.sphere(scene, 'mtEyeL', 0.9, '#000000', p.head, -0.55, 0.2, 0.9, { glow: orange });
  this.sphere(scene, 'mtEyeR', 0.9, '#000000', p.head, 0.55, 0.2, 0.9, { glow: orange });
  for (let a = -1; a <= 1; a += 2) {
    this.cone(scene, 'mtAntenna' + a, 0.18, 2.4, '#2a5a2a', p.head, a * 0.4, 1.5, 0.2,
      { rot: [0.4, 0, a * 0.3] });
  }

  for (let side = -1; side <= 1; side += 2) {
    const arm = new BABYLON.TransformNode('mtArm' + side, scene);
    arm.parent = root;
    arm.position.set(side * 1.4, 5.6, 0.8);
    this.box(scene, 'mtArmSeg' + side, 0.5, 3.2, 0.5, green, arm, 0, -1.4, 0);
    const scythe = this.box(scene, 'mtScythe' + side, 0.6, 4.0, 0.4, '#d8f4ff', arm,
      side * 0.4, -3.2, 0.6, { rot: [0.5, 0, side * 0.35], glow: '#bfe8ff' });
    p.arms.push({ node: arm, scythe: scythe, side: side });
    for (let l = 0; l < 2; l += 1) {
      p.legs.push(this.box(scene, 'mtLeg' + side + '_' + l, 0.32, 2.8, 0.32, green, root,
        side * 1.2, 3.4, -1.2 - l * 1.6, { rot: [0, 0, side * 0.2] }));
    }
    const wing = this.box(scene, 'mtWing' + side, 3.0, 0.14, 2.0, '#d8f4ff', root,
      side * 1.6, 6.0, -1.4, { alpha: 0.55, glow: '#8ef0ff', rot: [0, side * 0.4, 0] });
    p.wings.push({ mesh: wing, side: side });
  }

  return {
    root: root, parts: p, height: 8.2,
    update(dt, s) {
      p.head.rotation.y = Math.sin(s.t * 1.1) * 0.12;
      for (let i = 0; i < p.wings.length; i += 1) {
        p.wings[i].mesh.rotation.z = p.wings[i].side * Math.sin(s.t * 22) * 0.25;
      }
      const swing = s.anim === 'claw' && s.animDur > 0
        ? Math.sin((1 - s.animT / s.animDur) * Math.PI) : 0;
      p.arms[0].node.rotation.x = -swing * 1.3;
      p.arms[1].node.rotation.x = -swing * 1.3;
      const spit = s.anim === 'spit' && s.animDur > 0
        ? Math.sin((1 - s.animT / s.animDur) * Math.PI) : 0;
      p.head.rotation.x = spit * 0.3;
    }
  };
};

MB.Models.bossMakers.scorpion = function (scene) {
  const root = new BABYLON.TransformNode('b_scorpion', scene);
  const p = { legs: [], claws: [], tail: [] };
  const black = '#1a1a20';
  const dark = '#26262e';
  const purple = '#b06cff';

  p.body = this.box(scene, 'scBody', 3.4, 1.6, 4.6, black, root, 0, 1.6, 0);
  this.box(scene, 'scBack', 2.8, 0.7, 3.6, dark, root, 0, 2.4, 0);
  p.head = this.box(scene, 'scHead', 2.2, 1.2, 1.6, black, root, 0, 1.5, 2.9);
  this.box(scene, 'scEyeL', 0.28, 0.18, 0.1, '#000000', p.head, -0.5, 0.2, 0.85, { glow: purple });
  this.box(scene, 'scEyeR', 0.28, 0.18, 0.1, '#000000', p.head, 0.5, 0.2, 0.85, { glow: purple });

  for (let side = -1; side <= 1; side += 2) {
    for (let l = 0; l < 4; l += 1) {
      p.legs.push(this.box(scene, 'scLeg' + side + '_' + l, 0.28, 1.9, 0.28, dark, root,
        side * 1.7, 0.95, 1.4 - l * 1.0, { rot: [0, 0, side * 0.5] }));
    }
    const claw = new BABYLON.TransformNode('scClaw' + side, scene);
    claw.parent = root;
    claw.position.set(side * 1.6, 1.4, 3.4);
    this.box(scene, 'scClawArm' + side, 0.45, 0.45, 1.8, dark, claw, 0, 0, 0.8);
    this.box(scene, 'scClawJaw' + side, 1.0, 0.7, 1.2, black, claw, 0, 0, 2.2);
    p.claws.push(claw);
  }

  let tailY = 2.2;
  let tailZ = -2.0;
  for (let i = 0; i < 5; i += 1) {
    const seg = this.box(scene, 'scTail' + i, 1.1 - i * 0.1, 1.0 - i * 0.08, 1.2,
      i % 2 ? dark : black, root, 0, tailY, tailZ);
    p.tail.push(seg);
    tailY += 0.95;
    tailZ -= 0.7;
  }
  p.sting = this.cone(scene, 'scSting', 0.7, 1.8, purple, root, 0, tailY + 0.4, tailZ - 0.6,
    { rot: [-0.9, 0, 0], glow: purple });

  return {
    root: root, parts: p, height: 4.4,
    update(dt, s) {
      const sw = Math.sin(s.t * 6) * 0.25 * (s.moving ? 1 : 0);
      for (let i = 0; i < p.legs.length; i += 1) {
        p.legs[i].rotation.x = sw * (i % 2 ? 1 : -1);
      }
      const strike = s.anim === 'sting' && s.animDur > 0
        ? Math.sin((1 - s.animT / s.animDur) * Math.PI) : 0;
      for (let i = 0; i < p.tail.length; i += 1) {
        p.tail[i].rotation.x = Math.sin(s.t * 2 + i * 0.4) * 0.08 - strike * 0.25;
      }
      p.sting.rotation.x = -0.9 - strike * 0.9;
      p.claws[0].rotation.y = Math.sin(s.t * 2.4) * 0.12;
      p.claws[1].rotation.y = -Math.sin(s.t * 2.4) * 0.12;
    }
  };
};


MB.Models.bossMakers.ba_robot = MB.Models.bossMakers.traffic_robot;

MB.Models.bossMakers.kraken = function (scene) {
  const root = new BABYLON.TransformNode('b_kraken', scene);
  const p = { tentacles: [], teeth: [] };
  const blue = '#2f6fd0';
  const deep = '#1d4a92';
  const purple = '#b06cff';

  this.box(scene, 'krWrist', 5.0, 5.0, 5.0, deep, root, 0, 2.5, -2.0);
  p.palm = this.box(scene, 'krPalm', 7.0, 4.4, 6.0, blue, root, 0, 6.0, 0.6);
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    p.teeth.push(this.cone(scene, 'krTooth' + i, 0.55, 1.3, '#f6f2e2', p.palm,
      Math.sin(a) * 2.2, -2.2, Math.cos(a) * 2.0, { rot: [Math.PI, 0, 0] }));
  }

  for (let t = 0; t < 5; t += 1) {
    const a = (t / 5) * Math.PI * 2 + 0.3;
    const tentacle = new BABYLON.TransformNode('krTent' + t, scene);
    tentacle.parent = root;
    tentacle.position.set(Math.sin(a) * 2.6, 5.4, Math.cos(a) * 2.2);
    tentacle.rotation.y = a;
    for (let sIdx = 0; sIdx < 4; sIdx += 1) {
      this.box(scene, 'krTentSeg' + t + '_' + sIdx, 1.5 - sIdx * 0.22, 1.5 - sIdx * 0.22,
        2.6, sIdx % 2 ? blue : deep, tentacle, 0, -sIdx * 0.15, 1.8 + sIdx * 2.2);
      if (sIdx % 2 === 1) {
        this.cone(scene, 'krSpike' + t + '_' + sIdx, 0.4, 1.0, purple, tentacle,
          0, 0.9, 1.8 + sIdx * 2.2, { glow: purple });
      }
    }
    p.tentacles.push({ node: tentacle, phase: t * 1.1 });
  }

  return {
    root: root, parts: p, height: 10.5,
    update(dt, s) {
      for (let i = 0; i < p.tentacles.length; i += 1) {
        const t = p.tentacles[i];
        const whip = s.anim === 'whip' && s.animDur > 0
          ? Math.sin((1 - s.animT / s.animDur) * Math.PI) : 0;
        t.node.rotation.x = Math.sin(s.t * 1.2 + t.phase) * 0.12 - whip * 0.7;
        t.node.rotation.y = t.phase + Math.sin(s.t * 0.6 + t.phase) * 0.1;
      }
      p.palm.scaling.y = 1 + Math.sin(s.t * 1.6) * 0.03;
    }
  };
};

MB.Models.bossMakers.magma_golem = function (scene) {
  const root = new BABYLON.TransformNode('b_magma_golem', scene);
  const p = { arms: [], legs: [], cracks: [] };
  const rock = '#141418';
  const char = '#241a1e';
  const lava = '#ff7a3c';

  p.body = this.box(scene, 'mgBody', 10, 11, 8, rock, root, 0, 13.0, 0);
  this.box(scene, 'mgShoulders', 12, 3.0, 8.4, char, root, 0, 18.0, 0);
  p.head = this.box(scene, 'mgHead', 4.6, 4.0, 4.2, rock, root, 0, 21.5, 1.0);
  p.eye = this.sphere(scene, 'mgEye', 2.6, '#000000', p.head, 0, 0.3, 2.0,
    { glow: '#ffb15a' });
  p.eyeGlow = this.sphere(scene, 'mgEyeGlow', 1.2, lava, p.head, 0, 0.3, 2.4,
    { glow: lava });

  for (let i = 0; i < 7; i += 1) {
    p.cracks.push(this.box(scene, 'mgCrack' + i, 0.5 + (i % 3) * 0.4, 3.2 - i * 0.25, 0.4,
      lava, root, -3.2 + i * 1.1, 12 + (i % 4) * 1.2, 4.05, { glow: lava }));
  }

  for (let side = -1; side <= 1; side += 2) {
    p.arms.push(this.box(scene, 'mgArm' + side, 3.4, 7.6, 3.4, rock, root,
      side * 6.2, 12.4, 0));
    this.box(scene, 'mgFist' + side, 4.8, 4.2, 4.8, char, root, side * 6.2, 8.0, 0.6);
    p.legs.push(this.box(scene, 'mgLeg' + side, 3.6, 6.4, 3.6, rock, root,
      side * 2.6, 3.2, 0));
    this.box(scene, 'mgFoot' + side, 4.2, 1.2, 4.6, char, root, side * 2.6, 0.6, 0.5);
  }

  const anvil = new BABYLON.TransformNode('mgAnvil', scene);
  anvil.parent = root;
  anvil.position.set(6.2, 6.4, 0.6);
  this.box(scene, 'mgAnvilPlate', 4.4, 1.3, 3.2, '#4a4a52', anvil, 0, 0, 0);
  this.box(scene, 'mgAnvilSeam', 4.6, 0.25, 3.4, lava, anvil, 0, 0.2, 0,
    { glow: lava });
  anvil.setEnabled(false);
  p.anvil = anvil;

  return {
    root: root, parts: p, height: 24,
    update(dt, s) {
      p.head.rotation.y = Math.sin(s.t * 0.5) * 0.08;
      p.body.scaling.y = 1 + Math.sin(s.t * 1.1) * 0.008;
      for (let i = 0; i < p.cracks.length; i += 1) {
        p.cracks[i].scaling.y = 1 + Math.sin(s.t * 2.4 + i) * 0.08;
      }
      const glow = s.phase >= 2 ? 1.1 : 0.7;
      p.eyeGlow.scaling.setAll(glow + Math.sin(s.t * 3) * 0.12);
      p.anvil.setEnabled(s.phase >= 2);
      const slam = s.anim === 'slam' && s.animDur > 0
        ? Math.sin((1 - s.animT / s.animDur) * Math.PI) : 0;
      const anvilSwing = s.anim === 'anvil' && s.animDur > 0
        ? Math.sin((1 - s.animT / s.animDur) * Math.PI) : 0;
      p.arms[0].rotation.x = -slam * 1.5;
      p.arms[1].rotation.x = -anvilSwing * 1.7;
      p.head.rotation.x = s.anim === 'beam' && s.animDur > 0
        ? Math.sin((1 - s.animT / s.animDur) * Math.PI) * 0.3 : 0;
    }
  };
};

