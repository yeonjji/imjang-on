import { DetailSection } from '@/components/ui/detail-section';
import { TILE, TAG } from '@/app/(public)/_components/facility-detail-ui';
import type { UrbanItem } from '@/lib/urban/category';
import type { ParkRaw } from '@/lib/urban/adapters/park';
import { parkFacilityGroups } from '@/lib/urban/park-display';

export function ParkFacilities({ item }: { item: UrbanItem<ParkRaw> }) {
  const groups = parkFacilityGroups(item.raw);
  if (groups.length === 0) return null;
  return (
    <DetailSection id="facilities" titleId="facilities-h" title="공원 시설">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {groups.map((g) => (
          <div key={g.label} className={TILE}>
            <h3 className="text-sm font-bold text-ink">{g.label}</h3>
            <ul className="flex flex-wrap gap-2">
              {g.items.map((it) => (
                <li key={it} className={TAG}>{it}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </DetailSection>
  );
}
