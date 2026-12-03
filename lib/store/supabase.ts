// CLOUD MODE: data lives in Supabase (Postgres). Used when the Supabase env vars
// are set. Enables logins, any-device access and sharing with other people.
import { cookies } from 'next/headers';
import { MODES, type Mode, today } from '../config';
import { withDefaults } from '../settings';
import { summarize } from '../usage';
import { supabaseServer } from '../supabase/server';
import type { Attachment, Category, CategorySummary, LogEntry, Store, Task, UsageEntry, Workspace } from './types';
import { safeName } from '../files';
import { hasAdmin, supabaseAdmin } from '../supabase/admin';

export const WS_COOKIE = 'five_ws';

type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

export async function listWorkspaces(): Promise<Workspace[]> {
  const sb = await supabaseServer();
  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) return [];
  // Apply any invites sent to this email (works for every sign-in method).
  await sb.rpc('accept_my_invites');
  const first = await sb.from('workspace_members').select('role, modes, workspaces(id, name, settings)').eq('user_id', auth.user.id);
  let data: Row[] | null = first.data as Row[] | null;
  if (first.error) {
    // Database not updated yet (before 0002): read without the settings column so nobody gets locked out.
    data = (await sb.from('workspace_members').select('role, modes, workspaces(id, name)').eq('user_id', auth.user.id)).data as Row[] | null;
  }
  return (data || []).map((r: Row) => ({
    id: r.workspaces.id,
    name: r.workspaces.name,
    role: r.role,
    modes: r.modes,
    settings: r.workspaces.settings || {},
  }));
}

export async function currentWorkspace(): Promise<Workspace | null> {
  const all = await listWorkspaces();
  if (!all.length) return null;
  const chosen = (await cookies()).get(WS_COOKIE)?.value;
  return all.find((w) => w.id === chosen) || all.find((w) => w.role === 'owner') || all[0];
}

function counts(tasks: { done: boolean; due?: string | null }[], tz?: string) {
  const t = today(tz);
  const week = new Date(Date.parse(t) + 7 * 864e5).toISOString().slice(0, 10);
  const open = tasks.filter((x) => !x.done);
  return {
    openTasks: open.length,
    overdue: open.filter((x) => x.due && x.due < t).length,
    dueSoon: open.filter((x) => x.due && x.due >= t && x.due <= week).length,
  };
}

