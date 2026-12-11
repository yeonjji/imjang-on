import { describe, it, expect, afterEach, vi } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

(globalThis as unknown as { React: typeof React }).React = React;

import type { HospitalFacility, HospitalDetail } from '@prisma/client';
import type { HospitalWithRelations } from '@/lib/hospital';
import { effectiveHours } from '@/lib/hospital/hours';
import type { HospitalEnvInput, HospitalEnvSnapshot, Week } from '@/lib/hospital-env/blocks';
import { hospitalSummaryCards } from '@/app/(public)/medical/hospital/[sigunguCode]/[id]/_components/hospital-summary';
import { HospitalSummaryCards } from '@/app/(public)/medical/hospital/[sigunguCode]/[id]/_components/hospital-summary-cards';
import { HospitalHero } from '@/app/(public)/medical/hospital/[sigunguCode]/[id]/_components/hospital-hero';
import { HospitalTabs } from '@/app/(public)/medical/hospital/[sigunguCode]/[id]/_components/hospital-tabs';
import { HospitalCareEnv } from '@/app/(public)/medical/hospital/[sigunguCode]/[id]/_components/hospital-care-env';
import { HospitalSidebar } from '@/app/(public)/medical/hospital/[sigunguCode]/[id]/_components/hospital-sidebar';

const r = renderToStaticMarkup;

const mockHospital = {
  depts: [], staff: [], specialties: [], specialTreatments: [], nursingGrades: [],
  facility: { generalBedNormal: 5 }, equipment: [], mealSurcharges: [],
  detail: { openMon: 900, closeMon: 1800 }, transits: [],
} as unknown as HospitalWithRelations;

const empty: Week = { openMon: null, closeMon: null, openTue: null, closeTue: null, openWed: null, closeWed: null, openThu: null, closeThu: null, openFri: null, closeFri: null, openSat: null, closeSat: null, openSun: null, closeSun: null };
const barun = {
  name: '바른메디내과의원', typeName: '의원', openedAt: new Date('2021-06-16T00:00:00Z'),
  depts: [{ deptName: '내과' }],
  equipment: [{ equipName: 'CT' }, { equipName: '골밀도검사기' }, { equipName: '유방촬영장치' }, { equipName: '초음파영상진단기' }],
  detail: { ...empty, openMon: 800, closeMon: 1900, openTue: 800, closeTue: 1900, openWed: 800, closeWed: 1900, openThu: 800, closeThu: 1900, openFri: 800, closeFri: 1900, openSat: 800, closeSat: 1400 },
  nemcHours: null,
} as unknown as HospitalEnvInput;
const snap = {
  label: '강서구',
  byGroup: { '의원|내과': {
    n: 79,
    hours: { n: 78, min: 16, median: 49.25, max: 64, sat: 0.987, sun: 0.051, night: 0 },
    openedYear: { n: 79, min: 1985, median: 2011, max: 2026 },
    equip: { 초음파영상진단기: 71, 골밀도검사기: 59, 유방촬영장치: 30, 혈액투석을위한인공신장기: 11, CT: 2 },
  } },
} as unknown as HospitalEnvSnapshot;

describe('hospitalSummaryCards / HospitalSummaryCards', () => {
  afterEach(() => vi.useRealTimers());
  const P = { totalDoctors: 8, facility: { generalBedNormal: 43 } as HospitalFacility, detail: { erDayOpen: 'N', erNightOpen: 'N', parkingCapacity: 26, parkingFee: 'N' } as HospitalDetail };
  it('카드 문구·순서 그대로, 아이콘 없음', () => {
    expect(hospitalSummaryCards(P, null)).toEqual([
      { label: '의료진', value: '의사 8명' }, { label: '병상', value: '43개', sub: '일반병상 기준' },
      { label: '응급실', value: '미운영', sub: undefined }, { label: '주차', value: '26대', sub: '무료' }]);
    expect(hospitalSummaryCards({ totalDoctors: null, facility: null, detail: null }, null)).toEqual([]);
  });
  it('dl 수치 칸: fill 구분선, 13px 라벨, 오늘 진료(월요일 고정)', () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date('2026-12-07T03:00:00Z'));
    const week = [null, '09:00 ~ 18:00', null, null, null, null, null];
    const h = r(createElement(HospitalSummaryCards, { ...P, weekHours: week }));
    expect(h).toMatch(/^<dl class="grid grid-cols-2/);
    for (const c of ['md:border-l md:border-fill', 'min-w-0', 'break-keep', 'tabular-nums', 'lg:text-2xl', 'max-md:[&amp;:last-child:nth-child(odd)]:col-span-2', '>오늘 진료<', '>09:00 ~ 18:00<', '>일반병상 기준<']) expect(h).toContain(c);
    for (const bad of ['👨‍⚕️', '🛏', '🚑', '🚗', '🕐', 'var(--color-', 'rounded-card']) expect(h).not.toContain(bad);
  });
});

