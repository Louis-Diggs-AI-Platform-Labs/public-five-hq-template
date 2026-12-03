import CommandCenter from '@/components/CommandCenter';
import { loadDashboard } from '@/lib/dashboard';
import { requireStore } from '@/lib/store';

export default async function Home() {
  const store = await requireStore();
  const data = await loadDashboard(store);
  return <CommandCenter data={data} />;
}
