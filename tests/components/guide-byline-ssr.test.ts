import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { GuideByline } from '@/app/(public)/guide/[slug]/_components/guide-byline';

// 컴포넌트는 자동 JSX 런타임을 쓰지만 vitest(esbuild)는 classic 런타임으로 변환한다. 전역 shim.
(globalThis as unknown as { React: typeof React }).React = React;

const render = (published: string, updated: string) =>
  renderToStaticMarkup(createElement(GuideByline, { published, updated }));
const text = (html: string) => html.replace(/<[^>]+>/g, '');

describe('GuideByline SSR', () => {
  it('수정일이 다르면 작성일·수정일을 각각 <time>으로 감싼다', () => {
    const html = render('2026-06-30', '2026-12-27');
    expect(text(html)).toBe('글 임장ON 운영자 · 2026.06.30 작성 · 2026.12.27 수정');
    expect(html).toContain('<time dateTime="2026-06-30">2026.06.30</time>');
    expect(html).toContain('<time dateTime="2026-12-27">2026.12.27</time>');
  });
  it('수정일이 같으면 수정 부분을 생략한다', () => {
    const html = render('2026-06-30', '2026-06-30');
    expect(text(html)).toBe('글 임장ON 운영자 · 2026.06.30 작성');
    expect(html.match(/<time /g)).toHaveLength(1);
  });
});