describe('HospitalHero', () => {
  it('eyebrow·메타·stats, 타일 없음 / stats 없으면 수치 띠 없음', () => {
    const H = { name: '늘찬병원', typeName: '병원', openedAt: new Date('2016-06-01T00:00:00Z'), address: '서울특별시 중랑구 동일로 643', tel: '02-1644-0710', homepage: 'www.example.com' } as unknown as HospitalWithRelations;
    const bc = [{ label: '홈', href: '/' }, { label: '늘찬병원' }];
    const h = r(createElement(HospitalHero, { hospital: H, breadcrumb: bc, stats: createElement('dl', { 'data-s': '1' }) }));
    expect(h).toContain('병원 · 2016년 개원'); expect(h).toContain('lucide-map-pin'); expect(h).toContain('>서울특별시 중랑구 동일로 643<');
    expect(h).toMatch(/href="tel:02-1644-0710"[^>]*text-brand/); expect(h).toMatch(/href="tel:02-1644-0710"[^>]*class="[^"]*group\/meta/); expect(h).toContain('lucide-phone'); expect(h).toContain('lucide-globe'); expect(h).toContain('>홈페이지<');
    for (const bad of ['📍', '📞', '🌐']) expect(h).not.toContain(bad);
    expect(h).toMatch(/border-t border-fill[^"]*"><dl data-s="1"/); expect(h).not.toContain('🏥');
    expect(r(createElement(HospitalHero, { hospital: H, breadcrumb: bc }))).not.toContain('border-t border-fill');
  });
});

describe('HospitalTabs', () => {
  it('세그먼트 3칸(aria-pressed 1) + 세 패널 SSR, standalone 블록', () => {
    const h = r(createElement(HospitalTabs, { hospital: mockHospital, hours: effectiveHours(mockHospital.detail, null) }));
    expect(h).toMatch(/role="group" aria-label="병원 정보"/); expect(h.match(/aria-pressed="true"/g)).toHaveLength(1);
    for (const s of ['>진료정보<', '>시설·장비<', '>운영·교통<', '병상 현황', '진료시간']) expect(h).toContain(s);
    for (const bad of ['🩺', '🏥', '🕐', '📍', '📞', '🌐']) expect(h).not.toContain(bad);
    for (const c of ['md:rounded-section', 'md:p-6', 'w-full', 'border-t border-fill']) expect(h).toContain(c);
    // 공용 SegmentedControl의 선택 칸 선(shadow-[…var(--color-line)])은 이 PR 밖이라 걷어내고 본다
    const own = h.replaceAll('shadow-[0_1px_0_var(--color-line)]', '');
    for (const bad of ['var(--color-', 'rounded-xl', 'border-b-2']) expect(own).not.toContain(bad);
  });
  it('의사 인력 행은 행 클래스, 타일·행 글자는 min-w-0 break-words', () => {
    const hosp = {
      ...mockHospital,
      drMedGeneral: 2, drMedSpecialist: 3,
      depts: [{ id: 1n, deptName: '내과', specialistCount: 2 }],
      equipment: [{ id: 1n, equipName: 'CT', equipCount: 1 }],
      mealSurcharges: [{ id: 1n, typeName: '일반식', treatmentGrade: '1등급' }],
      transits: [],
    } as unknown as HospitalWithRelations;
    const h = r(createElement(HospitalTabs, { hospital: hosp, hours: null }));
    expect(h).toMatch(/<h3[^>]*>의사 인력 \(자격별\)<\/h3><div[^>]*><div class="[^"]*border-t border-fill[^"]*"><span class="[^"]*">의사</);
    for (const t of ['<span class="min-w-0 break-words">내과</span>', '<span class="min-w-0 break-words">CT</span>', '<span class="min-w-0 break-words text-ink-sub">일반병상(일반)</span>', '<span class="min-w-0 break-words text-ink-sub">일반식</span>']) expect(h).toContain(t);
  });
  it('응급실 표시는 토큰 색', () => {
    const hosp = { ...mockHospital, detail: { erDayOpen: 'Y', erNightOpen: 'N' } } as unknown as HospitalWithRelations;
    const h = r(createElement(HospitalTabs, { hospital: hosp, hours: null }));
    expect(h).toContain('text-deal-jeonse'); expect(h).toContain('text-danger');
    for (const bad of ['text-green-600', 'text-red-500', 'text-xs']) expect(h).not.toContain(bad);
  });
});

describe('HospitalCareEnv / Sidebar', () => {
  it('care-env: DetailSection + 캡션, 타일 border-fill, 중앙값 눈금 ink, 주의 목록 text-sm', () => {
    const h = r(createElement(HospitalCareEnv, { hospital: barun, snap, nowYear: 2026 }));
    expect(h).toMatch(/<section[^>]*id="care-env"/); expect(h).toMatch(/text-muted">[^<]+ · 같은 그룹 \d+곳</);
    for (const c of ['rounded-card border border-fill', 'bg-ink', 'bg-brand', 'border-surface', 'md:rounded-section']) expect(h).toContain(c);
    expect(h).toMatch(/<ul class="[^"]*text-sm[^"]*"><li>진료시간은/);
    for (const bad of ['var(--color-', 'rounded-2xl', 'text-xs']) expect(h).not.toContain(bad);
  });
  it('sidebar: 종별 태그·더보기, 빈 목록이면 null', () => {
    const hs = [{ id: 7n, name: '늘찬병원', typeName: '병원' }] as unknown as React.ComponentProps<typeof HospitalSidebar>['hospitals'];
    const h = r(createElement(HospitalSidebar, { hospitals: hs, sigunguCode: '11260' }));
    for (const s of ['같은 지역 병원', '늘찬병원', '>병원<', '이 지역 병원 더보기 →', 'href="/medical/hospital/11260/7"', 'href="/medical/hospital?region=11260"']) expect(h).toContain(s);
    expect(r(createElement(HospitalSidebar, { hospitals: [], sigunguCode: '11260' }))).toBe('');
  });
});
