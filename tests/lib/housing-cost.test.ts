import { describe, it, expect } from 'vitest';
import { housingCost, formatManwonFromWon, sanitizeDecimalManwon, parseDecimalManwon, sanitizeLoanManwon } from '@/lib/home/housing-cost';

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

describe('리뷰 I-1: 입력 정리 — 소수점을 지우지 않는다', () => {
  it('월세·관리비는 소수 첫째 자리까지 받는다(23.4만원 → 10배 되지 않음)', () => {
    expect(sanitizeDecimalManwon('15.5', '15')).toBe('15.5');
    expect(sanitizeDecimalManwon('23.45', '23.4')).toBe('23.4');
    expect(sanitizeDecimalManwon('1,234.5', '1,234')).toBe('1,234.5');
    expect(sanitizeDecimalManwon('', '15')).toBe('');
    expect(parseDecimalManwon('1,234.5')).toBe(1234.5);
  });
  it('대출금은 만원 정수 — 점이 들어오면 직전 값을 유지(2억 붙여넣기도 숫자를 바꾸지 않음)', () => {
    expect(sanitizeLoanManwon('20,000.5', '20,000')).toBe('20,000');
    expect(sanitizeLoanManwon('2억', '20,000')).toBe('20,000');
    expect(sanitizeLoanManwon('30000', '20,000')).toBe('30,000');
  });
  it('관리비 23.4만원은 23.4만원으로 계산된다', () => {
    const r = housingCost({ loanManwon: 0, ratePct: null, rentManwon: 0, feeManwon: 23.4 });
    expect(r.ok && formatManwonFromWon(r.totalWon)).toBe('23.4만원');
  });
});
