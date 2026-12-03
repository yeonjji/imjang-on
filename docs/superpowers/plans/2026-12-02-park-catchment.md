# 공원 생활권·면적·시설 비교 카드 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 공원 상세에 법정 유치거리 안 아파트 단지 수, 같은 유형 대비 면적 분포(로그 막대), 같은 유형에서 드문 시설을 보여주는 카드를 추가한다.

**Architecture:** 매월 content-score-weekly 잡 앞단에서 시군구 코드별(`fac_pk_<sigunguCode>`) 스냅샷을 계산한다. 시군구 코드 → `resolveAddrPrefix`(상세 페이지와 같은 함수) → 주소 접두어 × 공원 유형으로 묶고, 공원별 유치거리 안 단지 수(`catchById`)도 같은 스냅샷에 넣는다. 상세는 PK 1회 조회 + 순수 함수 `parkCatchmentBlocks`로 블록을 정하고, 목록 점수도 같은 함수를 쓴다.

**Tech Stack:** Next.js App Router(ISR 1일), Prisma + PostgreSQL/PostGIS(`ST_DWithin`), vitest.

**Spec:** `docs/superpowers/specs/2026-12-02-park-catchment-design.md`

## Global Constraints

- 렌더 경로에 지역 집계·공간 쿼리 추가 금지 — 상세가 추가로 하는 DB 작업은 `dashboardSnapshot.findUnique` 1회.
- 스냅샷 키 `fac_pk_` + sigunguCode(≤ 40자). 저장 정밀도 4자리.
- 유치거리: 어린이공원 250m, 근린공원 500m(그 외 유형은 생활권 블록 없음). 상수 `CATCH_DISTANCE` 하나를 SQL·화면이 공유.
- 비교 표본 하한 3, 시설 그룹 하한 5, 드문 시설 = 보유 비율 ≤ 0.2, 최대 3개.
- 판단 문구 금지. 면적 비교어는 "중앙값보다 넓음/좁음/중앙값과 비슷(±3%)".
- 세대수 표시 금지(연결률 ≈30%). 단지 수만.
- JSX 숫자+단위는 템플릿 문자열 하나로(`renderToStaticMarkup` 텍스트 분리 주석).
- 안내 문장 `text-sm`(한글 본문 14px), 캡션·라벨만 `text-xs`.
- 브랜치 `feat/amenity-analysis`, 커밋마다 `git show --stat HEAD` 확인. 머지·배포 금지(심사 결과 이후).

## Review Focus

- 접두어가 공원 주소와 안 맞는 경우(세종·시도 표기 혼재) → 카드 없음, 오류 없음. (Task 1 테스트)
- 시설 문자열의 괄호·수량 표기 차이("어린이놀이시설2개소", "(조합놀이대)") → 같은 시설로 센다. (Task 1·2 테스트)
- 유치거리 경계: 250m 안/밖, 500m 안/밖, 오피스텔 제외. (Task 2 테스트)
- 유형 이름이 받침 없는 글자로 끝나는 경우("기타") → "기타와" 조사. (Task 1 테스트)
- 스냅샷 payload 일부 필드 누락 → 페이지 500 없이 해당 블록만 숨김. (Task 3 테스트)

---

## File Structure

| 파일 | 책임 |
|---|---|
| Create `lib/park-catchment/blocks.ts` | 순수: 타입·상수, 시설 정규화, 블록 판정, 로그 위치, 비교어, 조사 |
| Create `lib/park-catchment/snapshot.ts` | compute(SQL+그룹화) / write / read |
| Create `scripts/park/refresh-catchment-snapshot.ts` | ETL 진입점 |
| Modify `deploy/run-etl.sh` | content-score-weekly 잡 앞단 |
| Create `app/(public)/urban/[category]/_components/park-catchment.tsx` | 카드 |
| Modify `app/(public)/urban/[category]/[id]/page.tsx` | 스냅샷 읽기 + 배치 |
| Modify `lib/content-score/park.ts`, `scripts/ingest/content-score/entities.ts` | 점수 +1 |
| Tests | `tests/lib/park-catchment-blocks.test.ts`, `tests/integration/park-catchment-snapshot.test.ts`, `tests/components/park-catchment-ssr.test.ts`, `tests/ops/content-score-etl-wiring.test.ts`(수정), `tests/lib/content-score/urban.test.ts`(수정) |

---

### Task 1: 순수 판정 모듈 `blocks.ts`

**Files:**
- Create: `lib/park-catchment/blocks.ts`
- Test: `tests/lib/park-catchment-blocks.test.ts`

**Interfaces:**
- Produces:
  - `type Dist = { n: number; min: number; median: number; max: number }`
  - `type ParkGroupStats = { area?: Dist; catchment?: Dist; facility?: { withFac: number; medianKinds: number; freq: Record<string, number> } }`
  - `type ParkCatchSnapshot = { label: string; prefix: string; byType: Record<string, ParkGroupStats>; catchById: Record<string, number> }`
  - `type ParkLike = Pick<Park, 'id' | 'name' | 'address' | 'parkType' | 'area' | 'facilitySport' | 'facilityPlay' | 'facilityConvenience' | 'facilityCulture'>`
  - `type ParkBlock = { kind: 'catchment'; distance: number; count: number; dist: Dist | null } | { kind: 'area'; area: number; dist: Dist } | { kind: 'facility'; kinds: number; withFac: number; medianKinds: number; rare: { name: string; count: number }[] }`
  - `const CATCH_DISTANCE: Record<string, number>`, `MIN_GROUP = 3`, `MIN_FAC_GROUP = 5`, `RARE_SHARE = 0.2`, `RARE_MAX = 3`
  - `normalizeFacility(s: string): string`, `parkFacilityKinds(p: FacilityFields): string[]`
  - `parkCatchmentBlocks(p: ParkLike, snap: ParkCatchSnapshot | null): { scope: string; groupN: number | null; blocks: ParkBlock[] } | null`
  - `logPos(v: number, d: Dist): number`, `areaWord(v: number, median: number): string`, `fmtArea(v: number): string`, `withGwa(word: string): string`

- [ ] **Step 1: Write the failing test**

