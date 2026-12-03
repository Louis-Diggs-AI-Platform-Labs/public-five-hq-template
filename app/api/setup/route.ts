// First-run setup API. See lib/setup.ts for the safety rules.
import { promises as fs } from 'fs';
import path from 'path';
import { NextResponse } from 'next/server';
import { createOwner, migrationFiles, runMigrations, setupStatus } from '@/lib/setup';
import { currentWorkspace } from '@/lib/store/supabase';

export const maxDuration = 60;

export async function GET(req: Request) {
  const url = new URL(req.url);
  if (url.searchParams.get('sql')) {
    // The SQL to paste by hand when automatic install isn't available.
    const dir = path.join(process.cwd(), 'supabase', 'migrations');
    const parts = await Promise.all((await migrationFiles()).map(async (f) => `-- ${f}\n` + (await fs.readFile(path.join(dir, f), 'utf8'))));
    return new NextResponse(parts.join('\n\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
  try {
    return NextResponse.json(await setupStatus());
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const b = await req.json();
    const status = await setupStatus();
    if (b.action === 'install') {
      // Before an owner exists anyone may install (it only creates empty tables).
      // After that, only the signed-in owner can run updates.
      if (status.hasOwner) {
        const ws = await currentWorkspace().catch(() => null);
        if (ws?.role !== 'owner') return NextResponse.json({ error: 'Only the owner can update the database.' }, { status: 403 });
      }
      const applied = await runMigrations();
      return NextResponse.json({ ok: true, applied });
    }
    if (b.action === 'owner') {
      if (status.setupCodeRequired && String(b.setupCode || '') !== process.env.SETUP_CODE) throw new Error('Wrong setup code.');
      const email = String(b.email || '').trim().toLowerCase();
      const password = String(b.password || '');
      const name = String(b.name || '').trim().slice(0, 40);
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('Enter a valid email.');
      if (password.length < 8) throw new Error('Use a password of at least 8 characters.');
      if (!name) throw new Error('Tell K.I.N. what to call you.');
      await createOwner(email, password, name, typeof b.timezone === 'string' ? b.timezone : undefined);
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
