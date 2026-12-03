#!/usr/bin/env node
// Two-way merge between vault/ (files Claude Code uses) and Supabase (the website in cloud mode).
//   npm run sync
// Rules: new items on either side are copied to the other · "done" on either side wins ·
// CONTEXT.md on your computer wins · deletions are not synced.
import { createClient } from '@supabase/supabase-js';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'fs';
import path from 'path';
import {
  MODES, formatContext, formatNote, formatTask, key, loadEnv, parseContext, parseNotes, parseTasks, vaultDir,
} from './_shared.mjs';

loadEnv();
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const ws = process.env.FIVE_WORKSPACE_ID;
const missing = [
  !url && 'NEXT_PUBLIC_SUPABASE_URL',
  !serviceKey && 'SUPABASE_SECRET_KEY',
  !ws && 'FIVE_WORKSPACE_ID',
].filter(Boolean);
if (missing.length) {
  console.error(`Missing in .env.sync: ${missing.join(', ')}. See docs/07-deploy.md.`);
  process.exit(1);
}

const sb = createClient(url, serviceKey, { auth: { persistSession: false } });
const V = vaultDir();
const read = (p) => (existsSync(p) ? readFileSync(p, 'utf8') : '');
const stats = { catsUp: 0, catsDown: 0, tasksUp: 0, tasksDown: 0, notesUp: 0, notesDown: 0, doneUp: 0, doneDown: 0, inbox: 0 };

async function must(q) {
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return data;
}

const { data: wsRow } = await sb.from('workspaces').select('id, name, owner_id').eq('id', ws).maybeSingle();
if (!wsRow) {
  console.error(`Workspace ${ws} not found. Copy the id from Supabase → Table editor → workspaces.`);
  process.exit(1);
}

const dbCats = await must(sb.from('categories').select('*').eq('workspace_id', ws));

