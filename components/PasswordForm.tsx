'use client';
// Settings → Your login: set or change your own password (cloud mode).
import { createBrowserClient } from '@supabase/ssr';
import { useState } from 'react';

export default function PasswordForm() {
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (pw.length < 8) return setMsg({ ok: false, text: 'Use at least 8 characters.' });
    if (pw !== pw2) return setMsg({ ok: false, text: 'The two passwords don’t match.' });
    const sb = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)!);
    const { error } = await sb.auth.updateUser({ password: pw });
    if (error) return setMsg({ ok: false, text: error.message });
    setPw('');
    setPw2('');
    setMsg({ ok: true, text: 'Password saved. Use it with your email next time you sign in.' });
  }

  return (
    <form className="pw-form" onSubmit={save}>
      <input type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="New password" aria-label="New password" />
      <input type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} placeholder="Repeat new password" aria-label="Repeat new password" />
      <button className="btn" disabled={!pw || !pw2}>Save password</button>
      {msg && <p className={`small ${msg.ok ? 'ok' : 'error'}`}>{msg.text}</p>}
    </form>
  );
}
