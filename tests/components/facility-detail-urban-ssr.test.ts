import { describe, it, expect, vi } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

vi.mock('@/lib/urban/ev-status', async (importActual) => {
  const actual = await importActual<typeof import('@/lib/urban/ev-status')>();
  return { ...actual, fetchChargerStatus: vi.fn() };
});

import { UrbanHero } from '@/app/(public)/urban/[category]/_components/urban-hero';
import { UrbanInfo } from '@/app/(public)/urban/[category]/_components/urban-info';
import { ParkInfo } from '@/app/(public)/urban/[category]/_components/park-info';
import { ParkFacilities } from '@/app/(public)/urban/[category]/_components/park-facilities';
import { ParkCatchment } from '@/app/(public)/urban/[category]/_components/park-catchment';
import { ParkingHoursTable } from '@/app/(public)/urban/[category]/_components/parking-hours-table';
import { ParkingFeeGrid } from '@/app/(public)/urban/[category]/_components/parking-fee-grid';
import { ParkingFeeCompare } from '@/app/(public)/urban/[category]/_components/parking-fee-compare';
import { ParkingExtras } from '@/app/(public)/urban/[category]/_components/parking-extras';
import { UrbanDetailSidebar } from '@/app/(public)/urban/[category]/_components/urban-detail-sidebar';
import { ChargerHero } from '@/app/(public)/urban/charger/[id]/_components/charger-hero';
import { ChargerAccessNotice } from '@/app/(public)/urban/charger/[id]/_components/charger-access-notice';
import { ChargerStatusTable } from '@/app/(public)/urban/charger/[id]/_components/charger-status-table';
import { ChargerGuide } from '@/app/(public)/urban/charger/[id]/_components/charger-guide';
import { parkDef, type ParkRaw } from '@/lib/urban/adapters/park';
import { parkingDef } from '@/lib/urban/adapters/parking';
import type { ParkingRaw } from '@/lib/urban/adapters/parking';
import type { ChargerRaw } from '@/lib/urban/adapters/charger';
import type { UrbanItem } from '@/lib/urban/category';
import type { ParkCatchSnapshot, ParkLike } from '@/lib/park-catchment/blocks';

(globalThis as unknown as { React: typeof React }).React = React;
const r = (el: React.ReactElement) => renderToStaticMarkup(el);
const crumbs = [{ label: '홈', href: '/' }, { label: '도시인프라', href: '/urban/parking' }, { label: '공원' }];

const park = {
  address: '경기도 평택시 현덕면 장수리 264-18', parkType: '근린공원', area: 58462, facilityPlay: '조합놀이대+그네',
  facilitySport: '야외헬스기구', facilityConvenience: '정자,의자', facilityCulture: null,
  designatedAt: new Date('2016-06-17T00:00:00Z'), managingOrg: '경기도 평택시청', tel: '031-8024-4248',
} as unknown as ParkRaw;
const parkItem: UrbanItem<ParkRaw> = { id: 1n, name: '테스트공원', address: park.address, sigunguCode: null, raw: park };
const parking = {
  prkplceSe: '공영', chargeInfo: '유료', prkplceType: '노외', pwdbsPpkZoneYn: true, prkcmprt: 120, enforceSe: '단속',
  weekdayOpenHhmm: '00:00', weekdayCloseHhmm: '23:59', satOpenHhmm: '00:00', satCloseHhmm: '23:59', holidayOpenHhmm: '00:00', holidayCloseHhmm: '23:59',
  operDay: '평일+토요일', basicTime: 30, basicCharge: 500, metpay: '카드', feedingSe: '무료',
  spcmnt: '가'.repeat(150), name: 'x', address: '서울 강남구 1',
} as unknown as ParkingRaw;
const parkingItem: UrbanItem<ParkingRaw> = { id: 2n, name: '24시간 유료주차장', address: '서울 강남구 1', sigunguCode: null, raw: parking };

