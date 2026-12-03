'use client';
// Owner-only "Start over". Two choices, a typed confirmation, and a reminder to download a backup first.
import { useState } from 'react';

const CONFIRM = 'START OVER';

export default function StartOver() {
  const [open, setOpen] = useState(false);
  const [areas, setAreas] = useState<'keep' | 'starter'>('keep');
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  async function go() {
    setBusy(true);
    setMsg('');
    const r = await fetch('/api/reset', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ areas, confirm: typed }) });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setMsg(d.error || 'Something went wrong.');
    try {
      sessionStorage.removeItem('five_chat');
      localStorage.removeItem('five_brief_day');
    } catch {}
    window.location.href = '/';
  }

  if (!open)
    return (
      <>
        <p className="muted small">Clear everything and begin fresh. Logins, the people you share with, your settings and cost history stay.</p>
        <button className="btn danger" onClick={() => setOpen(true)}>
          Start over…
        </button>
      </>
    );

  return (
    <div className="start-over">
      <p className="small">
        <b>This permanently deletes</b> all tasks, notes, trackers (bills, countdowns, disputes, checklists, ideas), saved photos and files, the Inbox and
        everyone’s K.I.N. conversations. <b>It can’t be undone.</b>{' '}
        <a href="/api/export">Download a backup first</a>.
      </p>
      <label className="radio-row">
        <input type="radio" name="areas" checked={areas === 'keep'} onChange={() => setAreas('keep')} />
        <span>
          <b>Keep my areas</b>
          <span className="muted small">Your areas (and what you wrote in their Context) stay, emptied.</span>
        </span>
      </label>
      <label className="radio-row">
        <input type="radio" name="areas" checked={areas === 'starter'} onChange={() => setAreas('starter')} />
        <span>
          <b>Brand-new setup</b>
          <span className="muted small">Removes every area, including ones you added, and brings back the 11 starter areas.</span>
        </span>
      </label>
      <label className="small">
        Type <b>{CONFIRM}</b> to confirm
        <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={CONFIRM} autoComplete="off" />
      </label>
      <div className="row-btns">
        <button className="btn danger" disabled={busy || typed.trim().toUpperCase() !== CONFIRM} onClick={go}>
          {busy ? 'Clearing…' : 'Delete everything and start over'}
        </button>
        <button className="btn ghost" onClick={() => setOpen(false)} disabled={busy}>
          Cancel
        </button>
      </div>
      {msg && <p className="error small">{msg}</p>}
    </div>
  );
}
