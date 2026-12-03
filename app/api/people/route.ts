// Owner-only: add a person with a password (no email needed), reset their password, list people.
// Uses the server key (lib/supabase/admin.ts) only AFTER confirming the caller owns the workspace.
import { NextResponse } from 'next/server';
import { MODES, storageMode } from '@/lib/config';
import { currentWorkspace } from '@/lib/store/supabase';
import { hasAdmin, supabaseAdmin } from '@/lib/supabase/admin';

async function ownerWorkspace() {
  if (storageMode() !== 'cloud') throw new Error('Adding people needs cloud mode (a connected database). See Setup.');
  if (!hasAdmin()) throw new Error('The server key is missing, so logins can’t be created here. See Docs → Sharing for the manual way.');
  const ws = await currentWorkspace();
  if (!ws) throw new Error('Please sign in.');
  if (ws.role !== 'owner') throw new Error('Only the owner can manage people.');
  return ws;
}

const fail = (e: unknown, status = 400) => NextResponse.json({ error: (e as Error).message }, { status });

export async function GET() {
  try {
    const ws = await ownerWorkspace();
    const admin = supabaseAdmin();
    const [{ data: members }, { data: invites }] = await Promise.all([
      admin.from('workspace_members').select('user_id, role, modes').eq('workspace_id', ws.id),
      admin.from('workspace_invites').select('email, role, modes').eq('workspace_id', ws.id),
    ]);
    const people = await Promise.all(
      (members || []).map(async (m) => {
        const { data } = await admin.auth.admin.getUserById(m.user_id);
        return { ...m, email: data.user?.email || '', name: (data.user?.user_metadata as { name?: string })?.name || '' };
      }),
    );
    return NextResponse.json({ people, invites: invites || [] });
  } catch (e) {
    return fail(e);
  }
}

export async function POST(req: Request) {
  try {
    const ws = await ownerWorkspace();
    const b = await req.json();
    const email = String(b.email || '').trim().toLowerCase();
    const password = String(b.password || '');
    const name = String(b.name || '').trim().slice(0, 40);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('Enter a valid email (it’s their login name; nothing is sent to it).');
    if (password.length < 8) throw new Error('Use a temporary password of at least 8 characters.');
    const modes = (Array.isArray(b.modes) ? b.modes : MODES).filter((m: string) => (MODES as readonly string[]).includes(m));
    if (!modes.length) throw new Error('Pick Personal, Business or both.');
    const role = b.role === 'viewer' ? 'viewer' : 'editor';
    const admin = supabaseAdmin();

    const created = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: name ? { name } : {} });
    if (created.error) {
      // Already has a login (e.g. their own F.I.V.E. HQ on this database): just grant access.
      if (!/already|registered|exists/i.test(created.error.message)) throw new Error(created.error.message);
      await admin.from('workspace_invites').upsert({ workspace_id: ws.id, email, role, modes }, { onConflict: 'workspace_id,email' });
      return NextResponse.json({
        ok: true,
        existing: true,
        message: `${email} already has a login. They’ll see your shared areas the next time they open the site. Their password was not changed.`,
      });
    }
    const { error } = await admin
      .from('workspace_members')
      .upsert({ workspace_id: ws.id, user_id: created.data.user.id, role, modes }, { onConflict: 'workspace_id,user_id' });
    if (error) throw error;
    return NextResponse.json({ ok: true, message: `Added ${email}. Send them the site link and their temporary password; they can change it in Settings.` });
  } catch (e) {
    return fail(e);
  }
}

/** Reset a member's password (they forgot it). Only for people in YOUR workspace. */
export async function PATCH(req: Request) {
  try {
    const ws = await ownerWorkspace();
    const b = await req.json();
    const password = String(b.password || '');
    if (password.length < 8) throw new Error('Use at least 8 characters.');
    const admin = supabaseAdmin();
    const { data: m } = await admin.from('workspace_members').select('role').eq('workspace_id', ws.id).eq('user_id', String(b.user_id)).maybeSingle();
    if (!m) throw new Error('That person isn’t in your F.I.V.E. HQ.');
    if (m.role === 'owner') throw new Error('Change your own password under Your login.');
    const { error } = await admin.auth.admin.updateUserById(String(b.user_id), { password });
    if (error) throw error;
    return NextResponse.json({ ok: true, message: 'Password reset. Send them the new temporary password.' });
  } catch (e) {
    return fail(e);
  }
}
