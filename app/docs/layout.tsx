import SideLink from '@/components/SideLink';
import { listDocs } from '@/lib/docs';

export default async function DocsLayout({ children }: { children: React.ReactNode }) {
  const docs = await listDocs();
  return (
    <div className="shell docs-shell">
      <aside className="sidebar">
        <SideLink href="/docs">
          <span className="side-title">Docs home</span>
        </SideLink>
        <p className="side-label">Guides</p>
        <ul>
          {docs.map((d) => (
            <li key={d.slug}>
              <SideLink href={`/docs/${d.slug}`}>
                <span className="side-title">{d.title}</span>
              </SideLink>
            </li>
          ))}
          <li>
            <SideLink href="/docs/glossary">
              <span className="side-title">Glossary (all ⓘ meanings)</span>
            </SideLink>
          </li>
        </ul>
      </aside>
      <main className="content docs">{children}</main>
    </div>
  );
}
