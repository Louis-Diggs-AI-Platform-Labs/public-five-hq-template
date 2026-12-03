// Search everything: tasks, notes, files, trackers, categories and your chats with K.I.N.
import Link from 'next/link';
import InfoTip from '@/components/InfoTip';
import SearchBox from '@/components/SearchBox';
import { requireStore } from '@/lib/store';
import type { SearchHit } from '@/lib/store/types';

export const metadata = { title: 'Search · F.I.V.E. HQ' };

const LABEL: Record<SearchHit['type'], string> = {
  category: 'Areas',
  task: 'Tasks',
  note: 'Notes',
  file: 'Files',
  item: 'Trackers',
  chat: 'Conversations',
};

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = ((await searchParams).q || '').slice(0, 80);
  const store = await requireStore();
  const hits = q.trim().length >= 2 ? await store.search(q) : [];
  const groups = (Object.keys(LABEL) as SearchHit['type'][]).map((t) => ({ t, rows: hits.filter((h) => h.type === t) })).filter((g) => g.rows.length);

  return (
    <div className="search-page">
      <div className="page-head">
        <div>
          <h1>
            Search <InfoTip id="search" />
          </h1>
          <p className="lede">Everything you and K.I.N. have saved: tasks, notes, files, trackers and conversations.</p>
        </div>
      </div>
      <SearchBox initial={q} />
      {q.trim().length >= 2 && hits.length === 0 && <p className="muted">Nothing found for “{q}”.</p>}
      {groups.map((g) => (
        <section key={g.t} className="panel">
          <h3>
            {LABEL[g.t]} <span className="muted small">({g.rows.length})</span>
          </h3>
          <ul className="search-hits">
            {g.rows.map((h, i) => (
              <li key={i} className={h.mode ? `m-${h.mode}` : ''}>
                {h.type === 'file' ? (
                  <a href={h.href} target="_blank" rel="noreferrer">
                    {h.title}
                  </a>
                ) : (
                  <Link href={h.href}>{h.title}</Link>
                )}
                <span className="muted small">
                  {[h.detail, h.date].filter(Boolean).join(' · ')}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
