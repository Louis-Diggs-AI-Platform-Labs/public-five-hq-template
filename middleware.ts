// Runs before every page/API request:
// 1) If DEMO_ACCESS_CODE is set, visitors must unlock first (protects your API key).
// 2) In cloud mode, keeps the Supabase login fresh and sends signed-out people to /login.
import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { UNLOCK_COOKIE } from './lib/cookies';

const PUBLIC = ['/login', '/auth', '/unlock', '/api/unlock', '/docs', '/setup', '/api/setup', '/icon.svg', '/api/cron'];

export async function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname;
  const isPublic = PUBLIC.some((p) => path === p || path.startsWith(p + '/'));

  const code = process.env.DEMO_ACCESS_CODE;
  if (code && !isPublic && req.cookies.get(UNLOCK_COOKIE)?.value !== code) {
    if (path.startsWith('/api/')) return NextResponse.json({ error: 'Locked' }, { status: 401 });
    return NextResponse.redirect(new URL('/unlock', req.url));
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return NextResponse.next(); // local mode: no logins

  let res = NextResponse.next({ request: req });
  const sb = createServerClient(url, key, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => req.cookies.set(name, value));
        res = NextResponse.next({ request: req });
        list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
      },
    },
  });
  const { data } = await sb.auth.getUser();
  if (!data.user && !isPublic) {
    if (path.startsWith('/api/')) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 });
    return NextResponse.redirect(new URL('/login', req.url));
  }
  return res;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icon.svg).*)'],
};
