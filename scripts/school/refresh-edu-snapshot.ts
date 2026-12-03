/** 학교 상세 교육환경 비교 스냅샷 갱신. deploy/run-etl.sh schoolinfo 잡 끝. */
export {};

async function main() {
  const base = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
  if (base) {
    const sep = base.includes('?') ? '&' : '?';
    process.env.DATABASE_URL = `${base}${sep}connection_limit=1&pool_timeout=600`;
  }
  const { prisma } = await import('@/lib/db');
  const { writeSchoolEduSnapshots } = await import('@/lib/school-edu/snapshot');
  await prisma.$executeRawUnsafe('SET statement_timeout = 0'); // 전국 학구도 공간 집계
  const t = Date.now();
  const count = await writeSchoolEduSnapshots();
  await prisma.$disconnect();
  if (count === 0) {
    console.error(`[school-edu] empty result — snapshot left unchanged (${Date.now() - t}ms)`);
    process.exit(1);
  }
  console.log(`[school-edu] refreshed ${count} sigungu keys in ${Date.now() - t}ms`);
}

main().catch((err) => {
  console.error('[school-edu] failed', err);
  process.exit(1);
});
