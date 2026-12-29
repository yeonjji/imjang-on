import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push() {} }),
  useSearchParams: () => new URLSearchParams('sort=notice'),
}));

import { SubscriptionFilterPanel } from '@/app/(public)/subscription/_components/subscription-filter-panel';
import { SubscriptionSortChips } from '@/app/(public)/subscription/_components/subscription-sort-chips';
import { SubscriptionCard } from '@/app/(public)/subscription/_components/subscription-card';
import type { SubscriptionListItem } from '@/lib/subscription';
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
    for (const bad of ['var(--color-', 'rounded-xl', 'gap-6']) expect(h.replaceAll("var(--color-brand-line)", "")).not.toContain(bad);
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
    expect(h).toMatch(/aria-pressed="true" class="[^"]*bg-brand-soft[^"]*">마감임박순</);
    expect(h).toMatch(/aria-pressed="false" class="[^"]*bg-surface ring-1 ring-inset ring-line[^"]*">공고일순</);
    expect(h).not.toMatch(/bg-ink|bg-black/);
  });
});

describe('SubscriptionMobileFilterSheet', () => {
  it('흰 필터 줄 + 필터 버튼(개수 1: sort=notice)', () => {
    const h = r(createElement(SubscriptionMobileFilterSheet, { sidoList: SIDO }));
    expect(h).toContain('border-b border-line bg-surface px-4 py-2.5 md:hidden');
    expect(h).toMatch(/>필터<span[^>]*tabular-nums">1</);
    for (const bad of ['bg-brand px-4', 'text-white', 'var(--color-']) expect(h.replaceAll("var(--color-brand-line)", "")).not.toContain(bad);
  });
});

describe('SubscriptionCard 행', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date('2026-11-24T03:00:00Z')); });
  afterEach(() => vi.useRealTimers());
  const item = (o: Partial<SubscriptionListItem> = {}): SubscriptionListItem => ({ id: '42', name: '세종스마트시티 엘 수자인(L6블록, 꽃나루마을 16단지)', category: 'APT', regionName: '세종', receiptBegin: new Date('2026-11-23'), receiptEnd: new Date('2026-11-25'), totalSupply: 818, unitCount: 4, minPrice: 65400, maxPrice: 68000, minArea: 84, maxArea: 84, isRental: false, ...o });
  it('a > article, 상태(sub-d1) → 유형(neutral) 배지, 문구·값 그대로', () => {
    const h = r(createElement(SubscriptionCard, { item: item() }));
    expect(h).toMatch(/^<a [^>]*href="\/subscription\/42"[^>]*><article/);
    expect(h).toMatch(/bg-sub-d1-bg text-sub-d1[^>]*>접수중 · D-1<\/span><span class="[^"]*bg-fill text-ink-sub[^"]*">아파트</);
    for (const t of ['>세종 · 주택형 4개<', '>접수기간<', '>2026-11-23 ~ 2026-11-25<', '>분양가<', '>6.54억~6.8억<', '>총 공급<', '>818세대<']) expect(h).toContain(t);
    for (const c of ['min-w-0 break-words', 'grid grid-cols-3 gap-2', 'xl:grid-cols-[212px_130px_90px]', 'xl:grid-cols-[minmax(0,1fr)_auto]', 'border-b border-fill', 'hover:bg-fill-subtle']) expect(h).toContain(c);
    expect(h).toMatch(/<dd class="[^"]*xl:whitespace-nowrap">2026-11-23 ~ 2026-11-25<\/dd>/);
    expect(h.match(/xl:whitespace-nowrap/g)).toHaveLength(1);
    for (const bad of ['whitespace-nowrap text-sm', 'rounded-card', 'rounded-[14px]', 'var(--color-', 'bg-deal-jeonse-bg']) expect(h.replaceAll("var(--color-brand-line)", "")).not.toContain(bad);
    // Badge 자체는 12px(text-xs) 허용, 본문 요소에는 쓰지 않는다.
    expect(h).not.toMatch(/<(?:dt|dd|p|h3)[^>]*text-xs/);
  });
  it('임대·총 공급 없음·일정 없음 폴백 문구 그대로', () => {
    const h = r(createElement(SubscriptionCard, { item: item({ isRental: true, totalSupply: null, receiptBegin: null, receiptEnd: null, regionName: null, unitCount: 0 }) }));
    for (const t of ['>공급금액<', '>전용면적<', '>일정 미정<', '>지역 미정<', 'bg-sub-closed-bg']) expect(h).toContain(t);
    expect(h).not.toContain('주택형 0개');
  });
});

describe('청약 목록 페이지 구조(소스)', () => {
  const s = readFileSync(join(process.cwd(), 'app/(public)/subscription/page.tsx'), 'utf8');
  const l = readFileSync(join(process.cwd(), 'app/(public)/subscription/_components/subscription-list.tsx'), 'utf8');
  it('머리 띠·셸·범례·본문 열 FAQ', () => {
    for (const m of ['<PageHeader', '<ListBreadcrumb', 'eyebrow="청약·분양 통합"', 'title="청약 목록"', 'w-[260px]', 'showSort={false}', '상태 색', "'접수중 D-2 이상'", '<CategoryFaq category="subscription" variant="block" />', 'className="px-4 md:px-0"']) expect(s).toContain(m);
    const body = s.indexOf('<div className="min-w-0 flex-1">');
    expect(body).toBeGreaterThanOrEqual(0);
    expect(body).toBeLessThan(s.indexOf('<CategoryFaq'));
    for (const bad of ['var(--color-', 'w-[280px]', 'max-w-[1180px] px-6', 'rounded-card border']) expect(s.replaceAll("var(--color-brand-line)", "")).not.toContain(bad);
    expect(s).toContain('export const revalidate = 300;');
  });
  it('건수 줄·빈 문구·정렬 칩·행 블록', () => {
    for (const m of ['청약 공고 <span className="tabular-nums">', '조건에 맞는 청약 공고가 없습니다.', '<SubscriptionSortChips sort={sort} />', 'md:overflow-hidden', 'totalPages > 1', 'perPage: 20']) expect(l).toContain(m);
    for (const bad of ['var(--color-', 'flex flex-col gap-3']) expect(l.replaceAll("var(--color-brand-line)", "")).not.toContain(bad);
  });
});
