/** Every sound is synthesised live with Web Audio. */
import { clamp } from '../core/math.js';

export const SoundDesign = class {
  constructor() {
    this.enabled = true;
    this.ctx = null;
    this.scrubs = {};
  }
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      return true;
    }
    const e = window.AudioContext || window.webkitAudioContext;
    if (!e) {
      return false;
    }
    const t = (this.ctx = new e());
    this.master = t.createGain();
    this.master.gain.value = this.enabled ? 0.9 : 0;
    const i = t.createDynamicsCompressor();
    i.threshold.value = -14;
    i.ratio.value = 3;
    this.master.connect(i).connect(t.destination);
    const r = t.sampleRate * 2;
    this.white = t.createBuffer(1, r, t.sampleRate);
    const a = this.white.getChannelData(0);
    for (let d = 0; d < r; d++) {
      a[d] = Math.random() * 2 - 1;
    }
    this.pink = t.createBuffer(1, r, t.sampleRate);
    const n = this.pink.getChannelData(0);
    let s = 0;
    let o = 0;
    let l = 0;
    for (let d = 0; d < r; d++) {
      const u = Math.random() * 2 - 1;
      s = 0.99765 * s + u * 0.099;
      o = 0.963 * o + u * 0.2965;
      l = 0.57 * l + u * 1.0526;
      n[d] = (s + o + l + u * 0.1848) * 0.2;
    }
    const h = t.sampleRate * 2.2;
    const c = t.createBuffer(2, h, t.sampleRate);
    for (let d = 0; d < 2; d++) {
      const u = c.getChannelData(d);
      for (let p = 0; p < h; p++) {
        u[p] = (Math.random() * 2 - 1) * Math.pow(1 - p / h, 3.2);
      }
    }
    this.reverb = t.createConvolver();
    this.reverb.buffer = c;
    this.reverbGain = t.createGain();
    this.reverbGain.gain.value = 0.32;
    this.reverb.connect(this.reverbGain).connect(this.master);
    if (t.state === 'suspended') {
      t.resume();
    }
    return true;
  }
  setEnabled(e) {
    this.enabled = e;
    if (this.master) {
      this.master.gain.setTargetAtTime(e ? 0.9 : 0, this.ctx.currentTime, 0.05);
    }
  }
  get ready() {
    return this.ctx && this.enabled;
  }
  _noise(e, t, i, r, a, n, s = 0, o = 0) {
    const l = this.ctx;
    const h = l.currentTime + s;
    const c = l.createBufferSource();
    c.buffer = e;
    c.playbackRate.value = 0.8 + Math.random() * 0.4;
    const d = l.createBiquadFilter();
    d.type = i;
    d.frequency.value = r;
    d.Q.value = a;
    const u = l.createGain();
    u.gain.setValueAtTime(1e-4, h);
    u.gain.exponentialRampToValueAtTime(n, h + Math.min(0.006, t * 0.2));
    u.gain.exponentialRampToValueAtTime(1e-4, h + t);
    c.connect(d).connect(u).connect(this.master);
    if (o) {
      const p = l.createGain();
      p.gain.value = o;
      u.connect(p).connect(this.reverb);
    }
    c.start(h, Math.random() * 1.5, t + 0.05);
    return {
      f: d,
      g: u,
      t: h,
    };
  }
  _tone(e, t, i = 'sine', r = 0.2, a = 0, n = 0, s = 0.005) {
    const o = this.ctx;
    const l = o.currentTime + a;
    const h = o.createOscillator();
    h.type = i;
    h.frequency.value = e;
    const c = o.createGain();
    c.gain.setValueAtTime(1e-4, l);
    c.gain.exponentialRampToValueAtTime(r, l + s);
    c.gain.exponentialRampToValueAtTime(1e-4, l + t);
    h.connect(c).connect(this.master);
    if (n) {
      const d = o.createGain();
      d.gain.value = n;
      c.connect(d).connect(this.reverb);
    }
    h.start(l);
    h.stop(l + t + 0.05);
    return {
      o: h,
      g: c,
      t: l,
    };
  }
  _scrub(e, t) {
    if (!this.scrubs[e]) {
      const i = this.ctx;
      const r = i.createBufferSource();
      r.buffer = t.buf === 'pink' ? this.pink : this.white;
      r.loop = true;
      const a = t.build(i);
      const n = i.createGain();
      n.gain.value = 0;
      r.connect(a.input);
      a.output.connect(n).connect(this.master);
      r.start();
      this.scrubs[e] = {
        g: n,
        chain: a,
        level: 0,
      };
    }
    return this.scrubs[e];
  }
  scrub(e, t) {
    if (!this.ready) {
      return;
    }
    const i = TEXTURES[e];
    if (!i) {
      return;
    }
    const r = this._scrub(e, i);
    const a = this.ctx.currentTime;
    const n = clamp(t, 0, 1) * i.gain;
    const s = i.jitter ? 1 - i.jitter + Math.random() * i.jitter * 2 : 1;
    r.g.gain.setTargetAtTime(n * s, a, i.tc);
    if (i.modulate) {
      i.modulate(r.chain, t, a);
    }
    if (i.crackle && Math.random() < t * i.crackle) {
      this._noise(
        this.white,
        0.008 + Math.random() * 0.02,
        'highpass',
        2500 + Math.random() * 3e3,
        0.7,
        0.05 + t * 0.12,
      );
    }
  }
  stopScrub(e) {
    const t = this.scrubs[e];
    if (t && this.ctx) {
      t.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.06);
    }
  }
  tap(e = 0.5) {
    if (this.ready) {
      this._tone(140 + Math.random() * 20, 0.12, 'sine', 0.12 * e);
      this._noise(this.pink, 0.07, 'lowpass', 900, 0.7, 0.18 * e);
    }
  }
  cardboard(e = 0.6) {
    if (this.ready) {
      this._tone(92 + Math.random() * 14, 0.22, 'sine', 0.22 * e, 0, 0.1);
      this._noise(this.pink, 0.12, 'lowpass', 1200, 0.8, 0.3 * e);
      this._noise(this.white, 0.03, 'bandpass', 2400, 1.5, 0.08 * e);
    }
  }
  knotRelease() {
    if (!this.ready) {
      return;
    }
    const e = this._noise(this.white, 0.35, 'bandpass', 1800, 1.1, 0.35);
    e.f.frequency.setValueAtTime(900, e.t);
    e.f.frequency.exponentialRampToValueAtTime(5200, e.t + 0.3);
    this._tone(180, 0.25, 'sine', 0.12);
  }
  ribbonFlick(e = 0.5) {
    if (!this.ready) {
      return;
    }
    const t = this._noise(this.white, 0.12, 'bandpass', 3500, 1.4, 0.12 * e);
    t.f.frequency.exponentialRampToValueAtTime(6e3, t.t + 0.1);
  }
  peelTick(e = 0.5) {
    if (this.ready) {
      this._noise(
        this.white,
        0.006 + Math.random() * 0.01,
        'highpass',
        3e3 + Math.random() * 3e3,
        0.8,
        0.06 + e * 0.14,
      );
    }
  }
  stickerRelease() {
    if (this.ready) {
      this._noise(this.white, 0.05, 'bandpass', 1400, 2, 0.3);
      this._tone(320, 0.08, 'triangle', 0.06);
    }
  }
  rip(e = 0.8) {
    if (!this.ready) {
      return;
    }
    const t = this._noise(this.white, 0.28, 'bandpass', 1900, 0.9, 0.4 * e);
    t.f.frequency.exponentialRampToValueAtTime(900, t.t + 0.25);
  }
  paperFall() {
    if (this.ready) {
      for (let e = 0; e < 7; e++) {
        this._noise(
          this.white,
          0.05 + Math.random() * 0.08,
          'bandpass',
          1200 + Math.random() * 2500,
          1,
          0.1,
          e * 0.04,
        );
      }
    }
  }
  lidStrain(e) {
    if (this.ready) {
      this._noise(this.pink, 0.05, 'lowpass', 500 + e * 600, 1, 0.06 + e * 0.1);
    }
  }
  lidPop() {
    if (!this.ready) {
      return;
    }
    const e = this._noise(this.pink, 0.4, 'lowpass', 300, 1.5, 0.55, 0, 0.2);
    e.f.frequency.exponentialRampToValueAtTime(2200, e.t + 0.12);
    e.f.frequency.exponentialRampToValueAtTime(400, e.t + 0.38);
    this._tone(70, 0.3, 'sine', 0.25);
  }
  whoosh(e = 0.6) {
    if (!this.ready) {
      return;
    }
    const t = this._noise(this.pink, 0.6, 'bandpass', 400, 0.8, 0.25 * e, 0, 0.3);
    t.f.frequency.exponentialRampToValueAtTime(2400, t.t + 0.3);
    t.f.frequency.exponentialRampToValueAtTime(600, t.t + 0.58);
  }
  sealCrack(e) {
    if (this.ready) {
      this._noise(this.white, e ? 0.09 : 0.04, 'highpass', 1800, 0.8, e ? 0.5 : 0.25);
      this._tone(e ? 900 : 1400, 0.05, 'square', 0.03);
      if (e) {
        this._noise(this.pink, 0.15, 'lowpass', 800, 1, 0.25);
      }
    }
  }
  rattle() {
    if (this.ready) {
      for (let e = 0; e < 3; e++) {
        this._tone(260 + Math.random() * 120, 0.06, 'triangle', 0.05, e * 0.045 + Math.random() * 0.02);
        this._noise(this.pink, 0.05, 'bandpass', 900, 2, 0.12, e * 0.045);
      }
    }
  }
  chime() {
    if (this.ready) {
      [293.66, 369.99, 440, 554.37, 659.25, 880, 1108.73].forEach((e, t) => {
        const i = t * 0.085;
        this._tone(e, 2.6, 'sine', 0.09, i, 0.55, 0.008);
        this._tone(e * 2.01, 1.2, 'sine', 0.025, i, 0.5, 0.004);
        this._tone(e * 3.98, 0.5, 'sine', 0.01, i, 0.4, 0.002);
      });
      this._tone(146.83, 3.2, 'sine', 0.08, 0, 0.4, 0.2);
      for (let e = 0; e < 18; e++) {
        this._tone(2200 + Math.random() * 2600, 0.25, 'sine', 0.012, 0.5 + Math.random() * 1.6, 0.7, 0.002);
      }
    }
  }
  shimmer() {
    if (this.ready) {
      for (let e = 0; e < 26; e++) {
        this._tone(
          1800 + Math.random() * 3200,
          0.35,
          'sine',
          0.012,
          e * 0.05 + Math.random() * 0.05,
          0.7,
          0.003,
        );
      }
    }
  }
  popper() {
    if (this.ready) {
      for (let e of [0, 0.09]) {
        this._noise(this.white, 0.06, 'highpass', 1200, 0.7, 0.45, e);
        this._tone(160, 0.12, 'sine', 0.2, e);
        const t = this._noise(this.pink, 0.5, 'bandpass', 2200, 0.9, 0.12, e + 0.04, 0.3);
        t.f.frequency.exponentialRampToValueAtTime(5e3, t.t + 0.4);
      }
    }
  }
  glint() {
    if (this.ready) {
      this._tone(2637, 0.4, 'sine', 0.015, 0, 0.6);
      this._tone(3520, 0.3, 'sine', 0.01, 0.06, 0.6);
    }
  }
  soft(e = 0.5) {
    if (this.ready) {
      this._noise(this.pink, 0.18, 'bandpass', 1500, 0.7, 0.12 * e);
    }
  }
};

