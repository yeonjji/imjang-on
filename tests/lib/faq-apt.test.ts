import { describe, it, expect } from 'vitest';
import { buildAptFaq } from '@/lib/faq/builders/apt';

describe('buildAptFaq 전세가율 반올림', () => {
  it('raw float를 정수%로(긴 소수 없음)', () => {
    const items = buildAptFaq({
      property: { name: '테스트아파트', region: { sido: '서울특별시' }, saleLastPrice: null, saleLastAt: null, saleAvgPrice12m: null, saleCount12m: 0 },
      areaSummary: [{ area: 84, jeonseRatioPct: 57.61439522661714 }],
      unifiedTotalCount: 10,
    });
    const ratioFaq = items.find((i) => i.q.includes('전세가율'));
    expect(ratioFaq).toBeDefined();
    expect(ratioFaq!.a).toContain('약 58%'); // 57.61 → 58
    expect(ratioFaq!.a).not.toMatch(/\d+\.\d{3,}/); // 긴 소수 금지
  });
});

describe('buildAptFaq compact', () => {
  const base = (saleCount12m: number) => ({
    property: {
      name: '테스트빌라',
      region: { sido: '서울특별시' },
      saleLastPrice: null,
      saleLastAt: null,
      saleAvgPrice12m: BigInt(50000),
      saleCount12m,
    },
    areaSummary: [],
    unifiedTotalCount: 10,
  });

  it('compact면 자료 기준 문항이 없다', () => {
    const items = buildAptFaq(base(3), { compact: true });
    expect(items.some((i) => i.q.includes('어떤 자료 기준'))).toBe(false);
  });

  it('compact + 매매 1건이면 1년 시세 문항이 없다', () => {
    const items = buildAptFaq(base(1), { compact: true });
    expect(items.some((i) => i.q.includes('최근 1년 매매 시세'))).toBe(false);
  });

  it('compact + 매매 3건이면 1년 시세 문항이 있다', () => {
    const items = buildAptFaq(base(3), { compact: true });
    expect(items.some((i) => i.q.includes('최근 1년 매매 시세'))).toBe(true);
  });

  it('옵션 없으면 기존과 같다', () => {
    const items = buildAptFaq(base(1));
    expect(items.some((i) => i.q.includes('어떤 자료 기준'))).toBe(true);
    expect(items.some((i) => i.q.includes('최근 1년 매매 시세'))).toBe(true);
  });
});
