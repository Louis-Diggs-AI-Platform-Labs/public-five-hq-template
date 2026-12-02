'use client';
import { useEffect, useState } from 'react';
import { listVoices, pickVoice, RATE_KEY, speak, VOICE_KEY } from './voice';

export default function VoiceSettings() {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voice, setVoice] = useState('');
  const [rate, setRate] = useState(1.02);
  const [premium, setPremium] = useState(false);

  useEffect(() => {
    const load = () => {
      setVoices(listVoices());
      setVoice(pickVoice()?.name || '');
    };
    load();
    window.speechSynthesis?.addEventListener?.('voiceschanged', load);
    setRate(Number(localStorage.getItem(RATE_KEY) || 1.02));
    fetch('/api/tts').then((r) => r.json()).then((d) => setPremium(!!d.enabled)).catch(() => {});
    return () => window.speechSynthesis?.removeEventListener?.('voiceschanged', load);
  }, []);

  return (
    <div className="voice-settings">
      {premium && <p className="ok small">Premium voice (ElevenLabs) is on and is used for replies. The browser voice below is the fallback.</p>}
      <label>
        Browser voice
        <select
          value={voice}
          onChange={(e) => {
            setVoice(e.target.value);
            localStorage.setItem(VOICE_KEY, e.target.value);
          }}
        >
          {voices.length === 0 && <option>Loading voices…</option>}
          {voices.map((v) => (
            <option key={v.name} value={v.name}>
              {v.name} ({v.lang})
            </option>
          ))}
        </select>
      </label>
      <label>
        Speed: {rate.toFixed(2)}×
        <input
          type="range"
          min="0.8"
          max="1.4"
          step="0.02"
          value={rate}
          onChange={(e) => {
            setRate(Number(e.target.value));
            localStorage.setItem(RATE_KEY, e.target.value);
          }}
        />
      </label>
      <button className="btn" onClick={() => speak('Systems online. Ready when you are.', premium)}>
        ▶ Test voice
      </button>
      <p className="muted small">Saved on this device only. Voices differ by browser and operating system.</p>
    </div>
  );
}
