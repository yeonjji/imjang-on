import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MedicalPageLinks } from '@/app/(public)/medical/_components/medical-page-links';

(globalThis as unknown as { React: typeof React }).React = React;
const r = (el: React.ReactElement) => renderToStaticMarkup(el);

describe('MedicalPageLinks', () => {
  it('현재 페이지 brand-soft + aria-current, ±2 범위, 쿼리 키 유지·q 없음', () => {
    const h = r(createElement(MedicalPageLinks, { basePath: '/medical/hospital', current: 5, totalPages: 20, query: { region: '11260', type: '21', q: undefined } }));
    expect(h.match(/<a /g)).toHaveLength(5);
    expect(h).toMatch(/<a [^>]*href="\/medical\/hospital\?region=11260&amp;type=21&amp;page=5"[^>]*aria-current="page"[^>]*class="[^"]*bg-brand-soft text-brand-strong|<a [^>]*class="[^"]*bg-brand-soft text-brand-strong[^"]*"[^>]*href="\/medical\/hospital\?region=11260&amp;type=21&amp;page=5"/);
    expect(h).toContain('aria-current="page"');
    for (const c of ['rounded-chip', 'h-11', 'min-w-[44px]', 'tabular-nums', 'bg-fill text-ink-sub']) expect(h).toContain(c);
    for (const bad of ['text-white', 'bg-[var(--color-blue)]', 'rounded-lg']) expect(h).not.toContain(bad);
  });
  it('1페이지뿐이면 렌더하지 않음', () => {
    expect(r(createElement(MedicalPageLinks, { basePath: '/medical/pharmacy', current: 1, totalPages: 1, query: {} }))).toBe('');
  });
});
