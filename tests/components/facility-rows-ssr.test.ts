import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { HospitalCard } from '@/app/(public)/medical/hospital/_components/hospital-card';
import { PharmacyCard } from '@/app/(public)/medical/pharmacy/_components/pharmacy-card';
import { ChildcareCard } from '@/app/(public)/childcare/_components/childcare-card';
import { SchoolCard } from '@/app/(public)/school/_components/school-card';
import { UrbanCard } from '@/app/(public)/urban/[category]/_components/urban-card';
import { getUrbanCategoryDef } from '@/lib/urban/category';
import type { HospitalListRow } from '@/lib/hospital';

(globalThis as unknown as { React: typeof React }).React = React;

const r = (el: React.ReactElement) => renderToStaticMarkup(el);
const text = (h: string) => h.replace(/<[^>]+>/g, '');

const HOSP = { id: 1n, sigunguCode: '11650', name: '학교법인가톨릭학원가톨릭대학교서울성모병원', typeName: '상급종합', address: '서울특별시 서초구 반포대로 222, (반포동)', tel: '02-1588-1511', totalDoctors: 844, openedAt: '1980-03-01T00:00:00Z', detail: { erDayOpen: 'Y', erNightOpen: 'N', parkingCapacity: 2400 }, facility: { generalBedPremium: 18, generalBedNormal: 1000 }, _count: { depts: 29 } } as unknown as HospitalListRow;
const PHARM = { id: 2n, sigunguCode: '11650', name: '온누리약국', address: '서울특별시 서초구 서초대로 1', tel: '02-111-2222', openedAt: '2015-05-01T00:00:00Z' } as unknown as React.ComponentProps<typeof PharmacyCard>['pharmacy'];
const CC = { id: 3n, name: '해님어린이집', address: '서울특별시 송파구 송이로 1', sigunguCode: '11710', crType: '국공립', status: '정상', capacity: 40, currentCount: 30, waitCntTot: 2, cctvCount: 6, vehicleOp: 'Y', emRoleTeacher: 9, tel: '02-400-0000' };
const SCH = { id: 4n, sigunguCode: '11710', name: '잠실초등학교', address: '서울특별시 송파구 잠실로 1', schoolKind: '초등학교', foundType: '공립', coeduType: '남여공학' } as unknown as React.ComponentProps<typeof SchoolCard>['school'];
const parkingDef = getUrbanCategoryDef('parking')!;
const parkDef = getUrbanCategoryDef('park')!;
const PRK = { id: 5n, name: '송파공영주차장', address: '서울특별시 송파구 1', sigunguCode: '11710', raw: { prkplceSe: '공영', chargeInfo: '무료', pwdbsPpkZoneYn: true, weekdayOpenHhmm: '0000', weekdayCloseHhmm: '2400', prkcmprt: 50 } } as unknown as Parameters<typeof UrbanCard>[0]['item'];
const PARK = { id: 6n, name: '올림픽공원', address: '서울특별시 송파구 2', sigunguCode: '11710', raw: { parkType: '근린공원', area: 1000 } } as unknown as Parameters<typeof UrbanCard>[0]['item'];

