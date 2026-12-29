import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, it, expect } from 'vitest';
import { NearbyPriceComparison } from '@/app/(public)/apt/[id]/_components/nearby-price-comparison';
import type { NearbyProperty } from '@/lib/nearby';

(globalThis as unknown as { React: typeof React }).React = React;

const mk = (n: number): NearbyProperty[] =>
  Array.from({ length: n }, (_, i) => ({
    id: String(i + 1), name: `단지${i + 1}`, address: '', region: '서울 강남구', distKm: 0.1 * (i + 1),
    saleLastPrice: i === 0 ? 17000 : 20000 + i, jeonseLastDeposit: 12300, wolseLastDeposit: null, wolseLastRent: null,
  }));
const render = (n: number, limit?: number) =>
  renderToStaticMarkup(React.createElement(NearbyPriceComparison, { items: mk(n), slug: 'villa', limit }));

describe('NearbyPriceComparison SSR', () => {
  it('가격은 한 번만', () => {
    expect(render(3).match(/1\.7억/g)).toHaveLength(1);
  });
  it('구분점은 CSS이고 첫 항목에는 없다', () => {
    const html = render(1);
    expect(html).toContain('sm:first:before:content-none');
    expect(html).toContain('sm:before:content-[&#x27;_·_&#x27;]');
  });
  it('limit=5면 5곳 + 더 보기', () => {
    const html = render(7, 5);
    expect(html).toContain('단지5');
    expect(html).not.toContain('단지6');
    expect(html).toMatch(/<button[^>]*>[^<]*더 보기/);
    expect(html).toContain('주변 단지 2곳 더 보기');
  });
  it('limit보다 적으면 더 보기 없음', () => {
    expect(render(4, 5)).not.toContain('더 보기');
  });
  it('limit 없으면 전부', () => {
    const html = render(7);
    for (let i = 1; i <= 7; i++) expect(html).toContain(`단지${i}<`);
    expect(html).not.toContain('더 보기');
  });
});
