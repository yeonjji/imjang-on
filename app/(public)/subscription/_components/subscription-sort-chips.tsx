'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Chip } from '@/components/ui/chip';
import { SUBSCRIPTION_SORT_OPTIONS } from './subscription-filter-panel';

export function SubscriptionSortChips({ sort }: { sort: 'recent' | 'notice' }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  function select(value: 'recent' | 'notice') {
    const next = new URLSearchParams(searchParams.toString());
    next.set('sort', value);
    next.delete('page');
    router.push(`/subscription?${next.toString()}`);
  }

  return (
    <div className="hidden flex-wrap justify-end gap-1 md:flex">
      {SUBSCRIPTION_SORT_OPTIONS.map((o) => (
        <Chip
          key={o.value}
          active={sort === o.value}
          onClick={() => select(o.value)}
          className={sort === o.value ? undefined : 'bg-surface ring-1 ring-inset ring-line'}
        >
          {o.label}
        </Chip>
      ))}
    </div>
  );
}