```ts
// tests/lib/park-catchment-blocks.test.ts
import { describe, it, expect } from 'vitest';
import {
  normalizeFacility, parkFacilityKinds, parkCatchmentBlocks, logPos, areaWord, fmtArea, withGwa, CATCH_DISTANCE,
  type ParkCatchSnapshot, type ParkLike,
} from '@/lib/park-catchment/blocks';

const facNone = { facilitySport: null, facilityPlay: null, facilityConvenience: null, facilityCulture: null };
// 운영 실측(서울 강서구, 2026-12-02): 발산공원 근린 17,825.5㎡, 500m 안 8개 단지
const balsan: ParkLike = {
  id: 6711n, name: '발산', address: '서울특별시 강서구 발산동 1', parkType: '근린공원', area: 17825.5,
  facilitySport: '게이트볼장', facilityPlay: '어린이놀이시설', facilityConvenience: '화장실+음수대', facilityCulture: '수경시설',
};
const snap: ParkCatchSnapshot = {
  label: '강서구', prefix: '서울특별시 강서구',
  byType: { '근린공원': {
    area: { n: 23, min: 1980.4, median: 27658, max: 917190 },
    catchment: { n: 23, min: 0, median: 13, max: 40 },
    facility: { withFac: 22, medianKinds: 4, freq: { 게이트볼장: 3, 수경시설: 5, 어린이놀이시설: 11, 음수대: 13, 화장실: 20 } },
  } },
  catchById: { '6711': 8 },
};

describe('normalizeFacility', () => {
  it('괄호·끝 수량·공백 제거', () => {
    expect(normalizeFacility('다목적구장(배드민턴+족구)2')).toBe('다목적구장');
    expect(normalizeFacility('어린이놀이시설2개소')).toBe('어린이놀이시설');
    expect(normalizeFacility('운동기구10')).toBe('운동기구');
    expect(normalizeFacility(' 화장실 ')).toBe('화장실');
    expect(normalizeFacility('어린이놀이시설(조합놀이대)')).toBe('어린이놀이시설');
  });
  it('네 필드를 합쳐 정규화 후 중복 제거', () => {
    expect(parkFacilityKinds({ ...facNone, facilityPlay: '어린이놀이시설2개소+어린이놀이시설(조합놀이대)', facilityConvenience: '화장실' }))
      .toEqual(['어린이놀이시설', '화장실']);
    expect(parkFacilityKinds(facNone)).toEqual([]);
  });
});

describe('parkCatchmentBlocks', () => {
  it('발산공원: 생활권·면적·시설 3블록, 드문 시설은 비율 ≤ 20%만', () => {
    const r = parkCatchmentBlocks(balsan, snap)!;
    expect(r.scope).toBe('강서구 근린공원');
    expect(r.groupN).toBe(23);
    expect(r.blocks.map((b) => b.kind)).toEqual(['catchment', 'area', 'facility']);
    expect(r.blocks[0]).toMatchObject({ distance: 500, count: 8, dist: { median: 13 } });
    const fac = r.blocks[2] as Extract<typeof r.blocks[number], { kind: 'facility' }>;
    expect(fac.kinds).toBe(5);
    expect(fac.rare).toEqual([{ name: '게이트볼장', count: 3 }]); // 수경시설 5/22=22.7% 는 제외
  });

  it('유치거리는 어린이공원 250·근린공원 500만', () => {
    expect(CATCH_DISTANCE).toEqual({ 어린이공원: 250, 근린공원: 500 });
    const small = { ...balsan, parkType: '소공원' };
    const s2: ParkCatchSnapshot = { ...snap, byType: { 소공원: { area: { n: 3, min: 613.8, median: 822.9, max: 1085.2 } } } };
    expect(parkCatchmentBlocks(small, s2)!.blocks.map((b) => b.kind)).toEqual(['area']);
  });

  it('접두어가 주소와 안 맞으면 null(세종·시도 표기 혼재)', () => {
    expect(parkCatchmentBlocks({ ...balsan, address: '서울 강서구 발산동 1' }, snap)).toBeNull();
    expect(parkCatchmentBlocks(balsan, null)).toBeNull();
    expect(parkCatchmentBlocks({ ...balsan, parkType: null }, snap)).toBeNull();
  });

  it('비교 표본 부족: 생활권은 자기 값만, 면적 블록은 없음', () => {
    const thin: ParkCatchSnapshot = { ...snap, byType: { 근린공원: { area: { n: 2, min: 1, median: 2, max: 3 }, catchment: { n: 2, min: 0, median: 1, max: 2 } } } };
    const r = parkCatchmentBlocks(balsan, thin)!;
    expect(r.blocks).toEqual([{ kind: 'catchment', distance: 500, count: 8, dist: null }]);
  });

  it('시설 그룹 5곳 미만이거나 이 공원에 시설 기재가 없으면 시설 블록 없음', () => {
    const few: ParkCatchSnapshot = { ...snap, byType: { 근린공원: { ...snap.byType['근린공원'], facility: { withFac: 4, medianKinds: 2, freq: {} } } } };
    expect(parkCatchmentBlocks(balsan, few)!.blocks.map((b) => b.kind)).toEqual(['catchment', 'area']);
    expect(parkCatchmentBlocks({ ...balsan, ...facNone }, snap)!.blocks.map((b) => b.kind)).toEqual(['catchment', 'area']);
  });

  it('payload 필드가 빠져도 던지지 않는다', () => {
    expect(parkCatchmentBlocks(balsan, { label: '강서구', prefix: '서울특별시 강서구' } as unknown as ParkCatchSnapshot)).toBeNull();
  });
});

describe('표시 보조', () => {
  it('로그 위치', () => {
    expect(logPos(1000, { n: 3, min: 100, median: 1000, max: 10000 })).toBeCloseTo(50, 5);
    expect(logPos(5, { n: 3, min: 5, median: 5, max: 5 })).toBe(50);
    expect(logPos(50, { n: 3, min: 100, median: 1000, max: 10000 })).toBe(0);
  });
  it('면적 비교어', () => {
    expect(areaWord(17825.5, 27658)).toBe('중앙값보다 좁음');
    expect(areaWord(1510, 1163.6)).toBe('중앙값보다 넓음');
    expect(areaWord(100, 101)).toBe('중앙값과 비슷');
    expect(areaWord(0, 0)).toBe('중앙값과 비슷');
  });
  it('면적 포맷·조사', () => {
    expect(fmtArea(17825.5)).toBe('17,825.5');
    expect(fmtArea(27658)).toBe('27,658');
    expect(withGwa('근린공원')).toBe('근린공원과');
    expect(withGwa('기타')).toBe('기타와');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm exec dotenv -e .env.test -- vitest run tests/lib/park-catchment-blocks.test.ts`
