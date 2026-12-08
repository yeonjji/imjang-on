import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Section } from '@/components/ui/section';
import { Block, Row, rowClass } from '@/components/ui/block';

(globalThis as unknown as { React: typeof React }).React = React;
const r = (el: React.ReactElement) => renderToStaticMarkup(el);

describe('Section', () => {
  it('제목·캡션·액션·앵커와 모바일 띠/데스크톱 투명 클래스', () => {
    const s = r(createElement(Section, { titleId: 't-h', title: '제목', caption: '보조', action: createElement('a', { href: '/x' }, '전체 →'), id: 'anchor', children: 'BODY' }));
    expect(s).toMatch(/^<section[^>]*id="anchor"[^>]*aria-labelledby="t-h"|^<section[^>]*aria-labelledby="t-h"[^>]*id="anchor"/);
    expect(s).toContain('<h2 id="t-h"');
    for (const c of ['border-y', 'bg-surface', 'md:bg-transparent', 'md:border-0', 'md:mt-12', 'mt-2.5', 'scroll-mt-24']) expect(s).toContain(c);
    expect(s).toContain('ml-auto');
    expect(s).toContain('href="/x"');
    expect(s).toContain('BODY');
    expect(s).not.toMatch(/shadow/);
  });
  it('caption 없으면 <p> 없음', () => {
    expect(r(createElement(Section, { titleId: 'a', title: 'T', children: 'B' }))).not.toContain('<p');
  });
});

describe('Block/Row', () => {
  it('Block 기본: 데스크톱 카드 크롬, 모바일 크롬 없음, className 우선', () => {
    const b = r(createElement(Block, { className: 'md:p-7' }, 'X'));
    for (const c of ['md:rounded-section', 'md:border', 'md:border-line', 'md:bg-surface', 'md:p-7']) expect(b).toContain(c);
    expect(b).not.toContain('border-y');
  });
  it('Block standalone·subtle·section', () => {
    const sa = r(createElement(Block, { standalone: true, tone: 'subtle', as: 'section', 'aria-labelledby': 'h' }, 'X'));
    expect(sa.startsWith('<section')).toBe(true);
    for (const c of ['bg-fill-subtle', 'border-y', 'mt-2.5', 'md:mt-12']) expect(sa).toContain(c);
    expect(sa).not.toContain('bg-surface');
  });
  it('Row', () => {
    expect(r(createElement(Row, null, 'R'))).toContain('border-fill');
    expect(rowClass).toContain('first:border-t-0');
  });
});
