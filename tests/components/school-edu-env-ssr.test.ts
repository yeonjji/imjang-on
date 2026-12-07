import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SchoolEduEnv } from '@/app/(public)/school/[sigunguCode]/[id]/_components/school-edu-env';
import type { SchoolEduSnapshot, StatLike } from '@/lib/school-edu/blocks';

(globalThis as unknown as { React: typeof React }).React = React;

const stats: StatLike[] = [
  { year: 2024, students: 843, perClass: 19.2, perTeacher: 16.2, grades: [] },
  { year: 2025, students: 742, perClass: 20.6, perTeacher: 17.3, grades: [] },
  { year: 2026, students: 656, perClass: 18.7, perTeacher: 16, grades: [82, 94, 102, 129, 121, 124] },
];
const snap: SchoolEduSnapshot = {
  label: '강서구',
  byKind: { 초등학교: {
    n: 35, perClass: { n: 35, min: 8.2, median: 18.2, max: 29.5 }, perTeacher: { n: 35, min: 7, median: 15.4, max: 29.5 },
    change: { n: 35, min: -40, median: -14.3, max: 12 }, zone: { n: 34, min: 4, median: 13.5, max: 48 },
  } },
  zoneById: { '9001': 7 },
};
const school = { id: 9001n, name: '서울수명초등학교', schoolKind: '초등학교' };
const html = (s: SchoolEduSnapshot | null, st = stats) => renderToStaticMarkup(createElement(SchoolEduEnv, { school, stats: st, snap: s }));

describe('SchoolEduEnv SSR', () => {
  it('수명초 — 시안 값', () => {
    const h = html(snap);
    expect(h).toContain('교육환경, 강서구 초등학교와 비교');
    expect(h).toContain('서울수명초등학교 · 같은 학교급 35곳 · 2026년 공시(4월 1일 기준)');
    expect(h).toContain('18.7명');
    expect(h).toContain('강서구 초등학교 35곳 중앙값 18.2명 · 중앙값과 비슷'); // 18.7 vs 18.2 — 차이 3% 안
    expect(h).toContain('16.0명');
    expect(h).toContain('−22.2%');
    expect(h).toContain('2024 843명 → 2026 656명');
    expect(h).toContain('강서구 초등학교 학생 수 변화 중앙값 −14.3%');
    expect(h).toContain('1학년');
    expect(h).toContain('124명');
    expect(h).toContain('7개 단지');
    expect(h).toContain('학구도가 있는 강서구 초등학교 34곳 중앙값 13.5개 단지');
    expect(h).toContain('실제 배정은');
  });
  it('스냅샷 없으면 비교 없이 "교육환경"', () => {
    const h = html(null);
    expect(h).toContain('>교육환경<');
    expect(h).not.toContain('곳 중앙값');
    expect(h).not.toContain('중앙값보다');
  });
  it('판단 문구 없음, 안내 text-sm, 아무 블록 없으면 빈 출력', () => {
    const h = html(snap);
    for (const w of ['좋', '우수', '명문', '추천']) expect(h).not.toContain(w);
    expect(h).toMatch(/<ul class="[^"]*text-sm[^"]*">/);
    expect(renderToStaticMarkup(createElement(SchoolEduEnv, { school: { ...school, id: 1n }, stats: [], snap }))).toBe('');
  });
});

describe('카드 문구 다듬기', () => {
  it('학생 수 변화 제목은 실제 기간(첫 공시 → 마지막 공시)', () => {
    const h = html(snap);
    expect(h).toContain('학생 수 변화(2024→2026)');
    expect(h).not.toContain('3년 변화');
  });
});
