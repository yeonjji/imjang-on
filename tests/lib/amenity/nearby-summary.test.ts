import { describe, it, expect } from 'vitest';
import { toSummaryApt } from '@/lib/amenity/nearby-summary';
import type { NearbyApartment } from '@/lib/amenity/nearby';

describe('toSummaryApt', () => {
  it('bigint id·Decimal형 거리를 직렬화 가능한 값으로 바꾼다', () => {
    const decimalLike = { valueOf: () => 420, toString: () => '420' };
    const out = toSummaryApt({
      id: 123n, name: '힐탑', region: '서울', builtYear: 2000, households: 100,
      saleLastPrice: 90000, jeonseLastDeposit: null,
      distanceMeters: decimalLike as unknown as number,
    } as NearbyApartment);
    expect(out).toEqual({ id: '123', name: '힐탑', distanceMeters: 420, saleLastPrice: 90000, jeonseLastDeposit: null });
    expect(() => JSON.stringify(out)).not.toThrow();
  });
});
