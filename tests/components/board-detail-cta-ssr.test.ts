import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { MarketBriefing } from '@/lib/briefing';
import type { SubscriptionTeaser } from '@/lib/board/detail-teasers';

vi.mock('@/lib/board/detail-teasers', () => ({
  getTransactionTeaser: vi.fn(),
  getSubscriptionTeaser: vi.fn(),
}));

import { getTransactionTeaser, getSubscriptionTeaser } from '@/lib/board/detail-teasers';
import { BoardDetailCta } from '@/app/(public)/board/[id]/_components/board-detail-cta';

// vitest(esbuild)는 classic JSX 런타임이라 전역 React shim이 필요하다.(related-guides-ssr.test.ts와 동일)
(globalThis as unknown as { React: typeof React }).React = React;

const tx = vi.mocked(getTransactionTeaser);
const sub = vi.mocked(getSubscriptionTeaser);

const briefing: MarketBriefing = {
  refDate: '2026-12-08',
  isFallback: false,
  summary: {
    txCount: 127,
    highest: {
      propertyId: '1',
      slug: 'apt',
      propertyName: '영통 테스트 단지',
      regionLabel: '수원시 영통구',
      amountManwon: 216500,
    },
    lowest: null,
    topRegion: { code: '26305', sigunguCode: '26305', sido: '부산광역시', label: '북구', count: 25 },
    topAreaBand: null,
  },
  popularRegions: [],
  surgeRegions: [],
  hashtags: [],
};

const subscription: SubscriptionTeaser = {
  status: 'OPEN',
  item: {
    id: '1',
    name: '호반써밋 에디션 위례',
    category: 'APT',
    regionName: '경기',
    receiptBegin: new Date('2026-12-07T00:00:00Z'),
    receiptEnd: new Date('2026-12-09T00:00:00Z'),
    totalSupply: null,
    unitCount: 0,
    minPrice: null,
    maxPrice: null,
    minArea: null,
    maxArea: null,
    isRental: false,
  },
};

const r = (el: React.ReactElement) => renderToStaticMarkup(el);

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-09T03:00:00Z'));
  tx.mockResolvedValue(briefing);
  sub.mockResolvedValue(subscription);
});
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe('BoardDetailCta SSR', () => {
  it('grid(기본) 출력 스냅샷 — /board 보호', async () => {
    expect(r(await BoardDetailCta())).toMatchSnapshot();
  });

  it('stack: 세로 쌓기 블록, 모바일 띠 + md 둥근 블록, 문구 그대로', async () => {
    const h = r(await BoardDetailCta({ variant: 'stack' }));
    expect(h).toMatch(/^<section class="flex flex-col gap-2.5 md:gap-3">/);
    expect(h.match(/border-y border-line bg-surface px-4 py-5 md:rounded-section md:border md:p-\[18px\]/g)).toHaveLength(2);
    for (const t of ['>오늘의 실거래가<', '12월 8일 수집 기준', '신고 건수', '127건', '최다 거래 지역', '북구 (25건)', '실거래가 보기 →', '>가장 가까운 청약<', '호반써밋 에디션 위례', '청약 일정 보기 →', '금융정보도 둘러보세요', '바로가기 →']) expect(h).toContain(t);
    for (const e of ['📊', '🏠', '💳']) expect(h).not.toContain(e);
    expect(h).toContain('text-[13px] text-muted">12월 8일 수집 기준');
    for (const bad of ['sm:grid-cols-2', 'mt-12', 'rounded-card']) expect(h).not.toContain(bad);
  });

  it('stack: 티저 둘 다 없으면 금융 링크만', async () => {
    tx.mockResolvedValueOnce(null);
    sub.mockResolvedValueOnce(null);
    const h = r(await BoardDetailCta({ variant: 'stack' }));
    expect(h).not.toContain('오늘의 실거래가');
    expect(h).not.toContain('가장 가까운 청약');
    expect(h).toContain('금융정보도 둘러보세요'); expect(h).not.toContain('💳');
  });
});
