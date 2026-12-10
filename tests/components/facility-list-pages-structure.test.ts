import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const src = (p: string) => readFileSync(join(process.cwd(), 'app/(public)', p), 'utf8');
const PAGES = ['medical/hospital/page.tsx', 'medical/pharmacy/page.tsx', 'childcare/page.tsx', 'childcare/[sigunguCode]/page.tsx', 'school/page.tsx', 'school/[sigunguCode]/page.tsx', 'urban/[category]/page.tsx', 'amenity/[category]/page.tsx'];
const WITH_TABS = ['medical/hospital/page.tsx', 'medical/pharmacy/page.tsx', 'childcare/page.tsx', 'school/page.tsx', 'urban/[category]/page.tsx', 'amenity/[category]/page.tsx'];
const WITH_FAQ = ['medical/hospital/page.tsx', 'medical/pharmacy/page.tsx', 'childcare/page.tsx', 'school/page.tsx', 'urban/[category]/page.tsx'];

describe('시설 목록 페이지 구조', () => {
  it.each(PAGES)('%s: 셸 + PageHeader, 옛 카드 셸 없음', (p) => {
    const s = src(p);
    for (const m of ['<FacilityListLayout', '<PageHeader', '<ListBreadcrumb', 'isEmpty={rows.length === 0}']) expect(s).toContain(m);
    for (const bad of ['rounded-card border', 'var(--color-', 'w-[280px]', 'flex flex-col gap-3', 'max-w-[1180px] px-6']) expect(s).not.toContain(bad);
  });
  it.each(WITH_TABS)('%s: 형제 탭은 머리 띠 tabs 슬롯', (p) => expect(src(p)).toMatch(/tabs=\{<SiblingTabs currentHref=/));
  it.each(WITH_FAQ)('%s: FAQ는 block variant로 셸 faq 슬롯', (p) => expect(src(p)).toMatch(/faq=\{<CategoryFaq category=\{?[^}]+\}? variant="block" \/>\}/));
  it('시군구 페이지에는 탭·FAQ 없음, 출처 유지', () => {
    for (const p of ['childcare/[sigunguCode]/page.tsx', 'school/[sigunguCode]/page.tsx']) {
      const s = src(p);
      expect(s).not.toContain('SiblingTabs');
      expect(s).not.toContain('CategoryFaq');
      expect(s).toMatch(/source=\{<SourceCaption ids=\{\['(childcare|neis)'\]\}/);
    }
  });
  it('원본 문구 고정: 빈 결과·눈썹', () => {
    const E: [string, string[]][] = [
      ['school/page.tsx', ['emptyText="조건에 맞는 학교가 없습니다."', 'eyebrow="생활편의 · 학교찾기"']],
      ['school/[sigunguCode]/page.tsx', ['emptyText="조건에 맞는 학교가 없습니다."', 'eyebrow={`학교찾기 · ${regionDisplay.fullName}`}']],
      ['childcare/page.tsx', ['emptyText="조건에 맞는 어린이집이 없습니다."', 'eyebrow="생활편의 · 어린이집찾기"']],
      ['childcare/[sigunguCode]/page.tsx', ['emptyText="조건에 맞는 어린이집이 없습니다."', 'eyebrow={`어린이집찾기 · ${region.fullName}`}']],
    ];
    for (const [p, ms] of E) for (const m of ms) expect(src(p)).toContain(m);
  });
  it('병원·약국은 MedicalPageLinks, 나머지는 기존 페이지 컴포넌트', () => {
    for (const p of PAGES.slice(0, 2)) { expect(src(p)).toContain('<MedicalPageLinks'); expect(src(p)).not.toContain('function pageNums'); }
    for (const [p, c] of [['childcare/page.tsx', '<ChildcarePagination'], ['school/page.tsx', '<SchoolPagination'], ['urban/[category]/page.tsx', '<UrbanPagination'], ['amenity/[category]/page.tsx', '<AmenityPagination']]) expect(src(p)).toContain(c);
  });
});
