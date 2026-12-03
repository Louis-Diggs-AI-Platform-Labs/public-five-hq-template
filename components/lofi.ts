'use client';
// A tiny R&B lofi generator, built with the Web Audio API.
// Everything is synthesized live in your browser: original, royalty-free, no streaming, no account.
//   • Rhodes-style electric piano chords (maj9 / m9 / 13 voicings) with tremolo + reverb
//   • Round sine bass, swung boom-bap drums (kick, snare, hats), soft vinyl crackle
//   • Ducks (gets quieter) while you talk or K.I.N. speaks
// Note: browsers only start audio after a tap, and phones pause it when the screen locks.

type Ctx = AudioContext;

const BPM = 72;
const SWING = 0.6; // 0.5 = straight, higher = lazier
// Key of D. Each bar: bass root + chord voicing (MIDI note numbers)
const PROGRESSION: { bass: number; chord: number[] }[] = [
  { bass: 43, chord: [59, 62, 66, 69] }, // Gmaj9  (B D F# A)
  { bass: 42, chord: [57, 61, 64, 68] }, // F#m9-ish (A C# E G#)
  { bass: 40, chord: [55, 59, 62, 66] }, // Em9  (G B D F#)
  { bass: 45, chord: [62, 64, 67, 71] }, // A13sus (D E G B)
];
const PENTA = [74, 76, 78, 81, 83, 86]; // D major pentatonic, upper register
const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

export class LofiEngine {
  private ctx: Ctx | null = null;
  private master!: GainNode;
  private duckGain!: GainNode;
  private keys!: GainNode;
  private drums!: GainNode;
  private reverb!: ConvolverNode;
  private noise!: AudioBuffer;
  private timer: ReturnType<typeof setInterval> | null = null;
  private nextTime = 0;
  private step = 0; // 16th-note counter
  private crackle: AudioBufferSourceNode | null = null;
  volume = 0.35; // 0..1 (user setting)
  playing = false;

  private build(ctx: Ctx) {
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.duckGain = ctx.createGain();
    const warm = ctx.createBiquadFilter(); // "lofi" darkening
    warm.type = 'lowpass';
    warm.frequency.value = 3200;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -20;
    comp.ratio.value = 3;
    this.master.connect(this.duckGain).connect(warm).connect(comp).connect(ctx.destination);

    // Reverb from a generated impulse response
    this.reverb = ctx.createConvolver();
    const len = ctx.sampleRate * 2.4;
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    this.reverb.buffer = ir;
    const wet = ctx.createGain();
    wet.gain.value = 0.35;
    this.reverb.connect(wet).connect(this.master);

    // Keys bus with tremolo
    this.keys = ctx.createGain();
    this.keys.gain.value = 0.5;
    const trem = ctx.createOscillator();
    const tremDepth = ctx.createGain();
    trem.frequency.value = 4.2;
    tremDepth.gain.value = 0.12;
    trem.connect(tremDepth).connect(this.keys.gain);
    trem.start();
    this.keys.connect(this.master);
    this.keys.connect(this.reverb);

    this.drums = ctx.createGain();
    this.drums.gain.value = 0.55;
    this.drums.connect(this.master);

    // Shared noise buffer (snare, hats, crackle)
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const n = this.noise.getChannelData(0);
    for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;

    // Vinyl crackle + hiss loop
    const cr = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const c = cr.getChannelData(0);
    for (let i = 0; i < c.length; i++) {
      c[i] = (Math.random() * 2 - 1) * 0.015; // hiss
      if (Math.random() < 0.0009) c[i] += (Math.random() * 2 - 1) * 0.9; // pops
    }
    this.crackle = ctx.createBufferSource();
    this.crackle.buffer = cr;
    this.crackle.loop = true;
    const crF = ctx.createBiquadFilter();
    crF.type = 'bandpass';
    crF.frequency.value = 3000;
    crF.Q.value = 0.6;
    const crG = ctx.createGain();
    crG.gain.value = 0.12;
    this.crackle.connect(crF).connect(crG).connect(this.master);
    this.crackle.start();
  }

