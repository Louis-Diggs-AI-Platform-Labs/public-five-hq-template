// Reads and writes the plain-text formats used in vault/ (see CLAUDE.md).
// Claude Code edits these same files, so the formats must stay simple and exact.
import { createHash } from 'crypto';
import type { Note, Task } from './store/types';

export const TASK_RE = /^\s*- \[( |x|X)\] (.*)$/;
export const NOTE_RE = /^\s*- (\d{4}-\d{2}-\d{2}) [—–-] (.*)$/;
const DUE_RE = /\s*@due\((\d{4}-\d{2}-\d{2})\)\s*/;

export function lineId(text: string, n = 0) {
  return createHash('sha1').update(text.trim()).digest('hex').slice(0, 10) + (n ? `-${n}` : '');
}

export function parseTasks(md: string): Task[] {
  const seen = new Map<string, number>();
  const tasks: Task[] = [];
  for (const line of md.split('\n')) {
    const m = line.match(TASK_RE);
    if (!m) continue;
    const raw = m[2];
    const due = raw.match(DUE_RE)?.[1];
    const text = raw.replace(DUE_RE, ' ').trim();
    const base = lineId(raw);
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    tasks.push({ id: n ? `${base}-${n}` : base, text, done: m[1] !== ' ', due });
  }
  return tasks;
}

export function formatTask(text: string, due?: string, done = false) {
  return `- [${done ? 'x' : ' '}] ${text.replace(/\s+/g, ' ').trim()}${due ? ` @due(${due})` : ''}`;
}

/** Flip one task's checkbox by id, leaving every other line untouched. */
export function toggleTaskInMarkdown(md: string, id: string, done: boolean): string {
  const seen = new Map<string, number>();
  return md
    .split('\n')
    .map((line) => {
      const m = line.match(TASK_RE);
      if (!m) return line;
      const base = lineId(m[2]);
      const n = seen.get(base) ?? 0;
      seen.set(base, n + 1);
      const thisId = n ? `${base}-${n}` : base;
      if (thisId !== id) return line;
      return line.replace(/- \[( |x|X)\]/, `- [${done ? 'x' : ' '}]`);
    })
    .join('\n');
}

export function parseNotes(md: string): Note[] {
  const notes: Note[] = [];
  md.split('\n').forEach((line, i) => {
    const m = line.match(NOTE_RE);
    if (m) notes.push({ id: lineId(line, i), date: m[1], text: m[2].trim() });
  });
  return notes;
}

export function formatNote(date: string, text: string) {
  return `- ${date} — ${text.replace(/\s+/g, ' ').trim()}`;
}

/** CONTEXT.md: first line "# Title", then "> summary", then free-form body. */
export function parseContext(md: string, fallbackTitle: string) {
  const lines = md.split('\n');
  let title = fallbackTitle;
  let summary = '';
  let i = 0;
  for (; i < lines.length; i++) {
    const l = lines[i].trim();
    if (!l) continue;
    if (l.startsWith('# ') && title === fallbackTitle) {
      title = l.slice(2).trim();
      continue;
    }
    if (l.startsWith('>') && !summary) {
      summary = l.replace(/^>\s?/, '').trim();
      i++;
    }
    break;
  }
  return { title, summary, body: lines.slice(i).join('\n').trim() };
}

export function formatContext(title: string, summary: string, body = '') {
  return `# ${title}\n\n> ${summary}\n\n${body || '## Goals\n\n- \n\n## Key facts\n\n- \n\n## Constraints / rules\n\n- '}\n`;
}

export function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

/** True when a CONTEXT.md body is still just the empty starter template. */
export function isBlankContext(body: string) {
  return !body.replace(/^#+ .*$/gm, '').replace(/^\s*-\s*$/gm, '').trim();
}

/** Remove one task line by id (used by Undo). */
export function removeTaskFromMarkdown(md: string, id: string): string {
  const seen = new Map<string, number>();
  return md
    .split('\n')
    .filter((line) => {
      const m = line.match(TASK_RE);
      if (!m) return true;
      const base = lineId(m[2]);
      const n = seen.get(base) ?? 0;
      seen.set(base, n + 1);
      return (n ? `${base}-${n}` : base) !== id;
    })
    .join('\n');
}

/** Remove one note line by id (used by Undo). */
export function removeNoteFromMarkdown(md: string, id: string): string {
  return md
    .split('\n')
    .filter((line, i) => !(NOTE_RE.test(line) && lineId(line, i) === id))
    .join('\n');
}
