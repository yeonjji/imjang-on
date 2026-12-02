import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { prisma } from '@/lib/db';
import {
  PARK_CATCH_KEY_PREFIX, computeParkCatchSnapshots, writeParkCatchSnapshots, readParkCatchSnapshot,
} from '@/lib/park-catchment/snapshot';

// sentinel 지역(테스트 DB는 비어 있다). Region.sigunguCode는 code 앞 5자리 생성 컬럼.
const REGION = '8888200000';
const SGG = '88882';
const STALE = `${PARK_CATCH_KEY_PREFIX}88889`;
const A = { lat: 37.5, lng: 127.0 };
const pt = (lat: number, lng: number) => `ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography`;
const park = (sid: string, type: string, area: number, lat: number, lng: number, play: string | null, conv: string | null = null) =>
  prisma.$executeRawUnsafe(
    `INSERT INTO "Park"("sourceId",name,address,location,"parkType",area,"facilityPlay","facilityConvenience","updatedAt")
     VALUES ($1,$1,$2,${pt(lat, lng)},$3,$4,$5,$6,now())`,
    sid, `테스트시 테스트구 ${sid}`, type, area, play, conv,
  );
const apt = (name: string, type: string, dLat: number, tx12 = 1) =>
  prisma.$executeRawUnsafe(
    `INSERT INTO "Property"("propertyType",name,"nameNorm","regionCode",address,location,"txCount12m","updatedAt")
     VALUES ($1::"PropertyType",$2,$2,$3,$4,${pt(A.lat + dLat, A.lng)},$5,now())`,
    type, name, REGION, `테스트시 테스트구 ${name}`, tx12,
  );

async function cleanup() {
  await prisma.$executeRawUnsafe(`DELETE FROM "Park" WHERE "sourceId" LIKE 'UT-PK-%'`);
  await prisma.$executeRawUnsafe(`DELETE FROM "Property" WHERE "nameNorm" LIKE 'UT-PK-%'`);
  await prisma.region.deleteMany({ where: { code: REGION } });
  await prisma.dashboardSnapshot.deleteMany({ where: { key: { startsWith: PARK_CATCH_KEY_PREFIX } } });
}

describe('공원 생활권 스냅샷', () => {
  beforeAll(async () => {
    await cleanup();
    await prisma.region.create({ data: { code: REGION, sido: '테스트시', sigungu: '테스트구', fullName: '테스트시 테스트구', level: 2, sourceVersion: 'test' } });
    // 어린이공원 5곳(시설 기재 5곳 → 시설 통계 생성). K1만 A 지점.
    await park('UT-PK-K1', '어린이공원', 1000, A.lat, A.lng, '어린이놀이시설', '화장실+음수대');
    await park('UT-PK-K2', '어린이공원', 2000, 37.6, 127.1, '어린이놀이시설');
    await park('UT-PK-K3', '어린이공원', 3000, 37.7, 127.2, '어린이놀이시설2개소');
    await park('UT-PK-K4', '어린이공원', 4000, 37.8, 127.3, '어린이놀이시설(조합놀이대)');
    await park('UT-PK-K5', '어린이공원', 5000, 37.9, 127.4, '어린이놀이시설');
    await park('UT-PK-N1', '근린공원', 30000, A.lat, A.lng, null);
    await park('UT-PK-S1', '소공원', 500, A.lat, A.lng, null);
    // A 기준 북쪽 0.002°≈222m, 0.004°≈444m, 0.006°≈666m. 오피스텔은 제외 대상.
    await apt('UT-PK-P1', 'APARTMENT', 0.002);
    await apt('UT-PK-P2', 'APARTMENT', 0.004);
    await apt('UT-PK-P3', 'APARTMENT', 0.006);
    await apt('UT-PK-O1', 'OFFICETEL', 0.001);
    // 최근 12개월 거래 없는 단지: '주변 아파트' 목록과 같은 기준으로 세지 않는다(사용자 결정 2026-12-02)
    await apt('UT-PK-Z1', 'APARTMENT', 0.001, 0);
    await prisma.dashboardSnapshot.upsert({ where: { key: STALE }, create: { key: STALE, payload: {} }, update: {} });
  });
  afterAll(cleanup);

  it('유치거리 안 단지 수: 어린이 250m=1, 근린 500m=2, 소공원 없음, 오피스텔·거래 없는 단지 제외', async () => {
    const s = (await computeParkCatchSnapshots())[SGG];
    const id = async (sid: string) => String((await prisma.park.findUnique({ where: { sourceId: sid } }))!.id);
    expect(s.prefix).toBe('테스트시 테스트구');
    expect(s.label).toBe('테스트구');
    expect(s.catchById[await id('UT-PK-K1')]).toBe(1);
    expect(s.catchById[await id('UT-PK-N1')]).toBe(2);
    expect(s.catchById[await id('UT-PK-K2')]).toBe(0);
    expect(s.catchById[await id('UT-PK-S1')]).toBeUndefined();
  });

  it('유형별 분포·시설 통계(정규화 후)', async () => {
    const s = (await computeParkCatchSnapshots())[SGG];
    expect(s.byType['어린이공원'].area).toEqual({ n: 5, min: 1000, median: 3000, max: 5000 });
    expect(s.byType['어린이공원'].catchment).toEqual({ n: 5, min: 0, median: 0, max: 1 });
    expect(s.byType['어린이공원'].facility).toEqual({ withFac: 5, medianKinds: 1, freq: { 어린이놀이시설: 5, 화장실: 1, 음수대: 1 } });
    expect(s.byType['근린공원']).toBeUndefined(); // 1곳뿐 — 표본 부족 통계는 저장하지 않음
  });

  it('write: 결과 키 쓰고 옛 키 삭제, read는 같은 값', async () => {
    expect(await writeParkCatchSnapshots()).toBeGreaterThanOrEqual(1);
    expect(await prisma.dashboardSnapshot.findUnique({ where: { key: STALE } })).toBeNull();
    expect((await readParkCatchSnapshot(SGG))?.prefix).toBe('테스트시 테스트구');
    expect(await readParkCatchSnapshot(null)).toBeNull();
  });
});
