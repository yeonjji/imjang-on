import { describe, it, expect } from 'vitest';
import {
  careEnvTiles, hasCareEnv, compareWord, rangePos, comparable, fmt1, fmtMetric, perClass, MIN_COMPARE,
  type CareEnvSource,
} from '@/lib/childcare-env/tiles';

// 운영 실측: 신석어린이집(마포 국공립, id 1836, 2026-12-01)
const sinseok: CareEnvSource = {
  status: '정상', capacity: 150, currentCount: 99, childCntTot: 99, emRoleTeacher: 22, roomSize: 481, waitCntTot: 168,
};
const empty: CareEnvSource = {
  status: '정상', capacity: null, currentCount: null, childCntTot: null, emRoleTeacher: null, roomSize: null, waitCntTot: null,
};

describe('careEnvTiles', () => {
  it('운영 사례: 4개 타일과 값', () => {
    const t = careEnvTiles(sinseok);
    expect(t.map((x) => x.metric)).toEqual(['fill', 'ratio', 'room', 'wait']);
    expect(fmt1(t[0].value)).toBe('66.0');
    expect(fmt1(t[1].value)).toBe('4.5');
    expect(fmt1(t[2].value)).toBe('4.9');
    expect(fmt1(t[3].value)).toBe('1.1');
    expect(t[0].detail).toBe('현원 99 / 정원 150명');
    expect(t[1].detail).toBe('아동 99 / 보육교사 22명');
    expect(t[2].detail).toBe('보육실 481㎡');
    expect(t[3].detail).toBe('대기 168명');
  });

  it("상태가 '정상'이 아니면 타일 없음", () => {
    for (const status of ['휴지', '재개', null]) {
      expect(careEnvTiles({ ...sinseok, status })).toEqual([]);
      expect(hasCareEnv({ ...sinseok, status })).toBe(false);
    }
  });

  it('분모 0·결측이면 그 타일만 빠진다', () => {
    expect(careEnvTiles({ ...sinseok, capacity: 0 }).map((x) => x.metric)).toEqual(['ratio', 'room']);
    expect(careEnvTiles({ ...sinseok, emRoleTeacher: 0 }).map((x) => x.metric)).toEqual(['fill', 'room', 'wait']);
    expect(careEnvTiles({ ...sinseok, currentCount: 0 }).map((x) => x.metric)).toEqual(['fill', 'ratio', 'wait']);
    expect(careEnvTiles({ ...sinseok, waitCntTot: 0 }).map((x) => x.metric)).toEqual(['fill', 'ratio', 'room']);
  });

  it('전부 결측이면 카드 없음', () => {
    expect(careEnvTiles(empty)).toEqual([]);
    expect(hasCareEnv(empty)).toBe(false);
  });
});

describe('compareWord', () => {
  it('±3% 안은 비슷', () => {
    expect(compareWord(102, 100)).toBe('중앙값과 비슷');
    expect(compareWord(98, 100)).toBe('중앙값과 비슷');
  });
  it('밖은 높음/낮음', () => {
    expect(compareWord(110, 100)).toBe('중앙값보다 높음');
    expect(compareWord(4.5, 3.6)).toBe('중앙값보다 높음');
    expect(compareWord(66, 76.8)).toBe('중앙값보다 낮음');
  });
});

describe('rangePos', () => {
  const d = { n: 79, min: 37.7, median: 76.8, max: 96.7 };
  it('비례 위치', () => expect(Math.round(rangePos(66, d))).toBe(48));
  it('범위 밖은 0~100으로 자른다', () => {
    expect(rangePos(10, d)).toBe(0);
    expect(rangePos(200, d)).toBe(100);
  });
  it('최솟값=최댓값이면 가운데', () => expect(rangePos(5, { n: 3, min: 5, median: 5, max: 5 })).toBe(50));
});

describe('comparable', () => {
  it('표본 3 미만·없음은 비교 안 함', () => {
    expect(MIN_COMPARE).toBe(3);
    expect(comparable(undefined)).toBe(false);
    expect(comparable({ n: 2, min: 1, median: 1, max: 1 })).toBe(false);
    expect(comparable({ n: 3, min: 1, median: 1, max: 1 })).toBe(true);
  });
});

describe('fmtMetric', () => {
  it('대기 배수는 소수 2자리 — 대기가 있는데 0.0배로 보이면 안 된다(리뷰 I1)', () => {
    expect(fmtMetric(3 / 99, 'wait')).toBe('0.03');
    expect(fmtMetric(168 / 150, 'wait')).toBe('1.12');
  });
  it('나머지 지표는 소수 1자리', () => expect(fmtMetric(4.5, 'ratio')).toBe('4.5'));
});

describe('perClass', () => {
  it('반 없음·결측은 -', () => {
    expect(perClass(5, 0)).toBe('-');
    expect(perClass(5, null)).toBe('-');
    expect(perClass(null, 2)).toBe('-');
  });
  it('아동 0명 반은 0.0명(운영 실측: 가온 만 0세 1반 0명)', () => expect(perClass(0, 1)).toBe('0.0명'));
  it('소수 1자리', () => expect(perClass(13, 3)).toBe('4.3명'));
});

describe('compareWord 0과 0', () => {
  it('값과 중앙값이 둘 다 0이면 비슷', () => expect(compareWord(0, 0)).toBe('중앙값과 비슷'));
});
