'use client';
// The F.I.V.E. HQ Command Center: K.I.N. in the middle, key info around it.
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import type { DashboardData, DashTask } from '@/lib/dashboard';
import InfoTip from './InfoTip';
import KinStar, { type KinState } from './KinStar';
import { KinComposer, KinLog, STATE_LABEL } from './KinParts';
import { useKin } from './useKin';
import { Countdowns, MoneyPanel } from './Trackers';
import { usd } from '@/lib/items';

const STAGES: { id: KinState; label: string; hint: string }[] = [
  { id: 'listening', label: 'Listening', hint: 'Nebula' },
  { id: 'thinking', label: 'Thinking', hint: 'Collapse' },
  { id: 'speaking', label: 'Speaking', hint: 'Star' },
  { id: 'idle', label: 'Idle', hint: 'Star dust' },
];

const QUICK: { label: string; prompt: string; review?: boolean }[] = [
  { label: 'Brief me', prompt: 'Give me my brief for today: what’s overdue, what’s due this week, and the top 3 things to focus on.' },
  { label: 'What’s overdue?', prompt: 'What’s overdue right now, and what should I do about each one?' },
  { label: 'Weekly review', prompt: 'Let’s do my weekly review.', review: true },
  { label: 'Sort my inbox', prompt: 'Look at my inbox items and tell me where each one should go. File them if you are confident.' },
];

