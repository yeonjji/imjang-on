import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { HospitalTabs } from '@/app/(public)/medical/hospital/[sigunguCode]/[id]/_components/hospital-tabs';
import type { HospitalWithRelations } from '@/lib/hospital';
import { effectiveHours } from '@/lib/hospital/hours';

// 컴포넌트는 자동 JSX 런타임(React import 없음)을 쓰지만 vitest(esbuild)는 classic 런타임으로
// 변환해 React.createElement를 전역에서 찾는다. 전역 shim으로 맞춘다.(location-viewer-ssr.test.ts와 동일)
(globalThis as unknown as { React: typeof React }).React = React;

// facility/detail에 실제 필드를 하나씩 채워 각 패널의 '병상 현황'/'진료시간' 헤딩이
// 현실적인 데이터 경로(병상 행·진료시간 행)로 렌더되게 한다.
// 나머지 배열 필드는 빈 배열이면 충분(각 패널이 빈 상태를 안전하게 처리).
const mockHospital = {
  depts: [], staff: [], specialties: [], specialTreatments: [], nursingGrades: [],
  facility: { generalBedNormal: 5 }, equipment: [], mealSurcharges: [],
  detail: { openMon: 900, closeMon: 1800 }, transits: [], // HHMM 정수(스키마 Int?)
} as unknown as HospitalWithRelations;

describe('HospitalTabs SSR', () => {
  it('세 탭(진료·시설·운영) 패널 콘텐츠를 모두 초기 SSR 마크업에 포함한다', () => {
    const html = renderToStaticMarkup(createElement(HospitalTabs, { hospital: mockHospital, hours: effectiveHours(mockHospital.detail, null) }));
    expect(html).toContain('병상 현황'); // 시설 탭 헤딩이 SSR 마크업에 포함돼야 한다 (회귀 방지)
    expect(html).toContain('진료시간');   // 운영 탭 헤딩이 SSR 마크업에 포함돼야 한다 (회귀 방지)
  });
});

describe('HospitalTabs 이름표-값 dl 마크업', () => {
  const hospital = {
    depts: [{ id: 1, deptName: '신경외과', specialistCount: 3 }, { id: 2, deptName: '내과', specialistCount: null }],
    staff: [], specialties: [], specialTreatments: [],
    nursingGrades: [{ id: 1, typeName: '입원료', nursingGrade: '2' }],
    facility: { generalBedNormal: 195, foundTypeName: '개인' },
    equipment: [{ id: 1, equipName: 'CT', equipCount: 2 }],
    mealSurcharges: [{ id: 1, typeName: '일반식', treatmentGrade: '가산' }],
    detail: {
      openMon: 930, closeMon: 1700, lunchWeekday: '12시~13시', erDayOpen: 'Y', erDayTel1: '02-000-0000', erNightOpen: 'N',
    },
    transits: [],
  } as unknown as HospitalWithRelations;
  const html = renderToStaticMarkup(createElement(HospitalTabs, { hospital, hours: effectiveHours(hospital.detail, null) }));

  it('시설 탭: 병상 행이 dt/dd', () => {
    expect(html).toMatch(/<dt[^>]*>일반병상\(일반\)<\/dt><dd class="m-0[^"]*">195개<\/dd>/);
  });
  it('운영 탭: 요일별 진료시간이 dt/dd', () => {
    expect(html).toMatch(/<dt[^>]*>월<\/dt><dd[^>]*>09:30 ~ 17:00<\/dd>/);
  });
  it('운영 탭: 점심 문구는 같은 가시 텍스트를 유지한다', () => {
    expect(html.replace(/<[^>]+>/g, '')).toContain('점심(평일): 12시~13시');
  });
  it('진료과목 탭: 과목이 dt, 값 없는 과는 dt만', () => {
    expect(html).toMatch(/<dt[^>]*>신경외과<\/dt>/);
    expect(html).toMatch(/<dt[^>]*>내과<\/dt><\/div>/);
  });
});
