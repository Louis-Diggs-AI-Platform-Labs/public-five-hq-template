import { NextResponse } from 'next/server';
import { getStore } from '@/lib/store';
import { applyUndo, cleanUndo } from '@/lib/undo';

export async function POST(req: Request) {
  try {
    const ops = cleanUndo((await req.json()).ops);
    if (!ops.length) throw new Error('Nothing to undo.');
    const n = await applyUndo(await getStore(), ops);
    return NextResponse.json({ ok: true, undone: n });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
