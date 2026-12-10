import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { LoanCard } from '@/app/(public)/finance/_components/loan-card';
import type { LoanSummary } from '@/lib/loan/list';

// 컴포넌트는 자동 JSX 런타임을 쓰지만 vitest(esbuild)는 classic 런타임으로 변환해
// React.createElement를 전역에서 찾는다. (loan-explorer-ssr.test.ts와 동일 shim)
(globalThis as unknown as { React: typeof React }).React = React;

const base: LoanSummary = {
  seq: 1,
  finprdnm: '햇살론유스',
  ofrinstnm: '서민금융진흥원',
  instCtg: '공공기관',
  lnlmt: 1200,
  irt: '3.5',
  usageTags: ['생계'],
  targetTags: [],
  regionTags: [],
  operPeriod: '상시',
};

describe('LoanCard SSR', () => {
  it('행: a > article 2열 그리드(오른쪽 한도 칸), 구분선 fill', () => {
    const html = renderToStaticMarkup(createElement(LoanCard, { item: base }));
    expect(html).toMatch(/^<a class="block border-t border-fill first:border-t-0 hover:bg-fill-subtle" href="\/finance\/1"><article class="grid grid-cols-\[minmax\(0,1fr\)_auto\]/);
    expect(html).toMatch(/<div class="min-w-0"><h3 class="[^"]*break-words[^"]*">햇살론유스<\/h3>/);
    expect(html).toMatch(/>한도<\/span><b [^>]*tabular-nums[^>]*>1,200만원<\/b>/);
    // text-xs(12px)는 Badge에만 허용 → 태그를 뺀 렌더에서 검사
    const noTags = renderToStaticMarkup(createElement(LoanCard, { item: { ...base, usageTags: [] } }));
    for (const bad of ['truncate', 'var(--color-', 'rounded-card']) expect(html).not.toContain(bad);
    expect(noTags).not.toContain('text-xs');
  });

  it('자금용도 태그는 usageTagTone 색, 한도 없으면 오른쪽 칸 없음', () => {
    const html = renderToStaticMarkup(createElement(LoanCard, { item: { ...base, usageTags: ['생계', '학자금', '의료비'], lnlmt: null } }));
    expect(html).toContain('bg-sub-start-bg text-sub-start">생계'); expect(html).toContain('bg-loan-edu-bg text-loan-edu">학자금');
    expect(html).toContain('bg-fill text-ink-sub">의료비'); expect(html).not.toContain('>한도<');
  });

  it('용도 배지가 없는 상품은 태그 줄 없이, 있는 상품은 태그 줄과 함께 렌더된다', () => {
    const html = renderToStaticMarkup(
      createElement(LoanCard, { item: { ...base, usageTags: [] } }),
    );
    expect(html).toContain('햇살론유스');
    expect(html).not.toContain('mt-1.5 flex flex-wrap gap-1');
    const withTags = renderToStaticMarkup(
      createElement(LoanCard, { item: { ...base, usageTags: ['생계'] } }),
    );
    expect(withTags).toContain('mt-1.5 flex flex-wrap gap-1');
  });

  it('기본 정보(기관·금리·한도·운영기간)를 그대로 렌더한다', () => {
    const html = renderToStaticMarkup(createElement(LoanCard, { item: base }));
    expect(html).toContain('서민금융진흥원');
    expect(html).toContain('공공기관');
    expect(html).toContain('금리 3.5%');
    expect(html).toContain('1,200');
    expect(html).toContain('상시');
    expect(html).toContain('href="/finance/1"');
  });
});
