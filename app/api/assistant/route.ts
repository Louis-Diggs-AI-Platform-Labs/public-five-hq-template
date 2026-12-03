import { withStore } from '@/lib/api';
import { isMode } from '@/lib/config';
import { MAX_FILES, MAX_TEXT_CHARS, MAX_TOTAL_BYTES, kindOf } from '@/lib/files';
import { runAssistant, type ChatTurn, type InFile } from '@/lib/assistant/brain';

export const maxDuration = 60; // seconds — allows time for web searches and reading files

function cleanFiles(raw: unknown): InFile[] {
  if (!Array.isArray(raw)) return [];
  if (raw.length > MAX_FILES) throw new Error(`Attach up to ${MAX_FILES} files at a time.`);
  let total = 0;
  return raw.map((f: { name?: unknown; mime?: unknown; data?: unknown; text?: unknown }) => {
    const name = String(f.name || 'file').slice(0, 120);
    const mime = String(f.mime || '');
    const kind = kindOf(mime);
    if (!kind) throw new Error(`${name}: that file type isn’t supported. Use a photo/screenshot, PDF, or text file.`);
    if (kind === 'text') {
      const text = String(f.text || '').slice(0, MAX_TEXT_CHARS);
      total += text.length;
      return { name, mime, text };
    }
    const data = String(f.data || '');
    if (!/^[A-Za-z0-9+/=]+$/.test(data)) throw new Error(`${name}: the file data looks damaged. Try again.`);
    total += Math.floor((data.length * 3) / 4);
    return { name, mime, data };
  }).filter(() => {
    if (total > MAX_TOTAL_BYTES) throw new Error('Those files are too big together (4 MB max). Send fewer or smaller files.');
    return true;
  });
}

export async function POST(req: Request) {
  const body = (await req.json()) as {
    message?: string;
    history?: ChatTurn[];
    mode?: string;
    category?: string;
    files?: unknown;
    review?: boolean;
  };
  return withStore(async (store) => {
    const files = cleanFiles(body.files);
    const message = (body.message || '').trim().slice(0, 4000);
    if (!message && !files.length) throw new Error('Say something first.');
    const hint = { ...(body.mode && isMode(body.mode) ? { mode: body.mode, category: body.category } : {}), review: body.review === true };
    return runAssistant(store, message, Array.isArray(body.history) ? body.history : [], hint, files);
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
