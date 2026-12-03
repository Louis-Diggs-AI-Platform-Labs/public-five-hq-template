// Settings you can change in the app + this month's usage and estimated cost.
import { withStore } from '@/lib/api';
import { cleanSettings } from '@/lib/settings';
import { monthStart } from '@/lib/usage';

export async function GET() {
  return withStore(async (store) => {
    const me = await store.me();
    const settings = await store.getSettings();
    // The demo link's secret is only for the owner's eyes.
    return { settings: me.isOwner ? settings : { ...settings, demoCode: '' }, me, usage: await store.usageSummary(monthStart()) };
  });
}

export async function POST(req: Request) {
  const body = await req.json();
  return withStore(async (store) => {
    await store.saveSettings(cleanSettings(body));
    return { settings: await store.getSettings() };
  });
}