function fmtDue(d: string, today: string) {
  if (d === today) return 'Today';
  const tomorrow = new Date(Date.parse(today) + 864e5).toISOString().slice(0, 10);
  if (d === tomorrow) return 'Tomorrow';
  return new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function Clock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  if (!now) return <div className="clock" />;
  return (
    <div className="clock">
      <span className="clock-date">{now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</span>
      <span className="clock-time display">{now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit' })}</span>
    </div>
  );
}

function Gauge({ value }: { value: number }) {
  const r = 42, c = 2 * Math.PI * r;
  return (
    <div className="gauge" role="img" aria-label={`${value}% on track`}>
      <svg viewBox="0 0 100 100">
        <defs>
          <linearGradient id="g-track" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0" stopColor="#00b8c8" />
            <stop offset="0.5" stopColor="#ff2e88" />
            <stop offset="1" stopColor="#ff7a2f" />
          </linearGradient>
        </defs>
        <circle cx="50" cy="50" r={r} className="gauge-bg" />
        <circle cx="50" cy="50" r={r} className="gauge-fg" strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} />
      </svg>
      <div className="gauge-label">
        <b className="display">{value}%</b>
        <span>on track</span>
      </div>
    </div>
  );
}

export default function CommandCenter({ data }: { data: DashboardData }) {
  const router = useRouter();
  const kin = useKin();
  const [input, setInput] = useState('');
  const [lab, setLab] = useState(false);
  const [shown, setShown] = useState<KinState>('idle');
  const hud: KinState = lab ? shown : kin.state;
  const [done, setDone] = useState<Record<string, boolean>>({});
  const logRef = useRef<HTMLDivElement>(null);
  const inputWrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: 'smooth' });
  }, [kin.msgs, kin.interim, kin.state]);

  // Morning briefing: the first visit each day, K.I.N. greets you with what matters (built from your data, no AI cost).
  // It's shown right away and spoken on your first tap (browsers only allow speech after a tap).
  useEffect(() => {
    const KEY = 'five_brief_day';
    let seen = '';
    try {
      seen = localStorage.getItem(KEY) || '';
      localStorage.setItem(KEY, data.today);
    } catch {}
    // Opened from the app's "Talk to K.I.N." shortcut: put the cursor in the talk bar.
    if (new URLSearchParams(window.location.search).get('talk')) (inputWrap.current?.querySelector('.kin-input input') as HTMLInputElement | null)?.focus();
    if (seen === data.today) return;
    kin.say(data.brief, false);
    const speakOnTap = (e: Event) => {
      window.removeEventListener('pointerdown', speakOnTap, true);
      // Don't talk over someone who is reaching for the mic or the text box.
      if ((e.target as Element)?.closest?.('.kin-composer')) return;
      if (kin.voiceOut) kin.replay(data.brief);
    };
    window.addEventListener('pointerdown', speakOnTap, true);
    return () => window.removeEventListener('pointerdown', speakOnTap, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const lastReply = [...kin.msgs].reverse().find((m) => m.role === 'assistant' && !m.error);
  const caption =
    kin.state === 'listening'
      ? kin.interim || 'Listening… go ahead.'
      : kin.state === 'thinking'
        ? 'Thinking…'
        : lastReply?.text || `Hey ${data.ownerName}. Tap the mic or type — anything at all.`;

  async function complete(t: DashTask) {
    setDone((d) => ({ ...d, [t.id]: true }));
    await fetch('/api/tasks', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: t.mode, category: t.slug, id: t.id, done: true }),
    });
    router.refresh();
  }

  const alerts: { tone: 'bad' | 'warn' | 'info'; text: string; href?: string; action?: string; ask?: string }[] = [
    ...data.overdue.map((t) => ({
      tone: 'bad' as const,
      text: `${t.text} — was due ${fmtDue(t.due!, data.today)}`,
      href: `/${t.mode}/${t.slug}`,
      action: t.title,
    })),
    ...data.disputes
      .filter((d) => d.overdue)
      .map((d) => ({ tone: 'bad' as const, text: `${d.bureau} hasn’t answered your dispute “${d.title}” in 30 days — follow up`, href: d.slug ? `/${d.mode}/${d.slug}` : '/', action: 'Open' })),
    ...data.money.flatMap((m) =>
      m.snap.dueSoon
        .filter((b) => b.due <= new Date(Date.parse(data.today) + 3 * 864e5).toISOString().slice(0, 10))
        .map((b) => ({ tone: 'warn' as const, text: `${b.payee} ${usd(b.amount)} due ${fmtDue(b.due, data.today)}` })),
    ),
    ...data.money.flatMap((m) => m.snap.rising.slice(0, 1).map((r) => ({ tone: 'info' as const, text: `${r.payee} went up ${usd(r.change)} (${r.pct}%) from last month — worth a call?`, action: 'Ask K.I.N.', ask: `My ${r.payee} bill went up ${usd(r.change)} from last month. How can I lower it?` }))),
    ...(data.stats.inbox ? [{ tone: 'warn' as const, text: `${data.stats.inbox} item${data.stats.inbox > 1 ? 's' : ''} in your Inbox to sort`, action: 'Sort' }] : []),
    ...(!data.aiReady ? [{ tone: 'info' as const, text: 'K.I.N. is in offline mode — add your Claude API key for full answers.', href: '/docs/setup', action: 'Fix' }] : []),
  ];

  return (
    <div className="cc">
      {/* ── LEFT ───────────────────────────────── */}
      <div className="cc-col">
        <section className="glass cc-status">
          <Clock />
          <div className="cc-status-row">
            <Gauge value={data.stats.onTrack} />
            <dl className="mini-stats">
              <div><dt>Open</dt><dd>{data.stats.open}</dd></div>
              <div className={data.stats.overdue ? 'bad' : ''}><dt>Overdue <InfoTip id="overdue" /></dt><dd>{data.stats.overdue}</dd></div>
              <div><dt>Today</dt><dd>{data.stats.dueToday}</dd></div>
              <div><dt>This week <InfoTip id="dueSoon" /></dt><dd>{data.stats.dueWeek}</dd></div>
              <div className={data.stats.inbox ? 'warn' : ''}><dt>Inbox <InfoTip id="inbox" /></dt><dd>{data.stats.inbox}</dd></div>
              <div><dt>System</dt><dd className={`sys ${data.aiReady ? 'ok' : 'off'}`}>{data.aiReady ? 'Online' : 'Offline'}</dd></div>
            </dl>
          </div>
        </section>

        <section className="glass">
          <h3 className="panel-title">
            Coming up <InfoTip id="upcoming" />
          </h3>
          {data.upcoming.length === 0 ? (
            <p className="muted small">Nothing scheduled. Tell K.I.N. about anything with a date.</p>
          ) : (
            <ul className="timeline">
              {data.upcoming.slice(0, 6).map((t) => (
                <li key={t.mode + t.slug + t.id} className={`m-${t.mode}`}>
                  <span className="tl-date">{fmtDue(t.due!, data.today)}</span>
                  <span className="tl-body">
                    <span>{t.text}</span>
                    <Link href={`/${t.mode}/${t.slug}`} className="tl-cat">
                      {t.title}
                    </Link>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <Countdowns items={data.countdowns} modes={data.modes.map((m) => m.mode)} canWrite={data.canWrite} />

        <section className="glass">
          <h3 className="panel-title">
            Alerts <InfoTip id="alerts" />
          </h3>
          {alerts.length === 0 ? (
            <p className="muted small">All clear. Nothing needs you right now. 🌴</p>
          ) : (
            <ul className="alerts">
              {alerts.slice(0, 5).map((a, i) => (
                <li key={i} className={a.tone}>
                  <span className="alert-dot" aria-hidden />
                  <span className="alert-text">{a.text}</span>
                  {a.href ? (
                    <Link href={a.href} className="pill">
                      {a.action}
                    </Link>
                  ) : a.action ? (
                    <button className="pill" onClick={() => kin.send(a.ask || QUICK[3].prompt)}>
                      {a.action}
                    </button>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* ── CENTER: K.I.N. CORE ───────────────── */}
      <div className="cc-col cc-center">
        <section className={`core glass state-${hud}`}>
          <div className="core-stage">
            <KinStar state={kin.state} getLevel={kin.getLevel} controls={lab} onShownChange={setShown} />
            <div className="core-hud core-hud-tl">
              <span className="core-name display">{data.assistantName} Core</span>
              <span className={`kin-status ${hud}`}>{lab && hud !== kin.state ? `Test · ${STATE_LABEL[hud]}` : STATE_LABEL[hud]}</span>
            </div>
            <ul className="core-hud core-hud-tr" aria-label="K.I.N. state">
              {STAGES.map((s) => (
                <li key={s.id} className={hud === s.id ? 'on' : ''}>
                  <span className="dot" />
                  {s.label}
                  <em>{s.hint}</em>
                </li>
              ))}
            </ul>
            <span className={`core-hud core-lab ${lab ? 'open' : ''}`}>
              <button onClick={() => setLab((v) => !v)} aria-pressed={lab}>
                {lab ? 'Close test' : 'Test visual'}
              </button>
              <InfoTip id="kinVisual" />
            </span>
            {!lab && (
              <p className="core-caption" aria-live="polite">
                {caption}
              </p>
            )}
          </div>
          <div ref={inputWrap}>
            <KinComposer kin={kin} input={input} setInput={setInput} big placeholder="Talk to K.I.N. — tap the mic or type anything…" />
          </div>
        </section>

        <section className="glass convo">
          <h3 className="panel-title">
            Conversation <InfoTip id="conversations" />
          </h3>
          <KinLog ref={logRef} kin={kin} greeting="Your conversation with K.I.N. shows here. Everything it files appears as chips you can tap." />
        </section>
      </div>

      {/* ── RIGHT ──────────────────────────────── */}
      <div className="cc-col">
        <section className="glass">
          <h3 className="panel-title">
            Active tasks <InfoTip id="tasks" />
          </h3>
          {data.active.length === 0 ? (
            <p className="muted small">No open tasks. Enjoy it.</p>
          ) : (
            <ul className="cc-tasks">
              {data.active.map((t) => (
                <li key={t.mode + t.slug + t.id} className={`m-${t.mode} ${done[t.id] ? 'is-done' : ''}`}>
                  <input type="checkbox" checked={!!done[t.id]} disabled={!data.canWrite || done[t.id]} onChange={() => complete(t)} aria-label={`Mark done: ${t.text}`} />
                  <span className="active-body">
                    <span>{t.text}</span>
                    <Link href={`/${t.mode}/${t.slug}`} className="tl-cat">
                      {t.mode === 'personal' ? 'Personal' : 'Business'} › {t.title}
                    </Link>
                  </span>
                  {t.due && <span className={`due ${t.due < data.today ? 'overdue' : t.due <= data.today ? 'soon' : ''}`}>{fmtDue(t.due, data.today)}</span>}
                </li>
              ))}
            </ul>
          )}
        </section>

        <MoneyPanel money={data.money} />

        <section className="glass">
          <h3 className="panel-title">
            Quick actions <InfoTip id="quick" />
          </h3>
          <div className="quick">
            {QUICK.map((q) => (
              <button key={q.label} className="quick-btn" onClick={() => kin.send(q.prompt, [], { review: q.review })} disabled={kin.state === 'thinking'}>
                {q.label}
              </button>
            ))}
            <button
              className="quick-btn"
              onClick={() => {
                setInput('Idea: ');
                (inputWrap.current?.querySelector('.kin-input input') as HTMLInputElement | null)?.focus();
              }}
            >
              Capture an idea
            </button>
            <Link className="quick-btn" href="/board">
              Family board
            </Link>
          </div>
        </section>

        <section className="glass">
          <h3 className="panel-title">
            Areas <InfoTip id="mode" />
          </h3>
          {data.modes.map((m) => (
            <div key={m.mode} className={`area m-${m.mode}`}>
              <Link href={`/${m.mode}`} className="area-head">
                <span className="display">{m.label}</span>
                <span className="muted small">
                  {m.open} open{m.overdue ? ` · ${m.overdue} overdue` : ''}
                </span>
              </Link>
              <div className="area-chips">
                {m.categories.map((c) => (
                  <Link key={c.slug} href={`/${m.mode}/${c.slug}`} className={`area-chip ${c.overdue ? 'has-overdue' : ''}`}>
                    {c.title}
                    {c.open > 0 && <b>{c.open}</b>}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </section>

        {data.notes.length > 0 && (
          <section className="glass">
            <h3 className="panel-title">
              Latest notes <InfoTip id="notes" />
            </h3>
            <ul className="latest">
              {data.notes.slice(0, 4).map((n, i) => (
                <li key={i} className={`m-${n.mode}`}>
                  <span>{n.text}</span>
                  <Link href={`/${n.mode}/${n.slug}`} className="tl-cat">
                    {n.title} · {fmtDue(n.date, data.today)}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
