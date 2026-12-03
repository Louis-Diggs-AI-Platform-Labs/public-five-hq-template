import Link from 'next/link';
import InfoTip from '@/components/InfoTip';
import SharePanel from '@/components/SharePanel';
import PasswordForm from '@/components/PasswordForm';
import SignOut from '@/components/SignOut';
import { supabaseServer } from '@/lib/supabase/server';
import VoiceSettings from '@/components/VoiceSettings';
import WorkspaceSwitcher from '@/components/WorkspaceSwitcher';
import { config, storageMode } from '@/lib/config';
import { currentWorkspace, listWorkspaces } from '@/lib/store/supabase';

export default async function Settings() {
  const storage = storageMode();
  const workspaces = storage === 'cloud' ? await listWorkspaces() : [];
  const current = storage === 'cloud' ? await currentWorkspace() : null;
  const email = storage === 'cloud' ? (await (await supabaseServer()).auth.getUser()).data.user?.email || '' : '';

  const checks = [
    { ok: !!config.anthropicKey, label: 'Claude API key (K.I.N. brain)', fix: 'Set ANTHROPIC_API_KEY', doc: 'setup' },
    { ok: storage === 'cloud', label: 'Cloud mode (logins + sharing)', fix: 'Set the Supabase variables', doc: 'deploy' },
    { ok: !!(config.elevenLabsKey && config.elevenLabsVoice), label: 'Premium voice (optional)', fix: 'Set ELEVENLABS_API_KEY + ELEVENLABS_VOICE_ID', doc: 'assistant' },
    { ok: config.webSearch, label: 'Web search for answers', fix: 'ASSISTANT_WEB_SEARCH=true', doc: 'assistant' },
  ];

  return (
    <div className="shell single">
      <main className="content narrow">
        <p className="eyebrow">Settings</p>
        <h1>Settings</h1>

        <section className="panel">
          <h3>Setup status</h3>
          <ul className="checks">
            {checks.map((c) => (
              <li key={c.label} className={c.ok ? 'ok' : 'todo'}>
                <span className="dot" aria-hidden />
                <span>{c.label}</span>
                {!c.ok && (
                  <Link href={`/docs/${c.doc}`} className="muted small">
                    {c.fix} →
                  </Link>
                )}
              </li>
            ))}
          </ul>
          <p className="muted small">
            Assistant name: <b>{config.assistantName}</b> · Calls you: <b>{config.ownerName}</b> · Time zone: <b>{config.timezone}</b> ·
            Model: <b>{config.model}</b>. Change these in <code>.env.local</code> (or Vercel → Settings → Environment Variables).
          </p>
        </section>

        {storage === 'cloud' && (
          <section className="panel">
            <h3>
              Your login <InfoTip id="login" />
            </h3>
            {email && <SignOut email={email} />}
            <PasswordForm />
            <p className="muted small">
              Using another device? Sign in there with the same email and password — each device stays signed in on its own.
              Sign out here to switch to a different person on this device.
            </p>
          </section>
        )}

        <section className="panel">
          <h3>
            Voice <InfoTip id="voiceOut" />
          </h3>
          <VoiceSettings />
        </section>

        <section className="panel">
          <h3>
            Sharing <InfoTip id="sharing" />
          </h3>
          {storage === 'cloud' ? (
            <>
              {workspaces.length > 1 && (
                <>
                  <p className="muted small">
                    Workspaces you can open <InfoTip id="workspace" />
                  </p>
                  <WorkspaceSwitcher workspaces={workspaces} currentId={current?.id || ''} />
                </>
              )}
              {current?.role === 'owner' ? (
                <SharePanel />
              ) : (
                <p className="muted">You’re in a workspace shared with you. Only its owner can invite people.</p>
              )}
            </>
          ) : (
            <p className="muted">
              You’re in <b>local mode</b>, so your data is files on this computer. To share with someone, either send them the
              template so they run their own, or switch to cloud mode (Supabase) and invite them by email.{' '}
              <Link href="/docs/sharing">How sharing works →</Link>
            </p>
          )}
        </section>
      </main>
    </div>
  );
}
