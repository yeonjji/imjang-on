import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import * as fs from 'node:fs';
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

describe('리뷰 접근성', () => {
  const h = renderToStaticMarkup(createElement(HousingCostCalculator));
  it('M-1: 단위가 label 안에 있어 스크린리더가 함께 읽는다', () => {
    expect(h).toMatch(/<label for="hc-loan"[^>]*>대출금<span class="sr-only">\(만원\)<\/span><\/label>/);
    expect(h).toMatch(/<label for="hc-rate"[^>]*>연 금리<span class="sr-only">\(%\)<\/span><\/label>/);
  });
  it('M-3: aria-live는 합계에만', () => {
    expect((h.match(/aria-live="polite"/g) ?? []).length).toBe(1);
    expect(h).toMatch(/<span[^>]*aria-live="polite"[^>]*>103\.3만원<\/span>/);
  });
  it('M-2: 12·13px 한글 글씨 없음', () => {
    expect(h).not.toContain('text-xs');
  });
});

describe('B안', () => {
  const h = renderToStaticMarkup(createElement(HousingCostCalculator));
  it('블록 하나, 결과는 좌측 구분선(회색 상자 없음)', () => {
    for (const c of ['md:rounded-section', 'md:border-l', 'border-fill', 'rounded-field', 'focus-within:border-brand']) expect(h).toContain(c);
    expect(h).not.toContain('rounded-[18px]');
    expect(h).not.toContain('#b91c1c');
    expect(h).not.toContain('var(--color-');
  });
  it('오류 문구는 text-danger 토큰', () => {
    const src = fs.readFileSync('app/(public)/_components/housing-cost-calculator.tsx', 'utf8');
    expect(src).not.toContain('#b91c1c');
    expect(src).toContain('text-danger');
  });
});
