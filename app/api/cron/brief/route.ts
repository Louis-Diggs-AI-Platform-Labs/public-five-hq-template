// Daily brief email: overdue, due today, this week, inbox. No AI involved, so it costs nothing.
// Runs once a day from vercel.json (Vercel Hobby: once per day, within the scheduled hour, UTC).
// Needs RESEND_API_KEY, EMAIL_TO and CRON_SECRET. Without them it does nothing.
import { NextResponse } from 'next/server';
import { config, storageMode, today } from '@/lib/config';
import { emailConfigured, sendEmail } from '@/lib/email';
import { withDefaults } from '@/lib/settings';
import { fileStore } from '@/lib/store/file';
import { hasAdmin, supabaseAdmin } from '@/lib/supabase/admin';
import { countdownLabel, disputeOverdue, moneySnapshot, usd, type Item } from '@/lib/items';

interface T {
  text: string;
  due: string | null;
  where: string;
}

async function collect(): Promise<{ tasks: T[]; inbox: number; tz: string; items: Item[] } | null> {
  if (storageMode() === 'local') {
    const store = fileStore();
    const tasks: T[] = [];
    for (const c of await store.listCategories()) {
      const full = await store.getCategory(c.mode, c.slug);
      full?.tasks.filter((t) => !t.done).forEach((t) => tasks.push({ text: t.text, due: t.due || null, where: c.title }));
    }
    return { tasks, inbox: (await store.readInbox()).length, tz: (await store.getSettings()).timezone, items: await store.listItems() };
  }
  if (!hasAdmin()) return null;
  const sb = supabaseAdmin();
  const { data: ws } = await sb.from('workspaces').select('id, settings').order('created_at').limit(1).maybeSingle();
  if (!ws) return null;
  const [{ data: cats }, { data: tasks }, { count }, itemsRes] = await Promise.all([
    sb.from('categories').select('id, title').eq('workspace_id', ws.id),
    sb.from('tasks').select('text, due, category_id').eq('workspace_id', ws.id).eq('done', false),
    sb.from('inbox').select('id', { count: 'exact', head: true }).eq('workspace_id', ws.id),
    sb.from('items').select('*').eq('workspace_id', ws.id),
  ]);
  const items: Item[] = (itemsRes.error ? [] : itemsRes.data || []).map((r) => ({ ...r, amount: r.amount === null ? null : Number(r.amount), data: r.data || {}, createdAt: r.created_at }));
  const title = new Map((cats || []).map((c) => [c.id, c.title]));
  return {
    tasks: (tasks || []).map((t) => ({ text: t.text, due: t.due, where: title.get(t.category_id) || '' })),
    inbox: count || 0,
    tz: withDefaults(ws.settings).timezone,
    items,
  };
}

export async function GET(req: Request) {
  if (!config.cronSecret || req.headers.get('authorization') !== `Bearer ${config.cronSecret}`) {
    return NextResponse.json({ skipped: 'not authorized or CRON_SECRET not set' }, { status: 401 });
  }
  if (!emailConfigured() || !config.emailTo) return NextResponse.json({ skipped: 'email not configured' });
  const data = await collect();
  if (!data) return NextResponse.json({ skipped: 'no data' });
  const t = today(data.tz);
  const week = new Date(Date.parse(t) + 7 * 864e5).toISOString().slice(0, 10);
  const line = (x: T) => `• ${x.text}${x.due ? ` (${x.due})` : ''} — ${x.where}`;
  const overdue = data.tasks.filter((x) => x.due && x.due < t);
  const dueToday = data.tasks.filter((x) => x.due === t);
  const thisWeek = data.tasks.filter((x) => x.due && x.due > t && x.due <= week).sort((a, b) => a.due!.localeCompare(b.due!));
  const lateDisputes = data.items.filter((i) => i.kind === 'dispute' && disputeOverdue(i, t));
  const soonCountdowns = data.items.filter((i) => i.kind === 'countdown' && i.date && i.date >= t && i.date <= week);
  const money = (['personal', 'business'] as const).map((m) => moneySnapshot(data.items.filter((i) => i.kind === 'bill' && i.mode === m), t));
  const billsDue = money.flatMap((s) => s.dueSoon);
  const rising = money.flatMap((s) => s.rising);
  if (!overdue.length && !dueToday.length && !thisWeek.length && !data.inbox && !lateDisputes.length && !billsDue.length && !soonCountdowns.length) return NextResponse.json({ skipped: 'nothing to report' });
  const parts = [
    overdue.length && `OVERDUE (${overdue.length})\n${overdue.map(line).join('\n')}`,
    dueToday.length && `TODAY (${dueToday.length})\n${dueToday.map(line).join('\n')}`,
    thisWeek.length && `THIS WEEK (${thisWeek.length})\n${thisWeek.map(line).join('\n')}`,
    billsDue.length && `BILLS DUE THIS WEEK\n${billsDue.map((b) => `• ${b.payee} ${usd(b.amount)} (${b.due})`).join('\n')}`,
    rising.length && `BILLS THAT WENT UP\n${rising.map((r) => `• ${r.payee}: ${usd(r.amount)}, up ${usd(r.change)} from last month`).join('\n')}`,
    lateDisputes.length && `CREDIT DISPUTES PAST 30 DAYS\n${lateDisputes.map((d) => `• ${d.title} (${String(d.data.bureau || '')}, sent ${d.date})`).join('\n')}`,
    soonCountdowns.length && `COMING UP\n${soonCountdowns.map((c) => `• ${c.title} ${countdownLabel(c.date!, t)}`).join('\n')}`,
    data.inbox && `INBOX: ${data.inbox} item${data.inbox > 1 ? 's' : ''} to sort`,
  ].filter(Boolean);
  await sendEmail(config.emailTo, `Your F.I.V.E. HQ brief — ${t}`, parts.join('\n\n') + '\n\nOpen your Command Center to act on these.');
  return NextResponse.json({ ok: true });
}
