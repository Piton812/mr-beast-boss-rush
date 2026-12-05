/* ============================================================================
   audio.js — процедурный звук через Web Audio API (без файлов).
   ========================================================================== */
window.MB = window.MB || {};

MB.Audio = {
  ctx: null,
  master: null,
  musicGain: null,
  muted: false,
  musicTimer: null,
  musicMode: null,
  musicStep: 0,
  musicEnabled: true,
  musicAudio: null,
  musicAudioReady: false,
  musicAudioBroken: false,
  musicVolume: 0.45,
  currentTrack: '',
  musicFallbackWarned: false,
  active: [],
  backgroundPaused: false,
  lifecycleBound: false,
  watchdogTimer: null,

  init() {
    this.initMusicTrack();
    if (this.ctx) {
      if (!this.backgroundPaused) this.resume();
      return;
    }
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
      this.backgroundPaused = false;
      const comp = this.ctx.createDynamicsCompressor();
      this.master = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.6;
      this.musicGain.gain.value = 0.16;
      this.master.connect(comp);
      comp.connect(this.ctx.destination);
      this.musicGain.connect(this.master);
      this.bindLifecycle();
    } catch (e) {
      this.ctx = null;
    }
  },

  initMusicTrack() {
    if (this.musicAudio || this.musicAudioBroken) return;
    const cfg = MB.Config.music || {};
    this.musicVolume = cfg.volume == null ? 0.45 : cfg.volume;
    if (!cfg.track || typeof window.Audio !== 'function') {
      this.musicAudioBroken = true;
      return;
    }
    try {
      const audio = new window.Audio();
      audio.preload = 'auto';
      audio.loop = true;
      audio.muted = this.muted || !this.musicEnabled;
      audio.volume = (this.muted || !this.musicEnabled) ? 0 : this.musicVolume;
      audio.src = cfg.track;
      this.currentTrack = cfg.track || '';
      audio.addEventListener('error', () => {
        this.musicAudioBroken = true;
        this.musicAudioReady = false;
        if (this.musicMode) {
          const mode = this.musicMode;
          this.stopMusic();
          this.startProceduralMusic(mode);
        }
      });
      audio.addEventListener('canplaythrough', () => {
        this.musicAudioReady = true;
      });
      this.musicAudio = audio;
    } catch (e) {
      this.musicAudioBroken = true;
      this.musicAudio = null;
    }
  },

  ensureTrack(src) {
    if (!src || !this.musicAudio || this.musicAudioBroken) return;
    if (this.currentTrack === src) return;
    this.currentTrack = src;
    this.musicAudioReady = false;
    try {
      this.musicAudio.src = src;
      this.musicAudio.load();
    } catch (e) { /* пусто */ }
  },

  bindLifecycle() {
    if (this.lifecycleBound) return;
    this.lifecycleBound = true;
    const self = this;
    window.addEventListener('pagehide', function () { self.hardStop(); });
    window.addEventListener('beforeunload', function () { self.shutdown(); });
    window.addEventListener('blur', function () { self.pauseForBackground(); });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) self.pauseForBackground();
    });
    document.addEventListener('freeze', function () { self.hardStop(); });
    // Watchdog не зависит от render loop: если окно потеряло фокус,
    // музыка и звуки глушатся даже в фоновой вкладке.
    if (!this.watchdogTimer) {
      this.watchdogTimer = setInterval(function () {
        if (document.hidden ||
          (typeof document.hasFocus === 'function' && !document.hasFocus())) {
          self.pauseForBackground();
        }
      }, 1000);
    }
  },

  resume() {
    if (this.muted || this.backgroundPaused) return;
    if (typeof document.hasFocus === 'function' && !document.hasFocus()) return;
    if (this.ctx && this.ctx.state === 'suspended') {
      const result = this.ctx.resume();
      if (result && result.catch) result.catch(function () {});
    }
  },

  forceResume() {
    this.backgroundPaused = false;
    if (!this.muted) this.resume();
  },

  pauseForBackground() {
    this.backgroundPaused = true;
    this.stopMusic();
    this.stopAll();
    if (this.musicAudio) {
      try {
        this.musicAudio.muted = true;
        this.musicAudio.volume = 0;
        this.musicAudio.pause();
      } catch (e) { /* пусто */ }
    }
    if (this.ctx && this.ctx.state === 'running') {
      const result = this.ctx.suspend();
      if (result && result.catch) result.catch(function () {});
    }
  },

  hardStop() {
    this.backgroundPaused = true;
    this.stopMusic();
    this.stopAll();
    if (this.musicAudio) {
      try {
        this.musicAudio.muted = true;
        this.musicAudio.volume = 0;
        this.musicAudio.pause();
      } catch (e) { /* пусто */ }
    }
    if (this.ctx && this.ctx.state === 'running') {
      const result = this.ctx.suspend();
      if (result && result.catch) result.catch(function () {});
    }
  },

  shutdown() {
    this.stopMusic();
    this.stopAll();
    this.backgroundPaused = true;
    if (this.watchdogTimer) {
      clearInterval(this.watchdogTimer);
      this.watchdogTimer = null;
    }
    if (this.musicAudio) {
      try {
        this.musicAudio.muted = true;
        this.musicAudio.volume = 0;
        this.musicAudio.pause();
      } catch (e) { /* пусто */ }
    }
    if (this.ctx) {
      try { this.ctx.close(); } catch (e) { /* уже закрыт */ }
      this.ctx = null;
      this.master = null;
      this.musicGain = null;
    }
  },

  track(node) {
    if (!node) return node;
    this.active.push(node);
    const self = this;
    const remove = function () {
      const index = self.active.indexOf(node);
      if (index >= 0) self.active.splice(index, 1);
    };
    if (node.addEventListener) node.addEventListener('ended', remove, { once: true });
    return node;
  },

  stopAll() {
    const nodes = this.active.slice();
    this.active = [];
    nodes.forEach(function (node) {
      try { node.stop(0); } catch (e) { /* уже остановлен */ }
      try { node.disconnect(); } catch (e) { /* пусто */ }
    });
  },

  setMuted(value) {
    const previousMusic = this.musicMode;
    this.muted = !!value;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.6;
    if (this.musicAudio) {
      this.musicAudio.muted = this.muted || !this.musicEnabled;
      this.musicAudio.volume = (this.muted || !this.musicEnabled) ? 0 : this.musicVolume;
    }
    if (this.muted) {
      this.stopAll();
      this.stopMusic();
      if (this.musicAudio) {
        try { this.musicAudio.pause(); } catch (e) { /* пусто */ }
      }
      if (this.ctx && this.ctx.state === 'running') {
        const result = this.ctx.suspend();
        if (result && result.catch) result.catch(function () {});
      }
    } else if (!this.backgroundPaused) {
      if (this.ctx && this.ctx.state === 'suspended') {
        const result = this.ctx.resume();
        if (result && result.catch) result.catch(function () {});
      }
      if (previousMusic) this.startMusic(previousMusic);
    }
  },

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  },

  tone(o) {
    if (!this.ctx || this.muted || this.backgroundPaused) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + (o.delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(Math.max(1, o.freq), t0);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.to), t0 + o.dur);
    const vol = o.vol == null ? 0.12 : o.vol;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
    osc.connect(gain);
    gain.connect(o.music ? this.musicGain : this.master);
    this.track(osc);
    osc.start(t0);
    osc.stop(t0 + o.dur + 0.04);
  },

  noise(o) {
    if (!this.ctx || this.muted || this.backgroundPaused) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + (o.delay || 0);
    const dur = o.dur || 0.2;
    const size = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, size, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < size; i += 1) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = o.filter || 'lowpass';
    filter.frequency.setValueAtTime(o.freq || 1200, t0);
    if (o.to) filter.frequency.exponentialRampToValueAtTime(Math.max(40, o.to), t0 + dur);
    const gain = ctx.createGain();
    const vol = o.vol == null ? 0.2 : o.vol;
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    this.track(src);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  },

  sfx(name) {
    if (this.muted) return;
    this.init();
    if (this.backgroundPaused) return;
    switch (name) {
      case 'swing':
        this.noise({ dur: 0.12, vol: 0.12, freq: 2200, to: 400 });
        this.tone({ freq: 240, to: 110, dur: 0.12, type: 'triangle', vol: 0.06 });
        break;
      case 'bow':
        this.tone({ freq: 620, to: 190, dur: 0.16, type: 'triangle', vol: 0.1 });
        this.noise({ dur: 0.1, vol: 0.06, freq: 1800, to: 600 });
        break;
      case 'arrow':
        this.tone({ freq: 1100, to: 520, dur: 0.09, type: 'sine', vol: 0.05 });
        break;
      case 'hit':
        this.noise({ dur: 0.08, vol: 0.15, freq: 900, to: 200 });
        this.tone({ freq: 150, to: 80, dur: 0.1, type: 'square', vol: 0.05 });
        break;
      case 'hurt':
        this.tone({ freq: 180, to: 70, dur: 0.28, type: 'sawtooth', vol: 0.12 });
        this.noise({ dur: 0.18, vol: 0.12, freq: 600, to: 120 });
        break;
      case 'dash':
        this.noise({ dur: 0.18, vol: 0.16, freq: 300, to: 2600, filter: 'bandpass' });
        break;
      case 'jump':
        this.tone({ freq: 280, to: 420, dur: 0.1, type: 'triangle', vol: 0.05 });
        break;
      case 'potion':
        this.tone({ freq: 330, to: 760, dur: 0.3, type: 'sine', vol: 0.1 });
        this.tone({ freq: 520, to: 980, dur: 0.25, type: 'sine', vol: 0.05, delay: 0.12 });
        break;
      case 'finisher':
        this.noise({ dur: 0.38, vol: 0.22, freq: 400, to: 3200, filter: 'bandpass' });
        this.tone({ freq: 180, to: 40, dur: 0.9, type: 'sawtooth', vol: 0.16, delay: 0.18 });
        break;
      case 'explosion':
        this.noise({ dur: 0.6, vol: 0.32, freq: 1200, to: 60 });
        this.tone({ freq: 90, to: 28, dur: 0.55, type: 'sawtooth', vol: 0.16 });
        break;
      case 'laser':
        this.tone({ freq: 1400, to: 260, dur: 0.7, type: 'sawtooth', vol: 0.08 });
        this.tone({ freq: 700, to: 140, dur: 0.7, type: 'square', vol: 0.04 });
        break;
      case 'portal':
        this.tone({ freq: 180, to: 900, dur: 0.7, type: 'sine', vol: 0.1 });
        this.tone({ freq: 300, to: 1400, dur: 0.8, type: 'triangle', vol: 0.05, delay: 0.1 });
        break;
      case 'bossHurt':
        this.tone({ freq: 210, to: 120, dur: 0.1, type: 'square', vol: 0.05 });
        break;
      case 'phase':
        this.tone({ freq: 110, to: 55, dur: 0.9, type: 'sawtooth', vol: 0.14 });
        this.noise({ dur: 0.8, vol: 0.12, freq: 400, to: 60 });
        break;
      case 'money':
        this.tone({ freq: 880, dur: 0.08, type: 'square', vol: 0.05 });
        this.tone({ freq: 1320, dur: 0.1, type: 'square', vol: 0.05, delay: 0.06 });
        break;
      case 'victory':
        [523, 659, 784, 1046].forEach(function (f, i) {
          MB.Audio.tone({ freq: f, dur: 0.24, type: 'triangle', vol: 0.12, delay: i * 0.11 });
        });
        break;
      case 'death':
        [330, 262, 196, 131].forEach(function (f, i) {
          MB.Audio.tone({ freq: f, dur: 0.34, type: 'sawtooth', vol: 0.1, delay: i * 0.16 });
        });
        break;
      case 'click':
        this.tone({ freq: 720, dur: 0.04, type: 'square', vol: 0.04 });
        break;
      case 'warn':
        this.tone({ freq: 880, dur: 0.1, type: 'square', vol: 0.08 });
        this.tone({ freq: 660, dur: 0.12, type: 'square', vol: 0.07, delay: 0.14 });
        this.tone({ freq: 880, dur: 0.12, type: 'square', vol: 0.08, delay: 0.3 });
        break;
      case 'cash':
        [880, 1100, 1320, 1760].forEach(function (f, i) {
          MB.Audio.tone({ freq: f, dur: 0.12, type: 'square', vol: 0.06, delay: i * 0.07 });
        });
        break;
      default:
        break;
    }
  },

  startMusic(mode) {
    this.init();
    if (this.muted || this.backgroundPaused || document.hidden) return;
    if (!this.musicEnabled) return;
    if (typeof document.hasFocus === 'function' && !document.hasFocus()) return;
    const wanted = mode || 'hub';
    if (this.musicMode === wanted && this.musicTimer) return;
    if (this.musicMode === wanted && this.musicAudio && !this.musicAudio.paused) return;
    this.stopMusic();
    this.musicMode = wanted;
    this.musicStep = 0;
    const cfgMusic = MB.Config.music || {};
    const track = (wanted === 'fight' && cfgMusic.fightTrack)
      ? cfgMusic.fightTrack
      : ((wanted === 'menu' && cfgMusic.menuTrack) ? cfgMusic.menuTrack : cfgMusic.track);
    this.ensureTrack(track);
    if (this.musicAudio && !this.musicAudioBroken) {
      try {
        this.musicAudio.muted = false;
        this.musicAudio.volume = this.musicVolume;
        this.musicAudio.loop = true;
        const result = this.musicAudio.play();
        if (result && result.catch) {
          const self = this;
          result.catch(function (error) {
            if (self.musicMode !== wanted) return;
            // Автозапуск заблокирован браузером: не ломаем трек,
            // попробуем снова после следующего действия игрока.
            if (error && error.name === 'NotAllowedError') {
              self.musicMode = null;
              return;
            }
            self.musicAudioBroken = true;
            self.musicMode = null;
            self.startProceduralMusic(wanted);
          });
        }
        return;
      } catch (e) {
        this.musicAudioBroken = true;
      }
    }
    this.startProceduralMusic(wanted);
  },

  startProceduralMusic(mode) {
    if (!this.ctx || this.backgroundPaused || document.hidden || !this.musicEnabled ||
      (typeof document.hasFocus === 'function' && !document.hasFocus())) {
      this.musicMode = null;
      return;
    }
    this.resume();
    this.musicMode = mode || 'hub';
    this.musicStep = 0;
    if (!this.musicFallbackWarned) {
      this.musicFallbackWarned = true;
      if (MB.UI && MB.UI.toast) {
        MB.UI.toast('Трек не найден — играет процедурная музыка', 'info');
      }
    }
    const self = this;
    const speed = this.musicMode === 'fight' ? 260 : 420;
    this.musicTimer = setInterval(function () {
      if (self.muted || !self.ctx || self.backgroundPaused || document.hidden) return;
      const step = self.musicStep % 16;
      const fight = self.musicMode === 'fight';
      const roots = fight ? [110, 110, 146.8, 130.8] : [130.8, 146.8, 164.8, 130.8];
      const root = roots[Math.floor(self.musicStep / 16) % roots.length];
      if (step % 4 === 0) {
        self.tone({ freq: root, dur: speed / 1000 * 1.5, type: 'triangle', vol: 0.09, music: true });
      }
      if (fight && step % 2 === 0) {
        self.noise({ dur: 0.05, vol: 0.03, freq: 6000, filter: 'highpass' });
      }
      const arp = fight ? [2, 3, 4, 3] : [1, 2, 3, 4];
      if (step % 2 === 1) {
        self.tone({
          freq: root * arp[Math.floor(step / 4) % arp.length] * 2,
          dur: speed / 1000 * 1.2, type: 'sine', vol: 0.035, music: true
        });
      }
      self.musicStep += 1;
    }, speed);
  },

  setMusicEnabled(value) {
    this.musicEnabled = !!value;
    if (this.musicAudio) {
      this.musicAudio.muted = !this.musicEnabled;
      this.musicAudio.volume = this.musicEnabled ? this.musicVolume : 0;
      if (!this.musicEnabled) {
        try { this.musicAudio.pause(); } catch (e) { /* пусто */ }
      }
    }
    if (!this.musicEnabled) {
      this.stopMusic();
      return;
    }
    const player = MB.Player;
    const mode = player && (player.mode === 'fight' || player.mode === 'hub') ? player.mode : null;
    if (mode && !this.backgroundPaused) this.startMusic(mode);
  },

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.musicAudio) {
      try { this.musicAudio.pause(); } catch (e) { /* пусто */ }
    }
    this.musicMode = null;
  }
};
