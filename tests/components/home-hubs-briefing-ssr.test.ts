import { readFileSync } from 'node:fs';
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

describe('홈 뉴스·준비중 모달·이모지', () => {
  it('홈 뉴스 제목, 준비중 모달 제목에 이모지 없음', () => {
    const news = readFileSync('app/(public)/_components/home-news.tsx', 'utf8');
    expect(news).toContain('>임장ON 브리핑<'); expect(news).not.toContain('📰');
    const modal = readFileSync('app/(public)/_components/soon-modal.tsx', 'utf8');
    expect(modal).toContain('title={`${topic} 정보는 곧 만나요`}'); expect(modal).not.toContain('🚧');
  });
  it('전세 발견 섹션·목록 필터·어린이집/학교 목록 소스에 이모지 없음', () => {
    const jd = readFileSync('app/(public)/jeonse-guarantee/[grntDvcd]/_components/jeonse-discovery-section.tsx', 'utf8');
    for (const l of ['오늘 등록된 실거래', '최고가 거래', '가장 많이 거래된 지역']) expect(jd).toContain(`"${l}"`);
    for (const e of ['🧾', '🔥', '🚀']) expect(jd).not.toContain(e);
    const lf = readFileSync('app/(public)/list/_components/list-filter-panel.tsx', 'utf8');
    expect(lf).not.toContain('🚇');
    for (const f of ['childcare', 'school']) expect(readFileSync(`app/(public)/${f}/page.tsx`, 'utf8')).not.toContain('📍');
    expect(readFileSync('app/(public)/childcare/page.tsx', 'utf8')).toContain('지역별 어린이집 찾기 →');
    expect(readFileSync('app/(public)/school/page.tsx', 'utf8')).toContain('지역별 학교 찾기 →');
  });
});

describe('홈 허브·브리핑 B안', () => {
  const t = r(createElement(TypeHub));
  it('실거래 허브: Section + 블록 행, 색 원 tint 없음', () => {
    expect(t).toContain('aria-labelledby="home-typehub-h"');
    expect(t).toContain('md:rounded-section');
    expect(t).toContain('first:border-t-0');
    for (const s of ['#ede9fe', '#dcfce7', 'rounded-full']) expect(t).not.toContain(s);
    for (const l of ['아파트 실거래가', '오피스텔 실거래가', '다세대 실거래가']) expect(t).toContain(l);
    for (const e of ['🏢', '🏬', '🏘️']) expect(t).not.toContain(e);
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
    expect(b).toContain('>오늘의 부동산 한입 브리핑<');
    for (const k of ['오늘 등록된 실거래', '최고가 거래', '최저가 거래', '가장 많이 거래된 지역', '최다 거래 평형']) expect(b).toContain(`>${k}<`);
    expect(b).toMatch(/<a [^>]*>구1<small/);
    for (const e of ['📈', '🧾', '🔥', '📉', '🚀', '💡', '📍']) expect(b).not.toContain(e);
    expect(r(createElement(MarketBriefing, { briefing: null }))).toBe('');
  });
  it('세 컴포넌트 모두 표면 그림자 없음', () => {
    expect([t, a, b].join('')).not.toMatch(/shadow-/);
  });
});
