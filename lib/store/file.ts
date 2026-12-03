// LOCAL MODE: everything lives in markdown files under vault/.
// These are the exact files Claude Code reads and writes, so the dashboard,
// K.I.N. and Claude Code always see the same data.
import { promises as fs, existsSync } from 'fs';
import path from 'path';
import { config, MODES, type Mode, today } from '../config';
import { withDefaults, type AppSettings } from '../settings';
import { summarize } from '../usage';
import { STARTER_AREAS } from '../reset';
import {
  formatContext,
  formatNote,
  formatTask,
  parseContext,
  parseNotes,
  parseTasks,
  removeNoteFromMarkdown,
  removeTaskFromMarkdown,
  toggleTaskInMarkdown,
} from '../vault-format';
import type { Attachment, Category, CategorySummary, Item, LogEntry, Note, SearchHit, Store, Task, UsageEntry } from './types';
import { safeName } from '../files';

const ROOT = process.cwd();
let resolvedRoot: string | null = null;

async function copyDir(src: string, dest: string) {
  await fs.mkdir(dest, { recursive: true });
  for (const e of await fs.readdir(src, { withFileTypes: true })) {
    const s = path.join(src, e.name);
    const d = path.join(dest, e.name);
    if (e.isDirectory()) await copyDir(s, d);
    else await fs.copyFile(s, d);
  }
}

/**
 * Where the vault is:
 *  - vault/ if it exists (your real data)
 *  - otherwise vault/ is created from vault.example/ (demo data) on first run
 *  - on Vercel (read-only disk) a scratch copy in /tmp is used; it resets on redeploy
 */
async function defaultRoot(): Promise<string> {
  if (resolvedRoot) return resolvedRoot;
  const real = process.env.FIVE_VAULT_DIR || path.join(ROOT, 'vault');
  if (existsSync(real)) return (resolvedRoot = real);
  const example = path.join(ROOT, 'vault.example');
  const target = process.env.VERCEL ? '/tmp/five-vault' : real;
  if (!existsSync(target)) await copyDir(example, target);
  return (resolvedRoot = target);
}

async function read(file: string) {
  try {
    return await fs.readFile(file, 'utf8');
  } catch {
    return '';
  }
}

async function appendLine(file: string, header: string, line: string) {
  const cur = await read(file);
  const base = cur ? cur.replace(/\s*$/, '\n') : `# ${header}\n\n`;
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, base + line + '\n');
}

async function readSettingsAt(root: string): Promise<AppSettings> {
  try {
    return withDefaults(JSON.parse(await read(path.join(root, 'settings.json')) || '{}'));
  } catch {
    return withDefaults({});
  }
}

function counts(tasks: Task[], tz?: string) {
  const t = today(tz);
  const week = new Date(Date.parse(t) + 7 * 864e5).toISOString().slice(0, 10);
  const open = tasks.filter((x) => !x.done);
  return {
    openTasks: open.length,
    overdue: open.filter((x) => x.due && x.due < t).length,
    dueSoon: open.filter((x) => x.due && x.due >= t && x.due <= week).length,
  };
}

async function loadCategoryAt(root: string, mode: Mode, slug: string): Promise<Category | null> {
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  const dir = path.join(root, mode, slug);
  if (!existsSync(dir)) return null;
  const ctx = parseContext(await read(path.join(dir, 'CONTEXT.md')), slug);
  const tasks = parseTasks(await read(path.join(dir, 'tasks.md')));
  const notes = parseNotes(await read(path.join(dir, 'notes.md')));
  const tz = (await readSettingsAt(root)).timezone;
  return {
    mode,
    slug,
    title: ctx.title,
    summary: ctx.summary,
    context: ctx.body,
    tasks,
    notes,
    ...counts(tasks, tz),
  };
}

function readJsonl<T>(raw: string): T[] {
  return raw.split('\n').filter(Boolean).flatMap((l) => {
    try {
      return [JSON.parse(l) as T];
    } catch {
      return [];
    }
  });
}

export interface FileStoreOptions {
  /** Use another folder (demo mode uses a private copy of the sample data). */
  root?: string;
  /** Demo visitor: name shown and a message cap. */
  demo?: { name: string; messageCap: number; dailyTotal: number; usedByAllDemos: () => Promise<number> };
}

