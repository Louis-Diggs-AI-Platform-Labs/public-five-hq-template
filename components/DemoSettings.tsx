'use client';
// Owner controls for demo mode: hand over this device, or share a demo link.
import { useEffect, useState } from 'react';

export default function DemoSettings() {
  const [code, setCode] = useState('');
  const [cap, setCap] = useState(15);
  const [msg, setMsg] = useState('');
  const [origin, setOrigin] = useState('');

  useEffect(() => {
    setOrigin(window.location.origin);
    fetch('/api/settings')
      .then((r) => r.json())
      .then((d) => {
        setCode(d.settings?.demoCode || '');
        setCap(d.settings?.demoMessages ?? 15);
      })
      .catch(() => {});
  }, []);

  async function save(patch: Record<string, unknown>, note: string) {
    const r = await fetch('/api/settings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patch) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) return setMsg(d.error || 'Could not save');
    setCode(d.settings?.demoCode || '');
    setMsg(note);
  }

  const link = code ? `${origin}/demo?code=${code}` : '';
  const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 55]).join('');

  return (
    <div className="demo-settings">
      <p className="muted small">
        Show F.I.V.E. HQ to someone without any of your information. The demo uses sample data for an imaginary family and business. Nothing they do
        touches your data, and their copy is deleted within a day.
      </p>

      <h4>On this device</h4>
      <form method="post" action="/demo">
        <button className="btn primary">Show demo on this device</button>
      </form>
      <p className="muted small">This signs you out here first, so you can hand over your phone safely. Tap “Exit demo” and sign in again when you’re done.</p>

      <h4>Share a demo link</h4>
      {link ? (
        <>
          <div className="copy-row">
            <input readOnly value={link} aria-label="Demo link" onFocus={(e) => e.target.select()} />
            <button
              className="btn"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(link);
                  setMsg('Link copied');
                } catch {
                  setMsg('Select the link and copy it');
                }
              }}
            >
              Copy
            </button>
          </div>
          <div className="row-btns">
            <button className="btn ghost" onClick={() => save({ demoCode: newCode() }, 'New link made; the old one no longer works.')}>
              New link
            </button>
            <button className="btn ghost" onClick={() => save({ demoCode: '' }, 'Demo link turned off.')}>
              Turn off link
            </button>
          </div>
        </>
      ) : (
        <button className="btn" onClick={() => save({ demoCode: newCode() }, 'Demo link ready. Anyone with it can see the demo (not your data).')}>
          Create a demo link
        </button>
      )}

      <label className="limit-row">
        <span className="small muted">K.I.N. answers per demo visitor (on your Claude key, cheapest model, well under a cent each; 0 = keyword filing only)</span>
        <input type="number" min={0} max={100} value={cap} onChange={(e) => setCap(Number(e.target.value))} onBlur={() => save({ demoMessages: cap }, 'Saved')} />
      </label>
      {msg && <p className="small ok">{msg}</p>}
    </div>
  );
}
