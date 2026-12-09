import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { FinanceTabs } from '@/app/(public)/_components/finance-tabs';
import { FinanceListShell } from '@/app/(public)/finance/_components/finance-list-shell';
import { LoanExplorer } from '@/app/(public)/finance/_components/loan-explorer';
import type { LoanSummary, LoanFacets } from '@/lib/loan/list';

(globalThis as unknown as { React: typeof React }).React = React;
const r = renderToStaticMarkup;

const facets: LoanFacets = { usage: [], inst: [], target: [], region: [] };
const rows: LoanSummary[] = Array.from({ length: 25 }, (_, i) => ({
  seq: i + 1,
  finprdnm: `E2E상품-${String(i + 1).padStart(2, '0')}`,
  ofrinstnm: null,
  instCtg: null,
  lnlmt: null,
  irt: null,
  usageTags: [],
  targetTags: [],
  regionTags: [],
  operPeriod: null,
}));

describe('FinanceTabs 밑줄 탭', () => {
  it('testid는 바깥, 활성은 aria-current span + brand 밑줄, 카드 없음', () => {
    const h = r(createElement(FinanceTabs, { currentHref: '/jeonse-guarantee' }));
    expect(h).toMatch(/^<div data-testid="finance-tabs" class="-mb-px">/);
    expect(h).toMatch(/<span aria-current="page" class="[^"]*border-brand[^"]*text-brand[^"]*">전세보증<\/span>/);
    expect(h).toMatch(/<a [^>]*class="[^"]*border-transparent[^"]*text-muted[^"]*"[^>]*href="\/finance"[^>]*>서민금융<\/a>/);
    for (const c of ['overflow-x-auto', 'border-b-2', 'text-[15px]', 'md:text-base', 'aria-label="금융정보 카테고리"']) expect(h).toContain(c);
    for (const bad of ['rounded-card', 'var(--color-', 'bg-white']) expect(h).not.toContain(bad);
  });
});

describe('FinanceListShell', () => {
  it('260 sticky 사이드바(max-h 스크롤)·본문 열 순서', () => {
    const h = r(createElement(FinanceListShell, { mobileFilter: createElement('div', { 'data-m': '1' }), filterPanel: createElement('div', { 'data-f': '1' }), children: createElement('p', null, 'BODY') }));
    for (const c of ['w-[260px]', 'sticky top-[88px]', 'hidden', 'md:block', 'max-h-[calc(100vh-104px)] overflow-y-auto', 'rounded-section border border-line bg-surface', 'md:items-start']) expect(h).toContain(c);
    expect(h.indexOf('data-m')).toBeLessThan(h.indexOf('data-f'));
    expect(h.indexOf('data-f')).toBeLessThan(h.indexOf('BODY'));
    expect(h.indexOf('<main')).toBeLessThan(h.indexOf('BODY'));
  });
});

describe('LoanExplorer 구조', () => {
  const html = r(createElement(LoanExplorer, { rows, facets, children: createElement('section', null, 'FAQ-SLOT') }));
  it('건수(tabular-nums)·정렬 select 한 줄, 행 블록, 페이지, children 순서', () => {
    expect(html).toContain('<span class="tabular-nums">25</span>개 상품');
    expect(html).toMatch(/<select aria-label="정렬"[^>]*class="[^"]*rounded-field[^"]*focus:ring-brand-soft/);
    expect(html).toContain('<option value="limitDesc">한도 높은순</option>');
    const order = ['개 상품', 'E2E상품-01', '페이지네이션', 'FAQ-SLOT'].map((s) => html.indexOf(s));
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(order[0]).toBeGreaterThan(-1);
    expect((html.match(/href="\/finance\/\d+"/g) ?? []).length).toBe(20);
    // 필터 패널·카드는 Task 3에서 재스타일하므로 여기서는 이 태스크가 만든 본문 머리(툴바)까지만 검사한다.
    const toolbar = html.slice(html.indexOf('<main'), html.indexOf('href="/finance/1"'));
    for (const bad of ['var(--color-', 'rounded-xl', 'grid-cols-2']) expect(toolbar).not.toContain(bad);
  });
  it('0건: 빈 블록 문구만, 페이지 없음', () => {
    const h = r(createElement(LoanExplorer, { rows: [], facets }));
    expect(h).toMatch(/py-12 text-center text-sm text-muted">조건에 맞는 상품이 없습니다\.</);
    expect(h).not.toContain('페이지네이션');
  });
});
