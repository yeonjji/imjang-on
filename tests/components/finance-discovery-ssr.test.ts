import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { RelatedLoans } from '@/app/(public)/finance/[seq]/_components/related-loans';
import { DiscoveryPropertyCard } from '@/app/(public)/finance/[seq]/_components/discovery-property-card';
import { JeonseDiscoverySection } from '@/app/(public)/jeonse-guarantee/[grntDvcd]/_components/jeonse-discovery-section';

// vitest(esbuild) classic JSX 런타임용 shim
(globalThis as unknown as { React: typeof React }).React = React;

const r = (el: React.ReactElement) => renderToStaticMarkup(el);

describe('finance discovery SSR — B안', () => {
  it('RelatedLoans: 제목줄 캡션으로 안내 문장, 카드 rounded-card·neutral 이유 태그, 비면 null', () => {
    const items = [
      { seq: 7, finprdnm: '보금자리론', lnlmt: 42000, irt: '3.95~4.25', summaryLine: '주거·전월세 · 금융취약·채무조정 대상', reasons: [{ label: '같은 목적' }] },
    ] as unknown as React.ComponentProps<typeof RelatedLoans>['items'];
    const h = r(createElement(RelatedLoans, { items }));
    expect(h).toMatch(/<h2 id="related-loans-h"[^>]*>함께 비교할 만한 상품<\/h2><p class="text-sm text-muted">추천 순서는 임장ON이/);
    expect(h).toContain('rounded-card border border-line bg-surface');
    expect(h).toContain('bg-fill text-ink-sub">같은 목적');
    expect(h).toContain('한도 42,000만원');
    expect(h).toContain('href="/finance/7"');
    expect(r(createElement(RelatedLoans, { items: [] }))).toBe('');
  });

  it('DiscoveryPropertyCard: 행, deal 태그, 이름 줄바꿈', () => {
    const property = {
      id: 1n, propertyType: 'APARTMENT', name: '더샵부평센트럴시티', region: { fullName: '인천광역시 부평구' }, txCount12m: 3103,
      saleCount12m: 1, saleAvgPrice12m: 51900, jeonseCount12m: 1, jeonseAvgDeposit12m: 32400,
      wolseCount12m: 0, wolseAvgDeposit12m: null, wolseAvgRent12m: null,
    } as unknown as React.ComponentProps<typeof DiscoveryPropertyCard>['property'];
    const h = r(createElement(DiscoveryPropertyCard, { property }));
    expect(h).toContain('border-t border-fill');
    expect(h).toContain('인천광역시 부평구 · 거래 3103건');
    expect(h).toContain('bg-deal-sale-bg text-deal-sale">매매');
    expect(h).toContain('bg-deal-jeonse-bg text-deal-jeonse">전세');
    expect(h).not.toContain('>월세<');
    for (const bad of ['truncate', 'var(--color-', 'rounded-xl']) expect(h).not.toContain(bad);
  });

  it('JeonseDiscoverySection: DetailSection, 타일 rounded-card, 생활편의·출처는 항상', () => {
    const h = r(createElement(JeonseDiscoverySection, { briefing: null, weeklySubscriptions: [], relatedLoans: [] }));
    expect(h).toContain('id="jeonse-discovery-h"');
    expect(h).toContain('생활편의 둘러보기');
    expect(h).not.toContain('rounded-card bg-[var(--color-soft)]');
  });
});
