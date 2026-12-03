// Gathers everything the Command Center shows, in one pass over the store.
import { config, modeLabel, storageMode, today, type Mode } from './config';
import type { Store } from './store/types';
import { countdownLabel, disputeDue, disputeOverdue, moneySnapshot, usd, type Item, type MoneySnapshot } from './items';

export interface DashTask {
  id: string;
  text: string;
  due?: string;
  mode: Mode;
  slug: string;
  title: string;
}

export interface DashboardData {
  ownerName: string;
  assistantName: string;
  storage: 'local' | 'cloud';
  aiReady: boolean;
  canWrite: boolean;
  today: string;
  stats: { open: number; overdue: number; dueToday: number; dueWeek: number; inbox: number; onTrack: number };
  modes: {
    mode: Mode;
    label: string;
    open: number;
    overdue: number;
    categories: { slug: string; title: string; open: number; overdue: number }[];
  }[];
  upcoming: DashTask[];
  overdue: DashTask[];
  active: DashTask[];
  notes: { date: string; text: string; mode: Mode; slug: string; title: string }[];
  inbox: { date: string; text: string }[];
  countdowns: { id: string; title: string; date: string; label: string; days: number; mode: Mode }[];
  money: { mode: Mode; label: string; snap: MoneySnapshot }[];
  disputes: { id: string; title: string; bureau: string; due: string; overdue: boolean; mode: Mode; slug: string | null }[];
  /** The morning briefing line (built from your data, no AI). */
  brief: string;
}

const addDays = (d: string, n: number) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);

export async function loadDashboard(store: Store): Promise<DashboardData> {
  const settings = await store.getSettings();
  const me = await store.me();
  const t = today(settings.timezone);
  const week = addDays(t, 7);
  const modes = await store.allowedModes();
  const tasks: DashTask[] = [];
  const notes: DashboardData['notes'] = [];
  const modeData: DashboardData['modes'] = [];

  for (const mode of modes) {
    const cats = await store.listCategories(mode);
    const entry = { mode, label: modeLabel(mode), open: 0, overdue: 0, categories: [] as DashboardData['modes'][number]['categories'] };
    for (const c of cats) {
      entry.open += c.openTasks;
      entry.overdue += c.overdue;
      entry.categories.push({ slug: c.slug, title: c.title, open: c.openTasks, overdue: c.overdue });
      const full = await store.getCategory(mode, c.slug);
      if (!full) continue;
      for (const x of full.tasks) if (!x.done) tasks.push({ id: x.id, text: x.text, due: x.due, mode, slug: c.slug, title: c.title });
      for (const n of full.notes.slice(-5)) notes.push({ date: n.date, text: n.text, mode, slug: c.slug, title: c.title });
    }
    modeData.push(entry);
  }

  const dated = tasks.filter((x) => x.due).sort((a, b) => a.due!.localeCompare(b.due!));
  const overdue = dated.filter((x) => x.due! < t);
  const upcoming = dated.filter((x) => x.due! >= t);
  const dueToday = upcoming.filter((x) => x.due === t).length;
  const dueWeek = upcoming.filter((x) => x.due! <= week).length;
  const undated = tasks.filter((x) => !x.due);
  const inbox = await store.readInbox();
  const items: Item[] = (await store.listItems().catch(() => [])).filter((i) => modes.includes(i.mode));
  const countdowns = items
    .filter((i) => i.kind === 'countdown' && i.date && i.date >= t)
    .map((i) => ({ id: i.id, title: i.title, date: i.date!, label: countdownLabel(i.date!, t), days: Math.round((Date.parse(i.date!) - Date.parse(t)) / 864e5), mode: i.mode }))
    .sort((a, b) => a.date.localeCompare(b.date));
  const money = modes
    .map((m) => ({ mode: m, label: modeLabel(m), snap: moneySnapshot(items.filter((i) => i.kind === 'bill' && i.mode === m), t) }))
    .filter((x) => x.snap.total > 0 || x.snap.lastTotal > 0 || x.snap.dueSoon.length);
  const disputes = items
    .filter((i) => i.kind === 'dispute' && (i.status === 'sent' || i.status === 'responded'))
    .map((i) => ({ id: i.id, title: i.title, bureau: String(i.data.bureau || ''), due: disputeDue(i) || '', overdue: disputeOverdue(i, t), mode: i.mode, slug: i.category }));
  const brief = morningLine({
    name: me.name,
    dueToday,
    overdue: overdue.length,
    countdown: countdowns[0],
    billsDue: money.flatMap((m) => m.snap.dueSoon),
    rising: money.flatMap((m) => m.snap.rising)[0],
    disputesLate: disputes.filter((d) => d.overdue).length,
    hour: Number(new Intl.DateTimeFormat('en-US', { hour: 'numeric', hourCycle: 'h23', timeZone: settings.timezone }).format(new Date())),
  });

  return {
    ownerName: me.name,
    assistantName: config.assistantName,
    storage: storageMode(),
    aiReady: !!config.anthropicKey,
    canWrite: await store.canWrite(),
    today: t,
    stats: {
      open: tasks.length,
      overdue: overdue.length,
      dueToday,
      dueWeek,
      inbox: inbox.length,
      onTrack: tasks.length ? Math.round(((tasks.length - overdue.length) / tasks.length) * 100) : 100,
    },
    modes: modeData,
    upcoming: upcoming.slice(0, 8),
    overdue: overdue.slice(0, 6),
    active: [...overdue, ...upcoming, ...undated].slice(0, 8),
    notes: notes.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6),
    inbox: inbox.slice(-4).reverse(),
    countdowns: countdowns.slice(0, 6),
    money,
    disputes,
    brief,
  };
}

/** One or two spoken sentences: the first thing K.I.N. says each day. */
export function morningLine(d: {
  name: string;
  dueToday: number;
  overdue: number;
  countdown?: { title: string; label: string };
  billsDue: { payee: string; amount: number; due: string }[];
  rising?: { payee: string; change: number };
  disputesLate: number;
  hour: number;
}) {
  const hello = d.hour < 12 ? 'Good morning' : d.hour < 17 ? 'Good afternoon' : 'Good evening';
  const parts: string[] = [];
  if (d.dueToday) parts.push(`${d.dueToday} thing${d.dueToday > 1 ? 's' : ''} due today`);
  if (d.overdue) parts.push(`${d.overdue} overdue`);
  if (d.billsDue.length) parts.push(`${d.billsDue.length} bill${d.billsDue.length > 1 ? 's' : ''} due this week (${usd(d.billsDue.reduce((s, b) => s + b.amount, 0))})`);
  if (d.disputesLate) parts.push(`${d.disputesLate} credit dispute${d.disputesLate > 1 ? 's' : ''} past the 30-day mark`);
  let line = `${hello}, ${d.name}. ` + (parts.length ? `You have ${joinAnd(parts)}.` : 'Nothing urgent today.');
  if (d.rising) line += ` Heads up: ${d.rising.payee} went up ${usd(d.rising.change)} from last month.`;
  if (d.countdown) line += ` ${d.countdown.title} is ${d.countdown.label}.`;
  return line;
}

function joinAnd(p: string[]) {
  return p.length < 2 ? p.join('') : `${p.slice(0, -1).join(', ')} and ${p[p.length - 1]}`;
}
