import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { prisma } from '@/lib/db';
import {
  HOSPITAL_ENV_KEY_PREFIX, computeHospitalEnvSnapshots, writeHospitalEnvSnapshots, readHospitalEnvSnapshot,
} from '@/lib/hospital-env/snapshot';

const SGG = '889991'; // 심평원 코드 형식 sentinel(테스트 DB는 비어 있다)
const STALE = `${HOSPITAL_ENV_KEY_PREFIX}889999`;
const wk = (o: number, c: number) => ({ openMon: o, closeMon: c, openTue: o, closeTue: c, openWed: o, closeWed: c, openThu: o, closeThu: c, openFri: o, closeFri: c });

async function cleanup() {
  await prisma.hospital.deleteMany({ where: { sourceId: { startsWith: 'UT-HE-' } } }); // 하위 테이블은 cascade
  await prisma.dashboardSnapshot.deleteMany({ where: { key: { startsWith: HOSPITAL_ENV_KEY_PREFIX } } });
}
const mk = async (sid: string, name: string, typeName: string, openedAt: string | null, dept: string, equips: string[]) => {
  const h = await prisma.hospital.create({
    data: { sourceId: sid, name, typeCode: '31', typeName, address: 'UT', sigunguCode: SGG, sigungu: '테스트구', openedAt: openedAt ? new Date(openedAt) : null },
  });
  await prisma.hospitalDept.create({ data: { hospitalId: h.id, deptCode: '01', deptName: dept } });
  for (const [i, e] of equips.entries()) await prisma.hospitalEquipment.create({ data: { hospitalId: h.id, equipCode: `E${i}`, equipName: e } });
  return h;
};

describe('병원 진료환경 스냅샷', () => {
  beforeAll(async () => {
    await cleanup();
    const a = await mk('UT-HE-A', '테스트내과의원A', '의원', '2000-03-01', '내과', ['초음파영상진단기', 'CT']);
    const b = await mk('UT-HE-B', '테스트내과의원B', '의원', '2010-03-01', '내과', ['초음파영상진단기']);
    const c = await mk('UT-HE-C', '테스트내과의원C', '의원', '2020-03-01', '내과', ['초음파영상진단기']);
    await mk('UT-HE-D', '테스트내과의원D', '의원', null, '내과', ['초음파영상진단기']);
    await mk('UT-HE-E', '테스트내과의원E', '의원', null, '내과', ['초음파영상진단기']);
    // 개설일이 미래(데이터 오류) — 연도 분포에서 빼야 범위에 '-1년차'가 안 생긴다(리뷰 #3)
    await mk('UT-HE-F', '테스트내과의원F', '의원', '2099-01-01', '내과', []);
    await mk('UT-HE-Z', '테스트의원Z', '의원', '2015-01-01', '피부과', []);
    await mk('UT-HE-P', '테스트병원', '병원', '2005-01-01', '내과', ['MRI']);
    // A: 심평원 평일 09~18 + 토 09~13 = 49h. B: 심평원 평일 09~21 = 60h(야간). C: 심평원 행은 있으나 전부 null → 국립중앙의료원 평일 10~17 + 일 10~13 = 38h.
    await prisma.hospitalDetail.create({ data: { hospitalId: a.id, ...wk(900, 1800), openSat: 900, closeSat: 1300 } });
    await prisma.hospitalDetail.create({ data: { hospitalId: b.id, ...wk(900, 2100) } });
    await prisma.hospitalDetail.create({ data: { hospitalId: c.id } });
    await prisma.hospitalNemcHours.create({ data: { hospitalId: c.id, hpid: 'UT-HE-C', fetchedAt: new Date(), ...wk(1000, 1700), openSun: 1000, closeSun: 1300 } });
    await prisma.dashboardSnapshot.upsert({ where: { key: STALE }, create: { key: STALE, payload: {} }, update: {} });
  });
  afterAll(cleanup);

  it('내과 의원 그룹: 진료시간 분포·비율, 개설 연도, 장비 빈도', async () => {
    const s = (await computeHospitalEnvSnapshots())[SGG];
    expect(s.label).toBe('테스트구');
    expect(s.byGroup['의원|내과']).toEqual({
      n: 6,
      hours: { n: 3, min: 38, median: 49, max: 60, sat: 0.3333, sun: 0.3333, night: 0.3333 },
      openedYear: { n: 3, min: 2000, median: 2010, max: 2020 },
      equip: { 초음파영상진단기: 5, CT: 1 },
    });
  });

  it('진료과 없는 의원·병원은 따로, 표본 부족 통계는 없음', async () => {
    const s = (await computeHospitalEnvSnapshots())[SGG];
    expect(s.byGroup['의원|']).toEqual({ n: 1 });
    expect(s.byGroup['병원|']).toEqual({ n: 1 });
  });

  it('write: 결과 키 쓰고 옛 키 삭제, read는 같은 값', async () => {
    expect(await writeHospitalEnvSnapshots()).toBeGreaterThanOrEqual(1);
    expect(await prisma.dashboardSnapshot.findUnique({ where: { key: STALE } })).toBeNull();
    expect((await readHospitalEnvSnapshot(SGG))?.byGroup['의원|내과'].n).toBe(6);
    expect(await readHospitalEnvSnapshot(null)).toBeNull();
  });
});
