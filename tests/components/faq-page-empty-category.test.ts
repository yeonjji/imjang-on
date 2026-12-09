import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { FaqCategory } from '@/lib/faq/data';
import type { FaqStats } from '@/lib/faq/stats';

const { statsMock } = vi.hoisted(() => {
  // 페이지 모듈이 import 시점에 JSX를 평가하므로 shim을 import보다 먼저 건다.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  (globalThis as unknown as { React: unknown }).React = require('react');
  return { statsMock: vi.fn() };
});
vi.mock('@/lib/faq/stats', () => ({ getFaqStats: () => statsMock() }));
vi.mock('@/lib/faq/data', async (importOriginal) => {
  const orig = await importOriginal<typeof import('@/lib/faq/data')>();
  return { ...orig, resolveFaq: (c: FaqCategory, s: FaqStats | null) => (c === 'park' ? [] : orig.resolveFaq(c, s)) };
});

import FaqPage from '@/app/(public)/faq/page';

describe('faq: 빈 카테고리', () => {
  it('목차·섹션에서 모두 제외', async () => {
    statsMock.mockResolvedValue(null);
    const h = renderToStaticMarkup(await FaqPage());
    expect(h.match(/<a href="#faq-park"/g)).toBeNull();
    expect(h).not.toContain('id="faq-park"');
    expect(h.match(/<a href="#faq-/g)).toHaveLength(26);
  });
});
