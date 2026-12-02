'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function NewCategory({ mode }: { mode: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [err, setErr] = useState('');

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    const r = await fetch('/api/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode, title, summary }),
    });
    const d = await r.json();
    if (!r.ok) return setErr(d.error);
    setOpen(false);
    setTitle('');
    setSummary('');
    router.push(`/${mode}/${d.slug}`);
    router.refresh();
  }

  if (!open)
    return (
      <button className="side-add" onClick={() => setOpen(true)}>
        + New category
      </button>
    );
  return (
    <form className="new-cat" onSubmit={create}>
      <input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Name (e.g. Car)" />
      <input value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="One-line description" />
      {err && <p className="error small">{err}</p>}
      <div className="row">
        <button className="btn primary" disabled={!title.trim()}>Create</button>
        <button type="button" className="btn ghost" onClick={() => setOpen(false)}>Cancel</button>
      </div>
    </form>
  );
}
