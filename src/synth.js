export class FoleySynth {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.lastImpulse = 0;
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playPickaxe(params, combo = 1, rawMode = false) {
    const ctx = this.ensureContext();
    this.lastImpulse = rawMode ? 0.25 : 1.0;
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const pitch = rawMode ? 1.0 : params.audioPitch * (1 + Math.min(8, combo) * 0.045);
    const bright = rawMode ? 0.05 : params.harmonicBright / 100;

    // 1. Low stone thud
    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(145 * pitch, now);
    thud.frequency.exponentialRampToValueAtTime(42, now + 0.14);
    thudGain.gain.setValueAtTime(rawMode ? 0.1 : 0.24, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    thud.connect(thudGain);
    thudGain.connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.17);

    if (rawMode) return;

    // 2. Rock crunch noise burst
    this.noiseBurst(ctx, now, 0.11, 900 + bright * 2400, 0.14);

    // 3. Crystal harmonic chime
    if (bright > 0.08) {
      [740, 1110, 1480].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = i === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq * pitch, now + 0.01);
        g.gain.setValueAtTime((0.08 * bright) / (i + 1), now + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 0.34 / (i * 0.4 + 1));
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + 0.01);
        osc.stop(now + 0.36);
      });
    }
  }

  playJump(params, rawMode = false) {
    const ctx = this.ensureContext();
    this.lastImpulse = rawMode ? 0.2 : 0.72;
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const pitch = rawMode ? 1.0 : params.audioPitch;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = rawMode ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(190 * pitch, now);
    osc.frequency.exponentialRampToValueAtTime((rawMode ? 320 : 520) * pitch, now + 0.14);
    g.gain.setValueAtTime(rawMode ? 0.08 : 0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);

    if (!rawMode && params.trailAmount > 10) {
      this.noiseBurst(ctx, now, 0.08, 1200, 0.06);
    }
  }

  playLand(params, rawMode = false) {
    const ctx = this.ensureContext();
    this.lastImpulse = rawMode ? 0.15 : 0.55;
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(110 * (rawMode ? 1 : params.audioPitch), now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.09);
    g.gain.setValueAtTime(rawMode ? 0.06 : 0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  playAnvil(params, rawMode = false) {
    const ctx = this.ensureContext();
    this.lastImpulse = rawMode ? 0.3 : 1.0;
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const pitch = rawMode ? 1 : params.audioPitch;
    const bright = rawMode ? 0.1 : params.harmonicBright / 100;

    // Metallic inharmonic ring
    const partials = rawMode ? [440] : [412, 864, 1390, 2110];
    partials.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f * pitch, now);
      const amp = idx === 0 ? 0.18 : (0.11 * (0.3 + bright)) / idx;
      g.gain.setValueAtTime(amp, now);
      g.gain.exponentialRampToValueAtTime(0.0007, now + (rawMode ? 0.18 : 1.15 / (idx * 0.45 + 1)));
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.2);
    });

    if (!rawMode) {
      this.noiseBurst(ctx, now, 0.07, 2200, 0.12);
    }
  }

  playLanternFlare(params, rawMode = false) {
    const ctx = this.ensureContext();
    this.lastImpulse = 0.6;
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    this.noiseBurst(ctx, now, 0.22, rawMode ? 450 : 750 * params.audioPitch, 0.12);
  }

  playCoin(params, streak = 1, rawMode = false) {
    const ctx = this.ensureContext();
    this.lastImpulse = rawMode ? 0.18 : 0.68;
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
    const base = scale[(streak - 1) % scale.length] * (rawMode ? 1 : params.audioPitch);
    [base, base * 1.5].forEach((f, i) => {
      const t = now + i * 0.055;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(rawMode ? 0.06 : 0.12, t);
      g.gain.exponentialRampToValueAtTime(0.0008, t + (rawMode ? 0.1 : 0.28));
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  playChestOpen(params, rawMode = false) {
    const ctx = this.ensureContext();
    this.lastImpulse = rawMode ? 0.25 : 1.0;
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const pitch = rawMode ? 1 : params.audioPitch;
    const bright = rawMode ? 0.05 : params.harmonicBright / 100;

    // Lid latch pop
    this.noiseBurst(ctx, now, 0.09, 680, rawMode ? 0.06 : 0.14);
    if (rawMode) return;

    // Rising harp/bell treasure arpeggio
    const notes = [392.0, 493.88, 587.33, 783.99, 987.77];
    notes.forEach((f, idx) => {
      const t = now + 0.04 + idx * 0.065;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f * pitch, t);
      g.gain.setValueAtTime(0.09 * (0.45 + bright * 0.75), t);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.75);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.8);
    });
  }

  noiseBurst(ctx, now, duration, cutoffHz, volume) {
    const len = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(cutoffHz, now);
    filter.Q.value = 1.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(volume, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    src.start(now);
  }
}
