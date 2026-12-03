'use client';
// Shared K.I.N. pieces: the chat log and the talk bar (mic, attach, text, send, toggles).
import Link from 'next/link';
import { forwardRef, useRef, useState } from 'react';
import { formatUsd } from '@/lib/pricing';
import InfoTip from './InfoTip';
import type { KinState } from './KinStar';
import { prepareFiles, type PreparedFile } from './prepareFiles';
import type { KinMsg, useKin } from './useKin';

type Kin = ReturnType<typeof useKin>;

export const STATE_LABEL: Record<KinState, string> = {
  idle: 'Online',
  listening: 'Listening…',
  thinking: 'Thinking…',
  speaking: 'Speaking…',
};

/** Copy · Share · Email me — so anything K.I.N. says can leave the app. */
function ReplyActions({ kin, m }: { kin: Kin; m: KinMsg }) {
  const [note, setNote] = useState('');
  const flash = (t: string) => {
    setNote(t);
    setTimeout(() => setNote(''), 2500);
  };
  async function copy() {
    try {
      await navigator.clipboard.writeText(m.text);
      flash('Copied');
    } catch {
      flash('Copy not allowed here');
    }
  }
  async function share() {
    try {
      await navigator.share({ title: 'From K.I.N.', text: m.text });
    } catch {
      /* closed the share sheet */
    }
  }
  async function email() {
    flash('Sending…');
    const r = await fetch('/api/email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subject: 'From K.I.N.', text: m.text }),
    });
    const d = await r.json().catch(() => ({}));
    flash(r.ok ? 'Emailed to you' : d.error || 'Email failed');
  }
  const canShare = typeof navigator !== 'undefined' && 'share' in navigator;
  return (
    <span className="reply-actions">
      {!!m.undo?.length &&
        (m.undone ? (
          <span className="chip undone">Undone</span>
        ) : (
          <button className="link-btn undo-btn" onClick={async () => flash(await kin.undo(kin.msgs.indexOf(m)))} title="Remove what K.I.N. just filed">
            ↶ undo
          </button>
        ))}
      <button className="link-btn" onClick={() => kin.replay(m.text)} aria-label="Play this reply">
        ▶ play
      </button>
      <button className="link-btn" onClick={copy}>
        copy
      </button>
      {canShare && (
        <button className="link-btn" onClick={share}>
          share
        </button>
      )}
      {kin.emailOn && (
        <button className="link-btn" onClick={email}>
          email me
        </button>
      )}
      {note && <span className="small muted">{note}</span>}
    </span>
  );
}

export const KinLog = forwardRef<HTMLDivElement, { kin: Kin; greeting: string; limit?: number }>(function KinLog(
  { kin, greeting, limit },
  ref,
) {
  const msgs = limit ? kin.msgs.slice(-limit) : kin.msgs;
  return (
    <div className="kin-log" ref={ref} aria-live="polite">
      {kin.msgs.length === 0 && <p className="bubble assistant intro">{greeting}</p>}
      {msgs.map((m, i) => (
        <div key={i} className={`bubble ${m.role} ${m.error ? 'error' : ''}`}>
          {m.files && (
            <div className="bubble-files">
              {m.files.map((f, j) =>
                f.thumb ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={j} src={f.thumb} alt={f.name} title={f.name} />
                ) : (
                  <span key={j} className="file-pill">📎 {f.name}</span>
                ),
              )}
            </div>
          )}
          {m.text && <p>{m.text}</p>}
          {m.role === 'assistant' && !m.error && !m.local && (
            <div className="bubble-meta">
              {m.topic && (
                <Link className="chip topic" href={`/${m.topic.mode}/${m.topic.category}`}>
                  Saved to {m.topic.mode === 'personal' ? 'Personal' : 'Business'} › {m.topic.title}
                </Link>
              )}
              {!m.undone && m.filed?.map((f, j) =>
                f.href ? (
                  <Link key={j} className="chip filed" href={f.href}>
                    {f.label}
                  </Link>
                ) : (
                  <span key={j} className="chip filed">
                    {f.label}
                  </span>
                ),
              )}
              {m.offline && (
                <span className="chip warn">
                  Offline mode <InfoTip id="offline" />
                </span>
              )}
              {m.usage && (
                <span
                  className="chip cost"
                  title={`${m.usage.model}: ${m.usage.inputTokens.toLocaleString()} tokens in, ${m.usage.outputTokens.toLocaleString()} out${m.usage.webSearches ? `, ${m.usage.webSearches} web search(es)` : ''}`}
                >
                  ≈ {formatUsd(m.usage.costUsd)} <InfoTip id="cost" />
                </span>
              )}
              <ReplyActions kin={kin} m={m} />
            </div>
          )}
        </div>
      ))}
      {kin.interim && (
        <div className="bubble user interim">
          <p>{kin.interim}</p>
        </div>
      )}
      {kin.state === 'thinking' && (
        <div className="bubble assistant typing" aria-label="Thinking">
          <span /> <span /> <span />
        </div>
      )}
    </div>
  );
});

