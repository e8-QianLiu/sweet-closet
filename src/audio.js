// Procedural Web Audio: looping BGM bed + responsive SFX, no external assets.
export class GameAudio {
  constructor() {
    this.ctx = null; this.muted = false;
    this.master = null; this.musicBus = null; this.sfxBus = null;
    this.timer = null; this.nextNote = 0; this.step = 0; this.bpm = 96;
  }

  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -12; comp.ratio.value = 6; comp.attack.value = 0.003; comp.release.value = 0.2;
      this.master = this.ctx.createGain(); this.master.gain.value = this.muted ? 0 : 0.9;
      this.musicBus = this.ctx.createGain(); this.musicBus.gain.value = 0.15;
      this.sfxBus = this.ctx.createGain(); this.sfxBus.gain.value = 0.34;
      this.musicBus.connect(comp); this.sfxBus.connect(comp); comp.connect(this.master); this.master.connect(this.ctx.destination);
      this.nextNote = this.ctx.currentTime + 0.06;
      this.timer = setInterval(() => this.schedule(), 25);
    } catch {}
  }

  setMuted(m) {
    this.muted = m;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.02);
  }

  schedule() {
    if (!this.ctx) return;
    const spb = 60 / this.bpm / 2;
    const chords = [
      [261.63, 329.63, 392.00], [293.66, 349.23, 440.00],
      [220.00, 261.63, 329.63], [196.00, 246.94, 293.66],
    ];
    while (this.nextNote < this.ctx.currentTime + 0.12) {
      const chord = chords[Math.floor(this.step / 8) % chords.length];
      const t = this.nextNote;
      if (this.step % 2 === 0) this.tone(chord[0] / 2, t, spb * 1.8, 'sine', 0.22, this.musicBus);
      const note = chord[(this.step * 3) % chord.length] * 2;
      this.tone(note, t, spb * 0.85, 'triangle', 0.12, this.musicBus);
      if (this.step % 4 === 2) this.tone(chord[2] * 2, t, spb * 0.6, 'sine', 0.07, this.musicBus);
      this.step++; this.nextNote += spb;
    }
  }

  tone(freq, t, dur, type, gain, bus) {
    if (!this.ctx) return;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(bus); o.start(t); o.stop(t + dur + 0.02);
  }

  blip(freq = 660, dur = 0.12, type = 'triangle', gain = 0.3, slide = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(60, freq + slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.sfxBus); o.start(t); o.stop(t + dur + 0.02);
  }

  dress() { this.blip(520, 0.16, 'triangle', 0.28, 320); setTimeout(() => this.blip(780, 0.12, 'sine', 0.2, 160), 70); }
  tab() { this.blip(480, 0.07, 'sine', 0.18, 90); }
  photo() { this.blip(880, 0.09, 'square', 0.16, -200); setTimeout(() => this.blip(1180, 0.1, 'sine', 0.16, 100), 80); }
  shuffle() { [0, 1, 2, 3].forEach((i) => setTimeout(() => this.blip(440 + i * 110, 0.1, 'triangle', 0.2, 80), i * 55)); }
  reset() { this.blip(360, 0.18, 'sine', 0.2, -160); }
  hint() { this.blip(620, 0.1, 'sine', 0.2, 120); setTimeout(() => this.blip(760, 0.1, 'sine', 0.16, 80), 90); }
  win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.blip(f, 0.18, 'triangle', 0.24, 40), i * 110)); }
  fail() { this.blip(330, 0.2, 'sine', 0.18, -90); setTimeout(() => this.blip(260, 0.24, 'sine', 0.16, -70), 150); }
  star() { [784, 988, 1319].forEach((f, i) => setTimeout(() => this.blip(f, 0.12, 'sine', 0.18, 30), i * 80)); }
}
