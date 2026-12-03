import Link from 'next/link';
import { notFound } from 'next/navigation';
import InfoTip from '@/components/InfoTip';
import NewCategory from '@/components/NewCategory';
import SideLink from '@/components/SideLink';
import { isMode, modeLabel } from '@/lib/config';
import { requireStore } from '@/lib/store';

export default async function ModeLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ mode: string }>;
}) {
  const { mode } = await params;
  if (!isMode(mode)) notFound();
  const store = await requireStore();
  if (!(await store.allowedModes()).includes(mode)) notFound();
  const cats = await store.listCategories(mode);
  const canWrite = await store.canWrite();

  return (
    <div className={`shell mode-${mode}`}>
      <aside className="sidebar">
        <Link href={`/${mode}`} className="side-overview">
          {modeLabel(mode)} overview
        </Link>
        <p className="side-label">
          Categories <InfoTip id="category" />
        </p>
        <ul>
          {cats.map((c) => (
            <li key={c.slug}>
              <SideLink href={`/${mode}/${c.slug}`}>
                <span className="side-title">{c.title}</span>
                {c.overdue > 0 ? (
                  <span className="count overdue" title={`${c.overdue} overdue`}>{c.overdue}</span>
                ) : c.openTasks > 0 ? (
                  <span className="count" title={`${c.openTasks} open tasks`}>{c.openTasks}</span>
                ) : null}
              </SideLink>
            </li>
          ))}
        </ul>
        {canWrite && <NewCategory mode={mode} />}
      </aside>
      <main className="content">{children}</main>
    </div>
  );
}
