import { Badge } from '@/components/ui/badge';
import type { UrbanCategoryDef, UrbanItem } from '@/lib/urban/category';
import type { ParkingRaw } from '@/lib/urban/adapters/parking';
import { isOpen24 } from '@/lib/urban/parking-hours';
import { FacilityRow } from '../../../_components/facility-row';
import { ParkCard } from './park-card';
import type { ParkRaw } from '@/lib/urban/adapters/park';

export function UrbanCard({ item, def }: { item: UrbanItem; def: UrbanCategoryDef }) {
  if (def.slug === 'park') return <ParkCard item={item as UrbanItem<ParkRaw>} />;

  const r = item.raw as ParkingRaw;
  const open24 = isOpen24(r.weekdayOpenHhmm, r.weekdayCloseHhmm);
  const summary = def.inferRowSummary(item);

  return (
    <FacilityRow
      href={`/urban/${def.slug}/${item.id}`}
      title={item.name}
      tags={
        <>
          {r.prkplceSe && <Badge tone="neutral">{r.prkplceSe}</Badge>}
          {r.chargeInfo && <Badge tone={r.chargeInfo === '무료' ? 'green' : 'gray'}>{r.chargeInfo}</Badge>}
          {r.pwdbsPpkZoneYn && <Badge tone="orange">장애인전용</Badge>}
        </>
      }
      meta={item.address}
      sub={
        summary || open24 ? (
          <>
            {summary}{summary && open24 ? ' · ' : ''}{open24 ? '24시간' : ''}
          </>
        ) : null
      }
    />
  );
}
