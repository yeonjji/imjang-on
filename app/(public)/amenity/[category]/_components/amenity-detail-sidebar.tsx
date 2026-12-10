import { FacilitySidebar } from '@/app/(public)/_components/facility-detail-layout';
import { displayAmenityName } from '@/lib/amenity/store-name';
import type { AmenityCategoryDef, AmenityItem } from '@/lib/amenity/category';

const ANCHORS = [
  { href: '#info', label: '기본 정보' },
  { href: '#map', label: '위치' },
  { href: '#apt', label: '주변 아파트' },
  { href: '#poi', label: '주변 생활 인프라' },
];

export function AmenityDetailSidebar({
  others,
  def,
  sigunguCode,
}: {
  others: AmenityItem[];
  def: AmenityCategoryDef;
  sigunguCode?: string | null;
}) {
  const regionListHref = sigunguCode
    ? `/amenity/${def.slug}?region=${sigunguCode}`
    : `/amenity/${def.slug}`;

  return (
    <FacilitySidebar
      anchors={ANCHORS}
      list={{
        title: `같은 지역 다른 ${def.label}`,
        items: others.map((it) => ({
          key: String(it.id),
          href: `/amenity/${def.slug}/${it.id}`,
          label: displayAmenityName(it, def),
          prefetch: false as const,
        })),
        more: { href: regionListHref, label: `지역 ${def.label} 전체 →` },
      }}
    />
  );
}
