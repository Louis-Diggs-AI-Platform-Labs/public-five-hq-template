'use client';
// Sign in two ways:
//  • Password — works with no email service at all (the owner creates the login in Supabase).
//  • Email link — a one-time link by email (needs custom SMTP in Supabase for anyone outside your Supabase team).
import { createBrowserClient } from '@supabase/ssr';
import { useState } from 'react';

type Method = 'password' | 'link';

export default function LoginForm({ noAccess = false }: { noAccess?: boolean }) {
  const [method, setMethod] = useState<Method>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  function client() {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) throw new Error('Cloud mode is not set up — this site runs in local mode and needs no login.');
    return createBrowserClient(url, key);
  }

  async function go(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      const sb = client();
      if (method === 'password') {
        const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw new Error(error.message === 'Invalid login credentials' ? 'Email or password is incorrect.' : error.message);
        await sb.rpc('accept_my_invites'); // pick up anything shared with this email
        window.location.href = '/';
        return;
      }
      const { error } = await sb.auth.signInWithOtp({
        email: email.trim(),
        options: { emailRedirectTo: `${window.location.origin}/auth/callback`, shouldCreateUser: false },
      });
      if (error) throw new Error(error.message);
      setSent(true);
    } catch (e) {
      setErr((e as Error).message);
    }
    setBusy(false);
  }

  return (
    <div className="center-page">
      <form className="panel auth" onSubmit={go}>
        <div className="orb idle" aria-hidden>
          <span />
        </div>
        <h1>Sign in</h1>
        {noAccess && (
          <p className="error small">
            You’re signed in, but this F.I.V.E. HQ hasn’t been shared with your email yet. Ask the owner to add you, or sign in as someone else.
          </p>
        )}
        <div className="seg" role="tablist" aria-label="Sign-in method">
          <button type="button" role="tab" aria-selected={method === 'password'} className={method === 'password' ? 'on' : ''} onClick={() => { setMethod('password'); setSent(false); setErr(''); }}>
            Password
          </button>
          <button type="button" role="tab" aria-selected={method === 'link'} className={method === 'link' ? 'on' : ''} onClick={() => { setMethod('link'); setErr(''); }}>
            Email me a link
          </button>
        </div>
        {sent ? (
          <p>Check your email for a sign-in link. You can close this tab.</p>
        ) : (
          <>
            <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com" aria-label="Email" />
            {method === 'password' && (
              <input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" aria-label="Password" />
            )}
            <button className="btn primary" disabled={busy}>
              {busy ? 'One moment…' : method === 'password' ? 'Sign in' : 'Email me a link'}
            </button>
            <p className="muted small">
              {method === 'password'
                ? 'Your login is set up by the owner of this F.I.V.E. HQ. Ask them for your password; you can change it in Settings after you sign in.'
                : 'We’ll email you a one-time link. This only works if the owner has set up email sending.'}
            </p>
            <p className="muted small">
              Setting this up for the first time? <a href="/setup">Start setup →</a>
            </p>
            {err && <p className="error small">{err}</p>}
          </>
        )}
      </form>
    </div>
  );
}
