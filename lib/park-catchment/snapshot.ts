import { cache } from 'react';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { resolveAddrPrefix } from '@/lib/urban/_shared';
import {
  CATCH_DISTANCE, MIN_GROUP, MIN_FAC_GROUP, parkFacilityKinds,
  type Dist, type ParkCatchSnapshot, type ParkGroupStats,
} from './blocks';

/**
 * 공원 상세 '생활권과 시설' — 시군구 코드별 스냅샷. 상세 페이지와 같은 경로(시군구 코드 → resolveAddrPrefix →
 * 주소 접두어)로 공원을 묶고, 공원별 법정 유치거리 안 아파트 단지 수도 함께 넣는다(렌더 경로 공간 쿼리 금지).
 * 매월 content-score-weekly 잡 앞단에서 갱신(공원 원천은 매월 1일 수집).
 */
export const PARK_CATCH_KEY_PREFIX = 'fac_pk_';
const keyFor = (code: string) => `${PARK_CATCH_KEY_PREFIX}${code}`;
const round4 = (v: number) => Math.round(v * 10000) / 10000;

type Row = {
  id: bigint; address: string; parkType: string | null; area: number | null;
  facilitySport: string | null; facilityPlay: string | null; facilityConvenience: string | null; facilityCulture: string | null;
  catch: number | null;
};

function median(sorted: number[]): number {
  const m = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[m] : (sorted[m - 1] + sorted[m]) / 2;
}
function dist(values: number[]): Dist {
  const s = [...values].sort((a, b) => a - b);
  return { n: s.length, min: round4(s[0]), median: round4(median(s)), max: round4(s[s.length - 1]) };
}

function buildGroup(prefix: string, rows: Row[]): ParkCatchSnapshot {
  const byType: Record<string, ParkGroupStats> = {};
  const catchById: Record<string, number> = {};
  const types = new Map<string, Row[]>();
  for (const r of rows) {
    if (r.catch != null) catchById[String(r.id)] = Number(r.catch);
    if (!r.parkType) continue;
    const list = types.get(r.parkType) ?? [];
    list.push(r);
    types.set(r.parkType, list);
  }
  for (const [type, rs] of types) {
    const st: ParkGroupStats = {};
    const areas = rs.map((r) => r.area).filter((a): a is number => a != null && a > 0);
    if (areas.length >= MIN_GROUP) st.area = dist(areas);
    const catches = rs.filter((r) => r.catch != null).map((r) => Number(r.catch));
    if (catches.length >= MIN_GROUP) st.catchment = dist(catches);
    const kinds = rs.map(parkFacilityKinds).filter((k) => k.length > 0);
    if (kinds.length >= MIN_FAC_GROUP) {
      const freq: Record<string, number> = {};
      for (const k of kinds) for (const f of k) freq[f] = (freq[f] ?? 0) + 1;
      st.facility = { withFac: kinds.length, medianKinds: round4(median(kinds.map((k) => k.length).sort((a, b) => a - b))), freq };
    }
    if (Object.keys(st).length > 0) byType[type] = st;
  }
  return { label: prefix.split(' ').slice(1).join(' '), prefix, byType, catchById };
}

export async function computeParkCatchSnapshots(): Promise<Record<string, ParkCatchSnapshot>> {
  const codes = await prisma.$queryRaw<{ code: string }[]>`
    SELECT DISTINCT "sigunguCode" AS code FROM "Region"
    WHERE level = 2 AND "isAbolished" = false AND "sigunguCode" IS NOT NULL
  `;
  const kid = CATCH_DISTANCE['어린이공원'];
  const nb = CATCH_DISTANCE['근린공원'];
  const rows = await prisma.$queryRaw<Row[]>`
    SELECT p.id, p.address, p."parkType", p.area,
      p."facilitySport", p."facilityPlay", p."facilityConvenience", p."facilityCulture",
      CASE WHEN p.location IS NOT NULL AND p."parkType" IN ('어린이공원', '근린공원') THEN (
        SELECT count(*)::int FROM "Property" a
        WHERE a."propertyType" = 'APARTMENT' AND a."redirectToId" IS NULL AND a.location IS NOT NULL
          AND a."txCount12m" > 0 -- '주변 아파트' 목록(lib/amenity/nearby.ts)과 같은 기준(사용자 결정 2026-12-02)
          AND ST_DWithin(a.location, p.location, CASE p."parkType" WHEN '어린이공원' THEN ${kid} ELSE ${nb} END)
      ) END AS catch
    FROM "Park" p
  `;
  const byPrefix = new Map<string, ParkCatchSnapshot>();
  const out: Record<string, ParkCatchSnapshot> = {};
  for (const { code } of codes) {
    const prefix = await resolveAddrPrefix({ sigunguCode: code });
    if (!prefix || prefix === '__NO_MATCH__') continue;
    let snap = byPrefix.get(prefix);
    if (!snap) {
      snap = buildGroup(prefix, rows.filter((r) => r.address.startsWith(`${prefix} `)));
      byPrefix.set(prefix, snap);
    }
    if (Object.keys(snap.byType).length > 0 || Object.keys(snap.catchById).length > 0) out[code] = snap;
  }
  return out;
}

/** 시군구별 키로 쓰고 이번 결과에 없는 옛 키는 지운다. 빈 결과면 아무것도 안 하고 0(호출부가 실패 처리). */
export async function writeParkCatchSnapshots(): Promise<number> {
  const snaps = await computeParkCatchSnapshots();
  const codes = Object.keys(snaps);
  if (codes.length === 0) return 0;
  for (let i = 0; i < codes.length; i += 50) {
    await prisma.$transaction(
      codes.slice(i, i + 50).map((code) => {
        const payload = snaps[code] as unknown as Prisma.InputJsonValue;
        return prisma.dashboardSnapshot.upsert({ where: { key: keyFor(code) }, create: { key: keyFor(code), payload }, update: { payload } });
      }),
    );
  }
  await prisma.dashboardSnapshot.deleteMany({ where: { key: { startsWith: PARK_CATCH_KEY_PREFIX, notIn: codes.map(keyFor) } } });
  return codes.length;
}

/** 상세(요청당 1회)·목록 점수 배치가 읽는다. 없으면 null → 카드 없음. */
export const readParkCatchSnapshot = cache(async (code: string | null): Promise<ParkCatchSnapshot | null> => {
  if (!code) return null;
  const row = await prisma.dashboardSnapshot.findUnique({ where: { key: keyFor(code) } });
  return (row?.payload as unknown as ParkCatchSnapshot) ?? null;
});
