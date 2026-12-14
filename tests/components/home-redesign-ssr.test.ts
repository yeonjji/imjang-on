import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { HomeFeaturedAnalysis } from '@/app/(public)/_components/home-featured-analysis';
import { HomePurposeCards } from '@/app/(public)/_components/home-purpose-cards';
import { HomeDataSources } from '@/app/(public)/_components/home-data-sources';
import { HomeRecommendedGuides } from '@/app/(public)/_components/home-recommended-guides';

(globalThis as unknown as { React: typeof React }).React = React;
const r = (el: React.ReactElement) => renderToStaticMarkup(el);
const DEMO_TAGS = ['유지', '변경', '신규'];

describe('데이터로 읽는 부동산', () => {
  const h = r(createElement(HomeFeaturedAnalysis));
  it('막대는 비율만큼 폭을 갖고, 같은 수치가 표로도 읽힌다', () => {
    expect(h).toContain('width:73.5%');
    expect(h).toContain('width:29.7%');
    expect(h).toMatch(/<table[^>]*>[\s\S]*<caption[^>]*>[\s\S]*<\/caption>/);
    expect(h).toContain('189,914곳');
    expect(h).toContain('73.5%');
  });
  it('집계 대상(임장ON 등록 건물)·기간·제외·집계일·출처·원문 링크', () => {
    for (const t of ['임장ON 등록 건물 중 1년간 매매 0건 비율', '임장ON에 등록된 건물', '2025년 10월 ~ 2026년 9월 계약 매매', '해제된 거래', '2026-11-12', '국토교통부 실거래가 공개시스템']) expect(h).toContain(t);
    expect(h).toContain('href="/guide/빌라오피스텔시세거래가드문집은어떻게판단할까"');
  });
});

describe('목적별 카드', () => {
  const h = r(createElement(HomePurposeCards));
  it('카드 4개의 제목·경로·링크 문구는 그대로다', () => {
    for (const href of ['/list', '/subscription', '#housing-cost', '#life']) expect(h).toContain(`href="${href}"`);
    for (const t of ['우리 동네 집값', '청약 기회 찾기', '내 주거비 계산', '동네 생활환경']) expect(h).toContain(t);
    for (const t of ['실거래가 보기', '청약 일정 보기', '계산해 보기', '생활시설 보기']) expect(h).toContain(t);
  });
  // 2026-12-14 D안: 히어로 왼쪽 빈자리로 올라가면서 독립 섹션(제목)이 없어졌다.
  it('독립 섹션 제목 없이 히어로용 바로가기로만 그린다', () => {
    expect(h).not.toContain('어떤 정보를 찾고 계세요?');
    expect(h).not.toContain('<section');
    expect(h).not.toContain('aria-labelledby');
  });
});

describe('데이터 출처·갱신 안내', () => {
  const h = r(createElement(HomeDataSources));
  it('갱신 표와 /about·/data-source 링크', () => {
    expect(h).toContain('매일 2회');
    expect(h).toContain('국립중앙의료원');
    expect(h).toContain('href="/about"');
    expect(h).toContain('href="/data-source"');
  });
});

describe('추천 가이드', () => {
  const guides = [
    { slug: 'a', title: '실거래가, 숫자 그대로 읽으면 틀리는 세 가지', summary: '요약 A', label: '실거래' },
    { slug: 'b', title: '특별공급, 유형별로 실제 경쟁은 얼마나 될까', summary: '요약 B', label: '청약' },
  ];
  it('실제 제목·요약·상세 링크, 없으면 섹션 숨김', () => {
    const h = r(createElement(HomeRecommendedGuides, { guides }));
    expect(h).toContain('href="/guide/a"');
    expect(h).toContain('요약 B');
    expect(h).toContain('>청약<');
    expect(r(createElement(HomeRecommendedGuides, { guides: [] }))).toBe('');
  });
});

describe('시안 표시는 운영 화면에 없다', () => {
  it('유지·변경·신규 배지 문구가 섹션에 나오지 않는다', () => {
    const all = [r(createElement(HomeFeaturedAnalysis)), r(createElement(HomePurposeCards)), r(createElement(HomeDataSources))].join('');
    for (const t of DEMO_TAGS) expect(all).not.toMatch(new RegExp(`>\\s*${t}(\\s*·[^<]*)?\\s*<`));
  });
});

describe('리뷰 M-2·M-8', () => {
  it('새 섹션에 13px·12px 한글 글씨 없음(PRODUCT.md 14px)', () => {
    const all = [r(createElement(HomeFeaturedAnalysis)), r(createElement(HomeDataSources)),
      r(createElement(HomeRecommendedGuides, { guides: [{ slug: 'a', title: 't', summary: 's', label: '실거래' }] }))].join('');
    expect(all).not.toContain('text-[13px]');
    expect(all).not.toContain('text-xs');
  });
  it('약국은 동네 비교 기능이 없어 비교 문구에서 뺀다', () => {
    expect(r(createElement(HomePurposeCards))).not.toContain('약국');
  });
});

describe('B안 레이아웃', () => {
  const purpose = r(createElement(HomePurposeCards));
  it('목적별: 히어로 안 2×2 작은 카드(구분선 위, 흰 카드·1px 선·14px 모서리, brand-soft 아이콘 칸)', () => {
    for (const c of ['grid-cols-2', 'border-t', 'border-fill', 'rounded-card', 'border-line', 'bg-surface', 'bg-brand-soft', 'text-brand', 'text-[15px]', 'text-ink', 'text-[13px]', 'text-muted']) expect(purpose).toContain(c);
    expect(purpose).not.toContain('md:grid-cols-4');
    expect(purpose).toContain('›');
  });
  const fa = r(createElement(HomeFeaturedAnalysis));
  it('대표 분석: Section + 블록, 막대는 토큰색', () => {
    expect(fa).toContain('md:rounded-section'); expect(fa).toContain('md:p-7');
    expect(fa).toContain('bg-brand-soft');
    expect(fa).toContain('bg-fill');
    for (const hex of ['#e2ebf8', '#93b4ee']) expect(fa).not.toContain(hex);
    expect(fa).toContain('href="/guide"');
  });
  it('추천 가이드: 카드 그리드 → 블록 안 행', () => {
    const g = r(createElement(HomeRecommendedGuides, { guides: [{ slug: 'a', title: 't', summary: 's', label: '실거래' }, { slug: 'b', title: 't2', summary: 's2', label: '청약' }] }));
    expect(g).toContain('md:rounded-section'); expect(g).toContain('first:border-t-0');
    expect(g).not.toContain('lg:grid-cols-4'); expect(g).not.toContain('rounded-card');
  });
  it('출처 안내: 혼자 서는 subtle 블록', () => {
    const d = r(createElement(HomeDataSources));
    expect(d.startsWith('<section')).toBe(true);
    for (const c of ['bg-fill-subtle', 'border-y', 'md:rounded-section', 'aria-labelledby="home-sources-h"']) expect(d).toContain(c);
  });
  it('네 섹션 모두 표면 그림자·var() 표기 없음', () => {
    const all = [purpose, fa, r(createElement(HomeDataSources))].join('');
    expect(all).not.toMatch(/shadow-/); expect(all).not.toContain('var(--color-');
  });
});
