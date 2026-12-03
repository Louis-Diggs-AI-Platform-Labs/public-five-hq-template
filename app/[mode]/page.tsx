import Link from 'next/link';
import InfoTip from '@/components/InfoTip';
import Assistant from '@/components/Assistant';
import { config, modeLabel, today, type Mode } from '@/lib/config';
import { requireStore } from '@/lib/store';

export default async function ModeHome({ params }: { params: Promise<{ mode: string }> }) {
  const mode = (await params).mode as Mode;
  const store = await requireStore();
  const cats = await store.listCategories(mode);
  const settings = await store.getSettings();
  const me = await store.me();
  const t = today(settings.timezone);
  const week = new Date(Date.parse(t) + 7 * 864e5).toISOString().slice(0, 10);

  const upcoming: { text: string; due: string; title: string; slug: string }[] = [];
  for (const c of cats) {
    if (!c.openTasks) continue;
    const full = await store.getCategory(mode, c.slug);
    full?.tasks
      .filter((x) => !x.done && x.due && x.due <= week)
      .forEach((x) => upcoming.push({ text: x.text, due: x.due!, title: c.title, slug: c.slug }));
  }
  upcoming.sort((a, b) => a.due.localeCompare(b.due));

  const totalOpen = cats.reduce((s, c) => s + c.openTasks, 0);
  const overdue = cats.reduce((s, c) => s + c.overdue, 0);
  const dueSoon = cats.reduce((s, c) => s + c.dueSoon, 0);
  const dateLabel = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: settings.timezone }).format(new Date());

  return (
    <div className="overview">
      <div className="page-head">
        <div>
          <p className="eyebrow">{dateLabel}</p>
          <h1>{modeLabel(mode)}</h1>
        </div>
        <div className="stats">
          <div className="stat">
            <b>{totalOpen}</b>
            <span>open tasks</span>
          </div>
          <div className={`stat ${overdue ? 'bad' : ''}`}>
            <b>{overdue}</b>
            <span>
              overdue <InfoTip id="overdue" />
            </span>
          </div>
          <div className="stat">
            <b>{dueSoon}</b>
            <span>
              this week <InfoTip id="dueSoon" />
            </span>
          </div>
        </div>
      </div>

      <div className="overview-grid">
        <Assistant assistantName={config.assistantName} ownerName={me.name} mode={mode} />

        <div className="panel">
          <h3>Coming up</h3>
          {upcoming.length === 0 ? (
            <p className="muted">Nothing due in the next 7 days.</p>
          ) : (
            <ul className="upcoming">
              {upcoming.slice(0, 10).map((u, i) => (
                <li key={i}>
                  <span className={`due ${u.due < t ? 'overdue' : 'soon'}`}>{u.due === t ? 'Today' : new Date(u.due + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                  <span>
                    {u.text}
                    <Link href={`/${mode}/${u.slug}`} className="muted small">
                      {' '}· {u.title}
                    </Link>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <h3 className="section-title">
        Categories <InfoTip id="category" />
      </h3>
      <div className="cards">
        {cats.map((c) => (
          <Link key={c.slug} href={`/${mode}/${c.slug}`} className="card">
            <h4>{c.title}</h4>
            <p className="muted">{c.summary || 'No description yet.'}</p>
            <div className="card-foot">
              <span>{c.openTasks} open</span>
              {c.overdue > 0 && <span className="overdue">{c.overdue} overdue</span>}
              {c.dueSoon > 0 && <span className="soon">{c.dueSoon} this week</span>}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
