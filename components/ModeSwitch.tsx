'use client';
// Top navigation tabs: Command Center · Personal · Business. The active tab comes from the URL.
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import InfoTip from './InfoTip';

export default function ModeSwitch({ modes }: { modes: string[] }) {
  const path = usePathname();
  const current = path.split('/')[1] || 'home';
  const tabs = [{ id: 'home', href: '/', label: 'Command Center' }, ...modes.map((m) => ({ id: m, href: `/${m}`, label: m === 'personal' ? 'Personal' : 'Business' }))];
  return (
    <nav className="tabs" aria-label="Main">
      {tabs.map((t) => (
        <Link key={t.id} href={t.href} className={`tab tab-${t.id} ${current === t.id ? 'active' : ''}`} aria-current={current === t.id ? 'page' : undefined}>
          {t.label}
        </Link>
      ))}
      <InfoTip id="mode" />
    </nav>
  );
}