export function fileStore(opts: FileStoreOptions = {}): Store {
  const vaultRoot = async () => opts.root || defaultRoot();
  const readSettings = async (): Promise<AppSettings> => {
    const s = await readSettingsAt(await vaultRoot());
    // Demo visitors: cheapest model, no web search, capped messages.
    return opts.demo ? { ...s, ownerName: opts.demo.name, model: 'claude-haiku-5-5', webSearch: false, messagesPerDay: opts.demo.messageCap || 0, demoCode: '' } : s;
  };
  const loadCategory = async (mode: Mode, slug: string) => loadCategoryAt(await vaultRoot(), mode, slug);
  const itemsFile = async () => path.join(await vaultRoot(), 'items.jsonl');
  const readItems = async () => readJsonl<Item>(await read(await itemsFile()));
  const writeItems = async (items: Item[]) => fs.writeFile(await itemsFile(), items.map((i) => JSON.stringify(i)).join('\n') + (items.length ? '\n' : ''));
  const catFile = async (mode: Mode, slug: string, f: string) => {
    if (!/^[a-z0-9-]+$/.test(slug)) throw new Error('Bad category');
    return path.join(await vaultRoot(), mode, slug, f);
  };
  return {
    kind: 'local',
    async allowedModes() {
      return [...MODES];
    },
    async canWrite() {
      return true;
    },
    async modeContext(mode) {
      return read(path.join(await vaultRoot(), mode, 'CONTEXT.md'));
    },
    async listCategories(mode) {
      const root = await vaultRoot();
      const out: CategorySummary[] = [];
      for (const m of mode ? [mode] : MODES) {
        const dir = path.join(root, m);
        if (!existsSync(dir)) continue;
        const entries = (await fs.readdir(dir, { withFileTypes: true }))
          .filter((e) => e.isDirectory() && !e.name.startsWith('.') && !e.name.startsWith('_'))
          .map((e) => e.name)
          .sort();
        for (const slug of entries) {
          const c = await loadCategory(m, slug);
          if (c) {
            const { context, tasks, notes, ...summary } = c;
            void context; void tasks; void notes;
            out.push(summary);
          }
        }
      }
      return out;
    },
    getCategory: loadCategory,
    async createCategory(mode, slug, title, summary) {
      const dir = path.join(await vaultRoot(), mode, slug);
      if (existsSync(dir)) return;
      await fs.mkdir(dir, { recursive: true });
      await fs.writeFile(path.join(dir, 'CONTEXT.md'), formatContext(title, summary));
      await fs.writeFile(path.join(dir, 'tasks.md'), '# Tasks\n\n');
      await fs.writeFile(path.join(dir, 'notes.md'), '# Notes\n\n');
    },
    async addTask(mode, slug, text, due) {
      const file = path.join(await vaultRoot(), mode, slug, 'tasks.md');
      const line = formatTask(text, due);
      await appendLine(file, 'Tasks', line);
      const tasks = parseTasks(await read(file));
      return tasks[tasks.length - 1];
    },
    async setTaskDone(mode, slug, id, done) {
      const file = path.join(await vaultRoot(), mode, slug, 'tasks.md');
      await fs.writeFile(file, toggleTaskInMarkdown(await read(file), id, done));
    },
    async addNote(mode, slug, text, date) {
      const file = path.join(await vaultRoot(), mode, slug, 'notes.md');
      const d = date || today((await readSettings()).timezone);
      await appendLine(file, 'Notes', formatNote(d, text));
      const notes = parseNotes(await read(file));
      return notes[notes.length - 1] as Note;
    },
    async addInbox(text) {
      await appendLine(path.join(await vaultRoot(), 'inbox.md'), 'Inbox', formatNote(today((await readSettings()).timezone), text));
    },
    async readInbox() {
      return parseNotes(await read(path.join(await vaultRoot(), 'inbox.md'))).map(({ date, text }) => ({ date, text }));
    },
    async appendLog(entries) {
      const file = path.join(await vaultRoot(), 'assistant-log.jsonl');
      await fs.appendFile(file, entries.map((e) => JSON.stringify(e)).join('\n') + '\n');
    },
    async readLog(filter = {}) {
      const raw = await read(path.join(await vaultRoot(), 'assistant-log.jsonl'));
      let rows = raw
        .split('\n')
        .filter(Boolean)
        .map((l) => {
          try {
            return JSON.parse(l) as LogEntry;
          } catch {
            return null;
          }
        })
        .filter((x): x is LogEntry => !!x);
      if (filter.mode) rows = rows.filter((r) => r.mode === filter.mode);
      if (filter.category) rows = rows.filter((r) => r.category === filter.category);
      return rows.slice(-(filter.limit ?? 50));
    },
    getSettings: readSettings,
    async saveSettings(patch) {
      const cur = await readSettings();
      await fs.writeFile(path.join(await vaultRoot(), 'settings.json'), JSON.stringify({ ...cur, ...patch }, null, 2) + '\n');
    },
    async recordUsage(entry) {
      await fs.appendFile(path.join(await vaultRoot(), 'usage.jsonl'), JSON.stringify(entry) + '\n');
    },
    async usageSummary(since) {
      const raw = await read(path.join(await vaultRoot(), 'usage.jsonl'));
      const rows = raw.split('\n').filter(Boolean).flatMap((l) => {
        try {
          return [JSON.parse(l) as UsageEntry];
        } catch {
          return [];
        }
      });
      return summarize(rows, since);
    },
    async me() {
      if (opts.demo) return { name: opts.demo.name, email: '', isOwner: false, demo: true };
      const s = await readSettings();
      return { name: s.ownerName || config.ownerName, email: '', isOwner: true };
    },
    async messagesToday() {
      if (!opts.demo) return 0; // local mode = just you, on your own computer: no daily limit
      // All demo visitors share a daily total too, so a shared link can't run up the owner's bill.
      if ((await opts.demo.usedByAllDemos()) >= opts.demo.dailyTotal) return Number.MAX_SAFE_INTEGER;
      const since = new Date(Date.now() - 24 * 3600e3).toISOString();
      return readJsonl<UsageEntry>(await read(path.join(await vaultRoot(), 'usage.jsonl'))).filter((u) => u.kind === 'assistant' && u.at >= since).length;
    },
    async deleteTask(mode, slug, id) {
      const file = await catFile(mode, slug, 'tasks.md');
      await fs.writeFile(file, removeTaskFromMarkdown(await read(file), id));
    },
    async deleteNote(mode, slug, id) {
      const file = await catFile(mode, slug, 'notes.md');
      await fs.writeFile(file, removeNoteFromMarkdown(await read(file), id));
    },
    async deleteAttachment(id) {
      const root = await vaultRoot();
      const full = path.resolve(root, Buffer.from(id, 'base64url').toString('utf8'));
      if (!full.startsWith(path.resolve(root) + path.sep)) return;
      await fs.rm(full, { force: true });
      const idx = path.join(path.dirname(full), 'index.jsonl');
      const rows = readJsonl<Attachment>(await read(idx)).filter((a) => a.id !== id);
      await fs.writeFile(idx, rows.map((r) => JSON.stringify(r)).join('\n') + (rows.length ? '\n' : ''));
    },
    async listItems(f = {}) {
      let rows = await readItems();
      if (f.kind) rows = rows.filter((i) => i.kind === f.kind);
      if (f.mode) rows = rows.filter((i) => i.mode === f.mode);
      if (f.category !== undefined) rows = rows.filter((i) => (i.category ?? null) === f.category);
      rows.sort((a, b) => (a.date || a.createdAt).localeCompare(b.date || b.createdAt));
      return f.limit ? rows.slice(-f.limit) : rows;
    },
    async addItem(n) {
      const item: Item = { ...n, id: crypto.randomUUID(), createdAt: new Date().toISOString() };
      await fs.appendFile(await itemsFile(), JSON.stringify(item) + '\n');
      return item;
    },
    async updateItem(id, patch) {
      const rows = await readItems();
      const i = rows.findIndex((r) => r.id === id);
      if (i < 0) return null;
      rows[i] = { ...rows[i], ...patch, data: patch.data ? { ...rows[i].data, ...patch.data } : rows[i].data };
      await writeItems(rows);
      return rows[i];
    },
    async deleteItem(id) {
      await writeItems((await readItems()).filter((r) => r.id !== id));
    },
    async resetAll(areas) {
      if (opts.demo) throw new Error('Not available in the demo.');
      const root = await vaultRoot();
      for (const mode of ['personal', 'business'] as const) {
        const modeDir = path.join(root, mode);
        await fs.mkdir(modeDir, { recursive: true });
        for (const e of await fs.readdir(modeDir, { withFileTypes: true })) {
          if (!e.isDirectory()) continue;
          const dir = path.join(modeDir, e.name);
          if (areas === 'starter') {
            await fs.rm(dir, { recursive: true, force: true });
          } else {
            await fs.writeFile(path.join(dir, 'tasks.md'), '# Tasks\n');
            await fs.writeFile(path.join(dir, 'notes.md'), '# Notes\n');
            await fs.rm(path.join(dir, 'files'), { recursive: true, force: true });
          }
        }
      }
      if (areas === 'starter') {
        for (const a of STARTER_AREAS) {
          const dir = path.join(root, a.mode, a.slug);
          await fs.mkdir(dir, { recursive: true });
          await fs.writeFile(path.join(dir, 'CONTEXT.md'), formatContext(a.title, a.summary));
          await fs.writeFile(path.join(dir, 'tasks.md'), '# Tasks\n');
          await fs.writeFile(path.join(dir, 'notes.md'), '# Notes\n');
        }
      }
      await fs.writeFile(path.join(root, 'inbox.md'), '# Inbox\n');
      for (const f of ['items.jsonl', 'assistant-log.jsonl', 'inbox-files']) await fs.rm(path.join(root, f), { recursive: true, force: true });
    },
    async search(q) {
      const needle = q.trim().toLowerCase();
      if (needle.length < 2) return [];
      const has = (...s: (string | null | undefined)[]) => s.some((x) => x?.toLowerCase().includes(needle));
      const hits: SearchHit[] = [];
      const root = await vaultRoot();
      for (const c of await this.listCategories()) {
        const href = `/${c.mode}/${c.slug}`;
        if (has(c.title, c.summary)) hits.push({ type: 'category', title: c.title, detail: c.summary, href, mode: c.mode });
        const full = await loadCategory(c.mode, c.slug);
        full?.tasks.filter((t) => has(t.text)).forEach((t) => hits.push({ type: 'task', title: t.text, detail: `${c.title}${t.done ? ' · done' : ''}`, date: t.due, href, mode: c.mode }));
        full?.notes.filter((n) => has(n.text)).forEach((n) => hits.push({ type: 'note', title: n.text, detail: c.title, date: n.date, href, mode: c.mode }));
        readJsonl<Attachment>(await read(path.join(root, c.mode, c.slug, 'files', 'index.jsonl')))
          .filter((a) => has(a.name, a.summary))
          .forEach((a) => hits.push({ type: 'file', title: a.name, detail: a.summary, date: a.createdAt.slice(0, 10), href: `/api/files/${encodeURIComponent(a.id)}`, mode: c.mode }));
      }
      for (const i of await readItems()) {
        if (has(i.title, JSON.stringify(i.data))) hits.push({ type: 'item', title: i.title, detail: i.kind, date: i.date || undefined, href: i.category ? `/${i.mode}/${i.category}` : '/', mode: i.mode });
      }
      for (const l of (await this.readLog({ limit: 500 })).filter((l) => has(l.text)).slice(-20)) {
        hits.push({ type: 'chat', title: l.text.slice(0, 160), detail: l.role === 'user' ? 'You said' : 'K.I.N. said', date: l.at.slice(0, 10), href: l.mode && l.category ? `/${l.mode}/${l.category}` : '/', mode: l.mode });
      }
      return hits.slice(0, 80);
    },
    async saveAttachment(a) {
      const root = await vaultRoot();
      const rel = a.mode && a.category ? path.join(a.mode, a.category, 'files') : 'inbox-files';
      const dir = path.join(root, rel);
      await fs.mkdir(dir, { recursive: true });
      const stamp = new Date().toISOString().replace(/[:.]/g, '-');
      const file = `${stamp}-${safeName(a.name)}`;
      await fs.writeFile(path.join(dir, file), a.bytes);
      const meta: Attachment = {
        id: Buffer.from(path.join(rel, file)).toString('base64url'),
        name: a.name,
        mime: a.mime,
        size: a.bytes.length,
        createdAt: new Date().toISOString(),
        summary: a.summary,
        mode: a.mode ?? null,
        category: a.category ?? null,
      };
      await fs.appendFile(path.join(dir, 'index.jsonl'), JSON.stringify(meta) + '\n');
      return meta;
    },
    async listAttachments(f) {
      const root = await vaultRoot();
      const rel = f.mode && f.category ? path.join(f.mode, f.category, 'files') : 'inbox-files';
      const raw = await read(path.join(root, rel, 'index.jsonl'));
      const rows = raw.split('\n').filter(Boolean).flatMap((l) => {
        try {
          return [JSON.parse(l) as Attachment];
        } catch {
          return [];
        }
      });
      return rows.reverse().slice(0, f.limit ?? 50);
    },
    async openAttachment(id) {
      const root = await vaultRoot();
      const rel = Buffer.from(id, 'base64url').toString('utf8');
      const full = path.resolve(root, rel);
      if (!full.startsWith(path.resolve(root) + path.sep) || !existsSync(full)) return null; // no path tricks
      const dir = path.dirname(full);
      const meta = (await read(path.join(dir, 'index.jsonl'))).split('\n').filter(Boolean).map((l) => {
        try {
          return JSON.parse(l) as Attachment;
        } catch {
          return null;
        }
      }).find((m) => m?.id === id);
      return { name: meta?.name || path.basename(full), mime: meta?.mime || 'application/octet-stream', bytes: await fs.readFile(full) };
    },
  };
}
