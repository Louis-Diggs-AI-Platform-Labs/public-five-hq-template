import { NextResponse } from 'next/server';
import { getStore } from '@/lib/store';

export async function GET(req: Request) {
  try {
    const q = new URL(req.url).searchParams.get('q') || '';
    return NextResponse.json({ hits: await (await getStore()).search(q.slice(0, 80)) });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
