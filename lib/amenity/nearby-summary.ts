import type { NearbyApartment } from '@/lib/amenity/nearby';

// 서버 페이지 → 클라이언트 컴포넌트로 넘길 수 있게 직렬화 가능한 값만 담는다.
export interface NearbySummaryApartment {
  id: string;
  name: string;
  distanceMeters: number;
  saleLastPrice: number | null;
  jeonseLastDeposit: number | null;
}

export function toSummaryApt(a: NearbyApartment): NearbySummaryApartment {
  return {
    id: String(a.id),
    name: a.name,
    distanceMeters: Number(a.distanceMeters),
    saleLastPrice: a.saleLastPrice == null ? null : Number(a.saleLastPrice),
    jeonseLastDeposit: a.jeonseLastDeposit == null ? null : Number(a.jeonseLastDeposit),
  };
}
