import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const src = (k: string) => readFileSync(join(process.cwd(), 'app/(public)', k, '[id]/page.tsx'), 'utf8');
const APT = ['<PropertyDetailHero', '<InsightDashboard', '<DealSummarySection', 'id="map"', '<UnifiedTransactionTable', '<PriceCharts', '<DongTransactionSection', '<AreaComparison', '<ComplexInfoSection', '<MaintenanceCostSection', '<BuildingRegisterSection', '<SameFloorObservation', '<FloorPremiumView', '<TransactionFlagsView', '<NearbyPriceComparison', '<NearbySubscriptions', '<SchoolZoneSection', '<NearbySubway', '<NearbyInfra', '<BoardBriefingSection', '<RelatedGuides', '<Faq', '<MainSourceBlock', '<DetailSidebar'];
const OV = [
  '<PropertyDetailHero', '<InsightSection', '<DealSummarySection', 'id="map"', '<LocationFacts', '<UnifiedTransactionTable', '<PriceCharts', '<DongTransactionSection', '<AreaComparison', '<ComplexInfoSection', '<BuildingRegisterSection', '<SameFloorObservation', '<FloorPremiumView', '<TransactionFlagsView', '<NearbyPriceComparison', '<NearbySummary', '<RelatedGuides', '<Faq', '<MainSourceBlock', '<DetailSidebar',
];

describe('상세 페이지 구조', () => {
  it.each([['apt', APT, '<InsightDashboard'], ['officetel', OV, '<InsightSection'], ['villa', OV, '<InsightSection']] as const)('%s: 섹션 순서 불변 + B 셸', (k, order, insight) => {
    const s = src(k); const idx = order.map((m) => s.indexOf(m));
    expect(idx.every((v) => v >= 0)).toBe(true);
    expect(idx).toEqual([...idx].sort((a, b) => a - b));
    expect(s).toContain('lg:grid-cols-[minmax(0,1fr)_280px]');
    const body = s.indexOf('<div className="flex min-w-0 flex-col">');
    expect(body).toBeGreaterThanOrEqual(0);
    expect(body).toBeLessThan(s.indexOf(insight));
    expect(s.indexOf('<PropertyDetailHero')).toBeLessThan(s.indexOf('max-w-[1180px]'));
    expect(s).not.toContain('px-6 py-12'); expect(s).not.toContain('items-start');
  });

  it('apt: 공용 섹션은 section variant, FAQ는 block, 기존 인프라 모듈 유지', () => {
    const s = src('apt');
    for (const m of ['<NearbySubway data={subway} variant="section" />', '<NearbyInfra categories={infra} variant="section" />', 'variant="block"', '<MainSourceBlock id="molit-rtms" variant="section" />']) expect(s).toContain(m);
    expect(s).toMatch(/<RelatedGuides pageKey="\w+" variant="section" \/>/);
    for (const m of ['<NearbySummary', '<LocationFacts', 'compact: true', 'nearAnchor']) expect(s).not.toContain(m);
  });

  it.each(['officetel', 'villa'])('%s: 축소 모듈 적용, 지하철·인프라·브리핑 제거', (k) => {
    const s = src(k);
    for (const m of ['<NearbySummary kind="단지" infra={infra}', '<LocationFacts', 'showAddress={!addr.street}', 'limit={5}', 'compact: true', 'nearAnchor', 'VILLA_OFFICETEL_GUIDE_SLUGS', 'variant="block"', '<MainSourceBlock id="molit-rtms" variant="section" />']) expect(s).toContain(m);
    for (const m of ['<NearbySubway', '<NearbyInfra', '<BoardBriefingSection']) expect(s).not.toContain(m);
  });
});
