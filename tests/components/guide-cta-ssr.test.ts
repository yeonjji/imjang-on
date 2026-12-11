import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { LIFE_GROUPS } from '@/app/(public)/_components/life-menu';
import { GuideCta } from '@/app/(public)/guide/[slug]/_components/guide-cta';

// BoardDetailCta는 DB를 읽으므로 스텁
vi.mock('@/app/(public)/board/[id]/_components/board-detail-cta', () => ({
  BoardDetailCta: (p: { variant?: string }) => createElement('div', { 'data-bdc': p.variant ?? 'grid' }),
}));

(globalThis as unknown as { React: typeof React }).React = React;

const r = renderToStaticMarkup;
const pick = (s: string) => LIFE_GROUPS.find((g) => g.slug === s)!;

describe('GuideCta', () => {
  it('의료: 블록 + 링크 행, 문구 그대로', () => {
    const h = r(createElement(GuideCta, { category: 'MEDICAL' }));
    expect(h).toContain('<h2 id="guide-cta-medical"');
    expect(h).toContain('우리 동네 의료 인프라');
    expect(h).toContain(pick('medical').intro);
    for (const i of pick('medical').items) expect(h).toContain(`href="${i.href}"`);
    for (const c of ['md:rounded-section', 'border-t border-fill', 'min-w-0', 'text-[13px] text-muted']) expect(h).toContain(c);
    for (const bad of ['sm:grid-cols-2', 'rounded-card', 'var(--color-', 'mt-12']) expect(h).not.toContain(bad);
    for (const i of pick('medical').items) expect(h).toContain(i.label);
    for (const e of ['🏥', '💊', '🏫', '👶']) expect(h).not.toContain(e);
  });
  it('학교·보육: 교육 그룹', () => {
    for (const c of ['SCHOOL', 'CHILDCARE'] as const) { const h = r(createElement(GuideCta, { category: c })); expect(h).toContain('교육·보육 시설 둘러보기'); for (const e of ['🏫', '👶']) expect(h).not.toContain(e); }
  });
  it('생활: 4그룹 링크 행(그리드 카드 아님)', () => {
    const h = r(createElement(GuideCta, { category: 'LIFE' }));
    expect(h).toContain('생활편의 둘러보기');
    expect(h).toContain('교육·의료·상권·도시인프라를 한눈에');
    for (const g of LIFE_GROUPS) {
      expect(h).toContain(`href="${g.items[0].href}"`);
      expect(h).toContain(`>${g.label}<`);
    }
    expect(h).not.toContain('sm:grid-cols-4');
  });
  it.each(['REALESTATE', 'SUBSCRIPTION', 'FINANCE'] as const)('%s: BoardDetailCta stack', (c) => {
    expect(r(createElement(GuideCta, { category: c }))).toBe('<div data-bdc="stack"></div>');
  });
});
