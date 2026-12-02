import { NextResponse } from 'next/server';
import { WS_COOKIE } from '@/lib/store/supabase';

/** Switch between workspaces you belong to (yours, and any shared with you). */
export async function POST(req: Request) {
  const { id } = await req.json();
  const res = NextResponse.json({ ok: true });
  res.cookies.set(WS_COOKIE, String(id), { path: '/', httpOnly: true, sameSite: 'lax', maxAge: 60 * 60 * 24 * 365 });
  return res;
}
