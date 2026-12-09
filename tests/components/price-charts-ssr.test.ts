import { describe, it, expect, vi } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PriceCharts } from '@/app/(public)/apt/[id]/_components/price-charts';
import type { AreaSummaryItem } from '@/lib/transaction';

vi.mock('recharts', () => {
  const Box = ({ children }: { children?: React.ReactNode }) => createElement('div', { 'data-chart': '' }, children);
  const Nil = () => null;
  return { ComposedChart: Box, ResponsiveContainer: Box, Area: Nil, XAxis: Nil, YAxis: Nil, CartesianGrid: Nil, Tooltip: Nil };
});

(globalThis as unknown as { React: typeof React }).React = React;

const pt = (m: string, v: number) => ({ month: m, avg: v, min: v - 5000, max: v + 5000, count: 3 });
const DATA = { SALE: [pt('2026-10', 200000), pt('2026-11', 218000)], JEONSE: [pt('2026-11', 105000)], WOLSE: [] };
const LATEST = {
  SALE: { amountManwon: 218000, pyeong: 26, floor: 7, contractDate: '2026-12-03' },
  JEONSE: { amountManwon: 105000, pyeong: 25, floor: 9, contractDate: '2026-12-04' },
};
const AREA = [{ area: 26, changePct12m: 18.2, count12m: 45 } as AreaSummaryItem];
const r = (el: React.ReactElement) => renderToStaticMarkup(el);

describe('PriceCharts B안', () => {
  it('섹션 래퍼 + 세그먼트(전세 exact 하나) + 비교 스트립 aria-pressed', () => {
    const h = r(createElement(PriceCharts, { id: 'chart', data: DATA, latest: LATEST, areaSummary: AREA } as never));
    expect(h).toMatch(/id="chart"/); expect(h).toContain('<h2 id="chart-h"');
    expect(h).toMatch(/role="group" aria-label="거래유형"/);
    expect(h.match(/>전세<\/button>/g)).toHaveLength(1);
    expect(h.match(/aria-pressed="true"/g)).toHaveLength(2);
    for (const c of ['text-[26px]', 'grid-cols-4', 'bg-deal-sale-bg', 'bg-deal-jeonse-bg', 'bg-sub-today-bg', 'border-fill']) expect(h).toContain(c);
    // SegmentedControl 선택면의 1px 선 shadow-[0_1px_0_var(--color-line)]은 공용 컴포넌트 규격이라 제외
    for (const bad of ['bg-[#2563eb]', 'text-[11px]', 'var(--color-', 'rounded-xl']) expect(h.replaceAll('var(--color-line)', '')).not.toContain(bad);
  });
  it('데이터가 전혀 없으면 세그먼트 없이 안내 문장', () => {
    const h = r(createElement(PriceCharts, { id: 'chart', data: { SALE: [], JEONSE: [], WOLSE: [] }, latest: {}, areaSummary: [] } as never));
    expect(h).toContain('실거래 데이터가 없습니다.'); expect(h).not.toContain('role="group"');
  });
});
