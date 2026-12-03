import { cookies } from 'next/headers';
import { storageMode } from '../config';
import { DEMO_COOKIE, DEMO_DAILY_TOTAL, demoIdFrom, demoMessagesToday, demoRoot } from '../demo';
import { withDefaults, type AppSettings } from '../settings';
import { hasAdmin, supabaseAdmin } from '../supabase/admin';
import { fileStore } from './file';
import { supabaseStore } from './supabase';
import type { Store } from './types';

/** The demo visitor id, if this browser is in demo mode. */
export async function demoId(): Promise<string | null> {
  try {
    return demoIdFrom((await cookies()).get(DEMO_COOKIE)?.value);
  } catch {
    return null; // not in a request (e.g. build)
  }
}

/**
 * Returns the right backend: a demo copy of the sample data (demo mode),
 * local markdown files, or Supabase when configured.
 * In demo mode your real data is never touched.
 */
export async function getStore(): Promise<Store> {
  const demo = await demoId();
  if (demo) {
    const owner = await ownerSettings();
    return fileStore({
      root: await demoRoot(demo),
      demo: { name: 'Guest', messageCap: owner.demoMessages, dailyTotal: DEMO_DAILY_TOTAL, usedByAllDemos: demoMessagesToday },
    });
  }
  return storageMode() === 'cloud' ? supabaseStore() : fileStore();
}

/** The owner's settings, without a signed-in user (used for demo links). */
export async function ownerSettings(): Promise<AppSettings> {
  if (storageMode() === 'cloud') {
    if (!hasAdmin()) return withDefaults({});
    const { data } = await supabaseAdmin().from('workspaces').select('settings').order('created_at').limit(1).maybeSingle();
    return withDefaults(data?.settings);
  }
  return fileStore().getSettings();
}

export type * from './types';

/** For pages: get the store, or send the visitor to sign-in (or a "no access yet" notice). */
export async function requireStore(): Promise<Store> {
  const { redirect } = await import('next/navigation');
  try {
    return await getStore();
  } catch (e) {
    return redirect((e as Error).message === 'NO_ACCESS' ? '/login?noaccess=1' : '/login');
  }
}
