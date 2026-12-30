import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

(globalThis as unknown as { React: typeof React }).React = React;

import { MapPin } from 'lucide-react';
import { FacilityDetailLayout, FacilityDetailHero, FacilitySidebar, MetaItem } from '@/app/(public)/_components/facility-detail-layout';
import { NearbyApartments } from '@/components/ui/nearby-apartments';
import type { NearbyApartment } from '@/lib/amenity/nearby';

const r = renderToStaticMarkup;

const APTS: NearbyApartment[] = [
  { id: 1n, name: '래미안 중랑', region: '서울특별시 중랑구', builtYear: 2016, households: 1234, saleLastPrice: 95000, jeonseLastDeposit: 52000, distanceMeters: 320 },
  { id: 2n, name: '면목 한신', region: '서울특별시 중랑구', builtYear: null, households: null, saleLastPrice: 61000, jeonseLastDeposit: null, distanceMeters: 780 },
];

describe('NearbyApartments base', () => {
  it('기본(card) 출력 스냅샷', () => {
    expect(r(createElement(NearbyApartments, { items: APTS }))).toMatchSnapshot();
  });
});

describe('FacilityDetailLayout', () => {
  it('PR4 셸 값, items-start 없음, 히어로 → 본문 → 사이드바', () => {
    const h = r(createElement(FacilityDetailLayout, { hero: createElement('header', null, 'H'), sidebar: createElement('div', null, 'S'), children: createElement('section', null, 'M') }));
    for (const c of ['max-w-[1180px] pb-16 md:px-6 md:pt-7', 'lg:grid-cols-[minmax(0,1fr)_280px]', 'lg:gap-5', '<div class="flex min-w-0 flex-col">', '<aside class="mt-2.5 md:mt-9 lg:mt-0 empty:hidden">']) expect(h).toContain(c);
    expect(h).not.toContain('items-start'); expect(h).not.toContain('_320px');
    expect(h.indexOf('H')).toBeLessThan(h.indexOf('<div class="flex min-w-0 flex-col">')); expect(h.indexOf('M')).toBeLessThan(h.indexOf('<aside'));
  });
});
describe('MetaItem', () => {
  it('lucide 아이콘(15, aria-hidden, text-muted) + 글자 span', () => {
    const h = r(createElement(MetaItem, { icon: MapPin, children: '서울특별시 중랑구 동일로 643' }));
    for (const c of ['class="lucide lucide-map-pin', 'aria-hidden="true"', 'shrink-0 text-muted', 'width="15"', '<span class="min-w-0 break-words group-hover/meta:underline">서울특별시 중랑구 동일로 643</span>']) expect(h).toContain(c);
    expect(h).toContain('inline-flex min-w-0 items-start gap-[5px]');
  });
});
describe('FacilityDetailHero', () => {
  const base = { breadcrumb: [{ label: '홈', href: '/' }, { label: '늘찬병원' }], title: '늘찬병원', meta: ['📍 서울특별시 중랑구 동일로 643, 화성빌딩 지하1, 2~8층 (면목동)', null, createElement('a', { href: 'tel:02-1644-0710' }, '📞 02-1644-0710')] };
  it('띠 안에 빵·eyebrow·h1·메타, 이모지 타일 없음', () => {
    const h = r(createElement(FacilityDetailHero, { ...base, eyebrow: '병원 · 2016년 개원' }));
    expect(h).toMatch(/^<div class="border-b border-line bg-surface">/);
    expect(h).toContain('<nav class="flex flex-wrap items-center gap-1.5 text-[13px] text-muted">');
    expect(h).toMatch(/text-brand[^"]*">병원 · 2016년 개원</); expect(h).toMatch(/<h1[^>]*>늘찬병원<\/h1>/);
    expect(h).toContain('<span class="min-w-0 break-words">📍 서울특별시 중랑구');
    expect(h.match(/class="min-w-0 break-words"/g)).toHaveLength(2);
    for (const bad of ['var(--color-', 'rounded-card', '🏥', 'h-16 w-16']) expect(h).not.toContain(bad);
  });
  it('badges가 모두 falsy이면 태그 줄 없음, 값이 있으면 그린다', () => {
    expect(r(createElement(FacilityDetailHero, { ...base, badges: [false, null] }))).not.toContain('mt-3 flex flex-wrap gap-2');
    expect(r(createElement(FacilityDetailHero, { ...base, badges: [false, createElement('span', { key: 'a' }, '태그')] }))).toContain('mt-3 flex flex-wrap gap-2');
  });
  it('stats·badges가 없으면 수치 띠·태그 줄 없음, 빈 breadcrumb면 nav 없음', () => {
    const h = r(createElement(FacilityDetailHero, base));
    expect(h).not.toContain('border-t border-fill'); expect(h).not.toContain('mt-3 flex flex-wrap gap-2');
    expect(r(createElement(FacilityDetailHero, { ...base, breadcrumb: [] }))).not.toContain('<nav');
  });
});
describe('FacilitySidebar', () => {
  it('바로가기 + 목록(태그·보조 줄) + 더보기, sticky, 블록 모양', () => {
    const h = r(createElement(FacilitySidebar, { anchors: [{ href: '#info', label: '기본 정보' }], list: { title: '같은 지역 병원', items: [{ key: '1', href: '/medical/hospital/11260/1', label: '서울특별시서울의료원', tag: '종합병원', prefetch: false }, { key: '2', href: '/x/2', label: '팔팔약국', sub: '서울특별시 중랑구 …' }], more: { href: '/medical/hospital?region=11260', label: '이 지역 병원 더보기 →' } } }));
    for (const c of ['sticky top-24', 'md:rounded-section md:border', '>바로가기</h3>', 'href="#info"', 'rounded-chip', 'border-t border-fill first:border-t-0', 'bg-fill text-ink-sub', '>종합병원<', 'text-[13px] text-muted', '>이 지역 병원 더보기 →</a>', 'break-words']) expect(h).toContain(c);
    expect(h).not.toContain('· 서울특별시서울의료원'); expect(h).not.toContain('var(--color-'); expect(h).not.toContain('shadow');
  });
  it('anchors만 → 바로가기만, list만 → 목록만', () => {
    const a = r(createElement(FacilitySidebar, { anchors: [{ href: '#info', label: '기본 정보' }] }));
    expect(a).toContain('>바로가기</h3>'); expect(a).not.toContain('더보기');
    const l = r(createElement(FacilitySidebar, { list: { title: '같은 지역 병원', items: [{ key: '1', href: '/x/1', label: 'A' }], more: { href: '/', label: '더보기 →' } } }));
    expect(l).not.toContain('바로가기'); expect(l).toContain('같은 지역 병원'); expect(l).toContain('>더보기 →</a>');
  });
  it('바로가기 블록이 같은 지역 목록보다 먼저', () => {
    const h = r(createElement(FacilitySidebar, { anchors: [{ href: '#info', label: '기본 정보' }], list: { title: '같은 지역 병원', items: [{ key: '1', href: '/x/1', label: 'A' }], more: { href: '/', label: 'M' } } }));
    expect(h.indexOf('>바로가기</h3>')).toBeGreaterThan(-1);
    expect(h.indexOf('>바로가기</h3>')).toBeLessThan(h.indexOf('같은 지역 병원'));
  });
  it('목록이 비고 앵커도 없으면 렌더하지 않음', () => {
    expect(r(createElement(FacilitySidebar, { list: { title: 'T', items: [], more: { href: '/', label: 'M' } } }))).toBe('');
  });
});
describe('NearbyApartments section', () => {
  it('section: DetailSection id="apt", 캡션 반경 1km, 행 border-fill, 출처', () => {
    const h = r(createElement(NearbyApartments, { items: APTS, variant: 'section' }));
    expect(h).toMatch(/<section[^>]*id="apt"/); expect(h).toContain('<h2 id="apt-h"'); expect(h).toContain('>주변 아파트 실거래가'); expect(h).not.toContain('🏠');
    expect(h).toMatch(/text-muted">반경 1km</); expect(h).toContain('전세 ');
    for (const c of ['md:rounded-section', 'border-t border-fill first:border-t-0', 'tabular-nums', 'break-words', '출처:']) expect(h).toContain(c);
    expect(h).not.toContain('var(--color-');
  });
  it('빈 목록이면 두 variant 모두 렌더하지 않음', () => {
    expect(r(createElement(NearbyApartments, { items: [], variant: 'section' }))).toBe(''); expect(r(createElement(NearbyApartments, { items: [] }))).toBe('');
  });
});
