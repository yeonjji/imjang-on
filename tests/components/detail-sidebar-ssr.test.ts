import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Property } from '@prisma/client';
import { DetailSidebar } from '@/app/(public)/apt/[id]/_components/detail-sidebar';

(globalThis as unknown as { React: typeof React }).React = React;

const r = (el: React.ReactElement) => renderToStaticMarkup(el);
const text = (h: string) => h.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
const P = { id: 1n, name: '헬리오시티', saleLastPrice: 218000, jeonseLastDeposit: 105000, txCount12m: 12 } as unknown as Property;

describe('DetailSidebar', () => {
  it('sticky 유지, 블록 2개, 요약 문구 그대로, 바로가기 활성 표시 없음', () => {
    const h = r(createElement(DetailSidebar, { property: P, showComplex: true }));
    expect(h).toMatch(/^<div class="sticky top-24/);
    expect(h.match(/md:rounded-section/g)).toHaveLength(2);
    for (const s of ['매매 최근 21.8억', '전세 최근 10.5억', '12개월 거래 12건']) expect(text(h)).toContain(s);
    for (const c of ['border-fill', 'rounded-chip', 'hover:bg-fill', 'text-ink-sub', 'tabular-nums']) expect(h).toContain(c);
    for (const bad of ['var(--color-', 'rounded-xl', 'bg-brand-soft', 'aria-current']) expect(h).not.toContain(bad);
    expect(h).not.toMatch(/first:mt-0|(?<![:\w-])mt-2\.5/);
    expect(h).toContain('gap-2.5');
    expect(h).toContain('lg:max-h-[calc(100vh-7rem)]');
    expect(h).toContain('href="#complex"'); expect(h).not.toContain('href="#maintenance-cost"');
  });

  it('nearAnchor면 #poi 대신 #near(주변 시설), 기본은 #poi', () => {
    const on = r(createElement(DetailSidebar, { property: P, nearAnchor: true }));
    expect(on).toContain('href="#near"'); expect(on).not.toContain('href="#poi"'); expect(text(on)).toContain('주변 시설');
    const off = r(createElement(DetailSidebar, { property: P }));
    expect(off).toContain('href="#poi"'); expect(off).not.toContain('href="#near"');
  });
});
