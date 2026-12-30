import { describe, it, expect, vi, beforeEach } from 'vitest';

const queryRaw = vi.fn();
vi.mock('@/lib/db', () => ({ prisma: { $queryRaw: (...a: unknown[]) => queryRaw(...a) } }));

import { getNearbySubwayStations } from '@/lib/subway/nearby';

const row = (id: number, name: string, line: string, d: number) => ({
  id: BigInt(id), name, lines: [line], is_transfer: false, distance_meters: d,
});

describe('getNearbySubwayStations 폴백', () => {
  beforeEach(() => queryRaw.mockReset());

  it('800m 안이 비면 가장 가까운 역의 다른 노선 행도 함께 돌려준다(역 접미 무시, 다른 역은 제외)', async () => {
    queryRaw
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([
        row(1, '서울역', '1호선', 1500),
        row(2, '서울', '4호선', 1510),
        row(3, '회현', '4호선', 1700),
      ]);
    const r = await getNearbySubwayStations(37.5, 127);
    expect(r.fallback).toBe(true);
    expect(r.stations.map((s) => s.id)).toEqual(['1', '2']);
  });

  it('5km 안에도 없으면 빈 결과', async () => {
    queryRaw.mockResolvedValueOnce([]).mockResolvedValueOnce([]);
    expect(await getNearbySubwayStations(37.5, 127)).toEqual({ stations: [], fallback: false });
  });
});
