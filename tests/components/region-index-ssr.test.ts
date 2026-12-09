import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';

(globalThis as unknown as { React: typeof React }).React = React;

import { RegionIndex } from '@/app/(public)/_components/region-index';

const r = renderToStaticMarkup;
const G = [{ sido: '서울특별시', items: [{ sigunguCode: '11710', sigungu: '송파구', count: 1234 }, { sigunguCode: '11680', sigungu: '강남구', count: 0 }] }];

describe('RegionIndex', () => {
  it('시도별 Section + 블록 안 셀 그리드, 개수 13px muted', () => {
    const h = r(createElement(RegionIndex, { groups: G, hrefBase: '/childcare', gridClassName: 'sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5' }));
    expect(h).toContain('<h2 id="region-sido-0"'); expect(h).toContain('서울특별시');
    expect(h).toMatch(/<a class="[^"]*rounded-card border border-fill[^"]*" href="\/childcare\/11710"/);
    for (const c of ['md:rounded-section', 'grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5', 'text-[13px] text-muted tabular-nums', 'md:mt-8']) expect(h).toContain(c);
    expect(h).toContain('>1,234<'); expect(h).toContain('>0<');
    expect(h).toContain('>송파구</span>'); expect(h).toContain('>강남구</span>');
    expect(h).toContain('min-w-0 break-keep font-semibold text-ink');
    for (const bad of ['rounded-xl', 'var(--color-', 'text-xs']) expect(h).not.toContain(bad);
  });
  it('학교 hrefBase', () => {
    const h = r(createElement(RegionIndex, { groups: G, hrefBase: '/school', gridClassName: 'sm:grid-cols-3 md:grid-cols-5' }));
    expect(h).toContain('href="/school/11710"');
  });
  it('그룹이 없으면 빈 목록(페이지는 머리 띠만)', () => {
    expect(r(createElement(RegionIndex, { groups: [], hrefBase: '/school', gridClassName: 'md:grid-cols-5' }))).not.toContain('<section');
  });
});

describe('지역 인덱스 페이지 소스', () => {
  const read = (p: string) => readFileSync(p, 'utf8');
  const cc = read('app/(public)/childcare/regions/page.tsx');
  const sc = read('app/(public)/school/regions/page.tsx');
  it('PageHeader·RegionIndex·hrefBase·gridClassName', () => {
    for (const s of [cc, sc]) {
      expect(s).toContain('<PageHeader'); expect(s).toContain('<RegionIndex');
      expect(s).not.toContain('var(--color-'); expect(s).not.toContain('rounded-xl');
    }
    expect(cc).toContain('hrefBase="/childcare"');
    expect(sc).toContain('hrefBase="/school"');
    expect(cc).toContain("'sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5'");
    expect(sc).toContain("'sm:grid-cols-3 md:grid-cols-5'");
  });
  it('문구·metadata·revalidate가 그대로', () => {
    expect(cc).toContain("{ label: '어린이집찾기', href: '/childcare' }");
    expect(cc).toContain("{ label: '지역별' }");
    expect(cc).toContain('title="지역별 어린이집"');
    expect(cc).not.toContain('description=');
    expect(cc).toContain('export const revalidate = 21_600;');
    expect(sc).toContain("{ label: '학교찾기', href: '/school' }");
    expect(sc).toContain('title="지역별 학교 찾기"');
    expect(sc).toContain('description="시·군·구를 선택하면 해당 지역의 학교 목록으로 이동합니다."');
    expect(sc).toContain('export const revalidate = 86_400;');
    expect(cc).toContain("title: '지역별 어린이집'");
    expect(sc).toContain("title: '지역별 학교 찾기 — 전국 시군구'");
  });
});
