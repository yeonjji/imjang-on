import { describe, it, expect } from 'vitest';
import { buildIndex, matchSchool, type SchoolCand } from '@/lib/schoolinfo/match';
import type { BasicRow } from '@/lib/schoolinfo/client';

const cand = (id: number, name: string, lat: number | null = null, lng: number | null = null, kind = '초등학교', edu = '서울특별시교육청'): SchoolCand =>
  ({ id: BigInt(id), name, eduOffice: edu, schoolKind: kind, lat, lng });
const b = (name: string, lat: number | null = null, lng: number | null = null, kind: BasicRow['kind'] = '02', edu = '서울특별시교육청'): BasicRow =>
  ({ schulCode: 'S1', name, eduOffice: edu, kind, lat, lng });

describe('matchSchool', () => {
  // 운영 실측: '서울가양초등학교'는 우리 DB 주소가 '서울 강서구…'(약칭)여도 이름+교육청으로 잡힌다
  const idx = buildIndex([
    cand(330, '서울가양초등학교'),
    cand(1, '중앙초등학교', 37.50, 127.00), cand(2, '중앙초등학교', 37.60, 127.10),
    cand(3, '동명중학교', 37.5, 127.0, '중학교'), cand(4, '동명중학교', 37.5005, 127.0, '중학교'),
  ]);
  it('유일하면 매칭(공백 차이 무시)', () => expect(matchSchool(b('서울 가양초등학교'), idx)).toEqual({ schoolId: 330n }));
  it('동명: 500m 안 후보가 정확히 1곳이면 매칭', () => expect(matchSchool(b('중앙초등학교', 37.501, 127.0), idx)).toEqual({ schoolId: 1n }));
  it('동명: 둘 다 가깝거나 좌표 없으면 매칭 안 함', () => {
    expect(matchSchool(b('동명중학교', 37.5002, 127.0, '03'), idx)).toEqual({ reason: 'ambiguous' });
    expect(matchSchool(b('중앙초등학교'), idx)).toEqual({ reason: 'ambiguous' });
  });
  it('학교급·교육청이 다르면 매칭 안 함(유사 매칭 금지)', () => {
    expect(matchSchool(b('서울가양초등학교', null, null, '03'), idx)).toEqual({ reason: 'none' });
    expect(matchSchool(b('서울가양초등학교', null, null, '02', '경기도교육청'), idx)).toEqual({ reason: 'none' });
    expect(matchSchool(b('가양초등학교'), idx)).toEqual({ reason: 'none' });
  });
  it('리뷰 I2: 통합교육청 — DB "(광주)/(전남)" 접미사와 API 이름이 매칭', () => {
    const i2 = buildIndex([cand(50, '금구초등학교', null, null, '초등학교', '전남광주통합특별시교육청(광주)')]);
    expect(matchSchool(b('금구초등학교', null, null, '02', '전남광주통합특별시교육청'), i2)).toEqual({ schoolId: 50n });
  });
  it('리뷰 I1: 유일 후보라도 좌표가 10km 넘게 떨어지면 매칭 안 함', () => {
    const i3 = buildIndex([cand(60, '평화초등학교', 37.5, 127.0)]);
    expect(matchSchool(b('평화초등학교', 37.6, 127.0), i3)).toEqual({ reason: 'ambiguous' }); // ≈11km
    expect(matchSchool(b('평화초등학교', 37.55, 127.0), i3)).toEqual({ schoolId: 60n });
  });
});
