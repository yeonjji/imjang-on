import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { LocationFacts } from '@/components/ui/location-facts';

(globalThis as unknown as { React: typeof React }).React = React;

const subway = {
  stations: [{ id: 'a', name: '옥수역', lines: ['경원선'], isTransfer: false, distanceMeters: 560 }],
  fallback: false,
};

describe('LocationFacts SSR', () => {
  it('주소와 가까운 역 행을 낸다', () => {
    const html = renderToStaticMarkup(createElement(LocationFacts, { address: '서울 성동구 옥수동 1', subway }));
    expect(html).toMatch(/<dt[^>]*>주소<\/dt>\s*<dd[^>]*>서울 성동구 옥수동 1/);
    expect(html).toMatch(/<dt[^>]*>가까운 역<\/dt>/);
    expect(html).toContain('옥수역(경원선) 560m · 도보 7분');
  });
  it('subway가 null이거나 역이 0개면 가까운 역 행이 없다', () => {
    const a = renderToStaticMarkup(createElement(LocationFacts, { address: '주소', subway: null }));
    const b = renderToStaticMarkup(createElement(LocationFacts, { address: '주소', subway: { stations: [], fallback: false } }));
    expect(a).not.toContain('가까운 역');
    expect(b).not.toContain('가까운 역');
    expect(a).toContain('주소');
  });
  it('showAddress=false면 주소 행을 숨긴다', () => {
    const html = renderToStaticMarkup(createElement(LocationFacts, { address: '서울 성동구', subway, showAddress: false }));
    expect(html).not.toMatch(/<dt[^>]*>주소<\/dt>/);
    expect(html).toContain('가까운 역');
  });
  it('보일 행이 없으면 아무것도 렌더하지 않는다', () => {
    const html = renderToStaticMarkup(createElement(LocationFacts, { address: '주소', subway: null, showAddress: false }));
    expect(html).toBe('');
  });
});
