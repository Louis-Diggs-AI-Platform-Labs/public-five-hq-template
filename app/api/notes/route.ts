import { withStore } from '@/lib/api';
import { isMode } from '@/lib/config';

export async function POST(req: Request) {
  const b = await req.json();
  return withStore(async (store) => {
    if (!isMode(b.mode) || !b.category || !b.text) throw new Error('mode, category and text are required');
    if (!(await store.canWrite())) throw new Error('View-only access');
    return { note: await store.addNote(b.mode, b.category, String(b.text)) };
  });
}
