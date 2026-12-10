import { MapPin } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { FacilityDetailHero, MetaItem } from '@/app/(public)/_components/facility-detail-layout';
import type { BreadcrumbItem } from '@/app/(public)/_components/facility-list-layout';
import { displayAmenityName } from '@/lib/amenity/store-name';
import type { AmenityCategoryDef, AmenityItem } from '@/lib/amenity/category';

export function AmenityHero({
  item,
  def,
  summaryLine,
  breadcrumb,
}: {
  item: AmenityItem;
  def: AmenityCategoryDef;
  summaryLine?: string | null;
  breadcrumb?: BreadcrumbItem[];
}) {
  const summary = def.inferRowSummary(item);
  return (
    <FacilityDetailHero
      breadcrumb={breadcrumb ?? []}
      title={displayAmenityName(item, def)}
      badges={[
        <Badge key="0" tone="blue">{def.label}</Badge>,
        summary && summary !== def.label && <Badge key="1" tone="gray">{summary}</Badge>,
      ]}
      meta={[<MetaItem key="addr" icon={MapPin}>{item.address}</MetaItem>]}
      stats={summaryLine ? <p className="text-[15px] font-bold text-ink">{summaryLine}</p> : undefined}
    />
  );
}