export function KinComposer({
  kin,
  input,
  setInput,
  placeholder,
  big = false,
}: {
  kin: Kin;
  input: string;
  setInput: (v: string) => void;
  placeholder?: string;
  big?: boolean;
}) {
  const listening = kin.state === 'listening';
  const [files, setFiles] = useState<PreparedFile[]>([]);
  const [fileErr, setFileErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const picker = useRef<HTMLInputElement>(null);

  async function add(list: File[]) {
    if (!list.length) return;
    setFileErr('');
    setBusy(true);
    try {
      const ready = await prepareFiles(list, files);
      setFiles((cur) => [...cur, ...ready]);
    } catch (e) {
      setFileErr((e as Error).message);
    }
    setBusy(false);
  }

  function submit() {
    if (!input.trim() && !files.length) return;
    kin.send(input, files);
    setInput('');
    setFiles([]);
    setFileErr('');
  }

  return (
    <div
      className={`kin-composer ${big ? 'big' : ''} ${drag ? 'dragging' : ''}`}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('Files')) {
          e.preventDefault();
          setDrag(true);
        }
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDrag(false);
        add(Array.from(e.dataTransfer.files));
      }}
    >
      {files.length > 0 && (
        <div className="pending-files">
          {files.map((f, i) => (
            <span key={i} className="pending-file">
              {f.thumb ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={f.thumb} alt="" />
              ) : (
                <span aria-hidden>{f.mime === 'application/pdf' ? '📄' : '📝'}</span>
              )}
              <span className="pf-name">{f.name}</span>
              <button type="button" className="link-btn" aria-label={`Remove ${f.name}`} onClick={() => setFiles((cur) => cur.filter((_, j) => j !== i))}>
                ✕
              </button>
            </span>
          ))}
        </div>
      )}
      <form
        className="kin-input"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <button
          type="button"
          className={`mic ${listening ? 'on' : ''}`}
          onClick={() => (listening ? kin.stopListening() : kin.listen())}
          disabled={!kin.micOk || kin.state === 'thinking'}
          aria-label={listening ? 'Stop listening' : 'Talk to K.I.N.'}
          title={kin.micOk ? 'Tap and speak' : 'Voice input is not supported in this browser — try Chrome, Edge or Safari'}
        >
          <svg viewBox="0 0 24 24" width={big ? 24 : 20} height={big ? 24 : 20} aria-hidden>
            <path fill="currentColor" d="M12 14a3 3 0 0 0 3-3V5a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2Z" />
          </svg>
        </button>
        <button type="button" className="attach" onClick={() => picker.current?.click()} disabled={busy} aria-label="Attach a photo, screenshot, PDF or text file" title="Attach a photo, screenshot, PDF or text file">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden>
            <path fill="currentColor" d="M16.5 6.5v10a4.5 4.5 0 0 1-9 0V5a3 3 0 0 1 6 0v10.5a1.5 1.5 0 0 1-3 0V6.5H9v9a3 3 0 0 0 6 0V5a4.5 4.5 0 0 0-9 0v11.5a6 6 0 0 0 12 0v-10h-1.5Z" />
          </svg>
        </button>
        <input
          ref={picker}
          type="file"
          hidden
          multiple
          accept="image/*,application/pdf,text/plain,text/markdown,text/csv,.txt,.md,.csv"
          onChange={(e) => {
            add(Array.from(e.target.files || []));
            e.target.value = '';
          }}
        />
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onPaste={(e) => {
            const pasted = Array.from(e.clipboardData.files || []);
            if (pasted.length) {
              e.preventDefault();
              add(pasted);
            }
          }}
          placeholder={busy ? 'Preparing files…' : placeholder || 'Tap the mic, attach a photo, or type…'}
          aria-label="Message to K.I.N."
        />
        {kin.state === 'speaking' ? (
          <button type="button" className="btn ghost" onClick={kin.stop}>
            Stop
          </button>
        ) : (
          <button type="submit" className="btn primary" disabled={(!input.trim() && !files.length) || kin.state === 'thinking' || busy}>
            Send
          </button>
        )}
      </form>
      {fileErr && <p className="error small">{fileErr}</p>}
      <div className="kin-toggles">
        <span className="toggle">
          <label>
            <input
              type="checkbox"
              checked={kin.voiceOut}
              onChange={(e) => {
                kin.setVoiceOut(e.target.checked);
                if (!e.target.checked) kin.stop();
              }}
            />
            <span>Voice replies</span>
          </label>
          <InfoTip id="voiceOut" />
        </span>
        <span className="toggle">
          <label>
            <input type="checkbox" checked={kin.handsFree} disabled={!kin.micOk} onChange={(e) => kin.setHandsFree(e.target.checked)} />
            <span>Hands-free</span>
          </label>
          <InfoTip id="handsFree" />
        </span>
        <span className="toggle muted small">
          📎 photos, screenshots, PDFs <InfoTip id="attachments" />
        </span>
        {kin.msgs.length > 0 && (
          <button className="link-btn" onClick={kin.clear}>
            Clear chat
          </button>
        )}
      </div>
    </div>
  );
}
