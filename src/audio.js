// Procedural Web Audio: lyrical G-major piano-and-strings ballad BGM + responsive SFX, no external assets.
const NOTE = {
  A2: 110.00, B2: 123.47, C3: 130.81, D3: 146.83, E3: 164.81, Fs3: 185.00, G3: 196.00,
  A3: 220.00, B3: 246.94, C4: 261.63, D4: 293.66, E4: 329.63, Fs4: 369.99, G4: 392.00,
  A4: 440.00, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, Fs5: 739.99, G5: 783.99,
};

const N = NOTE;

// 16-bar lyrical ballad progression (8 eighth-note steps per bar).
const SCORE = [
  { bass: N.G3,  pad: [N.D4, N.A4, N.B4],  arp: [N.G3, N.D4, N.A4, N.B4, N.D5, N.B4, N.A4, N.D4],  mel: [[0, N.B4, 3.2, 0.85], [3, N.D5, 1.4, 0.80], [4, N.G5, 3.8, 0.92]] },
  { bass: N.Fs3, pad: [N.D4, N.Fs4, N.A4], arp: [N.Fs3, N.D4, N.A4, N.D5, N.Fs5, N.D5, N.A4, N.D4], mel: [[0, N.Fs5, 3.2, 0.88], [3, N.E5, 1.4, 0.78], [4, N.D5, 3.6, 0.85]] },
  { bass: N.E3,  pad: [N.B3, N.Fs4, N.G4], arp: [N.E3, N.B3, N.Fs4, N.G4, N.B4, N.G4, N.Fs4, N.B3], mel: [[0, N.B4, 2.8, 0.80], [3, N.D5, 1.4, 0.76], [4, N.E5, 3.6, 0.86]] },
  { bass: N.D3,  pad: [N.B3, N.Fs4, N.A4], arp: [N.D3, N.B3, N.Fs4, N.A4, N.B4, N.A4, N.Fs4, N.B3], mel: [[0, N.D5, 4.2, 0.82], [6, N.B4, 1.8, 0.72]] },
  { bass: N.C3,  pad: [N.G3, N.D4, N.E4],  arp: [N.C3, N.G3, N.D4, N.E4, N.G4, N.E4, N.D4, N.G3],  mel: [[0, N.E5, 3.2, 0.88], [3, N.D5, 1.4, 0.78], [4, N.C5, 2.0, 0.82], [6, N.B4, 1.8, 0.76]] },
  { bass: N.B2,  pad: [N.G3, N.D4, N.G4],  arp: [N.B2, N.G3, N.D4, N.G4, N.B4, N.G4, N.D4, N.G3],  mel: [[0, N.D5, 3.4, 0.85], [4, N.B4, 2.2, 0.78], [6, N.G4, 1.8, 0.72]] },
  { bass: N.A2,  pad: [N.E3, N.B3, N.C4],  arp: [N.A2, N.E3, N.B3, N.C4, N.E4, N.C4, N.B3, N.E3],  mel: [[0, N.A4, 2.2, 0.78], [2, N.B4, 2.0, 0.82], [4, N.C5, 2.0, 0.86], [6, N.E5, 1.8, 0.84]] },
  { bass: N.D3,  pad: [N.A3, N.C4, N.Fs4], arp: [N.D3, N.A3, N.D4, N.G4, N.A4, N.Fs4, N.D4, N.A3], mel: [[0, N.D5, 5.5, 0.82], [6, N.D5, 1.6, 0.74]] },
  { bass: N.C3,  pad: [N.G3, N.D4, N.E4],  arp: [N.C3, N.G3, N.D4, N.E4, N.B4, N.E4, N.D4, N.G3],  mel: [[0, N.G5, 3.2, 0.95], [3, N.Fs5, 1.4, 0.84], [4, N.E5, 2.0, 0.88], [6, N.D5, 1.8, 0.82]] },
  { bass: N.C3,  pad: [N.A3, N.D4, N.Fs4], arp: [N.C3, N.A3, N.D4, N.Fs4, N.A4, N.Fs4, N.D4, N.A3], mel: [[0, N.E5, 2.2, 0.90], [2, N.Fs5, 2.0, 0.92], [4, N.D5, 3.6, 0.85]] },
  { bass: N.B2,  pad: [N.Fs3, N.A3, N.D4], arp: [N.B2, N.Fs3, N.A3, N.D4, N.Fs4, N.D4, N.A3, N.Fs3], mel: [[0, N.Fs5, 3.2, 0.90], [3, N.E5, 1.4, 0.82], [4, N.D5, 2.0, 0.84], [6, N.B4, 1.8, 0.78]] },
  { bass: N.E3,  pad: [N.B3, N.Fs4, N.G4], arp: [N.E3, N.B3, N.Fs4, N.G4, N.B4, N.G4, N.Fs4, N.B3], mel: [[0, N.E5, 4.4, 0.88], [6, N.D5, 1.8, 0.76]] },
  { bass: N.A2,  pad: [N.E3, N.B3, N.C4],  arp: [N.A2, N.E3, N.B3, N.C4, N.E4, N.C4, N.B3, N.E3],  mel: [[0, N.C5, 2.2, 0.84], [2, N.B4, 2.0, 0.80], [4, N.C5, 2.0, 0.86], [6, N.E5, 1.8, 0.88]] },
  { bass: N.D3,  pad: [N.A3, N.C4, N.G4],  arp: [N.D3, N.A3, N.C4, N.G4, N.A4, N.G4, N.C4, N.A3],  mel: [[0, N.D5, 3.2, 0.86], [3, N.C5, 1.4, 0.80], [4, N.A4, 3.4, 0.78]] },
  { bass: N.G3,  pad: [N.D4, N.A4, N.B4],  arp: [N.G3, N.D4, N.A4, N.B4, N.D5, N.B4, N.A4, N.D4],  mel: [[0, N.B4, 2.4, 0.82], [2, N.D5, 2.2, 0.84], [4, N.G5, 3.8, 0.86]] },
  { bass: N.G3,  pad: [N.D4, N.A4, N.B4],  arp: [N.G3, N.D4, N.A4, N.B4, N.A4, N.D4, N.A3, N.D4],  mel: [[0, N.D5, 5.0, 0.76]] },
];

