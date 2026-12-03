// Trackers: add / update / remove bills, countdowns, disputes, checklist steps, ideas.
import { NextResponse } from 'next/server';
import { isMode } from '@/lib/config';
import { CHECKLIST_TEMPLATES, isDate, isItemKind, type NewItem } from '@/lib/items';
import { getStore } from '@/lib/store';

const text = (v: unknown, max = 160) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const slug = (v: unknown) => (typeof v === 'string' && /^[a-z0-9-]{1,80}$/.test(v) ? v : null);

function cleanData(v: unknown) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return {};
  const out: Record<string, string | number | boolean> = {};
  for (const [k, val] of Object.entries(v).slice(0, 12)) {
    if (!/^[a-z_]{1,20}$/.test(k)) continue;
    if (typeof val === 'string') out[k] = val.slice(0, 300);
    else if (typeof val === 'number' && Number.isFinite(val)) out[k] = val;
    else if (typeof val === 'boolean') out[k] = val;
  }
  return out;
}

async function run(fn: () => Promise<unknown>) {
  try {
    return NextResponse.json((await fn()) ?? { ok: true });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}

export async function POST(req: Request) {
  return run(async () => {
    const store = await getStore();
    if (!(await store.canWrite())) throw new Error('You have view-only access.');
    const b = await req.json();
    if (!isMode(b.mode) || !(await store.allowedModes()).includes(b.mode)) throw new Error('Pick Personal or Business.');
    // Start a checklist from a template
    if (b.template) {
      const tpl = CHECKLIST_TEMPLATES[String(b.template)];
      const category = slug(b.category);
      if (!tpl || !category) throw new Error('Unknown checklist.');
      const existing = await store.listItems({ kind: 'step', mode: b.mode, category });
      let n = existing.length;
      for (const s of tpl.steps) {
        if (existing.some((e) => e.title.toLowerCase() === s.toLowerCase())) continue;
        await store.addItem({ kind: 'step', mode: b.mode, category, title: s, date: null, amount: null, status: 'todo', data: { order: n++ } });
      }
      return { ok: true };
    }
    if (!isItemKind(b.kind)) throw new Error('Unknown tracker type.');
    const title = text(b.title);
    if (!title) throw new Error('Add a name.');
    const item: NewItem = {
      kind: b.kind,
      mode: b.mode,
      category: slug(b.category),
      title,
      date: isDate(b.date) ? b.date : null,
      amount: b.amount === undefined || b.amount === '' || b.amount === null ? null : Math.round(Number(b.amount) * 100) / 100,
      status: text(b.status, 20) || null,
      data: cleanData(b.data),
    };
    if (item.amount !== null && !Number.isFinite(item.amount)) throw new Error('Amount must be a number.');
    if ((item.kind === 'countdown' || item.kind === 'bill' || item.kind === 'dispute') && !item.date) throw new Error('Add a date.');
    if (item.kind === 'bill' && !(item.amount! > 0)) throw new Error('Add the amount.');
    return store.addItem(item);
  });
}

export async function PATCH(req: Request) {
  return run(async () => {
    const store = await getStore();
    const b = await req.json();
    const patch: Record<string, unknown> = {};
    if (b.status !== undefined) patch.status = text(b.status, 20) || null;
    if (b.title !== undefined) patch.title = text(b.title) || undefined;
    if (b.date !== undefined) patch.date = isDate(b.date) ? b.date : null;
    if (b.data !== undefined) patch.data = cleanData(b.data);
    return store.updateItem(text(b.id, 80), patch);
  });
}

export async function DELETE(req: Request) {
  return run(async () => {
    const store = await getStore();
    await store.deleteItem(text((await req.json()).id, 80));
  });
}
