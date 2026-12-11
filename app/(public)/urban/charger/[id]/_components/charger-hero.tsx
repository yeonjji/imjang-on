import { MapPin } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { FacilityDetailHero, MetaItem } from '@/app/(public)/_components/facility-detail-layout';
import type { BreadcrumbItem } from '@/app/(public)/_components/facility-list-layout';
import type { UrbanItem } from '@/lib/urban/category';
import type { ChargerRaw } from '@/lib/urban/adapters/charger';

export function ChargerHero({ item, breadcrumb }: { item: UrbanItem<ChargerRaw>; breadcrumb?: BreadcrumbItem[] }) {
  const r = item.raw;
  return (
    <FacilityDetailHero
      breadcrumb={breadcrumb ?? []}
      title={item.name}
      badges={[
        <Badge key="0" tone={r.chargeSpeed === '급속' ? 'blue' : 'gray'}>{r.chargeSpeed}</Badge>,
        <Badge key="1" tone="gray">{r.chargerCount}기</Badge>,
        r.accessLimited === true && <Badge key="2" tone="orange">이용 제한</Badge>,
      ]}
      meta={[<MetaItem key="addr" icon={MapPin}>{item.address}</MetaItem>, r.operatorName]}
    />
  );
}