export async function supabaseStore(): Promise<Store> {
  const sb = await supabaseServer();
  const { data: auth } = await sb.auth.getUser();
  const userId = auth.user?.id;
  if (!userId) throw new Error('Not signed in');
  const ws = await currentWorkspace();
  if (!ws) throw new Error('NO_ACCESS');
  const settings = withDefaults(ws.settings);
  const tz = settings.timezone;
  const user = auth.user!;

  async function catId(mode: Mode, slug: string) {
    const { data } = await sb
      .from('categories')
      .select('id')
      .eq('workspace_id', ws!.id)
      .eq('mode', mode)
      .eq('slug', slug)
      .maybeSingle();
    if (!data) throw new Error(`Unknown category ${mode}/${slug}`);
    return data.id as string;
  }

  return {
    kind: 'cloud',
    async allowedModes() {
      return MODES.filter((m) => ws.modes.includes(m));
    },
    async canWrite() {
      return ws.role !== 'viewer';
    },
    async modeContext(mode) {
      // Stored as a hidden category with slug '_mode' (written by sync:push).
      const { data } = await sb.from('categories').select('context').eq('workspace_id', ws.id).eq('mode', mode).eq('slug', '_mode').maybeSingle();
      return data?.context || '';
    },
    async listCategories(mode) {
      let q = sb
        .from('categories')
        .select('mode, slug, title, summary, tasks(done, due)')
        .eq('workspace_id', ws.id)
        .neq('slug', '_mode')
        .order('slug');
      if (mode) q = q.eq('mode', mode);
      const { data, error } = await q;
      if (error) throw error;
      return (data || []).map(
        (r: Row): CategorySummary => ({
          mode: r.mode,
          slug: r.slug,
          title: r.title,
          summary: r.summary,
          ...counts(r.tasks || [], tz),
        }),
      );
    },
    async getCategory(mode, slug) {
      const { data: c } = await sb
        .from('categories')
        .select('id, mode, slug, title, summary, context')
        .eq('workspace_id', ws.id)
        .eq('mode', mode)
        .eq('slug', slug)
        .maybeSingle();
      if (!c) return null;
      const [{ data: t }, { data: n }] = await Promise.all([
        sb.from('tasks').select('id, text, done, due').eq('category_id', c.id).order('created_at'),
        sb.from('notes').select('id, date, text').eq('category_id', c.id).order('created_at'),
      ]);
      const tasks: Task[] = (t || []).map((x: Row) => ({ id: x.id, text: x.text, done: x.done, due: x.due || undefined }));
      const cat: Category = {
        mode: c.mode,
        slug: c.slug,
        title: c.title,
        summary: c.summary,
        context: c.context,
        tasks,
        notes: (n || []).map((x: Row) => ({ id: x.id, date: x.date, text: x.text })),
        ...counts(tasks, tz),
      };
      return cat;
    },
    async createCategory(mode, slug, title, summary) {
      await sb
        .from('categories')
        .upsert({ workspace_id: ws.id, mode, slug, title, summary }, { onConflict: 'workspace_id,mode,slug', ignoreDuplicates: true });
    },
    async addTask(mode, slug, text, due) {
      const category_id = await catId(mode, slug);
      const { data, error } = await sb
        .from('tasks')
        .insert({ workspace_id: ws.id, category_id, mode, text, due: due || null, created_by: userId })
        .select('id, text, done, due')
        .single();
      if (error) throw error;
      return { id: data.id, text: data.text, done: data.done, due: data.due || undefined };
    },
    async setTaskDone(_mode, _slug, id, done) {
      const { error } = await sb.from('tasks').update({ done }).eq('id', id);
      if (error) throw error;
    },
    async addNote(mode, slug, text, date) {
      const category_id = await catId(mode, slug);
      const { data, error } = await sb
        .from('notes')
        .insert({ workspace_id: ws.id, category_id, mode, text, date: date || today(tz), created_by: userId })
        .select('id, date, text')
        .single();
      if (error) throw error;
      return data as { id: string; date: string; text: string };
    },
    async addInbox(text) {
      await sb.from('inbox').insert({ workspace_id: ws.id, text, created_by: userId });
    },
    async readInbox() {
      const { data } = await sb.from('inbox').select('text, created_at').eq('workspace_id', ws.id).order('created_at');
      return (data || []).map((r: Row) => ({ date: String(r.created_at).slice(0, 10), text: r.text }));
    },
    async appendLog(entries) {
      await sb.from('messages').insert(
        entries.map((e) => ({
          workspace_id: ws.id,
          user_id: userId,
          role: e.role,
          text: e.text,
          mode: e.mode || null,
          category: e.category || null,
          created_at: e.at,
        })),
      );
    },
    async readLog(filter = {}) {
      let q = sb
        .from('messages')
        .select('role, text, mode, category, created_at')
        .eq('workspace_id', ws.id)
        .order('created_at', { ascending: false })
        .limit(filter.limit ?? 50);
      if (filter.mode) q = q.eq('mode', filter.mode);
      if (filter.category) q = q.eq('category', filter.category);
      const { data } = await q;
      return (data || [])
        .reverse()
        .map((r: Row): LogEntry => ({ at: r.created_at, role: r.role, text: r.text, mode: r.mode, category: r.category }));
    },
    async getSettings() {
      return settings;
    },
    async saveSettings(patch) {
      if (ws.role !== 'owner') throw new Error('Only the owner can change these settings.');
      const { error } = await sb.from('workspaces').update({ settings: { ...(ws.settings || {}), ...patch } }).eq('id', ws.id);
      if (error) throw error;
    },
    async recordUsage(e) {
      await sb.from('usage').insert({
        workspace_id: ws.id,
        user_id: userId,
        at: e.at,
        kind: e.kind,
        model: e.model || null,
        input_tokens: e.inputTokens,
        output_tokens: e.outputTokens,
        web_searches: e.webSearches,
        characters: e.characters,
        cost_usd: e.costUsd,
      });
    },
    async usageSummary(since) {
      const { data } = await sb
        .from('usage')
        .select('at, kind, model, input_tokens, output_tokens, web_searches, characters, cost_usd')
        .eq('workspace_id', ws.id)
        .gte('at', since)
        .limit(10000);
      const rows: UsageEntry[] = (data || []).map((r: Row) => ({
        at: r.at,
        kind: r.kind,
        model: r.model,
        inputTokens: r.input_tokens,
        outputTokens: r.output_tokens,
        webSearches: r.web_searches,
        characters: r.characters,
        costUsd: Number(r.cost_usd),
      }));
      return summarize(rows, since);
    },
    async messagesToday() {
      const start = new Date(Date.now() - 24 * 3600e3).toISOString(); // rolling 24 hours
      const { count } = await sb
        .from('usage')
        .select('id', { count: 'exact', head: true })
        .eq('workspace_id', ws.id)
        .eq('user_id', userId)
        .eq('kind', 'assistant')
        .gte('at', start);
      return count || 0;
    },
    async saveAttachment(a) {
      if (!hasAdmin()) throw new Error('NO_STORAGE');
      const admin = supabaseAdmin();
      const id = crypto.randomUUID();
      const filePath = `${ws.id}/${a.mode || 'inbox'}/${a.category || 'inbox'}/${id}-${safeName(a.name)}`;
      const up = await admin.storage.from('attachments').upload(filePath, a.bytes, { contentType: a.mime, upsert: false });
      if (up.error) throw new Error(up.error.message);
      const { data, error } = await sb
        .from('attachments')
        .insert({ id, workspace_id: ws.id, mode: a.mode || null, category: a.category || null, name: a.name, mime: a.mime, size: a.bytes.length, path: filePath, summary: a.summary, created_by: userId })
        .select('id, name, mime, size, created_at, summary, mode, category')
        .single();
      if (error) {
        await admin.storage.from('attachments').remove([filePath]);
        throw error;
      }
      return { id: data.id, name: data.name, mime: data.mime, size: data.size, createdAt: data.created_at, summary: data.summary, mode: data.mode, category: data.category };
    },
    async listAttachments(f) {
      let q = sb
        .from('attachments')
        .select('id, name, mime, size, created_at, summary, mode, category')
        .eq('workspace_id', ws.id)
        .order('created_at', { ascending: false })
        .limit(f.limit ?? 50);
      q = f.mode ? q.eq('mode', f.mode) : q.is('mode', null);
      q = f.category ? q.eq('category', f.category) : q.is('category', null);
      const { data, error } = await q;
      if (error) return []; // table not installed yet (before 0003)
      return (data || []).map((r: Row): Attachment => ({ id: r.id, name: r.name, mime: r.mime, size: r.size, createdAt: r.created_at, summary: r.summary, mode: r.mode, category: r.category }));
    },
    async openAttachment(id) {
      // Reading the row with the person's own session enforces their access (Row Level Security).
      const { data } = await sb.from('attachments').select('name, mime, path').eq('id', id).maybeSingle();
      if (!data || !hasAdmin()) return null;
      const signed = await supabaseAdmin().storage.from('attachments').createSignedUrl(data.path, 60, { download: data.name });
      if (signed.error) return null;
      return { name: data.name, mime: data.mime, url: signed.data.signedUrl };
    },
    async me() {
      const meta = (user.user_metadata || {}) as { name?: string };
      const isOwner = ws.role === 'owner';
      const name = meta.name || (isOwner ? settings.ownerName : '') || (user.email || '').split('@')[0] || 'there';
      return { name, email: user.email || '', isOwner };
    },
  };
}
