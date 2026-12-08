'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Search } from 'lucide-react';
import type { PopularRegion } from '@/lib/region';

interface Result {
  properties: Array<{ id: string; name: string; region: string; type: string }>;
  regions: Array<{ code: string; fullName: string }>;
}


export function HeroSearch({ popularRegions }: { popularRegions: PopularRegion[] }) {
  const router = useRouter();
  const [q, setQ] = useState('');
  const [results, setResults] = useState<Result | null>(null);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (q.trim().length < 2) { setResults(null); return; }
    const t = setTimeout(async () => {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
      if (res.ok) setResults(await res.json());
    }, 300);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    function close(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  function submit() {
    const term = q.trim();
    if (term) router.push(`/list?q=${encodeURIComponent(term)}`);
  }

  return (
    <div ref={ref} className="relative">
      <div className="flex h-[52px] overflow-hidden rounded-field border-2 border-brand bg-surface focus-within:ring-2 focus-within:ring-brand-soft md:h-14">
        <input
          value={q}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => { if (e.key === 'Enter') submit(); }}
          placeholder="단지명·지역명으로 검색"
          className="min-w-0 flex-1 bg-transparent px-3 text-base text-ink outline-none placeholder:text-muted md:px-4"
        />
        <button
          type="button"
          onClick={submit}
          className="flex shrink-0 items-center gap-1.5 bg-brand px-4 font-bold text-white hover:bg-brand-strong md:px-6"
        >
          <Search size={18} aria-hidden />
          검색
        </button>
      </div>

      {open && results && (results.properties.length > 0 || results.regions.length > 0) && (
        <div className="absolute left-0 right-0 z-40 mt-2 rounded-card border border-line bg-surface p-2 shadow-overlay">
          {results.properties.length > 0 && (
            <>
              <p className="px-3 py-1 text-xs font-bold text-[var(--color-muted)]">단지</p>
              {results.properties.map((p) => (
                <Link key={p.id} href={`/list?q=${encodeURIComponent(p.name)}`} className="block rounded-lg px-3 py-2 hover:bg-[var(--color-soft)]" onClick={() => setOpen(false)}>
                  <p className="text-sm font-semibold">{p.name}</p>
                  <p className="text-xs text-[var(--color-muted)]">{p.region}</p>
                </Link>
              ))}
            </>
          )}
          {results.regions.length > 0 && (
            <>
              <p className="mt-2 px-3 py-1 text-xs font-bold text-[var(--color-muted)]">지역</p>
              {results.regions.map((r) => (
                <Link key={r.code} href={`/list?region=${r.code.slice(0, 5)}`} className="block rounded-lg px-3 py-2 hover:bg-[var(--color-soft)]" onClick={() => setOpen(false)}>
                  <p className="text-sm">{r.fullName}</p>
                </Link>
              ))}
            </>
          )}
        </div>
      )}

      {popularRegions.length > 0 && (
        <div className="mt-3.5 flex flex-wrap items-center gap-1.5 md:mt-[18px]">
          <span className="w-full text-[13px] font-medium text-muted md:mr-1.5 md:w-auto">인기 지역</span>
          {popularRegions.map((r) => (
            <Link key={r.sigunguCode} href={`/list?sido=${encodeURIComponent(r.sido)}&region=${encodeURIComponent(r.sigunguCode)}`} className="rounded-chip bg-fill px-[11px] py-1.5 text-sm font-semibold text-ink-sub hover:text-ink">
              # {r.sigungu}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
