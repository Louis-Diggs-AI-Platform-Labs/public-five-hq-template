'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { Note } from '@/lib/store/types';

export default function NoteList({ mode, category, notes, canWrite }: { mode: string; category: string; notes: Note[]; canWrite: boolean }) {
  const router = useRouter();
  const [text, setText] = useState('');
  const [all, setAll] = useState(false);
  const shown = all ? notes : notes.slice(-8);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    await fetch('/api/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode, category, text }),
    });
    setText('');
    router.refresh();
  }

  return (
    <div>
      {notes.length > 8 && (
        <button className="link-btn" onClick={() => setAll((a) => !a)}>
          {all ? 'Show recent' : `Show all ${notes.length}`}
        </button>
      )}
      <ul className="notes">
        {shown.length === 0 && <li className="muted empty">No notes yet.</li>}
        {shown.map((n) => (
          <li key={n.id}>
            <time>{n.date}</time>
            <span>{n.text}</span>
          </li>
        ))}
      </ul>
      {canWrite && (
        <form className="inline-form" onSubmit={add}>
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Add a note…" aria-label="New note" />
          <button className="btn" disabled={!text.trim()}>Add</button>
        </form>
      )}
    </div>
  );
}
