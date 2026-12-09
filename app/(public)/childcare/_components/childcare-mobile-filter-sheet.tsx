'use client';
import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { ChildcareFilterPanel } from './childcare-filter-panel';
import { MOBILE_FILTER_BAR_CLASS, MobileFilterButton } from '@/app/(public)/_components/facility-filter';

interface SidoItem { code: string; sido: string; fullName: string; }

export function ChildcareMobileFilterSheet({ basePath, sidoList }: { basePath: string; sidoList?: SidoItem[] }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const sp = useSearchParams();
  const [pending, setPending] = useState(() => new URLSearchParams(sp.toString()));

  const activeCount = ['sido', 'type', 'q', 'inactive'].filter((k) => sp.get(k) && sp.get(k) !== 'all').length;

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
        <ChildcareFilterPanel basePath={basePath} sidoList={sidoList} params={pending} onParamsChange={setPending} />
      </BottomSheet>
    </div>
  );
}
