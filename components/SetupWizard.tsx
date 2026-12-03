'use client';
// First-run setup: database → your login → K.I.N.'s brain. Each step explains itself.
import { createBrowserClient } from '@supabase/ssr';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import type { SetupStatus } from '@/lib/setup';

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const SB_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

function Step({ n, title, done, children }: { n: number; title: string; done: boolean; children: React.ReactNode }) {
  return (
    <section className={`panel setup-step ${done ? 'done' : ''}`}>
      <h3>
        <span className="step-n">{done ? '✓' : n}</span> {title}
      </h3>
      {children}
    </section>
  );
}

export default function SetupWizard({ isVercel }: { isVercel: boolean }) {
  const [s, setS] = useState<SetupStatus | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [sqlCopied, setSqlCopied] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', password2: '', setupCode: '' });

  const load = useCallback(async () => {
    setErr('');
    const r = await fetch('/api/setup');
    const d = await r.json();
    if (!r.ok) setErr(d.error || 'Could not check setup status.');
    else setS(d);
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  async function install() {
    setBusy(true);
    setErr('');
    const r = await fetch('/api/setup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'install' }) });
    const d = await r.json();
    if (!r.ok) setErr(d.error);
    await load();
    setBusy(false);
  }

  async function copySql() {
    const sql = await (await fetch('/api/setup?sql=1')).text();
    await navigator.clipboard.writeText(sql);
    setSqlCopied(true);
  }

  async function createOwner(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    if (form.password !== form.password2) return setErr('The two passwords don’t match.');
    setBusy(true);
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const r = await fetch('/api/setup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'owner', name: form.name, email: form.email, password: form.password, timezone, setupCode: form.setupCode }),
    });
    const d = await r.json();
    if (!r.ok) {
      setErr(d.error);
      setBusy(false);
      return;
    }
    // Sign straight in with the new login.
    const sb = createBrowserClient(SB_URL, SB_KEY);
    const { error } = await sb.auth.signInWithPassword({ email: form.email.trim(), password: form.password });
    if (error) {
      setErr('Your login was created, but signing in failed: ' + error.message + '. Go to Sign in.');
      setBusy(false);
      return;
    }
    window.location.href = '/';
  }

  if (!s) return <p className="muted">{err || 'Checking your setup…'}</p>;

  const dbDone = s.mode === 'cloud' && s.schemaReady && s.pending.length === 0;
  const ownerDone = s.hasOwner;

  return (
    <div className="setup">
      {err && <p className="error setup-err">{err}</p>}

      <Step n={1} title="Connect a database (keeps your data safe)" done={s.mode === 'cloud'}>
        {s.mode === 'cloud' ? (
          <p className="muted small">Supabase is connected.</p>
        ) : (
          <>
            <p>
              {isVercel
                ? 'Right now this site is in demo mode: anything you add is stored temporarily and will disappear.'
                : 'You’re running locally: your data is saved as files in the vault/ folder on this computer. That’s all you need on one computer.'}{' '}
              To use it from your phone, keep data permanently and share it with others, connect a free Supabase database:
            </p>
            <ol className="setup-list">
              <li>
                Open your project on <a href="https://vercel.com/dashboard" target="_blank" rel="noreferrer">vercel.com</a> → <b>Storage</b> tab →{' '}
                <b>Create Database</b> → choose <b>Supabase</b> → follow the prompts (free plan) → <b>Connect</b>.
              </li>
              <li>
                Go to <b>Deployments</b> → the latest one → <b>⋯ → Redeploy</b>. (Vercel only picks up the new database on a fresh deploy.)
              </li>
              <li>Come back to this page.</li>
            </ol>
            <p className="muted small">
              Already have a Supabase project? You can add its keys in Vercel → Settings → Environment Variables instead (see{' '}
              <Link href="/docs/deploy">Deploy</Link>).
            </p>
          </>
        )}
      </Step>

      {s.mode === 'cloud' && (
        <Step n={2} title={s.schemaReady && s.pending.length ? 'Update the database' : 'Set up the database'} done={dbDone}>
          {dbDone ? (
            <p className="muted small">All tables are installed and up to date.</p>
          ) : s.canAutoInstall ? (
            <>
              <p>One click creates the tables F.I.V.E. HQ needs. It doesn’t touch anything else in your database.</p>
              <button className="btn primary" onClick={install} disabled={busy}>
                {busy ? 'Setting up…' : s.schemaReady ? 'Update database' : 'Set up database'}
              </button>
            </>
          ) : (
            <>
              <p>Automatic setup isn’t available for this connection, so paste the setup script yourself (about 1 minute):</p>
              <ol className="setup-list">
                <li>
                  <button className="btn" onClick={copySql}>{sqlCopied ? '✓ Copied' : 'Copy setup script'}</button>
                </li>
                <li>
                  Open the <a href={s.sqlEditorUrl} target="_blank" rel="noreferrer">Supabase SQL Editor</a> → paste → <b>Run</b>.
                </li>
                <li>
                  <button className="btn" onClick={load}>Check again</button>
                </li>
              </ol>
            </>
          )}
        </Step>
      )}

      {s.mode === 'cloud' && (
        <Step n={3} title="Create your login" done={ownerDone}>
          {ownerDone ? (
            <p className="muted small">
              Your F.I.V.E. HQ has an owner. <Link href="/login">Sign in →</Link>
            </p>
          ) : !s.schemaReady ? (
            <p className="muted small">Finish step 2 first.</p>
          ) : s.canAdmin ? (
            <form className="setup-form" onSubmit={createOwner}>
              <p>You’ll be the owner. Later you can add family or partners in Settings. No email is sent; you sign in with this email and password.</p>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Your first name (what K.I.N. calls you)" aria-label="Your name" />
              <input required type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Email (your login)" aria-label="Email" />
              <input required type="password" autoComplete="new-password" minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Password (8+ characters)" aria-label="Password" />
              <input required type="password" autoComplete="new-password" minLength={8} value={form.password2} onChange={(e) => setForm({ ...form, password2: e.target.value })} placeholder="Repeat password" aria-label="Repeat password" />
              {s.setupCodeRequired && (
                <input required value={form.setupCode} onChange={(e) => setForm({ ...form, setupCode: e.target.value })} placeholder="Setup code (the SETUP_CODE you set in Vercel)" aria-label="Setup code" />
              )}
              <button className="btn primary" disabled={busy}>{busy ? 'Creating…' : 'Create my login'}</button>
              <p className="muted small">
                {s.setupCodeRequired
                  ? 'Protected by your setup code, so only you can claim this site.'
                  : 'Do this right after deploying: until an owner exists, anyone with your site’s address could claim it. (Add SETUP_CODE in Vercel to require a code.)'}
              </p>
            </form>
          ) : (
            <p>
              This connection doesn’t include the server key needed to create logins here. Use <Link href="/login">Sign in → Email me a link</Link>{' '}
              with the email you used for Supabase (that one always receives sign-in emails), then set a password in Settings.
            </p>
          )}
        </Step>
      )}

      <Step n={s.mode === 'cloud' ? 4 : 2} title="Give K.I.N. a brain (Claude API key)" done={s.aiReady}>
        {s.aiReady ? (
          <p className="muted small">Your Claude API key is set. K.I.N. can answer questions.</p>
        ) : (
          <>
            <p>
              Without a key K.I.N. still files what you say by keyword, but can’t answer questions. The Claude API is <b>pay per use</b> (see costs below).
            </p>
            <ol className="setup-list">
              <li>
                Go to <a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noreferrer">console.anthropic.com → API Keys</a> → <b>Create key</b>. Add a small amount of credit under Billing (you can set a monthly limit there).
              </li>
              <li>
                In Vercel → your project → <b>Settings → Environment Variables</b> → add <code>ANTHROPIC_API_KEY</code> with the key.
              </li>
              <li>
                <b>Deployments → ⋯ → Redeploy</b>, then come back.
              </li>
            </ol>
          </>
        )}
      </Step>

      {ownerDone && dbDone && s.aiReady && (
        <p className="setup-done">
          🎉 You’re all set. <Link href="/">Open the Command Center →</Link>
        </p>
      )}
    </div>
  );
}
