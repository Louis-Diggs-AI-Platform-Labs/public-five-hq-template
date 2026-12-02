// Loads the markdown files in docs/ for the in-app Docs area.
// File names look like "03-assistant.md": the number sets the order, the rest is the URL slug.
import { promises as fs } from 'fs';
import path from 'path';

export interface Doc {
  slug: string;
  title: string;
  summary: string;
  body: string;
}

const DIR = path.join(process.cwd(), 'docs');

export async function listDocs(): Promise<Doc[]> {
  const files = (await fs.readdir(DIR)).filter((f) => f.endsWith('.md')).sort();
  return Promise.all(
    files.map(async (f) => {
      const body = await fs.readFile(path.join(DIR, f), 'utf8');
      const title = body.match(/^# (.+)$/m)?.[1] || f;
      const summary = body.match(/^> (.+)$/m)?.[1] || '';
      return { slug: f.replace(/^\d+-/, '').replace(/\.md$/, ''), title, summary, body };
    }),
  );
}

export async function getDoc(slug: string) {
  return (await listDocs()).find((d) => d.slug === slug) || null;
}
