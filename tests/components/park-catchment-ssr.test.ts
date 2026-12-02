import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ParkCatchment } from '@/app/(public)/urban/[category]/_components/park-catchment';
import type { ParkCatchSnapshot, ParkLike } from '@/lib/park-catchment/blocks';

(globalThis as unknown as { React: typeof React }).React = React;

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
const html = (p: ParkLike, s: ParkCatchSnapshot | null) => renderToStaticMarkup(createElement(ParkCatchment, { park: p, snap: s }));

describe('ParkCatchment SSR', () => {
  it('발산공원 — 시안 값', () => {
    const h = html(balsan, snap);
    expect(h).toContain('생활권과 시설, 강서구 근린공원과 비교');
    expect(h).toContain('발산 · 같은 유형 23곳');
    expect(h).toContain('8개 단지');
    expect(h).toContain('반경 500m');
    expect(h).toContain('강서구 근린공원 23곳 중앙값 13개 단지');
    expect(h).toMatch(/<p class="[^"]*text-sm[^"]*">근린생활권 근린공원 기준 유치거리 500m 이하\(도시공원법 시행규칙\)<\/p>/); // 리뷰 M1·M6
    expect(h).toContain('17,825.5㎡');
    expect(h).toContain('강서구 근린공원 23곳 중앙값 27,658㎡ · 중앙값보다 좁음');
    expect(h).toContain('5종');
    expect(h).toContain('시설이 기재된 강서구 근린공원 22곳 중앙값 4종');
    expect(h).toContain('게이트볼장');
    expect(h).toContain('22곳 중 3곳');
    expect(h).toContain('최근 12개월 실거래가 있는 아파트 단지만 셉니다');
  });
  it('세대수·판단 문구 없음', () => {
    const h = html(balsan, snap);
    for (const w of ['세대', '좋', '우수', '부족', '양호']) expect(h).not.toContain(w);
  });
  it('블록이 없으면 빈 출력', () => {
    expect(html(balsan, null)).toBe('');
    expect(html({ ...balsan, address: '경기도 수원시 1' }, snap)).toBe('');
  });
  it('안내 문장은 text-sm, 시설 블록이 없으면 시설 안내도 없다', () => {
    const noFac = html({ ...balsan, facilitySport: null, facilityPlay: null, facilityConvenience: null, facilityCulture: null }, snap);
    expect(noFac).toMatch(/<ul class="[^"]*text-sm[^"]*">/);
    expect(noFac).not.toContain('기재가 없다고');
  });
});
