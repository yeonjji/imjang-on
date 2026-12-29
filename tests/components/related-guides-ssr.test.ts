import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { RelatedGuidesView } from '@/app/(public)/_components/related-guides';
import { orderBySlugs, type RelatedGuideItem } from '@/lib/guide/queries';

// 컴포넌트는 자동 JSX 런타임을 쓰지만 vitest(esbuild)는 classic 런타임으로 변환해
// React.createElement를 전역에서 찾는다. 전역 shim으로 맞춘다.(hospital-tabs-ssr.test.ts와 동일)
(globalThis as unknown as { React: typeof React }).React = React;

describe('RelatedGuidesView SSR', () => {
  it('가이드가 있으면 헤딩·제목·/guide/{slug} 링크를 렌더한다', () => {
    const items: RelatedGuideItem[] = [
      { id: 1n, slug: 'night-hospital', title: '야간·공휴일 병원 찾기' },
      { id: 2n, slug: 'pick-department', title: '진료과 선택하는 법' },
    ];
    const html = renderToStaticMarkup(createElement(RelatedGuidesView, { items }));
    expect(html).toContain('관련 가이드');
    expect(html).toContain('야간·공휴일 병원 찾기');
    expect(html).toContain('href="/guide/night-hospital"');
    expect(html).toContain('href="/guide/pick-department"');
  });

  it('가이드가 없으면 아무것도 렌더하지 않는다', () => {
    const html = renderToStaticMarkup(createElement(RelatedGuidesView, { items: [] }));
    expect(html).toBe('');
  });

  it('섹션 전체를 Card(흰 배경 + line 테두리)로 감싼다', () => {
    const items: RelatedGuideItem[] = [{ id: 1n, slug: 'a', title: '가이드 A' }];
    const html = renderToStaticMarkup(createElement(RelatedGuidesView, { items }));
    expect(html).toMatch(/^<div class="[^"]*bg-surface/);
    expect(html).toMatch(/^<div class="[^"]*border-line/);
  });

  it('안쪽 타일은 흰 카드가 아니라 연한 배경을 쓴다', () => {
    const items: RelatedGuideItem[] = [{ id: 1n, slug: 'a', title: '가이드 A' }];
    const html = renderToStaticMarkup(createElement(RelatedGuidesView, { items }));
    expect(html).toContain('bg-fill');
    expect(html).not.toContain('bg-white');
  });

  it('variant="section": DetailSection·전체 보기·구분선 목록, 옛 타일 없음', () => {
    const items: RelatedGuideItem[] = [{ id: 1n, slug: 'a', title: '가이드 A' }];
    const html = renderToStaticMarkup(createElement(RelatedGuidesView, { items, variant: 'section' }));
    for (const c of ['aria-labelledby="guides-h"', '전체 보기 →', 'border-t border-fill', 'md:rounded-section']) expect(html).toContain(c);
    expect(html).not.toContain('bg-fill');
    expect(renderToStaticMarkup(createElement(RelatedGuidesView, { items: [], variant: 'section' }))).toBe('');
  });

  it('inline: 본문 블록 안 목록(모바일 띠), 문구·링크 그대로', () => {
    const h = renderToStaticMarkup(createElement(RelatedGuidesView, { items: [{ id: 1n, slug: 'a', title: '가이드 A' }], variant: 'inline' }));
    expect(h).toMatch(/^<section aria-labelledby="guides-h" class="mt-2.5 border-y border-line bg-surface px-4 py-5 md:mt-8 md:border-x-0 md:border-b-0 md:bg-transparent md:px-0 md:pb-0 md:pt-5">/);
    for (const t of ['>관련 가이드<', '실제 절차·개념을 정리한 안내 글', '전체 보기 →', 'href="/guide/a"', 'border-t border-fill']) expect(h).toContain(t);
    for (const bad of ['rounded-card', 'var(--color-', 'md:rounded-section']) expect(h).not.toContain(bad);
  });

  it('inline: 비면 렌더 안 함', () => {
    expect(renderToStaticMarkup(createElement(RelatedGuidesView, { items: [], variant: 'inline' }))).toBe('');
  });
});

describe('orderBySlugs', () => {
  it('인자 순서대로 정렬하고 없는 slug는 뺀다', () => {
    const rows = [{ slug: 'b' }, { slug: 'a' }, { slug: 'c' }];
    expect(orderBySlugs(rows, ['c', 'x', 'a'])).toEqual([{ slug: 'c' }, { slug: 'a' }]);
  });
});
