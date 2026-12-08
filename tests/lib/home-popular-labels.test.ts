import { describe, it, expect } from 'vitest';
import { relabelPopularRegions } from '@/lib/dashboard-snapshot';

// 홈 인기 지역 칩: 세종은 읍면동이 한 코드(36110)를 공유해 '소정면'처럼 임의 동 이름이 나왔다(2026-12-08 확인).
describe('relabelPopularRegions', () => {
  const lookup = async (code: string) => ({ '36110': '세종', '26320': '부산 북구' } as Record<string, string>)[code] ?? null;
  it('카탈로그 라벨이 있으면 그것으로, 없으면 기존 라벨 그대로', async () => {
    const out = await relabelPopularRegions(
      [
        { sigunguCode: '36110', sido: '세종', sigungu: '소정면' },
        { sigunguCode: '26320', sido: '부산', sigungu: '북구' },
        { sigunguCode: '41463', sido: '경기', sigungu: '화성시 동탄구' },
      ],
      lookup,
    );
    expect(out.map((r) => r.sigungu)).toEqual(['세종', '부산 북구', '화성시 동탄구']);
    expect(out[0]).toMatchObject({ sigunguCode: '36110', sido: '세종' });
  });
});
