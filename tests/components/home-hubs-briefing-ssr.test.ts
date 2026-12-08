import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TypeHub } from '@/app/(public)/_components/type-hub';
import { AmenityHub } from '@/app/(public)/_components/amenity-hub';
import { MarketBriefing } from '@/app/(public)/_components/market-briefing';
import type { MarketBriefing as MarketBriefingData } from '@/lib/briefing';

(globalThis as unknown as { React: typeof React }).React = React;
const r = (el: React.ReactElement) => renderToStaticMarkup(el);

const region = (n: number) => ({ code: `1100${n}00000`, sigunguCode: `1100${n}`, sido: '서울특별시', label: `구${n}` });
const FIXTURE: MarketBriefingData = {
  refDate: '2026-12-08',
  isFallback: false,
  summary: {
    txCount: 1234,
    highest: { propertyId: '1', slug: 'apt', propertyName: '가단지', regionLabel: '강남구', amountManwon: 300000 },
    lowest: { propertyId: '2', slug: 'villa', propertyName: '나빌라', regionLabel: '도봉구', amountManwon: 5000 },
    topRegion: { ...region(1), count: 99 },
    topAreaBand: { label: '전용 60~85㎡', count: 50, areaRange: '60-85' as never },
  },
  popularRegions: [1, 2, 3, 4, 5].map((n) => ({ ...region(n), count: 100 - n * 10 })),
  surgeRegions: [1, 2].map((n) => ({ ...region(n), recent: 40 + n, prev: 20, changePct: 100 + n })),
  hashtags: ['#a', '#b', '#c'],
};

describe('홈 허브·브리핑 B안', () => {
  const t = r(createElement(TypeHub));
  it('실거래 허브: Section + 블록 행, 색 원 tint 없음', () => {
    expect(t).toContain('aria-labelledby="home-typehub-h"');
    expect(t).toContain('md:rounded-section');
    expect(t).toContain('first:border-t-0');
    for (const s of ['#ede9fe', '#dcfce7', 'rounded-full']) expect(t).not.toContain(s);
    for (const href of ['/list?type=apt', '/list?type=officetel', '/list?type=villa']) expect(t).toContain(`href="${href}"`);
  });
  const a = r(createElement(AmenityHub));
  it('생활권 허브: id=life 앵커, 그룹=행, 항목=fill 칩', () => {
    expect(a).toContain('id="life"');
    expect(a).toContain('scroll-mt-24');
    expect(a).toContain('md:mt-0');
    expect(a).toMatch(/rounded-chip[^"]*bg-fill/);
    expect(a).toContain('전체 보기"');
  });
  const b = r(createElement(MarketBriefing, { briefing: FIXTURE }));
  it('브리핑: 타일 5칸 한 블록, 인기·발견 두 블록, 토큰색', () => {
    expect(b).toContain('aria-labelledby="home-briefing-h"');
    expect((b.match(/md:rounded-section/g) ?? []).length).toBe(3);
    for (const c of ['md:border-l', 'border-fill', 'grid-cols-2', 'text-deal-jeonse', 'bg-brand']) expect(b).toContain(c);
    for (const s of ['border-dashed', '#e8f8f1', 'bg-[var(--color-sky-soft)]']) expect(b).not.toContain(s);
    expect(b).toContain('📈');
    expect(r(createElement(MarketBriefing, { briefing: null }))).toBe('');
  });
  it('세 컴포넌트 모두 표면 그림자 없음', () => {
    expect([t, a, b].join('')).not.toMatch(/shadow-/);
  });
});
