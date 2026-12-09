import { FacilitySidebar } from '@/app/(public)/_components/facility-detail-layout';

interface SidebarItem { id: bigint; name: string; }

const ANCHORS = [
  { href: '#info', label: '기본 정보' },
  { href: '#facility', label: '시설' },
  { href: '#age-breakdown', label: '연령별 현황' },
  { href: '#wait-list', label: '입소대기' },
  { href: '#staff', label: '교직원' },
  { href: '#map', label: '위치' },
  { href: '#apt', label: '주변 아파트' },
];

export function ChildcareDetailSidebar({ basePath, others }: { basePath: string; others: SidebarItem[] }) {
  return (
    <FacilitySidebar
      anchors={ANCHORS}
      list={{
        title: '같은 지역 다른 어린이집',
        items: others.map((o) => ({ key: String(o.id), href: `${basePath}/${o.id}`, label: o.name })),
        more: { href: basePath, label: '지역 어린이집 전체 보기 →' },
      }}
    />
  );
}
