'use client';

import { Chip } from '@/components/ui/chip';
import { cn } from '@/lib/cn';
import { FILTER_FIELD_CLASS, FILTER_GROUP_CLASS, FILTER_TITLE_CLASS } from '@/app/(public)/_components/facility-filter';
import { Button } from '@/components/ui/button';
import type { LoanFacets, LoanFilterCriteria } from '@/lib/loan/list';

const DIMENSIONS = [
  { key: 'usage', label: '자금용도' },
  { key: 'inst', label: '기관' },
  { key: 'target', label: '대상' },
] as const;

interface Props {
  facets: LoanFacets;
  criteria: LoanFilterCriteria;
  onChange: (next: LoanFilterCriteria) => void;
}

export function LoanFilterBar({ facets, criteria, onChange }: Props) {
  function set(patch: Partial<LoanFilterCriteria>) {
    onChange({ ...criteria, ...patch });
  }
  function reset() {
    onChange({ usage: null, inst: null, target: null, region: null, query: '', sort: criteria.sort });
  }

  const hasActive =
    !!criteria.usage || !!criteria.inst || !!criteria.target || !!criteria.region || criteria.query !== '';

  return (
    <div>
      <div className={FILTER_GROUP_CLASS}>
        <input
          type="search"
          placeholder="상품명 검색"
          value={criteria.query}
          onChange={(e) => set({ query: e.target.value })}
          className={cn(FILTER_FIELD_CLASS, 'placeholder:text-muted')}
        />
        {hasActive && (
          <Button variant="ghost" size="sm" onClick={reset} className="mt-2">
            초기화
          </Button>
        )}
      </div>

      {DIMENSIONS.map((dim) => {
        const selected = criteria[dim.key];
        return (
          <div key={dim.key} className={FILTER_GROUP_CLASS}>
            <h3 className={FILTER_TITLE_CLASS}>{dim.label}</h3>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <Chip active={!selected} onClick={() => set({ [dim.key]: null })}>
                전체
              </Chip>
              {facets[dim.key].map((c) => {
                const active = selected === c.slug;
                return (
                  <Chip
                    key={c.slug}
                    active={active}
                    onClick={() => set({ [dim.key]: active ? null : c.slug })}
                  >
                    {c.label}
                    <span className={cn('ml-1 font-medium tabular-nums', !active && 'text-muted')}>
                      {c.count}
                    </span>
                  </Chip>
                );
              })}
            </div>
          </div>
        );
      })}

      <div className={FILTER_GROUP_CLASS}>
        <h3 className={FILTER_TITLE_CLASS}>지역</h3>
        <select
          aria-label="지역"
          value={criteria.region ?? ''}
          onChange={(e) => set({ region: e.target.value || null })}
          className={cn(FILTER_FIELD_CLASS, 'mt-2 font-semibold')}
        >
          <option value="">전체</option>
          {facets.region.map((r) => (
            <option key={r.value} value={r.value}>
              {r.value} ({r.count})
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
