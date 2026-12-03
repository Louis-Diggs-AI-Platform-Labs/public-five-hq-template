// DEMO MODE: show F.I.V.E. HQ to a friend, neighbor or business contact without any of your data.
//
// • A demo visitor gets a private, throw-away copy of the SAMPLE data (vault.example), with dates
//   moved so it always looks current. Your real data is never loaded: while the demo cookie is set,
//   every page and API uses the demo copy instead (lib/store/index.ts).
// • Two ways in: the owner taps "Show demo on this device" (which signs the owner out first, so
//   handing over the phone is safe), or someone opens the owner's demo link (/demo?code=…).
// • K.I.N. works in the demo on the owner's Claude key, capped at a few messages per visitor
//   (Settings → Demo) and a daily total, always on the cheapest model with web search off.
// • Copies live in the server's temporary folder and are deleted after a day.
import { createHmac, randomBytes, timingSafeEqual } from 'crypto';
import { promises as fs, existsSync } from 'fs';
import path from 'path';
import { config, today } from './config';
import type { Item, NewItem } from './items';
import { addDays } from './items';

export const DEMO_COOKIE = 'five_demo';
export const DEMO_DAILY_TOTAL = Number(process.env.DEMO_DAILY_LIMIT || 100); // all demo visitors together, per day
const BASE = '2026-12-03'; // the date the sample data was written for
const DIR = process.env.VERCEL ? '/tmp/five-demo' : path.join(process.env.TMPDIR || '/tmp', 'five-demo');
const ID_RE = /^[a-f0-9]{24}$/;

function secret() {
  return process.env.DEMO_SECRET || config.supabaseSecret || config.anthropicKey || config.cronSecret || 'five-hq-local-demo';
}
const sign = (id: string) => createHmac('sha256', secret()).update('demo:' + id).digest('hex').slice(0, 32);

export function newDemoCookie() {
  const id = randomBytes(12).toString('hex');
  return { id, value: `${id}.${sign(id)}` };
}

/** The demo id from a cookie value, only if it was issued by this server. */
export function demoIdFrom(value: string | undefined | null): string | null {
  if (!value) return null;
  const [id, sig] = value.split('.');
  if (!id || !sig || !ID_RE.test(id)) return null;
  const want = Buffer.from(sign(id));
  const got = Buffer.from(sig);
  return want.length === got.length && timingSafeEqual(want, got) ? id : null;
}

