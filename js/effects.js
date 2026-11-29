/* ============================================================================
   effects.js — частицы, телеграфы атак, лучи, тряска камеры.
   ========================================================================== */
window.MB = window.MB || {};

MB.Effects = {
  scene: null,
  camera: null,
  engine: null,
  sparks: [],
  decals: [],
  beams: [],
  rings: [],
  crystals: [],
  shakeAmt: 0,
  shakeTime: 0,

  init(scene, camera, engine) {
    this.scene = scene;
    this.camera = camera;
    this.engine = engine;
    this.sparks = [];
    this.decals = [];
    this.beams = [];
    this.rings = [];
    this.crystals = [];
  },

  shake(amount) {
    this.shakeAmt = Math.min(1.6, this.shakeAmt + amount);
    this.shakeTime = 0.35;
  },

  offset() {
    if (this.shakeAmt <= 0.001) return BABYLON.Vector3.Zero();
    const a = this.shakeAmt * 0.22;
    return new BABYLON.Vector3(
      (Math.random() * 2 - 1) * a,
      (Math.random() * 2 - 1) * a,
      (Math.random() * 2 - 1) * a
    );
  },

  // ---------- Частицы (блочные искры в стиле Minecraft) ----------
  spark(pos, color, count, speed) {
    const n = Math.min(count || 10, 26);
    const s = speed || 5;
    for (let i = 0; i < n; i += 1) {
      if (this.sparks.length > 220) break;
      const size = MB.Utils.rand(0.06, 0.16);
      const mesh = BABYLON.MeshBuilder.CreateBox('spark', { size: size }, this.scene);
      mesh.position.copyFrom(pos);
      mesh.position.x += MB.Utils.rand(-0.4, 0.4);
      mesh.position.y += MB.Utils.rand(0.1, 1.2);
      mesh.position.z += MB.Utils.rand(-0.4, 0.4);
      mesh.material = MB.Models.mat(this.scene, color, color);
      mesh.isPickable = false;
      this.sparks.push({
        mesh: mesh,
        vx: MB.Utils.rand(-s, s),
        vy: MB.Utils.rand(s * 0.3, s),
        vz: MB.Utils.rand(-s, s),
        life: MB.Utils.rand(0.35, 0.8),
        maxLife: 0.8
      });
    }
  },

  burst(pos, color, strength) {
    const power = strength || 1;
    this.spark(pos, color, Math.round(18 * power), 6 * power);
    this.spark(pos, '#ffffff', Math.round(6 * power), 4 * power);
  },

  waterRing(pos, radius, duration, color) {
    const scene = this.scene;
    const torus = BABYLON.MeshBuilder.CreateTorus('waterRing', {
      diameter: Math.max(1, radius * 2), thickness: 0.16, tessellation: 40
    }, scene);
    torus.rotation.x = Math.PI / 2;
    torus.position.set(pos.x, (pos.y == null ? 0 : pos.y) + 0.06, pos.z);
    const mat = MB.Models.mat(scene, color || '#8ef0ff', color || '#8ef0ff', 0.9);
    torus.material = mat;
    torus.isPickable = false;
    torus.scaling.setAll(0.25);
    this.rings.push({
      mesh: torus, elapsed: 0, duration: duration || 1.1
    });
  },

  splash(pos, scale) {
    const power = scale || 1;
    const base = new BABYLON.Vector3(
      pos.x, (pos.y == null ? 0 : pos.y) + 0.1, pos.z
    );
    this.spark(base, '#d8f4ff', Math.round(16 * power), 6.5 * power);
    this.spark(base, '#8ef0ff', Math.round(10 * power), 4 * power);
    this.waterRing(base, 4.2 * power, 1.0, '#8ef0ff');
    this.waterRing(base, 7.5 * power, 1.35, '#d8f4ff');
    MB.Audio.sfx('dash');
  },

  crystalSpike(pos, height, color, duration) {
    const scene = this.scene;
    const h = height || 8;
    const mesh = BABYLON.MeshBuilder.CreateCylinder('iceSpike', {
      diameterTop: 0,
      diameterBottom: h * 0.24,
      height: h,
      tessellation: 6
    }, scene);
    mesh.position.set(pos.x, h / 2, pos.z);
    mesh.rotation.y = MB.Utils.rand(0, Math.PI);
    mesh.material = MB.Models.glow(scene, color || '#4d9dff', 0.9);
    mesh.isPickable = false;
    mesh.scaling.set(0.1, 0.1, 0.1);
    this.crystals.push({
      mesh: mesh, height: h, elapsed: 0, duration: duration || 4
    });
    this.spark(new BABYLON.Vector3(pos.x, h * 0.2, pos.z), color || '#d8f4ff', 12, 5);
  },

  // ---------- Телеграфы атак ----------
  telegraphCircle(pos, radius, duration, color, onDone) {
    const scene = this.scene;
    const disc = BABYLON.MeshBuilder.CreateDisc('teleDisc', { radius: radius, tessellation: 40 }, scene);
    disc.rotation.x = Math.PI / 2;
    disc.position.set(pos.x, 0.045, pos.z);
    const mat = MB.Models.mat(scene, color, color, 0.26);
    mat.zOffset = -4;
    disc.material = mat;
    disc.isPickable = false;

    const ring = BABYLON.MeshBuilder.CreateTorus('teleRing', {
      diameter: radius * 2, thickness: 0.14, tessellation: 40
    }, scene);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(pos.x, 0.07, pos.z);
    const ringMat = MB.Models.mat(scene, color, color, 0.9);
    ringMat.zOffset = -4;
    ring.material = ringMat;
    ring.isPickable = false;

    const item = {
      kind: 'circle', disc: disc, ring: ring, elapsed: 0, duration: duration,
      radius: radius, pos: { x: pos.x, z: pos.z }, done: false, onDone: onDone
    };
    this.decals.push(item);
    return item;
  },

  telegraphLine(from, to, width, duration, color, onDone) {
    const scene = this.scene;
    const dx = to.x - from.x;
    const dz = to.z - from.z;
    const len = Math.hypot(dx, dz);
    const mid = { x: (from.x + to.x) / 2, z: (from.z + to.z) / 2 };
    const box = BABYLON.MeshBuilder.CreateBox('teleLine', {
      width: width, height: 0.06, depth: Math.max(0.2, len)
    }, scene);
    box.position.set(mid.x, 0.06, mid.z);
    box.rotation.y = Math.atan2(dx, dz);
    const mat = MB.Models.mat(scene, color, color, 0.45);
    mat.zOffset = -3;
    box.material = mat;
    box.isPickable = false;

    const item = {
      kind: 'line', mesh: box, elapsed: 0, duration: duration, done: false,
      from: { x: from.x, z: from.z }, to: { x: to.x, z: to.z },
      onDone: onDone
    };
    this.decals.push(item);
    return item;
  },

  beam(from, to, color, duration) {
    const scene = this.scene;
    const dir = new BABYLON.Vector3(to.x - from.x, to.y - from.y, to.z - from.z);
    const len = dir.length();
    if (len < 0.01) return null;
    const cyl = BABYLON.MeshBuilder.CreateCylinder('beam', {
      height: len, diameter: 0.42, tessellation: 10
    }, scene);
    cyl.position.set((from.x + to.x) / 2, (from.y + to.y) / 2, (from.z + to.z) / 2);
    const unit = dir.normalizeToNew();
    const up = BABYLON.Vector3.Up();
    const dot = BABYLON.Vector3.Dot(up, unit);
    let axis = BABYLON.Vector3.Cross(up, unit);
    if (axis.lengthSquared() < 1e-6) axis = new BABYLON.Vector3(1, 0, 0);
    const angle = Math.acos(MB.Utils.clamp(dot, -1, 1));
    cyl.rotationQuaternion = BABYLON.Quaternion.RotationAxis(axis.normalize(), angle);
    const mat = MB.Models.mat(scene, color, color, 0.85);
    cyl.material = mat;
    cyl.isPickable = false;

    this.beams.push({
      mesh: cyl, elapsed: 0, duration: duration || 0.4,
      from: { x: from.x, y: from.y, z: from.z },
      to: { x: to.x, y: to.y, z: to.z }
    });
    return cyl;
  },

  // ---------- Обновление ----------
  update(dt) {
    let i;
    for (i = this.sparks.length - 1; i >= 0; i -= 1) {
      const p = this.sparks[i];
      p.life -= dt;
      if (p.life <= 0) {
        p.mesh.dispose();
        this.sparks.splice(i, 1);
        continue;
      }
      p.vy -= 14 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      if (p.mesh.position.y < 0.03) {
        p.mesh.position.y = 0.03;
        p.vy *= -0.35;
        p.vx *= 0.7;
        p.vz *= 0.7;
      }
      const k = Math.max(0.05, p.life / p.maxLife);
      p.mesh.scaling.setAll(k);
    }

    for (i = this.rings.length - 1; i >= 0; i -= 1) {
      const ring = this.rings[i];
      ring.elapsed += dt;
      const k = ring.elapsed / ring.duration;
      if (k >= 1) {
        ring.mesh.dispose();
        this.rings.splice(i, 1);
        continue;
      }
      const s = 0.25 + k * 1.1;
      ring.mesh.scaling.setAll(s);
      ring.mesh.visibility = 1 - k;
    }

    for (i = this.decals.length - 1; i >= 0; i -= 1) {
      const d = this.decals[i];
      d.elapsed += dt;
      const k = MB.Utils.clamp(d.elapsed / d.duration, 0, 1);
      if (d.kind === 'circle') {
        d.disc.visibility = 0.4 + Math.sin(d.elapsed * 20) * 0.2;
        d.ring.scaling.setAll(1.15 - 0.15 * k);
      } else {
        d.mesh.visibility = 0.35 + Math.sin(d.elapsed * 24) * 0.25;
      }
      if (!d.done && d.elapsed >= d.duration) {
        d.done = true;
        if (typeof d.onDone === 'function') d.onDone(d);
        this.removeDecal(d);
      }
    }

    for (i = this.beams.length - 1; i >= 0; i -= 1) {
      const b = this.beams[i];
      b.elapsed += dt;
      const k = b.elapsed / b.duration;
      if (k >= 1) {
        b.mesh.dispose();
        this.beams.splice(i, 1);
        continue;
      }
      b.mesh.visibility = k < 0.15 ? k / 0.15 : (1 - Math.max(0, k - 0.7) / 0.3);
      const w = 0.7 + Math.sin(b.elapsed * 40) * 0.15;
      b.mesh.scaling.x = w;
      b.mesh.scaling.z = w;
    }

    for (i = this.crystals.length - 1; i >= 0; i -= 1) {
      const c = this.crystals[i];
      c.elapsed += dt;
      const k = c.elapsed / c.duration;
      if (k >= 1) {
        c.mesh.dispose();
        this.crystals.splice(i, 1);
        continue;
      }
      const grow = Math.min(1, c.elapsed / 0.12);
      const fade = k > 0.75 ? 1 - (k - 0.75) / 0.25 : 1;
      c.mesh.scaling.set(grow, grow, grow);
      c.mesh.visibility = fade;
    }

    if (this.shakeTime > 0) {
      this.shakeTime -= dt;
      this.shakeAmt *= Math.exp(-7 * dt);
      if (this.shakeTime <= 0) this.shakeAmt = 0;
    }
  },

  removeDecal(d) {
    const idx = this.decals.indexOf(d);
    if (idx >= 0) this.decals.splice(idx, 1);
    if (d.disc) d.disc.dispose();
    if (d.ring) d.ring.dispose();
    if (d.mesh) d.mesh.dispose();
  },

  clear() {
    this.sparks.forEach(function (p) { p.mesh.dispose(); });
    this.sparks = [];
    this.decals.forEach(function (d) {
      if (d.disc) d.disc.dispose();
      if (d.ring) d.ring.dispose();
      if (d.mesh) d.mesh.dispose();
    });
    this.decals = [];
    this.beams.forEach(function (b) { b.mesh.dispose(); });
    this.beams = [];
    this.rings.forEach(function (ring) { ring.mesh.dispose(); });
    this.rings = [];
    this.crystals.forEach(function (c) { c.mesh.dispose(); });
    this.crystals = [];
    this.shakeAmt = 0;
  }
};
