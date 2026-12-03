// Family board: a big, read-only screen for a kitchen tablet or TV.
// Personal side only. Nothing here can be edited, so it's safe to leave on.
import FamilyBoard from '@/components/FamilyBoard';
import { countdownLabel } from '@/lib/items';
import { today } from '@/lib/config';
import { requireStore } from '@/lib/store';

export const metadata = { title: 'Family board · F.I.V.E. HQ' };
const addDays = (d: string, n: number) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);

export default async function BoardPage() {
  const store = await requireStore();
  const settings = await store.getSettings();
  const t = today(settings.timezone);
  const week = addDays(t, 7);
  const personal = (await store.allowedModes()).includes('personal');
  const tasks: { text: string; due: string; where: string }[] = [];
  if (personal) {
    for (const c of await store.listCategories('personal')) {
      const full = await store.getCategory('personal', c.slug);
      full?.tasks.filter((x) => !x.done && x.due && x.due <= week).forEach((x) => tasks.push({ text: x.text, due: x.due!, where: c.title }));
    }
  }
  tasks.sort((a, b) => a.due.localeCompare(b.due));
  const items = personal ? await store.listItems({ mode: 'personal' }).catch(() => []) : [];
  const countdowns = items
    .filter((i) => i.kind === 'countdown' && i.date && i.date >= t)
    .slice(0, 4)
    .map((i) => ({ title: i.title, days: Math.round((Date.parse(i.date!) - Date.parse(t)) / 864e5), label: countdownLabel(i.date!, t) }));
  const steps = items.filter((i) => i.kind === 'step');
  const checklists = [...new Set(steps.map((s) => s.category || ''))].map((cat) => {
    const s = steps.filter((x) => (x.category || '') === cat);
    const done = s.filter((x) => x.status === 'done').length;
    return { cat, done, total: s.length, next: s.sort((a, b) => Number(a.data.order ?? 0) - Number(b.data.order ?? 0)).find((x) => x.status !== 'done')?.title || '' };
  });

  return (
    <FamilyBoard
      today={t}
      personal={personal}
      overdue={tasks.filter((x) => x.due < t)}
      todayTasks={tasks.filter((x) => x.due === t)}
      soon={tasks.filter((x) => x.due > t)}
      countdowns={countdowns}
      checklists={checklists}
    />
  );
}
