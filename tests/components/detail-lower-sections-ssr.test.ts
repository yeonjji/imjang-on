import { describe, it, expect, vi, afterEach } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SameFloorObservation } from '@/app/(public)/apt/[id]/_components/same-floor-observation';
import { FloorPremiumView } from '@/app/(public)/apt/[id]/_components/floor-premium';
import { TransactionFlagsView } from '@/app/(public)/apt/[id]/_components/transaction-flags';
import { NearbyPriceComparison } from '@/app/(public)/apt/[id]/_components/nearby-price-comparison';
import { NearbySubscriptions } from '@/app/(public)/apt/[id]/_components/nearby-subscriptions';

(globalThis as unknown as { React: typeof React }).React = React;

const r = (el: React.ReactElement) => renderToStaticMarkup(el);

const PAIR = { pyeong: 34, floor: 12, recentPrice: 120000, recentDate: '2026-11-02', prevPrice: 110000, prevDate: '2026-05-01', changePct: 9.1, days: 185 };
const FP = { pyeong: 34, pctPerFloor: 0.8, n: 42, r2: 0.31 };
const FLAGS = { cancelledCount12m: 3, anomalyCount12m: 2, topAnomaly: { pyeong: 34, date: '2026-10-01', price: 150000, deviationPct: 14.2 } };
const NEAR = [
  { id: '7', name: '자연앤자이2단지', address: '경기도 수원시 영통구 1', region: '경기도 수원시 영통구', distKm: 0.24, saleLastPrice: 90000, jeonseLastDeposit: 50000, wolseLastDeposit: null, wolseLastRent: null },
  { id: '8', name: '래미안', address: '경기도 수원시 영통구 2', region: '경기도 수원시 영통구', distKm: 0.5, saleLastPrice: 80000, jeonseLastDeposit: null, wolseLastDeposit: null, wolseLastRent: null },
];
const BASELINE = { ageLabel: '5~10년', label: '수원시', rows: [{ pyeong: 34, diffPct: 5.2, ppa: 1500, regionMedian: 1400, regionCount: 120 }] };
const SUBS = [{ id: '3', name: '수원 래미안', category: 'APT', regionName: '수원시', receiptBegin: new Date('2099-01-01'), receiptEnd: new Date('2099-01-05'), totalSupply: 10, unitCount: 10, minPrice: 50000, maxPrice: 60000, minArea: 59, maxArea: 84, isRental: false }];

describe('detail lower sections', () => {
  afterEach(() => { vi.useRealTimers(); });

  it.each([
    ['SameFloorObservation', SameFloorObservation, { id: 'same-floor', pair: PAIR }, 'same-floor-h'],
    ['FloorPremiumView', FloorPremiumView, { id: 'floor-premium', data: FP }, 'floor-premium-h'],
    ['TransactionFlagsView', TransactionFlagsView, { id: 'data-notes', data: FLAGS }, 'data-notes-h'],
  ])('%s: DetailSection, 토큰만', (_n, C, props, tid) => {
    const h = r(createElement(C as never, props as never));
    expect(h).toContain(`aria-labelledby="${tid}"`);
    expect(h).toContain('md:rounded-section');
    expect(h).not.toContain('var(--color-');
    expect(h).not.toContain('text-xs');
  });

  it('동일 조건 안내 문장은 14px(text-sm), 13px 캡션 아님', () => {
    const h = r(createElement(SameFloorObservation as never, { id: 'same-floor', pair: PAIR } as never));
    expect(h).toMatch(/<p class="mt-2 text-sm text-muted">같은 평형/);
    expect(h).not.toContain('text-[13px]');
  });

  it('FloorPremium·TransactionFlags 메타 캡션은 13px', () => {
    expect(r(createElement(FloorPremiumView as never, { data: FP } as never))).toContain('text-[13px]');
    expect(r(createElement(TransactionFlagsView as never, { data: FLAGS } as never))).toContain('text-[13px]');
  });

  it('NearbySubscriptions: 상태 배지는 sub-* 톤(마감일 sub-today, 접수중 sub-open, 예정 sub-upcoming, 마감 sub-closed)', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-09T03:00:00Z'));
    const day = 86400000;
    const mk = (b: number, e: number) => [{ ...SUBS[0], receiptBegin: new Date(Date.now() + b * day), receiptEnd: new Date(Date.now() + e * day) }];
    const h = (items: unknown) => r(createElement(NearbySubscriptions, { items, scopeLabel: 'x', sido: '경기' } as never));
    expect(h(mk(-5, 10))).toContain('bg-sub-open-bg text-sub-open');
    expect(h(mk(-5, 0))).toContain('bg-sub-today-bg text-sub-today');
    expect(h(mk(5, 10))).toContain('bg-sub-upcoming-bg text-sub-upcoming');
    expect(h(mk(-10, -5))).toContain('bg-sub-closed-bg text-sub-closed');
    expect(h(mk(-5, 10))).not.toMatch(/bg-deal-jeonse-bg|bg-fill text-ink-sub/);
  });

  it.each([
    [SameFloorObservation, { pair: null }],
    [FloorPremiumView, { data: null }],
    [TransactionFlagsView, { data: null }],
    [NearbyPriceComparison, { items: [], slug: 'apt' }],
    [NearbySubscriptions, { items: [], scopeLabel: 'x', sido: '경기' }],
  ])('데이터 없으면 빈 문자열 %#', (C, p) => {
    expect(r(createElement(C as never, p as never))).toBe('');
  });

  it('NearbyPriceComparison: 세그먼트 + 행 구분선, 링크·문구 그대로', () => {
    const h = r(createElement(NearbyPriceComparison, { id: 'nearby', items: NEAR, slug: 'apt', baseline: BASELINE } as never));
    expect(h).toContain('aria-labelledby="nearby-h"');
    expect(h).toMatch(/role="group" aria-label="거래유형"/);
    expect(h).toMatch(/aria-pressed="true"[^>]*>전체</);
    expect(h).toContain('href="/apt/7"');
    expect(h).toContain('border-t border-fill');
    expect(h).toContain('34평');
    expect(h).not.toContain('shadow-sm');
    expect(h).not.toMatch(/(?:text|bg|border)-\[var\(--color-/); // 세그먼트 선택 그림자의 var()는 컴포넌트 고유
    expect(h).not.toContain('text-xs');
  });

  it('NearbySubscriptions: 지역 라벨은 caption, 더보기 링크 문구 그대로', () => {
    const h = r(createElement(NearbySubscriptions, { id: 'subscriptions-nearby', items: SUBS, scopeLabel: '수원시', sido: '경기' } as never));
    expect(h).toMatch(/<h2 id="subscriptions-nearby-h"[^>]*>이 지역 청약<\/h2><p class="text-sm text-muted">수원시<\/p>/);
    expect(h).toContain('경기 청약 더보기 →');
    expect(h).toContain('text-brand');
    expect(h).not.toContain('var(--color-');
  });
});
