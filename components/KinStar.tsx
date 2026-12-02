'use client';
/**
 * K.I.N. — "birth and evolution of a star" voice-assistant visual.
 * Single-file React + HTML5 Canvas component. No dependencies besides React.
 *
 *   Idle       → slow-drifting star dust on deep space (#04040A)
 *   Listening  → blue/violet nebula gas swirling toward the center, driven by the user's voice
 *   Thinking   → gravitational collapse: dense, fast-spinning white-hot core + orbital energy rings
 *   Speaking   → ignition: a radiant star whose radius, plasma ripples, flares and colour
 *                (yellow-gold → orange-red on peaks) follow the AI's audio amplitude
 *
 * Usage
 *   <KinStar state="listening" getLevel={() => micLevel} />        // driven by your app
 *   <KinStar controls />                                            // stand-alone test lab
 *
 * Props
 *   state     current assistant state (optional — without it the built-in buttons drive it)
 *   getLevel  () => 0..1 audio amplitude, read every frame (mic while listening, AI voice while speaking)
 *   controls  show the test panel: state buttons, simulated voice-wave generator, live mic input
 *
 * Rendering uses additive blending (globalCompositeOperation = 'lighter') and exponential
 * smoothing on every parameter, so all state changes blend instead of jumping.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

export type KinState = 'idle' | 'listening' | 'thinking' | 'speaking';

interface Props {
  state?: KinState;
  getLevel?: () => number;
  controls?: boolean;
  /** Called whenever the displayed state changes (e.g. via the test buttons). */
  onShownChange?: (s: KinState) => void;
  className?: string;
  style?: React.CSSProperties;
}

const STATES: { id: KinState; label: string }[] = [
  { id: 'idle', label: 'Idle' },
  { id: 'listening', label: 'Listening' },
  { id: 'thinking', label: 'Thinking' },
  { id: 'speaking', label: 'AI Speaking' },
];

// ── math helpers ────────────────────────────────────────────────────────
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (cur: number, target: number, rate: number, dt: number) => cur + (target - cur) * (1 - Math.exp(-rate * dt));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const TAU = Math.PI * 2;

interface Particle {
  x: number; y: number; vx: number; vy: number;
  hx: number; hy: number;       // "home" position in the dust field
  seed: number; seed2: number;  // per-particle randomness
  phase: number;
  kick: number;                 // outward impulse from solar flares
}

interface Flare { a: number; life: number; max: number; h: number; w: number; hue: number; dir: number }

/** Pre-rendered soft glow sprites, one per hue/saturation bucket (fast to draw). */
function makeSpriteCache() {
  const cache = new Map<string, HTMLCanvasElement>();
  return (hue: number, sat: number) => {
    const hb = ((Math.round(hue / 8) * 8) % 360 + 360) % 360;
    const sb = Math.round(sat / 25) * 25;
    const key = hb + ':' + sb;
    let c = cache.get(key);
    if (!c) {
      c = document.createElement('canvas');
      c.width = c.height = 64;
      const g = c.getContext('2d')!;
      const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, `hsla(${hb},${sb}%,97%,1)`);
      grad.addColorStop(0.18, `hsla(${hb},${sb}%,78%,0.85)`);
      grad.addColorStop(0.45, `hsla(${hb},${sb}%,58%,0.28)`);
      grad.addColorStop(1, `hsla(${hb},${sb}%,50%,0)`);
      g.fillStyle = grad;
      g.fillRect(0, 0, 64, 64);
      cache.set(key, c);
    }
    return c;
  };
}

