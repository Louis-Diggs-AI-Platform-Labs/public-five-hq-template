'use client';
// Voice helpers:
//  • speech-to-text (browser SpeechRecognition)
//  • text-to-speech (browser voice, or ElevenLabs when configured)
//  • live loudness levels (0..1) that drive K.I.N.'s star visual:
//      getMicLevel()    — your voice while listening (microphone analyser)
//      getSpeechLevel() — K.I.N.'s voice while speaking (audio analyser for ElevenLabs;
//                         for the browser voice, which exposes no audio, a speech-like
//                         envelope paced by the words being spoken)

/* eslint-disable @typescript-eslint/no-explicit-any */
export function getRecognition(): any | null {
  if (typeof window === 'undefined') return null;
  const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
  if (!SR) return null;
  const r = new SR();
  r.lang = navigator.language || 'en-US';
  r.interimResults = true;
  r.continuous = false;
  r.maxAlternatives = 1;
  return r;
}

export const VOICE_KEY = 'five_voice_name';
export const RATE_KEY = 'five_voice_rate';

export function listVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !window.speechSynthesis) return [];
  return window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith('en'));
}

/** Default voice: a British male voice when the system has one. */
export function pickVoice(): SpeechSynthesisVoice | undefined {
  const voices = listVoices();
  const saved = typeof localStorage !== 'undefined' ? localStorage.getItem(VOICE_KEY) : null;
  if (saved) {
    const v = voices.find((x) => x.name === saved);
    if (v) return v;
  }
  const prefs = ['Google UK English Male', 'Daniel', 'Arthur', 'Microsoft Ryan', 'Microsoft George', 'Oliver'];
  for (const p of prefs) {
    const v = voices.find((x) => x.name.includes(p));
    if (v) return v;
  }
  return voices.find((v) => v.lang === 'en-GB') || voices[0];
}

// Say acronym names as words ("K.I.N." → "Kin", "F.I.V.E." → "Five") instead of spelling them.
const NAMES = [process.env.NEXT_PUBLIC_ASSISTANT_NAME || 'K.I.N.', 'F.I.V.E.'];
const asWord = (n: string) => n.replace(/\./g, '').toLowerCase().replace(/^\w/, (c) => c.toUpperCase());

