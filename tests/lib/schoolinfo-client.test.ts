import { describe, it, expect } from 'vitest';
import { classify, parseBasic, parseStat, callWithRetry, SGG_CODES, KIND_NAME } from '@/lib/schoolinfo/client';

// 실제 응답 형태(2026-12-02 실호출, 서울 종로구 초·상명대부속초)를 줄인 것
const stat2026 = { resultCode: 'success', resultMsg: '성공', list: [{
  SCHUL_CODE: 'S010002368', SCHUL_NM: '상명대학교사범대학부속초등학교', COL_S_SUM: 323, COL_C_SUM: 12, TEACH_CNT: 15,
  COL_SUM: 26.9, TEACH_CAL: 21.5, COL_S1: 57, COL_S2: 57, COL_S3: 56, COL_S4: 56, COL_S5: 58, COL_S6: 39, COL_S7: 0,
}] };
const basic = { resultCode: 'success', resultMsg: '성공', list: [{
  SCHUL_CODE: 'S010002368', SCHUL_NM: '상명대학교사범대학부속초등학교', ATPT_OFCDC_ORG_NM: '서울특별시교육청',
  SCHUL_KND_SC_CODE: '02', LTTUD: 37.5778, LGTUD: 127.0029,
}] };

describe('classify', () => {
  it('성공', () => expect(classify(stat2026)).toEqual({ status: 'ok', list: stat2026.list }));
  it('정상 건너뜀 3종', () => {
    for (const m of ['오픈API는 최근 3년동안의 데이터만 제공합니다.', '선택하신 항목은 해당 연도에 공시되지 않은 항목으로 제공이 불가합니다.', '정보를 가져오는데 실패했습니다.(FileInfo Empty)']) {
      expect(classify({ resultCode: 'fail', resultMsg: m }).status).toBe('skipped');
    }
  });
  it('그 외 실패·이상 응답은 오류', () => {
    expect(classify({ resultCode: 'fail', resultMsg: '유효하지 않은 시군구 코드(sggCode)입니다.' }).status).toBe('error');
    expect(classify('<html>').status).toBe('error');
  });
});

describe('parse', () => {
  it('기본정보', () => {
    expect(parseBasic(basic.list, '02')).toEqual([{ schulCode: 'S010002368', name: '상명대학교사범대학부속초등학교', eduOffice: '서울특별시교육청', kind: '02', lat: 37.5778, lng: 127.0029 }]);
  });
  it('공시: 초 6학년, 중·고 3학년, 없으면 0', () => {
    expect(parseStat(stat2026.list, 2026, '02')[0]).toEqual({ schulCode: 'S010002368', year: 2026, students: 323, classes: 12, teachers: 15, perClass: 26.9, perTeacher: 21.5, grades: [57, 57, 56, 56, 58, 39] });
    expect(parseStat([{ SCHUL_CODE: 'X', COL_S_SUM: 538, COL_S1: 170, COL_S2: 183, COL_S3: 185, COL_S4: null }], 2026, '03')[0].grades).toEqual([170, 183, 185]);
    expect(parseStat([{ SCHUL_CODE: 'Y', COL_S1: null }], 2026, '04')[0]).toMatchObject({ students: null, grades: [0, 0, 0] });
    expect(parseStat([{ COL_S_SUM: 1 }], 2026, '04')).toEqual([]); // 코드 없는 행은 버림
  });
});

describe('callWithRetry', () => {
  it('오류면 1회 재시도, 건너뜀은 재시도 안 함', async () => {
    let n = 0;
    const flaky = async () => (++n === 1 ? Promise.reject(new Error('net')) : stat2026);
    expect((await callWithRetry(flaky, {}, 0)).status).toBe('ok');
    expect(n).toBe(2);
    let m = 0;
    const skip = async () => { m++; return { resultCode: 'fail', resultMsg: '오픈API는 최근 3년동안의 데이터만 제공합니다.' }; };
    expect((await callWithRetry(skip, {}, 0)).status).toBe('skipped');
    expect(m).toBe(1);
    const dead = async () => { throw new Error('down'); };
    expect(await callWithRetry(dead, {}, 0)).toEqual({ status: 'error', reason: 'Error: down' });
  });
});

describe('상수', () => {
  it('시군구 256개, 학교급 3개', () => {
    expect(SGG_CODES).toHaveLength(256);
    expect(SGG_CODES).toContainEqual({ sido: '11', sgg: '11500', sidoName: '서울특별시', sggName: '강서구' });
    expect(KIND_NAME).toEqual({ '02': '초등학교', '03': '중학교', '04': '고등학교' });
  });
});
