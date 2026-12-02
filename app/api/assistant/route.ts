import { withStore } from '@/lib/api';
import { isMode } from '@/lib/config';
import { runAssistant, type ChatTurn } from '@/lib/assistant/brain';

export const maxDuration = 60; // seconds — allows time for web searches on Vercel

export async function POST(req: Request) {
  const body = (await req.json()) as {
    message?: string;
    history?: ChatTurn[];
    mode?: string;
    category?: string;
  };
  return withStore(async (store) => {
    const message = (body.message || '').trim().slice(0, 4000);
    if (!message) throw new Error('Say something first.');
    const hint = body.mode && isMode(body.mode) ? { mode: body.mode, category: body.category } : undefined;
    return runAssistant(store, message, Array.isArray(body.history) ? body.history : [], hint);
  });
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const mode = url.searchParams.get('mode') || undefined;
  const category = url.searchParams.get('category') || undefined;
  return withStore(async (store) => ({
    log: await store.readLog({
      mode: mode && isMode(mode) ? mode : undefined,
      category,
      limit: Number(url.searchParams.get('limit') || 30),
    }),
  }));
}
