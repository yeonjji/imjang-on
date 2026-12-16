import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { HospitalTabDiagnosis } from '@/app/(public)/medical/hospital/[sigunguCode]/[id]/_components/hospital-tab-diagnosis';
import type { HospitalWithRelations } from '@/lib/hospital';

(globalThis as unknown as { React: typeof React }).React = React;

const none = { general: null, intern: null, resident: null, specialist: null };

describe('HospitalTabDiagnosis 진료과목 순서', () => {
  it('전문의 수 내림차순(미등록은 뒤)으로 렌더한다', () => {
    const depts = [
      { id: 1, deptName: '가정의학과', specialistCount: null },
      { id: 2, deptName: '내과', specialistCount: 2 },
      { id: 3, deptName: '외과', specialistCount: 7 },
      { id: 4, deptName: '소아과', specialistCount: 2 },
    ] as unknown as HospitalWithRelations['depts'];
    const html = renderToStaticMarkup(createElement(HospitalTabDiagnosis, {
      depts, staff: [], specialties: [], specialTreatments: [], nursingGrades: [],
      doctors: { med: none, dent: none, kor: none, midwife: null },
    }));
    const pos = ['외과', '내과', '소아과', '가정의학과'].map((n) => html.indexOf(`>${n}<`));
    expect(pos.every((p) => p >= 0)).toBe(true);
    expect([...pos].sort((a, b) => a - b)).toEqual(pos);
  });
});
