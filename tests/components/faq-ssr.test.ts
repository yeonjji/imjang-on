import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Faq, FaqList } from '@/app/(public)/_components/faq';

(globalThis as unknown as { React: typeof React }).React = React;

describe('Faq', () => {
  it('상세: /faq 전체 보기 링크, JSON-LD는 전달 문항만', () => {
    const h = renderToStaticMarkup(createElement(Faq, { items: [{ q: '단지 질문?', a: '답' }] }));
    expect(h).toContain('href="/faq"');
    expect(h).toContain('자주 묻는 질문 전체 보기');
    expect(h).toContain('단지 질문?');
    expect(h).not.toContain('실거래가와 호가는 어떻게 다른가요?');
  });
  it('목록(showAllLink=false): 링크 없음', () => {
    const h = renderToStaticMarkup(createElement(Faq, { items: [{ q: '질문?', a: '답' }], showAllLink: false }));
    expect(h).not.toContain('자주 묻는 질문 전체 보기');
  });
  it('variant=block: Section + 블록 안 행', () => {
    const h = renderToStaticMarkup(createElement(Faq, { items: [{ q: '질문1?', a: '답' }, { q: '질문2?', a: '답' }], showAllLink: false, variant: 'block' }));
    expect(h).toMatch(/<section[^>]*aria-labelledby="faq-h"/);
    for (const c of ['md:rounded-section', 'border-t border-fill', 'first:border-t-0', 'md:px-6']) expect(h).toContain(c);
    expect(h).toContain('질문1?'); expect(h).not.toContain('space-y-3');
  });
  it('기본 variant는 기존 카드형 그대로', () => {
    const h = renderToStaticMarkup(createElement(Faq, { items: [{ q: '질문?', a: '답' }] }));
    expect(h).toContain('space-y-3'); expect(h).toContain('rounded-card border'); expect(h).not.toContain('faq-h');
  });
  it('block 기본(id 없음) 출력은 지금과 같다 — 허브·상세·시설 목록 보호', () => {
    const h = renderToStaticMarkup(createElement(FaqList, { items: [{ q: 'Q?', a: 'A' }], variant: 'block' }));
    expect(h).toMatch(/^<section aria-labelledby="faq-h" class="scroll-mt-24 mt-2\.5 border-y border-line bg-surface px-4 py-5 md:mt-12 md:border-0 md:bg-transparent md:p-0">/);
  });
  it('block + id·className: 섹션 앵커와 고유 제목 id, 클래스 병합', () => {
    const h = renderToStaticMarkup(createElement(FaqList, { items: [{ q: 'Q?', a: 'A' }], variant: 'block', id: 'faq-apt', title: '아파트 실거래가', className: 'scroll-mt-[140px] md:mt-8 lg:scroll-mt-24' }));
    expect(h).toMatch(/^<section id="faq-apt" aria-labelledby="faq-apt-h" class="[^"]*scroll-mt-\[140px\][^"]*md:mt-8 lg:scroll-mt-24"/);
    expect(h).toContain('<h2 id="faq-apt-h"'); expect(h).not.toContain('"faq-h"');
    const cls = h.match(/^<section [^>]*class="([^"]*)"/)![1].split(' ');
    expect(cls).not.toContain('scroll-mt-24'); expect(cls).not.toContain('md:mt-12');
  });
  it('cards는 id·className을 무시', () => {
    const h = renderToStaticMarkup(createElement(FaqList, { items: [{ q: 'Q?', a: 'A' }], id: 'x', className: 'y' }));
    expect(h).toMatch(/^<section class="mt-12">/);
  });
});
