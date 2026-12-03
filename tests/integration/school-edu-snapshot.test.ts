import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { prisma } from '@/lib/db';
import { SCHOOL_EDU_KEY_PREFIX, computeSchoolEduSnapshots, writeSchoolEduSnapshots, readSchoolEduSnapshot } from '@/lib/school-edu/snapshot';

const REGION = '8888300000'; const SGG = '88883'; const STALE = `${SCHOOL_EDU_KEY_PREFIX}88889`;
const pt = (lat: number, lng: number) => `ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)`;
const square = (lat: number, lng: number, d: number) =>
  `ST_Multi(ST_GeomFromText('POLYGON((${lng - d} ${lat - d}, ${lng + d} ${lat - d}, ${lng + d} ${lat + d}, ${lng - d} ${lat + d}, ${lng - d} ${lat - d}))', 4326))`;
const ids: bigint[] = [];

async function cleanup() {
  await prisma.$executeRawUnsafe(`DELETE FROM "SchoolZoneSchool" WHERE "hakgudoId" LIKE 'UT-SE-%'`);
  await prisma.$executeRawUnsafe(`DELETE FROM "SchoolZone" WHERE "hakgudoId" LIKE 'UT-SE-%'`);
  await prisma.$executeRawUnsafe(`DELETE FROM "Property" WHERE "nameNorm" LIKE 'UT-SE-%'`);
  await prisma.school.deleteMany({ where: { sourceId: { startsWith: 'UT-SE-' } } });
  await prisma.region.deleteMany({ where: { code: REGION } });
  await prisma.dashboardSnapshot.deleteMany({ where: { key: { startsWith: SCHOOL_EDU_KEY_PREFIX } } });
}

describe('학교 교육환경 스냅샷', () => {
  beforeAll(async () => {
    await cleanup();
    await prisma.region.create({ data: { code: REGION, sido: '테스트시', sigungu: '테스트구', fullName: '테스트시 테스트구', level: 2, sourceVersion: 'test' } });
    // 초등 3곳: 학급당 20/22/24, 교원당 15/16/17, 학생 변화 -10%/0%/+10%
    for (const [i, [pc, pt2, s0, s1]] of [[20, 15, 100, 90], [22, 16, 100, 100], [24, 17, 100, 110]].entries()) {
      const s = await prisma.school.create({ data: { sourceId: `UT-SE-${i}`, name: `UT초${i}`, address: '테스트시 테스트구', schoolKind: '초등학교', sigunguCode: SGG } });
      ids.push(s.id);
      await prisma.schoolInfoStat.createMany({ data: [
        { schoolId: s.id, year: 2025, schulCode: `C${i}`, students: s0, perClass: pc - 1, perTeacher: pt2 - 1, grades: [], fetchedAt: new Date() },
        { schoolId: s.id, year: 2026, schulCode: `C${i}`, students: s1, perClass: pc, perTeacher: pt2, grades: [], fetchedAt: new Date() },
      ] });
    }
    // 학구도: 학교0은 구역 2개(겹침) — 단지는 중복 없이. 학교1은 구역 1개, 학교2는 학구도 없음.
    await prisma.$executeRawUnsafe(`INSERT INTO "SchoolZone"("hakgudoId",name,kind,"baseDate",geom) VALUES
      ('UT-SE-Z1','z1','general','2026-01-01',${square(37.5, 127.0, 0.01)}),
      ('UT-SE-Z2','z2','general','2026-01-01',${square(37.505, 127.0, 0.01)}),
      ('UT-SE-Z3','z3','general','2026-01-01',${square(37.7, 127.2, 0.01)})`);
    await prisma.$executeRawUnsafe(`INSERT INTO "SchoolZoneSchool"("hakgudoId","schId","schoolName","eduOffice","schoolId","isPrimary") VALUES
      ('UT-SE-Z1','A','UT초0','테스트',${ids[0]},true), ('UT-SE-Z2','A','UT초0','테스트',${ids[0]},true), ('UT-SE-Z3','B','UT초1','테스트',${ids[1]},true)`);
    const apt = (name: string, lat: number, lng: number, tx: number) => prisma.$executeRawUnsafe(
      `INSERT INTO "Property"("propertyType",name,"nameNorm","regionCode",address,location,"txCount12m","updatedAt")
       VALUES ('APARTMENT',$1,$1,$2,'UT',${pt(lat, lng)}::geography,$3,now())`, name, REGION, tx);
    await apt('UT-SE-P1', 37.505, 127.0, 3); // Z1·Z2 겹침 안 — 1번만
    await apt('UT-SE-P2', 37.512, 127.0, 3); // Z2만
    await apt('UT-SE-P3', 37.5, 127.0, 0);   // 거래 없음 — 제외
    await apt('UT-SE-P4', 37.7, 127.2, 1);   // Z3
    // 리뷰 I3: Region 이름이 없는 시군구 코드의 학교 — 비교는 없어도 학구도 단지 수는 남는다
    const lone = await prisma.school.create({ data: { sourceId: 'UT-SE-9', name: 'UT초9', address: '테스트시', schoolKind: '초등학교', sigunguCode: '88884' } });
    ids.push(lone.id);
    await prisma.$executeRawUnsafe(`INSERT INTO "SchoolZone"("hakgudoId",name,kind,"baseDate",geom) VALUES ('UT-SE-Z4','z4','general','2026-01-01',${square(37.9, 127.4, 0.01)})`);
    await prisma.$executeRawUnsafe(`INSERT INTO "SchoolZoneSchool"("hakgudoId","schId","schoolName","eduOffice","schoolId","isPrimary") VALUES ('UT-SE-Z4','C','UT초9','테스트',${lone.id},true)`);
    await apt('UT-SE-P5', 37.9, 127.4, 2);
    await prisma.dashboardSnapshot.upsert({ where: { key: STALE }, create: { key: STALE, payload: {} }, update: {} });
  });
  afterAll(cleanup);

  it('그룹 분포(최신 연도)·변화율·학구도 단지 수', async () => {
    const s = (await computeSchoolEduSnapshots())[SGG];
    expect(s.label).toBe('테스트구');
    expect(s.byKind['초등학교']).toMatchObject({
      n: 3,
      perClass: { n: 3, min: 20, median: 22, max: 24 },
      perTeacher: { n: 3, min: 15, median: 16, max: 17 },
      change: { n: 3, min: -10, median: 0, max: 10 },
    });
    expect(s.zoneById).toEqual({ [String(ids[0])]: 2, [String(ids[1])]: 1 });
    expect(s.byKind['초등학교'].zone).toBeUndefined(); // 학구도 있는 학교 2곳 < 3
  });

  it('리뷰 I3: Region 이름 없는 코드도 zoneById는 남기고 비교는 없음', async () => {
    expect((await computeSchoolEduSnapshots())['88884']).toEqual({ label: '', byKind: {}, zoneById: { [String(ids[3])]: 1 } });
  });

  it('write/read, 옛 키 삭제', async () => {
    expect(await writeSchoolEduSnapshots()).toBeGreaterThanOrEqual(1);
    expect(await prisma.dashboardSnapshot.findUnique({ where: { key: STALE } })).toBeNull();
    expect((await readSchoolEduSnapshot(SGG))?.byKind['초등학교'].n).toBe(3);
    expect(await readSchoolEduSnapshot(null)).toBeNull();
  });
});
