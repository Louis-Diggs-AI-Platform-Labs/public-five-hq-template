// "Items": small structured records that power the trackers.
//   bill       → Money snapshot (amount per payee per month, flags increases)
//   countdown  → Countdowns ("Aruba in 23 days")
//   dispute    → Credit dispute tracker (bureaus generally have 30 days to investigate)
//   step       → Checklists with a progress bar (home buying, credit repair, trips…)
//   idea       → Idea scorecard (impact / effort / cost)
// All of them are plain data: computing totals, days left and scores costs nothing.
import type { Mode } from './config';

export const ITEM_KINDS = ['bill', 'countdown', 'dispute', 'step', 'idea'] as const;
export type ItemKind = (typeof ITEM_KINDS)[number];

export interface Item {
  id: string;
  kind: ItemKind;
  mode: Mode;
  category: string | null;
  title: string;
  date: string | null; // YYYY-MM-DD (bill date, countdown date, dispute sent date)
  amount: number | null; // bills
  status: string | null; // dispute: sent|responded|resolved|removed · step: todo|done · idea: new|doing|parked
  data: Record<string, unknown>; // extra fields (dispute bureau, idea scores, step order, bill due…)
  createdAt: string;
}

export type NewItem = Omit<Item, 'id' | 'createdAt'>;

export const isItemKind = (v: unknown): v is ItemKind => ITEM_KINDS.includes(v as ItemKind);
const DAY = 864e5;
export const isDate = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
export const addDays = (d: string, n: number) => new Date(Date.parse(d) + n * DAY).toISOString().slice(0, 10);
export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY);

// ── Countdowns ─────────────────────────────────────────
export function countdownLabel(date: string, today: string) {
  const d = daysBetween(today, date);
  if (d === 0) return 'today';
  if (d === 1) return 'tomorrow';
  if (d > 0) return `in ${d} days`;
  return d === -1 ? 'yesterday' : `${-d} days ago`;
}

// ── Credit disputes ────────────────────────────────────
// Per the CFPB, credit bureaus generally must investigate within 30 days of RECEIVING a dispute (up to 45 in
// some cases) and then have 5 business days to tell you. We remind you 30 days after the date you SENT it.
export const DISPUTE_DAYS = 30;
export const BUREAUS = ['Equifax', 'Experian', 'TransUnion', 'Creditor'] as const;
export const DISPUTE_STATUSES = ['sent', 'responded', 'resolved', 'removed'] as const;
export function disputeDue(i: Item) {
  return i.date ? addDays(i.date, DISPUTE_DAYS) : null;
}
export function disputeOverdue(i: Item, today: string) {
  const due = disputeDue(i);
  return i.status === 'sent' && !!due && due < today;
}

// ── Money snapshot ─────────────────────────────────────
export interface MoneySnapshot {
  month: string; // YYYY-MM
  total: number;
  lastTotal: number;
  byPayee: { payee: string; amount: number; last: number | null; change: number | null }[];
  rising: { payee: string; amount: number; last: number; change: number; pct: number }[];
  dueSoon: { payee: string; amount: number; due: string }[];
}

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');

export function moneySnapshot(bills: Item[], today: string): MoneySnapshot {
  const month = today.slice(0, 7);
  const prev = new Date(Date.parse(month + '-01') - DAY).toISOString().slice(0, 7);
  const sum = (m: string, payee?: string) =>
    bills.filter((b) => b.date?.startsWith(m) && (!payee || norm(b.title) === payee)).reduce((s, b) => s + (b.amount || 0), 0);
  const payees = new Map<string, string>();
  bills.filter((b) => b.date?.startsWith(month)).forEach((b) => payees.set(norm(b.title), b.title));
  const byPayee = [...payees].map(([key, payee]) => {
    const amount = sum(month, key);
    const lastAmt = sum(prev, key);
    const last = lastAmt > 0 ? lastAmt : null;
    return { payee, amount, last, change: last === null ? null : +(amount - last).toFixed(2) };
  });
  const rising = byPayee
    .filter((p) => p.last !== null && p.change! > 0.5) // ignore pennies
    .map((p) => ({ payee: p.payee, amount: p.amount, last: p.last!, change: p.change!, pct: Math.round((p.change! / p.last!) * 100) }))
    .sort((a, b) => b.change - a.change);
  const week = addDays(today, 7);
  const dueSoon = bills
    .filter((b) => isDate(b.data.due) && (b.data.due as string) >= today && (b.data.due as string) <= week && b.status !== 'paid')
    .map((b) => ({ payee: b.title, amount: b.amount || 0, due: b.data.due as string }))
    .sort((a, b) => a.due.localeCompare(b.due));
  return {
    month,
    total: +sum(month).toFixed(2),
    lastTotal: +sum(prev).toFixed(2),
    byPayee: byPayee.sort((a, b) => b.amount - a.amount),
    rising,
    dueSoon,
  };
}

export const usd = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });

// ── Idea scorecard ─────────────────────────────────────
/** 0–100. Impact counts double; low effort and low cost raise the score. Each input is 1–5. */
export function ideaScore(i: Item) {
  const n = (k: string, d = 3) => Math.min(5, Math.max(1, Number(i.data[k]) || d));
  const impact = n('impact');
  const effort = n('effort');
  const cost = n('cost');
  return Math.round((((impact - 1) / 4) * 0.5 + ((5 - effort) / 4) * 0.25 + ((5 - cost) / 4) * 0.25) * 100);
}

// ── Checklists ─────────────────────────────────────────
export const CHECKLIST_TEMPLATES: Record<string, { title: string; steps: string[] }> = {
  'home-buying': {
    title: 'Home buying',
    steps: [
      'Check credit reports and scores',
      'Set a budget and down-payment target',
      'Gather documents (pay stubs, W-2s, bank statements)',
      'Get pre-approved by a lender',
      'Choose a real estate agent',
      'Tour homes and pick one',
      'Make an offer',
      'Home inspection',
      'Appraisal',
      'Final loan approval (clear to close)',
      'Final walk-through',
      'Closing day',
    ],
  },
  'credit-repair': {
    title: 'Credit repair',
    steps: [
      'Pull all 3 credit reports (annualcreditreport.com)',
      'List errors and negative items',
      'Send disputes for errors',
      'Set up autopay so nothing is late',
      'Bring card balances under 30% of limits',
      'Check results after 30–45 days',
      'Re-check scores',
    ],
  },
  trip: {
    title: 'Trip',
    steps: [
      'Pick dates and budget',
      'Check passports / IDs',
      'Book flights',
      'Book the stay',
      'Travel insurance (optional)',
      'Plan activities and reservations',
      'Arrange pet / house care',
      'Pack and check in online',
    ],
  },
};

export function guessTemplate(slug: string) {
  if (/home|house|mortgage/.test(slug) && /buy|purchase|mortgage/.test(slug)) return 'home-buying';
  if (/credit/.test(slug)) return 'credit-repair';
  if (/trip|travel|vacation|vacations/.test(slug)) return 'trip';
  return null;
}