for (const mode of MODES) {
  const modeDir = path.join(V, mode);
  mkdirSync(modeDir, { recursive: true });

  // Mode-level CONTEXT.md ↔ hidden '_mode' category
  const modeCtx = read(path.join(modeDir, 'CONTEXT.md'));
  const dbMode = dbCats.find((c) => c.mode === mode && c.slug === '_mode');
  if (modeCtx) {
    if (!dbMode) await must(sb.from('categories').insert({ workspace_id: ws, mode, slug: '_mode', title: mode, context: modeCtx }));
    else if (dbMode.context !== modeCtx) await must(sb.from('categories').update({ context: modeCtx }).eq('id', dbMode.id));
  } else if (dbMode?.context) writeFileSync(path.join(modeDir, 'CONTEXT.md'), dbMode.context);

  const fileSlugs = readdirSync(modeDir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && !e.name.startsWith('.') && !e.name.startsWith('_'))
    .map((e) => e.name);
  const dbSlugs = dbCats.filter((c) => c.mode === mode && c.slug !== '_mode').map((c) => c.slug);

  for (const slug of [...new Set([...fileSlugs, ...dbSlugs])].sort()) {
    const dir = path.join(modeDir, slug);
    let cat = dbCats.find((c) => c.mode === mode && c.slug === slug);

    // Category + CONTEXT.md
    if (existsSync(dir)) {
      const ctx = parseContext(read(path.join(dir, 'CONTEXT.md')), slug);
      if (!cat) {
        cat = await must(
          sb.from('categories')
            .insert({ workspace_id: ws, mode, slug, title: ctx.title, summary: ctx.summary, context: ctx.body })
            .select('*')
            .single(),
        );
        stats.catsUp++;
      } else if (cat.title !== ctx.title || cat.summary !== ctx.summary || cat.context !== ctx.body) {
        await must(sb.from('categories').update({ title: ctx.title, summary: ctx.summary, context: ctx.body }).eq('id', cat.id));
      }
    } else {
      mkdirSync(dir, { recursive: true });
      writeFileSync(path.join(dir, 'CONTEXT.md'), formatContext(cat.title, cat.summary, cat.context));
      stats.catsDown++;
    }

    // Tasks
    const tasksPath = path.join(dir, 'tasks.md');
    const tasksMd = read(tasksPath) || '# Tasks\n\n';
    const fileTasks = parseTasks(tasksMd);
    const dbTasks = await must(sb.from('tasks').select('id, text, done, due').eq('category_id', cat.id));
    const dbByKey = new Map(dbTasks.map((t) => [key(t.text), t]));
    const fileByKey = new Map(fileTasks.map((t) => [key(t.text), t]));

    for (const t of fileTasks) {
      const d = dbByKey.get(key(t.text));
      if (!d) {
        await must(sb.from('tasks').insert({ workspace_id: ws, category_id: cat.id, mode, text: t.text, done: t.done, due: t.due, created_by: wsRow.owner_id }));
        stats.tasksUp++;
      } else if ((t.done && !d.done) || (t.due && t.due !== d.due)) {
        await must(sb.from('tasks').update({ done: d.done || t.done, due: t.due || d.due }).eq('id', d.id));
        if (t.done && !d.done) stats.doneUp++;
      }
    }
    // Rewrite tasks.md: keep every original line, flip boxes the cloud completed, append cloud-only tasks.
    let changed = false;
    const lines = tasksMd.split('\n').map((line) => {
      const t = parseTasks(line)[0];
      if (!t) return line;
      const d = dbByKey.get(key(t.text));
      if (d && d.done && !t.done) {
        changed = true;
        stats.doneDown++;
        return formatTask({ ...t, done: true, due: t.due || d.due });
      }
      return line;
    });
    const extra = dbTasks.filter((d) => !fileByKey.has(key(d.text)));
    if (extra.length) {
      changed = true;
      stats.tasksDown += extra.length;
    }
    if (changed || !existsSync(tasksPath)) {
      const body = lines.join('\n').replace(/\s*$/, '\n');
      writeFileSync(tasksPath, body + extra.map((d) => formatTask(d) + '\n').join(''));
    }

    // Notes
    const notesPath = path.join(dir, 'notes.md');
    const notesMd = read(notesPath) || '# Notes\n\n';
    const fileNotes = parseNotes(notesMd);
    const dbNotes = await must(sb.from('notes').select('date, text').eq('category_id', cat.id).order('created_at'));
    const nk = (n) => n.date + '|' + key(n.text);
    const dbNoteKeys = new Set(dbNotes.map(nk));
    const fileNoteKeys = new Set(fileNotes.map(nk));
    const up = fileNotes.filter((n) => !dbNoteKeys.has(nk(n)));
    if (up.length) {
      await must(sb.from('notes').insert(up.map((n) => ({ workspace_id: ws, category_id: cat.id, mode, date: n.date, text: n.text, created_by: wsRow.owner_id }))));
      stats.notesUp += up.length;
    }
    const down = dbNotes.filter((n) => !fileNoteKeys.has(nk(n)));
    if (down.length || !existsSync(notesPath)) {
      writeFileSync(notesPath, notesMd.replace(/\s*$/, '\n') + down.map((n) => formatNote(n) + '\n').join(''));
      stats.notesDown += down.length;
    }
  }
}

// Inbox (merge by text)
const inboxPath = path.join(V, 'inbox.md');
const inboxMd = read(inboxPath) || '# Inbox\n\n';
const fileInbox = parseNotes(inboxMd);
const dbInbox = await must(sb.from('inbox').select('text, created_at').eq('workspace_id', ws));
const dbInboxKeys = new Set(dbInbox.map((i) => key(i.text)));
const fileInboxKeys = new Set(fileInbox.map((i) => key(i.text)));
const inboxUp = fileInbox.filter((i) => !dbInboxKeys.has(key(i.text)));
if (inboxUp.length) await must(sb.from('inbox').insert(inboxUp.map((i) => ({ workspace_id: ws, text: i.text, created_by: wsRow.owner_id }))));
const inboxDown = dbInbox.filter((i) => !fileInboxKeys.has(key(i.text)));
if (inboxDown.length) {
  writeFileSync(
    inboxPath,
    inboxMd.replace(/\s*$/, '\n') + inboxDown.map((i) => formatNote({ date: i.created_at.slice(0, 10), text: i.text }) + '\n').join(''),
  );
}
stats.inbox = inboxUp.length + inboxDown.length;

console.log(`✓ Synced "${wsRow.name}"
  categories: ${stats.catsUp} → cloud, ${stats.catsDown} → files
  tasks:      ${stats.tasksUp} → cloud, ${stats.tasksDown} → files  (done: ${stats.doneUp} → cloud, ${stats.doneDown} → files)
  notes:      ${stats.notesUp} → cloud, ${stats.notesDown} → files
  inbox:      ${stats.inbox} merged`);
