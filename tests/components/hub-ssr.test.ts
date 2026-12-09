import { describe, it, expect, vi } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Property, Region } from '@prisma/client';

(globalThis as unknown as { React: typeof React }).React = React;

vi.mock('@/lib/property', async (orig) => ({
  ...(await orig<typeof import('@/lib/property')>()),
  getTopPropertiesByVolume: vi.fn(async () => [FIX]),
}));
vi.mock('@/app/(public)/_components/faq', () => ({
  CategoryFaq: (p: { category: string; variant?: string }) =>
    createElement('div', { 'data-faq': p.category, 'data-variant': p.variant }),
}));

import { getTopPropertiesByVolume } from '@/lib/property';
import { PropertyCard } from '@/app/(public)/_components/property-card';
import AptHubPage from '@/app/(public)/apt/page';
import OffiHubPage from '@/app/(public)/officetel/page';
import VillaHubPage from '@/app/(public)/villa/page';

const r = (el: React.ReactElement) => renderToStaticMarkup(el);
const text = (h: string) => h.replace(/<!-- -->/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

const FIX = { id: 1n, propertyType: 'APARTMENT', name: '더샵부평센트럴시티', builtYear: 2022, households: 5678, areaTypes: [59.9, 84.9], txCount12m: 3103, saleCount12m: 10, saleAvgPrice12m: 51900, saleLastPrice: 57700, saleLastAt: new Date('2026-11-28'), jeonseCount12m: 5, jeonseAvgDeposit12m: 32400, jeonseLastDeposit: 28300, jeonseLastAt: new Date('2026-11-17'), wolseCount12m: 3, wolseAvgDeposit12m: 12600, wolseAvgRent12m: 51, region: { fullName: '인천광역시 부평구' } } as unknown as Property & { region: Region };

describe('허브 B안', () => {
  it('PropertyCard: md 카드 / 모바일 행, deal 태그, 건수 운영 형식', () => {
    const h = r(createElement(PropertyCard, { property: FIX }));
    for (const c of ['border-t border-fill', 'md:rounded-card', 'md:border-line', 'md:min-h-[186px]', 'md:p-5', 'bg-deal-sale-bg', 'bg-deal-jeonse-bg', 'bg-deal-monthly-bg', 'bg-brand-soft']) expect(h).toContain(c);
    for (const bad of ['var(--color-', 'w-12', 'p-6']) expect(h).not.toContain(bad);
    const t = text(h);
    expect(t).toContain('3103건'); expect(t).not.toContain('3,103건');
    expect(t).toContain('인천광역시 부평구 · 2022년 준공');
  });
  it('PropertyCard: deal=jeonse면 매매·월세 줄 흐림', () => {
    expect(r(createElement(PropertyCard, { property: FIX, deal: 'jeonse' })).match(/opacity-40/g)).toHaveLength(2);
  });
  it.each([
    [AptHubPage, '전국 아파트 실거래가', '거래 많은 단지 TOP 1', 'apt'],
    [OffiHubPage, '전국 오피스텔 실거래가', '거래 많은 오피스텔 TOP 1', 'officetel'],
    [VillaHubPage, '전국 연립·다세대 실거래가', '거래 많은 단지/건물 TOP 1', 'villa'],
  ])('%#: 머리 띠·Section·3열/꽉 찬 행·블록 FAQ', async (Page, h1, h2, cat) => {
    const h = r(await Page());
    expect(h.startsWith('<div class="border-b border-line bg-surface')).toBe(true);
    const t = text(h); expect(t).toContain(h1); expect(t).toContain(h2); expect(t).toContain('공공데이터 기반 · 매일 갱신 · 매매/전세/월세 통합');
    for (const c of ['aria-labelledby="hub-top-h"', '-mx-4', 'md:grid-cols-3', 'md:gap-3', 'md:mt-8']) expect(h).toContain(c);
    expect(h).not.toContain('py-16');
    expect(h).toContain(`data-faq="${cat}"`); expect(h).toContain('data-variant="block"');
  });
  it('빈 목록(DB 장애 폴백)에도 렌더', async () => {
    vi.mocked(getTopPropertiesByVolume).mockResolvedValueOnce([]);
    expect(text(r(await AptHubPage()))).toContain('거래 많은 단지 TOP 0');
  });
});
