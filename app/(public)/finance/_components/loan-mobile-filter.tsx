'use client';

import { useState } from 'react';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import type { LoanFacets, LoanFilterCriteria } from '@/lib/loan/list';
import { MOBILE_FILTER_BAR_CLASS, MobileFilterButton } from '@/app/(public)/_components/facility-filter';
import { LoanFilterBar } from './loan-filter-bar';

// 정렬은 필터 개수에서 제외한다(정렬 select가 목록 머리에 따로 있음).
export function loanActiveCount(c: LoanFilterCriteria): number {
  return [c.usage, c.inst, c.target, c.region].filter(Boolean).length + (c.query !== '' ? 1 : 0);
}

export function LoanMobileFilter({
  facets,
  criteria,
  onChange,
}: {
  facets: LoanFacets;
  criteria: LoanFilterCriteria;
  onChange: (next: LoanFilterCriteria) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className={MOBILE_FILTER_BAR_CLASS}>
      <MobileFilterButton activeCount={loanActiveCount(criteria)} onClick={() => setOpen(true)} />
      <BottomSheet
        open={open}
        onOpenChange={setOpen}
        title="필터"
        footer={
          <Button onClick={() => setOpen(false)} className="w-full">
            조회
          </Button>
        }
      >
        <LoanFilterBar facets={facets} criteria={criteria} onChange={onChange} />
      </BottomSheet>
    </div>
  );
}
