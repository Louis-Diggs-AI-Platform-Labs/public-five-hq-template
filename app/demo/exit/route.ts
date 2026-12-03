// Leave demo mode. In cloud mode you land on the sign-in page (the owner was signed out on entry).
import { NextResponse } from 'next/server';
import { DEMO_COOKIE } from '@/lib/demo';

export async function GET(req: Request) {
  const res = NextResponse.redirect(new URL('/', req.url));
  res.cookies.set(DEMO_COOKIE, '', { path: '/', maxAge: 0 });
  return res;
}
