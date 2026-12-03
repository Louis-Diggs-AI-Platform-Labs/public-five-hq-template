// Start over (owner only). See lib/reset.ts for exactly what is cleared and what is kept.
import { NextResponse } from 'next/server';
import { RESET_CONFIRM } from '@/lib/reset';
import { getStore } from '@/lib/store';

export async function POST(req: Request) {
  try {
    const store = await getStore();
    const me = await store.me();
    if (!me.isOwner || me.demo) throw new Error('Only the owner can start over.');
    const b = await req.json();
    if (String(b.confirm || '').trim().toUpperCase() !== RESET_CONFIRM) throw new Error(`Type ${RESET_CONFIRM} to confirm.`);
    await store.resetAll(b.areas === 'starter' ? 'starter' : 'keep');
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
