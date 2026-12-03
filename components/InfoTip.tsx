'use client';
// The ⓘ button. Usage: <InfoTip id="tasks" />  (ids live in lib/glossary.ts)
// The popup is rendered at the top level of the page (a "portal") with fixed positioning,
// so it always appears above every panel and stays inside the screen.
import Link from 'next/link';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { glossary } from '@/lib/glossary';

const W = 290;

export default function InfoTip({ id }: { id: string }) {
  const item = glossary[id];
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number; above: boolean } | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLSpanElement>(null);

  const place = useCallback(() => {
    const b = btn.current?.getBoundingClientRect();
    if (!b) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = Math.min(W, vw - 24);
    let left = b.left + b.width / 2 - width / 2;
    left = Math.max(12, Math.min(left, vw - width - 12));
    const h = pop.current?.offsetHeight || 140;
    const above = b.bottom + 8 + h > vh && b.top - 8 - h > 0;
    setPos({ top: above ? b.top - 8 - h : b.bottom + 8, left, above });
  }, []);

  useLayoutEffect(() => {
    if (open) place();
  }, [open, place]);

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      const t = e.target as Node;
      if (btn.current?.contains(t) || pop.current?.contains(t)) return;
      setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    const reflow = () => place();
    document.addEventListener('mousedown', close);
    document.addEventListener('touchstart', close);
    document.addEventListener('keydown', esc);
    window.addEventListener('resize', reflow);
    window.addEventListener('scroll', reflow, true);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('touchstart', close);
      document.removeEventListener('keydown', esc);
      window.removeEventListener('resize', reflow);
      window.removeEventListener('scroll', reflow, true);
    };
  }, [open, place]);

  if (!item) return null;
  return (
    <span className="info">
      <button
        ref={btn}
        type="button"
        className="info-btn"
        aria-label={`What is ${item.term}?`}
        aria-expanded={open}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((o) => !o);
        }}
      >
        i
      </button>
      {open &&
        createPortal(
          <span
            ref={pop}
            className="info-pop"
            role="tooltip"
            style={{ top: pos?.top ?? -9999, left: pos?.left ?? -9999, width: Math.min(W, typeof window !== 'undefined' ? window.innerWidth - 24 : W) }}
          >
            <strong>{item.term}</strong>
            <span>{item.short}</span>
            {item.doc && (
              <Link href={`/docs/${item.doc}`} onClick={() => setOpen(false)}>
                Read more →
              </Link>
            )}
          </span>,
          document.body,
        )}
    </span>
  );
}
