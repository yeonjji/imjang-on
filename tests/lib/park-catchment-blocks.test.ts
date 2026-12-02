import { describe, it, expect } from 'vitest';
import {
  normalizeFacility, parkFacilityKinds, parkCatchmentBlocks, logPos, areaWord, fmtArea, withGwa, CATCH_DISTANCE, makeParkSnapLookup,
  type ParkCatchSnapshot, type ParkLike,
} from '@/lib/park-catchment/blocks';

const facNone = { facilitySport: null, facilityPlay: null, facilityConvenience: null, facilityCulture: null };
// 운영 실측(서울 강서구, 2026-12-02): 발산공원 근린 17,825.5㎡, 500m 안 8개 단지
const balsan: ParkLike = {
  id: 6711n, name: '발산', address: '서울특별시 강서구 발산동 1', parkType: '근린공원', area: 17825.5,
  facilitySport: '게이트볼장', facilityPlay: '어린이놀이시설', facilityConvenience: '화장실+음수대', facilityCulture: '수경시설',
};
const snap: ParkCatchSnapshot = {
  label: '강서구', prefix: '서울특별시 강서구',
  byType: { '근린공원': {
    area: { n: 23, min: 1980.4, median: 27658, max: 917190 },
    catchment: { n: 23, min: 0, median: 13, max: 40 },
    facility: { withFac: 22, medianKinds: 4, freq: { 게이트볼장: 3, 수경시설: 5, 어린이놀이시설: 11, 음수대: 13, 화장실: 20 } },
  } },
  catchById: { '6711': 8 },
};

describe('normalizeFacility', () => {
  it('괄호·끝 수량·공백 제거', () => {
    expect(normalizeFacility('다목적구장(배드민턴+족구)2')).toBe('다목적구장');
    expect(normalizeFacility('어린이놀이시설2개소')).toBe('어린이놀이시설');
    expect(normalizeFacility('운동기구10')).toBe('운동기구');
    expect(normalizeFacility(' 화장실 ')).toBe('화장실');
    expect(normalizeFacility('어린이놀이시설(조합놀이대)')).toBe('어린이놀이시설');
  });
  it('수량 단위가 달라도 같은 시설(리뷰 M3)', () => {
    expect(normalizeFacility('운동기구 10종')).toBe('운동기구');
    expect(normalizeFacility('벤치3곳')).toBe('벤치');
    expect(normalizeFacility('운동기구2세트')).toBe('운동기구');
    expect(normalizeFacility('파고라2EA')).toBe('파고라');
    expect(normalizeFacility('평상1.5')).toBe('평상');
  });
  it('네 필드를 합쳐 정규화 후 중복 제거', () => {
    expect(parkFacilityKinds({ ...facNone, facilityPlay: '어린이놀이시설2개소+어린이놀이시설(조합놀이대)', facilityConvenience: '화장실' }))
      .toEqual(['어린이놀이시설', '화장실']);
    expect(parkFacilityKinds(facNone)).toEqual([]);
  });
});

