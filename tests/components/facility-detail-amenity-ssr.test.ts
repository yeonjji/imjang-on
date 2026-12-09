import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AmenityHero } from '@/app/(public)/amenity/[category]/_components/amenity-hero';
import { AmenityInfo } from '@/app/(public)/amenity/[category]/_components/amenity-info';
import { AmenityDetailSidebar } from '@/app/(public)/amenity/[category]/_components/amenity-detail-sidebar';
import { MarketOverview } from '@/app/(public)/amenity/[category]/_components/market-overview';
import { MarketProducts } from '@/app/(public)/amenity/[category]/_components/market-products';
import { convenienceDef } from '@/lib/amenity/adapters/convenience';
import { marketDef } from '@/lib/amenity/adapters/market';
import type { AmenityItem } from '@/lib/amenity/category';

(globalThis as unknown as { React: typeof React }).React = React;

const store: AmenityItem = {
  id: 1n, name: '미니스톱', address: '서울특별시 중구 소월로 10', sigunguCode: '11140',
  industryCode: 'G20405', industryName: '편의점', branchName: '서울역점',
};
const market: AmenityItem = {
  id: 1n, name: '장호원전통시장', address: '경기도 이천시 장호원읍 장감로77번길 14', sigunguCode: '41500',
  marketType: '상설장+4일장', storeCount: 64, openCycle: '4일+9일', establishedYear: 1955,
  products: '농산물+축산물+수산물', hasParking: true, hasToilet: true, homepage: 'http://www.jmarket.org/',
  referenceDate: new Date('2025-11-10T00:00:00Z'),
};
const noOld = (html: string) => { expect(html).not.toContain('var(--color-'); expect(html).not.toContain('rounded-2xl'); };

describe('상권·편의 상세 B안 셸', () => {
  it('히어로: h1 이름, 타일 없음, 요약줄은 stats', () => {
    const html = renderToStaticMarkup(createElement(AmenityHero, { item: store, def: convenienceDef }));
    expect(html).toMatch(/<h1[^>]*>미니스톱 서울역점<\/h1>/);
    expect(html).not.toContain(convenienceDef.emoji);
    noOld(html);
    const withLine = renderToStaticMarkup(createElement(AmenityHero, { item: market, def: marketDef, summaryLine: '1955년 개설' }));
    expect(withLine).toContain('<p class="text-[15px] font-bold text-ink">1955년 개설</p>');
  });
  it('사이드바: 글머리 없음 + 더보기', () => {
    const html = renderToStaticMarkup(createElement(AmenityDetailSidebar, { others: [store], def: convenienceDef, sigunguCode: '11140' }));
    expect(html).toContain('미니스톱 서울역점');
    expect(html).not.toContain('· 미니스톱');
    expect(html).toContain('지역 편의점 전체 →');
    noOld(html);
  });
  it('섹션: id·제목 유지, 옛 토큰 없음, 링크 truncate 없음', () => {
    const info = renderToStaticMarkup(createElement(AmenityInfo, { item: market, def: marketDef, regionFullName: '경기도 이천시' }));
    expect(info).toContain('id="info"'); expect(info).toContain('전통시장 정보');
    expect(info).toContain('text-brand hover:underline break-words'); expect(info).not.toContain('truncate');
    const ov = renderToStaticMarkup(createElement(MarketOverview, { item: market, nowYear: 2026 }));
    expect(ov).toContain('id="market-overview"'); expect(ov).toContain('시장 한눈에');
    const pr = renderToStaticMarkup(createElement(MarketProducts, { item: market }));
    expect(pr).toContain('id="market-products"'); expect(pr).toContain('취급 품목');
    for (const h of [info, ov, pr]) noOld(h);
  });
});
