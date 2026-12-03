'use client';
// Big-text family board. Refreshes itself every 5 minutes; "Keep screen on" stops the tablet sleeping.
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import InfoTip from './InfoTip';

type T = { text: string; due: string; where: string };

const day = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

export default function FamilyBoard(p: {
  today: string;
  personal: boolean;
  overdue: T[];
  todayTasks: T[];
  soon: T[];
  countdowns: { title: string; days: number; label: string }[];
  checklists: { cat: string; done: number; total: number; next: string }[];
}) {
  const router = useRouter();
  const [now, setNow] = useState<Date | null>(null);
  const [awake, setAwake] = useState(false);

  useEffect(() => {
    setNow(new Date());
    const tick = setInterval(() => setNow(new Date()), 10_000);
    const refresh = setInterval(() => router.refresh(), 5 * 60_000);
    return () => {
      clearInterval(tick);
      clearInterval(refresh);
    };
  }, [router]);

  async function keepAwake() {
    try {
      const lock = await (navigator as Navigator & { wakeLock: { request: (t: 'screen') => Promise<{ addEventListener: (e: string, f: () => void) => void }> } }).wakeLock.request('screen');
      setAwake(true);
      lock.addEventListener('release', () => setAwake(false));
      document.documentElement.requestFullscreen?.().catch(() => {});
    } catch {
      document.documentElement.requestFullscreen?.().catch(() => {});
    }
  }

  if (!p.personal) return <p className="board-empty">The family board shows the Personal side, which this login can’t see.</p>;

  return (
    <div className="board">
      <header className="board-head">
        <div>
          <p className="board-date">{now?.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
          <p className="board-time display">{now?.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</p>
        </div>
        <div className="board-tools">
          <InfoTip id="board" />
          <button className="btn" onClick={keepAwake} disabled={awake}>
            {awake ? 'Screen stays on' : 'Keep screen on'}
          </button>
          <Link className="btn ghost" href="/">
            Exit
          </Link>
        </div>
      </header>

      <div className="board-grid">
        <section className="board-card today">
          <h2 className="display">Today</h2>
          {p.overdue.length + p.todayTasks.length === 0 ? (
            <p className="board-calm">Nothing due today 🌴</p>
          ) : (
            <ul>
              {p.overdue.map((x, i) => (
                <li key={'o' + i} className="late">
                  {x.text} <em>late · {x.where}</em>
                </li>
              ))}
              {p.todayTasks.map((x, i) => (
                <li key={'t' + i}>
                  {x.text} <em>{x.where}</em>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="board-card">
          <h2 className="display">Countdowns</h2>
          {p.countdowns.length === 0 ? (
            <p className="board-calm">Add one: tell K.I.N. “vacation on July 3”.</p>
          ) : (
            <ul className="board-cd">
              {p.countdowns.map((c, i) => (
                <li key={i}>
                  <b className="display">{c.days === 0 ? '🎉' : c.days}</b>
                  <span>
                    {c.title}
                    <em>{c.days === 0 ? 'today!' : c.days === 1 ? 'day to go' : 'days to go'}</em>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="board-card">
          <h2 className="display">This week</h2>
          {p.soon.length === 0 ? (
            <p className="board-calm">A quiet week ahead.</p>
          ) : (
            <ul>
              {p.soon.slice(0, 8).map((x, i) => (
                <li key={i}>
                  <span className="board-day">{day(x.due)}</span> {x.text}
                </li>
              ))}
            </ul>
          )}
        </section>

        {p.checklists.length > 0 && (
          <section className="board-card">
            <h2 className="display">Progress</h2>
            <ul>
              {p.checklists.map((c) => (
                <li key={c.cat}>
                  <span className="board-prog-title">{c.cat.replace(/-/g, ' ')}</span>
                  <div className="progress big">
                    <span style={{ width: `${Math.round((c.done / c.total) * 100)}%` }} />
                  </div>
                  <em>
                    {c.done}/{c.total} done{c.next ? ` · next: ${c.next}` : ''}
                  </em>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
