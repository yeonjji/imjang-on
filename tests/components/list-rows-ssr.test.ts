import { describe, it, expect, vi } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

(globalThis as unknown as { React: typeof React }).React = React;

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push() {} }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/lib/property', async (orig) => ({
  ...(await orig<typeof import('@/lib/property')>()),
  getPropertyList: vi.fn(),
}));

import { getPropertyList } from '@/lib/property';
import type { PropertyListItem } from '@/lib/property';
import { propertyTypeTone } from '@/components/ui/badge';
import { PropertyListCard, LIST_ROW_GRID } from '@/app/(public)/list/_components/property-list-card';
import { InfinitePropertyList } from '@/app/(public)/list/_components/infinite-property-list';
import { PropertyList } from '@/app/(public)/list/_components/property-list';
import { ListSkeleton } from '@/app/(public)/list/_components/list-skeleton';
import { AdSlot } from '@/app/(public)/list/_components/ad-slot';

const r = (el: React.ReactElement) => renderToStaticMarkup(el);
const text = (h: string) => h.replace(/<!-- -->/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

const ITEM: PropertyListItem = { id: '1', propertyType: 'APARTMENT', name: '금빛타운', builtYear: 1995, households: 518, areaTypes: [84.9],
  txCount12m: 17, saleCount12m: 13, saleLastPrice: 22900, saleAvgPrice12m: 22000, jeonseCount12m: 2, jeonseLastDeposit: 22000, jeonseAvgDeposit12m: 21000,
  wolseCount12m: 2, wolseLastDeposit: 1000, wolseLastRent: 75, region: { fullName: '대구광역시 북구' } } as PropertyListItem;

describe('목록 행 B안', () => {
  it('행: 표 그리드·xl:contents·sr-only 라벨·유형 태그', () => {
    const h = r(createElement(PropertyListCard, { property: ITEM }));
    expect(h).toContain('<article'); expect(h).toContain(LIST_ROW_GRID); expect(h).toContain('xl:contents');
    expect(h.match(/xl:sr-only/g)!.length).toBeGreaterThanOrEqual(4);
    expect(h).toMatch(/bg-ptype-apt-bg text-ptype-apt[^"]*"[^>]*>아파트/);
    for (const bad of ['bg-[#eff6ff]', 'rounded-[14px]', 'min-w-[8rem]', 'var(--color-', 'rounded-card']) expect(h).not.toContain(bad);
    const t = text(h);
    for (const s of ['12개월 거래 17건', '매매 13건', '전세 2건', '월세 2건', '대구광역시 북구 · 1995년']) expect(t).toContain(s);
  });
  it('주거유형 태그 색: 오피스텔 보라·연립다세대 청록·미지정은 중립', () => {
    const tag = (t: string) => r(createElement(PropertyListCard, { property: { ...ITEM, propertyType: t } as PropertyListItem }));
    expect(tag('OFFICETEL')).toMatch(/bg-ptype-offi-bg text-ptype-offi[^"]*"[^>]*>오피스텔/);
    expect(tag('ROW_HOUSE')).toMatch(/bg-ptype-villa-bg text-ptype-villa[^"]*"[^>]*>다세대/);
    expect(tag('MULTIPLEX')).toMatch(/bg-ptype-villa-bg text-ptype-villa/);
    expect(propertyTypeTone('APARTMENT')).toBe('ptype-apt');
    expect(propertyTypeTone('UNKNOWN')).toBe('neutral');
    expect(tag('UNKNOWN')).toMatch(/bg-fill text-ink-sub/);
  });
  it('건수 줄은 줄바꿈 가능(390 넘침 방지)', () => {
    const h = r(createElement(PropertyListCard, { property: ITEM }));
    expect(h).toMatch(/flex flex-wrap gap-x-2 xl:justify-end/);
    expect(h).toContain('grid grid-cols-3'); expect(h).toContain('min-w-0');
    expect(h).not.toMatch(/whitespace-nowrap">(12개월|매매|전세|월세)/);
  });
  it('0건 유형은 - 셀, deal 필터 밖 유형은 흐림', () => {
    const h = r(createElement(PropertyListCard, { property: { ...ITEM, jeonseCount12m: 0 }, deal: 'sale' }));
    expect(h).toMatch(/aria-hidden="true"[^>]*>-</);
    expect(h.match(/opacity-40/g)).toHaveLength(2);
  });
  it('목록 블록: 머리 행이 같은 그리드, 광고는 렌더 안 함', () => {
    const items = Array.from({ length: 9 }, (_, i) => ({ ...ITEM, id: String(i + 1) }));
    const h = r(createElement(InfinitePropertyList, { initialItems: items, totalPages: 1, deal: 'all', query: '' }));
    expect(h).toMatch(/aria-hidden="true" class="hidden[^"]*bg-fill-subtle/);
    expect(h.split(LIST_ROW_GRID).length - 1).toBe(10);
    for (const c of ['md:rounded-section', 'border-y', 'md:overflow-hidden']) expect(h).toContain(c);
    expect(LIST_ROW_GRID).not.toMatch(/(^|\s)(md|lg):/);
    expect(h).not.toContain('광고'); expect(h).not.toContain('flex flex-col gap-3');
    expect(h).toContain('모든 결과를 불러왔습니다');
  });
  it('빈 결과·스켈레톤·AdSlot', async () => {
    vi.mocked(getPropertyList).mockResolvedValueOnce({ rows: [], total: 0, totalCapped: false, totalPages: 0 } as never);
    const empty = r(await PropertyList({ types: [], deal: 'all', sort: 'recent', query: '' }));
    expect(empty).toMatch(/md:rounded-section[^"]*"[^>]*>조건에 맞는 매물이 없습니다\./);
    const sk = r(createElement(ListSkeleton));
    expect(sk).toContain('md:rounded-section'); expect(sk).not.toContain('rounded-[14px]');
    const ad = r(createElement(AdSlot));
    expect(ad).toContain('border-dashed'); expect(ad).toContain('bg-fill-subtle'); expect(ad).toContain('>광고<');
    expect(ad).toContain('광고 영역 (인피드)');
    for (const bad of ['SPONSORED', '#fbbf24', '#fffbeb']) expect(ad).not.toContain(bad);
  });
});