Expected: FAIL — `Cannot find module '@/lib/park-catchment/blocks'`

- [ ] **Step 3: Write minimal implementation**

```ts
// lib/park-catchment/blocks.ts
/**
 * 공원 상세 '생활권과 시설' 카드 — 순수 판정. 카드(park-catchment.tsx)·스냅샷(snapshot.ts)·목록 점수(content-score)가 공유.
 * 설계: docs/superpowers/specs/2026-12-02-park-catchment-design.md
 */
import type { Park } from '@prisma/client';
import { splitFacilities } from '@/lib/urban/park-display';

export type Dist = { n: number; min: number; median: number; max: number };
export type ParkGroupStats = {
  area?: Dist;
  catchment?: Dist;
  facility?: { withFac: number; medianKinds: number; freq: Record<string, number> };
};
export type ParkCatchSnapshot = { label: string; prefix: string; byType: Record<string, ParkGroupStats>; catchById: Record<string, number> };
type FacilityFields = Pick<Park, 'facilitySport' | 'facilityPlay' | 'facilityConvenience' | 'facilityCulture'>;
export type ParkLike = Pick<Park, 'id' | 'name' | 'address' | 'parkType' | 'area'> & FacilityFields;
export type ParkBlock =
  | { kind: 'catchment'; distance: number; count: number; dist: Dist | null }
  | { kind: 'area'; area: number; dist: Dist }
  | { kind: 'facility'; kinds: number; withFac: number; medianKinds: number; rare: { name: string; count: number }[] };

/** 도시공원법 시행규칙 유치거리(어린이공원 250m 이하, 근린생활권 근린공원 500m 이하). 그 외 유형은 기준 없음. */
export const CATCH_DISTANCE: Record<string, number> = { 어린이공원: 250, 근린공원: 500 };
export const MIN_GROUP = 3;
export const MIN_FAC_GROUP = 5;
export const RARE_SHARE = 0.2;
export const RARE_MAX = 3;

/** 괄호 안 내용, 끝의 수량 표기(10, 2개소 등), 공백을 지워 같은 시설을 같은 이름으로 센다. */
export function normalizeFacility(s: string): string {
  return s
    .replace(/\([^)]*\)/g, '')
    .replace(/\s+/g, '')
    .replace(/[0-9]+(개소|개|식|면|기|대|동)?$/, '');
}

export function parkFacilityKinds(p: FacilityFields): string[] {
  const all = [p.facilitySport, p.facilityPlay, p.facilityConvenience, p.facilityCulture]
    .flatMap((s) => splitFacilities(s))
    .map(normalizeFacility)
    .filter(Boolean);
  return Array.from(new Set(all));
}

export function parkCatchmentBlocks(
  p: ParkLike,
  snap: ParkCatchSnapshot | null,
): { scope: string; groupN: number | null; blocks: ParkBlock[] } | null {
  if (!snap?.prefix || !p.parkType || !p.address.startsWith(`${snap.prefix} `)) return null;
  const g: ParkGroupStats = snap.byType?.[p.parkType] ?? {};
  const blocks: ParkBlock[] = [];

  const distance = CATCH_DISTANCE[p.parkType];
  const count = snap.catchById?.[String(p.id)];
  if (distance && count != null) {
    blocks.push({ kind: 'catchment', distance, count, dist: g.catchment && g.catchment.n >= MIN_GROUP ? g.catchment : null });
  }
  if (p.area != null && p.area > 0 && g.area && g.area.n >= MIN_GROUP) {
    blocks.push({ kind: 'area', area: p.area, dist: g.area });
  }
  const kinds = parkFacilityKinds(p);
  const f = g.facility;
  if (kinds.length > 0 && f && f.withFac >= MIN_FAC_GROUP) {
    const rare = kinds
      .map((name) => ({ name, count: f.freq?.[name] ?? 0 }))
      .filter((x) => x.count > 0 && x.count / f.withFac <= RARE_SHARE)
      .sort((a, b) => a.count - b.count || a.name.localeCompare(b.name, 'ko'))
      .slice(0, RARE_MAX);
    blocks.push({ kind: 'facility', kinds: kinds.length, withFac: f.withFac, medianKinds: f.medianKinds, rare });
  }
  if (blocks.length === 0) return null;
  return { scope: `${snap.label} ${p.parkType}`, groupN: g.area?.n ?? null, blocks };
}

/** 면적은 수백~수십만㎡로 퍼져 있어 로그 눈금으로 막대 위치를 잡는다. */
export function logPos(v: number, d: Dist): number {
  if (d.max <= d.min || d.min <= 0 || v <= 0) return d.max <= d.min ? 50 : v <= 0 ? 0 : 50;
  const t = (Math.log(v) - Math.log(d.min)) / (Math.log(d.max) - Math.log(d.min));
  return Math.max(0, Math.min(100, t * 100));
}

export function areaWord(v: number, median: number): '중앙값보다 넓음' | '중앙값보다 좁음' | '중앙값과 비슷' {
  if (v === median || Math.abs(v - median) < Math.abs(median) * 0.03) return '중앙값과 비슷';
  return v > median ? '중앙값보다 넓음' : '중앙값보다 좁음';
}

export function fmtArea(v: number): string {
  return v.toLocaleString('ko-KR', { maximumFractionDigits: 1 });
}

/** 받침 있으면 '과', 없으면 '와'. 한글이 아니면 '과'. */
export function withGwa(word: string): string {
  const c = word.charCodeAt(word.length - 1);
  if (c < 0xac00 || c > 0xd7a3) return `${word}과`;
  return `${word}${(c - 0xac00) % 28 === 0 ? '와' : '과'}`;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm exec dotenv -e .env.test -- vitest run tests/lib/park-catchment-blocks.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add lib/park-catchment/blocks.ts tests/lib/park-catchment-blocks.test.ts
git commit -m "feat(park): 생활권·면적·시설 블록 판정 순수 모듈"
git show --stat HEAD
```

---

### Task 2: 스냅샷 + ETL 배선

**Files:**
- Create: `lib/park-catchment/snapshot.ts`, `scripts/park/refresh-catchment-snapshot.ts`
- Modify: `deploy/run-etl.sh` (content-score-weekly 줄), `tests/ops/content-score-etl-wiring.test.ts`
- Test: `tests/integration/park-catchment-snapshot.test.ts`

