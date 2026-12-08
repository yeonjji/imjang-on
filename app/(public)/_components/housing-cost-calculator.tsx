'use client';

import { useState } from 'react';
import { Block } from '@/components/ui/block';
import { parseAmountInput, sanitizeRateInput } from '@/lib/loan/interest';
import { housingCost, formatManwonFromWon, sanitizeDecimalManwon, parseDecimalManwon, sanitizeLoanManwon } from '@/lib/home/housing-cost';

/**
 * 홈 '월 주거비 계산기'. 서버 호출·DB 없음 — 입력이 바뀔 때마다 브라우저에서 계산한다.
 * 기본값은 개편 요청서 예시(대출 2억, 연 3.5%, 월세 30만, 관리비 15만 → 103.3만원).
 */
const FIELDS = [
  { id: 'hc-loan', key: 'loan', label: '대출금', unit: '만원', mode: 'numeric' },
  { id: 'hc-rate', key: 'rate', label: '연 금리', unit: '%', mode: 'decimal' },
  { id: 'hc-rent', key: 'rent', label: '월세', unit: '만원', mode: 'decimal' },
  { id: 'hc-fee', key: 'fee', label: '관리비', unit: '만원', mode: 'decimal' },
] as const;
type Key = (typeof FIELDS)[number]['key'];

export function HousingCostCalculator() {
  const [v, setV] = useState<Record<Key, string>>({ loan: '20,000', rate: '3.5', rent: '30', fee: '15' });
  const r = housingCost({
    loanManwon: parseAmountInput(v.loan),
    ratePct: v.rate === '' ? null : Number(v.rate),
    rentManwon: parseDecimalManwon(v.rent),
    feeManwon: parseDecimalManwon(v.fee),
  });
  const errors = r.ok ? {} : r.errors;
  const onChange = (key: Key, next: string) =>
    setV((prev) => ({
      ...prev,
      // 대출금은 만원 정수, 월세·관리비는 소수 첫째 자리까지(관리비 23.4만원 등 — 점을 지우면 10배가 된다)
      [key]: key === 'rate' ? sanitizeRateInput(next, prev.rate) : key === 'loan' ? sanitizeLoanManwon(next, prev.loan) : sanitizeDecimalManwon(next, prev[key]),
    }));

  return (
    <Block className="flex flex-col gap-3.5 md:flex-row md:flex-wrap md:gap-8 md:p-7">
      <div className="md:min-w-0 md:flex-[1_1_460px]">
        <h3 className="text-[19px] font-extrabold text-ink">매달 얼마를 부담하게 될까요?</h3>
        <p className="mb-4 mt-1.5 text-sm text-muted">대출 이자에 월세와 관리비를 더해 한 달 주거비를 어림해 봅니다.</p>
        <div className="grid grid-cols-2 gap-3">
          {FIELDS.map((f) => (
            <div key={f.id}>
              <label htmlFor={f.id} className="mb-1 block text-sm font-bold text-ink">{f.label}<span className="sr-only">{`(${f.unit})`}</span></label>
              <div className="flex h-[46px] items-center rounded-field border border-line bg-surface px-3 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand-soft md:h-12 md:px-3.5">
                <input
                  id={f.id}
                  inputMode={f.mode}
                  autoComplete="off"
                  value={v[f.key]}
                  onChange={(e) => onChange(f.key, e.target.value)}
                  aria-invalid={errors[f.key] ? true : undefined}
                  aria-describedby={errors[f.key] ? `${f.id}-e` : undefined}
                  className="min-w-0 flex-1 bg-transparent text-base tabular-nums text-ink outline-none"
                />
                <span aria-hidden="true" className="text-sm text-muted">{f.unit}</span>
              </div>
              {errors[f.key] && <p id={`${f.id}-e`} className="mt-1 text-sm text-danger">{errors[f.key]}</p>}
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-2.5 border-t border-fill pt-3.5 md:min-w-0 md:flex-[1_1_320px] md:border-l md:border-t-0 md:pl-8 md:pt-0">
        <span className="text-sm font-medium text-muted">예상 월 주거비</span>
        <span aria-live="polite" className="text-[30px] font-extrabold leading-[1.1] tracking-[-0.02em] tabular-nums text-ink md:text-[34px]">{r.ok ? formatManwonFromWon(r.totalWon) : '—'}</span>
        <dl className="flex flex-col gap-1.5 border-t border-fill pt-3 text-[15px] tabular-nums">
          {[
            ['월 대출 이자', r.ok ? formatManwonFromWon(r.interestWon) : '—'],
            ['월세', r.ok ? formatManwonFromWon(r.rentWon) : '—'],
            ['관리비', r.ok ? formatManwonFromWon(r.feeWon) : '—'],
          ].map(([k, val]) => (
            <div key={k} className="flex justify-between">
              <dt className="text-ink-sub">{k}</dt>
              <dd className="font-bold text-ink">{val}</dd>
            </div>
          ))}
        </dl>
        <p className="text-sm text-muted">
          만기일시상환 대출의 이자만 계산했습니다. 원금 상환액·보증료·세금 등은 빠져 있고, 실제 금융상품의 견적이 아닙니다. 대출 조건은 금융기관에 확인하세요.
        </p>
      </div>
    </Block>
  );
}
