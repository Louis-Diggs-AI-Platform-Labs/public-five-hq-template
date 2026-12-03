import { storageMode } from '../config';
import { fileStore } from './file';
import { supabaseStore } from './supabase';
import type { Store } from './types';

/** Returns the right backend: local markdown files, or Supabase when configured. */
export async function getStore(): Promise<Store> {
  return storageMode() === 'cloud' ? supabaseStore() : fileStore();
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