**Interfaces:**
- Consumes: Task 1 `CATCH_DISTANCE`, `MIN_GROUP`, `MIN_FAC_GROUP`, `parkFacilityKinds`, 타입들
- Produces: `PARK_CATCH_KEY_PREFIX = 'fac_pk_'`, `computeParkCatchSnapshots(): Promise<Record<string, ParkCatchSnapshot>>`(키=sigunguCode), `writeParkCatchSnapshots(): Promise<number>`, `readParkCatchSnapshot(code: string | null): Promise<ParkCatchSnapshot | null>`

- [ ] **Step 1: Write the failing integration test**

```ts
// tests/integration/park-catchment-snapshot.test.ts
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { prisma } from '@/lib/db';
import {
  PARK_CATCH_KEY_PREFIX, computeParkCatchSnapshots, writeParkCatchSnapshots, readParkCatchSnapshot,
} from '@/lib/park-catchment/snapshot';

// sentinel 지역(테스트 DB는 비어 있다). Region.sigunguCode는 code 앞 5자리 생성 컬럼.
const REGION = '8888200000';
const SGG = '88882';
const STALE = `${PARK_CATCH_KEY_PREFIX}88889`;
const A = { lat: 37.5, lng: 127.0 };
const pt = (lat: number, lng: number) => `ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography`;
const park = (sid: string, type: string, area: number, lat: number, lng: number, play: string | null, conv: string | null = null) =>
  prisma.$executeRawUnsafe(
    `INSERT INTO "Park"("sourceId",name,address,location,"parkType",area,"facilityPlay","facilityConvenience","updatedAt")
     VALUES ($1,$1,$2,${pt(lat, lng)},$3,$4,$5,$6,now())`,
    sid, `테스트시 테스트구 ${sid}`, type, area, play, conv,
  );
const apt = (name: string, type: string, dLat: number) =>
  prisma.$executeRawUnsafe(
    `INSERT INTO "Property"("propertyType",name,"nameNorm","regionCode",address,location,"updatedAt")
     VALUES ($1::"PropertyType",$2,$2,$3,$4,${pt(A.lat + dLat, A.lng)},now())`,
    type, name, REGION, `테스트시 테스트구 ${name}`,
  );

async function cleanup() {
  await prisma.$executeRawUnsafe(`DELETE FROM "Park" WHERE "sourceId" LIKE 'UT-PK-%'`);
  await prisma.$executeRawUnsafe(`DELETE FROM "Property" WHERE "nameNorm" LIKE 'UT-PK-%'`);
  await prisma.region.deleteMany({ where: { code: REGION } });
  await prisma.dashboardSnapshot.deleteMany({ where: { key: { startsWith: PARK_CATCH_KEY_PREFIX } } });
}

describe('공원 생활권 스냅샷', () => {
  beforeAll(async () => {
    await cleanup();
    await prisma.region.create({ data: { code: REGION, sido: '테스트시', sigungu: '테스트구', fullName: '테스트시 테스트구', level: 2, sourceVersion: 'test' } });
    // 어린이공원 5곳(시설 기재 5곳 → 시설 통계 생성). K1만 A 지점.
    await park('UT-PK-K1', '어린이공원', 1000, A.lat, A.lng, '어린이놀이시설', '화장실+음수대');
    await park('UT-PK-K2', '어린이공원', 2000, 37.6, 127.1, '어린이놀이시설');
    await park('UT-PK-K3', '어린이공원', 3000, 37.7, 127.2, '어린이놀이시설2개소');
    await park('UT-PK-K4', '어린이공원', 4000, 37.8, 127.3, '어린이놀이시설(조합놀이대)');
    await park('UT-PK-K5', '어린이공원', 5000, 37.9, 127.4, '어린이놀이시설');
    await park('UT-PK-N1', '근린공원', 30000, A.lat, A.lng, null);
    await park('UT-PK-S1', '소공원', 500, A.lat, A.lng, null);
    // A 기준 북쪽 0.002°≈222m, 0.004°≈444m, 0.006°≈666m. 오피스텔은 제외 대상.
    await apt('UT-PK-P1', 'APARTMENT', 0.002);
    await apt('UT-PK-P2', 'APARTMENT', 0.004);
    await apt('UT-PK-P3', 'APARTMENT', 0.006);
    await apt('UT-PK-O1', 'OFFICETEL', 0.001);
    await prisma.dashboardSnapshot.upsert({ where: { key: STALE }, create: { key: STALE, payload: {} }, update: {} });
  });
  afterAll(cleanup);

  it('유치거리 안 단지 수: 어린이 250m=1, 근린 500m=2, 소공원 없음, 오피스텔 제외', async () => {
    const s = (await computeParkCatchSnapshots())[SGG];
    const id = async (sid: string) => String((await prisma.park.findUnique({ where: { sourceId: sid } }))!.id);
    expect(s.prefix).toBe('테스트시 테스트구');
    expect(s.label).toBe('테스트구');
    expect(s.catchById[await id('UT-PK-K1')]).toBe(1);
    expect(s.catchById[await id('UT-PK-N1')]).toBe(2);
    expect(s.catchById[await id('UT-PK-K2')]).toBe(0);
    expect(s.catchById[await id('UT-PK-S1')]).toBeUndefined();
  });

  it('유형별 분포·시설 통계(정규화 후)', async () => {
    const s = (await computeParkCatchSnapshots())[SGG];
    expect(s.byType['어린이공원'].area).toEqual({ n: 5, min: 1000, median: 3000, max: 5000 });
    expect(s.byType['어린이공원'].catchment).toEqual({ n: 5, min: 0, median: 0, max: 1 });
    expect(s.byType['어린이공원'].facility).toEqual({ withFac: 5, medianKinds: 1, freq: { 어린이놀이시설: 5, 화장실: 1, 음수대: 1 } });
    expect(s.byType['근린공원']).toBeUndefined(); // 1곳뿐 — 표본 부족 통계는 저장하지 않음
  });

  it('write: 결과 키 쓰고 옛 키 삭제, read는 같은 값', async () => {
    expect(await writeParkCatchSnapshots()).toBeGreaterThanOrEqual(1);
    expect(await prisma.dashboardSnapshot.findUnique({ where: { key: STALE } })).toBeNull();
    expect((await readParkCatchSnapshot(SGG))?.prefix).toBe('테스트시 테스트구');
    expect(await readParkCatchSnapshot(null)).toBeNull();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm exec dotenv -e .env.test -- vitest run tests/integration/park-catchment-snapshot.test.ts --no-file-parallelism`
