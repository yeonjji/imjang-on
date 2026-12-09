import { FacilitySidebar } from '@/app/(public)/_components/facility-detail-layout';
import type { School } from '@prisma/client';

const ANCHORS = [
  { href: '#info', label: '학교 정보' },
  { href: '#map', label: '위치' },
  { href: '#apt', label: '주변 아파트' },
  { href: '#poi', label: '주변 생활 인프라' },
];

export function SchoolDetailSidebar({ basePath, others }: { basePath: string; others: School[] }) {
  return (
    <FacilitySidebar
      anchors={ANCHORS}
      list={{
        title: '같은 지역 다른 학교',
        items: others.map((o) => ({ key: String(o.id), href: `${basePath}/${o.id}`, label: o.name })),
        more: { href: basePath, label: '지역 학교 전체 보기 →' },
      }}
    />
  );
}
