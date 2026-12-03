'use client';
// Top-bar ♪ button: background R&B lofi. On by default every visit; Stop lasts for the visit; volume is remembered.
import { useEffect, useRef, useState } from 'react';
import InfoTip from './InfoTip';
import { LofiEngine } from './lofi';

const KEY = 'five_music'; // volume, remembered on this device
const OFF = 'five_music_off'; // "Stop" lasts for this visit only; music is on again next visit
let engine: LofiEngine | null = null; // one per page, survives navigation
const GESTURES = ['pointerdown', 'keydown', 'touchend', 'click'] as const;

export default function MusicToggle() {
  const [on, setOn] = useState(false);
  const [audible, setAudible] = useState(false);
  const [vol, setVol] = useState(0.35);
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let v = 0.35;
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
      if (typeof saved.vol === 'number') v = saved.vol;
    } catch {}
    setVol(v);

    // Autoplay on every visit unless stopped during this visit.
    // Browsers block sound until the visitor's first tap, click or key press, so it starts
    // instantly where allowed and otherwise on that first interaction with the page.
    let off = false;
    try {
      off = sessionStorage.getItem(OFF) === '1';
    } catch {}
    const unlock = () => {
      engine?.unlock().then(() => setAudible(!!engine?.audible));
      if (engine?.audible) GESTURES.forEach((g) => window.removeEventListener(g, unlock, true));
    };
    if (!off) {
      play(true, v);
      GESTURES.forEach((g) => window.addEventListener(g, unlock, true));
      setTimeout(() => setAudible(!!engine?.audible), 400);
    }

    // Duck while you talk (so the mic hears you, not the music) and while K.I.N. speaks.
    const onState = (e: Event) => {
      const st = (e as CustomEvent<string>).detail;
      engine?.duck(st === 'listening' ? 0 : st === 'speaking' ? 0.3 : st === 'thinking' ? 0.7 : 1);
    };
    window.addEventListener('kin-state', onState);
    return () => {
      window.removeEventListener('kin-state', onState);
      GESTURES.forEach((g) => window.removeEventListener(g, unlock, true));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);

  function play(next: boolean, v = vol) {
    if (!engine) engine = new LofiEngine();
    engine.volume = v;
    if (next) {
      engine.start();
      engine.unlock().then(() => setAudible(!!engine?.audible));
    } else {
      engine.stop();
      setAudible(false);
    }
    setOn(next);
  }

  function toggle(next: boolean) {
    play(next);
    try {
      if (next) sessionStorage.removeItem(OFF);
      else sessionStorage.setItem(OFF, '1');
    } catch {}
  }

  return (
    <span className="music" ref={wrap}>
      <button className={`music-btn ${on ? 'on' : ''} ${on && !audible ? 'waiting' : ''}`} onClick={() => setOpen((o) => !o)} aria-label="Background music" aria-expanded={open} title="Background music">
        {on ? (
          <span className="eq" aria-hidden>
            <i />
            <i />
            <i />
          </span>
        ) : (
          '♪'
        )}
      </button>
      {open && (
        <span className="music-pop" role="dialog" aria-label="Background music">
          <strong>
            R&amp;B lofi <InfoTip id="music" />
          </strong>
          <button className={`btn ${on ? '' : 'primary'}`} onClick={() => toggle(!on)}>
            {on ? '■ Stop' : '▶ Play'}
          </button>
          <label className="small muted">
            Volume
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={vol}
              onChange={(e) => {
                const v = Number(e.target.value);
                setVol(v);
                engine?.setVolume(v);
                localStorage.setItem(KEY, JSON.stringify({ vol: v }));
              }}
            />
          </label>
          <span className="small muted">
            {on && !audible
              ? 'Starts as soon as you tap or click anywhere (browsers require one tap before sound).'
              : 'Plays softly each time you visit; Stop lasts until you leave. Quiets itself while you talk to K.I.N. On iPhone, turn off silent mode to hear it.'}
          </span>
        </span>
      )}
    </span>
  );
}
