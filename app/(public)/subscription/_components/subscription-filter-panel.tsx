'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Chip } from '@/components/ui/chip';
import { Button } from '@/components/ui/button';
import { SUBSCRIPTION_CATEGORIES } from '@/lib/subscription';
import {
  FILTER_FIELD_CLASS,
  FILTER_GROUP_CLASS,
  FILTER_TITLE_CLASS,
} from '../../_components/facility-filter';

interface SidoItem {
  code: string;
  sido: string;
  fullName: string;
}

interface Props {
  sidoList: SidoItem[];
  params?: URLSearchParams;
  onParamsChange?: (next: URLSearchParams) => void;
  showSort?: boolean;
}

const STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: 'all', label: '전체' },
  { value: 'open', label: '접수중' },
  { value: 'upcoming', label: '예정' },
  { value: 'closed', label: '마감' },
];

export const SUBSCRIPTION_SORT_OPTIONS: ReadonlyArray<{ value: 'recent' | 'notice'; label: string }> = [
  { value: 'recent', label: '마감임박순' },
  { value: 'notice', label: '공고일순' },
];

export function SubscriptionFilterPanel({ sidoList, params: externalParams, onParamsChange, showSort = true }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const effective = externalParams ?? searchParams;

  const selectedCats = new Set((effective.get('category') ?? '').split(',').filter(Boolean));
  const sido = effective.get('sido') ?? '';
  const status = effective.get('status') ?? 'all';
  const sort = effective.get('sort') ?? 'recent';

  const hasActive = selectedCats.size > 0 || !!sido || status !== 'all' || sort !== 'recent';

  function update(updates: Record<string, string | null>) {
    const next = new URLSearchParams(effective.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (v === null || v === '') next.delete(k);
      else next.set(k, v);
    }
    next.delete('page');
    if (onParamsChange) onParamsChange(next);
    else router.push(`/subscription?${next.toString()}`);
  }

  function toggleCategory(slug: string) {
    const next = new Set(selectedCats);
    if (next.has(slug)) next.delete(slug);
    else next.add(slug);
    update({ category: next.size ? [...next].join(',') : null });
  }

  return (
    <div>
      <section className={FILTER_GROUP_CLASS}>
        <h3 className={FILTER_TITLE_CLASS}>지역</h3>
        <div className="mt-2">
          <select
            value={sido}
            onChange={(e) => update({ sido: e.target.value || null })}
            className={FILTER_FIELD_CLASS}
          >
            <option value="">시도 전체</option>
            {sidoList.map((s) => (
              <option key={s.code} value={s.sido}>
                {s.fullName}
              </option>
            ))}
          </select>
        </div>
      </section>

      <section className={FILTER_GROUP_CLASS}>
        <h3 className={FILTER_TITLE_CLASS}>청약 유형</h3>
        <div className="mt-2 flex flex-wrap gap-2">
          {SUBSCRIPTION_CATEGORIES.map((c) => (
            <Chip key={c.slug} active={selectedCats.has(c.slug)} onClick={() => toggleCategory(c.slug)}>
              {c.label}
            </Chip>
          ))}
        </div>
      </section>

      <section className={FILTER_GROUP_CLASS}>
        <h3 className={FILTER_TITLE_CLASS}>접수 상태</h3>
        <div className="mt-2 flex flex-wrap gap-2">
          {STATUS_OPTIONS.map((o) => (
            <Chip
              key={o.value}
              active={status === o.value}
              onClick={() => update({ status: o.value === 'all' ? null : o.value })}
            >
              {o.label}
            </Chip>
          ))}
        </div>
      </section>

      {showSort && (
        <section className={FILTER_GROUP_CLASS}>
          <h3 className={FILTER_TITLE_CLASS}>정렬</h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {SUBSCRIPTION_SORT_OPTIONS.map((o) => (
              <Chip key={o.value} active={sort === o.value} onClick={() => update({ sort: o.value })}>
                {o.label}
              </Chip>
            ))}
          </div>
        </section>
      )}

      {hasActive && !onParamsChange && (
        <div className="pt-1 pb-1">
          <Button variant="ghost" size="sm" onClick={() => router.push('/subscription')}>
            필터 초기화
          </Button>
        </div>
      )}
    </div>
  );
}
