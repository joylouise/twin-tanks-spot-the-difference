// Synthesized sound: no audio files, just WebAudio oscillators shaped into
// chimes, bubbles and a soft underwater pad. Everything is optional and mutable.

export class TankAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.padNodes = null;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.ctx.destination);
    return true;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.5;
  }

  tone(freq, when, dur, type, gain, slideTo) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(gain || 0.2, t + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(env).connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  found(combo) {
    if (!this.ensure()) return;
    const base = 660 * Math.pow(1.0595, Math.min(combo, 8));
    this.tone(base, 0, 0.35, 'sine', 0.22);
    this.tone(base * 1.5, 0.07, 0.4, 'sine', 0.18);
    this.tone(base * 2, 0.14, 0.5, 'triangle', 0.12);
    this.bubble(0.02);
  }

  miss() {
    if (!this.ensure()) return;
    this.tone(196, 0, 0.22, 'triangle', 0.16, 147);
    this.tone(98, 0.02, 0.25, 'sine', 0.12);
  }

  hint() {
    if (!this.ensure()) return;
    this.tone(1175, 0, 0.3, 'sine', 0.14, 1568);
    this.tone(1568, 0.12, 0.45, 'sine', 0.12);
  }

  bubble(delay) {
    if (!this.ctx) return;
    const f = 500 + Math.random() * 500;
    this.tone(f, delay || 0, 0.18, 'sine', 0.05, f * 1.9);
  }

  click() {
    if (!this.ensure()) return;
    this.tone(880, 0, 0.08, 'triangle', 0.08);
    this.bubble(0.01);
  }

  win() {
    if (!this.ensure()) return;
    const notes = [523, 659, 784, 1047, 784, 1047, 1319];
    notes.forEach((n, i) => this.tone(n, i * 0.13, 0.55, 'triangle', 0.16));
    for (let i = 0; i < 6; i++) this.bubble(i * 0.11);
  }

  startPad() {
    if (!this.ensure() || this.padNodes) return;
    const ctx = this.ctx;
    const gain = ctx.createGain();
    gain.gain.value = 0.035;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const oscs = [110, 164.8, 220].map((f) => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = f;
      o.connect(filter);
      o.start();
      return o;
    });
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.07;
    lfoGain.gain.value = 160;
    lfo.connect(lfoGain).connect(filter.frequency);
    lfo.start();
    filter.connect(gain).connect(this.master);
    this.padNodes = { oscs, lfo, gain };
  }
}
