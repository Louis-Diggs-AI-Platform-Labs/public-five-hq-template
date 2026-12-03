// Server-only Supabase client with full access (secret / service-role key).
// Used ONLY for: first-run setup, and owner actions like adding a person.
// Every route that uses it checks permissions itself first. Never import this in browser code.
import { createClient } from '@supabase/supabase-js';
import { config } from '../config';

export function hasAdmin() {
  return !!(config.supabaseUrl && config.supabaseSecret);
}

export function supabaseAdmin() {
  if (!hasAdmin()) throw new Error('Server key missing: connect Supabase through Vercel (Storage tab) or add SUPABASE_SECRET_KEY.');
  return createClient(config.supabaseUrl, config.supabaseSecret, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
