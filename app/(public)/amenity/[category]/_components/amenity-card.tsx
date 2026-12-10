import { Badge } from '@/components/ui/badge';
import { displayAmenityName } from '@/lib/amenity/store-name';
import type { AmenityCategoryDef, AmenityItem } from '@/lib/amenity/category';
import { FacilityRow } from '../../../_components/facility-row';

export function AmenityCard({ item, def }: { item: AmenityItem; def: AmenityCategoryDef }) {
  const summary = def.inferRowSummary(item);
  const displayName = displayAmenityName(item, def);
  return (
    <FacilityRow
      href={`/amenity/${def.slug}/${item.id}`}
      title={displayName}
      tags={summary ? <Badge tone="neutral">{summary}</Badge> : null}
      meta={item.address}
      // 전통시장만 상세(detailFields)에 원문 marketType이 따로 있었다. 배지의 '분류'는
      // 상설/정기로 접힌 값이라 "상설+5일장" 같은 병기가 사라진다 → 원문을 카드에 남긴다.
      sub={def.slug === 'market' && item.marketType && item.marketType !== summary ? item.marketType : null}
    />
  );
}
