import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { prisma } from '@/lib/db';
import { runSchoolInfo } from '@/scripts/ingest/schoolinfo/runner';
import type { Fetcher } from '@/lib/schoolinfo/client';

const SGG = [{ sido: '88', sgg: '88881', sidoName: '테스트시', sggName: '테스트구' }];
let calls: Record<string, string>[] = [];
// 가짜 학교알리미: 초등만 응답. 2024년은 '최근 3년' 밖(건너뜀), 중·고는 FileInfo Empty.
const fake: Fetcher = async (p) => {
  calls.push(p);
  if (p.schulKndCode !== '02') return { resultCode: 'fail', resultMsg: '정보를 가져오는데 실패했습니다.(FileInfo Empty)' };
  if (p.apiType === '0') return { resultCode: 'success', list: [
    { SCHUL_CODE: 'S-A', SCHUL_NM: '테스트초등학교', ATPT_OFCDC_ORG_NM: '테스트교육청', SCHUL_KND_SC_CODE: '02', LTTUD: 37.5, LGTUD: 127 },
    { SCHUL_CODE: 'S-X', SCHUL_NM: '없는초등학교', ATPT_OFCDC_ORG_NM: '테스트교육청', SCHUL_KND_SC_CODE: '02' },
  ] };
  if (p.pbanYr === '2024') return { resultCode: 'fail', resultMsg: '오픈API는 최근 3년동안의 데이터만 제공합니다.' };
  const s = p.pbanYr === '2025' ? 500 : 480;
  return { resultCode: 'success', list: [
    { SCHUL_CODE: 'S-A', COL_S_SUM: s, COL_C_SUM: 20, TEACH_CNT: 30, COL_SUM: s / 20, TEACH_CAL: s / 30, COL_S1: 80 },
    { SCHUL_CODE: 'S-X', COL_S_SUM: 1 },
  ] };
};

describe('runSchoolInfo', () => {
  let schoolId: bigint;
  beforeAll(async () => {
    await prisma.school.deleteMany({ where: { sourceId: { startsWith: 'UT-SI-' } } });
    schoolId = (await prisma.school.create({ data: { sourceId: 'UT-SI-A', name: '테스트초등학교', address: '테스트시 테스트구 1', schoolKind: '초등학교', eduOffice: '테스트교육청', sigunguCode: '88881' } })).id;
  });
  afterAll(async () => { await prisma.school.deleteMany({ where: { sourceId: { startsWith: 'UT-SI-' } } }); });

  it('매칭된 학교만 연도별로 쌓고, 건너뜀·미매칭을 센다', async () => {
    calls = [];
    const r = await runSchoolInfo(fake, { years: [2024, 2025, 2026], sggCodes: SGG, sleepMs: 0 });
    expect(r).toMatchObject({ basic: 2, matched: 1, none: 1, ambiguous: 0, rows: 2, errors: 0 });
    // 초: 기본정보 1 + 공시 3(2024는 '최근 3년' 밖 → 건너뜀). 중·고: 기본정보가 FileInfo Empty → 그 학교급 공시 호출 안 함
    expect(r.skipped).toBe(1 + 2);
    expect(calls).toHaveLength(4 + 1 + 1);
    const rows = await prisma.schoolInfoStat.findMany({ where: { schoolId }, orderBy: { year: 'asc' } });
    expect(rows.map((x) => [x.year, x.students, x.grades])).toEqual([[2025, 500, [80, 0, 0, 0, 0, 0]], [2026, 480, [80, 0, 0, 0, 0, 0]]]);
  });

  it('다시 돌려도 과거 연도는 남고 값만 갱신', async () => {
    await prisma.schoolInfoStat.create({ data: { schoolId, year: 2023, schulCode: 'S-A', students: 520, grades: [], fetchedAt: new Date() } });
    await runSchoolInfo(fake, { years: [2025, 2026], sggCodes: SGG, sleepMs: 0 });
    expect((await prisma.schoolInfoStat.findMany({ where: { schoolId } })).map((x) => x.year).sort()).toEqual([2023, 2025, 2026]);
  });
  it('리뷰 I1: 한 실행에서 다른 학교알리미 코드가 같은 학교를 다시 잡으면 버리고 ambiguous로 센다', async () => {
    await prisma.schoolInfoStat.deleteMany({ where: { schoolId } });
    const two = [{ sido: '88', sgg: '88881', sidoName: '테스트시', sggName: '갑구' }, { sido: '88', sgg: '88882', sidoName: '테스트시', sggName: '을구' }];
    const dup: Fetcher = async (p) => {
      if (p.schulKndCode !== '02') return { resultCode: 'fail', resultMsg: '정보를 가져오는데 실패했습니다.(FileInfo Empty)' };
      const code = p.sggCode === '88881' ? 'S-A' : 'S-B';
      if (p.apiType === '0') return { resultCode: 'success', list: [{ SCHUL_CODE: code, SCHUL_NM: '테스트초등학교', ATPT_OFCDC_ORG_NM: '테스트교육청', SCHUL_KND_SC_CODE: '02' }] };
      return { resultCode: 'success', list: [{ SCHUL_CODE: code, COL_S_SUM: code === 'S-A' ? 500 : 999 }] };
    };
    const r = await runSchoolInfo(dup, { years: [2026], sggCodes: two, sleepMs: 0 });
    expect(r).toMatchObject({ matched: 1, ambiguous: 1, rows: 1 });
    expect((await prisma.schoolInfoStat.findMany({ where: { schoolId } })).map((x) => [x.schulCode, x.students])).toEqual([['S-A', 500]]);
  });
});
