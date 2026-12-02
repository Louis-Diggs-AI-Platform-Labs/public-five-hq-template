import { NextResponse } from 'next/server';
import { config } from '@/lib/config';

import { UNLOCK_COOKIE } from '@/lib/cookies';

export async function POST(req: Request) {
  const { code } = await req.json();
  if (!config.demoAccessCode || code !== config.demoAccessCode) {
    return NextResponse.json({ error: 'Wrong code' }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(UNLOCK_COOKIE, config.demoAccessCode, { path: '/', httpOnly: true, sameSite: 'lax', maxAge: 60 * 60 * 24 * 30 });
  return res;
}
