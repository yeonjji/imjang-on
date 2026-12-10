import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { InfoHeader, InfoPage, InfoSection } from '@/app/(public)/_components/info-page';

(globalThis as unknown as { React: typeof React }).React = React;

const r = (el: React.ReactElement) => renderToStaticMarkup(el);

describe('info-page 셸', () => {
  it('InfoHeader: 흰 띠 + h1 + 설명 + 13px 메타', () => {
    const h = r(createElement(InfoHeader, { title: '이용약관', description: '설명', meta: '시행일: X' }));
    expect(h).toContain('border-b border-line bg-surface');
    expect(h).toMatch(/<h1[^>]*>이용약관<\/h1>/);
    expect(h).toContain('<span class="mt-1.5 block text-[13px] font-medium text-muted">시행일: X</span>');
  });
  it('InfoHeader: 메타만 있으면 mt 없음, 둘 다 없으면 설명 p 없음', () => {
    expect(r(createElement(InfoHeader, { title: 'T', meta: 'M' }))).toContain('<span class="block text-[13px] font-medium text-muted">M</span>');
    expect(r(createElement(InfoHeader, { title: 'T' }))).not.toContain('text-ink-sub');
  });
  it('InfoPage: 1180 컨테이너 안 760 본문 열', () => {
    const h = r(createElement(InfoPage, { title: 'T', children: createElement('p', null, 'B') }));
    expect(h).toContain('<article class="mx-auto max-w-[1180px] pb-16 md:px-6"><div class="min-w-0 md:max-w-[760px]"><p>B</p>');
  });
  it('InfoSection: 앵커 id·제목 id, 블록 바깥 제목, md 흰 블록', () => {
    const h = r(createElement(InfoSection, { id: 'ops', title: '운영 주체', children: 'C' }));
    expect(h).toMatch(/<section id="ops" aria-labelledby="ops-h" class="[^"]*scroll-mt-24[^"]*md:mt-8/);
    expect(h).toContain('<h2 id="ops-h"');
    expect(h).not.toContain('md:mt-12');
    for (const c of ['md:rounded-section', 'md:border-line', 'md:bg-surface', 'md:px-6', 'md:py-5']) expect(h).toContain(c);
    expect(h).not.toContain('var(--color-');
  });
});
