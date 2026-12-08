import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { HousingCostCalculator } from '@/app/(public)/_components/housing-cost-calculator';

(globalThis as unknown as { React: typeof React }).React = React;

describe('HousingCostCalculator SSR', () => {
  const h = renderToStaticMarkup(createElement(HousingCostCalculator));
  it('기본값으로 결과가 미리 계산돼 보인다(요청서 예시)', () => {
    expect(h).toContain('103.3만원');
    expect(h).toContain('58.3만원');
    expect(h).toContain('value="20,000"');
  });
  it('입력 4칸은 label과 연결되고 모바일 숫자 키패드', () => {
    for (const id of ['hc-loan', 'hc-rate', 'hc-rent', 'hc-fee']) {
      expect(h).toContain(`for="${id}"`);
      expect(h).toContain(`id="${id}"`);
    }
    expect(h).toContain('inputMode="numeric"');
    expect(h).toContain('inputMode="decimal"');
  });
  it('만기일시상환·제외 항목 안내와 결과 영역 aria-live', () => {
    expect(h).toContain('만기일시상환');
    expect(h).toContain('원금 상환액·보증료·세금');
    expect(h).toContain('aria-live="polite"');
  });
});
