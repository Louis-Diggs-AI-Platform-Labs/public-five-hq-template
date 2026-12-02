'use client';
import { createBrowserClient } from '@supabase/ssr';
import { useState } from 'react';

export default function Login() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState('');

  async function go(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) return setErr('Cloud mode is not set up — this site runs in local mode and needs no login.');
    const sb = createBrowserClient(url, key);
    const { error } = await sb.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) setErr(error.message);
    else setSent(true);
  }

  return (
    <div className="center-page">
      <form className="panel auth" onSubmit={go}>
        <div className="orb idle" aria-hidden>
          <span />
        </div>
        <h1>Sign in</h1>
        {sent ? (
          <p>Check your email for a sign-in link. You can close this tab.</p>
        ) : (
          <>
            <p className="muted">We’ll email you a one-time link. No password needed.</p>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com" aria-label="Email" />
            <button className="btn primary">Email me a link</button>
            {err && <p className="error small">{err}</p>}
          </>
        )}
      </form>
    </div>
  );
}
