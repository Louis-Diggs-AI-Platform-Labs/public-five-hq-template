// "Email me": send a K.I.N. reply (or any short text) to your own inbox.
import { NextResponse } from 'next/server';
import { recipientFor, sendEmail } from '@/lib/email';
import { getStore } from '@/lib/store';

export async function GET() {
  try {
    const me = await (await getStore()).me();
    return NextResponse.json({ enabled: !!recipientFor(me) });
  } catch {
    return NextResponse.json({ enabled: false });
  }
}

export async function POST(req: Request) {
  try {
    const me = await (await getStore()).me();
    const to = recipientFor(me);
    if (!to) throw new Error('Email isn’t set up for your login. See Docs → Email & alerts.');
    const b = await req.json();
    const text = String(b.text || '').slice(0, 20000);
    if (!text.trim()) throw new Error('Nothing to send.');
    await sendEmail(to, String(b.subject || 'From K.I.N.'), text + '\n\n— Sent from your F.I.V.E. HQ');
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
