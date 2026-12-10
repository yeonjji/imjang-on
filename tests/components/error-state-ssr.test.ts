import { describe, it, expect, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

vi.hoisted(() => {
  // 페이지 모듈이 import 시점에 JSX를 평가하므로 shim을 import보다 먼저 건다.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  (globalThis as unknown as { React: unknown }).React = require('react');
});
vi.mock('@/lib/stale-chunk', () => ({ isStaleChunkError: () => false, reloadIfStaleChunk: () => false }));

import NotFound from '@/app/not-found';
import ErrorPage from '@/app/error';

const r = renderToStaticMarkup;

describe('ErrorState B 토큰', () => {
  it('404: 토큰 유틸리티만, 13px 코드, 홈 brand 버튼', () => {
    const h = r(createElement(NotFound));
    expect(h).toContain('bg-brand-soft text-brand');
    expect(h).toContain('text-[13px] font-bold tracking-wide text-muted');
    expect(h).toMatch(/<a class="[^"]*bg-brand [^"]*hover:bg-brand-strong[^"]*" href="\/">홈으로<\/a>/);
    expect(h).toContain('rounded-card border border-line bg-surface');
    for (const b of ['var(--color-', 'font-black', 'bg-white', 'text-xs', 'text-[11px]', 'shadow-']) expect(h).not.toContain(b);
  });
  it('500: 오류 코드 13px muted, 홈 secondary, 바로가기 3개', () => {
    const h = r(createElement(ErrorPage, { error: Object.assign(new Error('x'), { digest: 'd1' }), reset: () => {} }));
    expect(h).toContain('<p class="mt-6 text-[13px] text-muted">오류 코드: d1</p>');
    expect(h.match(/rounded-field border border-line bg-surface/g)!.length).toBeGreaterThanOrEqual(4);
    for (const b of ['var(--color-', 'font-black', 'bg-white']) expect(h).not.toContain(b);
  });
});