const TEXTURES = {
  satin: {
    buf: 'white',
    gain: 0.22,
    tc: 0.03,
    jitter: 0.15,
    build(e) {
      const t = e.createBiquadFilter();
      t.type = 'highpass';
      t.frequency.value = 1800;
      const i = e.createBiquadFilter();
      i.type = 'bandpass';
      i.frequency.value = 4200;
      i.Q.value = 0.6;
      t.connect(i);
      return {
        input: t,
        output: i,
        bp: i,
      };
    },
    modulate(e, t, i) {
      e.bp.frequency.setTargetAtTime(3e3 + t * 3500, i, 0.05);
    },
  },
  tear: {
    buf: 'white',
    gain: 0.5,
    tc: 0.015,
    jitter: 0.9,
    crackle: 0.9,
    build(e) {
      const t = e.createBiquadFilter();
      t.type = 'bandpass';
      t.frequency.value = 1500;
      t.Q.value = 0.8;
      const i = e.createBiquadFilter();
      i.type = 'lowshelf';
      i.frequency.value = 400;
      i.gain.value = 8;
      t.connect(i);
      return {
        input: t,
        output: i,
        bp: t,
      };
    },
    modulate(e, t, i) {
      e.bp.frequency.setTargetAtTime(900 + t * 2200 + Math.random() * 400, i, 0.02);
    },
  },
  crinkle: {
    buf: 'white',
    gain: 0.16,
    tc: 0.02,
    jitter: 0.95,
    crackle: 0.7,
    build(e) {
      const t = e.createBiquadFilter();
      t.type = 'highpass';
      t.frequency.value = 2600;
      return {
        input: t,
        output: t,
      };
    },
  },
  slide: {
    buf: 'pink',
    gain: 0.3,
    tc: 0.04,
    jitter: 0.1,
    build(e) {
      const t = e.createBiquadFilter();
      t.type = 'bandpass';
      t.frequency.value = 900;
      t.Q.value = 0.7;
      return {
        input: t,
        output: t,
        bp: t,
      };
    },
    modulate(e, t, i) {
      e.bp.frequency.setTargetAtTime(600 + t * 1600, i, 0.05);
    },
  },
  peel: {
    buf: 'white',
    gain: 0.12,
    tc: 0.02,
    jitter: 0.8,
    crackle: 1.2,
    build(e) {
      const t = e.createBiquadFilter();
      t.type = 'bandpass';
      t.frequency.value = 2800;
      t.Q.value = 1.2;
      return {
        input: t,
        output: t,
      };
    },
  },
};
