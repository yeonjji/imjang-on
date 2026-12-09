import { Badge } from '@/components/ui/badge';
import { FacilityDetailHero } from '@/app/(public)/_components/facility-detail-layout';
import type { BreadcrumbItem } from '@/app/(public)/_components/facility-list-layout';
import type { UrbanItem } from '@/lib/urban/category';
import type { ChargerRaw } from '@/lib/urban/adapters/charger';

export function ChargerHero({ item, breadcrumb }: { item: UrbanItem<ChargerRaw>; breadcrumb?: BreadcrumbItem[] }) {
  const r = item.raw;
  return (
    <FacilityDetailHero
      breadcrumb={breadcrumb ?? []}
      title={item.name}
      badges={
        <>
          <Badge tone={r.chargeSpeed === '급속' ? 'blue' : 'gray'}>{r.chargeSpeed}</Badge>
          <Badge tone="gray">{r.chargerCount}기</Badge>
          {r.accessLimited === true && <Badge tone="orange">이용 제한</Badge>}
        </>
      }
      meta={[`📍 ${item.address}`, r.operatorName]}
    />
  );
}
