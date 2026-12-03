import Link from 'next/link';
import BrainSettings from '@/components/BrainSettings';
import CostFacts from '@/components/CostFacts';
import InfoTip from '@/components/InfoTip';
import PasswordForm from '@/components/PasswordForm';
import PeoplePanel from '@/components/PeoplePanel';
import SharePanel from '@/components/SharePanel';
import SignOut from '@/components/SignOut';
import VoiceSettings from '@/components/VoiceSettings';
import WorkspaceSwitcher from '@/components/WorkspaceSwitcher';
import { config, isEphemeralDemo, storageMode } from '@/lib/config';
import { demoId, requireStore } from '@/lib/store';
import DemoSettings from '@/components/DemoSettings';
import InstallApp from '@/components/InstallApp';
import StartOver from '@/components/StartOver';
import { currentWorkspace, listWorkspaces } from '@/lib/store/supabase';
import { hasAdmin } from '@/lib/supabase/admin';
import { supabaseServer } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function Settings() {
  const storage = storageMode();
  if (await demoId()) {
    return (
      <div className="shell single">
        <main className="content narrow">
          <h1>Settings</h1>
          <section className="panel">
            <h3>You’re in the demo</h3>
            <p className="muted">Settings, people and costs belong to the owner, so they’re hidden in the demo. Everything else works with sample data.</p>
            <a className="btn" href="/demo/exit">
              Exit demo
            </a>
          </section>
          <section className="panel">
            <h3>
              Voice <InfoTip id="voiceOut" />
            </h3>
            <VoiceSettings />
          </section>
        </main>
      </div>
    );
  }
  await requireStore();
  const workspaces = storage === 'cloud' ? await listWorkspaces() : [];
  const current = storage === 'cloud' ? await currentWorkspace() : null;
  const email = storage === 'cloud' ? (await (await supabaseServer()).auth.getUser()).data.user?.email || '' : '';
  const isOwner = storage === 'local' || current?.role === 'owner';

  const checks = [
    { ok: !!config.anthropicKey, label: 'Claude API key (K.I.N.’s brain)', fix: 'Add ANTHROPIC_API_KEY', href: '/setup' },
    { ok: storage === 'cloud', label: 'Database connected (logins, phone access, sharing)', fix: isEphemeralDemo() ? 'Demo mode — connect Supabase' : 'Optional on one computer', href: '/setup' },
    { ok: !!(config.elevenLabsKey && config.elevenLabsVoice), label: 'Premium voice (optional)', fix: 'Add ElevenLabs keys', href: '/docs/assistant' },
  ];

  return (
    <div className="shell single">
      <main className="content narrow">
        <p className="eyebrow">Settings</p>
        <h1>Settings</h1>

        {storage === 'cloud' && (
          <section className="panel">
            <h3>
              Your login <InfoTip id="login" />
            </h3>
            {email && <SignOut email={email} />}
            <PasswordForm />
            <p className="muted small">
              Using another device? Sign in there with the same email and password — each device stays signed in on its own. Sign out here to switch
              to a different person on this device.
            </p>
          </section>
        )}

        <section className="panel">
          <h3>
            K.I.N.’s brain &amp; costs <InfoTip id="cost" />
          </h3>
          <BrainSettings aiReady={!!config.anthropicKey} />
        </section>

        <section className="panel">
          <h3>
            People <InfoTip id="sharing" />
          </h3>
          {storage !== 'cloud' ? (
            <p className="muted">
              Sharing needs a connected database. <Link href="/setup">Connect one in Setup →</Link> Or send someone the template so they run their own.
            </p>
          ) : (
            <>
              {workspaces.length > 1 && (
                <>
                  <p className="muted small">
                    Workspaces you can open <InfoTip id="workspace" />
                  </p>
                  <WorkspaceSwitcher workspaces={workspaces} currentId={current?.id || ''} />
                </>
              )}
              {!isOwner ? (
                <p className="muted">You’re in a workspace shared with you. Only its owner can add people.</p>
              ) : hasAdmin() ? (
                <PeoplePanel />
              ) : (
                <SharePanel />
              )}
            </>
          )}
        </section>

        <section className="panel">
          <h3>
            Voice <InfoTip id="voiceOut" />
          </h3>
          <VoiceSettings />
        </section>

        <section className="panel">
          <h3>
            Install as an app <InfoTip id="installApp" />
          </h3>
          <p className="muted small">Get a home-screen icon that opens full screen, like a regular app. Same data, nothing extra to pay.</p>
          <InstallApp />
        </section>

        {isOwner && (
          <section className="panel">
            <h3>
              Demo mode <InfoTip id="demoMode" />
            </h3>
            <DemoSettings />
          </section>
        )}

        <section className="panel">
          <h3>
            Backup <InfoTip id="backup" />
          </h3>
          <p className="muted small">
            Download everything you can see (areas, context, tasks, notes, inbox, trackers, and the list of saved files) as one file. Keep it somewhere safe.
            The files themselves (photos, PDFs) aren’t inside it; open and save any you want to keep.
          </p>
          <a className="btn" href="/api/export">
            Download backup (.json)
          </a>
        </section>

        {isOwner && (
          <section className="panel danger-zone">
            <h3>
              Start over <InfoTip id="startOver" />
            </h3>
            <StartOver />
          </section>
        )}

        <section className="panel">
          <h3>Setup status</h3>
          <ul className="checks">
            {checks.map((c) => (
              <li key={c.label} className={c.ok ? 'ok' : 'todo'}>
                <span className="dot" aria-hidden />
                <span>{c.label}</span>
                {!c.ok && (
                  <Link href={c.href} className="muted small">
                    {c.fix} →
                  </Link>
                )}
              </li>
            ))}
          </ul>
          <p className="muted small">
            <Link href="/setup">Open setup</Link> any time to check or update the database.
          </p>
        </section>

        <section className="panel">
          <h3>What this costs</h3>
          <CostFacts />
          <p className="muted small">
            <Link href="/docs/privacy">Where your data goes →</Link>
          </p>
        </section>
      </main>
    </div>
  );
}
