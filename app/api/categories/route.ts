import { withStore } from '@/lib/api';
import { isMode } from '@/lib/config';
import { slugify } from '@/lib/vault-format';

export async function GET() {
  return withStore(async (store) => ({ categories: await store.listCategories() }));
}

export async function POST(req: Request) {
  const b = await req.json();
  return withStore(async (store) => {
    const slug = slugify(b.slug || b.title || '');
    if (!isMode(b.mode) || !slug) throw new Error('mode and title are required');
    if (!(await store.canWrite())) throw new Error('View-only access');
    await store.createCategory(b.mode, slug, String(b.title || slug), String(b.summary || ''));
    return { slug };
  });
}
