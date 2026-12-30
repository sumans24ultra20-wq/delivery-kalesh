const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

// 32-step loop, 16th notes at 124 BPM. D minor / desi-flavoured.
const BASS = [
  38, null, 38, null, 45, null, 38, null, 38, null, 41, null, 36, null, 43, null,
  38, null, 38, null, 45, null, 38, null, 38, null, 41, null, 36, null, 38, 45,
];
const LEAD = [
  null, 69, 72, null, 69, 67, 65, null, null, 69, 72, 74, 72, null, 69, null,
  null, 65, 67, 69, null, 72, 69, 67, 65, null, 62, null, 65, 67, 69, 72,
];
const KICK = new Set([0, 3, 6, 8, 11, 14, 16, 19, 22, 24, 27, 30]);
const CLAP = new Set([4, 12, 20, 28]);
const DHOL = new Set([7, 10, 15, 23, 26, 31]);

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicOn = false;
    this.musicTimer = null;
    this.musicStep = 0;
    this.nextNoteTime = 0;
    this.enabled = true;
    this.paused = false;
    this.engine = null;
    this._lastEngineState = { speedRatio: 0, boost: false, offroad: false, active: false };
    this.stepDur = 60 / 124 / 4;
  }

  unlock() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.enabled ? 0.8 : 0;
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -16;
        comp.knee.value = 22;
        comp.ratio.value = 5;
        comp.attack.value = 0.004;
        comp.release.value = 0.2;
        this.master.connect(comp);
        comp.connect(this.ctx.destination);
        // shared noise buffer
        const len = Math.floor(this.ctx.sampleRate * 1.2);
        this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      this._syncMusic();
      return true;
    } catch {
      return false;
    }
  }

  setEnabled(on) {
    this.enabled = !!on;
    if (this.master && this.ctx) {
      const t = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.setTargetAtTime(this.enabled ? 0.8 : 0, t, 0.04);
    }
    this._syncMusic();
  }

  // ---------- low level synthesis ----------
  _toneAt(t, { freq, endFreq = null, dur = 0.2, type = 'sine', vol = 0.2, attack = 0.005, filter = null, filterEnd = null }) {
    if (!this.ctx || !this.master) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let last = g;
    if (filter) {
      const f = this.ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(filter, t);
      if (filterEnd) f.frequency.exponentialRampToValueAtTime(filterEnd, t + dur);
      f.Q.value = 1.2;
      g.connect(f);
      last = f;
    }
    osc.connect(g);
    last.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  _noiseAt(t, { dur = 0.2, vol = 0.2, type = 'lowpass', freq = 1200, freqEnd = null, q = 0.9, attack = 0.004 }) {
    if (!this.ctx || !this.noiseBuf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    if (freqEnd) f.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), t + dur);
    f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start(t);
    src.stop(t + dur + 0.03);
  }

  // ---------- music ----------
  startMusic() {
    this.musicOn = true;
    if (this.ctx && !this.paused && this.enabled) {
      if (this.nextNoteTime < this.ctx.currentTime) this.nextNoteTime = this.ctx.currentTime + 0.06;
      this._syncMusic();
    }
  }

  stopMusic() {
    this.musicOn = false;
    this._syncMusic();
  }

  _syncMusic() {
    const should = !!(this.musicOn && this.enabled && !this.paused && this.ctx);
    if (should && !this.musicTimer) {
      this.nextNoteTime = Math.max(this.nextNoteTime, this.ctx.currentTime + 0.06);
      this.musicTimer = setInterval(() => this._scheduleMusic(), 25);
    } else if (!should && this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  _scheduleMusic() {
    if (!this.ctx) return;
    if (this.nextNoteTime < this.ctx.currentTime - 0.1) this.nextNoteTime = this.ctx.currentTime + 0.05;
    while (this.nextNoteTime < this.ctx.currentTime + 0.12) {
      this._musicStep(this.musicStep % 32, this.nextNoteTime);
      this.nextNoteTime += this.stepDur;
      this.musicStep++;
    }
  }

  _musicStep(step, t) {
    const bass = BASS[step];
    if (bass != null) {
      this._toneAt(t, { freq: midi(bass), dur: this.stepDur * 1.7, type: 'triangle', vol: 0.155, filter: 520 });
      this._toneAt(t, { freq: midi(bass + 12), dur: this.stepDur * 0.9, type: 'sine', vol: 0.035 });
    }
    const lead = LEAD[step];
    if (lead != null) {
      this._toneAt(t, { freq: midi(lead), dur: this.stepDur * 0.92, type: 'square', vol: 0.024, filter: 1500, attack: 0.01 });
      this._toneAt(t, { freq: midi(lead) * 2.005, dur: this.stepDur * 0.7, type: 'triangle', vol: 0.018, attack: 0.008 });
    }
    if (KICK.has(step)) {
      this._toneAt(t, { freq: 125, endFreq: 42, dur: 0.15, type: 'sine', vol: 0.2, attack: 0.003 });
    }
    if (DHOL.has(step)) {
      this._toneAt(t, { freq: 190, endFreq: 78, dur: 0.1, type: 'triangle', vol: 0.12, attack: 0.003 });
      this._noiseAt(t, { dur: 0.07, vol: 0.07, type: 'bandpass', freq: 950, q: 1.4 });
    }
    if (CLAP.has(step)) {
      this._noiseAt(t, { dur: 0.11, vol: 0.11, type: 'bandpass', freq: 1900, q: 0.9 });
    }
    if (step % 2 === 1) {
      this._noiseAt(t, { dur: 0.035, vol: step % 4 === 3 ? 0.035 : 0.022, type: 'highpass', freq: 6800 });
    }
    if (step === 0 || step === 16) {
      this._noiseAt(t, { dur: 0.7, vol: 0.03, type: 'highpass', freq: 5200, attack: 0.12 });
    }
  }

  // ---------- engine ----------
  _ensureEngine() {
    if (this.engine || !this.ctx) return;
    const ctx = this.ctx;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    filter.Q.value = 1.1;
    const o1 = ctx.createOscillator();
    o1.type = 'sawtooth';
    o1.frequency.value = 75;
    const o2 = ctx.createOscillator();
    o2.type = 'square';
    o2.frequency.value = 37;
    const o3 = ctx.createOscillator();
    o3.type = 'triangle';
    o3.frequency.value = 151;
    const g2 = ctx.createGain();
    g2.gain.value = 0.55;
    const g3 = ctx.createGain();
    g3.gain.value = 0.22;
    o1.connect(filter);
    o2.connect(g2);
    g2.connect(filter);
    o3.connect(g3);
    g3.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    o1.start();
    o2.start();
    o3.start();
    this.engine = { gain, filter, o1, o2, o3 };
  }

  startEngine() {
    this.unlock();
    this._ensureEngine();
    this._lastEngineState = { ...this._lastEngineState, active: true };
    this._applyEngine(this._lastEngineState);
  }

  setEngine(state) {
    this._lastEngineState = { ...this._lastEngineState, ...state, active: state.active !== false };
    this._applyEngine(this._lastEngineState);
  }

  _applyEngine(state) {
    if (!this.engine || !this.ctx) return;
    const t = this.ctx.currentTime;
    const engine = this.engine;
    const sr = Math.max(0, Math.min(1.4, state.speedRatio || 0));
    const boost = !!state.boost;
    const active = !!state.active && !this.paused && this.enabled && this.musicOn;
    const f = 62 + sr * 132 + (boost ? 58 : 0);
    engine.o1.frequency.setTargetAtTime(f, t, 0.06);
    engine.o2.frequency.setTargetAtTime(f * 0.5, t, 0.06);
    engine.o3.frequency.setTargetAtTime(f * 2.01 + (state.offroad ? Math.sin(t * 34) * 12 : 0), t, 0.05);
    engine.filter.frequency.setTargetAtTime(300 + sr * 1350 + (boost ? 1500 : 0), t, 0.08);
    const vol = active ? (boost ? 0.085 : 0.032 + sr * 0.046) : 0;
    engine.gain.gain.setTargetAtTime(vol, t, 0.08);
  }

  stopEngine() {
    this._lastEngineState = { ...this._lastEngineState, active: false };
    this._applyEngine(this._lastEngineState);
  }

  setPaused(paused) {
    this.paused = !!paused;
    this._applyEngine(this._lastEngineState);
    this._syncMusic();
  }

  // ---------- sound effects ----------
  play(name) {
    if (!this.ctx || !this.enabled) return;
    try {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      const t = this.ctx.currentTime + 0.005;
      switch (name) {
        case 'countdown':
          this._toneAt(t, { freq: 520, dur: 0.14, type: 'square', vol: 0.075, filter: 2200 });
          break;
        case 'go':
          this._toneAt(t, { freq: 880, dur: 0.42, type: 'square', vol: 0.085, filter: 3000 });
          this._toneAt(t, { freq: 1320, dur: 0.34, type: 'triangle', vol: 0.07 });
          break;
        case 'click':
          this._toneAt(t, { freq: 760, endFreq: 980, dur: 0.05, type: 'square', vol: 0.05, filter: 1800 });
          break;
        case 'back':
          this._toneAt(t, { freq: 560, endFreq: 340, dur: 0.09, type: 'triangle', vol: 0.08 });
          break;
        case 'select':
          this._toneAt(t, { freq: 660, dur: 0.07, type: 'triangle', vol: 0.08 });
          this._toneAt(t + 0.07, { freq: 990, dur: 0.09, type: 'triangle', vol: 0.08 });
          break;
        case 'pickup_chai': {
          const notes = [659, 880, 1109, 1319];
          notes.forEach((f, i) => this._toneAt(t + i * 0.055, { freq: f, dur: 0.16, type: 'triangle', vol: 0.11 }));
          this._noiseAt(t, { dur: 0.25, vol: 0.035, type: 'highpass', freq: 5200, attack: 0.05 });
          break;
        }
        case 'pickup_shield': {
          const notes = [440, 660, 880, 1320];
          notes.forEach((f, i) => this._toneAt(t + i * 0.06, { freq: f, dur: 0.22, type: 'sine', vol: 0.11 }));
          this._noiseAt(t + 0.05, { dur: 0.3, vol: 0.03, type: 'bandpass', freq: 2600, q: 2 });
          break;
        }
        case 'parcel': {
          const notes = [523, 659, 784, 1047];
          notes.forEach((f, i) => this._toneAt(t + i * 0.055, { freq: f, dur: 0.2, type: 'triangle', vol: 0.1 }));
          this._toneAt(t, { freq: 131, endFreq: 196, dur: 0.22, type: 'sawtooth', vol: 0.05, filter: 900 });
          break;
        }
        case 'parcel_spawn':
          this._toneAt(t, { freq: 740, dur: 0.12, type: 'triangle', vol: 0.06 });
          this._toneAt(t + 0.1, { freq: 988, dur: 0.16, type: 'triangle', vol: 0.055 });
          break;
        case 'punch':
          this._noiseAt(t, { dur: 0.13, vol: 0.28, type: 'lowpass', freq: 1900, freqEnd: 240 });
          this._toneAt(t, { freq: 150, endFreq: 52, dur: 0.19, type: 'sine', vol: 0.34 });
          this._toneAt(t, { freq: 320, endFreq: 130, dur: 0.06, type: 'square', vol: 0.07, filter: 1000 });
          break;
        case 'swing':
          this._noiseAt(t, { dur: 0.12, vol: 0.09, type: 'bandpass', freq: 700, freqEnd: 1900, q: 1.6, attack: 0.02 });
          break;
        case 'block':
          this._toneAt(t, { freq: 1320, endFreq: 760, dur: 0.18, type: 'triangle', vol: 0.11 });
          this._noiseAt(t, { dur: 0.06, vol: 0.08, type: 'highpass', freq: 4500 });
          break;
        case 'crash':
          this._noiseAt(t, { dur: 0.38, vol: 0.36, type: 'lowpass', freq: 1100, freqEnd: 140 });
          this._toneAt(t, { freq: 95, endFreq: 36, dur: 0.34, type: 'sine', vol: 0.4 });
          this._noiseAt(t + 0.03, { dur: 0.12, vol: 0.12, type: 'bandpass', freq: 2600, q: 1.2 });
          break;
        case 'boost':
          this._noiseAt(t, { dur: 0.55, vol: 0.18, type: 'bandpass', freq: 480, freqEnd: 3400, q: 1.1, attack: 0.04 });
          this._toneAt(t, { freq: 150, endFreq: 560, dur: 0.5, type: 'sawtooth', vol: 0.07, filter: 1200, filterEnd: 3200 });
          this._toneAt(t + 0.05, { freq: 900, endFreq: 1400, dur: 0.3, type: 'triangle', vol: 0.05 });
          break;
        case 'rumble':
          this._noiseAt(t, { dur: 0.14, vol: 0.08, type: 'lowpass', freq: 260 });
          break;
        case 'win': {
          const notes = [523, 659, 784, 1047, 1319, 1568];
          notes.forEach((f, i) => {
            this._toneAt(t + i * 0.11, { freq: f, dur: 0.34, type: 'triangle', vol: 0.12 });
            this._toneAt(t + i * 0.11, { freq: f * 0.5, dur: 0.22, type: 'square', vol: 0.035, filter: 1800 });
          });
          this._noiseAt(t + 0.55, { dur: 0.5, vol: 0.045, type: 'highpass', freq: 5200, attack: 0.08 });
          break;
        }
        case 'lose': {
          const notes = [392, 330, 262, 196];
          notes.forEach((f, i) => this._toneAt(t + i * 0.16, { freq: f, dur: 0.3, type: 'sawtooth', vol: 0.065, filter: 800 }));
          this._toneAt(t, { freq: 98, endFreq: 62, dur: 0.7, type: 'triangle', vol: 0.12 });
          break;
        }
        default:
          break;
      }
    } catch {
      /* audio failures should never break the game */
    }
  }
}
