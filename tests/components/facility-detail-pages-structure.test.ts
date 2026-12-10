import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const PAGE = { hospital: 'medical/hospital/[sigunguCode]/[id]', pharmacy: 'medical/pharmacy/[sigunguCode]/[id]', childcare: 'childcare/[sigunguCode]/[id]', school: 'school/[sigunguCode]/[id]', urban: 'urban/[category]/[id]', charger: 'urban/charger/[id]', amenity: 'amenity/[category]/[id]' } as const;
const TAIL = ['id="map"', '<NearbyApartments', '<NearbySubway', '<NearbyInfra', '<BoardBriefingSection', '<RelatedGuides'];
const ORDER: Record<keyof typeof PAGE, string[]> = {
  hospital: ['<HospitalHero', '<HospitalSummaryCards', '<HospitalTabs', '<SourceCaption', '<HospitalCareEnv', '<HospitalSameDept', ...TAIL, '<Faq', '<MainSourceBlock'],
  pharmacy: ['<PharmacyHero', '<PharmacyInfo', '<SourceCaption', '<PharmacyHours', '<PharmacyNeighborhood', ...TAIL, '<Faq', '<MainSourceBlock'],
  childcare: ['<ChildcareHero', '<ChildcareInfo', '<ChildcareFacility', '<ChildcareCareEnv', '<ChildcareAgeBreakdown', '<ChildcareWaitList', '<ChildcareStaff', '<SourceCaption', 'id="map"', '<NearbyApartments', '<NearbyChildcare', '<NearbySubway', '<NearbyInfra', '<BoardBriefingSection', '<RelatedGuides', '<Faq', '<MainSourceBlock'],
  school: ['<SchoolHero', '<SchoolInfo', '<SchoolEduEnv', '<SourceCaption', 'id="map"', '<NearbyApartments', '<NearbyChildcare', '<NearbySubway', '<NearbyInfra', '<BoardBriefingSection', '<RelatedGuides', '<Faq', '<MainSourceBlock'],
  urban: ['<UrbanHero', '<ParkInfo', '<ParkCatchment', '<ParkFacilities', '<UrbanInfo', '<ParkingHoursTable', '<ParkingFeeGrid', '<ParkingFeeCompare', '<ParkingExtras', '<SourceCaption', ...TAIL, '<Faq', '<MainSourceBlock'],
  charger: ['<ChargerHero', '<ChargerAccessNotice', '<ChargerStatusTable', '<ChargerGuide', '<UrbanInfo', '<SourceCaption', ...TAIL, '<Faq', '<MainSourceBlock'],
  amenity: ['<AmenityHero', '<MarketOverview', '<AmenityInfo', '<SourceCaption', '<MarketProducts', ...TAIL, '<MainSourceBlock'],
};
// 사이드바는 FacilityDetailLayout의 sidebar prop이라 소스에서 본문보다 앞에 온다 → 순서 대신 존재만 본다
const SIDEBAR = { hospital: '<HospitalSidebar', pharmacy: '<PharmacySidebar', childcare: '<ChildcareDetailSidebar', school: '<SchoolDetailSidebar', urban: '<UrbanDetailSidebar', charger: '<UrbanDetailSidebar', amenity: '<AmenityDetailSidebar' } as const;
const DONE: (keyof typeof PAGE)[] = ['hospital', 'pharmacy', 'childcare', 'school', 'urban', 'charger', 'amenity']; // 각 태스크가 자기 키를 더한다

describe('시설 상세 페이지 구조', () => {
  it.each(DONE)('%s: 섹션 순서 불변 + B 셸 + 공용 variant', (k) => {
    const s = readFileSync(join(process.cwd(), 'app/(public)', PAGE[k], 'page.tsx'), 'utf8');
    const idx = ORDER[k].map((m) => s.indexOf(m)); expect(idx.every((v) => v >= 0)).toBe(true); expect(idx).toEqual([...idx].sort((a, b) => a - b));
    expect(s).toMatch(new RegExp(`sidebar=\\{${SIDEBAR[k]}`));
    for (const m of ['<FacilityDetailLayout', 'variant="section" />', '<DetailSection id="map" titleId="map-h" title="위치">', 'className="px-4 md:px-1"']) expect(s).toContain(m);
    expect(s).toMatch(/<NearbyApartments items=\{apts\} variant="section" \/>/); expect(s).toContain('<NearbySubway data={subway} variant="section" />'); expect(s).toContain('<NearbyInfra categories={infra} variant="section" />');
    expect(s).toMatch(/<RelatedGuides pageKey="[\w/]+" variant="section" \/>/); expect(s).toMatch(/<MainSourceBlock id=[^>]+variant="section" \/>/);
    if (k !== 'amenity') expect(s).toMatch(/<Faq items=\{\w+\} variant="block" \/>/);
    for (const bad of ['px-6 py-10', '_320px]', 'var(--color-', '<Card', 'items-start']) expect(s).not.toContain(bad);
  });
});
