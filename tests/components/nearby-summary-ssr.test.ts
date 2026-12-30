import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { NearbySummary } from '@/components/ui/nearby-summary';
import type { InfraCategory, InfraCategoryKey } from '@/lib/amenity/infra';
import type { NearbySummaryApartment } from '@/lib/amenity/nearby-summary';

(globalThis as unknown as { React: typeof React }).React = React;

function cat(key: InfraCategoryKey, label: string, n: number, capped: boolean, names?: string[]): InfraCategory {
  return {
    key, label, radiusLabel: '반경 500m 내', capped,
    items: Array.from({ length: n }, (_, i) => ({
      id: `${key}${i}`, name: names?.[i] ?? `${label}${i}`, sub: null, distanceMeters: 100 + i, href: null,
    })),
  };
}
function apts(n: number, name = '단지'): NearbySummaryApartment[] {
  return Array.from({ length: n }, (_, i) => ({
    id: String(i + 1), name: `${name}${i}`, distanceMeters: 200 + i, saleLastPrice: 90000, jeonseLastDeposit: 50000,
  }));
}
const render = (props: Parameters<typeof NearbySummary>[0]) => renderToStaticMarkup(createElement(NearbySummary, props));

describe('NearbySummary', () => {
  it('제목·설명·칸 개수 표기', () => {
    const html = render({ kind: '공원', infra: [cat('hospital', '병원', 12, true), cat('pharmacy', '약국', 1, false)], apartments: apts(10) });
    expect(html).toMatch(/<h2 id="near-h"[^>]*>이 공원 주변<\/h2>/);
    expect(html).toContain('반경 500m~1km 안의 시설 수예요. 눌러서 목록을 볼 수 있어요.');
    expect(html).toContain('12곳 이상');
    expect(html).toContain('1곳');
    expect(html).toContain('아파트 실거래가');
    expect(html).toContain('반경 1km 10곳 이상');
  });
  it('아파트가 한도 미만이면 이상 없이 개수만', () => {
    expect(render({ kind: '공원', infra: [], apartments: apts(3) })).toContain('반경 1km 3곳');
  });
  it('닫힌 상태의 HTML에는 시설·단지 이름이 없다', () => {
    const html = render({ kind: '병원', infra: [cat('pharmacy', '약국', 2, false, ['보람약국', '하나약국'])], apartments: apts(3, '힐탑트레져') });
    expect(html).not.toContain('보람약국');
    expect(html).not.toContain('힐탑트레져');
  });
  it('칸은 button이고 접근 가능한 이름이 있다', () => {
    const html = render({ kind: '학교', infra: [cat('park', '공원', 3, false)] });
    expect(html).toMatch(/<button[^>]*type="button"[^>]*>[\s\S]*공원[\s\S]*3곳/);
  });
  it('인프라 0·아파트 0이면 아무것도 렌더하지 않는다', () => {
    expect(render({ kind: '공원', infra: [], apartments: [] })).toBe('');
  });
  it('아파트 0곳이면 아파트 칸이 없다', () => {
    expect(render({ kind: '공원', infra: [cat('park', '공원', 3, false)], apartments: [] })).not.toContain('아파트 실거래가');
  });
  it('기타 생활편의(etc)는 칸을 만들지 않는다 — 가까운 12곳의 나머지라 실제 개수가 아니다', () => {
    const html = render({ kind: '공원', infra: [cat('park', '공원', 3, false), cat('etc', '기타 생활편의', 5, false)] });
    expect(html).not.toContain('기타 생활편의');
    expect(html).toContain('공원');
  });
  it('etc만 남으면 섹션 자체를 렌더하지 않는다', () => {
    expect(render({ kind: '공원', infra: [cat('etc', '기타 생활편의', 5, false)], apartments: [] })).toBe('');
  });
  it('칸은 대화상자를 연다고 알린다', () => {
    const html = render({ kind: '학교', infra: [cat('park', '공원', 3, false)], apartments: apts(2) });
    expect(html.match(/aria-haspopup="dialog"/g)).toHaveLength(2);
  });
});
