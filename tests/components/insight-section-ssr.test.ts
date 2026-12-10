import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { InsightSection } from '@/components/ui/insight-section';

(globalThis as unknown as { React: typeof React }).React = React;

const r = (el: React.ReactElement) => renderToStaticMarkup(el);

describe('InsightSection', () => {
  it('B안 블록, 상승 up·하락 brand·수치 굵게', () => {
    const h = r(createElement(InsightSection, { sentences: ['매매가는 3.67억으로 23% 상승했습니다.', '전세는 하락했습니다.'] }));
    expect(h).toContain('aria-labelledby="insight-h"'); expect(h).toContain('md:rounded-section');
    expect(h).toContain('<span class="font-semibold text-up">상승</span>');
    expect(h).toContain('<span class="font-semibold text-brand">하락</span>');
    expect(h).toContain('<strong class="font-semibold">3.67억</strong>');
    expect(h).not.toContain('var(--color-');
  });
  it('문장이 없으면 렌더하지 않음', () => expect(r(createElement(InsightSection, { sentences: [] }))).toBe(''));
});
