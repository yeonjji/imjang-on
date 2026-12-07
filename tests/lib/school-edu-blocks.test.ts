import { describe, it, expect } from 'vitest';
import { studentChange, schoolEduBlocks, cmpWord, fmt1, signed, type SchoolEduSnapshot, type StatLike } from '@/lib/school-edu/blocks';

// 학교알리미 실측(서울수명초, 2024~2026 공시)
const sumyeong: StatLike[] = [
  { year: 2024, students: 843, perClass: 19.2, perTeacher: 16.2, grades: [] },
  { year: 2025, students: 742, perClass: 20.6, perTeacher: 17.3, grades: [] },
  { year: 2026, students: 656, perClass: 18.7, perTeacher: 16, grades: [82, 94, 102, 129, 121, 124] },
];
const snap: SchoolEduSnapshot = {
  label: '강서구',
  byKind: { 초등학교: {
    n: 35,
    perClass: { n: 35, min: 8.2, median: 18.2, max: 29.5 },
    perTeacher: { n: 35, min: 7, median: 15.4, max: 29.5 },
    change: { n: 35, min: -40, median: -14.3, max: 12 },
    zone: { n: 34, min: 4, median: 13.5, max: 48 },
  } },
  zoneById: { '9001': 7 },
};
const school = { id: 9001n, schoolKind: '초등학교' };

describe('studentChange', () => {
  it('가장 이른 연도 → 최신', () => {
    const c = studentChange(sumyeong)!;
    expect(fmt1(c.change)).toBe('-22.2');
    expect(c.years.map((y) => y.year)).toEqual([2024, 2025, 2026]);
  });
  it('공시 1개 연도·학생 0/null이면 없음', () => {
    expect(studentChange([sumyeong[2]])).toBeNull();
    expect(studentChange([{ ...sumyeong[0], students: 0 }, { ...sumyeong[2], students: null }])).toBeNull();
  });
});

describe('schoolEduBlocks', () => {
  it('수명초 — 5블록', () => {
    const r = schoolEduBlocks(school, sumyeong, snap)!;
    expect(r).toMatchObject({ scope: '강서구 초등학교', n: 35, year: 2026 });
    expect(r.blocks.map((b) => b.kind)).toEqual(['perClass', 'perTeacher', 'trend', 'grades', 'zone']);
    expect(r.blocks[0]).toEqual({ kind: 'perClass', value: 18.7, dist: snap.byKind['초등학교'].perClass });
    expect(r.blocks[3]).toEqual({ kind: 'grades', grades: [82, 94, 102, 129, 121, 124].map((c, i) => ({ label: `${i + 1}학년`, count: c })) });
    expect(r.blocks[4]).toEqual({ kind: 'zone', count: 7, dist: snap.byKind['초등학교'].zone });
  });
  it('스냅샷 없음(시군구 코드 없음) → 비교 없이 자기 값·추이·학년', () => {
    const r = schoolEduBlocks(school, sumyeong, null)!;
    expect(r.scope).toBeNull();
    expect(r.blocks.map((b) => b.kind)).toEqual(['perClass', 'perTeacher', 'trend', 'grades']);
    expect(r.blocks.every((b) => !('dist' in b) || b.dist === null)).toBe(true);
  });
  it('중학교는 학구도 블록 없음, 공시 없고 학구도도 없으면 null', () => {
    expect(schoolEduBlocks({ id: 9001n, schoolKind: '중학교' }, sumyeong, snap)!.blocks.some((b) => b.kind === 'zone')).toBe(false);
    expect(schoolEduBlocks({ id: 1n, schoolKind: '초등학교' }, [], snap)).toBeNull();
  });
  it('공시가 없어도 학구도만 있으면 카드', () => {
    expect(schoolEduBlocks(school, [], snap)!.blocks.map((b) => b.kind)).toEqual(['zone']);
  });
  it('리뷰 I3: 이름 없는 스냅샷(label "")은 학구도 단지 수만, 비교 없음', () => {
    const r = schoolEduBlocks(school, [], { label: '', byKind: {}, zoneById: { '9001': 7 } })!;
    expect(r).toMatchObject({ scope: null, n: null });
    expect(r.blocks).toEqual([{ kind: 'zone', count: 7, dist: null }]);
  });
  it('손상 payload는 비교만 숨김', () => {
    const bad = { label: '강서구', byKind: { 초등학교: { n: 35, perClass: { n: 35 } } }, zoneById: { '9001': 'x' } } as unknown as SchoolEduSnapshot;
    const r = schoolEduBlocks(school, sumyeong, bad)!;
    expect(r.blocks[0]).toEqual({ kind: 'perClass', value: 18.7, dist: null });
    expect(r.blocks.some((b) => b.kind === 'zone')).toBe(false);
  });
});

describe('표시 보조', () => {
  it('비교어·부호', () => {
    expect(cmpWord(29.9, 22.8)).toBe('중앙값보다 많음');
    expect(cmpWord(24.1, 24.1)).toBe('중앙값과 비슷');
    expect(signed(-22.24)).toBe('−22.2');
    expect(signed(3)).toBe('+3.0');
  });
});

describe('카드 문구 다듬기', () => {
  it('비교할 분포가 하나도 없으면(그룹 n<3) 제목·부제에 비교 범위를 쓰지 않음', () => {
    const small: SchoolEduSnapshot = { label: '어느군', byKind: { 초등학교: { n: 2 } }, zoneById: {} };
    const r = schoolEduBlocks(school, sumyeong, small)!;
    expect(r).toMatchObject({ scope: null, n: null });
  });
});
