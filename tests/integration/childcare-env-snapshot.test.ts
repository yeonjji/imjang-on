import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { prisma } from '@/lib/db';
import {
  CHILDCARE_ENV_KEY_PREFIX, computeChildcareEnvSnapshots, writeChildcareEnvSnapshots, readChildcareEnvSnapshot,
} from '@/lib/childcare-env/snapshot';
import { fmt1 } from '@/lib/childcare-env/tiles';

// 실제 시군구 코드와 겹치지 않는 sentinel. 로컬 테스트 DB는 비어 있다(project memory: env별 DB 타깃).
const SGG = '88881';
const STALE = `${CHILDCARE_ENV_KEY_PREFIX}88889`;
const base = { address: '테스트 주소', sigunguCode: SGG, sigungu: '테스트구' };
let seq = 0;
const row = (over: Record<string, unknown>) => ({ ...base, sourceId: `T88881${String(++seq).padStart(5, '0')}`, name: `테스트${seq}`, ...over });

describe('어린이집 보육환경 스냅샷', () => {
  beforeAll(async () => {
    await prisma.childcare.deleteMany({ where: { sigunguCode: SGG } });
    await prisma.childcare.createMany({
      data: [
        // 국공립 3곳: 충족률 50/80/100, 교사당 2/3/4, 보육실 2/3/4㎡, 대기 0.5/1/1.5배
        row({ status: '정상', crType: '국공립', capacity: 100, currentCount: 50, childCntTot: 50, emRoleTeacher: 25, roomSize: 100, waitCntTot: 50 }),
        row({ status: '정상', crType: '국공립', capacity: 100, currentCount: 80, childCntTot: 81, emRoleTeacher: 27, roomSize: 240, waitCntTot: 100 }),
        row({ status: '정상', crType: '국공립', capacity: 100, currentCount: 100, childCntTot: 100, emRoleTeacher: 25, roomSize: 400, waitCntTot: 150 }),
        // 분모 0 행이 섞여도 SQL이 실패하지 않아야 한다(모든 지표에서 제외)
        row({ status: '정상', crType: '국공립', capacity: 0, currentCount: 0, childCntTot: 0, emRoleTeacher: 0, roomSize: 0, waitCntTot: 0 }),
        // 휴지는 집계 제외(충족률 1%라 섞이면 min이 바뀐다)
        row({ status: '휴지', crType: '국공립', capacity: 100, currentCount: 1, childCntTot: 1, emRoleTeacher: 1, roomSize: 10, waitCntTot: 1 }),
        // 민간 3곳: 교사당 아동 최댓값 76/13 = 5.846… — 저장 정밀도가 낮으면 화면 소수 1자리에서 5.9로 이중 반올림된다
        row({ status: '정상', crType: '민간', capacity: 50, currentCount: 40, childCntTot: 40, emRoleTeacher: 20, roomSize: 100, waitCntTot: 10 }),
        row({ status: '정상', crType: '민간', capacity: 50, currentCount: 45, childCntTot: 45, emRoleTeacher: 15, roomSize: 100, waitCntTot: 10 }),
        row({ status: '정상', crType: '민간', capacity: 100, currentCount: 76, childCntTot: 76, emRoleTeacher: 13, roomSize: 100, waitCntTot: 10 }),
        // 가정 2곳: 표본 3 미만이라 지표가 저장되지 않는다
        row({ status: '정상', crType: '가정', capacity: 20, currentCount: 10, childCntTot: 10, emRoleTeacher: 3, roomSize: 60, waitCntTot: 5 }),
        row({ status: '정상', crType: '가정', capacity: 20, currentCount: 15, childCntTot: 15, emRoleTeacher: 3, roomSize: 60, waitCntTot: 5 }),
      ],
    });
    await prisma.dashboardSnapshot.upsert({ where: { key: STALE }, create: { key: STALE, payload: {} }, update: {} });
  });

  afterAll(async () => {
    await prisma.childcare.deleteMany({ where: { sigunguCode: SGG } });
    await prisma.dashboardSnapshot.deleteMany({ where: { key: { startsWith: CHILDCARE_ENV_KEY_PREFIX } } });
  });

  it('키 길이 ≤ 40', () => expect(`${CHILDCARE_ENV_KEY_PREFIX}${SGG}`.length).toBeLessThanOrEqual(40));

  it('국공립 분포: 정상·분모>0만, 지표별 n/min/median/max', async () => {
    const snaps = await computeChildcareEnvSnapshots();
    const s = snaps[SGG];
    expect(s.label).toBe('테스트구');
    expect(s.byType['국공립'].fill).toEqual({ n: 3, min: 50, median: 80, max: 100 });
    expect(s.byType['국공립'].ratio).toEqual({ n: 3, min: 2, median: 3, max: 4 });
    expect(s.byType['국공립'].room).toEqual({ n: 3, min: 2, median: 3, max: 4 });
    expect(s.byType['국공립'].wait).toEqual({ n: 3, min: 0.5, median: 1, max: 1.5 });
  });

  it('화면에서 다시 반올림해도 값이 바뀌지 않을 만큼 정밀도를 유지한다(이중 반올림 금지)', async () => {
    const snaps = await computeChildcareEnvSnapshots();
    const max = snaps[SGG].byType['민간'].ratio!.max;
    expect(max).toBeCloseTo(76 / 13, 3);
    expect(fmt1(max)).toBe('5.8');
  });

  it('표본 3 미만 유형은 지표 없음', async () => {
    const snaps = await computeChildcareEnvSnapshots();
    expect(snaps[SGG].byType['가정']).toEqual({});
  });

  it('write: 결과 키를 쓰고 옛 키를 지운다, read는 그 값을 돌려준다', async () => {
    const n = await writeChildcareEnvSnapshots();
    expect(n).toBeGreaterThanOrEqual(1);
    expect(await prisma.dashboardSnapshot.findUnique({ where: { key: STALE } })).toBeNull();
    const read = await readChildcareEnvSnapshot(SGG);
    expect(read?.byType['국공립'].fill?.median).toBe(80);
    expect(await readChildcareEnvSnapshot(null)).toBeNull();
    expect(await readChildcareEnvSnapshot('99999')).toBeNull();
  });
});
