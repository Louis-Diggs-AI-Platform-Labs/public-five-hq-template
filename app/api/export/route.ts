// Download everything you can see as one JSON file (your backup).
import { NextResponse } from 'next/server';
import { getStore } from '@/lib/store';

export async function GET() {
  let store;
  try {
    store = await getStore();
  } catch {
    return NextResponse.json({ error: 'Please sign in.' }, { status: 401 });
  }
  const categories = [];
  for (const c of await store.listCategories()) {
    const full = await store.getCategory(c.mode, c.slug);
    if (full) categories.push({ mode: full.mode, slug: full.slug, title: full.title, summary: full.summary, context: full.context, tasks: full.tasks, notes: full.notes });
  }
  const body = {
    exportedAt: new Date().toISOString(),
    app: 'F.I.V.E. HQ',
    modeContext: Object.fromEntries(await Promise.all((await store.allowedModes()).map(async (m) => [m, await store.modeContext(m)]))),
    categories,
    inbox: await store.readInbox(),
    trackers: await store.listItems().catch(() => []),
    files: (await store.listAttachments({ limit: 1000 }).catch(() => [])).map(({ name, mime, size, mode, category, summary, createdAt }) => ({ name, mime, size, mode, category, summary, createdAt })),
  };
  const date = new Date().toISOString().slice(0, 10);
  return new NextResponse(JSON.stringify(body, null, 2), {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="five-hq-backup-${date}.json"`,
    },
  });
}
