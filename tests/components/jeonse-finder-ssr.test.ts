import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { JeonseFinder } from '@/app/(public)/jeonse-guarantee/_components/jeonse-finder';

(globalThis as unknown as { React: typeof React }).React = React;
const r = renderToStaticMarkup;

const mk = (grntDvcd: string, rcmdProdNm: string) => ({
  grntDvcd,
  rcmdProdNm,
  rcmdGrntProdDvcd: null,
  grntReqTrgtDvcd: null,
  exptGrfeRateCont: null,
  maxLoanLmtAmt: null,
}) as never;

const props = {
  products: [mk('1', '청년전용 버팀목전세자금보증'), mk('2', '일반전세자금보증_무주택')],
  regions: [],
  sidoList: [{ code: '1100000000', sido: '서울', fullName: '서울특별시' }],
  sigungus: [],
};
const h = r(createElement(JeonseFinder, { ...props, children: createElement('section', null, 'FAQ-SLOT') } as never));

describe('JeonseFinder 목록', () => {
  it('사이드바 그룹·h3·Chip 대상(aria-pressed)·42px 필드', () => {
    for (const t of ['지역(시도)', '시군구(선택)', '전세보증금(만원)']) expect(h).toContain(`<span class="text-sm font-bold text-ink">${t}</span>`);
    expect(h).toMatch(/<h3 class="text-sm font-bold text-ink">대상<\/h3>/);
    expect(h).toContain('role="group" aria-label="대상"');
    expect(h).toMatch(/aria-pressed="true" class="[^"]*bg-brand-soft[^"]*">전체</);
    for (const c of ['md:h-[42px]', 'placeholder="상품명 검색 (예: 청년, 신혼)"', 'w-[260px]', 'md:hidden']) expect(h).toContain(c);
  });
  it('결과는 한 블록 안 행, 건수 문구 그대로, 안내 상자 14px', () => {
    expect(h).toMatch(/전체 <strong class="[^"]*tabular-nums[^"]*">2<\/strong>개 상품/);
    expect((h.match(/href="\/jeonse-guarantee\//g) ?? []).length).toBe(2);
    expect(h).toContain('border-t border-fill');
    expect(h).toMatch(/rounded-field bg-fill-subtle[^"]*text-sm[^"]*text-muted[^"]*">한도 상한은/);
    expect(h).not.toMatch(/text-\[13px\][^"]*">한도 상한은/);
    expect(h).toContain('상품 기준 최대치');
    expect(h.indexOf('상품 기준 최대치')).toBeLessThan(h.indexOf('FAQ-SLOT'));
    for (const bad of ['var(--color-', 'rounded-xl', 'text-[11px]', 'text-[12px]', 'green-', 'amber-', 'bg-[var']) expect(h.replaceAll("var(--color-brand-line)", "")).not.toContain(bad);
  });
  it('0건이면 빈 블록 문구', () => {
    const e = r(createElement(JeonseFinder, { ...props, products: [] } as never));
    expect(e).toContain('조건에 맞는 보증상품이 없습니다. 지역·대상 조건을 넓혀 보세요.');
  });
});
