/**
 * 엔터티별 청크 로드 → 점수(daily=자체 정보, weekly=주변·비교) 정의.
 * 화면 판정은 lib/content-score/* 순수 함수가 맡고, 여기는 상세 페이지가 읽는 것과 같은 데이터를 읽어 넘긴다.
 */
import { prisma } from '@/lib/db';
import { sum } from '@/lib/content-score/core';
import { ownHospital, weeklyHospital } from '@/lib/content-score/hospital';
import { ownPharmacy, weeklyPharmacy } from '@/lib/content-score/pharmacy';
import { ownChildcare, weeklyChildcare } from '@/lib/content-score/childcare';
import { ownSchool, weeklySchool } from '@/lib/content-score/school';
import { ownPark, weeklyPark } from '@/lib/content-score/park';
import { ownParking, weeklyParking } from '@/lib/content-score/parking';
import { ownCharger, weeklyCharger } from '@/lib/content-score/charger';
import { nearbyFlags, type NearbyTable } from '@/lib/content-score/nearby-sql';
import { primaryDept, getSameDeptNearby } from '@/lib/hospital/context';
import { getPharmacyDong, countSundayClinicsNearby } from '@/lib/pharmacy/context';
import { parkAreaRankTotals, parkAreaRankShown } from '@/lib/urban/park-context';
import { parkingFeeComparables, parkingFeeCompareShown } from '@/lib/urban/parking-context';
import { resolveSigunguFromAddress } from '@/lib/region/from-address';
import { parkCatchmentBlocks, makeParkSnapLookup } from '@/lib/park-catchment/blocks';
import { hospitalEnvBlocks } from '@/lib/hospital-env/blocks';
import { readHospitalEnvSnapshot } from '@/lib/hospital-env/snapshot';
import { readParkCatchSnapshot } from '@/lib/park-catchment/snapshot';
import { schoolEduBlocks } from '@/lib/school-edu/blocks';
import { readSchoolEduSnapshot } from '@/lib/school-edu/snapshot';
import { pharmacyHoursRows } from '@/lib/pharmacy/hours';
import { resolveAddrPrefix } from '@/lib/urban/_shared';

export type EntityKey = 'hospital' | 'pharmacy' | 'childcare' | 'school' | 'park' | 'parking' | 'charger';

export interface ScoredRow { id: bigint; own: number; weekly?: number; seoul: boolean }

export interface EntityDef {
  table: NearbyTable;
  /** id 커서 청크를 읽어 자체 점수(+weekly면 주간 점수)를 낸다 */
  score(afterId: bigint, limit: number, weekly: boolean): Promise<ScoredRow[]>;
}

const NO_FLAG = { apts: false, subway: false, infra: false, childcare: false };

async function coords(table: NearbyTable, ids: bigint[]): Promise<Map<string, { lat: number; lng: number }>> {
  if (ids.length === 0) return new Map();
  const rows = await prisma.$queryRawUnsafe<{ id: bigint; lat: number; lng: number }[]>(
    `SELECT id, ST_Y(location::geometry) AS lat, ST_X(location::geometry) AS lng FROM "${table}" WHERE id = ANY($1::bigint[]) AND location IS NOT NULL`,
    ids,
  );
  return new Map(rows.map((r) => [String(r.id), { lat: r.lat, lng: r.lng }]));
}

/** 상세 페이지와 같은 경로: 주소 → 시군구 코드 → '시도 시군구' 접두어. 같은 주소는 한 번만 푼다. */
function prefixResolver() {
  const cache = new Map<string, Promise<string | null>>();
  return (address: string): Promise<string | null> => {
    let p = cache.get(address);
    if (!p) {
      p = (async () => {
        const sgg = await resolveSigunguFromAddress(address);
        const prefix = sgg ? await resolveAddrPrefix({ sigunguCode: sgg }) : null;
        return prefix && prefix !== '__NO_MATCH__' ? prefix : null;
      })();
      cache.set(address, p);
    }
    return p;
  };
}

/** 같은 키는 한 번만 계산(청크 안 접두어별 집계용) */
function memoByKey<T>(fn: (key: string) => Promise<T>): (key: string) => Promise<T> {
  const cache = new Map<string, Promise<T>>();
  return (key) => {
    let v = cache.get(key);
    if (!v) { v = fn(key); cache.set(key, v); }
    return v;
  };
}

const nowYear = () => new Date().getUTCFullYear();
const isSeoulCode = (code: string | null) => (code ?? '').startsWith('11');

