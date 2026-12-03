// Optional premium voice via ElevenLabs. If no key is set, the browser's
// built-in voice is used instead (the client checks GET first).
import { NextResponse } from 'next/server';
import { config, storageMode } from '@/lib/config';
import { supabaseServer } from '@/lib/supabase/server';
import { getStore } from '@/lib/store';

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
  const clipped = String(text || '').slice(0, 2500);
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${config.elevenLabsVoice}`, {
    method: 'POST',
    headers: { 'xi-api-key': config.elevenLabsKey, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
    body: JSON.stringify({ text: clipped, model_id: config.elevenLabsModel }),
  });
  if (!r.ok) return NextResponse.json({ error: 'Voice service error' }, { status: 502 });
  // Log characters so Settings can show voice usage (ElevenLabs bills per character / credit).
  try {
    const store = await getStore();
    await store.recordUsage({ at: new Date().toISOString(), kind: 'voice', model: config.elevenLabsModel, inputTokens: 0, outputTokens: 0, webSearches: 0, characters: clipped.length, costUsd: 0 });
  } catch {
    /* usage logging is best-effort */
  }
  return new Response(r.body, { headers: { 'Content-Type': 'audio/mpeg' } });
}
