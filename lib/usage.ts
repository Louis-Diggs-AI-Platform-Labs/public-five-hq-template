import type { UsageEntry, UsageSummary } from './store/types';

/** Adds up usage rows into the summary shown in Settings. */
export function summarize(rows: UsageEntry[], since: string): UsageSummary {
  const by = new Map<string, { model: string; messages: number; costUsd: number }>();
  const sum: UsageSummary = { since, messages: 0, inputTokens: 0, outputTokens: 0, webSearches: 0, voiceCharacters: 0, costUsd: 0, byModel: [] };
  for (const r of rows) {
    if (r.at < since) continue;
    sum.costUsd += Number(r.costUsd) || 0;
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
  return sum;
}

/** First day of the current month (UTC), ISO string. */
export function monthStart() {
  const d = new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)).toISOString();
}
