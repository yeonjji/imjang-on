import type { Pharmacy } from '@prisma/client';
import { FacilitySidebar } from '@/app/(public)/_components/facility-detail-layout';

interface Props { pharmacies: Pharmacy[]; sigunguCode: string; }

export function PharmacySidebar({ pharmacies, sigunguCode }: Props) {
  if (pharmacies.length === 0) return null;
  return (
    <FacilitySidebar
      list={{
        title: '같은 지역 약국',
        items: pharmacies.map((p) => ({
          key: String(p.id),
          href: `/medical/pharmacy/${sigunguCode}/${p.id}`,
          label: p.name,
          sub: p.address,
          prefetch: false,
        })),
        more: { href: `/medical/pharmacy?region=${sigunguCode}`, label: '이 지역 약국 더보기 →' },
      }}
    />
  );
}
