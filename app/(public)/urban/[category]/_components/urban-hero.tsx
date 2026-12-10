import { MapPin } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { FacilityDetailHero, MetaItem } from '@/app/(public)/_components/facility-detail-layout';
import type { BreadcrumbItem } from '@/app/(public)/_components/facility-list-layout';
import type { UrbanCategoryDef, UrbanItem } from '@/lib/urban/category';
import type { ParkingRaw } from '@/lib/urban/adapters/parking';
import { isAllDayOpen24, hasAnyHours } from '@/lib/urban/parking-hours';

export function UrbanHero({
  item,
  def,
  summaryLine,
  breadcrumb,
}: {
  item: UrbanItem;
  def: UrbanCategoryDef;
  summaryLine?: string | null;
  breadcrumb?: BreadcrumbItem[];
}) {
  const r = item.raw as ParkingRaw;
  const hours = {
    weekdayOpen: r.weekdayOpenHhmm, weekdayClose: r.weekdayCloseHhmm,
    satOpen: r.satOpenHhmm, satClose: r.satCloseHhmm,
    holidayOpen: r.holidayOpenHhmm, holidayClose: r.holidayCloseHhmm,
  };
  const allDay24 = isAllDayOpen24(hours);
  const noHours = !hasAnyHours(hours);

  return (
    <FacilityDetailHero
      breadcrumb={breadcrumb ?? []}
      title={item.name}
      badges={[
        r.prkplceSe && <Badge key="0" tone="blue">{r.prkplceSe}</Badge>,
        r.chargeInfo && <Badge key="1" tone={r.chargeInfo === '무료' ? 'green' : 'gray'}>{r.chargeInfo}</Badge>,
        r.prkplceType && <Badge key="2" tone="gray">{r.prkplceType}</Badge>,
        r.pwdbsPpkZoneYn && <Badge key="3" tone="orange">장애인전용</Badge>,
        def.slug === 'parking' && allDay24 && <Badge key="4" tone="blue">24시간</Badge>,
        def.slug === 'parking' && noHours && <Badge key="5" tone="gray">운영시간 미상</Badge>,
      ]}
      meta={[
        <MetaItem key="addr" icon={MapPin}>{item.address}</MetaItem>,
        r.prkcmprt != null && `구획 ${r.prkcmprt}면`,
        r.enforceSe && `단속 ${r.enforceSe}`,
      ]}
      stats={summaryLine ? <p className="text-[15px] font-bold text-ink">{summaryLine}</p> : undefined}
    />
  );
}
