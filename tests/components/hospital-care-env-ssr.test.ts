import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { HospitalCareEnv } from '@/app/(public)/medical/hospital/[sigunguCode]/[id]/_components/hospital-care-env';
import type { HospitalEnvInput, HospitalEnvSnapshot, Week } from '@/lib/hospital-env/blocks';

(globalThis as unknown as { React: typeof React }).React = React;

const empty: Week = { openMon: null, closeMon: null, openTue: null, closeTue: null, openWed: null, closeWed: null, openThu: null, closeThu: null, openFri: null, closeFri: null, openSat: null, closeSat: null, openSun: null, closeSun: null };
const barun: HospitalEnvInput = {
  name: '바른메디내과의원', typeName: '의원', openedAt: new Date('2021-06-16T00:00:00Z'),
  depts: [{ deptName: '내과' }],
  equipment: [{ equipName: 'CT' }, { equipName: '골밀도검사기' }, { equipName: '유방촬영장치' }, { equipName: '초음파영상진단기' }],
  detail: { ...empty, openMon: 800, closeMon: 1900, openTue: 800, closeTue: 1900, openWed: 800, closeWed: 1900, openThu: 800, closeThu: 1900, openFri: 800, closeFri: 1900, openSat: 800, closeSat: 1400 },
  nemcHours: null,
};
const snap: HospitalEnvSnapshot = {
  label: '강서구',
  byGroup: { '의원|내과': {
    n: 79,
    hours: { n: 78, min: 16, median: 49.25, max: 64, sat: 0.987, sun: 0.051, night: 0 },
    openedYear: { n: 79, min: 1985, median: 2011, max: 2026 },
    equip: { 초음파영상진단기: 71, 골밀도검사기: 59, 유방촬영장치: 30, 혈액투석을위한인공신장기: 11, CT: 2 },
  } },
};
const html = (h: HospitalEnvInput, s: HospitalEnvSnapshot | null) => renderToStaticMarkup(createElement(HospitalCareEnv, { hospital: h, snap: s, nowYear: 2026 }));

describe('HospitalCareEnv SSR', () => {
  it('바른메디내과의원 — 시안 값', () => {
    const h = html(barun, snap);
    expect(h).toContain('진료환경, 강서구 내과 의원과 비교');
    expect(h).toContain('바른메디내과의원 · 같은 그룹 79곳');
    expect(h).toContain('주 61시간');
    expect(h).toContain('강서구 내과 의원 78곳 중앙값 49.3시간 · 중앙값보다 김');
    expect(h).toContain('그룹 최고');
    expect(h).toContain('토요일 진료');
    expect(h).toContain('시간 공개 78곳 중 99%'); // 비율 기준을 명시(리뷰 #4)
    expect(h).not.toContain('같은 그룹 99%');
    expect(h).toContain('일요일 없음');
    expect(h).toContain('평일 20시 이후 없음');
    expect(h).toContain('6년차');
    expect(h).toContain('2021년 개설');
    expect(h).toContain('강서구 내과 의원 79곳 중앙값 16년차 · 중앙값보다 최근');
    expect(h).toContain('79곳 중 2곳 보유');
    expect(h).not.toContain('유방촬영장치'); // 30/79 = 38% — 드물지 않음
  });
  it('판단 문구 없음, 안내는 text-sm', () => {
    const h = html(barun, snap);
    for (const w of ['좋', '우수', '추천', '양호']) expect(h).not.toContain(w);
    expect(h).toMatch(/<ul class="[^"]*text-sm[^"]*"><li>진료시간은/);
  });
  it('블록이 없으면 빈 출력', () => {
    expect(html(barun, null)).toBe('');
  });
});
