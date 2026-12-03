'use client';
// Tracker panels: countdowns, money snapshot, bills, credit disputes, checklists, idea scorecard.
// K.I.N. fills these when you talk; the small forms let you add things by hand too.
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { Mode } from '@/lib/config';
import {
  BUREAUS,
  CHECKLIST_TEMPLATES,
  DISPUTE_STATUSES,
  countdownLabel,
  daysBetween,
  disputeDue,
  ideaScore,
  usd,
  type Item,
  type MoneySnapshot,
} from '@/lib/items';
import InfoTip from './InfoTip';

async function api(method: 'POST' | 'PATCH' | 'DELETE', body: unknown) {
  const r = await fetch('/api/items', { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'Something went wrong');
  return d;
}

function useAct() {
  const router = useRouter();
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  async function act(method: 'POST' | 'PATCH' | 'DELETE', body: unknown) {
    setErr('');
    setBusy(true);
    try {
      await api(method, body);
      router.refresh();
      return true;
    } catch (e) {
      setErr((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { act, err, busy };
}

const fmt = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

// ── Countdowns ─────────────────────────────────────────
export function Countdowns({
  items,
  modes,
  canWrite,
}: {
  items: { id: string; title: string; date: string; label: string; days: number; mode: Mode }[];
  modes: Mode[];
  canWrite: boolean;
}) {
  const { act, err, busy } = useAct();
  const [adding, setAdding] = useState(false);
  const [f, setF] = useState({ title: '', date: '', mode: modes[0] });
  return (
    <section className="glass">
      <h3 className="panel-title">
        Countdowns <InfoTip id="countdowns" />
        {canWrite && (
          <button className="link-btn panel-add" onClick={() => setAdding((a) => !a)} aria-expanded={adding}>
            {adding ? 'Close' : '+ Add'}
          </button>
        )}
      </h3>
      {adding && (
        <form
          className="mini-form"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await act('POST', { kind: 'countdown', ...f })) setF({ ...f, title: '', date: '' });
          }}
        >
          <input required placeholder="What (e.g. Beach trip)" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
          <input required type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} aria-label="Date" />
          {modes.length > 1 && (
            <select value={f.mode} onChange={(e) => setF({ ...f, mode: e.target.value as Mode })} aria-label="Side">
              {modes.map((m) => (
                <option key={m} value={m}>
                  {m === 'personal' ? 'Personal' : 'Business'}
                </option>
              ))}
            </select>
          )}
          <button className="btn primary" disabled={busy}>
            Add
          </button>
        </form>
      )}
      {err && <p className="error small">{err}</p>}
      {items.length === 0 ? (
        <p className="muted small">Nothing counting down. Tell K.I.N. “closing is March 14” or “trip on June 3”.</p>
      ) : (
        <ul className="countdowns">
          {items.map((c) => (
            <li key={c.id} className={`m-${c.mode}`}>
              <b className="cd-days display">{c.days === 0 ? 'Today' : c.days}</b>
              <span className="cd-body">
                <span>{c.title}</span>
                <span className="muted small">
                  {c.days === 0 ? 'is today' : c.days === 1 ? 'day · tomorrow' : `days · ${fmt(c.date)}`}
                </span>
              </span>
              {canWrite && (
                <button className="link-btn" aria-label={`Remove ${c.title}`} onClick={() => act('DELETE', { id: c.id })}>
                  ✕
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// ── Money snapshot ─────────────────────────────────────
export function MoneyPanel({ money }: { money: { mode: Mode; label: string; snap: MoneySnapshot }[] }) {
  return (
    <section className="glass">
      <h3 className="panel-title">
        Money snapshot <InfoTip id="money" />
      </h3>
      {money.length === 0 ? (
        <p className="muted small">Snap a photo of a bill and send it to K.I.N. (📎). Monthly totals and price jumps show up here.</p>
      ) : (
        money.map(({ mode, label, snap }) => {
          const diff = snap.total - snap.lastTotal;
          const monthName = new Date(snap.month + '-15').toLocaleDateString('en-US', { month: 'long' });
          return (
            <div key={mode} className={`money m-${mode}`}>
              {money.length > 1 && <span className="money-side">{label}</span>}
              <div className="money-total">
                <b className="display">{usd(snap.total)}</b>
                <span className="muted small">
                  in bills logged for {monthName}
                  {snap.lastTotal > 0 && (
                    <>
                      {' · '}
                      <span className={diff > 0.5 ? 'up' : diff < -0.5 ? 'down' : ''}>
                        {diff > 0.5 ? '▲' : diff < -0.5 ? '▼' : '='} {usd(Math.abs(diff))} vs last month
                      </span>
                    </>
                  )}
                </span>
              </div>
              {snap.rising.length > 0 && (
                <ul className="money-list">
                  {snap.rising.slice(0, 3).map((r) => (
                    <li key={r.payee} className="up">
                      <span>▲ {r.payee}</span>
                      <span>
                        {usd(r.amount)} <em>+{usd(r.change)} ({r.pct}%)</em>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {snap.dueSoon.length > 0 && (
                <ul className="money-list">
                  {snap.dueSoon.slice(0, 4).map((b, i) => (
                    <li key={i}>
                      <span>{b.payee}</span>
                      <span>
                        {usd(b.amount)} · due {fmt(b.due)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })
      )}
    </section>
  );
}

// ── Bills in a category ────────────────────────────────
export function BillsPanel({ bills, mode, category, canWrite }: { bills: Item[]; mode: Mode; category: string; canWrite: boolean }) {
  const { act, err, busy } = useAct();
  const [f, setF] = useState({ title: '', amount: '', date: new Date().toISOString().slice(0, 10), due: '' });
  const [adding, setAdding] = useState(false);
  const recent = [...bills].sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 12);
  return (
    <section className="panel">
      <h3>
        Bills <InfoTip id="money" />
        {canWrite && (
          <button className="link-btn panel-add" onClick={() => setAdding((a) => !a)}>
            {adding ? 'Close' : '+ Add bill'}
          </button>
        )}
      </h3>
      {adding && (
        <form
          className="mini-form"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await act('POST', { kind: 'bill', mode, category, title: f.title, amount: f.amount, date: f.date, data: f.due ? { due: f.due } : {} }))
              setF({ ...f, title: '', amount: '', due: '' });
          }}
        >
          <input required placeholder="Who (e.g. Water company)" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
          <input required inputMode="decimal" placeholder="Amount $" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} />
          <label className="small muted">
            Bill date <input required type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
          </label>
          <label className="small muted">
            Due (optional) <input type="date" value={f.due} onChange={(e) => setF({ ...f, due: e.target.value })} />
          </label>
          <button className="btn primary" disabled={busy}>
            Add
          </button>
        </form>
      )}
      {err && <p className="error small">{err}</p>}
      {recent.length === 0 ? (
        <p className="muted small">No bills yet. Send K.I.N. a photo of one (📎) or add it here.</p>
      ) : (
        <ul className="money-list">
          {recent.map((b) => (
            <li key={b.id}>
              <span>
                {b.title} <span className="muted small">· {b.date && fmt(b.date)}</span>
              </span>
              <span>
                {usd(b.amount || 0)}
                {canWrite && (
                  <button className="link-btn" aria-label={`Remove ${b.title}`} onClick={() => act('DELETE', { id: b.id })}>
                    ✕
                  </button>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// ── Credit disputes ────────────────────────────────────
export function DisputeTracker({ items, mode, category, canWrite, today }: { items: Item[]; mode: Mode; category: string; canWrite: boolean; today: string }) {
  const { act, err, busy } = useAct();
  const [f, setF] = useState({ title: '', bureau: 'Equifax', date: today });
  const [adding, setAdding] = useState(false);
  return (
    <section className="panel">
      <h3>
        Credit disputes <InfoTip id="disputes" />
        {canWrite && (
          <button className="link-btn panel-add" onClick={() => setAdding((a) => !a)}>
            {adding ? 'Close' : '+ Log a dispute'}
          </button>
        )}
      </h3>
      {adding && (
        <form
          className="mini-form"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await act('POST', { kind: 'dispute', mode, category, title: f.title, date: f.date, status: 'sent', data: { bureau: f.bureau } }))
              setF({ ...f, title: '' });
          }}
        >
          <input required placeholder="What you disputed (e.g. Late payment, Card ending 1234)" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
          <select value={f.bureau} onChange={(e) => setF({ ...f, bureau: e.target.value })} aria-label="Sent to">
            {BUREAUS.map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
          <label className="small muted">
            Date sent <input required type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
          </label>
          <button className="btn primary" disabled={busy}>
            Add
          </button>
        </form>
      )}
      {err && <p className="error small">{err}</p>}
      {items.length === 0 ? (
        <p className="muted small">Log each dispute letter and the date you sent it. You’ll get an alert if there’s no answer after 30 days.</p>
      ) : (
        <ul className="disputes">
          {items.map((d) => {
            const due = disputeDue(d) || '';
            const left = due ? daysBetween(today, due) : 0;
            const waiting = d.status === 'sent';
            return (
              <li key={d.id} className={waiting && left < 0 ? 'late' : ''}>
                <span className="dp-body">
                  <b>{d.title}</b>
                  <span className="muted small">
                    {String(d.data.bureau || '')} · sent {d.date && fmt(d.date)} ·{' '}
                    {waiting ? (left < 0 ? `no answer, ${-left} days past the 30-day mark` : `answer due ${fmt(due)} (${left} days)`) : 'closed'}
                  </span>
                </span>
                <select
                  value={d.status || 'sent'}
                  disabled={!canWrite}
                  onChange={(e) => act('PATCH', { id: d.id, status: e.target.value })}
                  aria-label={`Status of ${d.title}`}
                >
                  {DISPUTE_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s === 'removed' ? 'Removed ✓' : s[0].toUpperCase() + s.slice(1)}
                    </option>
                  ))}
                </select>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

// ── Checklist with progress ────────────────────────────
export function Checklist({
  steps,
  mode,
  category,
  canWrite,
  suggested,
}: {
  steps: Item[];
  mode: Mode;
  category: string;
  canWrite: boolean;
  suggested: string | null;
}) {
  const { act, err, busy } = useAct();
  const [tpl, setTpl] = useState(suggested || 'home-buying');
  const [newStep, setNewStep] = useState('');
  const sorted = [...steps].sort((a, b) => Number(a.data.order ?? 0) - Number(b.data.order ?? 0));
  const done = sorted.filter((s) => s.status === 'done').length;
  const pct = sorted.length ? Math.round((done / sorted.length) * 100) : 0;
  if (!sorted.length && !canWrite) return null;
  return (
    <section className="panel">
      <h3>
        Checklist <InfoTip id="checklist" />
      </h3>
      {!sorted.length ? (
        <div className="mini-form">
          <select value={tpl} onChange={(e) => setTpl(e.target.value)} aria-label="Checklist">
            {Object.entries(CHECKLIST_TEMPLATES).map(([k, v]) => (
              <option key={k} value={k}>
                {v.title} ({v.steps.length} steps)
              </option>
            ))}
          </select>
          <button className="btn primary" disabled={busy} onClick={() => act('POST', { template: tpl, mode, category })}>
            Start checklist
          </button>
        </div>
      ) : (
        <>
          <div className="progress" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
            <span style={{ width: `${pct}%` }} />
          </div>
          <p className="small muted">
            {done} of {sorted.length} done · {pct}%
          </p>
          <ul className="steps">
            {sorted.map((s) => (
              <li key={s.id} className={s.status === 'done' ? 'is-done' : ''}>
                <label>
                  <input
                    type="checkbox"
                    checked={s.status === 'done'}
                    disabled={!canWrite}
                    onChange={(e) => act('PATCH', { id: s.id, status: e.target.checked ? 'done' : 'todo' })}
                  />
                  <span>{s.title}</span>
                </label>
                {canWrite && (
                  <button className="link-btn" aria-label={`Remove ${s.title}`} onClick={() => act('DELETE', { id: s.id })}>
                    ✕
                  </button>
                )}
              </li>
            ))}
          </ul>
          {canWrite && (
            <form
              className="mini-form"
              onSubmit={async (e) => {
                e.preventDefault();
                if (newStep.trim() && (await act('POST', { kind: 'step', mode, category, title: newStep, status: 'todo', data: { order: sorted.length } }))) setNewStep('');
              }}
            >
              <input placeholder="Add a step" value={newStep} onChange={(e) => setNewStep(e.target.value)} />
              <button className="btn" disabled={busy}>
                Add
              </button>
            </form>
          )}
        </>
      )}
      {err && <p className="error small">{err}</p>}
    </section>
  );
}

// ── Idea scorecard ─────────────────────────────────────
const IDEA_STATUS = ['new', 'doing', 'parked'] as const;
export function IdeaScorecard({ ideas, canWrite }: { ideas: Item[]; canWrite: boolean }) {
  const { act, err } = useAct();
  const ranked = [...ideas].sort((a, b) => ideaScore(b) - ideaScore(a));
  return (
    <section className="panel">
      <h3>
        Idea scorecard <InfoTip id="ideaScore" />
      </h3>
      {ranked.length === 0 ? (
        <p className="muted small">Tell K.I.N. an idea (“Idea: …”). It scores impact, effort and cost, and ranks them here.</p>
      ) : (
        <ol className="ideas">
          {ranked.map((i) => {
            const score = ideaScore(i);
            return (
              <li key={i.id} className={`st-${i.status}`}>
                <span className={`score ${score >= 70 ? 'hi' : score >= 45 ? 'mid' : 'lo'}`}>{score}</span>
                <span className="idea-body">
                  <b>{i.title}</b>
                  <span className="muted small">
                    Impact {String(i.data.impact)}/5 · Effort {String(i.data.effort)}/5 · Cost {String(i.data.cost)}/5
                    {i.data.why ? ` — ${String(i.data.why)}` : ''}
                  </span>
                </span>
                <select value={i.status || 'new'} disabled={!canWrite} onChange={(e) => act('PATCH', { id: i.id, status: e.target.value })} aria-label={`Status of ${i.title}`}>
                  {IDEA_STATUS.map((s) => (
                    <option key={s} value={s}>
                      {s[0].toUpperCase() + s.slice(1)}
                    </option>
                  ))}
                </select>
              </li>
            );
          })}
        </ol>
      )}
      {err && <p className="error small">{err}</p>}
    </section>
  );
}

// ── Countdown chip for the family board etc. ───────────
export function CountdownText({ date, today }: { date: string; today: string }) {
  return <>{countdownLabel(date, today)}</>;
}

export function CategoryLink({ mode, slug, children }: { mode: Mode; slug: string | null; children: React.ReactNode }) {
  return slug ? <Link href={`/${mode}/${slug}`}>{children}</Link> : <>{children}</>;
}
