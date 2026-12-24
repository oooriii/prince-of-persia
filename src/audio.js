// Procedural Web Audio API synthesizer for authentic retro-cinematic sound effects & Persian motifs

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(muted) {
    this.muted = muted;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  _ready() {
    if (this.muted) return false;
    if (!this.ctx) this.init();
    return Boolean(this.ctx && this.ctx.state === 'running');
  }

  _tone(freq, duration, type = 'triangle', gainVal = 0.14, freqEnd = null, delay = 0) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  _noise(duration, gainVal = 0.12, filterFreq = 1200, filterType = 'bandpass', delay = 0) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime + delay;
    const sampleCount = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  step(careful = false) {
    this._noise(careful ? 0.035 : 0.055, careful ? 0.04 : 0.075, careful ? 700 : 520, 'lowpass');
  }

  heavyStep() {
    this._tone(78, 0.12, 'triangle', 0.13, 38);
    this._noise(0.09, 0.09, 260, 'lowpass');
  }

  jump() {
    this._tone(160, 0.11, 'sine', 0.07, 290);
    this._noise(0.07, 0.04, 900, 'bandpass');
  }

  land(heavy = false) {
    this._tone(heavy ? 95 : 130, heavy ? 0.16 : 0.08, 'triangle', heavy ? 0.16 : 0.09, 42);
    this._noise(heavy ? 0.14 : 0.06, heavy ? 0.14 : 0.07, 360, 'lowpass');
  }

  grab() {
    this._noise(0.06, 0.08, 600, 'lowpass');
    this._tone(145, 0.06, 'triangle', 0.08, 110);
  }

  plate() {
    this._tone(190, 0.07, 'square', 0.09, 120);
    this._noise(0.08, 0.09, 450, 'bandpass', 0.02);
  }

  gateMove() {
    this._noise(0.18, 0.07, 380, 'bandpass');
    this._tone(110, 0.16, 'sawtooth', 0.045, 130);
  }

  gateSlam() {
    this._tone(90, 0.18, 'sawtooth', 0.13, 38);
    this._noise(0.18, 0.16, 420, 'lowpass');
  }

  looseShake() {
    this._noise(0.09, 0.06, 800, 'bandpass');
    this._tone(150, 0.06, 'triangle', 0.05, 115);
  }

  looseCrash() {
    this._noise(0.24, 0.18, 520, 'lowpass');
    this._tone(85, 0.22, 'sawtooth', 0.11, 35);
  }

  spikes() {
    this._noise(0.1, 0.14, 3400, 'highpass');
    this._tone(920, 0.11, 'sawtooth', 0.09, 280);
  }

  chomper() {
    this._noise(0.12, 0.16, 2200, 'bandpass');
    this._tone(260, 0.12, 'square', 0.11, 80);
  }

  swordDraw() {
    this._tone(780, 0.18, 'sawtooth', 0.06, 1650);
    this._noise(0.16, 0.08, 3600, 'highpass');
  }

  swordSwing(heavy = false) {
    this._noise(heavy ? 0.15 : 0.1, heavy ? 0.12 : 0.085, heavy ? 1100 : 1750, 'bandpass');
    this._tone(heavy ? 210 : 320, heavy ? 0.14 : 0.09, 'triangle', heavy ? 0.08 : 0.05, heavy ? 90 : 140);
  }

  swordBlock() {
    // Passive guard block clang
    this._tone(1020, 0.11, 'square', 0.08, 720);
    this._noise(0.07, 0.09, 3200, 'highpass');
  }

  swordParry() {
    // Perfect parry bright metallic ring!
    this._tone(1560, 0.18, 'square', 0.09, 1080);
    this._tone(2340, 0.16, 'triangle', 0.09, 1860);
    this._noise(0.1, 0.12, 4600, 'highpass');
  }

  hit(heavy = false) {
    this._tone(heavy ? 110 : 150, heavy ? 0.22 : 0.16, 'sawtooth', heavy ? 0.18 : 0.15, 45);
    this._noise(heavy ? 0.18 : 0.13, heavy ? 0.16 : 0.14, 480, 'lowpass');
  }

  potion(big = false) {
    const notes = big ? [293.66, 311.13, 369.99, 440, 587.33] : [369.99, 440, 587.33];
    notes.forEach((n, idx) => {
      this._tone(n, 0.18, 'triangle', 0.11, null, idx * 0.085);
    });
  }

  swordPickup() {
    const notes = [293.66, 369.99, 440, 587.33, 622.25, 739.99];
    notes.forEach((n, idx) => {
      this._tone(n, 0.22, 'triangle', 0.12, null, idx * 0.095);
    });
  }

  mirrorShatter() {
    this._noise(0.32, 0.18, 4200, 'highpass');
    const shimmer = [880, 1174.66, 1396.91, 1760, 1318.51];
    shimmer.forEach((f, idx) => {
      this._tone(f, 0.24, 'triangle', 0.09, f * 0.88, idx * 0.045);
    });
    this._tone(146.83, 0.55, 'sawtooth', 0.08, 110, 0.05);
  }

  shadowTaunt() {
    const seq = [440, 415.3, 369.99, 311.13];
    seq.forEach((f, idx) => {
      this._tone(f, 0.14, 'triangle', 0.09, null, idx * 0.075);
    });
  }

  shadowMerge() {
    const chord = [293.66, 369.99, 440, 587.33, 739.99, 880];
    chord.forEach((f, idx) => {
      this._tone(f, 0.55, 'triangle', 0.1, null, idx * 0.07);
      this._tone(f * 0.5, 0.6, 'sine', 0.06, null, idx * 0.07);
    });
  }

  introTheme() {
    // Dramatic Persian Phrygian-dominant opening (D - Eb - F# - G - A - Bb)
    const seq = [
      [293.66, 0.35],
      [311.13, 0.25],
      [369.99, 0.4],
      [311.13, 0.25],
      [293.66, 0.45],
      [220.0, 0.35],
      [293.66, 0.6],
    ];
    let t = 0;
    for (const [f, d] of seq) {
      this._tone(f, d, 'triangle', 0.095, null, t);
      this._tone(f * 0.5, d * 1.1, 'sine', 0.06, null, t);
      t += d * 0.92;
    }
  }

  interludeTheme(tense = false) {
    const seq = tense
      ? [[220, 0.25], [233.08, 0.25], [277.18, 0.32], [233.08, 0.25], [220, 0.45]]
      : [[293.66, 0.22], [369.99, 0.22], [440, 0.28], [466.16, 0.22], [440, 0.42]];
    let t = 0;
    for (const [f, d] of seq) {
      this._tone(f, d, 'triangle', 0.085, null, t);
      this._tone(f * 0.5, d, 'sine', 0.05, null, t);
      t += d * 0.9;
    }
  }

  levelClear() {
    const melody = [
      [293.66, 0.16],
      [311.13, 0.16],
      [369.99, 0.18],
      [440.0, 0.2],
      [587.33, 0.34],
      [554.37, 0.16],
      [587.33, 0.45],
    ];
    let t = 0;
    for (const [freq, dur] of melody) {
      this._tone(freq, dur, 'triangle', 0.12, null, t);
      this._tone(freq * 0.5, dur, 'sine', 0.07, null, t);
      t += dur * 0.85;
    }
  }

  victoryTheme() {
    const melody = [
      [293.66, 0.22],
      [369.99, 0.22],
      [440.0, 0.24],
      [587.33, 0.32],
      [554.37, 0.18],
      [587.33, 0.22],
      [739.99, 0.55],
    ];
    let t = 0;
    for (const [freq, dur] of melody) {
      this._tone(freq, dur, 'triangle', 0.12, null, t);
      this._tone(freq * 0.5, dur, 'sine', 0.075, null, t);
      t += dur * 0.88;
    }
  }

  death() {
    const notes = [293.66, 277.18, 233.08, 196.0, 146.83];
    notes.forEach((n, idx) => {
      this._tone(n, 0.24, 'sawtooth', 0.09, n * 0.94, idx * 0.14);
    });
  }
}

export const sound = new SoundEngine();
