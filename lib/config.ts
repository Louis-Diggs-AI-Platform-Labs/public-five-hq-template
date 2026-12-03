// Central place for every setting. Everything comes from environment variables,
// so the same code is both your personal system and the public template.
// Most of these can ALSO be changed inside the app (Settings) without redeploying —
// see lib/settings.ts. Environment variables are the defaults.

export const MODES = ['personal', 'business'] as const;
export type Mode = (typeof MODES)[number];

export function isMode(v: string): v is Mode {
  return (MODES as readonly string[]).includes(v);
}

export const config = {
  ownerName: process.env.NEXT_PUBLIC_OWNER_NAME || 'Friend',
  assistantName: process.env.NEXT_PUBLIC_ASSISTANT_NAME || 'K.I.N.',
  timezone: process.env.FIVE_TIMEZONE || 'America/New_York',
  anthropicKey: process.env.ANTHROPIC_API_KEY || '',
  // Cheapest model by default; switch in Settings → K.I.N.'s brain.
  model: process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5',
  // Off by default because each search has its own cost. Turn on in Settings.
  webSearch: (process.env.ASSISTANT_WEB_SEARCH ?? 'false') === 'true',
  // Supabase: accepts both the names Vercel's Supabase integration creates and the classic ones.
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
  // Server-only secrets (never sent to the browser). Added automatically by the Vercel ↔ Supabase integration.
  supabaseSecret: process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  databaseUrl: process.env.POSTGRES_URL_NON_POOLING || process.env.POSTGRES_URL || process.env.DATABASE_URL || '',
  elevenLabsKey: process.env.ELEVENLABS_API_KEY || '',
  elevenLabsVoice: process.env.ELEVENLABS_VOICE_ID || '',
  elevenLabsModel: process.env.ELEVENLABS_MODEL || 'eleven_flash_v2_5',
  demoAccessCode: process.env.DEMO_ACCESS_CODE || '',
  // Optional email (Resend). Without your own domain, Resend only delivers to your Resend account email.
  resendKey: process.env.RESEND_API_KEY || '',
  emailFrom: process.env.EMAIL_FROM || '',
  emailTo: process.env.EMAIL_TO || '',
  cronSecret: process.env.CRON_SECRET || '',
  setupCode: process.env.SETUP_CODE || '',
};

/** Public Supabase settings for browser code (inlined at build time). */
export const publicSupabase = {
  url: process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  key: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
};

/** "cloud" = Supabase (logins + sharing). "local" = markdown files in vault/. */
export function storageMode(): 'cloud' | 'local' {
  return config.supabaseUrl && config.supabaseAnonKey ? 'cloud' : 'local';
}

/** True on Vercel without a database: data lives in temporary storage and resets. */
export function isEphemeralDemo() {
  return storageMode() === 'local' && !!process.env.VERCEL;
}

export function modeLabel(m: Mode) {
  return m === 'personal' ? 'Personal' : 'Business';
}

/** Today's date (YYYY-MM-DD) in a time zone (defaults to FIVE_TIMEZONE). */
export function today(tz?: string): string {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: tz || config.timezone }).format(new Date());
  } catch {
    return new Intl.DateTimeFormat('en-CA', { timeZone: config.timezone }).format(new Date());
  }
}