export const ENTITIES: Record<EntityKey, EntityDef> = {
  hospital: {
    table: 'Hospital',
    async score(afterId, limit, weekly) {
      const rows = await prisma.hospital.findMany({
        where: { id: { gt: afterId } }, orderBy: { id: 'asc' }, take: limit,
        include: {
          facility: true, detail: true, nemcHours: true,
          depts: { select: { deptName: true } },
          equipment: { select: { equipName: true } },
          _count: { select: { equipment: true, specialties: true, specialTreatments: true, nursingGrades: true, staff: true, transits: true, mealSurcharges: true } },
        },
      });
      const ids = rows.map((r) => r.id);
      const xy = await coords('Hospital', ids);
      const near = weekly ? await nearbyFlags('Hospital', ids, { infraChildcare: true, nearChildcare: false }) : null;
      const envSnap = memoByKey(async (code: string) => readHospitalEnvSnapshot(code)); // 시군구 코드별 1회
      const out: ScoredRow[] = [];
      for (const h of rows) {
        const c = xy.get(String(h.id));
        const own = sum(ownHospital({ ...h, counts: { depts: h.depts.length, ...h._count }, hasLocation: !!c }));
        let wk: number | undefined;
        if (weekly) {
          const dept = primaryDept(h.name, h.depts.map((d) => d.deptName));
          const same = c && dept ? (await getSameDeptNearby(h, dept, c.lat, c.lng)) !== null : false;
          const f = near!.get(String(h.id)) ?? NO_FLAG;
          const careEnv = hospitalEnvBlocks(h, h.sigunguCode ? await envSnap(h.sigunguCode) : null, new Date().getUTCFullYear()) !== null;
          wk = sum(weeklyHospital({ sameDept: same, careEnv, apts: f.apts, subway: f.subway, infra: f.infra }));
        }
        out.push({ id: h.id, own, weekly: wk, seoul: isSeoulCode(h.sigunguCode) });
      }
      return out;
    },
  },
  pharmacy: {
    table: 'Pharmacy',
    async score(afterId, limit, weekly) {
      const rows = await prisma.pharmacy.findMany({ where: { id: { gt: afterId } }, orderBy: { id: 'asc' }, take: limit, include: { nemcHours: true } });
      const ids = rows.map((r) => r.id);
      const xy = await coords('Pharmacy', ids);
      const near = weekly ? await nearbyFlags('Pharmacy', ids, { infraChildcare: true, nearChildcare: false }) : null;
      const out: ScoredRow[] = [];
      for (const p of rows) {
        const c = xy.get(String(p.id));
        const own = sum(ownPharmacy({ ...p, hasLocation: !!c, hasHours: pharmacyHoursRows(p.nemcHours).length > 0 }, nowYear()));
        let wk: number | undefined;
        if (weekly) {
          const dong = (await getPharmacyDong(p)) !== null;
          const sunday = c ? (await countSundayClinicsNearby(c.lat, c.lng)) > 0 : false;
          const f = near!.get(String(p.id)) ?? NO_FLAG;
          wk = sum(weeklyPharmacy({ dong, sunday, apts: f.apts, subway: f.subway, infra: f.infra }));
        }
        out.push({ id: p.id, own, weekly: wk, seoul: isSeoulCode(p.sigunguCode) });
      }
      return out;
    },
  },
  childcare: {
    table: 'Childcare',
    async score(afterId, limit, weekly) {
      const rows = await prisma.childcare.findMany({ where: { id: { gt: afterId } }, orderBy: { id: 'asc' }, take: limit });
      const ids = rows.map((r) => r.id);
      const xy = await coords('Childcare', ids);
      // 어린이집 상세: 인프라는 어린이집 미포함(cachedNearbyInfraCC = 옵션 없는 getNearbyInfra), 주변 어린이집 섹션은 자기 제외
      const near = weekly ? await nearbyFlags('Childcare', ids, { infraChildcare: false, nearChildcare: true }) : null;
      return rows.map((c) => ({
        id: c.id,
        own: sum(ownChildcare(c, xy.has(String(c.id)))),
        weekly: weekly ? sum(weeklyChildcare(near!.get(String(c.id)) ?? NO_FLAG)) : undefined,
        seoul: isSeoulCode(c.sigunguCode),
      }));
    },
  },
  school: {
    table: 'School',
    async score(afterId, limit, weekly) {
      const rows = await prisma.school.findMany({
        where: { id: { gt: afterId } }, orderBy: { id: 'asc' }, take: limit,
        include: { infoStats: { select: { year: true, students: true, perClass: true, perTeacher: true, grades: true } } },
      });
      const ids = rows.map((r) => r.id);
      const xy = await coords('School', ids);
      // 학교 상세: cachedNearbyInfraSchool = 옵션 없는 getNearbyInfra → 인프라에 어린이집 미포함. 주변 어린이집 섹션은 별도
      const near = weekly ? await nearbyFlags('School', ids, { infraChildcare: false, nearChildcare: true }) : null;
      const eduSnap = memoByKey(async (code: string) => readSchoolEduSnapshot(code)); // 시군구 코드별 1회
      const out: ScoredRow[] = [];
      for (const s of rows) {
        let wk: number | undefined;
        if (weekly) {
          const eduEnv = schoolEduBlocks(s, s.infoStats, s.sigunguCode ? await eduSnap(s.sigunguCode) : null) !== null;
          wk = sum(weeklySchool({ eduEnv, ...(near!.get(String(s.id)) ?? NO_FLAG) }));
        }
        out.push({ id: s.id, own: sum(ownSchool(s, xy.has(String(s.id)))), weekly: wk, seoul: isSeoulCode(s.sigunguCode) });
      }
      return out;
    },
  },
  park: {
    table: 'Park',
    async score(afterId, limit, weekly) {
      const rows = await prisma.park.findMany({ where: { id: { gt: afterId } }, orderBy: { id: 'asc' }, take: limit });
      const ids = rows.map((r) => r.id);
      const xy = await coords('Park', ids);
      const near = weekly ? await nearbyFlags('Park', ids, { infraChildcare: true, nearChildcare: false }) : null;
      const prefixOf = prefixResolver();
      // 접두어(시도 시군구)별 1회 집계 — 공원마다 비교 쿼리를 부르지 않는다(운영 첫 weekly CPU 점유 대응)
      const rankTotals = memoByKey(parkAreaRankTotals);
      // 생활권 카드: 상세와 같은 스냅샷(시군구 코드 키)·같은 판정 함수
      const catchSnap = makeParkSnapLookup(resolveSigunguFromAddress, readParkCatchSnapshot);
      const out: ScoredRow[] = [];
      for (const p of rows) {
        let wk: number | undefined;
        if (weekly) {
          const prefix = await prefixOf(p.address);
          const rank = parkAreaRankShown(p, prefix, prefix ? await rankTotals(prefix) : new Map());
          const catchment = parkCatchmentBlocks(p, await catchSnap(p.address)) !== null;
          wk = sum(weeklyPark({ areaRank: rank, catchment, ...(near!.get(String(p.id)) ?? NO_FLAG) }));
        }
        out.push({ id: p.id, own: sum(ownPark(p, xy.has(String(p.id)))), weekly: wk, seoul: p.address.startsWith('서울') });
      }
      return out;
    },
  },
  parking: {
    table: 'Parking',
    async score(afterId, limit, weekly) {
      const rows = await prisma.parking.findMany({ where: { id: { gt: afterId } }, orderBy: { id: 'asc' }, take: limit });
      const ids = rows.map((r) => r.id);
      const xy = await coords('Parking', ids);
      const near = weekly ? await nearbyFlags('Parking', ids, { infraChildcare: true, nearChildcare: false }) : null;
      const prefixOf = prefixResolver();
      // 접두어별 1회 집계 — 주차장마다 같은 지역 공영주차장 전체를 다시 읽지 않는다
      const comparables = memoByKey(parkingFeeComparables);
      const out: ScoredRow[] = [];
      for (const r of rows) {
        let wk: number | undefined;
        if (weekly) {
          // 상세는 rdnmadr ?? lnmadr ?? address로 시군구를 찾는다(app/(public)/urban/[category]/[id]/page.tsx)
          const prefix = await prefixOf(r.rdnmadr ?? r.lnmadr ?? r.address);
          const feeCompare = parkingFeeCompareShown(r, prefix, prefix ? await comparables(prefix) : { count30: 0, countMonthly: 0 });
          wk = sum(weeklyParking({ feeCompare, ...(near!.get(String(r.id)) ?? NO_FLAG) }));
        }
        out.push({ id: r.id, own: sum(ownParking(r, xy.has(String(r.id)))), weekly: wk, seoul: r.address.startsWith('서울') });
      }
      return out;
    },
  },
  charger: {
    table: 'EvCharger',
    async score(afterId, limit, weekly) {
      const rows = await prisma.evCharger.findMany({
        where: { id: { gt: afterId } }, orderBy: { id: 'asc' }, take: limit,
        include: { units: { select: { outputKw: true, installYear: true } } },
      });
      const ids = rows.map((r) => r.id);
      const xy = await coords('EvCharger', ids);
      const near = weekly ? await nearbyFlags('EvCharger', ids, { infraChildcare: true, nearChildcare: false }) : null;
      return rows.map((c) => ({
        id: c.id,
        own: sum(ownCharger(c, c.units, xy.has(String(c.id)))),
        weekly: weekly ? sum(weeklyCharger(near!.get(String(c.id)) ?? NO_FLAG)) : undefined,
        seoul: c.address.startsWith('서울'),
      }));
    },
  },
};
