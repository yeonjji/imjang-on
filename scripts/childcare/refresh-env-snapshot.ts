/**
 * 어린이집 상세 보육환경 비교 스냅샷(시군구 × 유형) 갱신. deploy/run-etl.sh content-score-daily 잡 앞단.
 */
export {}; // 톱레벨 import가 없으면 전역 스크립트로 취급돼 다른 스크립트의 main과 충돌한다.

async function main() {
  const base = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
  if (base) {
    const sep = base.includes('?') ? '&' : '?';
    process.env.DATABASE_URL = `${base}${sep}connection_limit=1&pool_timeout=600`;
  }
  const { prisma } = await import('@/lib/db');
  const { writeChildcareEnvSnapshots } = await import('@/lib/childcare-env/snapshot');

  const t = Date.now();
  const count = await writeChildcareEnvSnapshots();
  await prisma.$disconnect();
  // 0이면 기존 스냅샷을 그대로 두고 실패로 끝내 사람이 알 수 있게 한다.
  if (count === 0) {
    console.error(`[childcare-env] empty result — snapshot left unchanged (${Date.now() - t}ms)`);
    process.exit(1);
  }
  console.log(`[childcare-env] refreshed ${count} sigungu keys in ${Date.now() - t}ms`);
}

main().catch((err) => {
  console.error('[childcare-env] failed', err);
  process.exit(1);
});