export class GameAudio {
  constructor() {
    this.ctx = null; this.muted = false;
    this.master = null; this.musicBus = null; this.sfxBus = null;
    this.timer = null; this.nextNote = 0; this.step = 0; this.bpm = 68;
  }

  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();

      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.01; comp.release.value = 0.25;

      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.9;

      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = 0.24;

      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = 0.32;

      // Warm low-pass shaping + dual-tap damped echo/reverb send for concert-hall warmth.
      const musicTone = this.ctx.createBiquadFilter();
      musicTone.type = 'lowpass';
      musicTone.frequency.value = 2800;
      musicTone.Q.value = 0.6;

      const wetGain = this.ctx.createGain();
      wetGain.gain.value = 0.26;

      const delay1 = this.ctx.createDelay(1.0);
      delay1.delayTime.value = 0.27;
      const lpf1 = this.ctx.createBiquadFilter();
      lpf1.type = 'lowpass';
      lpf1.frequency.value = 1650;
      const fb1 = this.ctx.createGain();
      fb1.gain.value = 0.26;
      delay1.connect(lpf1);
      lpf1.connect(fb1);
      fb1.connect(delay1);
      lpf1.connect(wetGain);

      const delay2 = this.ctx.createDelay(1.0);
      delay2.delayTime.value = 0.41;
      const lpf2 = this.ctx.createBiquadFilter();
      lpf2.type = 'lowpass';
      lpf2.frequency.value = 1350;
      const fb2 = this.ctx.createGain();
      fb2.gain.value = 0.24;
      delay2.connect(lpf2);
      lpf2.connect(fb2);
      fb2.connect(delay2);
      lpf2.connect(wetGain);

      this.musicBus.connect(musicTone);
      musicTone.connect(comp);
      musicTone.connect(delay1);
      musicTone.connect(delay2);
      wetGain.connect(comp);

      this.sfxBus.connect(comp);
      comp.connect(this.master);
      this.master.connect(this.ctx.destination);

