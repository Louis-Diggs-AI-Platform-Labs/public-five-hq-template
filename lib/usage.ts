import type { UsageEntry, UsageSummary } from './store/types';

/** Adds up usage rows into the summary shown in Settings. */
export function summarize(rows: UsageEntry[], since: string): UsageSummary {
  const by = new Map<string, { model: string; messages: number; costUsd: number }>();
  const byMode = new Map<string, { mode: UsageSummary['byMode'][number]['mode']; messages: number; costUsd: number }>();
  const sum: UsageSummary = { since, messages: 0, inputTokens: 0, outputTokens: 0, webSearches: 0, voiceCharacters: 0, costUsd: 0, byModel: [], byMode: [] };
  for (const r of rows) {
    if (r.at < since) continue;
    sum.costUsd += Number(r.costUsd) || 0;
    const mk = r.mode || 'general';
    const bm = byMode.get(mk) || { mode: mk, messages: 0, costUsd: 0 };
    bm.costUsd += Number(r.costUsd) || 0;
    if (r.kind !== 'voice') bm.messages++;
    byMode.set(mk, bm);
    if (r.kind === 'voice') {
      sum.voiceCharacters += r.characters || 0;
      continue;
    }
    sum.messages++;
    sum.inputTokens += r.inputTokens || 0;
    sum.outputTokens += r.outputTokens || 0;
    sum.webSearches += r.webSearches || 0;
    const k = r.model || 'unknown';
    const b = by.get(k) || { model: k, messages: 0, costUsd: 0 };
    b.messages++;
    b.costUsd += Number(r.costUsd) || 0;
    by.set(k, b);
  }
  sum.byModel = [...by.values()].sort((a, b) => b.costUsd - a.costUsd);
  const order = { personal: 0, business: 1, general: 2 } as const;
  sum.byMode = [...byMode.values()].sort((a, b) => order[a.mode] - order[b.mode]);
  return sum;
}

/** First day of the current month (UTC), ISO string. */
export function monthStart() {
  const d = new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)).toISOString();
}
