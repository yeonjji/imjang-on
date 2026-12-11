import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { GuideRow, GuidePageLinks, guideChipClass } from '@/app/(public)/guide/_components/guide-list-parts';

(globalThis as unknown as { React: typeof React }).React = React;
const r = renderToStaticMarkup;

describe('guide-list-parts SSR', () => {
  it('GuideRow: 태그 brand, 늘린 제목 링크, 요약 ink-sub, 장식 ›', () => {
    const h = r(createElement('ul', null, createElement(GuideRow, { slug: '관리비-구축-신축', title: '아파트관리비구축과신축은어디서차이날까아주긴제목', summary: 'S', category: 'REALESTATE' })));
    expect(h).toContain('bg-brand-soft text-brand-strong">부동산</span>');
    expect(h).toMatch(/<a [^>]*class="[^"]*break-words[^"]*after:absolute after:inset-0[^"]*"[^>]*href="\/guide\/관리비-구축-신축"/);
    for (const c of ['relative grid', 'min-w-0', 'line-clamp-2', 'text-ink-sub', 'border-t border-fill', 'hover:bg-fill-subtle']) expect(h).toContain(c);
    expect(h).toContain('<span aria-hidden="true" class="text-[13px] text-muted">›</span>');
    for (const bad of ['var(--color-', 'rounded-card', 'bg-white']) expect(h).not.toContain(bad);
  });
  it('guideChipClass: 활성 brand-soft(검정 금지), 비활성 fill', () => {
    expect(guideChipClass(true)).toContain('bg-brand-soft text-brand-strong shadow-[inset_0_0_0_1px_var(--color-brand-line)]');
    expect(guideChipClass(false)).toContain('bg-fill text-ink-sub');
    expect(guideChipClass(true)).not.toMatch(/bg-ink|bg-brand(?![-\w])|text-white/);
  });
  it('GuidePageLinks: 1페이지뿐이면 null, 현재±2 범위, aria-current', () => {
    expect(r(createElement(GuidePageLinks, { page: 1, totalPages: 1, hrefFor: (p) => `/g?page=${p}` }))).toBe('');
    const h = r(createElement(GuidePageLinks, { page: 5, totalPages: 6, hrefFor: (p) => `/guide?category=LIFE&page=${p}` }));
    expect([...h.matchAll(/>(\d+)<\/a>/g)].map((m) => m[1])).toEqual(['3', '4', '5', '6']);
    expect(h).toMatch(/<a [^>]*href="\/guide\?category=LIFE&amp;page=5"[^>]*aria-current="page"|aria-current="page"[^>]*href="\/guide\?category=LIFE&amp;page=5"/);
    expect(h).toContain('tabular-nums');
  });
});
