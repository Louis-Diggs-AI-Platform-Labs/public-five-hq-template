import { storageMode } from '../config';
import { fileStore } from './file';
import { supabaseStore } from './supabase';
import type { Store } from './types';

/** Returns the right backend: local markdown files, or Supabase when configured. */
export async function getStore(): Promise<Store> {
  return storageMode() === 'cloud' ? supabaseStore() : fileStore();
}

export type * from './types';
