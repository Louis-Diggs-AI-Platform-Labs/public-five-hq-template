'use client';
// "Install as an app": one button on Android/Chrome/Edge; short instructions on iPhone/iPad.
import { useEffect, useState } from 'react';

type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

export default function InstallApp() {
  const [evt, setEvt] = useState<PromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    setInstalled(window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
    const on = (e: Event) => {
      e.preventDefault();
      setEvt(e as PromptEvent);
    };
    window.addEventListener('beforeinstallprompt', on);
    window.addEventListener('appinstalled', () => setInstalled(true));
    return () => window.removeEventListener('beforeinstallprompt', on);
  }, []);

  if (installed) return <p className="small ok">✓ You’re using the installed app.</p>;
  if (evt)
    return (
      <button
        className="btn primary"
        onClick={async () => {
          await evt.prompt();
          if ((await evt.userChoice).outcome === 'accepted') setInstalled(true);
          setEvt(null);
        }}
      >
        Install F.I.V.E. HQ
      </button>
    );
  if (ios)
    return (
      <ol className="small install-steps">
        <li>Open this site in <b>Safari</b>.</li>
        <li>Tap the <b>Share</b> button (square with an arrow).</li>
        <li>Choose <b>Add to Home Screen</b>, then <b>Add</b>.</li>
        <li>Open it from the new icon and sign in with your <b>password</b> (the app keeps its own sign-in, separate from Safari).</li>
      </ol>
    );
  return <p className="small muted">In Chrome or Edge, use the install icon in the address bar (or menu → “Install F.I.V.E. HQ”). On iPhone, open in Safari → Share → Add to Home Screen.</p>;
}
