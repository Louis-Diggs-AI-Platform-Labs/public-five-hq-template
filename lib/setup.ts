// First-run setup for cloud mode (server only).
//  1. Install / update the database tables (runs supabase/migrations/*.sql in order).
//  2. Create the owner's login (email + password) — no email service needed.
// Safety: the owner login can only be created while NO workspace exists yet, so once you
// finish setup nobody else can use this page to make themselves an owner.
import { promises as fs } from 'fs';
import path from 'path';
import { config, storageMode } from './config';
import { hasAdmin, supabaseAdmin } from './supabase/admin';

export interface SetupStatus {
  mode: 'local' | 'cloud';
  canAutoInstall: boolean; // a database connection string is available (Vercel ↔ Supabase integration)
  canAdmin: boolean; // the server key is available (needed to create logins without email)
  schemaReady: boolean;
  pending: string[]; // migrations not yet applied
  hasOwner: boolean;
  aiReady: boolean;
  sqlEditorUrl: string;
  setupCodeRequired: boolean; // SETUP_CODE is set: claiming the owner login needs it
}

const MIG_DIR = path.join(process.cwd(), 'supabase', 'migrations');

export async function migrationFiles() {
  return (await fs.readdir(MIG_DIR)).filter((f) => f.endsWith('.sql')).sort();
}

function projectRef() {
  return config.supabaseUrl.match(/^https:\/\/([a-z0-9]+)\.supabase\.co/)?.[1] || '';
}

export async function setupStatus(): Promise<SetupStatus> {
  const ref = projectRef();
  const base: SetupStatus = {
    mode: storageMode(),
    canAutoInstall: !!config.databaseUrl,
    canAdmin: hasAdmin(),
    schemaReady: false,
    pending: [],
    hasOwner: false,
    aiReady: !!config.anthropicKey,
    sqlEditorUrl: ref ? `https://supabase.com/dashboard/project/${ref}/sql/new` : 'https://supabase.com/dashboard',
    setupCodeRequired: !!config.setupCode,
  };
  if (base.mode !== 'cloud') return base;
  const files = await migrationFiles();
  if (!base.canAdmin) {
    base.pending = files;
    return base;
  }
  const sb = supabaseAdmin();
  const ws = await sb.from('workspaces').select('id', { count: 'exact', head: true });
  base.schemaReady = !ws.error;
  base.hasOwner = !ws.error && (ws.count ?? 0) > 0;
  if (base.schemaReady) {
    const m = await sb.from('five_migrations').select('name');
    const done = new Set((m.data || []).map((r: { name: string }) => r.name));
    // 0001 tables exist if workspaces exists, even when installed before the tracking table.
    done.add('0001_five_hq');
    base.pending = files.filter((f) => !done.has(f.replace(/\.sql$/, '')));
  } else {
    base.pending = files;
  }
  return base;
}

/** Runs every pending migration inside one transaction per file. */
export async function runMigrations(): Promise<string[]> {
  if (!config.databaseUrl) throw new Error('No database connection string. Run the SQL by hand (see the setup page).');
  const { Client } = await import('pg');
  const client = new Client({
    connectionString: config.databaseUrl,
    ssl: config.databaseUrl.includes('localhost') ? undefined : { rejectUnauthorized: false },
  });
  await client.connect();
  const applied: string[] = [];
  try {
    await client.query('create table if not exists public.five_migrations (name text primary key, applied_at timestamptz not null default now())');
    await client.query('alter table public.five_migrations enable row level security');
    const hasWorkspaces = await client.query("select to_regclass('public.workspaces') is not null as ok");
    if (hasWorkspaces.rows[0].ok) await client.query("insert into public.five_migrations(name) values ('0001_five_hq') on conflict do nothing");
    const done = new Set((await client.query('select name from public.five_migrations')).rows.map((r) => r.name));
    for (const f of await migrationFiles()) {
      const name = f.replace(/\.sql$/, '');
      if (done.has(name)) continue;
      const sql = await fs.readFile(path.join(MIG_DIR, f), 'utf8');
      await client.query('begin');
      try {
        await client.query(sql);
        await client.query('insert into public.five_migrations(name) values ($1) on conflict do nothing', [name]);
        await client.query('commit');
        applied.push(name);
      } catch (e) {
        await client.query('rollback');
        throw new Error(`${f}: ${(e as Error).message}`);
      }
    }
  } finally {
    await client.end();
  }
  return applied;
}

/** Creates the owner's login. Only allowed while no workspace exists. */
export async function createOwner(email: string, password: string, name: string, timezone?: string) {
  const status = await setupStatus();
  if (!status.schemaReady) throw new Error('Install the database first.');
  if (status.hasOwner) throw new Error('This F.I.V.E. HQ already has an owner. Sign in instead.');
  const sb = supabaseAdmin();
  const { data, error } = await sb.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { name },
  });
  if (error) throw new Error(error.message);
  // The database trigger created the owner's workspace; save their name and time zone.
  const { data: ws } = await sb.from('workspaces').select('id, settings').eq('owner_id', data.user.id).maybeSingle();
  if (ws) {
    await sb
      .from('workspaces')
      .update({ settings: { ...(ws.settings || {}), ownerName: name, ...(timezone ? { timezone } : {}) } })
      .eq('id', ws.id);
  }
  return data.user.id;
}
