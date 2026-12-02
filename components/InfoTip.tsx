'use client';
// The ⓘ button. Usage: <InfoTip id="tasks" />  (ids live in lib/glossary.ts)
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { glossary } from '@/lib/glossary';

export default function InfoTip({ id }: { id: string }) {
  const item = glossary[id];
  const [open, setOpen] = useState(false);
  const [right, setRight] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  if (!item) return null;
  return (
    <span className="info" ref={ref}>
      <button
        type="button"
        className="info-btn"
        aria-label={`What is ${item.term}?`}
        aria-expanded={open}
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setRight(r.left + 290 > window.innerWidth);
          setOpen((o) => !o);
        }}
      >
        i
      </button>
      {open && (
        <span className={`info-pop ${right ? 'right' : ''}`} role="tooltip">
          <strong>{item.term}</strong>
          <span>{item.short}</span>
          {item.doc && (
            <Link href={`/docs/${item.doc}`} onClick={() => setOpen(false)}>
              Read more →
            </Link>
          )}
        </span>
      )}
    </span>
  );
}
