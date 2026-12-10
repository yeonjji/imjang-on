'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Chip } from '@/components/ui/chip';
import type { SortOption } from '@/lib/property';

export const SORT_OPTIONS: ReadonlyArray<{ key: SortOption; label: string }> = [
  { key: 'recent', label: '최신거래순' },
  { key: 'volume', label: '거래많은순' },
  { key: 'price_desc', label: '가격 높은순' },
  { key: 'price_asc', label: '가격 낮은순' },
];

export function ListSortChips({ sort }: { sort: SortOption }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  function select(key: SortOption) {
    const next = new URLSearchParams(searchParams.toString());
    next.set('sort', key);
    next.delete('page');
    router.push(`/list?${next.toString()}`);
  }

  return (
    <div className="hidden flex-wrap justify-end gap-1 md:flex">
      {SORT_OPTIONS.map((o) => (
        <Chip
          key={o.key}
          active={sort === o.key}
          onClick={() => select(o.key)}
          className={sort === o.key ? undefined : 'bg-surface ring-1 ring-inset ring-line'}
        >
          {o.label}
        </Chip>
      ))}
    </div>
  );
}
