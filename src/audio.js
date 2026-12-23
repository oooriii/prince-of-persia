// Procedural Web Audio API synthesizer for authentic retro-cinematic sound effects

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

  swordSwing() {
    this._noise(0.1, 0.09, 1700, 'bandpass');
    this._tone(320, 0.09, 'triangle', 0.05, 140);
  }

  swordParry() {
    this._tone(1480, 0.14, 'square', 0.09, 980);
    this._tone(2150, 0.11, 'triangle', 0.08, 1700);
    this._noise(0.09, 0.11, 4200, 'highpass');
  }

  hit() {
    this._tone(150, 0.16, 'sawtooth', 0.15, 55);
    this._noise(0.13, 0.14, 520, 'lowpass');
  }

  potion(big = false) {
    // Persian Phrygian-dominant chime (D - Eb - F# - G - A)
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

  death() {
    const notes = [293.66, 277.18, 233.08, 196.0, 146.83];
    notes.forEach((n, idx) => {
      this._tone(n, 0.24, 'sawtooth', 0.09, n * 0.94, idx * 0.14);
    });
  }
}

export const sound = new SoundEngine();
