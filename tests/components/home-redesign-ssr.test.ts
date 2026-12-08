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
  it('카드 4개가 실제 경로로 간다', () => {
    for (const href of ['/list', '/subscription', '#housing-cost', '#life']) expect(h).toContain(`href="${href}"`);
    for (const t of ['우리 동네 집값', '청약 기회 찾기', '내 주거비 계산', '동네 생활환경']) expect(h).toContain(t);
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
