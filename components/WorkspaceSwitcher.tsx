'use client';
import { useRouter } from 'next/navigation';
import type { Workspace } from '@/lib/store/types';

export default function WorkspaceSwitcher({ workspaces, currentId }: { workspaces: Workspace[]; currentId: string }) {
  const router = useRouter();
  return (
    <select
      value={currentId}
      onChange={async (e) => {
        await fetch('/api/workspace', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: e.target.value }) });
        router.push('/');
        router.refresh();
      }}
      aria-label="Workspace"
    >
      {workspaces.map((w) => (
        <option key={w.id} value={w.id}>
          {w.name} {w.role === 'owner' ? '(yours)' : `(shared · ${w.modes.join(' + ')})`}
        </option>
      ))}
    </select>
  );
}
