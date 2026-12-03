import { cache } from 'react';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { effectiveHoursJoin } from '@/lib/hospital/hours';
import { primaryDept } from '@/lib/hospital/context';
import {
  weekStats, groupKey, MIN_GROUP, MIN_EQUIP_GROUP,
  type Dist, type HospitalEnvSnapshot, type HospitalGroupStats, type Week,
} from './blocks';

/**
 * 병원 상세 '진료환경' — 심평원 시군구 코드(Hospital.sigunguCode)별 스냅샷. 진료시간은 effectiveHoursJoin(화면과 같은 규칙).
 * 매일 content-score-daily 잡 앞단에서 갱신. 상세는 자기 코드 1행만 읽는다.
 */
export const HOSPITAL_ENV_KEY_PREFIX = 'fac_hp_';
const keyFor = (code: string) => `${HOSPITAL_ENV_KEY_PREFIX}${code}`;
const round4 = (v: number) => Math.round(v * 10000) / 10000;

type Row = Week & {
  id: bigint; name: string; typeName: string; sigunguCode: string; sigungu: string | null;
  openedAt: Date | null; depts: string[] | null; equips: string[] | null;
};

function median(sorted: number[]): number {
  const m = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[m] : (sorted[m - 1] + sorted[m]) / 2;
}
function dist(values: number[]): Dist {
  const s = [...values].sort((a, b) => a - b);
  return { n: s.length, min: round4(s[0]), median: round4(median(s)), max: round4(s[s.length - 1]) };
}

function buildGroup(rows: Row[]): HospitalGroupStats {
  const g: HospitalGroupStats = { n: rows.length };
  const stats = rows.map((r) => weekStats(r)).filter((s): s is NonNullable<typeof s> => s !== null);
  if (stats.length >= MIN_GROUP) {
    const share = (f: (s: (typeof stats)[number]) => boolean) => round4(stats.filter(f).length / stats.length);
    g.hours = { ...dist(stats.map((s) => s.hours)), sat: share((s) => s.sat), sun: share((s) => s.sun), night: share((s) => s.night) };
  }
  const thisYear = new Date().getUTCFullYear();
  // 미래 개설일(데이터 오류)은 빼야 범위에 '-1년차'가 생기지 않는다
  const years = rows.filter((r) => r.openedAt).map((r) => r.openedAt!.getUTCFullYear()).filter((y) => y <= thisYear);
  if (years.length >= MIN_GROUP) g.openedYear = dist(years);
  if (rows.length >= MIN_EQUIP_GROUP) {
    const equip: Record<string, number> = {};
    for (const r of rows) for (const e of new Set(r.equips ?? [])) equip[e] = (equip[e] ?? 0) + 1;
    if (Object.keys(equip).length > 0) g.equip = equip;
  }
  return g;
}

export async function computeHospitalEnvSnapshots(): Promise<Record<string, HospitalEnvSnapshot>> {
  const rows = await prisma.$queryRaw<Row[]>`
    SELECT x.id, x.name, x."typeName", x."sigunguCode", x.sigungu, x."openedAt",
      e."openMon", e."closeMon", e."openTue", e."closeTue", e."openWed", e."closeWed", e."openThu", e."closeThu",
      e."openFri", e."closeFri", e."openSat", e."closeSat", e."openSun", e."closeSun",
      (SELECT array_agg(dp."deptName") FROM "HospitalDept" dp WHERE dp."hospitalId" = x.id) AS depts,
      (SELECT array_agg(DISTINCT q."equipName") FROM "HospitalEquipment" q WHERE q."hospitalId" = x.id) AS equips
    FROM "Hospital" x
    ${effectiveHoursJoin('x')}
    WHERE x."sigunguCode" IS NOT NULL
  `;
  const byCode = new Map<string, { label: string | null; groups: Map<string, Row[]> }>();
  for (const r of rows) {
    let c = byCode.get(r.sigunguCode);
    if (!c) {
      c = { label: null, groups: new Map() };
      byCode.set(r.sigunguCode, c);
    }
    if (r.sigungu && (c.label === null || r.sigungu < c.label)) c.label = r.sigungu; // MIN(sigungu) — 결정적
    const dept = r.typeName === '의원' ? primaryDept(r.name, r.depts ?? []) : null;
    const key = groupKey(r.typeName, dept);
    const list = c.groups.get(key) ?? [];
    list.push(r);
    c.groups.set(key, list);
  }
  const out: Record<string, HospitalEnvSnapshot> = {};
  for (const [code, c] of byCode) {
    if (!c.label) continue;
    const byGroup: Record<string, HospitalGroupStats> = {};
    for (const [k, rs] of c.groups) byGroup[k] = buildGroup(rs);
    out[code] = { label: c.label, byGroup };
  }
  return out;
}

/** 시군구별 키로 쓰고 이번 결과에 없는 옛 키는 지운다. 빈 결과면 아무것도 안 하고 0(호출부가 실패 처리). */
export async function writeHospitalEnvSnapshots(): Promise<number> {
  const snaps = await computeHospitalEnvSnapshots();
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
  await prisma.dashboardSnapshot.deleteMany({ where: { key: { startsWith: HOSPITAL_ENV_KEY_PREFIX, notIn: codes.map(keyFor) } } });
  return codes.length;
}

/** 상세(요청당 1회)·목록 점수 배치가 읽는다. 없으면 null → 카드 없음. */
export const readHospitalEnvSnapshot = cache(async (code: string | null): Promise<HospitalEnvSnapshot | null> => {
  if (!code) return null;
  const row = await prisma.dashboardSnapshot.findUnique({ where: { key: keyFor(code) } });
  return (row?.payload as unknown as HospitalEnvSnapshot) ?? null;
});