  private rhodes(midi: number, t: number, dur: number, vel: number) {
    const ctx = this.ctx!;
    const f = hz(midi) * (1 + (Math.random() - 0.5) * 0.002);
    const out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(0.16 * vel, t + 0.012);
    out.gain.exponentialRampToValueAtTime(0.06 * vel, t + 0.5);
    out.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.8);
    const body = ctx.createOscillator();
    body.type = 'sine';
    body.frequency.value = f;
    const bell = ctx.createOscillator(); // the "tine" sparkle
    bell.type = 'sine';
    bell.frequency.value = f * 2.0;
    const bellG = ctx.createGain();
    bellG.gain.setValueAtTime(0.35 * vel, t);
    bellG.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    body.connect(out);
    bell.connect(bellG).connect(out);
    out.connect(this.keys);
    body.start(t);
    bell.start(t);
    body.stop(t + dur + 1);
    bell.stop(t + 0.4);
  }

  private bass(midi: number, t: number, dur: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = hz(midi);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 380;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.5, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(lp).connect(g).connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  private kick(t: number, vel = 1) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(115, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.13);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.9 * vel, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
    o.connect(g).connect(this.drums);
    o.start(t);
    o.stop(t + 0.4);
  }

  private noiseHit(t: number, type: BiquadFilterType, freq: number, gain: number, decay: number) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    src.connect(f).connect(g).connect(this.drums);
    src.start(t, Math.random() * 1.5);
    src.stop(t + decay + 0.02);
  }

  private snare(t: number, vel = 1) {
    this.noiseHit(t, 'bandpass', 1900, 0.42 * vel, 0.19);
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = 185;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.18 * vel, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    o.connect(g).connect(this.drums);
    o.start(t);
    o.stop(t + 0.1);
  }

  private schedule(step: number, t: number) {
    const s16 = step % 16;
    const bar = Math.floor(step / 16) % PROGRESSION.length;
    const { bass, chord } = PROGRESSION[bar];
    const beat = 60 / BPM;

    // Drums (boom-bap): kick 1, "a" of 2, 3-and; snare 2 and 4; swung 8th hats
    if (s16 === 0) this.kick(t);
    if (s16 === 7) this.kick(t, 0.6);
    if (s16 === 10) this.kick(t, 0.85);
    if (s16 === 4 || s16 === 12) this.snare(t);
    if (s16 === 15 && Math.random() < 0.3) this.snare(t, 0.25); // ghost note
    if (s16 % 2 === 0) this.noiseHit(t, 'highpass', 7500, s16 % 4 === 0 ? 0.08 : 0.05, 0.05);

    // Keys: chord on 1 and a lazy re-strike on the "and" of 2
    if (s16 === 0) chord.forEach((n, i) => this.rhodes(n, t + i * 0.012, beat * 1.8, 0.9));
    if (s16 === 6) chord.slice(1).forEach((n, i) => this.rhodes(n, t + i * 0.01, beat * 1.2, 0.55));

    // Bass: root on 1, a passing note before the change
    if (s16 === 0) this.bass(bass, t, beat * 1.6);
    if (s16 === 11) this.bass(bass + (Math.random() < 0.5 ? 7 : 5), t, beat * 0.6);

    // Sparse melody on bars 2 and 4
    if ((bar === 1 || bar === 3) && (s16 === 8 || s16 === 14) && Math.random() < 0.45) {
      this.rhodes(PENTA[Math.floor(Math.random() * PENTA.length)], t, beat * 0.9, 0.5);
    }
  }

  private tick = () => {
    const ctx = this.ctx!;
    const sixteenth = 60 / BPM / 4;
    while (this.nextTime < ctx.currentTime + 0.15) {
      const swing = this.step % 2 === 1 ? (SWING - 0.5) * 2 * sixteenth : 0;
      this.schedule(this.step, this.nextTime + swing);
      this.nextTime += sixteenth;
      this.step++;
    }
  };

  async start() {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AC();
      this.build(this.ctx);
    }
    // Without a prior tap, browsers keep audio suspended; don't wait on it. unlock() finishes the job.
    this.ctx.resume().catch(() => {});
    this.nextTime = this.ctx.currentTime + 0.1;
    if (!this.timer) this.timer = setInterval(this.tick, 25);
    this.playing = true;
    this.setVolume(this.volume);
  }

  /** True once the browser actually lets sound out. */
  get audible() {
    return this.ctx?.state === 'running';
  }

  /** Call from inside a tap/click/key handler: browsers only allow sound to start there. */
  unlock() {
    if (!this.ctx || !this.playing) return Promise.resolve();
    this.nextTime = Math.max(this.nextTime, this.ctx.currentTime + 0.05);
    return this.ctx.resume().catch(() => {});
  }

  stop() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setTargetAtTime(0, t, 0.25);
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.playing = false;
    setTimeout(() => {
      if (!this.playing) this.ctx?.suspend();
    }, 1200);
  }

  setVolume(v: number) {
    this.volume = v;
    if (!this.ctx || !this.playing) return;
    // Kept deliberately quiet: full slider = background level, not party level.
    this.master.gain.setTargetAtTime(Math.pow(v, 1.5) * 0.5, this.ctx.currentTime, 0.2);
  }

  /** 1 = normal, 0 = silent. Used while you talk (mic) or K.I.N. speaks. */
  duck(level: number) {
    if (!this.ctx) return;
    this.duckGain.gain.setTargetAtTime(level, this.ctx.currentTime, 0.15);
  }
}
