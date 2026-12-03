import Link from 'next/link';
import { notFound } from 'next/navigation';
import InfoTip from '@/components/InfoTip';
import Assistant from '@/components/Assistant';
import FileList from '@/components/FileList';
import Markdown from '@/components/Markdown';
import NoteList from '@/components/NoteList';
import TaskList from '@/components/TaskList';
import { BillsPanel, Checklist, DisputeTracker, IdeaScorecard } from '@/components/Trackers';
import { guessTemplate } from '@/lib/items';
import { config, modeLabel, today, type Mode } from '@/lib/config';
import { requireStore } from '@/lib/store';
import { isBlankContext } from '@/lib/vault-format';

export default async function CategoryPage({ params }: { params: Promise<{ mode: string; category: string }> }) {
  const { mode, category } = (await params) as { mode: Mode; category: string };
  const store = await requireStore();
  const cat = await store.getCategory(mode, category);
  if (!cat) notFound();
  const canWrite = await store.canWrite();
  const settings = await store.getSettings();
  const me = await store.me();
  const log = await store.readLog({ mode, category, limit: 20 });
  const files = await store.listAttachments({ mode, category, limit: 30 }).catch(() => []);
  const hasContext = !isBlankContext(cat.context);
  const t = today(settings.timezone);
  const items = await store.listItems({ mode, category }).catch(() => []);
  const of = (k: string) => items.filter((i) => i.kind === k);
  // Show a tracker when it has data, or when the category's name suggests it.
  const showBills = of('bill').length > 0 || /bill|home|utilit|expense|money|finance/.test(category);
  const showDisputes = of('dispute').length > 0 || /credit/.test(category);
  const template = guessTemplate(category);
  const showChecklist = of('step').length > 0 || !!template;
  const showIdeas = of('idea').length > 0 || (mode === 'business' && /idea/.test(category));

  return (
    <div className="category">
      <div className="page-head">
        <div>
          <p className="eyebrow">
            <Link href={`/${mode}`}>{modeLabel(mode)}</Link> ›
          </p>
          <h1>{cat.title}</h1>
          {cat.summary && <p className="lede">{cat.summary}</p>}
        </div>
      </div>

      <div className="category-grid">
        <div className="stack">
          <section className="panel">
            <h3>
              Tasks <InfoTip id="tasks" />
            </h3>
            <TaskList mode={mode} category={category} tasks={cat.tasks} today={t} canWrite={canWrite} />
          </section>

          {showChecklist && <Checklist steps={of('step')} mode={mode} category={category} canWrite={canWrite} suggested={template} />}
          {showDisputes && <DisputeTracker items={of('dispute')} mode={mode} category={category} canWrite={canWrite} today={t} />}
          {showBills && <BillsPanel bills={of('bill')} mode={mode} category={category} canWrite={canWrite} />}
          {showIdeas && <IdeaScorecard ideas={of('idea')} canWrite={canWrite} />}

          <section className="panel">
            <h3>
              Notes <InfoTip id="notes" />
            </h3>
            <NoteList mode={mode} category={category} notes={cat.notes} canWrite={canWrite} />
          </section>

          <section className="panel">
            <h3>
              Files <InfoTip id="attachments" />
            </h3>
            <FileList files={files} />
          </section>

          <section className="panel">
            <h3>
              Context <InfoTip id="context" />
            </h3>
            {hasContext ? (
              <Markdown source={cat.context} />
            ) : (
              <p className="muted">
                No standing context yet. Tell {config.assistantName} your goals and key facts for this area, or edit{' '}
                <code>
                  vault/{mode}/{category}/CONTEXT.md
                </code>
                .
              </p>
            )}
          </section>

          <section className="panel">
            <h3>
              Conversation history <InfoTip id="conversations" />
            </h3>
            {log.length === 0 ? (
              <p className="muted">No conversations about this yet.</p>
            ) : (
              <ul className="history">
                {log.map((l, i) => (
                  <li key={i} className={l.role}>
                    <span className="who">{l.role === 'user' ? 'You' : config.assistantName}</span>
                    <span>{l.text}</span>
                    <time>{new Date(l.at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</time>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="sticky">
          <Assistant
            assistantName={config.assistantName}
            ownerName={me.name}
            mode={mode}
            category={category}
            categoryTitle={cat.title}
            compact
          />
        </div>
      </div>
    </div>
  );
}
