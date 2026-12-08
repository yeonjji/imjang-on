/**
 * 홈 '월 주거비 계산기' — 만기일시상환 월 이자 + 월세 + 관리비. 브라우저 순수 함수(서버 호출·DB 없음).
 * 이자 식·상한·금리 범위는 대출 상세 계산기와 같은 lib/loan/interest.ts를 그대로 쓴다.
 */
import { bulletInterest, MAX_AMOUNT_MANWON, validateRate, MIN_RATE, MAX_RATE } from '@/lib/loan/interest';

export interface HousingInput {
  loanManwon: number;
  /** 대출이 0이면 비워도 된다 */
  ratePct: number | null;
  rentManwon: number;
  feeManwon: number;
}
type Field = 'loan' | 'rate' | 'rent' | 'fee';
export type HousingResult =
  | { ok: true; interestWon: number; rentWon: number; feeWon: number; totalWon: number }
  | { ok: false; errors: Partial<Record<Field, string>> };

const amountError = (v: number): string | undefined => {
  if (!Number.isFinite(v)) return '숫자로 입력하세요';
  if (v < 0) return '0 이상으로 입력하세요';
  if (v > MAX_AMOUNT_MANWON) return '100억원 이하로 입력하세요';
  return undefined;
};

export function housingCost(input: HousingInput): HousingResult {
  const errors: Partial<Record<Field, string>> = {};
  const loanErr = amountError(input.loanManwon);
  if (loanErr) errors.loan = loanErr;
  const rentErr = amountError(input.rentManwon);
  if (rentErr) errors.rent = rentErr;
  const feeErr = amountError(input.feeManwon);
  if (feeErr) errors.fee = feeErr;
  const hasLoan = !loanErr && input.loanManwon > 0;
  if (hasLoan && (input.ratePct === null || !Number.isFinite(input.ratePct) || validateRate(input.ratePct) !== 'ok')) {
    errors.rate = `금리는 ${MIN_RATE}~${MAX_RATE}% 사이로 입력하세요`;
  }
  if (Object.keys(errors).length > 0) return { ok: false, errors };

  const interestWon = hasLoan ? bulletInterest(input.loanManwon, input.ratePct as number, 1).monthly : 0;
  const rentWon = input.rentManwon * 10_000;
  const feeWon = input.feeManwon * 10_000;
  return { ok: true, interestWon, rentWon, feeWon, totalWon: interestWon + rentWon + feeWon };
}

/** 583_333원 → '58.3만원'(소수 첫째 자리 반올림). */
export function formatManwonFromWon(won: number): string {
  const v = Math.round(won / 1_000) / 10;
  return `${v.toLocaleString('ko-KR', { maximumFractionDigits: 1 })}만원`;
}