Expected: FAIL — `Cannot find module '@/lib/park-catchment/snapshot'`

- [ ] **Step 3: Write implementation**

```ts
// lib/park-catchment/snapshot.ts
import { cache } from 'react';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { resolveAddrPrefix } from '@/lib/urban/_shared';
import {
  CATCH_DISTANCE, MIN_GROUP, MIN_FAC_GROUP, parkFacilityKinds,
  type Dist, type ParkCatchSnapshot, type ParkGroupStats,
} from './blocks';

/**
 * 공원 상세 '생활권과 시설' — 시군구 코드별 스냅샷. 상세 페이지와 같은 경로(시군구 코드 → resolveAddrPrefix →
 * 주소 접두어)로 공원을 묶고, 공원별 법정 유치거리 안 아파트 단지 수도 함께 넣는다(렌더 경로 공간 쿼리 금지).
 * 매월 content-score-weekly 잡 앞단에서 갱신(공원 원천은 매월 1일 수집).
 */
export const PARK_CATCH_KEY_PREFIX = 'fac_pk_';
const keyFor = (code: string) => `${PARK_CATCH_KEY_PREFIX}${code}`;
const round4 = (v: number) => Math.round(v * 10000) / 10000;

type Row = {
  id: bigint; address: string; parkType: string | null; area: number | null;
  facilitySport: string | null; facilityPlay: string | null; facilityConvenience: string | null; facilityCulture: string | null;
  catch: number | null;
};

function median(sorted: number[]): number {
  const m = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[m] : (sorted[m - 1] + sorted[m]) / 2;
}
function dist(values: number[]): Dist {
  const s = [...values].sort((a, b) => a - b);
  return { n: s.length, min: round4(s[0]), median: round4(median(s)), max: round4(s[s.length - 1]) };
}

function buildGroup(prefix: string, rows: Row[]): ParkCatchSnapshot {
  const byType: Record<string, ParkGroupStats> = {};
  const catchById: Record<string, number> = {};
  const types = new Map<string, Row[]>();
  for (const r of rows) {
    if (r.catch != null) catchById[String(r.id)] = Number(r.catch);
    if (!r.parkType) continue;
    const list = types.get(r.parkType) ?? [];
    list.push(r);
    types.set(r.parkType, list);
  }
  for (const [type, rs] of types) {
    const st: ParkGroupStats = {};
    const areas = rs.map((r) => r.area).filter((a): a is number => a != null && a > 0);
    if (areas.length >= MIN_GROUP) st.area = dist(areas);
    const catches = rs.filter((r) => r.catch != null).map((r) => Number(r.catch));
    if (catches.length >= MIN_GROUP) st.catchment = dist(catches);
    const kinds = rs.map(parkFacilityKinds).filter((k) => k.length > 0);
    if (kinds.length >= MIN_FAC_GROUP) {
      const freq: Record<string, number> = {};
      for (const k of kinds) for (const f of k) freq[f] = (freq[f] ?? 0) + 1;
      st.facility = { withFac: kinds.length, medianKinds: round4(median(kinds.map((k) => k.length).sort((a, b) => a - b))), freq };
    }
    if (Object.keys(st).length > 0) byType[type] = st;
  }
  return { label: prefix.split(' ').slice(1).join(' '), prefix, byType, catchById };
}

export async function computeParkCatchSnapshots(): Promise<Record<string, ParkCatchSnapshot>> {
  const codes = await prisma.$queryRaw<{ code: string }[]>`
    SELECT DISTINCT "sigunguCode" AS code FROM "Region"
    WHERE level = 2 AND "isAbolished" = false AND "sigunguCode" IS NOT NULL
  `;
  const kid = CATCH_DISTANCE['어린이공원'];
  const nb = CATCH_DISTANCE['근린공원'];
  const rows = await prisma.$queryRaw<Row[]>`
    SELECT p.id, p.address, p."parkType", p.area,
      p."facilitySport", p."facilityPlay", p."facilityConvenience", p."facilityCulture",
      CASE WHEN p.location IS NOT NULL AND p."parkType" IN ('어린이공원', '근린공원') THEN (
        SELECT count(*)::int FROM "Property" a
        WHERE a."propertyType" = 'APARTMENT' AND a."redirectToId" IS NULL AND a.location IS NOT NULL
          AND ST_DWithin(a.location, p.location, CASE p."parkType" WHEN '어린이공원' THEN ${kid} ELSE ${nb} END)
      ) END AS catch
    FROM "Park" p
  `;
  const byPrefix = new Map<string, ParkCatchSnapshot>();
  const out: Record<string, ParkCatchSnapshot> = {};
  for (const { code } of codes) {
    const prefix = await resolveAddrPrefix({ sigunguCode: code });
    if (!prefix || prefix === '__NO_MATCH__') continue;
    let snap = byPrefix.get(prefix);
    if (!snap) {
      snap = buildGroup(prefix, rows.filter((r) => r.address.startsWith(`${prefix} `)));
      byPrefix.set(prefix, snap);
    }
    if (Object.keys(snap.byType).length > 0 || Object.keys(snap.catchById).length > 0) out[code] = snap;
  }
  return out;
}

/** 시군구별 키로 쓰고 이번 결과에 없는 옛 키는 지운다. 빈 결과면 아무것도 안 하고 0(호출부가 실패 처리). */
export async function writeParkCatchSnapshots(): Promise<number> {
  const snaps = await computeParkCatchSnapshots();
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
  await prisma.dashboardSnapshot.deleteMany({ where: { key: { startsWith: PARK_CATCH_KEY_PREFIX, notIn: codes.map(keyFor) } } });
  return codes.length;
}

/** 상세(요청당 1회)·목록 점수 배치가 읽는다. 없으면 null → 카드 없음. */
export const readParkCatchSnapshot = cache(async (code: string | null): Promise<ParkCatchSnapshot | null> => {
  if (!code) return null;
  const row = await prisma.dashboardSnapshot.findUnique({ where: { key: keyFor(code) } });
  return (row?.payload as unknown as ParkCatchSnapshot) ?? null;
});
```

```ts
// scripts/park/refresh-catchment-snapshot.ts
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
```

