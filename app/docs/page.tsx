import Link from 'next/link';
import { listDocs } from '@/lib/docs';

export default async function DocsHome() {
  const docs = await listDocs();
  return (
    <div>
      <p className="eyebrow">Documentation</p>
      <h1>How your F.I.V.E. HQ works</h1>
      <p className="lede">
        Everything that was built, what each piece does, and how to change it. Start with the overview, or jump to the part
        you’re curious about. Tap any ⓘ in the app for a one-line meaning.
      </p>
      <div className="cards">
        {docs.map((d) => (
          <Link key={d.slug} href={`/docs/${d.slug}`} className="card">
            <h4>{d.title}</h4>
            <p className="muted">{d.summary}</p>
          </Link>
        ))}
        <Link href="/docs/glossary" className="card">
          <h4>Glossary</h4>
          <p className="muted">Every term behind the ⓘ buttons, in one place.</p>
        </Link>
      </div>
    </div>
  );
}
