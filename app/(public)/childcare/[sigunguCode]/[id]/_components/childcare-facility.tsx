import { DetailSection } from '@/components/ui/detail-section';
import { TILE, TILE_LABEL } from '@/app/(public)/_components/facility-detail-ui';
import type { Childcare } from '@prisma/client';
import { childcareFacilityRows } from '@/lib/childcare';

export function ChildcareFacility({ item }: { item: Childcare }) {
  const items = childcareFacilityRows(item);
  return (
    <DetailSection id="facility" titleId="facility-h" title="시설">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {items.map((it) => (
          <div key={it.label} className={`${TILE} text-center`}>
            <div className={TILE_LABEL}>{it.label}</div>
            <div className="text-base font-bold text-ink">{it.value}</div>
          </div>
        ))}
      </div>
    </DetailSection>
  );
}
