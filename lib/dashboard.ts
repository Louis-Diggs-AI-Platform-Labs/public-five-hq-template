// Gathers everything the Command Center shows, in one pass over the store.
import { config, modeLabel, storageMode, today, type Mode } from './config';
import type { Store } from './store/types';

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
  };
}
