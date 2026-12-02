// Small helpers shared by the scripts (plain Node, no build step).
import { createHash } from 'crypto';
import { existsSync, readFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const MODES = ['personal', 'business'];

/** Load .env.sync / .env.local / .env into process.env (first one wins; real env vars always win). */
export function loadEnv() {
  for (const f of ['.env.sync', '.env.local', '.env']) {
    const p = path.join(ROOT, f);
    if (!existsSync(p)) continue;
    for (const line of readFileSync(p, 'utf8').split('\n')) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*(#.*)?$/);
      if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  }
}

export const vaultDir = () => process.env.FIVE_VAULT_DIR || path.join(ROOT, 'vault');

export const TASK_RE = /^\s*- \[( |x|X)\] (.*)$/;
export const NOTE_RE = /^\s*- (\d{4}-\d{2}-\d{2}) [—–-] (.*)$/;
const DUE_RE = /\s*@due\((\d{4}-\d{2}-\d{2})\)\s*/;

export function parseTasks(md) {
  return md
    .split('\n')
    .map((l) => l.match(TASK_RE))
    .filter(Boolean)
    .map((m) => ({ done: m[1] !== ' ', due: m[2].match(DUE_RE)?.[1] || null, text: m[2].replace(DUE_RE, ' ').trim() }));
}
export const formatTask = (t) => `- [${t.done ? 'x' : ' '}] ${t.text}${t.due ? ` @due(${t.due})` : ''}`;

export function parseNotes(md) {
  return md
    .split('\n')
    .map((l) => l.match(NOTE_RE))
    .filter(Boolean)
    .map((m) => ({ date: m[1], text: m[2].trim() }));
}
export const formatNote = (n) => `- ${n.date} — ${n.text}`;

export function parseContext(md, fallback) {
  const title = md.match(/^# (.+)$/m)?.[1]?.trim() || fallback;
  const summary = md.match(/^> (.+)$/m)?.[1]?.trim() || '';
  const body = md.replace(/^# .+$/m, '').replace(/^> .+$/m, '').trim();
  return { title, summary, body };
}

export const formatContext = (title, summary, body) =>
  `# ${title}\n\n> ${summary}\n\n${body || '## Goals\n\n- \n\n## Key facts\n\n- \n\n## Constraints / rules\n\n- '}\n`;

export const key = (s) => s.toLowerCase().replace(/\s+/g, ' ').trim();
export const hash = (s) => createHash('sha1').update(s).digest('hex').slice(0, 10);

export const slugify = (s) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
