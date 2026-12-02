import CommandCenter from '@/components/CommandCenter';
import { loadDashboard } from '@/lib/dashboard';
import { getStore } from '@/lib/store';
import { redirect } from 'next/navigation';

export default async function Home() {
  let store;
  try {
    store = await getStore();
  } catch {
    redirect('/login');
  }
  const data = await loadDashboard(store);
  return <CommandCenter data={data} />;
}