export function codesMatch(a: string, b: string) {
  if (!a || !b) return false;
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function newDemoCode() {
  return randomBytes(9).toString('base64url').replace(/[^A-Za-z0-9]/g, '').slice(0, 12);
}

/** Copy of the sample data for this visitor (created on first use). */
export async function demoRoot(id: string) {
  const root = path.join(DIR, id);
  if (existsSync(path.join(root, '.ready'))) return root;
  await cleanup();
  const shift = Math.round((Date.parse(today()) - Date.parse(BASE)) / 864e5);
  await copyShifted(path.join(process.cwd(), 'vault.example'), root, shift);
  await fs.writeFile(path.join(root, 'items.jsonl'), sampleItems().map((i) => JSON.stringify(i)).join('\n') + '\n');
  await fs.writeFile(path.join(root, '.ready'), new Date().toISOString());
  return root;
}

/** K.I.N. messages used by ALL demo visitors in the last 24 hours. */
export async function demoMessagesToday() {
  if (!existsSync(DIR)) return 0;
  const since = new Date(Date.now() - 864e5).toISOString();
  let n = 0;
  for (const d of await fs.readdir(DIR)) {
    try {
      const raw = await fs.readFile(path.join(DIR, d, 'usage.jsonl'), 'utf8');
      n += raw.split('\n').filter((l) => l.includes('"assistant"') && (JSON.parse(l).at || '') >= since).length;
    } catch {}
  }
  return n;
}

async function cleanup() {
  if (!existsSync(DIR)) return;
  const cutoff = Date.now() - 864e5;
  for (const d of await fs.readdir(DIR)) {
    try {
      const st = await fs.stat(path.join(DIR, d));
      if (st.mtimeMs < cutoff) await fs.rm(path.join(DIR, d), { recursive: true, force: true });
    } catch {}
  }
}

/** Copies the sample vault, moving every date forward so the demo always looks current. */
async function copyShifted(src: string, dest: string, days: number) {
  await fs.mkdir(dest, { recursive: true });
  for (const e of await fs.readdir(src, { withFileTypes: true })) {
    const s = path.join(src, e.name);
    const d = path.join(dest, e.name);
    if (e.isDirectory()) await copyShifted(s, d, days);
    else if (e.name.endsWith('.md')) {
      const text = await fs.readFile(s, 'utf8');
      await fs.writeFile(d, days ? text.replace(/\b(20\d\d-\d\d-\d\d)\b/g, (m) => addDays(m, days)) : text);
    } else await fs.copyFile(s, d);
  }
}

/** Sample trackers, dated relative to today. */
function sampleItems(): Item[] {
  const t = today();
  const m0 = t.slice(0, 7);
  const lastMonth = new Date(Date.parse(m0 + '-01') - 864e5).toISOString().slice(0, 7);
  const at = (month: string, d: number) => `${month}-${String(d).padStart(2, '0')}`;
  const mk = (n: NewItem): Item => ({ ...n, id: randomBytes(8).toString('hex'), createdAt: new Date().toISOString() });
  const bill = (title: string, amount: number, month: string, d: number, due?: string) =>
    mk({ kind: 'bill', mode: 'personal', category: 'home', title, date: at(month, d), amount, status: null, data: due ? { due } : {} });
  const step = (title: string, order: number, done: boolean) =>
    mk({ kind: 'step', mode: 'personal', category: 'home-buying', title, date: null, amount: null, status: done ? 'done' : 'todo', data: { order } });
  const idea = (title: string, impact: number, effort: number, cost: number, why: string) =>
    mk({ kind: 'idea', mode: 'business', category: 'ideas', title, date: t, amount: null, status: 'new', data: { impact, effort, cost, why } });
  return [
    bill('Electric company', 118.2, lastMonth, 3),
    bill('Electric company', 146.75, m0, 1, addDays(t, 2)),
    bill('Internet', 79.99, lastMonth, 5),
    bill('Internet', 79.99, m0, 1, addDays(t, 6)),
    bill('Water', 41.1, lastMonth, 8),
    bill('Water', 44.3, m0, 2),
    bill('Phone plan', 95, m0, 1),
    mk({ kind: 'countdown', mode: 'personal', category: 'trips', title: 'Beach vacation', date: addDays(t, 23), amount: null, status: null, data: {} }),
    mk({ kind: 'countdown', mode: 'personal', category: 'home-buying', title: 'Target closing date', date: addDays(t, 61), amount: null, status: null, data: {} }),
    mk({ kind: 'countdown', mode: 'business', category: null, title: 'Product launch', date: addDays(t, 40), amount: null, status: null, data: {} }),
    mk({ kind: 'dispute', mode: 'personal', category: 'credit-repair', title: 'Late payment reported in error (auto loan)', date: addDays(t, -34), amount: null, status: 'sent', data: { bureau: 'Experian' } }),
    mk({ kind: 'dispute', mode: 'personal', category: 'credit-repair', title: 'Old medical collection', date: addDays(t, -12), amount: null, status: 'sent', data: { bureau: 'Equifax' } }),
    step('Check credit reports and scores', 0, true),
    step('Set a budget and down-payment target', 1, true),
    step('Gather documents (pay stubs, W-2s, bank statements)', 2, true),
    step('Get pre-approved by a lender', 3, false),
    step('Choose a real estate agent', 4, false),
    step('Tour homes and pick one', 5, false),
    step('Make an offer', 6, false),
    step('Closing day', 7, false),
    idea('Website care plan for past clients', 4, 2, 1, 'Recurring revenue from people who already trust you'),
    idea('Weekend workshop for local small businesses', 3, 3, 2, 'Good visibility; one-time income'),
    idea('Build a mobile app version', 4, 5, 4, 'Big upside but months of work'),
  ];
}
