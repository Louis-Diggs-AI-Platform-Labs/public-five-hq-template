// Supabase sends people here from the sign-in email link.
import { NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get('code');
  if (code) {
    const sb = await supabaseServer();
    await sb.auth.exchangeCodeForSession(code);
    await sb.rpc('accept_my_invites'); // picks up anything shared with this email
  }
  return NextResponse.redirect(new URL('/', url.origin));
}
