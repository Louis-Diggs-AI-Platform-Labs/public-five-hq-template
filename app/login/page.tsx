import { redirect } from 'next/navigation';
import LoginForm from '@/components/LoginForm';
import { storageMode } from '@/lib/config';
import { setupStatus } from '@/lib/setup';

export const dynamic = 'force-dynamic';

export default async function Login({ searchParams }: { searchParams: Promise<{ noaccess?: string }> }) {
  if (storageMode() === 'cloud') {
    // A brand-new deploy has no owner yet: send people to setup instead of a sign-in they can't use.
    const s = await setupStatus().catch(() => null);
    if (s && s.canAdmin && (!s.schemaReady || !s.hasOwner)) redirect('/setup');
  }
  return <LoginForm noAccess={!!(await searchParams).noaccess} />;
}