`deploy/run-etl.sh` — 기존 한 줄

```bash
  content-score-weekly) $DC pnpm tsx scripts/ingest/content-score/runner.ts --mode=weekly ;;  # 주변·비교 정보(실제 주기는 월 1회 — 잡 키만 weekly), 청크 사이 쉬기
```

을 교체:

```bash
  content-score-weekly)
    # 공원 상세 생활권·면적·시설 비교(점수가 이 스냅샷을 읽으므로 먼저). 실패해도 점수는 계속하되 잡은 실패로 끝내 알린다
    snap_fail=0
    $DC pnpm tsx scripts/park/refresh-catchment-snapshot.ts || { echo "WARN: park-catchment snapshot failed"; snap_fail=1; }
    $DC pnpm tsx scripts/ingest/content-score/runner.ts --mode=weekly || exit $?  # 주변·비교 정보(실제 주기는 월 1회 — 잡 키만 weekly), 청크 사이 쉬기
    [ "$snap_fail" = 0 ] || exit 1 ;;
```

`tests/ops/content-score-etl-wiring.test.ts` — weekly 정규식 교체 + 테스트 추가:

```ts
    expect(etl).toMatch(/content-score-weekly\)[\s\S]*?\$DC pnpm tsx scripts\/ingest\/content-score\/runner\.ts --mode=weekly/);
```

```ts
  it('weekly 잡이 점수 계산 전에 공원 생활권 스냅샷을 갱신하고, 실패는 잡 실패로 남긴다', () => {
    const start = etl.indexOf('content-score-weekly)');
    const arm = etl.slice(start, etl.indexOf(';;', etl.indexOf('[ "$snap_fail" = 0 ]', start)));
    const snap = arm.indexOf('scripts/park/refresh-catchment-snapshot.ts ||');
    const score = arm.indexOf('runner.ts --mode=weekly');
    expect(snap).toBeGreaterThan(-1);
    expect(snap).toBeLessThan(score);
    expect(arm).toMatch(/refresh-catchment-snapshot\.ts \|\| \{[^}]*snap_fail=1/);
    expect(arm.indexOf('exit 1')).toBeGreaterThan(score);
  });
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `pnpm exec dotenv -e .env.test -- vitest run tests/integration/park-catchment-snapshot.test.ts tests/ops/content-score-etl-wiring.test.ts --no-file-parallelism` 그리고 `bash -n deploy/run-etl.sh`
Expected: PASS, 문법 OK

- [ ] **Step 5: Commit**

```bash
git add lib/park-catchment/snapshot.ts scripts/park/refresh-catchment-snapshot.ts deploy/run-etl.sh tests/integration/park-catchment-snapshot.test.ts tests/ops/content-score-etl-wiring.test.ts
git commit -m "feat(park): 시군구별 공원 생활권·면적·시설 스냅샷 + weekly 잡 배선"
git show --stat HEAD
```

---

### Task 3: 카드 컴포넌트

**Files:**
- Create: `app/(public)/urban/[category]/_components/park-catchment.tsx`
- Test: `tests/components/park-catchment-ssr.test.ts`

**Interfaces:**
- Consumes: Task 1 전부
- Produces: `ParkCatchment({ park: ParkLike; snap: ParkCatchSnapshot | null })`

- [ ] **Step 1: Write the failing test**

```ts
// tests/components/park-catchment-ssr.test.ts
import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ParkCatchment } from '@/app/(public)/urban/[category]/_components/park-catchment';
import type { ParkCatchSnapshot, ParkLike } from '@/lib/park-catchment/blocks';

(globalThis as unknown as { React: typeof React }).React = React;

const balsan: ParkLike = {
  id: 6711n, name: '발산', address: '서울특별시 강서구 발산동 1', parkType: '근린공원', area: 17825.5,
  facilitySport: '게이트볼장', facilityPlay: '어린이놀이시설', facilityConvenience: '화장실+음수대', facilityCulture: '수경시설',
};
const snap: ParkCatchSnapshot = {
  label: '강서구', prefix: '서울특별시 강서구',
  byType: { 근린공원: {
    area: { n: 23, min: 1980.4, median: 27658, max: 917190 },
    catchment: { n: 23, min: 0, median: 13, max: 40 },
    facility: { withFac: 22, medianKinds: 4, freq: { 게이트볼장: 3, 수경시설: 5, 어린이놀이시설: 11, 음수대: 13, 화장실: 20 } },
  } },
  catchById: { '6711': 8 },
};
const html = (p: ParkLike, s: ParkCatchSnapshot | null) => renderToStaticMarkup(createElement(ParkCatchment, { park: p, snap: s }));

