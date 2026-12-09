import { FacilitySidebar } from '@/app/(public)/_components/facility-detail-layout';
import type { UrbanCategoryDef, UrbanItem } from '@/lib/urban/category';

const DEFAULT_ANCHORS = [
  { href: '#info',   label: '기본 정보' },
  { href: '#hours',  label: '운영시간' },
  { href: '#fee',    label: '요금' },
  { href: '#extras', label: '부대정보' },
  { href: '#map',    label: '위치' },
  { href: '#apt',    label: '주변 아파트' },
  { href: '#poi',    label: '주변 생활 인프라' },
];

export function UrbanDetailSidebar({
  others,
  def,
  sigunguCode,
  anchors = DEFAULT_ANCHORS,
}: {
  others: UrbanItem[];
  def: UrbanCategoryDef;
  sigunguCode?: string | null;
  anchors?: Array<{ href: string; label: string }>;
}) {
  const regionListHref = sigunguCode
    ? `/urban/${def.slug}?region=${sigunguCode}`
    : `/urban/${def.slug}`;

  return (
    <FacilitySidebar
      anchors={anchors}
      list={{
        title: `같은 지역 다른 ${def.label}`,
        items: others.map((it) => ({ key: String(it.id), href: `/urban/${def.slug}/${it.id}`, label: it.name, prefetch: false as const })),
        more: { href: regionListHref, label: `지역 ${def.label} 전체 →` },
      }}
    />
  );
}
