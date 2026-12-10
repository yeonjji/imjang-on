import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { NearbySubway } from '@/components/ui/nearby-subway';
import { NearbyInfra } from '@/components/ui/nearby-infra';
import { MainSourceBlock } from '@/components/ui/main-source-block';
import { RelatedGuidesView } from '@/app/(public)/_components/related-guides';
import type { InfraCategory } from '@/lib/amenity/infra';
import type { NearbySubwayResult } from '@/lib/subway/nearby';

(globalThis as unknown as { React: typeof React }).React = React;
const r = (e: ReactElement) => renderToStaticMarkup(e);

const SUBWAY: NearbySubwayResult = {
  stations: [{ id: 's1', name: '광교중앙(아주대)', lines: ['신분당선'], isTransfer: false, distanceMeters: 106 }],
  fallback: false,
};
const INFRA: InfraCategory[] = [
  { key: 'hospital', label: '병원', icon: '🏥', capped: true, radiusLabel: '반경 500m', items: [{ id: 'h1', name: '광교밴스의원', sub: '의원', distanceMeters: 177, href: '/medical/hospital/41117/1' }] },
];
const GUIDES = [{ id: 1n, slug: 'a', title: '가이드 A' }];

describe('공용 섹션 variant', () => {
  it.each([
    ['NearbySubway', () => createElement(NearbySubway, { data: SUBWAY, variant: 'section' }), 'subway', 'subway-h', '🚇 근처 지하철역'],
    ['NearbyInfra', () => createElement(NearbyInfra, { categories: INFRA, variant: 'section' }), 'poi', 'poi-h', '주변 생활 인프라'],
  ])('%s section: DetailSection·id 유지·fill 칩', (_n, el, id, tid, title) => {
    const h = r(el());
    expect(h).toMatch(new RegExp(`id="${id}"`));
    expect(h).toContain(`<h2 id="${tid}"`);
    expect(h).toContain(title);
    for (const c of ['md:rounded-section', 'rounded-chip bg-fill']) expect(h).toContain(c);
  });

  it('NearbyInfra section: 상자는 rounded-card border-fill bg-surface', () => {
    expect(r(createElement(NearbyInfra, { categories: INFRA, variant: 'section' }))).toContain('rounded-card border border-fill bg-surface p-3.5');
  });

  it.each([
    ['NearbySubway', () => createElement(NearbySubway, { data: SUBWAY })],
    ['NearbyInfra', () => createElement(NearbyInfra, { categories: INFRA })],
    ['MainSourceBlock', () => createElement(MainSourceBlock, { id: 'molit-rtms' })],
  ])('%s 기본 variant는 지금 마크업(다른 템플릿 보호)', (_n, el) => {
    const h = r(el());
    expect(h).not.toContain('md:rounded-section');
    expect(h).toContain('var(--color-');
  });

  // 기본 출력 바이트 단위 고정: 스냅샷은 변경 전(base) 코드에서 생성했다.
  it.each([
    ['NearbySubway', () => createElement(NearbySubway, { data: SUBWAY })],
    ['NearbySubway fallback', () => createElement(NearbySubway, { data: { ...SUBWAY, fallback: true } })],
    ['NearbyInfra', () => createElement(NearbyInfra, { categories: INFRA })],
    ['MainSourceBlock', () => createElement(MainSourceBlock, { id: 'molit-rtms', className: 'mt-4' })],
    ['RelatedGuidesView', () => createElement(RelatedGuidesView, { items: GUIDES, className: 'mt-4' })],
  ])('%s 기본 출력 스냅샷', (_n, el) => {
    expect(r(el())).toMatchSnapshot();
  });

  it('MainSourceBlock section: fill-subtle 블록, 모바일 꽉 참, 문구 그대로', () => {
    const h = r(createElement(MainSourceBlock, { id: 'molit-rtms', variant: 'section' }));
    for (const c of ['bg-fill-subtle', 'border-y', 'md:rounded-section', 'md:mt-9', 'bg-brand-soft text-brand-strong']) expect(h).toContain(c);
    for (const s of ['메인 데이터 출처', '공공데이터', '국토교통부', '전체 출처 →']) expect(h).toContain(s);
    expect(h).not.toContain('var(--color-');
  });

  it('빈 데이터면 두 variant 모두 렌더하지 않음', () => {
    expect(r(createElement(NearbySubway, { data: { stations: [], fallback: false }, variant: 'section' }))).toBe('');
    expect(r(createElement(NearbyInfra, { categories: [], variant: 'section' }))).toBe('');
  });
});