describe('ParkCatchment SSR', () => {
  it('발산공원 — 시안 값', () => {
    const h = html(balsan, snap);
    expect(h).toContain('생활권과 시설, 강서구 근린공원과 비교');
    expect(h).toContain('발산 · 같은 유형 23곳');
    expect(h).toContain('8개 단지');
    expect(h).toContain('반경 500m');
    expect(h).toContain('강서구 근린공원 23곳 중앙값 13개 단지');
    expect(h).toContain('근린공원 유치거리 500m 이하(도시공원법 시행규칙)');
    expect(h).toContain('17,825.5㎡');
    expect(h).toContain('강서구 근린공원 23곳 중앙값 27,658㎡ · 중앙값보다 좁음');
    expect(h).toContain('5종');
    expect(h).toContain('시설이 기재된 강서구 근린공원 22곳 중앙값 4종');
    expect(h).toContain('게이트볼장');
    expect(h).toContain('22곳 중 3곳');
  });
  it('세대수·판단 문구 없음', () => {
    const h = html(balsan, snap);
    for (const w of ['세대', '좋', '우수', '부족', '양호']) expect(h).not.toContain(w);
  });
  it('블록이 없으면 빈 출력', () => {
    expect(html(balsan, null)).toBe('');
    expect(html({ ...balsan, address: '경기도 수원시 1' }, snap)).toBe('');
  });
  it('안내 문장은 text-sm, 시설 블록이 없으면 시설 안내도 없다', () => {
    const noFac = html({ ...balsan, facilitySport: null, facilityPlay: null, facilityConvenience: null, facilityCulture: null }, snap);
    expect(noFac).toMatch(/<ul class="[^"]*text-sm[^"]*">/);
    expect(noFac).not.toContain('기재가 없다고');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm exec dotenv -e .env.test -- vitest run tests/components/park-catchment-ssr.test.ts`
Expected: FAIL — `Cannot find module '.../park-catchment'`

- [ ] **Step 3: Write implementation**

```tsx
// app/(public)/urban/[category]/_components/park-catchment.tsx
import { Card } from '@/components/ui/card';
import {
  parkCatchmentBlocks, logPos, areaWord, fmtArea, withGwa,
  type ParkCatchSnapshot, type ParkLike,
} from '@/lib/park-catchment/blocks';

export function ParkCatchment({ park, snap }: { park: ParkLike; snap: ParkCatchSnapshot | null }) {
  const r = parkCatchmentBlocks(park, snap);
  if (!r) return null;
  const { scope, groupN, blocks } = r;
  const has = (k: string) => blocks.some((b) => b.kind === k);
  const notes = [
    has('catchment') ? '유치거리는 공원 위치에서 잰 직선거리입니다. 실제 출입구까지 걷는 거리와 다를 수 있습니다.' : null,
    has('area') ? '면적 막대는 공원 크기 차이가 커서 로그 눈금으로 그렸습니다.' : null,
    has('facility') ? '시설은 공공데이터에 기재된 항목 기준입니다. 기재가 없다고 시설이 없는 것은 아닙니다.' : null,
  ].filter((n): n is string => n !== null);

  return (
    <Card id="catchment">
      <h2 className="mb-1 text-lg font-bold text-[var(--color-blue-dark)]">{`생활권과 시설, ${withGwa(scope)} 비교`}</h2>
      {groupN && <p className="mb-4 text-sm text-[var(--color-muted)]">{`${park.name} · 같은 유형 ${groupN}곳`}</p>}
      <div className={`grid grid-cols-1 gap-3 sm:grid-cols-2 ${groupN ? '' : 'mt-3'}`}>
        {blocks.map((b) => {
          if (b.kind === 'catchment') {
            return (
              <div key="catchment" className="flex flex-col gap-1.5 rounded-2xl bg-[var(--color-soft)] p-4">
                <p className="text-xs font-bold text-[var(--color-text)]">법정 유치거리 안 아파트</p>
                <p className="text-xl font-extrabold tabular-nums text-[var(--color-blue-dark)]">
                  {`${b.count}개 단지`}
                  <span className="ml-1.5 text-sm font-semibold text-[var(--color-muted-on-soft)]">{`반경 ${b.distance}m`}</span>
                </p>
                {b.dist && <p className="text-sm tabular-nums text-[var(--color-text)]">{`${scope} ${b.dist.n}곳 중앙값 ${fmtArea(b.dist.median)}개 단지`}</p>}
                <p className="text-xs text-[var(--color-muted-on-soft)]">{`${park.parkType} 유치거리 ${b.distance}m 이하(도시공원법 시행규칙)`}</p>
              </div>
            );
          }
          if (b.kind === 'area') {
            return (
              <div key="area" className="flex flex-col gap-1.5 rounded-2xl bg-[var(--color-soft)] p-4">
                <p className="text-xs font-bold text-[var(--color-text)]">면적</p>
                <p className="text-xl font-extrabold tabular-nums text-[var(--color-blue-dark)]">{`${fmtArea(b.area)}㎡`}</p>
                <p className="text-sm tabular-nums text-[var(--color-text)]">
                  {`${scope} ${b.dist.n}곳 중앙값 ${fmtArea(b.dist.median)}㎡ · ${areaWord(b.area, b.dist.median)}`}
                </p>
                <div data-range aria-hidden="true" className="relative mt-1 h-[22px]">
                  <span className="absolute inset-x-0 top-[9px] h-1 rounded bg-[var(--color-line)]" />
                  <span className="absolute top-1 h-3.5 w-0.5 -translate-x-px bg-[var(--color-blue-dark)]" style={{ left: `${logPos(b.dist.median, b.dist)}%` }} />
                  <span className="absolute top-1 h-3.5 w-3.5 -translate-x-[7px] rounded-full border-2 border-[var(--color-card)] bg-[var(--color-blue)]" style={{ left: `${logPos(b.area, b.dist)}%` }} />
                </div>
                <div className="flex justify-between text-xs tabular-nums text-[var(--color-muted-on-soft)]">
                  <span>{`${fmtArea(b.dist.min)}㎡`}</span><span>{`${fmtArea(b.dist.max)}㎡`}</span>
                </div>
              </div>
            );
          }
          return (
            <div key="facility" className="flex flex-col gap-1.5 rounded-2xl bg-[var(--color-soft)] p-4 sm:col-span-2">
              <p className="text-xs font-bold text-[var(--color-text)]">시설 구성</p>
              <p className="text-xl font-extrabold tabular-nums text-[var(--color-blue-dark)]">
                {`${b.kinds}종`}
                <span className="ml-1.5 text-sm font-semibold text-[var(--color-muted-on-soft)]">
                  {`시설이 기재된 ${scope} ${b.withFac}곳 중앙값 ${fmtArea(b.medianKinds)}종`}
                </span>
              </p>
              {b.rare.length > 0 && (
                <>
                  <p className="text-sm text-[var(--color-text)]">같은 유형에서 드문 시설</p>
                  <ul className="flex flex-wrap gap-2">
                    {b.rare.map((x) => (
                      <li key={x.name} className="rounded-full border border-[var(--color-line)] bg-[var(--color-card)] px-3 py-1 text-sm font-semibold text-[var(--color-blue-dark)]">
                        {x.name}
                        <span className="ml-1.5 font-normal tabular-nums text-[var(--color-muted-on-soft)]">{`${b.withFac}곳 중 ${x.count}곳`}</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          );
        })}
      </div>
      {notes.length > 0 && (
        <ul className="mt-3 flex flex-col gap-1 rounded-xl bg-[var(--color-soft)] px-4 py-3 text-sm text-[var(--color-muted-on-soft)]">
          {notes.map((n) => <li key={n}>{n}</li>)}
        </ul>
      )}
      <p className="mt-3 text-xs text-[var(--color-muted)]">
        출처: 전국도시공원정보표준데이터 · 아파트 위치: 국토교통부 실거래가 공개 단지 · 비교: 같은 시군구, 같은 공원 유형
      </p>
    </Card>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm exec dotenv -e .env.test -- vitest run tests/components/park-catchment-ssr.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add "app/(public)/urban/[category]/_components/park-catchment.tsx" tests/components/park-catchment-ssr.test.ts
git commit -m "feat(park): 생활권·면적·시설 비교 카드 컴포넌트"
git show --stat HEAD
```

---

### Task 4: 페이지 배선 + 목록 점수

**Files:**
- Modify: `app/(public)/urban/[category]/[id]/page.tsx`
- Modify: `lib/content-score/park.ts`, `scripts/ingest/content-score/entities.ts`
- Modify: `tests/lib/content-score/urban.test.ts`, `docs/superpowers/specs/2026-10-30-list-content-score-design.md`(§3.6)

**Interfaces:**
- Consumes: Task 1 `parkCatchmentBlocks`, Task 2 `readParkCatchSnapshot`, Task 3 `ParkCatchment`

- [ ] **Step 1: Write the failing test** — `tests/lib/content-score/urban.test.ts`의 공원 합계 줄을 교체하고 한 줄 추가:

```ts
    expect(sum(ownPark(r as never, true)) + sum(weeklyPark({ areaRank: true, catchment: true, ...allNear }))).toBe(11);
    expect(weeklyPark({ areaRank: false, catchment: true, apts: false, subway: false, infra: false }).catchment).toBe(1);
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm exec dotenv -e .env.test -- vitest run tests/lib/content-score/urban.test.ts`
Expected: FAIL — `expected 10 to be 11`

- [ ] **Step 3: Implement**

`lib/content-score/park.ts`: 첫 줄 주석 `(최대 10)` → `(최대 11)`, `weeklyPark`를 교체:

```ts
export function weeklyPark(f: { areaRank: boolean; catchment: boolean; apts: boolean; subway: boolean; infra: boolean }): Breakdown {
  return { areaRank: f.areaRank ? 2 : 0, catchment: f.catchment ? 1 : 0, nearby: nearbyPoints([f.apts, f.subway, f.infra]) };
}
```

`scripts/ingest/content-score/entities.ts`:
- import 추가: `import { parkCatchmentBlocks } from '@/lib/park-catchment/blocks';` 와 `import { readParkCatchSnapshot } from '@/lib/park-catchment/snapshot';`
- park `score` 안, `const rankTotals = memoByKey(parkAreaRankTotals);` 다음 줄에:

```ts
      // 생활권 카드: 상세와 같은 스냅샷(시군구 코드 키)·같은 판정 함수
      const catchSnap = memoByKey(async (addr: string) => {
        const sgg = await resolveSigunguFromAddress(addr);
        return sgg ? readParkCatchSnapshot(sgg) : null;
      });
```

- `wk = sum(weeklyPark({ areaRank: rank, ...(near!.get(String(p.id)) ?? NO_FLAG) }));` 를 교체:

```ts
          const catchment = parkCatchmentBlocks(p, await catchSnap(p.address)) !== null;
          wk = sum(weeklyPark({ areaRank: rank, catchment, ...(near!.get(String(p.id)) ?? NO_FLAG) }));
```

`app/(public)/urban/[category]/[id]/page.tsx`:
- import 추가: `import { ParkCatchment } from '../_components/park-catchment';` 와 `import { readParkCatchSnapshot } from '@/lib/park-catchment/snapshot';`
- `const areaRank = parkRaw ? await getParkAreaRank(parkRaw, addrPrefix) : null;` 다음 줄에:

```tsx
  const parkCatch = parkRaw ? await readParkCatchSnapshot(sigunguCode) : null;
```

- `<ParkInfo item={item as UrbanItem<ParkRaw>} areaRank={areaRankProp} />` 다음 줄에:

```tsx
              {parkRaw && <ParkCatchment park={parkRaw} snap={parkCatch} />}
```

`docs/superpowers/specs/2026-10-30-list-content-score-design.md` §3.6(공원) 제목의 최대 점수 +1, 표의 면적 순위 행 다음에:

```
| 부가 | 생활권·면적·시설 카드 | `parkCatchmentBlocks` ≠ null (월간 스냅샷) — 2026-12-02 추가 | 정확(주간) | 1 |
```

- [ ] **Step 4: Run tests + typecheck**

Run: `pnpm exec dotenv -e .env.test -- vitest run tests/lib/content-score tests/lib/park-catchment-blocks.test.ts tests/components/park-catchment-ssr.test.ts` 그리고 `pnpm typecheck`
Expected: PASS, 타입 오류 없음

- [ ] **Step 5: Commit**

```bash
git add "app/(public)/urban/[category]/[id]/page.tsx" lib/content-score/park.ts scripts/ingest/content-score/entities.ts tests/lib/content-score/urban.test.ts docs/superpowers/specs/2026-10-30-list-content-score-design.md
git commit -m "feat(park): 상세에 생활권 카드 배치 + 목록 점수 반영"
git show --stat HEAD
```

---

### Task 5: 전체 검증 + 실데이터 QA

- [ ] **Step 1: 게이트** — `pnpm test:unit && pnpm test:integration && pnpm lint && pnpm typecheck && pnpm build`. Expected: 전부 성공.
- [ ] **Step 2: 운영 계산 시간(읽기 전용)** — Task 2의 `rows` SQL을 SQL 파일로 박스에 올려 `PGOPTIONS="-c default_transaction_read_only=on"` + `\timing`으로 1회 실행(건수만 출력). 기록. 목표 < 120초(월 1회 잡).
- [ ] **Step 3: 화면 QA** — 운영에서 강서구(`서울특별시 강서구 %`) 공원과 그 반경 1km 안 아파트(Property, 컬럼은 `information_schema`로 생성열·geography 제외 + location은 `ST_AsText`로 따로)와 Region(강서구 level 2 행)을 읽기 전용으로 내려받아 로컬 docker DB에 넣고, `pnpm exec dotenv -e .env.local -- pnpm tsx scripts/park/refresh-catchment-snapshot.ts` → `next dev`로 `/urban/park/6711`(발산)·`/6564`(꽃동네)·`/1403`(마곡) 확인. 발산 8개 단지·꽃동네 3개 단지·마곡 생활권 블록 없음, 면적 중앙값이 시안과 일치. 끝나면 로컬 DB에서 넣은 행·`fac_pk_` 키 삭제, 내려받은 파일 삭제, dev 종료.
- [ ] **Step 4: 새 리뷰어 리뷰 → 지적 반영(TDD) → 보고.** 머지·배포 금지(심사 결과 이후, PR #378에 함께).
