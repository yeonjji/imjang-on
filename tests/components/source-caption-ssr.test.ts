import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SourceCaption } from '@/components/ui/source-caption';

(globalThis as unknown as { React: typeof React }).React = React;

// 스펙 §2.3 캡션 = 13px, muted 토큰
describe('SourceCaption SSR', () => {
  it('캡션은 text-[13px] text-muted이고 text-xs를 쓰지 않는다', () => {
    const html = renderToStaticMarkup(createElement(SourceCaption, { ids: ['molit-rtms'] }));
    expect(html).toContain('text-[13px]');
    expect(html).toContain('text-muted');
    expect(html).not.toContain('text-xs');
  });
});
