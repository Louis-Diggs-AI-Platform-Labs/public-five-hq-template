'use client';
// Compact K.I.N. panel used beside categories and mode overviews.
// The full experience lives on the Command Center (components/CommandCenter.tsx).
import { useEffect, useRef, useState } from 'react';
import InfoTip from './InfoTip';
import KinStar from './KinStar';
import { KinComposer, KinLog, STATE_LABEL } from './KinParts';
import { useKin } from './useKin';

export default function Assistant({
  assistantName,
  ownerName,
  mode,
  category,
  categoryTitle,
}: {
  assistantName: string;
  ownerName: string;
  mode?: string;
  category?: string;
  categoryTitle?: string;
  compact?: boolean;
}) {
  const kin = useKin({ mode, category });
  const [input, setInput] = useState('');
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: 'smooth' });
  }, [kin.msgs, kin.interim, kin.state]);

  const greeting = category
    ? `Talking about ${categoryTitle || category}. What's on your mind?`
    : `Hey ${ownerName}. Say anything — a task, an idea, a question. I'll sort it.`;

  return (
    <section className="kin-panel glass" aria-label={assistantName}>
      <header className="kin-panel-head">
        <div className="kin-mini">
          <KinStar state={kin.state} getLevel={kin.getLevel} />
        </div>
        <div>
          <h2 className="display">
            {assistantName} <InfoTip id="assistant" />
          </h2>
          <p className={`kin-status ${kin.state}`}>{STATE_LABEL[kin.state]}</p>
        </div>
      </header>
      <KinLog ref={logRef} kin={kin} greeting={greeting} />
      <KinComposer kin={kin} input={input} setInput={setInput} placeholder={category ? `Talk about ${categoryTitle || category}…` : undefined} />
    </section>
  );
}