      this.nextNote = this.ctx.currentTime + 0.06;
      this.timer = setInterval(() => this.schedule(), 25);
    } catch {}
  }

  setMuted(m) {
    this.muted = m;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.02);
  }

  schedule() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    if (this.nextNote < this.ctx.currentTime - 0.25) {
      this.nextNote = this.ctx.currentTime + 0.06;
    }
    const spb = 60 / this.bpm / 2;
    while (this.nextNote < this.ctx.currentTime + 0.14) {
      const barIdx = Math.floor(this.step / 8) % SCORE.length;
      const stepInBar = this.step % 8;
      const bar = SCORE[barIdx];
      const t = this.nextNote;

      if (stepInBar === 0) {
        this.pad(bar.pad, t, spb * 8.4, 0.055);
        this.piano(bar.bass, t, spb * 4.2, 0.20);
      }
      if (stepInBar === 4) {
        this.piano(bar.bass, t, spb * 3.8, 0.14);
      }
      if (!(barIdx === 15 && stepInBar >= 6)) {
        this.piano(bar.arp[stepInBar], t, spb * 2.2, stepInBar % 4 === 0 ? 0.13 : 0.095);
      }
      for (const m of bar.mel) {
        if (m[0] === stepInBar) this.lead(m[1], t, spb * m[2], 0.15 * m[3]);
      }

      this.step++;
      this.nextNote += spb;
    }
  }

  pad(freqs, t, dur, gain) {
    if (!this.ctx) return;
    const t0 = Math.max(t, this.ctx.currentTime);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 880;
    filter.Q.value = 0.5;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + 0.65);
    env.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain * 0.75), t0 + dur * 0.72);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    filter.connect(env);
    env.connect(this.musicBus);

    for (const f of freqs) {
      const o1 = this.ctx.createOscillator();
      o1.type = 'sine';
      o1.frequency.setValueAtTime(f, t0);
      o1.detune.setValueAtTime(-3, t0);
      o1.connect(filter);
      o1.start(t0);
      o1.stop(t0 + dur + 0.05);

      const o2 = this.ctx.createOscillator();
      const sub = this.ctx.createGain();
      o2.type = 'triangle';
      o2.frequency.setValueAtTime(f, t0);
      o2.detune.setValueAtTime(3, t0);
      sub.gain.value = 0.35;
      o2.connect(sub);
      sub.connect(filter);
      o2.start(t0);
      o2.stop(t0 + dur + 0.05);
    }
  }

  piano(freq, t, dur, gain) {
    if (!this.ctx) return;
    const t0 = Math.max(t, this.ctx.currentTime);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(2400, freq * 4.5), t0);
    filter.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.5), t0 + dur);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + 0.022);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    const o1 = this.ctx.createOscillator();
    o1.type = 'sine';
    o1.frequency.setValueAtTime(freq, t0);
    o1.connect(filter);

    const o2 = this.ctx.createOscillator();
    const h2 = this.ctx.createGain();
    o2.type = 'triangle';
    o2.frequency.setValueAtTime(freq * 2, t0);
    h2.gain.setValueAtTime(0.22, t0);
    h2.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(0.05, dur * 0.55));
    o2.connect(h2);
    h2.connect(filter);

    filter.connect(env);
    env.connect(this.musicBus);

    o1.start(t0);
    o2.start(t0);
    o1.stop(t0 + dur + 0.04);
    o2.stop(t0 + dur + 0.04);
  }

  lead(freq, t, dur, gain) {
    if (!this.ctx) return;
    const t0 = Math.max(t, this.ctx.currentTime);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 2100;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + 0.055);
    env.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain * 0.8), t0 + Math.max(0.08, dur * 0.35));
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    const o1 = this.ctx.createOscillator();
    o1.type = 'sine';
    o1.frequency.setValueAtTime(freq, t0);
    o1.connect(filter);

    const o2 = this.ctx.createOscillator();
    const triGain = this.ctx.createGain();
    o2.type = 'triangle';
    o2.frequency.setValueAtTime(freq, t0);
    triGain.gain.value = 0.22;
    o2.connect(triGain);
    triGain.connect(filter);

    const o3 = this.ctx.createOscillator();
    const airGain = this.ctx.createGain();
    o3.type = 'sine';
    o3.frequency.setValueAtTime(freq * 2, t0);
    airGain.gain.value = 0.07;
    o3.connect(airGain);
    airGain.connect(filter);

    let lfo = null;
    if (dur >= 0.7) {
      lfo = this.ctx.createOscillator();
      const vibGain = this.ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(4.6, t0);
      vibGain.gain.setValueAtTime(0, t0);
      vibGain.gain.linearRampToValueAtTime(2.2, t0 + Math.min(0.45, dur * 0.5));
      lfo.connect(vibGain);
      vibGain.connect(o1.frequency);
      vibGain.connect(o2.frequency);
    }

    filter.connect(env);
    env.connect(this.musicBus);

    o1.start(t0);
    o2.start(t0);
    o3.start(t0);
    o1.stop(t0 + dur + 0.05);
    o2.stop(t0 + dur + 0.05);
    o3.stop(t0 + dur + 0.05);
    if (lfo) {
      lfo.start(t0);
      lfo.stop(t0 + dur + 0.05);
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
  gachaOpen() { [392, 494, 587, 740, 784, 988, 1175].forEach((f, i) => setTimeout(() => this.blip(f, 0.24, 'triangle', 0.2, 20), i * 65)); }
  badgeUnlock() { [587, 740, 880, 1175].forEach((f, i) => setTimeout(() => this.blip(f, 0.28, 'sine', 0.22, 15), i * 85)); }
}
