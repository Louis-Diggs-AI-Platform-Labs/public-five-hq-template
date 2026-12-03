// Open an attachment. Access is checked against the signed-in person's permissions;
// cloud files are served through a link that expires after 60 seconds.
import { NextResponse } from 'next/server';
import { getStore } from '@/lib/store';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  let store;
  try {
    store = await getStore();
  } catch {
    return NextResponse.json({ error: 'Please sign in.' }, { status: 401 });
  }
  const file = await store.openAttachment((await params).id);
  if (!file) return NextResponse.json({ error: 'File not found or no access.' }, { status: 404 });
  if (file.url) return NextResponse.redirect(file.url);
  return new NextResponse(new Uint8Array(file.bytes!), {
    headers: {
      'Content-Type': file.mime,
      'Content-Disposition': `inline; filename="${encodeURIComponent(file.name)}"`,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, no-store',
    },
  });
}
