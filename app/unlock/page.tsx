'use client';
import { useState } from 'react';

export default function Unlock() {
  const [code, setCode] = useState('');
  const [err, setErr] = useState('');
  async function go(e: React.FormEvent) {
    e.preventDefault();
    const r = await fetch('/api/unlock', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }) });
    if (r.ok) window.location.href = '/';
    else setErr('That code didn’t work.');
  }
  return (
    <div className="center-page">
      <form className="panel auth" onSubmit={go}>
        <h1>Access code</h1>
        <p className="muted">This demo is private. Enter the code you were given.</p>
        <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Code" aria-label="Access code" autoFocus />
        <button className="btn primary">Enter</button>
        {err && <p className="error small">{err}</p>}
      </form>
    </div>
  );
}