const charger = {
  sourceId: 'UT-1', chargeSpeed: '급속', chargerCount: 2, accessLimited: true, limitDetail: '거주자외 출입제한', operatorName: '환경부', address: '서울 강남구 2', units: [],
} as unknown as ChargerRaw;
const chargerItem: UrbanItem<ChargerRaw> = { id: 3n, name: '테스트충전소', address: '서울 강남구 2', sigunguCode: null, raw: charger };

const balsan: ParkLike = {
  id: 6711n, name: '발산', address: '서울특별시 강서구 발산동 1', parkType: '근린공원', area: 17825.5,
  facilitySport: '게이트볼장', facilityPlay: '어린이놀이시설', facilityConvenience: '화장실+음수대', facilityCulture: '수경시설',
};
const snap: ParkCatchSnapshot = {
  label: '강서구', prefix: '서울특별시 강서구',
  byType: { 근린공원: {
    area: { n: 23, min: 1980.4, median: 27658, max: 917190 },
    catchment: { n: 23, min: 0, median: 13, max: 40 },
    facility: { withFac: 22, medianKinds: 4, freq: { 게이트볼장: 3, 수경시설: 5, 어린이놀이시설: 11, 음수대: 13, 화장실: 20 } },
  } },
  catchById: { '6711': 8 },
};

