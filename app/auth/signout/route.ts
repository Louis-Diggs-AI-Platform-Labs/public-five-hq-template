// Signs out on THIS device only (other devices stay signed in), then goes to the sign-in page.
import { NextResponse } from 'next/server';
import { WS_COOKIE } from '@/lib/store/supabase';
import { supabaseServer } from '@/lib/supabase/server';

export async function POST(req: Request) {
  const sb = await supabaseServer();
  await sb.auth.signOut({ scope: 'local' });
  const res = NextResponse.redirect(new URL('/login', req.url), { status: 303 });
  res.cookies.delete(WS_COOKIE); // the next person starts in their own workspace
  return res;
}
