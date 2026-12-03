// Start demo mode.
//   /demo?code=XXXX  → anyone with your demo link (Settings → Demo) sees sample data only.
//   /demo            → the owner, signed in: signs you out on this device, then opens the demo,
//                      so you can hand over your phone without exposing anything.
import { NextResponse } from 'next/server';
import { storageMode } from '@/lib/config';
import { codesMatch, DEMO_COOKIE, newDemoCookie } from '@/lib/demo';
import { getStore, ownerSettings } from '@/lib/store';
import { supabaseServer } from '@/lib/supabase/server';

function enter(url: URL) {
  const res = NextResponse.redirect(new URL('/', url), 303);
  res.cookies.set(DEMO_COOKIE, newDemoCookie().value, {
    httpOnly: true,
    sameSite: 'lax',
    secure: url.protocol === 'https:',
    path: '/',
    maxAge: 60 * 60 * 24,
  });
  return res;
}

/** Demo link: /demo?code=XXXX */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get('code') || '';
  if (!codesMatch(code, (await ownerSettings()).demoCode)) return NextResponse.redirect(new URL('/login?demo=expired', url));
  return enter(url);
}

/** Owner's "Show demo on this device" button (a form POST, so other sites can't trigger it). */
export async function POST(req: Request) {
  const url = new URL(req.url);
  let owner = false;
  try {
    owner = (await (await getStore()).me()).isOwner;
  } catch {}
  if (!owner) return NextResponse.redirect(new URL('/login', url), 303);
  // Hand-off: sign the owner out on this device so "Exit demo" leads to the sign-in page.
  if (storageMode() === 'cloud') await (await supabaseServer()).auth.signOut({ scope: 'local' });
  return enter(url);
}
