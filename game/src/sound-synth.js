// sound-synth.js — original WebAudio harbour sounds. No audio files.
// Card slides are filtered noise, counters chime, hits thump like a hull,
// and a slow two-oscillator swell loops underneath as night-harbour air.

export class SoundSynth {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.ambientNodes = null;
  }

  /** Must be called from a user gesture at least once. */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.ctx.destination);
    this.startAmbient();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone(freq, { type = 'sine', dur = 0.25, gain = 0.2, slideTo = null, delay = 0 } = {}) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    env.gain.setValueAtTime(0, t0);
    env.gain.linearRampToValueAtTime(gain, t0 + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(env).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noise({ dur = 0.18, gain = 0.15, from = 2400, to = 500, delay = 0 } = {}) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 0.9;
    filter.frequency.setValueAtTime(from, t0);
    filter.frequency.exponentialRampToValueAtTime(Math.max(60, to), t0 + dur);
    const env = this.ctx.createGain();
    env.gain.value = gain;
    src.connect(filter).connect(env).connect(this.master);
    src.start(t0);
  }

  deal() { this.noise({ dur: 0.14, gain: 0.12, from: 3200, to: 900 }); }
  select() { this.tone(660, { type: 'triangle', dur: 0.09, gain: 0.08 }); }
  play() {
    this.noise({ dur: 0.16, gain: 0.16, from: 2000, to: 420 });
    this.tone(196, { type: 'triangle', dur: 0.16, gain: 0.12 });
  }
  counter() {
    this.tone(880, { dur: 0.3, gain: 0.14 });
    this.tone(1318, { dur: 0.38, gain: 0.12, delay: 0.07 });
    this.tone(1760, { dur: 0.45, gain: 0.08, delay: 0.14 });
  }
  sync() {
    this.tone(523, { type: 'triangle', dur: 0.35, gain: 0.12 });
    this.tone(784, { type: 'triangle', dur: 0.45, gain: 0.12, delay: 0.1 });
  }
  flip() { this.noise({ dur: 0.12, gain: 0.1, from: 1200, to: 2600 }); }
  hit(big = false) {
    this.tone(big ? 72 : 96, { type: 'sine', dur: 0.5, gain: 0.4, slideTo: 42 });
    this.noise({ dur: 0.3, gain: 0.2, from: 700, to: 120 });
  }
  heal() { this.tone(587, { dur: 0.3, gain: 0.1, slideTo: 880 }); }
  error() { this.tone(160, { type: 'square', dur: 0.12, gain: 0.05 }); }
  winSting() {
    [392, 523, 659, 784, 1046].forEach((f, i) =>
      this.tone(f, { type: 'triangle', dur: 0.6, gain: 0.16, delay: i * 0.13 }));
    this.noise({ dur: 0.8, gain: 0.05, from: 5000, to: 6000, delay: 0.4 });
  }
  loseTone() {
    [330, 262, 196, 147].forEach((f, i) =>
      this.tone(f, { type: 'triangle', dur: 0.7, gain: 0.14, delay: i * 0.2 }));
  }
  bell() {
    this.tone(1046, { dur: 1.1, gain: 0.1 });
    this.tone(1568, { dur: 0.8, gain: 0.05 });
  }

  startAmbient() {
    if (!this.ctx || this.ambientNodes) return;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.035;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const a = this.ctx.createOscillator();
    a.type = 'sine';
    a.frequency.value = 98;
    const b = this.ctx.createOscillator();
    b.type = 'sine';
    b.frequency.value = 147.5;
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 0.018;
    lfo.connect(lfoGain).connect(gain.gain);
    a.connect(filter);
    b.connect(filter);
    filter.connect(gain).connect(this.master);
    a.start(); b.start(); lfo.start();
    this.ambientNodes = { a, b, lfo, gain };
  }
}
