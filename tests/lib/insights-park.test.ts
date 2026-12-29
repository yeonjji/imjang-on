import { describe, it, expect } from 'vitest';
import { buildParkNarrative, pickParkFacilities, type ParkInsightInput } from '@/lib/insights/park';

const base: ParkInsightInput = {
  name: '중앙근린공원',
  parkType: '근린공원',
  area: 32000,
  nearestStation: { name: '시청역', lines: ['1호선'], distanceMeters: 400 },
  infra: [{ label: '카페', count: 5 }, { label: '병원', count: 3 }, { label: '약국', count: 2 }],
  nearbyAptSaleManwon: [90000, 130000, 175000],
};

describe('buildParkNarrative', () => {
  it('풍부 데이터면 이름으로 시작하고 intro+access+price 발화', () => {
    const n = buildParkNarrative(base)!;
    expect(n.sentences[0].startsWith('중앙근린공원은')).toBe(true);
    expect(n.fired).toEqual(['intro', 'access', 'price']);
    for (const s of ['인근 지하철역은', '생활 편의가 양호한 편입니다', '기본 생활 인프라를 갖췄습니다', '도보권 아파트 실거래가']) {
      expect(n.text).not.toContain(s);
    }
  });

  it('intro 대규모: 면적 10만㎡ 이상이면 "대규모" 수식', () => {
    const t = buildParkNarrative({ ...base, area: 125000 })!.text;
    expect(t).toContain('면적 12.5만㎡의 대규모 근린공원입니다');
  });

  it('intro 무수식: 1만~10만㎡ 사이는 규모 수식 없음', () => {
    expect(buildParkNarrative({ ...base, area: 32000 })!.text).toContain('면적 3.2만㎡의 근린공원입니다');
  });

  it('intro 소규모: 1만㎡ 미만이면 "소규모" + 콤마 표기', () => {
    const t = buildParkNarrative({ ...base, area: 1850, parkType: '어린이공원' })!.text;
    expect(t).toContain('면적 1,850㎡의 소규모 어린이공원입니다');
  });

  it('면적 정수 만이면 소수점 없음(5만㎡)', () => {
    expect(buildParkNarrative({ ...base, area: 50000 })!.text).toContain('면적 5만㎡의 근린공원입니다');
  });

  it('면적 경계 1만㎡는 소규모 아님', () => {
    expect(buildParkNarrative({ ...base, area: 10000 })!.text).toContain('면적 1만㎡의 근린공원입니다');
  });

  it('area 없고 parkType만 있으면 유형 문장만', () => {
    const n = buildParkNarrative({ ...base, area: null })!;
    expect(n.text).toContain('중앙근린공원은 근린공원입니다');
    expect(n.fired).toContain('intro');
  });

  it('area·parkType 다 없으면 intro 미발화 → requireKeys 미충족 → null', () => {
    expect(buildParkNarrative({ ...base, area: null, parkType: null })).toBeNull();
  });

  it('게이트: intro만 발화(access·price 없음)면 minFired 2 미달 → null', () => {
    expect(
      buildParkNarrative({ ...base, nearestStation: null, infra: [], nearbyAptSaleManwon: [] }),
    ).toBeNull();
  });

  it('게이트: intro + access(역만)면 발화', () => {
    const n = buildParkNarrative({ ...base, infra: [], nearbyAptSaleManwon: [] })!;
    expect(n.fired).toEqual(['intro', 'access']);
  });

  it('parkType 없고 area만 있으면 "도시공원"으로 대체', () => {
    expect(buildParkNarrative({ ...base, parkType: null, area: 32000 })!.text).toContain('면적 3.2만㎡의 도시공원입니다');
  });

  describe('고유 값 문장(extras)', () => {
    const full: ParkInsightInput = {
      ...base,
      name: '한남공원',
      parkType: '소공원',
      area: 432,
      designatedYear: 2010,
      facilities: ['조합놀이대'],
      managingOrg: '서울특별시 용산구청',
    };
    it('소개 뒤에 지정연도·시설·관리기관 순으로 붙고 fired는 그대로', () => {
      const n = buildParkNarrative(full)!;
      expect(n.text.startsWith('한남공원은 면적 432㎡의 소규모 소공원입니다. 2010년 지정됐습니다. 조합놀이대 시설이 있습니다. 관리는 서울특별시 용산구청이 맡습니다.')).toBe(true);
      expect(n.fired).toEqual(['intro', 'access', 'price']);
      expect(n.fired).toEqual(buildParkNarrative(base)!.fired);
      expect(n.text.slice(0, 150)).toContain('지정');
    });
    it('관리기관명이 괄호로 끝나면 괄호 앞 말 기준으로 조사를 붙인다', () => {
      const t = buildParkNarrative({ ...full, managingOrg: '용산구청(공원녹지과)' })!.text;
      expect(t).toContain('관리는 용산구청(공원녹지과)이 맡습니다.');
    });
    it('값이 없으면 문장도 없고 null·undefined 문자열이 새지 않는다', () => {
      const n = buildParkNarrative({ ...full, designatedYear: null, facilities: [], managingOrg: null })!;
      expect(n.text).not.toContain('null');
      expect(n.text).not.toContain('undefined');
      expect(n.text).not.toContain('지정');
      expect(n.text).not.toContain('시설이 있습니다');
      expect(n.text).not.toContain('관리는');
    });
    it('extras만 있어도 게이트는 그대로(null 여부 불변)', () => {
      expect(buildParkNarrative({ ...full, parkType: null, area: null })).toBeNull();
    });
  });

  describe('pickParkFacilities', () => {
    it('해당없음·없음·글자 없는 항목을 버리고 중복 제거 후 3개까지', () => {
      expect(
        pickParkFacilities(['조합놀이대+해당없음', '10', '배드민턴장+없음+`', '해당 없음', '화장실+조합놀이대+벤치+정자']),
      ).toEqual(['조합놀이대', '배드민턴장', '화장실']);
    });
    it('남는 게 없으면 빈 배열', () => {
      expect(pickParkFacilities(['해당없음', '3', null, undefined])).toEqual([]);
    });
    it('영문 항목은 유지', () => {
      expect(pickParkFacilities(['CCTV'])).toEqual(['CCTV']);
    });
  });
});
