import { describe, it, expect, vi } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

(globalThis as unknown as { React: typeof React }).React = React;

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push() {} }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/lib/property', async (orig) => ({
  ...(await orig<typeof import('@/lib/property')>()),
  getPropertyList: vi.fn(),
}));

import { getPropertyList } from '@/lib/property';
import { ListFilterPanel } from '@/app/(public)/list/_components/list-filter-panel';
import { ListSortChips } from '@/app/(public)/list/_components/list-sort-chips';
import { PropertyList } from '@/app/(public)/list/_components/property-list';

const r = (el: React.ReactElement) => renderToStaticMarkup(el);
const SIDO = [{ code: '11', sido: '서울', fullName: '서울특별시' }];
const panel = (qs: string, extra = {}) =>
  r(createElement(ListFilterPanel, { sidoList: SIDO, params: new URLSearchParams(qs), onParamsChange: () => {}, ...extra }));

describe('필터 패널 B안', () => {
  it('그룹은 fill 구분선, 필드는 rounded-field + brand 포커스', () => {
    const h = panel('deal=jeonse&sort=price_desc');
    for (const c of ['border-t border-fill', 'first:border-t-0', 'rounded-field', 'md:h-[42px]', 'focus:ring-brand-soft', 'ring-brand']) expect(h).toContain(c);
    for (const bad of ['rounded-xl', 'var(--color-', 'shadow-md', 'gap-6']) expect(h.replaceAll("var(--color-brand-line)", "")).not.toContain(bad);
    expect(h).toMatch(/text-\[13px\][^"]*">전세 보증금 기준/);
  });
  it('정렬 그룹: 기본 표시, showSort=false면 없음', () => {
    const on = panel('sort=price_desc');
    for (const l of ['최신거래순', '거래많은순', '가격 높은순', '가격 낮은순']) expect(on).toContain(l);
    expect(on).toMatch(/aria-pressed="true"[^>]*>가격 높은순/);
    const off = panel('sort=price_desc', { showSort: false });
    expect(off).not.toContain('가격 높은순');
    expect(off).not.toContain('>정렬<');
  });
  it('ListSortChips: 데스크톱 전용, 활성 하나, 비활성 흰 면+line 링', () => {
    const h = r(createElement(ListSortChips, { sort: 'volume' }));
    expect(h).toMatch(/^<div class="hidden[^"]*md:flex/);
    expect(h.match(/aria-pressed="true"/g)).toHaveLength(1);
    expect(h).toMatch(/aria-pressed="true"[^>]*>거래많은순/);
    expect(h).toContain('ring-line');
    expect(h).toContain('bg-surface');
  });
  it('ListSortChips: 활성 칩은 brand-soft 유지, 비활성만 흰 면', () => {
    const h = r(createElement(ListSortChips, { sort: 'volume' }));
    const btns = h.match(/<button[^>]*>[^<]*<\/button>/g) ?? [];
    const cls = (label: string) => btns.find((b) => b.includes('>' + label + '<'))?.match(/class="([^"]*)"/)?.[1] ?? '';
    expect(cls('거래많은순')).toContain('bg-brand-soft');
    expect(cls('거래많은순')).not.toContain('bg-surface');
    expect(cls('최신거래순')).toContain('bg-surface');
  });
  it('결과 머리줄: ink 건수 tabular-nums + 정렬 칩', async () => {
    vi.mocked(getPropertyList).mockResolvedValueOnce({ rows: [], total: 1234, totalCapped: false, totalPages: 1 } as never);
    const h = r(await PropertyList({ types: [], deal: 'all', sort: 'recent', query: '' }));
    expect(h).toContain('검색 결과');
    expect(h).toContain('1,234');
    expect(h).toContain('tabular-nums');
    expect(h.replaceAll("var(--color-brand-line)", "")).not.toContain('text-[var(--color-blue)]');
    expect(h).toContain('최신거래순');
  });
});
