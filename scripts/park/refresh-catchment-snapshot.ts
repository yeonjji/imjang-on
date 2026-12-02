/**
 * 공원 상세 생활권·면적·시설 비교 스냅샷 갱신. deploy/run-etl.sh content-score-weekly 잡 앞단(매월 2일).
 */
export {}; // 톱레벨 import가 없으면 전역 스크립트로 취급돼 다른 스크립트의 main과 충돌한다.

async function main() {
  const base = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
  if (base) {
    const sep = base.includes('?') ? '&' : '?';
    process.env.DATABASE_URL = `${base}${sep}connection_limit=1&pool_timeout=600`;
  }
  const { prisma } = await import('@/lib/db');
  const { writeParkCatchSnapshots } = await import('@/lib/park-catchment/snapshot');

  await prisma.$executeRawUnsafe('SET statement_timeout = 0'); // 전국 공원 공간 집계
  const t = Date.now();
  const count = await writeParkCatchSnapshots();
  await prisma.$disconnect();
  if (count === 0) {
    console.error(`[park-catchment] empty result — snapshot left unchanged (${Date.now() - t}ms)`);
    process.exit(1);
  }
  console.log(`[park-catchment] refreshed ${count} sigungu keys in ${Date.now() - t}ms`);
}

main().catch((err) => {
  console.error('[park-catchment] failed', err);
  process.exit(1);
});
