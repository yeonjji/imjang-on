/**
 * School.sigunguCode가 빈 학교만 주소로 채운다. 매월 학교 적재(runner ingestSchools) 끝에 실행.
 * 코드가 없으면 목록·사이트맵에서 빠지고 상세도 열리지 않는다(2026-12-07 운영 256곳).
 * 1) 기존 주소→시군구 변환(시도 약칭·옛 이름 처리) 2) 실패하면, 시군구 행이 모두 한 코드인 시도(세종)는
 *    주소가 그 시도 이름으로 시작하면 그 코드. 못 찾으면 그대로 둔다(주소가 빈 학교 등).
 * 단독 실행: pnpm tsx scripts/ingest/amenities/school-sigungu.ts
 */
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { logger } from '@/lib/logger';
import { getAllSigungus, SIDO_ALIASES } from '@/lib/region';
import { resolveSigunguFromAddress } from '@/lib/region/from-address';

/** 시군구 행이 전부 같은 코드인 시도(세종) → [주소 접두 표기들, 코드] */
async function singleCodeSidos(): Promise<{ prefixes: string[]; code: string }[]> {
  const codes = new Map<string, Set<string>>();
  for (const r of await getAllSigungus()) {
    if (!r.sigunguCode) continue;
    const s = codes.get(r.sido) ?? new Set<string>();
    s.add(r.sigunguCode);
    codes.set(r.sido, s);
  }
  return [...codes]
    .filter(([, s]) => s.size === 1)
    .map(([sido, s]) => ({ prefixes: SIDO_ALIASES[sido] ?? [sido], code: [...s][0] }));
}

export async function fillSchoolSigunguCodes(): Promise<{ missing: number; filled: number }> {
  const rows = await prisma.school.findMany({ where: { sigunguCode: null }, select: { id: true, address: true } });
  const single = await singleCodeSidos();
  const byCode = new Map<string, bigint[]>();
  for (const r of rows) {
    const addr = r.address.replace(/\s+/g, ' ').trim();
    if (!addr) continue;
    const code =
      (await resolveSigunguFromAddress(addr)) ??
      single.find((s) => s.prefixes.some((p) => addr.startsWith(`${p} `)))?.code ??
      null;
    if (!code) continue;
    byCode.set(code, [...(byCode.get(code) ?? []), r.id]);
  }
  let filled = 0;
  for (const [code, ids] of byCode) {
    filled += await prisma.$executeRaw`
      UPDATE "School" SET "sigunguCode" = ${code} WHERE "sigunguCode" IS NULL AND id IN (${Prisma.join(ids)})
    `;
  }
  return { missing: rows.length, filled };
}

if (process.argv[1] && process.argv[1].includes('amenities/school-sigungu')) {
  fillSchoolSigunguCodes()
    .then((r) => logger.info(r, 'school sigunguCode fill'))
    .catch((err) => { logger.error({ err }, 'school sigunguCode fill failed'); process.exitCode = 1; })
    .finally(() => prisma.$disconnect());
}
