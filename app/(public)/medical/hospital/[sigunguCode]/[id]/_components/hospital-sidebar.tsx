import type { Hospital } from '@prisma/client';
import { FacilitySidebar } from '@/app/(public)/_components/facility-detail-layout';

interface Props { hospitals: Hospital[]; sigunguCode: string; }

export function HospitalSidebar({ hospitals, sigunguCode }: Props) {
  if (hospitals.length === 0) return null;
  return (
    <FacilitySidebar
      list={{
        title: '같은 지역 병원',
        items: hospitals.map((h) => ({
          key: String(h.id),
          href: `/medical/hospital/${sigunguCode}/${h.id}`,
          label: h.name,
          tag: h.typeName,
          prefetch: false,
        })),
        more: { href: `/medical/hospital?region=${sigunguCode}`, label: '이 지역 병원 더보기 →' },
      }}
    />
  );
}
