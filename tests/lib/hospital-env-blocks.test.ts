import { describe, it, expect } from 'vitest';
import {
  effectiveWeek, weekStats, groupKey, groupLabel, hospitalEnvBlocks, cmpWord, fmtH, pct,
  type HospitalEnvInput, type HospitalEnvSnapshot, type Week,
} from '@/lib/hospital-env/blocks';

const empty: Week = { openMon: null, closeMon: null, openTue: null, closeTue: null, openWed: null, closeWed: null, openThu: null, closeThu: null, openFri: null, closeFri: null, openSat: null, closeSat: null, openSun: null, closeSun: null };
const weekday = (o: number, c: number): Partial<Week> => ({ openMon: o, closeMon: c, openTue: o, closeTue: c, openWed: o, closeWed: c, openThu: o, closeThu: c, openFri: o, closeFri: c });
// 운영 실측(서울 강서구, 2026-12-03): 바른메디내과의원 — 평일 08:00~19:00, 토 08:00~14:00 → 주 61시간
const barun: HospitalEnvInput = {
  name: '바른메디내과의원', typeName: '의원', openedAt: new Date('2021-06-16T00:00:00Z'),
  depts: [{ deptName: '내과' }, { deptName: '가정의학과' }],
  equipment: [{ equipName: 'CT' }, { equipName: '골밀도검사기' }, { equipName: '유방촬영장치' }, { equipName: '초음파영상진단기' }],
  detail: { ...empty, ...weekday(800, 1900), openSat: 800, closeSat: 1400 }, nemcHours: null,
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

describe('진료시간 계산', () => {
  it('심평원에 시간이 하나라도 있으면 심평원, 전부 null이면 국립중앙의료원', () => {
    const nemc = { ...empty, openMon: 900, closeMon: 1800 };
    expect(effectiveWeek({ ...empty, openSat: 900, closeSat: 1300 }, nemc)!.openSat).toBe(900);
    expect(effectiveWeek(empty, nemc)!.openMon).toBe(900);
    expect(effectiveWeek(null, null)).toBeNull();
  });
  it('주간 합·토·일·야간', () => {
    expect(weekStats(barun.detail)).toEqual({ hours: 61, sat: true, sun: false, night: false });
    expect(weekStats({ ...empty, ...weekday(900, 2030), openSun: 1000, closeSun: 1300 })).toEqual({ hours: 60.5, sat: false, sun: true, night: true }); // 11.5h×5 + 3h
  });
  it('분이 60 이상이거나 정수가 아닌 시각은 그 요일 제외 — 시간표 탭과 같은 규칙(리뷰 #2)', () => {
    expect(weekStats({ ...empty, openMon: 900, closeMon: 1200, openSat: 900, closeSat: 1875 })).toEqual({ hours: 3, sat: false, sun: false, night: false });
    expect(weekStats({ ...empty, openMon: 900.5, closeMon: 1200 })).toBeNull();
  });
  it('20:00 정각 종료는 야간 아님, 잘못된 시각은 그 요일 제외', () => {
    expect(weekStats({ ...empty, openMon: 900, closeMon: 2000 })!.night).toBe(false);
    expect(weekStats({ ...empty, openMon: 1800, closeMon: 900, openTue: 900, closeTue: 2500, openWed: 900, closeWed: 1200 })).toEqual({ hours: 3, sat: false, sun: false, night: false });
    expect(weekStats(empty)).toBeNull();
    expect(weekStats(null)).toBeNull();
  });
});

describe('그룹', () => {
  it('의원만 진료과로 나눈다', () => {
    expect(groupKey('의원', '내과')).toBe('의원|내과');
    expect(groupKey('의원', null)).toBe('의원|');
    expect(groupKey('병원', '내과')).toBe('병원|');
    expect(groupLabel('강서구', '의원', '내과')).toBe('강서구 내과 의원');
    expect(groupLabel('강서구', '의원', null)).toBe('이름에 진료과가 없는 강서구 의원');
    expect(groupLabel('강서구', '병원', null)).toBe('강서구 병원');
  });
});

describe('hospitalEnvBlocks', () => {
  it('바른메디내과의원 — 3블록, 드문 장비는 CT만', () => {
    const r = hospitalEnvBlocks(barun, snap, 2026)!;
    expect(r.label).toBe('강서구 내과 의원');
    expect(r.n).toBe(79);
    expect(r.blocks.map((b) => b.kind)).toEqual(['hours', 'tenure', 'equip']);
    // N년차 = N번째 해(2021년 개설 → 2026년 6년차, 약국 pharmacyYears와 같은 규칙 — 리뷰 #1)
    expect(r.blocks[1]).toEqual({ kind: 'tenure', years: 6, openedYear: 2021, dist: { n: 79, min: 1, median: 16, max: 42 } });
    expect(r.blocks[2]).toEqual({ kind: 'equip', n: 79, rare: [{ name: 'CT', count: 2 }] });
  });
  it('진료시간 비공개면 시간 블록 없음, 개설일이 미래면 연차 블록 없음', () => {
    const r = hospitalEnvBlocks({ ...barun, detail: null, openedAt: new Date('2030-01-01T00:00:00Z') }, snap, 2026)!;
    expect(r.blocks.map((b) => b.kind)).toEqual(['equip']);
  });
  it('그룹이 없거나 스냅샷이 없으면 null', () => {
    expect(hospitalEnvBlocks({ ...barun, name: '바른의원' }, snap, 2026)).toBeNull(); // '의원|' 그룹 없음
    expect(hospitalEnvBlocks(barun, null, 2026)).toBeNull();
  });
  it('손상 payload는 블록만 숨긴다', () => {
    const bad = { label: '강서구', byGroup: { '의원|내과': { n: 79, hours: { n: 78, sat: 0.9 }, openedYear: { n: 3 }, equip: { CT: 2 } } } } as unknown as HospitalEnvSnapshot;
    expect(hospitalEnvBlocks(barun, bad, 2026)!.blocks.map((b) => b.kind)).toEqual(['equip']);
    expect(hospitalEnvBlocks(barun, { byGroup: snap.byGroup } as unknown as HospitalEnvSnapshot, 2026)).toBeNull();
  });
});

describe('표시 보조', () => {
  it('비교어·포맷', () => {
    expect(cmpWord(61, 49.25, '중앙값보다 김', '중앙값보다 짧음')).toBe('중앙값보다 김');
    expect(cmpWord(49, 49, '김', '짧음')).toBe('중앙값과 비슷');
    expect(fmtH(61)).toBe('61');
    expect(fmtH(49.25)).toBe('49.3');
    expect(pct(0.987)).toBe('99%');
  });
});
