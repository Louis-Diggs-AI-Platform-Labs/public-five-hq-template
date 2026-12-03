'use client';
// Everything K.I.N. does in the browser, in one hook: conversation, mic, voice,
// state (idle / listening / thinking / speaking) and the live level for the star.
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { KinState } from './KinStar';
import type { PreparedFile } from './prepareFiles';
import { getMicLevel, getRecognition, getSpeechLevel, speak, startMicLevel, stopMicLevel, stopSpeaking } from './voice';

export interface KinMsg {
  role: 'user' | 'assistant';
  text: string;
  files?: { name: string; thumb?: string }[];
  filed?: { label: string; href?: string }[];
  topic?: { mode: string; category: string; title: string } | null;
  offline?: boolean;
  error?: boolean;
  usage?: { model: string; inputTokens: number; outputTokens: number; webSearches: number; costUsd: number | null };
  undo?: unknown[]; // reverse operations for the Undo chip
  undone?: boolean;
  local?: boolean; // shown on this screen only (e.g. the morning briefing), not sent as history
}

const CHAT_KEY = 'five_chat';
const PREF_KEY = 'five_kin_prefs';

export function useKin(opts: { mode?: string; category?: string } = {}) {
  const router = useRouter();
  const [msgs, setMsgs] = useState<KinMsg[]>([]);
  const [interim, setInterim] = useState('');
  const [state, setState] = useState<KinState>('idle');
  const [voiceOut, setVoiceOut] = useState(true);
  const [handsFree, setHandsFree] = useState(false);
  const [premium, setPremium] = useState(false);
  const [micOk, setMicOk] = useState(true);
  const [emailOn, setEmailOn] = useState(false);
  const recRef = useRef<ReturnType<typeof getRecognition>>(null);
  const handsFreeRef = useRef(false);
  const stateRef = useRef<KinState>('idle');
  const sendRef = useRef<(t: string) => void>(() => {});
  handsFreeRef.current = handsFree;
  stateRef.current = state;

  // Let other parts of the page (e.g. the background music) react to K.I.N.'s state.
  useEffect(() => {
    window.dispatchEvent(new CustomEvent('kin-state', { detail: state }));
  }, [state]);

  useEffect(() => {
    try {
      setMsgs(JSON.parse(sessionStorage.getItem(CHAT_KEY) || '[]'));
      const p = JSON.parse(localStorage.getItem(PREF_KEY) || '{}');
      if (typeof p.voiceOut === 'boolean') setVoiceOut(p.voiceOut);
    } catch {}
    setMicOk(!!getRecognition());
    fetch('/api/tts')
      .then((r) => r.json())
      .then((d) => setPremium(!!d.enabled))
      .catch(() => {});
    window.speechSynthesis?.getVoices();
    fetch('/api/email')
      .then((r) => r.json())
      .then((d) => setEmailOn(!!d.enabled))
      .catch(() => {});
    return () => {
      stopMicLevel();
      stopSpeaking();
    };
  }, []);

  useEffect(() => {
    try {
      // Thumbnails stay in memory only; the saved chat keeps file names.
      sessionStorage.setItem(CHAT_KEY, JSON.stringify(msgs.slice(-40).map((m) => (m.files ? { ...m, files: m.files.map((f) => ({ name: f.name })) } : m))));
    } catch {}
  }, [msgs]);

  useEffect(() => {
    try {
      localStorage.setItem(PREF_KEY, JSON.stringify({ voiceOut }));
    } catch {}
  }, [voiceOut]);

  /** Read every animation frame by the star: mic while listening, K.I.N.'s voice while speaking. */
  const getLevel = useCallback(() => {
    const s = stateRef.current;
    if (s === 'listening') return getMicLevel();
    if (s === 'speaking') return getSpeechLevel();
    return 0;
  }, []);

  const listen = useCallback(() => {
    stopSpeaking();
    const rec = getRecognition();
    if (!rec) return setMicOk(false);
    recRef.current = rec;
    let finalText = '';
    rec.onresult = (e: any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
      let live = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) finalText += t;
        else live += t;
      }
      setInterim(finalText + live);
    };
    rec.onerror = () => {
      stopMicLevel();
      setState('idle');
      setInterim('');
    };
    rec.onend = () => {
      stopMicLevel();
      setInterim('');
      if (finalText.trim()) sendRef.current(finalText.trim());
      else setState((s) => (s === 'listening' ? 'idle' : s));
    };
    setState('listening');
    startMicLevel();
    try {
      rec.start();
    } catch {
      stopMicLevel();
      setState('idle');
    }
  }, []);

  const stopListening = useCallback(() => recRef.current?.stop(), []);

  const send = useCallback(
    async (text: string, files: PreparedFile[] = [], extra: { review?: boolean } = {}) => {
      const t = text.trim();
      if (!t && !files.length) return;
      const history = msgs.filter((m) => !m.error && !m.local).map((m) => ({ role: m.role, text: m.text }));
      setMsgs((m) => [...m, { role: 'user', text: t, files: files.length ? files.map((f) => ({ name: f.name, thumb: f.thumb })) : undefined }]);
      setState('thinking');
      try {
        const r = await fetch('/api/assistant', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: t,
            history,
            mode: opts.mode,
            category: opts.category,
            files: files.map(({ name, mime, data, text }) => ({ name, mime, data, text })),
            review: extra.review || undefined,
          }),
        });
        const d = await r.json().catch(() => ({ error: r.status === 413 ? 'Those files are too big to send. Try fewer or smaller files.' : 'Request failed' }));
        if (!r.ok) throw new Error(d.error || 'Request failed');
        setMsgs((m) => [...m, { role: 'assistant', text: d.reply, filed: d.filed, topic: d.topic, offline: d.offline, usage: d.usage, undo: d.undo }]);
        if (d.filed?.length) router.refresh();
        if (voiceOut) {
          setState('speaking');
          await speak(d.reply, premium);
        }
      } catch (e) {
        setMsgs((m) => [...m, { role: 'assistant', text: (e as Error).message, error: true }]);
      }
      setState('idle');
      if (handsFreeRef.current) setTimeout(listen, 300);
    },
    [msgs, opts.mode, opts.category, voiceOut, premium, router, listen],
  );
  sendRef.current = send;

  /** Reverse everything one reply filed. */
  const undo = useCallback(
    async (index: number) => {
      const m = msgs[index];
      if (!m?.undo?.length || m.undone) return 'Nothing to undo';
      const r = await fetch('/api/undo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ops: m.undo }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) return d.error || 'Undo failed';
      setMsgs((all) => all.map((x, i) => (i === index ? { ...x, undone: true } : x)));
      router.refresh();
      return 'Undone';
    },
    [msgs, router],
  );

  /** Show a K.I.N. line on this screen only (and optionally say it), without calling Claude. */
  const say = useCallback(
    async (text: string, speakIt: boolean) => {
      setMsgs((m) => [...m, { role: 'assistant', text, local: true }]);
      if (speakIt && voiceOut) {
        setState('speaking');
        await speak(text, premium);
        setState('idle');
      }
    },
    [voiceOut, premium],
  );

  const replay = useCallback(
    async (text: string) => {
      setState('speaking');
      await speak(text, premium);
      setState('idle');
    },
    [premium],
  );

  const stop = useCallback(() => {
    stopSpeaking();
    setState('idle');
  }, []);

  const clear = useCallback(() => {
    stopSpeaking();
    setMsgs([]);
  }, []);

  return {
    msgs, interim, state, send, listen, stopListening, stop, replay, clear,
    voiceOut, setVoiceOut, handsFree, setHandsFree, micOk, premium, getLevel, emailOn, undo, say,
  };
}
