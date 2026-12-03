import { cache } from 'react';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { MIN_COMPARE, type CareEnvMetric, type ChildcareEnvSnapshot, type Dist } from './tiles';

/**
 * 어린이집 상세 보육환경 비교 — 시군구(Childcare.sigunguCode) × 유형(crType) 분포 스냅샷.
 * 매일 content-score-daily 잡 앞단에서 계산하고, 상세는 자기 시군구 1행만 읽는다(렌더 경로에 집계 없음).
 * 각 지표의 포함 조건은 tiles.ts careEnvTiles와 같아야 한다. 분모는 NULLIF로 0 나누기를 막는다.
 */
export const CHILDCARE_ENV_KEY_PREFIX = 'fac_cc_';
const keyFor = (code: string) => `${CHILDCARE_ENV_KEY_PREFIX}${code}`;

const METRICS: Record<CareEnvMetric, { expr: string; cond: string }> = {
  fill: { expr: `"currentCount"::float8 * 100 / NULLIF(capacity, 0)`, cond: `capacity > 0 AND "currentCount" IS NOT NULL` },
  ratio: { expr: `"childCntTot"::float8 / NULLIF("emRoleTeacher", 0)`, cond: `"emRoleTeacher" > 0 AND "childCntTot" IS NOT NULL` },
  room: { expr: `"roomSize"::float8 / NULLIF("currentCount", 0)`, cond: `"roomSize" > 0 AND "currentCount" > 0` },
  wait: { expr: `"waitCntTot"::float8 / NULLIF(capacity, 0)`, cond: `capacity > 0 AND "waitCntTot" > 0` },
};
const KEYS = Object.keys(METRICS) as CareEnvMetric[];

const COLS = Prisma.raw(
  KEYS.map((k) => {
    const { expr, cond } = METRICS[k];
    return `COUNT(*) FILTER (WHERE ${cond}) AS ${k}_n,
      MIN(${expr}) FILTER (WHERE ${cond}) AS ${k}_min,
      percentile_cont(0.5) WITHIN GROUP (ORDER BY ${expr}) FILTER (WHERE ${cond}) AS ${k}_med,
      MAX(${expr}) FILTER (WHERE ${cond}) AS ${k}_max`;
  }).join(',\n'),
);

// 화면이 소수 1자리로 다시 반올림하므로 여기서 거칠게 자르면 이중 반올림된다(5.846→5.85→5.9). 4자리 유지.
const round4 = (v: unknown) => Math.round(Number(v) * 10000) / 10000;

export async function computeChildcareEnvSnapshots(): Promise<Record<string, ChildcareEnvSnapshot>> {
  const rows = await prisma.$queryRaw<Array<Record<string, unknown> & { code: string; type: string; label: string | null }>>`
    SELECT "sigunguCode" AS code, "crType" AS type, MIN(sigungu) AS label, ${COLS}
    FROM "Childcare"
    WHERE status = '정상' AND "crType" IS NOT NULL
    GROUP BY "sigunguCode", "crType"
  `;
  const out: Record<string, ChildcareEnvSnapshot> = {};
  for (const r of rows) {
    const snap = (out[r.code] ??= { label: r.label ?? '', byType: {} });
    if (!snap.label && r.label) snap.label = r.label;
    const m: Partial<Record<CareEnvMetric, Dist>> = {};
    for (const k of KEYS) {
      const n = Number(r[`${k}_n`]);
      if (n < MIN_COMPARE) continue;
      m[k] = { n, min: round4(r[`${k}_min`]), median: round4(r[`${k}_med`]), max: round4(r[`${k}_max`]) };
    }
    snap.byType[r.type] = m;
  }
  return out;
}

/** 시군구별 키로 쓰고 이번 결과에 없는 옛 키는 지운다. 빈 결과면 아무것도 안 하고 0(호출부가 실패 처리). */
export async function writeChildcareEnvSnapshots(): Promise<number> {
  const snaps = await computeChildcareEnvSnapshots();
  const codes = Object.keys(snaps);
  if (codes.length === 0) return 0;
  for (let i = 0; i < codes.length; i += 50) {
    await prisma.$transaction(
      codes.slice(i, i + 50).map((code) => {
        const payload = snaps[code] as unknown as Prisma.InputJsonValue;
        return prisma.dashboardSnapshot.upsert({
          where: { key: keyFor(code) },
          create: { key: keyFor(code), payload },
          update: { payload },
        });
      }),
    );
  }
  await prisma.dashboardSnapshot.deleteMany({
    where: { key: { startsWith: CHILDCARE_ENV_KEY_PREFIX, notIn: codes.map(keyFor) } },
  });
  return codes.length;
}

/** 상세에서 요청당 1회. 없으면 null → 비교 문장·막대를 그리지 않는다. */
export const readChildcareEnvSnapshot = cache(async (sigunguCode: string | null): Promise<ChildcareEnvSnapshot | null> => {
  if (!sigunguCode) return null;
  const row = await prisma.dashboardSnapshot.findUnique({ where: { key: keyFor(sigunguCode) } });
  return (row?.payload as unknown as ChildcareEnvSnapshot) ?? null;
});
