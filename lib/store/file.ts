// LOCAL MODE: everything lives in markdown files under vault/.
// These are the exact files Claude Code reads and writes, so the dashboard,
// K.I.N. and Claude Code always see the same data.
import { promises as fs, existsSync } from 'fs';
import path from 'path';
import { config, MODES, type Mode, today } from '../config';
import { withDefaults, type AppSettings } from '../settings';
import { summarize } from '../usage';
import {
  formatContext,
  formatNote,
  formatTask,
  parseContext,
  parseNotes,
  parseTasks,
  toggleTaskInMarkdown,
} from '../vault-format';
import type { Attachment, Category, CategorySummary, LogEntry, Note, Store, Task, UsageEntry } from './types';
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
async function vaultRoot(): Promise<string> {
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

async function readSettings(): Promise<AppSettings> {
  try {
    return withDefaults(JSON.parse(await read(path.join(await vaultRoot(), 'settings.json')) || '{}'));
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

async function loadCategory(mode: Mode, slug: string): Promise<Category | null> {
  const dir = path.join(await vaultRoot(), mode, slug);
  if (!existsSync(dir)) return null;
  const ctx = parseContext(await read(path.join(dir, 'CONTEXT.md')), slug);
  const tasks = parseTasks(await read(path.join(dir, 'tasks.md')));
  const notes = parseNotes(await read(path.join(dir, 'notes.md')));
  const tz = (await readSettings()).timezone;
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

export function fileStore(): Store {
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
      const s = await readSettings();
      return { name: s.ownerName || config.ownerName, email: '', isOwner: true };
    },
    async messagesToday() {
      return 0; // local mode = just you, on your own computer: no daily limit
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
