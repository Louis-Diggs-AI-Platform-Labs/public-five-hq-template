import { NextResponse } from 'next/server';
import { getStore } from './store';
import type { Store } from './store/types';

/** Wraps an API handler: loads the store, turns errors into clean JSON. */
export async function withStore(fn: (store: Store) => Promise<unknown>) {
  let store: Store;
  try {
    store = await getStore();
  } catch {
    return NextResponse.json({ error: 'Please sign in.' }, { status: 401 });
  }
  try {
    const out = await fn(store);
    return NextResponse.json(out ?? { ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: (e as Error).message || 'Something went wrong' }, { status: 400 });
  }
}
