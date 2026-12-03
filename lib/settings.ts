// Settings you can change inside the app (Settings page) without redeploying.
// Stored per workspace: in Supabase (cloud) or vault/settings.json (local).
// Anything not set falls back to the environment variable defaults in lib/config.ts.
import { config } from './config';

export interface AppSettings {
  model: string; // Claude model id
  webSearch: boolean; // allow K.I.N. to search the web (extra cost per search)
  ownerName: string; // what K.I.N. calls the owner (others are called by their own name)
  timezone: string; // used to turn "Friday" into a date
}

export function withDefaults(s: Partial<AppSettings> | null | undefined): AppSettings {
  return {
    model: s?.model || config.model,
    webSearch: typeof s?.webSearch === 'boolean' ? s.webSearch : config.webSearch,
    ownerName: s?.ownerName || config.ownerName,
    timezone: s?.timezone || config.timezone,
  };
}

export function cleanSettings(input: Record<string, unknown>): Partial<AppSettings> {
  const out: Partial<AppSettings> = {};
  if (typeof input.model === 'string' && /^claude-[a-z0-9.-]+$/.test(input.model)) out.model = input.model;
  if (typeof input.webSearch === 'boolean') out.webSearch = input.webSearch;
  if (typeof input.ownerName === 'string') out.ownerName = input.ownerName.trim().slice(0, 40);
  if (typeof input.timezone === 'string') {
    try {
      new Intl.DateTimeFormat('en-US', { timeZone: input.timezone });
      out.timezone = input.timezone;
    } catch {
      /* ignore invalid zone */
    }
  }
  return out;
}
