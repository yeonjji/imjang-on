/**
 * 학교알리미 → SchoolInfoStat. 시군구 256 × 학교급 3 × (기본정보 1 + 공시 최근 3년) ≈ 3,100호출. 매월 3일(run-etl.sh schoolinfo).
 *   SCHOOLINFO_API_KEY 필요. 화면은 DB만 읽는다.
 */
import { prisma } from '@/lib/db';
import { logger } from '@/lib/logger';
import { notify } from '@/scripts/ingest/notify';
import {
  callWithRetry, httpFetcher, parseBasic, parseStat, SGG_CODES, type Fetcher, type KindCode,
} from '@/lib/schoolinfo/client';
import { buildIndex, matchSchool, type SchoolCand } from '@/lib/schoolinfo/match';

export const SCHOOLINFO_SOURCE = 'schoolinfo';
const KINDS: KindCode[] = ['02', '03', '04'];
export type SchoolInfoResult = { basic: number; matched: number; none: number; ambiguous: number; rows: number; calls: number; errors: number; skipped: number };

export async function runSchoolInfo(
  fetcher: Fetcher,
  opts: { years: number[]; sggCodes: typeof SGG_CODES; sleepMs: number },
): Promise<SchoolInfoResult> {
  const schools = await prisma.$queryRaw<SchoolCand[]>`
    SELECT id, name, "eduOffice", "schoolKind",
      CASE WHEN location IS NULL THEN NULL ELSE ST_Y(location::geometry) END AS lat,
      CASE WHEN location IS NULL THEN NULL ELSE ST_X(location::geometry) END AS lng
    FROM "School" WHERE "schoolKind" IN ('초등학교', '중학교', '고등학교')
  `;
  const index = buildIndex(schools);
  const r: SchoolInfoResult = { basic: 0, matched: 0, none: 0, ambiguous: 0, rows: 0, calls: 0, errors: 0, skipped: 0 };
  const fetchedAt = new Date();
  // 한 실행에서 학교 하나는 학교알리미 코드 하나만 — 두 번째 코드가 같은 학교를 잡으면 버린다(남의 수치 덮어쓰기 방지)
  const claimedBy = new Map<string, string>();
  const pause = () => (opts.sleepMs > 0 ? new Promise((res) => setTimeout(res, opts.sleepMs)) : Promise.resolve());

  for (const { sido, sgg } of opts.sggCodes) {
    for (const kind of KINDS) {
      const base = { sidoCode: sido, sggCode: sgg, schulKndCode: kind };
      r.calls++;
      const b = await callWithRetry(fetcher, { ...base, apiType: '0' });
      await pause();
      if (b.status !== 'ok') {
        if (b.status === 'skipped') r.skipped++;
        else r.errors++;
        continue;
      }
      const idByCode = new Map<string, bigint>();
      for (const row of parseBasic(b.list, kind)) {
        r.basic++;
        const m = matchSchool(row, index);
        if (!('schoolId' in m)) { r[m.reason]++; continue; }
        const owner = claimedBy.get(String(m.schoolId));
        if (owner && owner !== row.schulCode) { r.ambiguous++; continue; }
        claimedBy.set(String(m.schoolId), row.schulCode);
        r.matched++;
        idByCode.set(row.schulCode, m.schoolId);
      }
      for (const year of opts.years) {
        r.calls++;
        const s = await callWithRetry(fetcher, { ...base, apiType: '09', pbanYr: String(year) });
        await pause();
        if (s.status !== 'ok') {
          if (s.status === 'skipped') r.skipped++;
          else r.errors++;
          continue;
        }
        const ups = parseStat(s.list, year, kind).flatMap((st) => {
          const schoolId = idByCode.get(st.schulCode);
          if (!schoolId) return [];
          const data = { schulCode: st.schulCode, students: st.students, classes: st.classes, teachers: st.teachers, perClass: st.perClass, perTeacher: st.perTeacher, grades: st.grades, fetchedAt };
          return [prisma.schoolInfoStat.upsert({ where: { schoolId_year: { schoolId, year } }, create: { schoolId, year, ...data }, update: data })];
        });
        if (ups.length) { await prisma.$transaction(ups); r.rows += ups.length; }
      }
    }
  }
  return r;
}

async function main(): Promise<void> {
  const apiKey = process.env.SCHOOLINFO_API_KEY;
  const run = await prisma.ingestionRun.create({ data: { source: SCHOOLINFO_SOURCE, targetKey: 'monthly', status: 'RUNNING' } });
  try {
    if (!apiKey) throw new Error('SCHOOLINFO_API_KEY 미설정');
    const y = new Date().getUTCFullYear();
    const r = await runSchoolInfo(httpFetcher(apiKey), { years: [y - 2, y - 1, y], sggCodes: SGG_CODES, sleepMs: 300 });
    const unmatched = r.basic ? (r.none + r.ambiguous) / r.basic : 1;
    const ok = r.rows > 0 && unmatched <= 0.1 && r.errors <= r.calls * 0.05;
    await prisma.ingestionRun.update({
      where: { id: run.id },
      data: { status: ok ? 'OK' : 'ERROR', rowsUpserted: r.rows, finishedAt: new Date(), errorMessage: ok ? null : JSON.stringify(r) },
    });
    await notify(ok ? 'info' : 'warn', `schoolinfo ${ok ? '완료' : '확인 필요'}`, { ...r, unmatchedRate: Math.round(unmatched * 1000) / 10 });
    if (!ok) process.exitCode = 1;
  } catch (err) {
    await prisma.ingestionRun.update({ where: { id: run.id }, data: { status: 'ERROR', errorMessage: String(err), finishedAt: new Date() } });
    logger.error({ err }, 'schoolinfo failed');
    await notify('error', 'schoolinfo failed', { err: String(err) });
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

if (process.argv[1] && process.argv[1].includes('schoolinfo/runner')) {
  main().catch((err) => { logger.error({ err }, 'schoolinfo runner fatal'); process.exit(1); });
}
