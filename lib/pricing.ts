// What K.I.N.'s brain costs. Published list prices, USD per 1 million tokens.
// SOURCE OF TRUTH: https://platform.claude.com/docs/en/about-claude/pricing — prices change;
// update this table and PRICES_CHECKED when they do. The app labels every figure as an estimate.

export const PRICES_CHECKED = '2026-12-03';
export const PRICING_URL = 'https://platform.claude.com/docs/en/about-claude/pricing';
export const WEB_SEARCH_PER_1K = 10; // USD per 1,000 web searches, plus normal token costs

export interface ModelPrice {
  id: string;
  label: string;
  blurb: string;
  input: number; // USD per 1M input tokens
  output: number; // USD per 1M output tokens
  longInput?: number; // when a single prompt is over longThreshold tokens
  longOutput?: number;
  longThreshold?: number;
}

export const MODELS: ModelPrice[] = [
  {
    id: 'claude-haiku-5-5',
    label: 'Haiku 5.5 — lowest cost',
    blurb: 'Fast and inexpensive. Great for everyday filing, reminders and quick answers.',
    input: 0.1,
    output: 0.5,
    longInput: 0.5,
    longOutput: 2.5,
    longThreshold: 100_000,
  },
  {
    id: 'claude-sonnet-5-5',
    label: 'Sonnet 5.5 — balanced',
    blurb: 'Better at planning, long explanations and tricky questions. About 20× Haiku’s price.',
    input: 2,
    output: 10,
  },
  {
    id: 'claude-opus-5-5',
    label: 'Opus 5.5 — most capable',
    blurb: 'Deepest reasoning. About 40× Haiku’s price; rarely needed for a personal assistant.',
    input: 4,
    output: 20,
  },
];

export function modelPrice(id: string): ModelPrice | undefined {
  return MODELS.find((m) => m.id === id);
}

/** Estimated USD cost of one API call. Unknown models return null (shown as "not priced"). */
export function estimateCost(model: string, inputTokens: number, outputTokens: number, webSearches = 0): number | null {
  const p = modelPrice(model);
  if (!p) return null;
  const long = p.longThreshold && inputTokens > p.longThreshold;
  const inRate = long && p.longInput ? p.longInput : p.input;
  const outRate = long && p.longOutput ? p.longOutput : p.output;
  return (inputTokens * inRate + outputTokens * outRate) / 1_000_000 + (webSearches * WEB_SEARCH_PER_1K) / 1000;
}

export function formatUsd(v: number | null | undefined) {
  if (v == null) return 'not priced';
  if (v === 0) return '$0.00';
  if (v < 0.01) return '$' + Number(v.toPrecision(2)).toFixed(Math.min(8, Math.max(4, 2 - Math.floor(Math.log10(v))))).replace(/0+$/, '');
  return '$' + v.toFixed(v < 1 ? 3 : 2);
}

/** "$0.10" style price for the per-million-token tables. */
export function formatRate(v: number) {
  return '$' + v.toFixed(2);
}
