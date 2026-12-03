/**
 * 병원 상세 진료환경 비교 스냅샷 갱신. deploy/run-etl.sh content-score-daily 잡 앞단.
 */
export {}; // 톱레벨 import가 없으면 전역 스크립트로 취급돼 다른 스크립트의 main과 충돌한다.

async function main() {
  const base = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
  if (base) {
    const sep = base.includes('?') ? '&' : '?';
    process.env.DATABASE_URL = `${base}${sep}connection_limit=1&pool_timeout=600`;
  }
  const { prisma } = await import('@/lib/db');
  const { writeHospitalEnvSnapshots } = await import('@/lib/hospital-env/snapshot');

  await prisma.$executeRawUnsafe('SET statement_timeout = 0'); // 전국 약 8만 행
  const t = Date.now();
  const count = await writeHospitalEnvSnapshots();
  await prisma.$disconnect();
  if (count === 0) {
    console.error(`[hospital-env] empty result — snapshot left unchanged (${Date.now() - t}ms)`);
    process.exit(1);
  }
  console.log(`[hospital-env] refreshed ${count} sigungu keys in ${Date.now() - t}ms`);
}

main().catch((err) => {
  console.error('[hospital-env] failed', err);
  process.exit(1);
});
