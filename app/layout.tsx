import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import ModeSwitch from '@/components/ModeSwitch';
import InfoTip from '@/components/InfoTip';
import { config, isEphemeralDemo, MODES, storageMode } from '@/lib/config';
import { demoId, getStore } from '@/lib/store';
import { supabaseServer } from '@/lib/supabase/server';
import SignOut from '@/components/SignOut';
import MusicToggle from '@/components/MusicToggle';
import '@fontsource/anton/400.css';
import '@fontsource-variable/inter';
import './globals.css';

export const metadata: Metadata = {
  title: `F.I.V.E. HQ · ${config.assistantName}`,
  description: 'Family · Innovation · Ventures · Enterprise — one home base for family and business, with K.I.N., your voice assistant.',
  icons: { icon: '/icon.svg', apple: '/icons/apple-touch-icon.png' },
  appleWebApp: { capable: true, title: 'F.I.V.E. HQ', statusBarStyle: 'default' },
};

export const viewport: Viewport = { themeColor: '#8fd8ff', width: 'device-width', initialScale: 1 };

export const dynamic = 'force-dynamic';

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  let modes: string[] = [...MODES];
  try {
    modes = await (await getStore()).allowedModes();
  } catch {
    /* signed out */
  }
  const inDemo = !!(await demoId());
  const storage = storageMode();
  let email = '';
  if (storage === 'cloud' && !inDemo) {
    try {
      email = (await (await supabaseServer()).auth.getUser()).data.user?.email || '';
    } catch {}
  }
  return (
    <html lang="en">
      <body>
        <div className="sky" aria-hidden>
          <div className="sun" />
          <svg className="palms" viewBox="0 0 1600 420" preserveAspectRatio="xMidYMax slice">
            <g fill="currentColor">
              <path d="M140 420c6-90 14-170 34-250l8 2c-16 80-22 160-26 248z" />
              <path d="M178 172c-40-26-96-30-140-10 44-4 90 6 126 28-46-6-92 6-126 34 40-14 86-18 128-6-30 20-52 52-60 88 18-30 46-56 80-70-8 34-4 70 10 100 0-36 10-70 30-96 22 22 50 36 82 40-24-14-44-36-54-62 38 2 74 18 100 44-18-36-52-62-92-70 40-12 84-8 120 12-34-30-82-40-126-30 26-22 60-34 96-34-42-14-90-6-124 20z" />
              <path d="M1440 420c-4-110-10-200-30-290l9-2c22 90 28 180 30 292z" />
              <path d="M1414 132c36-30 92-40 138-24-44 0-88 14-122 40 46-10 92-2 128 22-42-10-88-10-128 6 32 18 56 48 68 84-22-28-52-50-86-62 10 34 8 70-4 102-2-36-14-70-36-94-20 24-46 40-78 46 22-16 40-40 48-66-36 6-70 24-94 52 14-38 46-66 86-78-40-10-82-2-116 22 30-32 76-46 120-40-26-20-62-30-96-28 42-18 90-14 124 14z" />
              <path d="M1270 420c2-70 8-130 22-190l7 1c-12 60-16 120-18 189z" opacity=".7" />
              <path d="M1292 236c26-22 66-28 98-16-30 0-62 10-86 28 32-6 66 0 92 16-30-6-62-6-90 4 22 12 40 34 48 60-16-20-38-36-62-44 8 24 6 50-2 72-2-26-10-50-26-66-14 16-32 28-54 32 16-12 28-28 34-46-26 4-50 16-66 36 10-26 32-46 60-54-28-6-58-2-82 14 22-22 54-32 86-28-18-14-44-22-68-20 30-12 64-10 88 10z" opacity=".7" />
            </g>
          </svg>
        </div>
        <header className="topbar">
          <span className="brand-wrap">
            <Link href="/" className="brand" title="Family · Innovation · Ventures · Enterprise">
              <span className="brand-mark" aria-hidden />
              F.I.V.E.&nbsp;HQ
            </Link>
            <InfoTip id="five" />
          </span>
          <ModeSwitch modes={modes} />
          <nav className="top-links">
            {inDemo ? (
              <span className="badge demo" title="Sample data only">
                Demo <InfoTip id="demoMode" />
              </span>
            ) : (
              <span className={`badge ${storage}`} title="Where your data is stored">
                {storage === 'cloud' ? 'Cloud' : 'Local'} <InfoTip id="storage" />
              </span>
            )}
            <Link href="/search" className="search-btn" aria-label="Search" title="Search everything">
              <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden>
                <path fill="currentColor" d="M10 3a7 7 0 0 1 5.6 11.2l4.6 4.6-1.4 1.4-4.6-4.6A7 7 0 1 1 10 3Zm0 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z" />
              </svg>
            </Link>
            <MusicToggle />
            <Link href="/docs">Docs</Link>
            <Link href="/settings">Settings</Link>
            {email && <SignOut email={email} compact />}
          </nav>
        </header>
        {inDemo && (
          <div className="demo-banner live-demo" role="status">
            <span>
              <b>Demo</b> — sample data for an imaginary family and business. Try anything: talk to K.I.N., tap 📎, tick things off.
            </span>
            <a href="/demo/exit" className="pill">
              Exit demo
            </a>
          </div>
        )}
        {!inDemo && isEphemeralDemo() && (
          <div className="demo-banner" role="status">
            <b>Demo mode</b> — nothing you add here is saved permanently. <Link href="/setup">Connect a free database to keep your data →</Link>{' '}
            <InfoTip id="demo" />
          </div>
        )}
        {children}
      </body>
    </html>
  );
}
