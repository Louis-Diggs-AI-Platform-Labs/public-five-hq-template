'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function SearchBox({ initial }: { initial: string }) {
  const router = useRouter();
  const [q, setQ] = useState(initial);
  return (
    <form
      className="search-box"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        router.push(`/search?q=${encodeURIComponent(q.trim())}`);
      }}
    >
      <input autoFocus type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search tasks, notes, files, bills, chats…" aria-label="Search" />
      <button className="btn primary">Search</button>
    </form>
  );
}
