/**
 * 국립중앙의료원 전국 약국 정보 → PharmacyNemcHours. 주 1회 전국(약 6페이지 × 5000).
 *   pnpm ingest:pharmacy-nemc
 * 화면은 DB만 읽는다(ISR 주기로 반영). 설계: docs/superpowers/specs/2026-12-08-pharmacy-hours-design.md
 */
import { prisma } from '@/lib/db';
import { logger } from '@/lib/logger';
import { notify } from '@/scripts/ingest/notify';
import { parseNemcPage, type NemcHospital } from '@/lib/hospital/nemc';
import { fetchNemcPage, PHARMACY_NEMC_URL } from '@/scripts/ingest/hospital-nemc/http';
import { loadPharmacyHours, type LoadResult } from './load';

export const PHARMACY_NEMC_SOURCE = 'pharmacy-nemc';
/** 우리 약국 대비 매칭이 이보다 낮으면 원천·주소 형식 변화로 보고 잡을 실패로 끝낸다(실측 94.5%). */
export const MIN_MATCH_RATE = 0.8;

export async function runPharmacyCollect(
  fetchPage: (pageNo: number) => Promise<string> = (p) => fetchNemcPage(p, PHARMACY_NEMC_URL),
): Promise<{ complete: boolean; pages: number; result: LoadResult }> {
  const fetchedAt = new Date();
  const items: NemcHospital[] = [];
  let complete = false;
  let pages = 0;
  for (let p = 1; p <= 100; p++) {
    let page;
    try {
      page = parseNemcPage(await fetchPage(p));
    } catch (err) {
      logger.warn({ pageNo: p, err }, 'pharmacy-nemc stopped early');
      break;
    }
    pages = p;
    items.push(...page.items);
    // 다 받았을 때만 완주로 본다. 빈 중간 페이지를 완주로 보면 정리 단계가 대량 삭제한다.
    if (page.totalCount > 0 && items.length >= page.totalCount) { complete = true; break; }
    if (page.items.length === 0) break;
  }
  if (items.length === 0) throw new Error('pharmacy-nemc 수집 0건 — 호출 실패로 본다');
  // 매칭률 기준은 지우기 전에 건다 — 기준 미달이면 갱신만 하고 정리는 건너뛴다(main이 exit 1)
  const minMatched = Math.ceil((await prisma.pharmacy.count()) * MIN_MATCH_RATE);
  const result = await loadPharmacyHours(items, { complete, fetchedAt, minMatched });
  return { complete, pages, result };
}

async function main(): Promise<void> {
  const run = await prisma.ingestionRun.create({ data: { source: PHARMACY_NEMC_SOURCE, targetKey: 'weekly', status: 'RUNNING' } });
  try {
    const r = await runPharmacyCollect();
    const total = await prisma.pharmacy.count();
    const rate = total ? r.result.matched / total : 0;
    const ok = r.complete && r.result.upserted > 0 && rate >= MIN_MATCH_RATE;
    await prisma.ingestionRun.update({
      where: { id: run.id },
      data: { status: ok ? 'OK' : 'ERROR', rowsUpserted: r.result.upserted, finishedAt: new Date(),
        errorMessage: ok ? null : JSON.stringify({ complete: r.complete, pages: r.pages, rate, ...r.result }) },
    });
    await notify(ok ? 'info' : 'warn', `pharmacy-nemc ${ok ? '완료' : '확인 필요'}`, { pages: r.pages, matchRate: Math.round(rate * 1000) / 10, ...r.result });
    if (!ok) process.exitCode = 1;
  } catch (err) {
    await prisma.ingestionRun.update({ where: { id: run.id }, data: { status: 'ERROR', errorMessage: String(err), finishedAt: new Date() } });
    logger.error({ err }, 'pharmacy-nemc failed');
    await notify('error', 'pharmacy-nemc failed', { err: String(err) });
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

if (process.argv[1] && process.argv[1].includes('pharmacy-nemc/runner')) {
  main().catch((err) => { logger.error({ err }, 'pharmacy-nemc runner fatal'); process.exit(1); });
}
