import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SectionGuideLink } from '@/app/(public)/apt/[id]/_components/section-guide-link';

(globalThis as unknown as { React: typeof React }).React = React;

const items = [
  { slug: 'a', title: '첫 가이드' },
  { slug: 'b', title: '둘째 가이드' },
];
const html = (i?: { slug: string; title: string }[]) => renderToStaticMarkup(createElement(SectionGuideLink, { items: i }));

describe('SectionGuideLink', () => {
  it('B안: 블록 밖 글자 들임·토큰 유틸리티', () => {
    const h = html(items);
    for (const c of ['mt-2', 'px-4', 'md:px-1', 'text-brand']) expect(h).toContain(c);
    for (const bad of ['-mt-5', 'var(--color-']) expect(h).not.toContain(bad);
    expect(h).toContain('관련 분석 · 첫 가이드 →');
    expect(h).toContain('관련 분석 · 둘째 가이드 →');
  });
  it('항목이 없으면 렌더하지 않는다', () => {
    expect(html([])).toBe('');
    expect(html(undefined)).toBe('');
  });
});
