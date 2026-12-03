// Settings you can change inside the app (Settings page) without redeploying.
// Stored per workspace: in Supabase (cloud) or vault/settings.json (local).
// Anything not set falls back to the environment variable defaults in lib/config.ts.
import { config } from './config';

export interface AppSettings {
  model: string; // Claude model id
  webSearch: boolean; // allow K.I.N. to search the web (extra cost per search)
  ownerName: string; // what K.I.N. calls the owner (others are called by their own name)
  timezone: string; // used to turn "Friday" into a date
  messagesPerDay: number; // per person per 24 hours; protects the owner's Claude bill (0 = no limit)
  demoCode: string; // secret part of the shareable demo link ('' = link turned off)
  demoMessages: number; // K.I.N. messages each demo visitor gets (0 = K.I.N. answers offline in the demo)
}

export function withDefaults(s: Partial<AppSettings> | null | undefined): AppSettings {
  return {
    model: s?.model || config.model,
    webSearch: typeof s?.webSearch === 'boolean' ? s.webSearch : config.webSearch,
    ownerName: s?.ownerName || config.ownerName,
    timezone: s?.timezone || config.timezone,
    messagesPerDay: typeof s?.messagesPerDay === 'number' ? s.messagesPerDay : 200,
    demoCode: typeof s?.demoCode === 'string' ? s.demoCode : '',
    demoMessages: typeof s?.demoMessages === 'number' ? s.demoMessages : 15,
  };
}

export function cleanSettings(input: Record<string, unknown>): Partial<AppSettings> {
  const out: Partial<AppSettings> = {};
  if (typeof input.model === 'string' && /^claude-[a-z0-9.-]+$/.test(input.model)) out.model = input.model;
  if (typeof input.webSearch === 'boolean') out.webSearch = input.webSearch;
  if (typeof input.ownerName === 'string') out.ownerName = input.ownerName.trim().slice(0, 40);
  if (typeof input.messagesPerDay === 'number' && input.messagesPerDay >= 0) out.messagesPerDay = Math.min(10000, Math.round(input.messagesPerDay));
  if (typeof input.demoCode === 'string' && /^[A-Za-z0-9]{0,40}$/.test(input.demoCode)) out.demoCode = input.demoCode;
  if (typeof input.demoMessages === 'number' && input.demoMessages >= 0) out.demoMessages = Math.min(100, Math.round(input.demoMessages));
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
