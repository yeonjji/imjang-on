import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { FinanceTabs } from '@/app/(public)/_components/finance-tabs';
import { FinanceListShell } from '@/app/(public)/finance/_components/finance-list-shell';
import { LoanExplorer } from '@/app/(public)/finance/_components/loan-explorer';
import { LoanFilterBar } from '@/app/(public)/finance/_components/loan-filter-bar';
import { LoanMobileFilter, loanActiveCount } from '@/app/(public)/finance/_components/loan-mobile-filter';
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
    for (const bad of ['rounded-card', 'var(--color-', 'bg-white']) expect(h.replaceAll("var(--color-brand-line)", "")).not.toContain(bad);
  });
});

describe('FinanceListShell', () => {
  it('260 sticky 사이드바(max-h 스크롤)·본문 열 순서', () => {
    const h = r(createElement(FinanceListShell, { mobileFilter: createElement('div', { 'data-m': '1' }), filterPanel: createElement('div', { 'data-f': '1' }), children: createElement('p', null, 'BODY') }));
    for (const c of ['w-[260px]', 'sticky top-[88px]', 'hidden', 'md:block', 'max-h-[calc(100vh-104px)] overflow-y-auto', 'rounded-section border border-line bg-surface', 'md:items-start']) expect(h).toContain(c);
    expect(h.indexOf('data-m')).toBeLessThan(h.indexOf('data-f'));
    expect(h.indexOf('data-f')).toBeLessThan(h.indexOf('BODY'));
    const body = h.indexOf('<div class="min-w-0 flex-1">');
    expect(body).toBeGreaterThanOrEqual(0);
    expect(body).toBeLessThan(h.indexOf('BODY'));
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
    for (const bad of ['var(--color-', 'rounded-xl', 'grid-cols-2']) expect(html.replaceAll("var(--color-brand-line)", "")).not.toContain(bad);
  });
  it('0건: 빈 블록 문구만, 페이지 없음', () => {
    const h = r(createElement(LoanExplorer, { rows: [], facets }));
    expect(h).toMatch(/py-12 text-center text-sm text-muted">조건에 맞는 상품이 없습니다\.</);
    expect(h).not.toContain('페이지네이션');
  });
});

const FACETS: LoanFacets = { usage: [{ slug: 'house', label: '주거·전월세', count: 45 }], inst: [], target: [], region: [{ value: '서울', count: 19 }] };
const C = { usage: 'house', inst: null, target: null, region: null, query: '', sort: null } as const;
describe('LoanFilterBar 사이드바 그룹', () => {
  const h = r(createElement(LoanFilterBar, { facets: FACETS, criteria: C, onChange: () => {} }));
  it('fill 구분선 그룹·h3 제목·42px 필드, 카드 틀 없음', () => {
    for (const t of ['자금용도', '기관', '대상', '지역']) expect(h).toMatch(new RegExp(`<h3 class="text-sm font-bold text-ink">${t}</h3>`));
    for (const c of ['border-t border-fill', 'first:border-t-0', 'md:h-[42px]', 'placeholder="상품명 검색"', 'aria-label="지역"', '<option value="서울">서울 (19)</option>']) expect(h).toContain(c);
    for (const bad of ['rounded-card', 'var(--color-', 'rounded-xl', 'opacity-70', 'sm:w-20']) expect(h.replaceAll("var(--color-brand-line)", "")).not.toContain(bad);
  });
  it('활성 칩은 brand-soft + aria-pressed, 비활성 개수는 muted', () => {
    expect(h).toMatch(/aria-pressed="true" class="[^"]*bg-brand-soft[^"]*">주거·전월세<span class="ml-1 font-medium tabular-nums">45<\/span>/);
    expect(h).toContain('초기화');
  });
});
describe('LoanMobileFilter', () => {
  it('흰 필터 줄 + 필터 버튼, 개수에 sort 제외', () => {
    const h = r(createElement(LoanMobileFilter, { facets: FACETS, criteria: { ...C, sort: 'limitDesc', query: '햇살' }, onChange: () => {} }));
    expect(h).toContain('md:hidden'); expect(h).toMatch(/필터<span[^>]*>2<\/span>/);
    expect(loanActiveCount({ usage: null, inst: null, target: null, region: null, query: '', sort: 'limitAsc' })).toBe(0);
  });
});
