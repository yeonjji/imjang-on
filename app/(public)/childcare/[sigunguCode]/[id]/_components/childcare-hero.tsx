import { Globe, MapPin, Phone } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { externalHref } from '@/lib/external-href';
import { FacilityDetailHero, MetaItem } from '@/app/(public)/_components/facility-detail-layout';
import type { BreadcrumbItem } from '@/app/(public)/_components/facility-list-layout';
import type { Childcare } from '@prisma/client';

export function ChildcareHero({ item, breadcrumb }: { item: Childcare; breadcrumb: BreadcrumbItem[] }) {
  const fillPct =
    item.capacity && item.capacity > 0 && item.currentCount != null
      ? Math.round((item.currentCount / item.capacity) * 100)
      : null;
  return (
    <FacilityDetailHero
      breadcrumb={breadcrumb}
      title={item.name}
      badges={[
        item.crType && <Badge key="0" tone="blue">{item.crType}</Badge>,
        item.status === '휴지' && <Badge key="1" tone="gray">휴지</Badge>,
        item.status === '재개' && <Badge key="2" tone="green">재개</Badge>,
      ]}
      meta={[
        <MetaItem key="addr" icon={MapPin}>{item.address}</MetaItem>,
        item.tel && <MetaItem key="tel" icon={Phone}>{item.tel}</MetaItem>,
        item.homepage && (
          <a key="home" href={externalHref(item.homepage)} target="_blank" rel="noopener noreferrer" className="group/meta font-semibold text-brand hover:underline"><MetaItem icon={Globe}>홈페이지</MetaItem></a>
        ),
      ]}
      stats={
        item.capacity != null ? (
          <div>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="font-bold text-ink">정원 대비 현원</span>
              <span className="tabular-nums text-ink-sub">
                {item.currentCount ?? '-'} / {item.capacity}{fillPct != null && ` · ${fillPct}%`}
              </span>
            </div>
            <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-fill">
              <div className="h-full rounded-full bg-brand transition-[width]" style={{ width: `${Math.min(100, fillPct ?? 0)}%` }} />
            </div>
          </div>
        ) : undefined
      }
    />
  );
}