export function speechText(s: string) {
  for (const n of NAMES) if (/^([A-Za-z]\.){2,}$/.test(n)) s = s.split(n).join(asWord(n));
  return s
    .replace(/https?:\/\/\S+/g, 'the link')
    .replace(/[*_`#>|]/g, '')
    .replace(/›/g, ',')
    .replace(/\s+/g, ' ')
    .trim();
}

// ── Audio context (shared) ───────────────────────────────────────────────
let audioCtx: AudioContext | null = null;
function ctx() {
  if (!audioCtx) {
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    audioCtx = new AC();
  }
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  return audioCtx;
}

function rms(an: AnalyserNode, buf: Float32Array<ArrayBuffer>) {
  an.getFloatTimeDomainData(buf);
  let sum = 0;
  for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
  return Math.sqrt(sum / buf.length);
}

// ── Microphone level (while listening) ───────────────────────────────────
let micStream: MediaStream | null = null;
let micAnalyser: AnalyserNode | null = null;
let micBuf: Float32Array<ArrayBuffer> | null = null;

export async function startMicLevel() {
  if (micStream || typeof navigator === 'undefined' || !navigator.mediaDevices) return;
  try {
    micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const c = ctx();
    micAnalyser = c.createAnalyser();
    micAnalyser.fftSize = 1024;
    c.createMediaStreamSource(micStream).connect(micAnalyser);
    micBuf = new Float32Array(micAnalyser.fftSize);
  } catch {
    micStream = null; // permission denied → the visual just uses a gentle idle swirl
  }
}

export function stopMicLevel() {
  micStream?.getTracks().forEach((t) => t.stop());
  micStream = null;
  micAnalyser = null;
}

export function getMicLevel() {
  if (!micAnalyser || !micBuf) return 0;
  return Math.min(1, rms(micAnalyser, micBuf) * 5.5);
}

// ── K.I.N.'s speaking level ──────────────────────────────────────────────
let speakingSince = 0; // performance.now() when browser speech started, 0 = not speaking
let wordBump = 0; // set on each spoken word boundary
let wordAt = 0;
let ttsAnalyser: AnalyserNode | null = null;
let ttsBuf: Float32Array<ArrayBuffer> | null = null;

export function getSpeechLevel() {
  if (ttsAnalyser && ttsBuf) return Math.min(1, rms(ttsAnalyser, ttsBuf) * 4.5);
  if (!speakingSince) return 0;
  const t = (performance.now() - speakingSince) / 1000;
  // Syllable rhythm (4–7 Hz) with slower phrase swells; word boundaries add emphasis.
  const syll = Math.pow(Math.abs(Math.sin(t * Math.PI * 4.6) * Math.sin(t * Math.PI * 2.9 + 0.7)), 0.7);
  const phrase = 0.55 + 0.45 * Math.sin(t * 1.1) * Math.sin(t * 0.37 + 1);
  const sinceWord = (performance.now() - wordAt) / 1000;
  const bump = wordBump * Math.exp(-sinceWord * 6);
  return Math.min(1, 0.12 + syll * phrase * 0.7 + bump * 0.45);
}

let currentAudio: HTMLAudioElement | null = null;

export function stopSpeaking() {
  if (typeof window === 'undefined') return;
  window.speechSynthesis?.cancel();
  if (currentAudio) {
    currentAudio.pause();
    currentAudio = null;
  }
  speakingSince = 0;
  ttsAnalyser = null;
}

export async function speak(text: string, premium: boolean): Promise<void> {
  stopSpeaking();
  const clean = speechText(text);
  if (!clean) return;
  if (premium) {
    try {
      const r = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: clean }),
      });
      if (r.ok) {
        const url = URL.createObjectURL(await r.blob());
        const audio = new Audio(url);
        currentAudio = audio;
        // Measure the real audio so the star follows K.I.N.'s actual voice.
        try {
          const c = ctx();
          const src = c.createMediaElementSource(audio);
          ttsAnalyser = c.createAnalyser();
          ttsAnalyser.fftSize = 1024;
          ttsBuf = new Float32Array(ttsAnalyser.fftSize);
          src.connect(ttsAnalyser);
          ttsAnalyser.connect(c.destination);
        } catch {
          ttsAnalyser = null;
          speakingSince = performance.now();
        }
        await new Promise<void>((resolve) => {
          audio.onended = audio.onerror = () => resolve();
          audio.play().catch(() => resolve());
        });
        URL.revokeObjectURL(url);
        ttsAnalyser = null;
        speakingSince = 0;
        return;
      }
    } catch {
      /* fall through to browser voice */
    }
  }
  if (!window.speechSynthesis) return;
  // Chrome cuts off long utterances, so speak sentence by sentence.
  const chunks = clean.match(/[^.!?]+[.!?]+["')\]]*\s*|[^.!?]+$/g) || [clean];
  const v = pickVoice();
  const rate = Number(localStorage.getItem(RATE_KEY) || 1.02);
  await new Promise<void>((resolve) => {
    chunks.forEach((c, i) => {
      const u = new SpeechSynthesisUtterance(c.trim());
      if (v) u.voice = v;
      u.rate = rate;
      u.pitch = 0.95;
      if (i === 0) u.onstart = () => (speakingSince = performance.now());
      u.onboundary = () => {
        wordBump = 0.5 + Math.random() * 0.5;
        wordAt = performance.now();
      };
      if (i === chunks.length - 1)
        u.onend = u.onerror = () => {
          speakingSince = 0;
          resolve();
        };
      window.speechSynthesis.speak(u);
    });
    // Some voices never fire onstart; begin the envelope anyway.
    setTimeout(() => {
      if (!speakingSince && window.speechSynthesis.speaking) speakingSince = performance.now();
    }, 300);
  });
}
