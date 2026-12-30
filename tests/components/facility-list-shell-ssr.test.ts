import { describe, it, expect, vi } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

(globalThis as unknown as { React: typeof React }).React = React;

vi.mock('@/app/(public)/_components/soon-modal', () => ({ SoonModal: () => null }));

import { PageHeader } from '@/components/ui/page-header';
import { SiblingTabs } from '@/app/(public)/_components/sibling-tabs';
import {
  FacilityListLayout,
  ListBreadcrumb,
} from '@/app/(public)/_components/facility-list-layout';

const r = renderToStaticMarkup;

describe('PageHeader 슬롯', () => {
  it('actions·tabs가 없으면 지금 마크업 그대로(목록·허브·상세 보호)', () => {
    const h = r(createElement(PageHeader, { title: 'T', description: 'D' }));
    expect(h).toContain('class="mx-auto max-w-[1180px] px-4 pb-5 pt-1.5 md:px-6 md:pb-7 md:pt-6"');
    expect(h).not.toContain('mt-4 md:mt-5');
    expect(h).not.toContain('mt-3 flex flex-wrap gap-2');
  });
  it('tabs가 있으면 바닥 여백 0, 설명 → actions → tabs 순서', () => {
    const h = r(
      createElement(PageHeader, {
        title: 'T',
        description: 'D',
        actions: createElement('a', { href: '/r' }, 'ACT'),
        tabs: createElement('div', { 'data-t': '1' }),
      }),
    );
    expect(h).toMatch(/pb-0 md:pb-0/);
    expect(h).not.toMatch(/\bpb-5\b|md:pb-7/);
    expect(h.indexOf('>D<')).toBeLessThan(h.indexOf('ACT'));
    expect(h.indexOf('ACT')).toBeLessThan(h.indexOf('data-t'));
  });
});

describe('SiblingTabs 밑줄 탭', () => {
  it('testid는 바깥, 활성은 aria-current span + brand 밑줄, 카드 없음', () => {
    const h = r(createElement(SiblingTabs, { currentHref: '/medical/hospital' }));
    expect(h).toMatch(/^<div data-testid="sibling-tabs" class="-mb-px">/);
    expect(h).toMatch(/<span aria-current="page" class="[^"]*border-brand[^"]*text-brand[^"]*">병원·의원<\/span>/);
    expect(h).toMatch(/<a [^>]*class="[^"]*border-transparent[^"]*text-muted[^"]*"[^>]*href="\/medical\/pharmacy"/);
    for (const c of ['overflow-x-auto', 'border-b-2', 'text-[15px]', 'md:text-base']) expect(h).toContain(c);
    for (const bad of ['rounded-card', 'var(--color-', 'bg-white']) expect(h).not.toContain(bad);
  });
  it('그룹에 없는 경로는 렌더하지 않음', () => {
    expect(r(createElement(SiblingTabs, { currentHref: '/childcare/11710' }))).toBe('');
  });
});

describe('FacilityListLayout', () => {
  const base = {
    header: createElement('header', null, 'H'),
    mobileFilter: createElement('div', { 'data-m': '1' }),
    filterPanel: createElement('div', { 'data-f': '1' }),
    countLabel: '3개 병원·의원',
    emptyText: '조건에 맞는 병원·의원이 없습니다.',
  };
  it('260 사이드바 블록(sticky·max-h 스크롤), 건수 줄, 행 블록, 순서', () => {
    const h = r(
      createElement(FacilityListLayout, {
        ...base,
        isEmpty: false,
        children: createElement('a', { href: '/x' }, 'ROW'),
        pagination: createElement('nav', null, 'PG'),
        source: createElement('p', null, 'SRC'),
        faq: createElement('section', null, 'FAQ'),
      }),
    );
    for (const c of [
      'w-[260px]',
      'sticky top-[88px]',
      'max-h-[calc(100vh-104px)] overflow-y-auto',
      'rounded-section border border-line bg-surface',
      'md:overflow-hidden',
      'border-y border-line',
      'md:items-start',
    ])
      expect(h).toContain(c);
    const order = ['H', 'data-m', 'data-f', '3개 병원·의원', 'ROW', 'PG', 'SRC', 'FAQ'].map((s) => h.indexOf(s));
    expect(order.every((v) => v >= 0)).toBe(true);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    const body = h.indexOf('<div class="min-w-0 flex-1">');
    expect(body).toBeGreaterThanOrEqual(0);
    expect(body).toBeLessThan(h.indexOf('FAQ'));
    for (const bad of ['var(--color-', 'rounded-xl', 'w-[280px]', 'shadow']) expect(h).not.toContain(bad);
  });
  it('빈 결과: 문구만 든 블록, 행·페이지 없음', () => {
    const h = r(
      createElement(FacilityListLayout, {
        ...base,
        countLabel: '0개 주차장',
        emptyText: '조건에 맞는 주차장이 없습니다.',
        isEmpty: true,
      }),
    );
    expect(h).toMatch(/py-12 text-center text-muted">조건에 맞는 주차장이 없습니다\.</);
    expect(h).toContain('0개 주차장');
    expect(h).not.toContain('md:overflow-hidden');
  });
  it('ListBreadcrumb: 링크 + 마지막 span, 13px muted', () => {
    const h = r(
      createElement(ListBreadcrumb, {
        items: [{ label: '홈', href: '/' }, { label: '의료시설', href: '/medical/hospital' }, { label: '병원·의원' }],
      }),
    );
    expect(h).toMatch(/^<nav class="flex flex-wrap items-center gap-1.5 text-\[13px\] text-muted">/);
    expect(h).toContain('<a href="/">홈</a><span>›</span>');
    expect(h).toMatch(/<span class="font-semibold text-ink-sub">병원·의원<\/span><\/nav>$/);
  });
});