describe('시설 상세 도시인프라·충전소 (B안)', () => {
  it('UrbanHero: 요약 줄은 stats 띠(ink), 이모지 타일 없음 / 요약 없으면 띠 없음', () => {
    const h = r(createElement(UrbanHero, { item: parkItem, def: parkDef, summaryLine: '면적 58,462 ㎡ · 축구장 약 8개 크기 · 2016년 지정', breadcrumb: crumbs }));
    expect(h).toContain('면적 58,462 ㎡ · 축구장 약 8개 크기 · 2016년 지정');
    expect(h).toMatch(/border-t border-fill[^"]*"><p class="text-\[15px\] font-bold text-ink">/);
    expect(h).toContain('<nav');
    expect(h).not.toContain(parkDef.emoji);
    expect(h).not.toContain('var(--color-');
    const none = r(createElement(UrbanHero, { item: parkItem, def: parkDef }));
    expect(none).not.toContain('border-t border-fill');
    expect(none).not.toContain('<nav');
    const p = r(createElement(UrbanHero, { item: parkingItem, def: parkingDef, breadcrumb: crumbs }));
    expect(p).toContain('>24시간<');
    expect(p).toContain('>장애인전용<');
    for (const bad of ['⏰', '♿', '📍']) expect(p).not.toContain(bad);
    expect(p).toContain('구획 120면');
    expect(p).toContain('단속 단속');
    expect(p).toContain('lucide-map-pin'); expect(p).toContain('>서울 강남구 1<');
  });

  it('ParkingExtras: 장애인전용 구획 배지에 이모지 없음', () => {
    const h = r(createElement(ParkingExtras, { row: { ...parking, pwdbsPpkZoneYn: true } as never }));
    expect(h).toContain('>장애인전용 구획<'); expect(h).not.toContain('♿');
  });

  it.each([
    ['ParkingHoursTable', 'hours', '운영시간', () => createElement(ParkingHoursTable, { row: parking })],
    ['ParkingFeeGrid', 'fee', '요금', () => createElement(ParkingFeeGrid, { row: parking })],
    ['ParkingExtras', 'extras', '부대정보', () => createElement(ParkingExtras, { row: parking })],
    ['ParkInfo', 'info', '공원 기본정보', () => createElement(ParkInfo, { item: parkItem })],
    ['ParkFacilities', 'facilities', '공원 시설', () => createElement(ParkFacilities, { item: parkItem })],
    ['ParkCatchment', 'catchment', /생활권과 시설/, () => createElement(ParkCatchment, { park: balsan, snap })],
    ['UrbanInfo', 'info', '주차장 기본정보', () => createElement(UrbanInfo, { item: parkingItem, def: parkingDef, regionFullName: '서울 강남구' })],
    ['ParkingFeeCompare', 'fee-compare', '요금, 주변과 비교하면', () => createElement(ParkingFeeCompare, { scope: '강남구', cmp: { own30: 500, median30: 600, count30: 5, ownMonthly: null, medianMonthly: null, countMonthly: 0 } })],
    ['ChargerGuide', 'guide', '이용 안내', () => createElement(ChargerGuide, { raw: { useTime: '08:00~20:00', parkingFree: true, floorType: null, floorNum: null, facilityKind: null, operatorTel: null, locationDetail: null }, units: [] })],
  ])('%s: DetailSection id·제목 그대로, var() 없음', (_n, id, title, make) => {
    const h = r(make());
    expect(h).toContain(`id="${id}"`);
    expect(h).toContain(`id="${id}-h"`);
    if (typeof title === 'string') expect(h).toContain(title); else expect(h).toMatch(title);
    expect(h).toContain('md:rounded-section');
    expect(h).not.toContain('var(--color-');
    expect(h).not.toContain('rounded-2xl');
  });

  it('ParkingFeeGrid 무료: brand-soft 상자 + 안내 14px', () => {
    const h = r(createElement(ParkingFeeGrid, { row: { ...parking, chargeInfo: '무료', basicCharge: 0, basicTime: 0, parkingChrgeInfo: '무료' } as unknown as ParkingRaw }));
    if (h.includes('무료 주차')) {
      expect(h).toContain('bg-brand-soft');
      expect(h).toContain('text-brand-strong');
      expect(h).toMatch(/text-sm text-ink-sub">무료 주차 — /);
    } else {
      throw new Error('free branch not rendered: ' + h);
    }
  });

  it('ChargerStatusTable: id="status", 버튼 bg-brand, 행 border-fill', () => {
    const h = r(createElement(ChargerStatusTable, { units: [{ chgerId: '01', chgerType: '04', isFast: true }], statId: 'X' }));
    expect(h).toContain('id="status"');
    expect(h).toContain('현재 충전 상태 보기');
    expect(h).toContain('01번');
    expect(h).toContain('bg-brand');
    expect(h).toContain('border-fill');
    expect(h).toContain('>충전기 현황<'); expect(h).not.toContain('⚡');
    expect(h).not.toContain('var(--color-');
  });

  it('ChargerHero: 배지·메타 그대로, ⚡ 타일 없음', () => {
    const h = r(createElement(ChargerHero, { item: chargerItem, breadcrumb: crumbs }));
    expect(h).toContain('급속');
    expect(h).toContain('2기');
    expect(h).toContain('이용 제한');
    expect(h).toContain('lucide-map-pin'); expect(h).toContain('>서울 강남구 2<'); expect(h).not.toContain('📍');
    expect(h).toContain('환경부');
    expect(h).not.toContain('⚡');
    expect(h).not.toContain('var(--color-');
  });

  it('ChargerAccessNotice: role=note, border-danger / 제한 없으면 ""', () => {
    const h = r(createElement(ChargerAccessNotice, { accessLimited: true, limitDetail: '거주자외 출입제한' }));
    expect(h).toContain('role="note"');
    expect(h).toContain('border-danger');
    expect(h).toContain('border-y-2');
    expect(h).not.toContain('var(--color-');
    expect(r(createElement(ChargerAccessNotice, { accessLimited: false, limitDetail: null }))).toBe('');
  });

  it('UrbanDetailSidebar: 앵커(#hours·#fee·#extras) + 같은 지역 다른 주차장 + 지역 주차장 전체 →', () => {
    const h = r(createElement(UrbanDetailSidebar, { others: [parkingItem], def: parkingDef, sigunguCode: '11680' }));
    for (const a of ['href="#hours"', 'href="#fee"', 'href="#extras"']) expect(h).toContain(a);
    expect(h).toContain('같은 지역 다른 주차장');
    expect(h).toContain('지역 주차장 전체 →');
    expect(h).toContain('24시간 유료주차장');
    expect(h).not.toContain('>· ');
    expect(h).not.toContain('var(--color-');
  });
});