describe('parkCatchmentBlocks', () => {
  it('발산공원: 생활권·면적·시설 3블록, 드문 시설은 비율 ≤ 20%만', () => {
    const r = parkCatchmentBlocks(balsan, snap)!;
    expect(r.scope).toBe('강서구 근린공원');
    expect(r.groupN).toBe(23);
    expect(r.blocks.map((b) => b.kind)).toEqual(['catchment', 'area', 'facility']);
    expect(r.blocks[0]).toMatchObject({ distance: 500, count: 8, dist: { median: 13 } });
    const fac = r.blocks[2] as Extract<typeof r.blocks[number], { kind: 'facility' }>;
    expect(fac.kinds).toBe(5);
    expect(fac.rare).toEqual([{ name: '게이트볼장', count: 3 }]); // 수경시설 5/22=22.7% 는 제외
  });

  it('유치거리는 어린이공원 250·근린공원 500만', () => {
    expect(CATCH_DISTANCE).toEqual({ 어린이공원: 250, 근린공원: 500 });
    const small = { ...balsan, parkType: '소공원' };
    const s2: ParkCatchSnapshot = { ...snap, byType: { 소공원: { area: { n: 3, min: 613.8, median: 822.9, max: 1085.2 } } } };
    expect(parkCatchmentBlocks(small, s2)!.blocks.map((b) => b.kind)).toEqual(['area']);
  });

  it('접두어가 주소와 안 맞으면 null(세종·시도 표기 혼재)', () => {
    expect(parkCatchmentBlocks({ ...balsan, address: '서울 강서구 발산동 1' }, snap)).toBeNull();
    expect(parkCatchmentBlocks(balsan, null)).toBeNull();
    expect(parkCatchmentBlocks({ ...balsan, parkType: null }, snap)).toBeNull();
  });

  it('비교 표본 부족: 생활권은 자기 값만, 면적 블록은 없음', () => {
    const thin: ParkCatchSnapshot = { ...snap, byType: { 근린공원: { area: { n: 2, min: 1, median: 2, max: 3 }, catchment: { n: 2, min: 0, median: 1, max: 2 } } } };
    const r = parkCatchmentBlocks(balsan, thin)!;
    expect(r.blocks).toEqual([{ kind: 'catchment', distance: 500, count: 8, dist: null }]);
  });

  it('시설 그룹 5곳 미만이거나 이 공원에 시설 기재가 없으면 시설 블록 없음', () => {
    const few: ParkCatchSnapshot = { ...snap, byType: { 근린공원: { ...snap.byType['근린공원'], facility: { withFac: 4, medianKinds: 2, freq: {} } } } };
    expect(parkCatchmentBlocks(balsan, few)!.blocks.map((b) => b.kind)).toEqual(['catchment', 'area']);
    expect(parkCatchmentBlocks({ ...balsan, ...facNone }, snap)!.blocks.map((b) => b.kind)).toEqual(['catchment', 'area']);
  });

  it('분포 값 일부가 빠지면 그 블록만 숨긴다 — 500 금지(리뷰 I1)', () => {
    const partial = { ...snap, byType: { 근린공원: { area: { n: 5 }, catchment: { n: 23 }, facility: { withFac: 22, freq: {} } } } } as unknown as ParkCatchSnapshot;
    const r = parkCatchmentBlocks(balsan, partial)!;
    expect(r.blocks).toEqual([{ kind: 'catchment', distance: 500, count: 8, dist: null }]);
    expect(parkCatchmentBlocks(balsan, { ...snap, label: undefined } as unknown as ParkCatchSnapshot)).toBeNull();
  });

  it('payload 필드가 빠져도 던지지 않는다', () => {
    expect(parkCatchmentBlocks(balsan, { label: '강서구', prefix: '서울특별시 강서구' } as unknown as ParkCatchSnapshot)).toBeNull();
  });
});

describe('표시 보조', () => {
  it('로그 위치', () => {
    expect(logPos(1000, { n: 3, min: 100, median: 1000, max: 10000 })).toBeCloseTo(50, 5);
    expect(logPos(5, { n: 3, min: 5, median: 5, max: 5 })).toBe(50);
    expect(logPos(50, { n: 3, min: 100, median: 1000, max: 10000 })).toBe(0);
  });
  it('면적 비교어', () => {
    expect(areaWord(17825.5, 27658)).toBe('중앙값보다 좁음');
    expect(areaWord(1510, 1163.6)).toBe('중앙값보다 넓음');
    expect(areaWord(100, 101)).toBe('중앙값과 비슷');
    expect(areaWord(0, 0)).toBe('중앙값과 비슷');
  });
  it('면적 포맷·조사', () => {
    expect(fmtArea(17825.5)).toBe('17,825.5');
    expect(fmtArea(27658)).toBe('27,658');
    expect(withGwa('근린공원')).toBe('근린공원과');
    expect(withGwa('기타')).toBe('기타와');
  });
});

describe('makeParkSnapLookup', () => {
  it('같은 시군구 코드는 스냅샷을 한 번만 읽는다(리뷰 I2)', async () => {
    let reads = 0;
    const lookup = makeParkSnapLookup(
      async (addr) => (addr.startsWith('서울특별시 강서구') ? '11500' : null),
      async () => { reads++; return snap; },
    );
    expect(await lookup('서울특별시 강서구 발산동 1')).toBe(snap);
    expect(await lookup('서울특별시 강서구 마곡동 2')).toBe(snap);
    expect(await lookup('어딘가')).toBeNull();
    expect(reads).toBe(1);
  });
});
