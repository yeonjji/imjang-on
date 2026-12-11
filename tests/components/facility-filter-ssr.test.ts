import { describe, it, expect, vi } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';

(globalThis as unknown as { React: typeof React }).React = React;

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push() {} }),
  useSearchParams: () => new URLSearchParams(),
}));

import { HospitalFilterPanel } from '@/app/(public)/medical/hospital/_components/hospital-filter-panel';
import { PharmacyFilterPanel } from '@/app/(public)/medical/pharmacy/_components/pharmacy-filter-panel';
import { ChildcareFilterPanel } from '@/app/(public)/childcare/_components/childcare-filter-panel';
import { SchoolFilterPanel } from '@/app/(public)/school/_components/school-filter-panel';
import { UrbanFilterPanel } from '@/app/(public)/urban/[category]/_components/urban-filter-panel';
import { FilterSelect } from '@/app/(public)/_components/filter-select';
import { MobileFilterButton } from '@/app/(public)/_components/facility-filter';
import { getUrbanCategoryDef, toUrbanCategoryView } from '@/lib/urban/category';

const r = renderToStaticMarkup;

const SIDO = [{ code: '11', sido: '서울', fullName: '서울특별시' }];
const REG = [{ sido: '서울특별시', sigungu: '중랑구', sigunguCode: '11260' }];
const P = (qs = '') => ({ params: new URLSearchParams(qs), onParamsChange: () => {} });
const parking = toUrbanCategoryView(getUrbanCategoryDef('parking')!);
const PANELS = [
  ['hospital', () => createElement(HospitalFilterPanel, { regions: REG, typeCodes: [{ typeCode: '21', typeName: '병원' }], ...P() }), ['병원 이름', '지역', '종류']],
  ['pharmacy', () => createElement(PharmacyFilterPanel, { regions: REG, ...P() }), ['약국 이름', '지역']],
  ['childcare', () => createElement(ChildcareFilterPanel, { basePath: '/childcare', sidoList: SIDO, ...P('type=public') }), ['어린이집명', '지역', '운영유형']],
  ['school', () => createElement(SchoolFilterPanel, { basePath: '/school', sidoList: SIDO, ...P() }), ['학교명', '지역']],
  ['urban parking', () => createElement(UrbanFilterPanel, { def: parking, basePath: '/urban/parking', sidoList: SIDO, ...P('open24=on') }), ['주차장 이름', '지역', '운영 형태', '요금', '주차장 종류', '부가']],
] as const;

describe('시설 필터 패널', () => {
  it.each(PANELS)('%s: fill 구분선 그룹·42px 필드·h3 제목 그대로', (_n, el, titles) => {
    const h = r(el());
    for (const c of ['border-t border-fill', 'first:border-t-0', 'rounded-field', 'md:h-[42px]', 'focus:ring-brand-soft', 'placeholder:text-muted']) expect(h).toContain(c);
    for (const t of titles) expect(h).toContain(`>${t}</h3>`);
    for (const bad of ['gap-6', 'rounded-xl', 'var(--color-', 'bg-white']) expect(h.replaceAll("var(--color-brand-line)", "")).not.toContain(bad);
  });
  it('어린이집 운영유형 활성 칩은 brand-soft(검정 아님), 체크박스 accent-brand', () => {
    const h = r(PANELS[2][1]());
    expect(h).toMatch(/aria-pressed="true"[^>]*class="[^"]*bg-brand-soft[^"]*"[^>]*>국공립|class="[^"]*bg-brand-soft[^"]*"[^>]*aria-pressed="true"[^>]*>국공립/);
    expect(h).toContain('accent-brand'); expect(h).not.toMatch(/bg-ink\b/);
  });
  it('주차장 체크박스 문구·이모지 그대로(e2e /24시간/)', () => {
    const h = r(PANELS[4][1]());
    expect(h).toContain('24시간 운영 (평일 기준)'); expect(h).toContain('장애인전용 구획 있음');
    expect(h).not.toContain('⏰'); expect(h).not.toContain('♿');
  });
  it('MobileFilterButton: 흰 칩 버튼 + 아이콘 + brand-soft 개수 점', () => {
    const on = r(createElement(MobileFilterButton, { activeCount: 2, onClick: () => {} }));
    for (const c of ['rounded-chip border border-line bg-surface', 'bg-brand-soft', 'text-brand-strong', 'tabular-nums', 'aria-hidden="true"']) expect(on).toContain(c);
    expect(on).toMatch(/필터<span[^>]*>2<\/span><\/button>$/);
    const off = r(createElement(MobileFilterButton, { activeCount: 0, onClick: () => {} }));
    expect(off).not.toContain('bg-brand-soft'); expect(off).not.toContain('bg-brand ');
  });
  it('FilterSelect: 필드 규칙 + muted chevron', () => {
    const h = r(createElement(FilterSelect, { value: '', onChange: () => {} }, createElement('option', { value: '' }, '시도 전체')));
    for (const c of ['appearance-none', 'rounded-field', 'md:h-[42px]', 'font-semibold', 'text-muted']) expect(h).toContain(c);
  });
});

const SHEETS = [
  'medical/hospital/_components/hospital-mobile-filter-sheet.tsx',
  'medical/pharmacy/_components/pharmacy-mobile-filter-sheet.tsx',
  'childcare/_components/childcare-mobile-filter-sheet.tsx',
  'school/_components/school-mobile-filter-sheet.tsx',
  'urban/[category]/_components/urban-mobile-filter-sheet.tsx',
  'amenity/[category]/_components/amenity-mobile-filter-sheet.tsx',
];

describe('모바일 필터 시트 소스', () => {
  it.each(SHEETS)('%s: 흰 필터 줄 + MobileFilterButton', (f) => {
    const src = readFileSync(`app/(public)/${f}`, 'utf8');
    expect(src).toContain('MOBILE_FILTER_BAR_CLASS');
    expect(src).toContain('<MobileFilterButton');
    expect(src).not.toContain('rounded-xl bg-brand');
    expect(src).not.toContain('text-white');
    expect(src.replaceAll("var(--color-brand-line)", "")).not.toContain('var(--color-');
  });
});
