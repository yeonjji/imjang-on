import { Badge } from '@/components/ui/badge';
import type { UrbanItem } from '@/lib/urban/category';
import { formatParkArea, type ParkRaw } from '@/lib/urban/adapters/park';
import { FacilityRow } from '../../../_components/facility-row';

export function ParkCard({ item }: { item: UrbanItem<ParkRaw> }) {
  const r = item.raw;
  const area = formatParkArea(r.area);

  return (
    <FacilityRow
      href={`/urban/park/${item.id}`}
      title={item.name}
      tags={
        <>
          {r.parkType && <Badge tone="neutral">{r.parkType}</Badge>}
          {area && <Badge tone="neutral">{area}</Badge>}
        </>
      }
      meta={item.address}
    />
  );
}
