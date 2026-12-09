import { readFileSync } from 'node:fs';
import { describe, it, expect, vi } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

(globalThis as unknown as { React: typeof React }).React = React;

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push() {} }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/lib/region', () => ({ getSidoList: async () => [] }));
vi.mock('@/app/(public)/list/_components/property-list', async () => {
  const { createElement: h } = await import('react');
  return { PropertyList: () => h('div', { 'data-stub': 'list' }) };
});
vi.mock('@/app/(public)/list/_components/list-filter-panel', async () => {
  const { createElement: h } = await import('react');
  return {
    ListFilterPanel: (p: { showSort?: boolean }) =>
      h('div', { 'data-show-sort': String(p.showSort ?? true) }),
  };
});
vi.mock('@/components/ui/bottom-sheet', () => ({ BottomSheet: () => null }));

import { PageHeader } from '@/components/ui/page-header';
import ListPage from '@/app/(public)/list/page';

const r = (el: React.ReactElement) => renderToStaticMarkup(el);

describe('PageHeader', () => {
  it('전폭 흰 띠 + 제목 위계, header 요소 아님', () => {
    const h = r(
      createElement(PageHeader, {
        breadcrumb: createElement('nav', null, 'BC'),
        eyebrow: 'EB',
        title: 'T',
        description: 'D',
      }),
    );
    expect(h.startsWith('<div class="border-b border-line bg-surface')).toBe(true);
    expect(h).not.toContain('<header');
    for (const c of ['max-w-[1180px]', 'md:text-[32px]', 'text-[25px]', 'font-extrabold', 'text-ink-sub'])
      expect(h).toContain(c);
    expect(h).toMatch(/<p class="[^"]*text-brand[^"]*">EB<\/p>/);
    expect(h).toContain('<h1');
  });
  it('선택 슬롯이 없으면 그리지 않음', () => {
    const h = r(createElement(PageHeader, { title: 'T' }));
    expect(h).not.toContain('<nav');
    expect(h).not.toContain('text-brand');
    expect(h).not.toContain('<p');
  });
});

describe('ListPage 뼈대', () => {
  it('머리 띠·260 사이드바 블록·모바일 필터 줄', async () => {
    const out = r(await ListPage({ searchParams: Promise.resolve({}) }));
    expect(out).toContain('실거래가 목록');
    expect(out).toContain('부동산 통합 검색');
    expect(out).toContain('아파트, 오피스텔, 다세대의 매매·전세·월세 실거래가를 한 번에 확인하세요.');
    expect(out).toContain('w-[260px]');
    expect(out).not.toContain('w-[280px]');
    expect(out).toMatch(/rounded-section border border-line bg-surface px-5/);
    expect(out).not.toContain('px-6 py-8');
    expect(out).not.toContain('rounded-card border');
    expect(out).toMatch(/border-b border-line bg-surface px-4 py-2\.5 md:hidden/);
    expect(out).toMatch(/rounded-chip border border-line bg-surface[^"]*"[^>]*>.*필터/s);
    expect(out).not.toContain('bg-brand px-4');
    expect(out).toContain('<svg');
    // SourceCaption(미수정)에 hover var가 남아 있어 캡션 앞까지만 검사
    expect(out.split('출처')[0]).not.toContain('var(--color-');
  });
  it('검색어가 있으면 설명이 검색 결과 문구', async () => {
    const out = r(await ListPage({ searchParams: Promise.resolve({ q: '래미안' }) }));
    expect(out).toContain('“래미안” 검색 결과');
  });
  it('데스크톱 사이드바 패널은 정렬을 숨기고, 모바일 시트 패널은 유지', async () => {
    const out = r(await ListPage({ searchParams: Promise.resolve({}) }));
    expect(out.match(/data-show-sort="(\w+)"/)?.[1]).toBe('false');
    expect(readFileSync('app/(public)/list/_components/mobile-filter-sheet.tsx', 'utf8')).not.toContain('showSort');
  });
});
