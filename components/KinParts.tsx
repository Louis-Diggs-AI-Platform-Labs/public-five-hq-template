'use client';
// Shared K.I.N. pieces: the chat log and the input bar (mic, text, send, toggles).
import Link from 'next/link';
import { forwardRef } from 'react';
import InfoTip from './InfoTip';
import type { KinState } from './KinStar';
import type { useKin } from './useKin';
import { formatUsd } from '@/lib/pricing';

type Kin = ReturnType<typeof useKin>;

export const STATE_LABEL: Record<KinState, string> = {
  idle: 'Online',
  listening: 'Listening…',
  thinking: 'Thinking…',
  speaking: 'Speaking…',
};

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
          <p>{m.text}</p>
          {m.role === 'assistant' && !m.error && (
            <div className="bubble-meta">
              {m.topic && (
                <Link className="chip topic" href={`/${m.topic.mode}/${m.topic.category}`}>
                  Saved to {m.topic.mode === 'personal' ? 'Personal' : 'Business'} › {m.topic.title}
                </Link>
              )}
              {m.filed?.map((f, j) =>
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
                <span className="chip cost" title={`${m.usage.model}: ${m.usage.inputTokens.toLocaleString()} tokens in, ${m.usage.outputTokens.toLocaleString()} out${m.usage.webSearches ? `, ${m.usage.webSearches} web search(es)` : ''}`}>
                  ≈ {formatUsd(m.usage.costUsd)} <InfoTip id="cost" />
                </span>
              )}
              <button className="link-btn" onClick={() => kin.replay(m.text)} aria-label="Play this reply">
                ▶ play
              </button>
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
  return (
    <div className={`kin-composer ${big ? 'big' : ''}`}>
      <form
        className="kin-input"
        onSubmit={(e) => {
          e.preventDefault();
          if (input.trim()) {
            kin.send(input);
            setInput('');
          }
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
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={placeholder || 'Tap the mic or type — anything at all…'}
          aria-label="Message to K.I.N."
        />
        {kin.state === 'speaking' ? (
          <button type="button" className="btn ghost" onClick={kin.stop}>
            Stop
          </button>
        ) : (
          <button type="submit" className="btn primary" disabled={!input.trim() || kin.state === 'thinking'}>
            Send
          </button>
        )}
      </form>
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
        {kin.msgs.length > 0 && (
          <button className="link-btn" onClick={kin.clear}>
            Clear chat
          </button>
        )}
      </div>
    </div>
  );
}
