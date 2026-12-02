import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ChildcareAgeBreakdown } from '@/app/(public)/childcare/[sigunguCode]/[id]/_components/childcare-age-breakdown';
import type { Childcare } from '@prisma/client';

(globalThis as unknown as { React: typeof React }).React = React;

// 운영 실측: 신석(1836) — 연령별 19반 + 유아혼합 2반 = 21반인데 공시 합계는 24반
const sinseok = {
  classCnt00: 2, childCnt00: 6, classCnt01: 6, childCnt01: 30, classCnt02: 4, childCnt02: 24,
  classCnt03: 3, childCnt03: 13, classCnt04: 2, childCnt04: 10, classCnt05: 2, childCnt05: 11,
  classCntM5: 2, childCntM5: 0, classCntTot: 24, childCntTot: 99,
} as unknown as Childcare;
// 운영 실측: 가온(1753) — 만 0세 1반 0명
const gaon = { classCnt00: 1, childCnt00: 0, classCnt02: 2, childCnt02: 6, classCntM2: 1, childCntM2: 3, classCntTot: 4, childCntTot: 9 } as unknown as Childcare;
const html = (i: Childcare) => renderToStaticMarkup(createElement(ChildcareAgeBreakdown, { item: i }));

describe('ChildcareAgeBreakdown 반당 아동', () => {
  it('열 제목과 행별 값', () => {
    const h = html(sinseok);
    expect(h).toContain('반당 아동');
    expect(h).toContain('5.0명'); // 만 1세 30/6
    expect(h).toContain('4.3명'); // 만 3세 13/3
  });
  it('합계 행은 공시 합계(99/24)로 계산한다 — 연령별 합(21반)이 아니다', () => {
    const h = html(sinseok);
    expect(h).toContain('4.1명'); // 99/24 = 4.125
    expect(h).not.toContain('4.7명'); // 99/21
  });
  it('아동 0명 반은 0.0명, 반 없는 연령은 -', () => {
    const h = html(gaon);
    expect(h).toContain('0.0명');
    expect(h).toContain('2.3명'); // 9/4 = 2.25 → 2.3
  });
});
