import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DealSummarySection } from '@/app/(public)/apt/[id]/_components/deal-summary-section';
import type { Property } from '@prisma/client';

(globalThis as unknown as { React: typeof React }).React = React;

const P = {
  id: 1n,
  name: '헬리오시티',
  saleLastPrice: 218000,
  saleAvgPrice12m: 191700,
  txCount12m: 238,
  jeonseLastDeposit: 105000,
  jeonseAvgDeposit12m: 89500,
  wolseLastDeposit: 30000,
  wolseLastRent: 237,
} as unknown as Property;
const volume = { n12: 53, nPrev: 124, changePct: -57.3, region: { label: '수원시', changePct: 33.5 } };
const rent = {
  label: '수원시',
  rent: 185,
  rows: [{ label: '월세 비중', own: '35.1%', ownN: 65, region: '47.4%' }],
  summary: '이 단지는 수원시보다 월세 비중이 낮습니다.',
};
const rentGuide = [{ slug: 'g', title: '전세 갱신하면' }];
const r = (el: React.ReactElement) => renderToStaticMarkup(el);

describe('DealSummarySection B안', () => {
  it('DetailSection + 테두리 타일 + 블록 안 전월세 표, 문구 그대로', () => {
    const h = r(createElement(DealSummarySection, { id: 'summary', property: P, volume, rent, rentGuide } as never));
    expect(h).toMatch(/<section[^>]*id="summary"[^>]*aria-labelledby="summary-h"|aria-labelledby="summary-h"[^>]*id="summary"/);
    for (const c of ['rounded-card border border-fill', 'text-[13px]', 'tabular-nums', 'border-b border-line', 'text-brand']) expect(h).toContain(c);
    for (const bad of ['var(--color-', 'rounded-2xl', 'text-xs']) expect(h).not.toContain(bad);
    for (const s of ['실거래가 핵심 요약', '최근 12개월 238건 거래 발생', '전월세 계약, 수원시와 비교', '최근 12개월 전월세 185건', '관련 분석 · 전세 갱신하면 →', '출처: 국토교통부 실거래가 공개시스템 · 계약구분·갱신요구권은 신고 항목 기준']) expect(h).toContain(s);
  });
  it('핵심 요약 타일에 이모지 없음', () => {
    const h = r(createElement(DealSummarySection, { property: P }));
    for (const s of ['최근 매매가', '거래 분위기', '전세 흐름', '월세 현황']) expect(h).toContain(s);
    for (const e of ['📌', '🔁', '🏠', '💬']) expect(h).not.toContain(e);
  });
  it('officetel·villa처럼 volume·rent 없으면 표 없음', () => {
    expect(r(createElement(DealSummarySection, { property: P }))).not.toContain('<table');
  });
});
