import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { prisma } from '@/lib/db';
import { __resetRegionCatalogCacheForTests } from '@/lib/region/from-address';
import { fillSchoolSigunguCodes } from '@/scripts/ingest/amenities/school-sigungu';

// 가짜 시도 두 개: 일반(테스트도 갑시 을구 = 88991)과 세종형(단일시 — 동 2개가 한 코드 88995 공유)
const REGIONS = [
  { code: '8899100000', sido: '테스트도', sigungu: '갑시 을구' },
  { code: '8899510100', sido: '단일시', sigungu: '가동' },
  { code: '8899520100', sido: '단일시', sigungu: '나동' },
];
const school = (k: string, address: string, sigunguCode: string | null = null) =>
  prisma.school.create({ data: { sourceId: `UT-SG-${k}`, name: `UT학교${k}`, address, schoolKind: '초등학교', sigunguCode } });

async function cleanup() {
  await prisma.school.deleteMany({ where: { sourceId: { startsWith: 'UT-SG-' } } });
  await prisma.region.deleteMany({ where: { code: { in: REGIONS.map((r) => r.code) } } });
}

describe('fillSchoolSigunguCodes', () => {
  const id: Record<string, bigint> = {};
  beforeAll(async () => {
    await cleanup();
    for (const r of REGIONS) {
      await prisma.region.create({ data: { ...r, fullName: `${r.sido} ${r.sigungu}`, level: 2, sourceVersion: 'test' } });
    }
    __resetRegionCatalogCacheForTests();
    id.normal = (await school('normal', '테스트도 갑시 을구 어딘가로 1')).id;
    id.single = (await school('single', '단일시  다정북로 139')).id; // 세종형: 구·동 없는 도로명, 공백 두 칸
    id.empty = (await school('empty', '')).id;
    id.unknown = (await school('unknown', '없는도 어디시 1')).id;
    id.kept = (await school('kept', '테스트도 갑시 을구 2', '11500')).id; // 이미 있는 코드는 건드리지 않음
  });
  afterAll(cleanup);

  it('빈 코드만 채운다 — 주소 매칭, 단일 코드 시도, 못 찾으면 그대로', async () => {
    const r = await fillSchoolSigunguCodes();
    expect(r.filled).toBeGreaterThanOrEqual(2);
    const code = async (k: string) => (await prisma.school.findUnique({ where: { id: id[k] } }))!.sigunguCode;
    expect(await code('normal')).toBe('88991');
    expect(await code('single')).toBe('88995');
    expect(await code('empty')).toBeNull();
    expect(await code('unknown')).toBeNull();
    expect(await code('kept')).toBe('11500');
  });
});
