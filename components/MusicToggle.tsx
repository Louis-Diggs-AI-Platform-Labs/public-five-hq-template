'use client';
// Top-bar ♪ button: background R&B lofi on/off + volume. Remembers your choice on this device.
import { useEffect, useRef, useState } from 'react';
import InfoTip from './InfoTip';
import { LofiEngine } from './lofi';

const KEY = 'five_music';
let engine: LofiEngine | null = null; // one per page, survives navigation

export default function MusicToggle() {
  const [on, setOn] = useState(false);
  const [vol, setVol] = useState(0.35);
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
      if (typeof saved.vol === 'number') setVol(saved.vol);
      // Browsers need a tap before audio can play: resume on the first tap if it was on before.
      if (saved.on) {
        const resume = () => {
          toggle(true, saved.vol ?? 0.35);
          window.removeEventListener('pointerdown', resume);
        };
        window.addEventListener('pointerdown', resume, { once: true });
      }
    } catch {}
    // Duck while you talk (so the mic hears you, not the music) and while K.I.N. speaks.
    const onState = (e: Event) => {
      const s = (e as CustomEvent<string>).detail;
      engine?.duck(s === 'listening' ? 0 : s === 'speaking' ? 0.3 : s === 'thinking' ? 0.7 : 1);
    };
    window.addEventListener('kin-state', onState);
    return () => window.removeEventListener('kin-state', onState);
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

  async function toggle(next: boolean, v = vol) {
    if (!engine) engine = new LofiEngine();
    engine.volume = v;
    if (next) await engine.start();
    else engine.stop();
    setOn(next);
    localStorage.setItem(KEY, JSON.stringify({ on: next, vol: v }));
  }

  return (
    <span className="music" ref={wrap}>
      <button className={`music-btn ${on ? 'on' : ''}`} onClick={() => setOpen((o) => !o)} aria-label="Background music" aria-expanded={open} title="Background music">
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
                localStorage.setItem(KEY, JSON.stringify({ on, vol: v }));
              }}
            />
          </label>
          <span className="small muted">Made live in your browser. Quiets itself while you talk to K.I.N. On iPhone, turn off silent mode to hear it.</span>
        </span>
      )}
    </span>
  );
}
