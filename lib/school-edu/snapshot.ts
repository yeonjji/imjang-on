import { cache } from 'react';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { studentChange, MIN_GROUP, type Dist, type SchoolEduSnapshot, type SchoolKindStats, type StatLike } from './blocks';

/**
 * 학교 상세 '교육환경' — School.sigunguCode별 스냅샷. schoolinfo 잡(매월 3일)이 수집 직후 계산.
 * 학구도 단지 수는 공원 카드와 같은 단지 기준(APARTMENT·redirect 아님·최근 12개월 거래), 학교별 DISTINCT.
 * 공간 조건은 geography 인덱스로 거른 뒤(ST_Intersects) 평면 포함(ST_Covers) — 강서 35곳 4.4s → 0.19s(운영 실측).
 */
export const SCHOOL_EDU_KEY_PREFIX = 'fac_sc_';
const keyFor = (code: string) => `${SCHOOL_EDU_KEY_PREFIX}${code}`;
const round4 = (v: number) => Math.round(v * 10000) / 10000;

function median(sorted: number[]): number {
  const m = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[m] : (sorted[m - 1] + sorted[m]) / 2;
}
function dist(values: number[]): Dist | undefined {
  if (values.length < MIN_GROUP) return undefined;
  const s = [...values].sort((a, b) => a - b);
  return { n: s.length, min: round4(s[0]), median: round4(median(s)), max: round4(s[s.length - 1]) };
}

type Row = StatLike & { schoolId: bigint; sigunguCode: string; schoolKind: string };

export async function computeSchoolEduSnapshots(): Promise<Record<string, SchoolEduSnapshot>> {
  const stats = await prisma.$queryRaw<Row[]>`
    SELECT s.id AS "schoolId", s."sigunguCode", s."schoolKind", t.year, t.students, t."perClass", t."perTeacher", t.grades
    FROM "SchoolInfoStat" t JOIN "School" s ON s.id = t."schoolId"
    WHERE s."sigunguCode" IS NOT NULL AND s."schoolKind" IS NOT NULL
  `;
  const zones = await prisma.$queryRaw<{ schoolId: bigint; sigunguCode: string; n: number }[]>`
    SELECT zs."schoolId", s."sigunguCode", count(DISTINCT p.id)::int AS n
    FROM "SchoolZoneSchool" zs
    JOIN "School" s ON s.id = zs."schoolId"
    JOIN "SchoolZone" g ON g."hakgudoId" = zs."hakgudoId"
    LEFT JOIN "Property" p ON p."propertyType" = 'APARTMENT' AND p."redirectToId" IS NULL AND p."txCount12m" > 0
      AND p.location IS NOT NULL AND ST_Intersects(p.location, g.geom::geography) AND ST_Covers(g.geom, p.location::geometry)
    WHERE zs."isPrimary" AND zs."schoolId" IS NOT NULL AND s."sigunguCode" IS NOT NULL
    GROUP BY zs."schoolId", s."sigunguCode"
  `;
  const labels = new Map(
    (await prisma.$queryRaw<{ code: string; sigungu: string }[]>`
      SELECT "sigunguCode" AS code, MIN(sigungu) AS sigungu FROM "Region"
      WHERE level = 2 AND "isAbolished" = false AND "sigunguCode" IS NOT NULL AND sigungu IS NOT NULL GROUP BY 1
    `).map((r) => [r.code, r.sigungu]),
  );

  // 학교별 연도 묶기
  const bySchool = new Map<string, { code: string; kind: string; stats: StatLike[] }>();
  for (const r of stats) {
    const k = String(r.schoolId);
    const e = bySchool.get(k) ?? { code: r.sigunguCode, kind: r.schoolKind, stats: [] };
    e.stats.push({ year: r.year, students: r.students, perClass: r.perClass, perTeacher: r.perTeacher, grades: r.grades });
    bySchool.set(k, e);
  }
  type Acc = { n: number; perClass: number[]; perTeacher: number[]; change: number[]; zone: number[] };
  const acc = new Map<string, Map<string, Acc>>(); // code → kind → acc
  const zoneById = new Map<string, Record<string, number>>();
  const get = (code: string, kind: string) => {
    let byKind = acc.get(code);
    if (!byKind) { byKind = new Map(); acc.set(code, byKind); }
    let a = byKind.get(kind);
    if (!a) { a = { n: 0, perClass: [], perTeacher: [], change: [], zone: [] }; byKind.set(kind, a); }
    return a;
  };
  for (const { code, kind, stats: st } of bySchool.values()) {
    const a = get(code, kind);
    a.n++;
    const latest = [...st].sort((x, y) => y.year - x.year)[0];
    if (latest.perClass != null) a.perClass.push(latest.perClass);
    if (latest.perTeacher != null) a.perTeacher.push(latest.perTeacher);
    const ch = studentChange(st);
    if (ch) a.change.push(ch.change);
  }
  const kinds = new Map(
    (await prisma.school.findMany({ where: { id: { in: zones.map((z) => z.schoolId) } }, select: { id: true, schoolKind: true } }))
      .map((s) => [String(s.id), s.schoolKind ?? '']),
  );
  for (const z of zones) {
    const m = zoneById.get(z.sigunguCode) ?? {};
    m[String(z.schoolId)] = Number(z.n);
    zoneById.set(z.sigunguCode, m);
    get(z.sigunguCode, kinds.get(String(z.schoolId)) ?? '').zone.push(Number(z.n));
  }

  const out: Record<string, SchoolEduSnapshot> = {};
  for (const [code, byKind] of acc) {
    const label = labels.get(code);
    if (!label) {
      // 이름이 없으면 비교는 못 하지만 학구도 단지 수(자기 값)는 남긴다 — 설계 §3
      const z = zoneById.get(code);
      if (z && Object.keys(z).length) out[code] = { label: '', byKind: {}, zoneById: z };
      continue;
    }
    const snap: SchoolEduSnapshot = { label, byKind: {}, zoneById: zoneById.get(code) ?? {} };
    for (const [kind, a] of byKind) {
      if (!kind) continue;
      const st: SchoolKindStats = { n: a.n };
      const pc = dist(a.perClass), ptc = dist(a.perTeacher), ch = dist(a.change), zn = dist(a.zone);
      if (pc) st.perClass = pc;
      if (ptc) st.perTeacher = ptc;
      if (ch) st.change = ch;
      if (zn) st.zone = zn;
      snap.byKind[kind] = st;
    }
    out[code] = snap;
  }
  return out;
}

export async function writeSchoolEduSnapshots(): Promise<number> {
  const snaps = await computeSchoolEduSnapshots();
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
  await prisma.dashboardSnapshot.deleteMany({ where: { key: { startsWith: SCHOOL_EDU_KEY_PREFIX, notIn: codes.map(keyFor) } } });
  return codes.length;
}

export const readSchoolEduSnapshot = cache(async (code: string | null): Promise<SchoolEduSnapshot | null> => {
  if (!code) return null;
  const row = await prisma.dashboardSnapshot.findUnique({ where: { key: keyFor(code) } });
  return (row?.payload as unknown as SchoolEduSnapshot) ?? null;
});
