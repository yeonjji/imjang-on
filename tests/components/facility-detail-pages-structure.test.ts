import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const PAGE = { hospital: 'medical/hospital/[sigunguCode]/[id]', pharmacy: 'medical/pharmacy/[sigunguCode]/[id]', childcare: 'childcare/[sigunguCode]/[id]', school: 'school/[sigunguCode]/[id]', urban: 'urban/[category]/[id]', charger: 'urban/charger/[id]', amenity: 'amenity/[category]/[id]' } as const;
const TAIL = ['id="map"', '<NearbyApartments', '<NearbySubway', '<NearbyInfra', '<BoardBriefingSection', '<RelatedGuides'];
const NEW_TAIL = ['id="map"', '<LocationFacts', '<NearbySummary'];
const ORDER: Record<keyof typeof PAGE, string[]> = {
  hospital: ['<HospitalHero', '<HospitalSummaryCards', '<HospitalTabs', '<SourceCaption', '<HospitalCareEnv', '<HospitalSameDept', ...NEW_TAIL, '<RelatedGuides', '<Faq', '<MainSourceBlock'],
  pharmacy: ['<PharmacyHero', '<PharmacyInfo', '<SourceCaption', '<PharmacyHours', '<PharmacyNeighborhood', ...NEW_TAIL, '<Faq', '<MainSourceBlock'],
  childcare: ['<ChildcareHero', '<ChildcareInfo', '<ChildcareFacility', '<ChildcareCareEnv', '<ChildcareAgeBreakdown', '<ChildcareWaitList', '<ChildcareStaff', '<SourceCaption', ...NEW_TAIL, '<NearbyChildcare', '<RelatedGuides', '<Faq', '<MainSourceBlock'],
  school: ['<SchoolHero', '<SchoolInfo', '<SchoolEduEnv', '<SourceCaption', ...NEW_TAIL, '<NearbyChildcare', '<RelatedGuides', '<Faq', '<MainSourceBlock'],
  urban: ['<UrbanHero', '<ParkInfo', '<ParkCatchment', '<ParkFacilities', '<UrbanInfo', '<ParkingHoursTable', '<ParkingFeeGrid', '<ParkingFeeCompare', '<ParkingExtras', '<SourceCaption', ...NEW_TAIL, '<Faq', '<MainSourceBlock'],
  charger: ['<ChargerHero', '<ChargerAccessNotice', '<ChargerStatusTable', '<ChargerGuide', '<UrbanInfo', '<SourceCaption', ...NEW_TAIL, '<Faq', '<MainSourceBlock'],
  amenity: ['<AmenityHero', '<MarketOverview', '<AmenityInfo', '<SourceCaption', '<MarketProducts', ...TAIL, '<MainSourceBlock'],
};
// 사이드바는 FacilityDetailLayout의 sidebar prop이라 소스에서 본문보다 앞에 온다 → 순서 대신 존재만 본다
const SIDEBAR = { hospital: '<HospitalSidebar', pharmacy: '<PharmacySidebar', childcare: '<ChildcareDetailSidebar', school: '<SchoolDetailSidebar', urban: '<UrbanDetailSidebar', charger: '<UrbanDetailSidebar', amenity: '<AmenityDetailSidebar' } as const;
const DONE: (keyof typeof PAGE)[] = ['hospital', 'pharmacy', 'childcare', 'school', 'urban', 'charger', 'amenity']; // 각 태스크가 자기 키를 더한다

const SUMMARY: (keyof typeof PAGE)[] = ['hospital', 'pharmacy', 'childcare', 'school', 'urban', 'charger'];
// 약국 상세는 가이드 전부가 병원 이야기라 관련 가이드를 두지 않는다
const GUIDES: (keyof typeof PAGE)[] = ['hospital', 'childcare', 'school', 'amenity'];
const KIND = { hospital: '"병원"', pharmacy: '"약국"', childcare: '"어린이집"', school: '"학교"', urban: "\\{def\\.slug === 'park' \\? '공원' : '주차장'\\}", charger: '"충전소"' };
const SIDEBAR_FILE: Partial<Record<keyof typeof PAGE, string>> = { school: 'school/[sigunguCode]/[id]/_components/school-detail-sidebar.tsx', childcare: 'childcare/[sigunguCode]/[id]/_components/childcare-detail-sidebar.tsx' };

describe('시설 상세 페이지 구조', () => {
  it.each(DONE)('%s: 섹션 순서 불변 + B 셸 + 공용 variant', (k) => {
    const s = readFileSync(join(process.cwd(), 'app/(public)', PAGE[k], 'page.tsx'), 'utf8');
    const idx = ORDER[k].map((m) => s.indexOf(m)); expect(idx.every((v) => v >= 0)).toBe(true); expect(idx).toEqual([...idx].sort((a, b) => a - b));
    expect(s).toMatch(new RegExp(`sidebar=\\{${SIDEBAR[k]}`));
    for (const m of ['<FacilityDetailLayout', 'variant="section" />', '<DetailSection id="map" titleId="map-h" title="위치">', 'className="px-4 md:px-1"']) expect(s).toContain(m);
    if (SUMMARY.includes(k)) {
      expect(s).toMatch(new RegExp(`<NearbySummary kind=${KIND[k as keyof typeof KIND]}`));
      for (const gone of ['<NearbyApartments', '<NearbySubway', '<NearbyInfra', '<BoardBriefingSection']) expect(s).not.toContain(gone);
    } else {
      expect(s).toMatch(/<NearbyApartments items=\{apts\} variant="section" \/>/); expect(s).toContain('<NearbySubway data={subway} variant="section" />'); expect(s).toContain('<NearbyInfra categories={infra} variant="section" />');
    }
    if (GUIDES.includes(k)) expect(s).toMatch(/<RelatedGuides pageKey="[\w/]+" variant="section" \/>/); else if (SUMMARY.includes(k)) expect(s).not.toContain('RelatedGuides');
    expect(s).toMatch(/<MainSourceBlock id=[^>]+variant="section" \/>/);
    if (k !== 'amenity') expect(s).toMatch(/<Faq items=\{\w+\} variant="block" \/>/);
    for (const bad of ['px-6 py-10', '_320px]', 'var(--color-', '<Card', 'items-start']) expect(s).not.toContain(bad);
  });

  it.each(SUMMARY.filter((k) => SIDEBAR_FILE[k]))('%s: 사이드바 앵커는 #near 하나', (k) => {
    const s = readFileSync(join(process.cwd(), 'app/(public)', SIDEBAR_FILE[k]!), 'utf8');
    for (const gone of ['#apt', '#poi', '#subway']) expect(s).not.toContain(gone);
    expect(s).toContain("{ href: '#near', label: '주변 시설' }");
  });

  it.each(['urban/[category]/[id]/page.tsx', 'urban/[category]/_components/urban-detail-sidebar.tsx', 'urban/charger/[id]/page.tsx'])('%s: urban 앵커는 #near 하나', (f) => {
    const s = readFileSync(join(process.cwd(), 'app/(public)', f), 'utf8');
    for (const gone of ['#apt', '#poi', '#subway']) expect(s).not.toContain(gone);
    expect(s).toMatch(/\{ href: '#near',\s+label: '주변 시설' \}/);
  });
});
