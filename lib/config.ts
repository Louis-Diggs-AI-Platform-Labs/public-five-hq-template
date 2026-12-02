// Central place for every setting. Everything comes from environment variables,
// so the same code is both your personal system and the public template.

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
  model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5',
  webSearch: (process.env.ASSISTANT_WEB_SEARCH ?? 'true') !== 'false',
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
  elevenLabsKey: process.env.ELEVENLABS_API_KEY || '',
  elevenLabsVoice: process.env.ELEVENLABS_VOICE_ID || '',
  demoAccessCode: process.env.DEMO_ACCESS_CODE || '',
};

/** "cloud" = Supabase (logins + sharing). "local" = markdown files in vault/. */
export function storageMode(): 'cloud' | 'local' {
  return config.supabaseUrl && config.supabaseAnonKey ? 'cloud' : 'local';
}

export function modeLabel(m: Mode) {
  return m === 'personal' ? 'Personal' : 'Business';
}

/** Today's date (YYYY-MM-DD) in the configured timezone. */
export function today(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: config.timezone }).format(new Date());
}