describe('시설 목록 행(FacilityRow)', () => {
  it('FacilityRow: a>article, 긴 이름 줄바꿈, 주소 truncate 없음, xl부터 300px 수치 열, 상세 →', () => {
    const h = r(createElement(HospitalCard, { hospital: HOSP }));
    expect(h).toMatch(/^<a [^>]*href="\/medical\/hospital\/11650\/1"[^>]*><article /);
    for (const c of ['min-w-0 break-words', 'xl:grid-cols-[minmax(0,1fr)_300px]', 'border-b border-fill', 'hover:bg-fill-subtle', 'tabular-nums', 'text-[13px] font-medium text-muted', 'text-sm text-ink-sub']) expect(h).toContain(c);
    for (const bad of ['truncate', 'var(--color-', 'rounded-card', '🏥', 'text-xs text-', 'grid h-12 w-12']) expect(h).not.toContain(bad);
    expect(h).toContain('상세 →');
    expect(h).toContain('xl:basis-full xl:text-right'); expect(h).toContain('whitespace-nowrap');
  });
  it('병원: 태그 neutral + 응급실 brand(이름 뒤), 수치 문구 그대로', () => {
    const h = r(createElement(HospitalCard, { hospital: HOSP }));
    expect(h.indexOf('서울성모병원</h3>')).toBeLessThan(h.indexOf('상급종합'));
    expect(h).toMatch(/bg-fill text-ink-sub[^"]*">상급종합</); expect(h).toMatch(/bg-brand-soft text-brand-strong[^"]*">응급실 운영</);
    expect(text(h)).toMatch(/진료과 29개.*일반병상 1018개.*주차 2400면/);
    expect(text(h)).toContain('의사 844명 · 1980년 개원');
    expect(h).toContain('서울특별시 서초구 반포대로 222, (반포동) · 02-1588-1511');
  });
  it('병원: 응급실·수치가 없으면 해당 태그·항목 없음, 상세 →만', () => {
    const h = r(createElement(HospitalCard, { hospital: { ...HOSP, detail: null, facility: null, _count: { depts: 0 } } as unknown as HospitalListRow }));
    expect(h).not.toContain('응급실 운영'); expect(h).not.toContain('진료과'); expect(h).not.toContain('일반병상');
    expect(h).toContain('상세 →');
  });
  it.each([
    ['Pharmacy', () => createElement(PharmacyCard, { pharmacy: PHARM }), '/medical/pharmacy/', '개설 2015년'],
    ['Childcare', () => createElement(ChildcareCard, { item: CC }), '/childcare/11710/', '정원 40 · 75%'],
    ['School', () => createElement(SchoolCard, { school: SCH }), '/school/11710/', '공립'],
    ['Urban parking', () => createElement(UrbanCard, { item: PRK, def: parkingDef }), '/urban/parking/', '24시간'],
    ['Park', () => createElement(UrbanCard, { item: PARK, def: parkDef }), '/urban/park/', '근린공원'],
  ])('%s: FacilityRow 구조·문구 그대로·이모지 타일 없음', (_n, el, href, t) => {
    const h = r(el());
    expect(h).toMatch(new RegExp(`^<a [^>]*href="${href}`)); expect(h).toContain('<article ');
    expect(text(h)).toContain(t); expect(h).not.toContain('⏰');
    for (const bad of ['var(--color-', 'grid h-12 w-12', 'truncate']) expect(h).not.toContain(bad);
  });
  it('어린이집: 휴지 주의 톤·재개 green 유지, 전화는 메타 줄, 수치 항목', () => {
    const h = r(createElement(ChildcareCard, { item: { ...CC, status: '휴지' } }));
    expect(h).toMatch(/bg-sub-d1-bg text-sub-d1[^"]*">휴지</); expect(h).toContain(`${CC.address} · ${CC.tel}`);
    expect(text(h)).toMatch(/대기 2명.*보육교사 9명.*CCTV 6대.*통학차량/);
  });
  it('주차장: 이름이 태그 앞, 무료 green·♿ orange, 요약은 def 계산값', () => {
    const h = r(createElement(UrbanCard, { item: PRK, def: parkingDef }));
    expect(h.indexOf('</h3>')).toBeLessThan(h.indexOf('공영</span>'));
    expect(h).toMatch(/bg-deal-jeonse-bg text-deal-jeonse[^"]*">무료</); expect(h).toMatch(/bg-deal-monthly-bg text-deal-monthly[^"]*">장애인전용</);
    expect(h).not.toContain('♿'); expect(h).not.toContain('⏰');
    expect(text(h)).toContain(parkingDef.inferRowSummary(PRK)!);
  });
});
