import { describe, it, expect } from 'vitest';
import { housingCost, formatManwonFromWon } from '@/lib/home/housing-cost';

describe('housingCost — 만기일시상환 월 이자 + 월세 + 관리비', () => {
  it('요청서 예시: 대출 2억, 연 3.5%, 월세 30, 관리비 15 → 이자 58.3만, 합계 103.3만', () => {
    const r = housingCost({ loanManwon: 20000, ratePct: 3.5, rentManwon: 30, feeManwon: 15 });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.interestWon).toBe(583_333);
    expect(r.totalWon).toBe(1_033_333);
    expect(formatManwonFromWon(r.interestWon)).toBe('58.3만원');
    expect(formatManwonFromWon(r.totalWon)).toBe('103.3만원');
  });
  it('대출이 0이면 금리 없이 월세·관리비만', () => {
    const r = housingCost({ loanManwon: 0, ratePct: null, rentManwon: 50, feeManwon: 0 });
    expect(r).toMatchObject({ ok: true, interestWon: 0, totalWon: 500_000 });
  });
  it('대출이 있는데 금리가 비었거나 범위 밖이면 금리 오류', () => {
    expect(housingCost({ loanManwon: 10000, ratePct: null, rentManwon: 0, feeManwon: 0 })).toMatchObject({ ok: false, errors: { rate: expect.any(String) } });
    expect(housingCost({ loanManwon: 10000, ratePct: 31, rentManwon: 0, feeManwon: 0 })).toMatchObject({ ok: false, errors: { rate: expect.any(String) } });
    expect(housingCost({ loanManwon: 10000, ratePct: 0, rentManwon: 0, feeManwon: 0 })).toMatchObject({ ok: false, errors: { rate: expect.any(String) } });
  });
  it('음수·상한 초과·숫자 아님은 해당 칸 오류', () => {
    expect(housingCost({ loanManwon: -1, ratePct: 3, rentManwon: 0, feeManwon: 0 })).toMatchObject({ ok: false, errors: { loan: expect.any(String) } });
    expect(housingCost({ loanManwon: 1_000_001, ratePct: 3, rentManwon: 0, feeManwon: 0 })).toMatchObject({ ok: false, errors: { loan: expect.any(String) } });
    expect(housingCost({ loanManwon: 0, ratePct: null, rentManwon: Number.NaN, feeManwon: 0 })).toMatchObject({ ok: false, errors: { rent: expect.any(String) } });
    expect(housingCost({ loanManwon: 0, ratePct: null, rentManwon: 0, feeManwon: -5 })).toMatchObject({ ok: false, errors: { fee: expect.any(String) } });
  });
  it('표시: 소수 첫째 자리 반올림, 천 단위 콤마', () => {
    expect(formatManwonFromWon(0)).toBe('0만원');
    expect(formatManwonFromWon(12_345_678)).toBe('1,234.6만원');
    expect(formatManwonFromWon(1_050)).toBe('0.1만원');
  });
});
