// Sharing (cloud mode only): invite someone by email and choose which modes
// they can see and whether they can edit. They get access when they sign in.
import { NextResponse } from 'next/server';
import { MODES, storageMode } from '@/lib/config';
import { currentWorkspace } from '@/lib/store/supabase';
import { supabaseServer } from '@/lib/supabase/server';

async function ownerWs() {
  if (storageMode() !== 'cloud') throw new Error('Sharing needs cloud mode (Supabase). See Docs → Sharing.');
  const ws = await currentWorkspace();
  if (!ws) throw new Error('Please sign in.');
  if (ws.role !== 'owner') throw new Error('Only the owner can manage sharing.');
  return ws;
}

export async function GET() {
  try {
    const ws = await ownerWs();
    const sb = await supabaseServer();
    const [{ data: invites }, { data: members }] = await Promise.all([
      sb.from('workspace_invites').select('email, role, modes').eq('workspace_id', ws.id),
      sb.from('workspace_members').select('user_id, role, modes').eq('workspace_id', ws.id),
    ]);
    return NextResponse.json({ invites: invites || [], members: members || [] });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}

export async function POST(req: Request) {
  try {
    const ws = await ownerWs();
    const b = await req.json();
    const email = String(b.email || '').trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('Enter a valid email');
    const modes = (Array.isArray(b.modes) ? b.modes : MODES).filter((m: string) => (MODES as readonly string[]).includes(m));
    if (!modes.length) throw new Error('Pick at least one mode');
    const role = b.role === 'viewer' ? 'viewer' : 'editor';
    const sb = await supabaseServer();
    const { data: me } = await sb.auth.getUser();
    const { error } = await sb
      .from('workspace_invites')
      .upsert({ workspace_id: ws.id, email, role, modes, invited_by: me.user?.id }, { onConflict: 'workspace_id,email' });
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}

export async function DELETE(req: Request) {
  try {
    const ws = await ownerWs();
    const b = await req.json();
    const sb = await supabaseServer();
    if (b.email) await sb.from('workspace_invites').delete().eq('workspace_id', ws.id).eq('email', b.email);
    if (b.user_id) await sb.from('workspace_members').delete().eq('workspace_id', ws.id).eq('user_id', b.user_id).neq('role', 'owner');
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
