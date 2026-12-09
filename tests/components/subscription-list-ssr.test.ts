import { describe, it, expect, vi } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push() {} }),
  useSearchParams: () => new URLSearchParams('sort=notice'),
}));

import { SubscriptionFilterPanel } from '@/app/(public)/subscription/_components/subscription-filter-panel';
import { SubscriptionSortChips } from '@/app/(public)/subscription/_components/subscription-sort-chips';
import { SubscriptionMobileFilterSheet } from '@/app/(public)/subscription/_components/subscription-mobile-filter-sheet';

(globalThis as unknown as { React: typeof React }).React = React;

const r = (el: React.ReactElement) => renderToStaticMarkup(el);
const SIDO = [{ code: '11', sido: '서울', fullName: '서울특별시' }];

describe('SubscriptionFilterPanel', () => {
  it('그룹 구분선·42px 셀렉트, 문구 그대로, 옛 클래스 없음', () => {
    const h = r(createElement(SubscriptionFilterPanel, { sidoList: SIDO }));
    for (const t of ['>지역</h3>', '>청약 유형</h3>', '>접수 상태</h3>', '>정렬</h3>', '>시도 전체<', '>LH 사전청약<', '>마감임박순<', '>공고일순<']) expect(h).toContain(t);
    expect(h.match(/border-t border-fill py-3 first:border-t-0/g)).toHaveLength(4);
    expect(h).toContain('h-11 w-full rounded-field');
    for (const bad of ['var(--color-', 'rounded-xl', 'gap-6']) expect(h).not.toContain(bad);
  });
  it('showSort=false면 정렬 그룹 없음(사이드바), 초기화 버튼은 정렬이 기본값이 아니면 보임', () => {
    const h = r(createElement(SubscriptionFilterPanel, { sidoList: SIDO, showSort: false }));
    expect(h).not.toContain('>정렬</h3>');
    expect(h).not.toContain('>마감임박순<');
    expect(h).toContain('>필터 초기화<');
  });
});

describe('SubscriptionSortChips', () => {
  it('md부터, 활성 aria-pressed + brand-soft, 비활성 흰 면', () => {
    const h = r(createElement(SubscriptionSortChips, { sort: 'recent' }));
    expect(h).toMatch(/^<div class="hidden flex-wrap justify-end gap-1 md:flex">/);
    expect(h).toMatch(/aria-pressed="true"[^>]*>마감임박순</);
    expect(h).toMatch(/aria-pressed="false" class="[^"]*bg-surface ring-1 ring-inset ring-line[^"]*">공고일순</);
    expect(h).not.toMatch(/bg-ink|bg-black/);
  });
});

describe('SubscriptionMobileFilterSheet', () => {
  it('흰 필터 줄 + 필터 버튼(개수 1: sort=notice)', () => {
    const h = r(createElement(SubscriptionMobileFilterSheet, { sidoList: SIDO }));
    expect(h).toContain('border-b border-line bg-surface px-4 py-2.5 md:hidden');
    expect(h).toMatch(/>필터<span[^>]*tabular-nums">1</);
    for (const bad of ['bg-brand px-4', 'text-white', 'var(--color-']) expect(h).not.toContain(bad);
  });
});
