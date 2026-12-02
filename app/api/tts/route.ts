// Optional premium voice via ElevenLabs. If no key is set, the browser's
// built-in voice is used instead (the client checks GET first).
import { NextResponse } from 'next/server';
import { config, storageMode } from '@/lib/config';
import { supabaseServer } from '@/lib/supabase/server';

export async function GET() {
  return NextResponse.json({ enabled: !!(config.elevenLabsKey && config.elevenLabsVoice) });
}

export async function POST(req: Request) {
  if (!config.elevenLabsKey || !config.elevenLabsVoice) {
    return NextResponse.json({ error: 'Premium voice not configured' }, { status: 404 });
  }
  if (storageMode() === 'cloud') {
    const { data } = await (await supabaseServer()).auth.getUser();
    if (!data.user) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 });
  }
  const { text } = await req.json();
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${config.elevenLabsVoice}`, {
    method: 'POST',
    headers: { 'xi-api-key': config.elevenLabsKey, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
    body: JSON.stringify({ text: String(text || '').slice(0, 2500), model_id: 'eleven_turbo_v2_5' }),
  });
  if (!r.ok) return NextResponse.json({ error: 'Voice service error' }, { status: 502 });
  return new Response(r.body, { headers: { 'Content-Type': 'audio/mpeg' } });
}
