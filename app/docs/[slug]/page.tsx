import Link from 'next/link';
import { notFound } from 'next/navigation';
import Markdown from '@/components/Markdown';
import { getDoc, listDocs } from '@/lib/docs';
import { glossary } from '@/lib/glossary';

export default async function DocPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  if (slug === 'glossary') {
    return (
      <div>
        <p className="eyebrow">Docs</p>
        <h1>Glossary</h1>
        <p className="lede">The short meaning behind every ⓘ button in the app.</p>
        <dl className="glossary">
          {Object.entries(glossary).map(([id, g]) => (
            <div key={id} id={id}>
              <dt>{g.term}</dt>
              <dd>
                {g.short} {g.doc && <Link href={`/docs/${g.doc}`}>More →</Link>}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    );
  }

  const doc = await getDoc(slug);
  if (!doc) notFound();
  const all = await listDocs();
  const i = all.findIndex((d) => d.slug === slug);
  const prev = all[i - 1];
  const next = all[i + 1];

  return (
    <article>
      <Markdown source={doc.body} className="doc" />
      <nav className="doc-nav">
        {prev ? <Link href={`/docs/${prev.slug}`}>← {prev.title}</Link> : <span />}
        {next ? <Link href={`/docs/${next.slug}`}>{next.title} →</Link> : <span />}
      </nav>
    </article>
  );
}
