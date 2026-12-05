/* ============================================================================
   utils.js — математика, форматирование, мелкие помощники.
   ========================================================================== */
window.MB = window.MB || {};

MB.Utils = {
  clamp(v, a, b) { return v < a ? a : (v > b ? b : v); },

  lerp(a, b, t) { return a + (b - a) * t; },

  // Экспоненциальное сглаживание, не зависящее от FPS.
  damp(a, b, speed, dt) { return b + (a - b) * Math.exp(-speed * dt); },

  rand(a, b) { return a + Math.random() * (b - a); },

  randInt(a, b) { return Math.floor(a + Math.random() * (b - a + 1)); },

  choice(list) { return list[Math.floor(Math.random() * list.length)]; },

  shuffle(list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  },

  // Детерминированный ГПСЧ для декора арен: одинаковый мир при перезагрузке.
  rng(seed) {
    let s = (seed >>> 0) || 1;
    return function next() {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  },

  dist2D(a, b) {
    const dx = a.x - b.x;
    const dz = a.z - b.z;
    return Math.sqrt(dx * dx + dz * dz);
  },

  len2D(x, z) { return Math.sqrt(x * x + z * z); },

  angleTo(a, b) { return Math.atan2(b.x - a.x, b.z - a.z); },

  angleDiff(a, b) {
    let d = a - b;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  },

  // Расстояние от точки до отрезка (для лучей/сонаров).
  distToSegment(px, pz, ax, az, bx, bz) {
    const abx = bx - ax;
    const abz = bz - az;
    const len2 = abx * abx + abz * abz;
    if (len2 === 0) return Math.hypot(px - ax, pz - az);
    let t = ((px - ax) * abx + (pz - az) * abz) / len2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (ax + abx * t), pz - (az + abz * t));
  },

  formatMoney(value) {
    const n = Math.max(0, Math.round(value || 0));
    return '$' + n.toLocaleString('ru-RU');
  },

  formatTime(seconds) {
    const s = Math.max(0, Math.floor(seconds || 0));
    const m = Math.floor(s / 60);
    const rest = s % 60;
    return m + ':' + (rest < 10 ? '0' : '') + rest;
  },

  stars(count) {
    const n = Math.max(0, Math.min(5, count || 0));
    return '★'.repeat(n) + '☆'.repeat(5 - n);
  },

  plural(number, one, few, many) {
    const mod10 = number % 10;
    const mod100 = number % 100;
    if (mod10 === 1 && mod100 !== 11) return one;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return few;
    return many;
  },

  color3(hex) {
    return BABYLON.Color3.FromHexString(hex);
  },

  // SHA-256 в hex. Нужен для сверки служебного пароля владельца.
  async sha256Hex(text) {
    const crypto = window.crypto;
    if (!crypto || !crypto.subtle || !window.TextEncoder) return null;
    try {
      const bytes = new TextEncoder().encode(String(text == null ? '' : text));
      const digest = await crypto.subtle.digest('SHA-256', bytes);
      return Array.prototype.map.call(new Uint8Array(digest), function (b) {
        return b.toString(16).padStart(2, '0');
      }).join('');
    } catch (e) {
      return null;
    }
  },

  // Локальная дата в виде YYYY-MM-DD — для квестов и дневных наград.
  dayKey(date) {
    const d = date instanceof Date ? date : new Date();
    const month = d.getMonth() + 1;
    const day = d.getDate();
    return d.getFullYear() + '-' + (month < 10 ? '0' : '') + month +
      '-' + (day < 10 ? '0' : '') + day;
  },

  todayKey() {
    return this.dayKey(new Date());
  },

  shiftDayKey(key, delta) {
    const parts = String(key || '').split('-').map(Number);
    const date = parts.length === 3 && parts[0]
      ? new Date(parts[0], parts[1] - 1, parts[2])
      : new Date();
    date.setDate(date.getDate() + (Number(delta) || 0));
    return this.dayKey(date);
  },

  color4(hex, alpha) {
    const c = BABYLON.Color3.FromHexString(hex);
    return new BABYLON.Color4(c.r, c.g, c.b, alpha == null ? 1 : alpha);
  }
};
