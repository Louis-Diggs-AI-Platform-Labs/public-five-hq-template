'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { Task } from '@/lib/store/types';

export default function TaskList({
  mode,
  category,
  tasks,
  today,
  canWrite,
}: {
  mode: string;
  category: string;
  tasks: Task[];
  today: string;
  canWrite: boolean;
}) {
  const router = useRouter();
  const [text, setText] = useState('');
  const [due, setDue] = useState('');
  const [busy, setBusy] = useState(false);
  const [showDone, setShowDone] = useState(false);
  const [local, setLocal] = useState<Record<string, boolean>>({});

  const open = tasks.filter((t) => !(local[t.id] ?? t.done));
  const done = tasks.filter((t) => local[t.id] ?? t.done);
  open.sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'));

  async function toggle(t: Task, value: boolean) {
    setLocal((l) => ({ ...l, [t.id]: value }));
    await fetch('/api/tasks', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode, category, id: t.id, done: value }),
    });
    router.refresh();
  }

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode, category, text, due: due || undefined }),
    });
    setText('');
    setDue('');
    setBusy(false);
    setLocal({});
    router.refresh();
  }

  const dueClass = (d?: string) => (!d ? '' : d < today ? 'overdue' : d <= addDays(today, 7) ? 'soon' : '');

  return (
    <div>
      <ul className="tasks">
        {open.length === 0 && <li className="muted empty">Nothing open. 🎉</li>}
        {open.map((t) => (
          <li key={t.id}>
            <label>
              <input type="checkbox" checked={false} disabled={!canWrite} onChange={() => toggle(t, true)} />
              <span>{t.text}</span>
            </label>
            {t.due && <span className={`due ${dueClass(t.due)}`}>{fmt(t.due, today)}</span>}
          </li>
        ))}
      </ul>
      {done.length > 0 && (
        <button className="link-btn" onClick={() => setShowDone((s) => !s)}>
          {showDone ? 'Hide' : 'Show'} {done.length} done
        </button>
      )}
      {showDone && (
        <ul className="tasks done">
          {done.map((t) => (
            <li key={t.id}>
              <label>
                <input type="checkbox" checked disabled={!canWrite} onChange={() => toggle(t, false)} />
                <span>{t.text}</span>
              </label>
            </li>
          ))}
        </ul>
      )}
      {canWrite && (
        <form className="inline-form" onSubmit={add}>
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Add a task…" aria-label="New task" />
          <input type="date" value={due} onChange={(e) => setDue(e.target.value)} aria-label="Due date" />
          <button className="btn" disabled={busy || !text.trim()}>Add</button>
        </form>
      )}
    </div>
  );
}

function addDays(d: string, n: number) {
  return new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
}

function fmt(d: string, today: string) {
  if (d === today) return 'Today';
  if (d === addDays(today, 1)) return 'Tomorrow';
  const dt = new Date(d + 'T12:00:00');
  return dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
