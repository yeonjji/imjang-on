'use client';
import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { UrbanFilterPanel } from './urban-filter-panel';
import type { UrbanCategoryView } from '@/lib/urban/category';
import { MOBILE_FILTER_BAR_CLASS, MobileFilterButton } from '@/app/(public)/_components/facility-filter';

interface SidoItem { code: string; sido: string; fullName: string; }

export function UrbanMobileFilterSheet({ def, basePath, sidoList }: { def: UrbanCategoryView; basePath: string; sidoList?: SidoItem[] }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const sp = useSearchParams();
  const [pending, setPending] = useState(() => new URLSearchParams(sp.toString()));

  const activeKeys = ['sido', 'region', 'q', 'charge', 'type', 'pwd', 'open24',
    ...(def.subFilters ? [def.subFilters.paramKey] : [])];
  const activeCount = activeKeys.filter((k) => {
    const v = sp.get(k);
    if (!v || v === 'all') return false;
    if (k === 'sido' && v === '서울') return false;
    return true;
  }).length;

  return (
    <div className={MOBILE_FILTER_BAR_CLASS}>
      <MobileFilterButton
        activeCount={activeCount}
        onClick={() => { setPending(new URLSearchParams(sp.toString())); setOpen(true); }}
      />
      <BottomSheet
        open={open}
        onOpenChange={setOpen}
        title="필터"
        footer={
          <div className="flex gap-3">
            <Button variant="ghost" size="sm" onClick={() => setPending(new URLSearchParams())} className="shrink-0">초기화</Button>
            <Button onClick={() => { const qs = pending.toString(); router.push(qs ? `${basePath}?${qs}` : basePath); setOpen(false); }} className="flex-1">조회</Button>
          </div>
        }
      >
        <UrbanFilterPanel def={def} basePath={basePath} sidoList={sidoList} params={pending} onParamsChange={setPending} />
      </BottomSheet>
    </div>
  );
}