/** Speech-like amplitude: syllables (~5 Hz) inside phrases, with pauses between phrases. */
function makeVoiceSimulator() {
  let t = 0, phraseLeft = 2, pauseLeft = 0, syl = 0, sylRate = 5, sylAmp = 0.8;
  return (dt: number) => {
    t += dt;
    if (pauseLeft > 0) {
      pauseLeft -= dt;
      if (pauseLeft <= 0) phraseLeft = 1.2 + Math.random() * 2.4;
      return 0.02 * Math.random();
    }
    phraseLeft -= dt;
    if (phraseLeft <= 0) {
      pauseLeft = 0.25 + Math.random() * 0.6;
      return 0;
    }
    syl += dt * sylRate;
    if (syl >= 1) {
      syl -= 1;
      sylRate = 3.5 + Math.random() * 3.5;
      sylAmp = 0.35 + Math.random() * 0.65;
    }
    const shape = Math.pow(Math.sin(Math.PI * syl), 1.6);
    const emphasis = 0.75 + 0.25 * Math.sin(t * 1.3);
    return clamp(shape * sylAmp * emphasis + 0.04 * Math.random());
  };
}

export default function KinStar({ state, getLevel, controls = false, onShownChange, className = '', style }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const meterRef = useRef<HTMLCanvasElement>(null);

  // Test-panel state
  const [manual, setManual] = useState<KinState | null>(state ? null : 'idle');
  const [sim, setSim] = useState(false);
  const [mic, setMic] = useState(false);
  const [micError, setMicError] = useState('');

  // Refs read by the animation loop (no React re-render per frame)
  const live = useRef({ state: state ?? 'idle', manual: manual as KinState | null, sim, getLevel, micLevel: 0 });
  live.current.state = state ?? 'idle';
  live.current.manual = manual;
  live.current.sim = sim;
  live.current.getLevel = getLevel;

  // ── optional live mic input (test panel) ───────────────────────────────
  const micStop = useRef<() => void>(() => {});
  const toggleMic = useCallback(async () => {
    if (mic) {
      micStop.current();
      setMic(false);
      return;
    }
    try {
      setMicError('');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AC();
      const src = ctx.createMediaStreamSource(stream);
      const an = ctx.createAnalyser();
      an.fftSize = 1024;
      src.connect(an);
      const buf = new Float32Array(an.fftSize);
      let raf = 0;
      const tick = () => {
        an.getFloatTimeDomainData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
        live.current.micLevel = clamp(Math.sqrt(sum / buf.length) * 5.5);
        raf = requestAnimationFrame(tick);
      };
      tick();
      micStop.current = () => {
        cancelAnimationFrame(raf);
        stream.getTracks().forEach((t) => t.stop());
        ctx.close();
        live.current.micLevel = 0;
      };
      setMic(true);
    } catch {
      setMicError('Microphone not available or permission denied.');
    }
  }, [mic]);
  useEffect(() => () => micStop.current(), []);

  // ── animation engine ───────────────────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current!;
    const wrap = wrapRef.current!;
    const ctx = canvas.getContext('2d')!;
    const sprite = makeSpriteCache();
    const simVoice = makeVoiceSimulator();
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let W = 0, H = 0, R = 0, dpr = 1;
    let particles: Particle[] = [];
    let bg: HTMLCanvasElement | null = null;
    const flares: Flare[] = [];
    const history: number[] = new Array(140).fill(0);

    // Smoothed scene parameters
    const P = { dust: 1, nebula: 0, collapse: 0, star: 0, level: 0, heat: 0, spin: 0, starR: 0, ring: 0 };
    let t = 0, last = performance.now(), raf = 0, prevLevel = 0;

    function resize() {
      const r = wrap.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(50, r.width);
      H = Math.max(50, r.height);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = W + 'px';
      canvas.style.height = H + 'px';
      R = Math.min(W, H) * 0.5;
      const count = Math.round(clamp((W * H) / 520, 120, reduced ? 350 : 950));
      particles = Array.from({ length: count }, () => {
        const hx = (Math.random() - 0.5) * W * 1.1;
        const hy = (Math.random() - 0.5) * H * 1.1;
        return { x: hx, y: hy, vx: 0, vy: 0, hx, hy, seed: Math.random(), seed2: Math.random(), phase: Math.random() * TAU, kick: 0 };
      });
      // Distant background stars, rendered once
      bg = document.createElement('canvas');
      bg.width = canvas.width;
      bg.height = canvas.height;
      const b = bg.getContext('2d')!;
      b.fillStyle = '#04040A';
      b.fillRect(0, 0, bg.width, bg.height);
      for (let i = 0; i < (W * H) / 1800; i++) {
        b.fillStyle = `rgba(${200 + Math.random() * 55},${210 + Math.random() * 45},255,${0.15 + Math.random() * 0.5})`;
        const s = Math.random() < 0.08 ? 1.6 : 0.9;
        b.fillRect(Math.random() * bg.width, Math.random() * bg.height, s * dpr, s * dpr);
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(bg, 0, 0);
    }
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    resize();

    function frame(now: number) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt;
      const L = live.current;
      const S: KinState = L.manual ?? L.state;

      // ── input level ──
      let raw = 0;
      if (L.micLevel > 0.001 && (S === 'listening' || S === 'speaking')) raw = L.micLevel;
      else if (L.sim && (S === 'listening' || S === 'speaking')) raw = simVoice(dt);
      else if (L.getLevel && (S === 'listening' || S === 'speaking')) raw = clamp(L.getLevel());
      P.level = ease(P.level, raw, raw > P.level ? 22 : 7, dt);
      history.push(P.level);
      history.shift();

      // ── state targets, smoothly approached ──
      const tgt = { dust: 0.02, nebula: 0, collapse: 0, star: 0 };
      if (S === 'idle') tgt.dust = 1;
      if (S === 'listening') tgt.nebula = 1;
      if (S === 'thinking') tgt.collapse = 1;
      if (S === 'speaking') tgt.star = 1;
      P.dust = ease(P.dust, tgt.dust, 1.4, dt);
      P.nebula = ease(P.nebula, tgt.nebula, 2.2, dt);
      P.collapse = ease(P.collapse, tgt.collapse, S === 'thinking' ? 2.6 : 2.0, dt);
      P.star = ease(P.star, tgt.star, S === 'speaking' ? 3.2 : 1.3, dt);
      P.heat = ease(P.heat, P.level, 5, dt);
      P.spin = ease(P.spin, S === 'thinking' ? 1 : S === 'speaking' ? 0.35 : 0, 1.8, dt);
      P.ring = ease(P.ring, S === 'thinking' ? 1 : 0, 3, dt);
      const coreR = R * 0.065;
      const targetStarR = R * (0.2 + 0.14 * P.level);
      P.starR = ease(P.starR, S === 'speaking' ? targetStarR : coreR * 0.6, S === 'speaking' ? 9 : 2, dt);

      // ── background with soft motion trails ──
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = reduced ? 1 : 0.32;
      if (bg) ctx.drawImage(bg, 0, 0);
      ctx.globalAlpha = 1;
      ctx.setTransform(dpr, 0, 0, dpr, W * dpr * 0.5, H * dpr * 0.5); // origin at centre
      ctx.globalCompositeOperation = 'lighter';

      const scale = Math.max(R / 300, 0.22);
      const wSum = P.dust + P.nebula + P.collapse + P.star + 1e-4;

      // ── particles ──
      for (const p of particles) {
        const r = Math.hypot(p.x, p.y) + 0.001;
        const ux = p.x / r, uy = p.y / r;       // radial unit

        // Idle dust: drift around a slowly wandering home position
        p.hx += Math.sin(t * 0.05 + p.phase) * 2 * dt * scale;
        p.hy += Math.cos(t * 0.04 + p.phase * 1.3) * 2 * dt * scale;
        const dvx = (p.hx - p.x) * 0.25 + Math.sin(p.y * 0.012 + t * 0.2 + p.phase) * 6 * scale;
        const dvy = (p.hy - p.y) * 0.25 + Math.cos(p.x * 0.012 + t * 0.17 + p.phase) * 6 * scale;

        // Nebula: gas swirling in, pulled tighter by the user's voice
        const rN = R * (0.22 + 0.68 * p.seed) * (1 - 0.38 * P.level);
        const wN = (0.18 + 0.55 * P.level) * (1.3 - p.seed * 0.6);
        const nvx = ux * (rN - r) * 1.1 + Math.sin(t * 0.7 + p.phase) * 6 * scale;
        const nvy = uy * (rN - r) * 1.1 + Math.cos(t * 0.6 + p.phase) * 6 * scale;

        // Collapse: tight, fast orbits around the core
        const rC = coreR * (1.25 + 3.2 * p.seed * p.seed);
        const wC = 3.2 + 5.5 * (1 - p.seed);
        const cvx = ux * (rC - r) * 4;
        const cvy = uy * (rC - r) * 4;

        // Star: orbiting disk, plus flare kicks flinging material outward
        const rS = P.starR * (1.35 + 2.4 * p.seed) + p.kick * R * 0.5;
        const wS = 0.9 + 1.4 * (1 - p.seed);
        const svx = ux * (rS - r) * 2.2;
        const svy = uy * (rS - r) * 2.2;
        p.kick = Math.max(0, p.kick - dt * 0.9);

        const vx = (dvx * P.dust + nvx * P.nebula + cvx * P.collapse + svx * P.star) / wSum;
        const vy = (dvy * P.dust + nvy * P.nebula + cvy * P.collapse + svy * P.star) / wSum;
        const resp = 2.5 + 4 * (P.collapse + P.star);
        p.vx += (vx - p.vx) * Math.min(1, dt * resp);
        p.vy += (vy - p.vy) * Math.min(1, dt * resp);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        // Orbital spin: rotate exactly (no outward drift), fastest close in during collapse
        const omega = (wN * P.nebula + wC * P.collapse * clamp((rC * 2.5) / r, 0.15, 1) + wS * P.star) / wSum;
        if (omega) {
          const ca = Math.cos(omega * dt), sa = Math.sin(omega * dt);
          const nx = p.x * ca - p.y * sa;
          p.y = p.x * sa + p.y * ca;
          p.x = nx;
        }

        // Colour + size, blended across stages
        const nW = P.nebula / wSum, cW = P.collapse / wSum, sW = P.star / wSum, dW = P.dust / wSum;
        const hueDust = 210 + p.seed2 * 40;
        const hueNeb = 195 + p.seed2 * 95; // blue → violet
        const hueStar = 40 - 28 * P.heat - p.seed2 * 12;
        const hue = hueDust * dW + hueNeb * nW + 45 * cW + hueStar * sW;
        const sat = 35 * dW + 85 * nW + 10 * cW + 100 * sW;
        const twinkle = 0.65 + 0.35 * Math.sin(t * (1 + p.seed * 3) + p.phase);
        let size = (1.1 + p.seed2 * 1.6) * dW + (5 + p.seed2 * 13) * nW * (1 + 0.5 * P.level) + (1.4 + p.seed2 * 1.4) * cW + (1.6 + p.seed2 * 2.2) * sW;
        let alpha = 0.55 * twinkle * dW + (0.09 + 0.08 * P.level) * nW + 0.9 * cW + 0.75 * sW;
        // Hide particles that sit inside the star body
        if (P.star > 0.05 && r < P.starR * 1.05) alpha *= 0.25;
        size *= scale;
        if (alpha < 0.01) continue;
        const s = size * 4;
        ctx.globalAlpha = clamp(alpha);
        ctx.drawImage(sprite(hue, sat), p.x - s / 2, p.y - s / 2, s, s);
      }
      ctx.globalAlpha = 1;

      // ── small sizes (e.g. the 66px avatar): keep a faint protostar so K.I.N. is visible at rest ──
      if (R < 80) {
        const pr = R * (0.32 + 0.05 * Math.sin(t * 1.6));
        const g0 = ctx.createRadialGradient(0, 0, 0, 0, 0, pr);
        g0.addColorStop(0, `rgba(255,236,200,${0.55 * P.dust})`);
        g0.addColorStop(0.35, `rgba(255,140,120,${0.22 * P.dust})`);
        g0.addColorStop(1, 'rgba(140,90,255,0)');
        ctx.fillStyle = g0;
        ctx.beginPath();
        ctx.arc(0, 0, pr, 0, TAU);
        ctx.fill();
      }

      // ── nebula core glow (listening) ──
      if (P.nebula > 0.01) {
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 0.55);
        g.addColorStop(0, `hsla(250,90%,70%,${0.16 * P.nebula * (0.6 + P.level)})`);
        g.addColorStop(0.5, `hsla(215,90%,55%,${0.07 * P.nebula})`);
        g.addColorStop(1, 'hsla(220,90%,50%,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, R * 0.55, 0, TAU);
        ctx.fill();
      }

      // ── collapsing white-hot core + orbital energy rings (thinking) ──
      const coreVis = P.collapse * (1 - P.star * 0.85);
      if (coreVis > 0.01) {
        const flick = 1 + 0.08 * Math.sin(t * 31) + 0.05 * Math.sin(t * 17.3);
        const cr = coreR * flick;
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, cr * 4);
        g.addColorStop(0, `rgba(255,255,255,${coreVis})`);
        g.addColorStop(0.18, `rgba(235,245,255,${0.9 * coreVis})`);
        g.addColorStop(0.4, `rgba(160,200,255,${0.35 * coreVis})`);
        g.addColorStop(1, 'rgba(120,160,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, cr * 4, 0, TAU);
        ctx.fill();
      }
      if (P.ring > 0.01) {
        const rings = [
          { r: 3.4, tilt: 0.3, squash: 0.32, speed: 4.2, hue: 190 },
          { r: 4.8, tilt: -0.9, squash: 0.26, speed: -3.1, hue: 210 },
          { r: 6.4, tilt: 1.25, squash: 0.38, speed: 2.4, hue: 260 },
        ];
        for (const rg of rings) {
          ctx.save();
          ctx.rotate(rg.tilt + t * 0.15 * Math.sign(rg.speed));
          ctx.scale(1, rg.squash);
          ctx.lineWidth = 1.6 * scale / rg.squash * 0.5;
          ctx.setLineDash([R * 0.05, R * 0.03, R * 0.012, R * 0.03]);
          ctx.lineDashOffset = -t * rg.speed * R * 0.08;
          ctx.strokeStyle = `hsla(${rg.hue},100%,80%,${0.65 * P.ring})`;
          ctx.beginPath();
          ctx.arc(0, 0, coreR * rg.r, 0, TAU);
          ctx.stroke();
          // faint continuous ring underneath
          ctx.setLineDash([]);
          ctx.strokeStyle = `hsla(${rg.hue},100%,70%,${0.18 * P.ring})`;
          ctx.beginPath();
          ctx.arc(0, 0, coreR * rg.r, 0, TAU);
          ctx.stroke();
          ctx.restore();
        }
      }

      // ── the star (speaking) ──
      if (P.star > 0.01) {
        const lv = P.level, heat = P.heat;
        const hue = 44 - 32 * heat; // gold → orange-red
        const sr = Math.max(P.starR, coreR * 0.6);
        const vis = P.star;

        // Corona
        const coronaR = sr * (3.2 + 2.2 * lv);
        const cg = ctx.createRadialGradient(0, 0, sr * 0.6, 0, 0, coronaR);
        cg.addColorStop(0, `hsla(${hue},100%,64%,${0.62 * vis})`);
        cg.addColorStop(0.3, `hsla(${hue - 8},100%,56%,${0.26 * vis})`);
        cg.addColorStop(0.6, `hsla(${hue - 14},100%,50%,${0.08 * vis})`);
        cg.addColorStop(1, `hsla(${hue - 15},100%,50%,0)`);
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(0, 0, coronaR, 0, TAU);
        ctx.fill();

        // Plasma surface: rippling edge driven by amplitude
        const amp = 0.018 + 0.075 * lv;
        ctx.beginPath();
        const N = 120;
        for (let i = 0; i <= N; i++) {
          const a = (i / N) * TAU;
          const ripple =
            0.5 * Math.sin(6 * a + t * 3.1) + 0.3 * Math.sin(11 * a - t * 5.3 + 1.3) + 0.2 * Math.sin(19 * a + t * 8.7 + 0.4);
          const rr = sr * (1 + amp * ripple);
          if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
          else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        const bgd = ctx.createRadialGradient(-sr * 0.15, -sr * 0.15, 0, 0, 0, sr * 1.08);
        bgd.addColorStop(0, `hsla(${hue + 10},100%,97%,${vis})`);
        bgd.addColorStop(0.45, `hsla(${hue},100%,74%,${vis})`);
        bgd.addColorStop(0.85, `hsla(${hue - 10},100%,54%,${0.95 * vis})`);
        bgd.addColorStop(1, `hsla(${hue - 16},100%,45%,${0.6 * vis})`);
        ctx.fillStyle = bgd;
        ctx.fill();

        // Granulation: convection cells drifting across the surface
        for (let i = 0; i < 9; i++) {
          const a = i * 2.4 + t * (0.25 + i * 0.03);
          const d = sr * (0.25 + 0.45 * ((Math.sin(t * 0.6 + i) + 1) / 2));
          const gx = Math.cos(a) * d, gy = Math.sin(a) * d;
          const gr = sr * (0.22 + 0.1 * Math.sin(t * 2 + i));
          const gg = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
          gg.addColorStop(0, `hsla(${hue + 6},100%,85%,${0.22 * vis * (0.5 + lv)})`);
          gg.addColorStop(1, `hsla(${hue},100%,60%,0)`);
          ctx.fillStyle = gg;
          ctx.beginPath();
          ctx.arc(gx, gy, gr, 0, TAU);
          ctx.fill();
        }

        // Solar flares: spawn on vocal peaks
        const rising = lv - prevLevel;
        if (S === 'speaking' && lv > 0.45 && (rising > 0.012 || Math.random() < dt * lv * lv * 5) && flares.length < 7) {
          const a = Math.random() * TAU;
          flares.push({ a, life: 0, max: 0.7 + Math.random() * 0.9, h: 0.22 + lv * 0.55 + Math.random() * 0.2, w: 0.16 + Math.random() * 0.18, hue: hue - 14, dir: Math.random() < 0.5 ? -1 : 1 });
          for (const p of particles) {
            const pa = Math.atan2(p.y, p.x);
            let da = Math.abs(pa - a);
            if (da > Math.PI) da = TAU - da;
            if (da < 0.35 && Math.random() < 0.5) p.kick = Math.min(1.4, p.kick + 0.5 + lv);
          }
        }
        for (let i = flares.length - 1; i >= 0; i--) {
          const f = flares[i];
          f.life += dt;
          const k = f.life / f.max;
          if (k >= 1) {
            flares.splice(i, 1);
            continue;
          }
          const grow = Math.sin(Math.PI * Math.min(1, k * 1.2));
          const a0 = f.a - f.w, a1 = f.a + f.w;
          const peak = sr * (1 + f.h * grow);
          const cxp = Math.cos(f.a + f.dir * f.w * 0.5) * peak * 1.35;
          const cyp = Math.sin(f.a + f.dir * f.w * 0.5) * peak * 1.35;
          // Three strands: wide glow, hot body, bright core
          for (let pass = 0; pass < 3; pass++) {
            const off = (pass - 1) * f.w * 0.18;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a0 + off) * sr * 0.98, Math.sin(a0 + off) * sr * 0.98);
            ctx.quadraticCurveTo(cxp, cyp, Math.cos(a1 + off) * sr * 0.98, Math.sin(a1 + off) * sr * 0.98);
            ctx.lineWidth = [11, 5, 1.8][pass] * scale * (1 - k * 0.5);
            ctx.strokeStyle = `hsla(${f.hue + pass * 12},100%,${[52, 62, 85][pass]}%,${[0.22, 0.45, 0.85][pass] * (1 - k) * vis})`;
            ctx.stroke();
          }
          // Glow where the flare leaves the surface
          const fx = Math.cos(f.a) * sr, fy = Math.sin(f.a) * sr;
          const fg = ctx.createRadialGradient(fx, fy, 0, fx, fy, sr * 0.45);
          fg.addColorStop(0, `hsla(${f.hue + 10},100%,70%,${0.45 * (1 - k) * vis})`);
          fg.addColorStop(1, `hsla(${f.hue},100%,50%,0)`);
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.arc(fx, fy, sr * 0.45, 0, TAU);
          ctx.fill();
        }
      } else if (flares.length) flares.length = 0;
      prevLevel = P.level;

      ctx.globalCompositeOperation = 'source-over';

      // ── voice-wave meter (test panel) ──
      const m = meterRef.current;
      if (m) {
        const mc = m.getContext('2d')!;
        const mw = m.width, mh = m.height;
        mc.clearRect(0, 0, mw, mh);
        mc.lineWidth = 2;
        mc.strokeStyle = S === 'speaking' ? '#ffb340' : S === 'listening' ? '#8f7bff' : '#7d8aa8';
        mc.beginPath();
        for (let i = 0; i < history.length; i++) {
          const x = (i / (history.length - 1)) * mw;
          const v = history[i] * (mh * 0.45) * (0.6 + 0.4 * Math.sin(i * 0.9 + t * 12));
          mc.moveTo(x, mh / 2 - v);
          mc.lineTo(x, mh / 2 + v);
        }
        mc.stroke();
      }

      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  const shown: KinState = manual ?? state ?? 'idle';
  useEffect(() => {
    onShownChange?.(shown);
  }, [shown, onShownChange]);

  return (
    <div className={`kinstar ${className}`} style={style}>
      <style>{CSS}</style>
      <div className="kinstar-stage" ref={wrapRef}>
        <canvas ref={canvasRef} aria-label={`K.I.N. visual: ${shown}`} role="img" />
      </div>
      {controls && (
        <div className="kinstar-controls">
          <div className="kinstar-row" role="group" aria-label="State">
            {state !== undefined && (
              <button className={manual === null ? 'on' : ''} onClick={() => setManual(null)} title="Follow the real assistant">
                Live
              </button>
            )}
            {STATES.map((s) => (
              <button key={s.id} className={manual === s.id ? 'on' : ''} onClick={() => setManual(s.id)}>
                {s.label}
              </button>
            ))}
          </div>
          <div className="kinstar-row">
            <button className={sim ? 'on' : ''} onClick={() => setSim((v) => !v)}>
              {sim ? '■ Stop' : '▶ Simulated voice'}
            </button>
            <button className={mic ? 'on' : ''} onClick={toggleMic}>
              {mic ? '■ Mic off' : '🎙 Live mic'}
            </button>
            <canvas ref={meterRef} className="kinstar-meter" width={220} height={36} aria-hidden />
          </div>
          {micError && <p className="kinstar-err">{micError}</p>}
          <p className="kinstar-hint">
            Voice level drives Listening (nebula pull) and AI Speaking (star size, ripples, flares, colour).
          </p>
        </div>
      )}
    </div>
  );
}

const CSS = `
.kinstar{display:flex;flex-direction:column;gap:10px;width:100%;height:100%}
.kinstar-stage{position:relative;flex:1;min-height:120px;border-radius:inherit;overflow:hidden;background:#04040A}
.kinstar-stage canvas{position:absolute;inset:0;display:block}
.kinstar-controls{display:grid;gap:8px}
.kinstar-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.kinstar-row button{font:600 12px/1 system-ui,sans-serif;letter-spacing:.04em;text-transform:uppercase;padding:8px 12px;border-radius:999px;border:1px solid rgba(29,20,51,.18);background:rgba(255,255,255,.75);color:#1d1433;cursor:pointer}
.kinstar-row button:hover{border-color:#ff2e88}
.kinstar-row button.on{background:linear-gradient(90deg,#ff2e88,#ff7a2f);color:#fff;border-color:transparent}
.kinstar-meter{height:36px;width:220px;max-width:100%;border-radius:8px;background:#04040A}
.kinstar-hint,.kinstar-err{margin:0;font:12px/1.4 system-ui,sans-serif;color:#5c5878}
.kinstar-err{color:#d4184f}
`;
