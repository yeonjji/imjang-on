import { describe, it, expect, vi, beforeEach } from 'vitest';

const queryRaw = vi.fn();
vi.mock('@/lib/db', () => ({ prisma: { $queryRaw: (...a: unknown[]) => queryRaw(...a) } }));
vi.mock('@/lib/amenity/visibility', () => ({ isAmenityPublic: () => true }));

import { getNearbyInfra } from '@/lib/amenity/nearby';
import { INFRA_FETCH_LIMIT } from '@/lib/amenity/infra';

// id 1..13 — 반경 안에 시설이 13곳 이상 있고 그중 하나가 페이지 자기 자신
function rows(n: number) {
  return Array.from({ length: n }, (_, i) => ({
    id: BigInt(i + 1), name: `시설${i + 1}`, address: '주소', typeName: '의원', sigunguCode: '11110',
    parkType: null, area: null, prkplceSe: null, prkcmprt: null,
    chargeSpeed: '완속', chargerCount: 1, operatorName: null,
    marketType: null, industryCode: null, industryName: null, branchName: null,
    distanceMeters: i * 10,
  }));
}

describe('getNearbyInfra: 자기 자신 제외 후에도 캡 판정이 유지된다', () => {
  beforeEach(() => {
    queryRaw.mockReset();
    // 실제 DB처럼 쿼리의 LIMIT(템플릿 마지막 값)을 지켜 행을 돌려준다.
    queryRaw.mockImplementation((_s: unknown, ...v: unknown[]) =>
      Promise.resolve(rows(INFRA_FETCH_LIMIT + 1).slice(0, Number(v[v.length - 1]))));
  });

  it.each([
    ['park', 'excludeParkId'],
    ['parking', 'excludeParkingId'],
    ['charger', 'excludeChargerId'],
  ] as const)('%s: 13행 중 자기 자신을 빼면 12개이고 capped=true', async (key, opt) => {
    const cats = await getNearbyInfra(37.5, 127, { [opt]: 3n });
    const cat = cats.find((c) => c.key === key)!;
    expect(cat.items).toHaveLength(INFRA_FETCH_LIMIT);
    expect(cat.items.some((i) => i.id === '3')).toBe(false);
    expect(cat.capped).toBe(true);
  });

  it('제외 id가 없으면 12개로 자른다', async () => {
    const cats = await getNearbyInfra(37.5, 127, {});
    expect(cats.find((c) => c.key === 'park')!.items).toHaveLength(INFRA_FETCH_LIMIT);
  });
});
