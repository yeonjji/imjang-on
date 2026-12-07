# 어린이집 보육환경 비교 카드 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 어린이집 상세에 시군구·같은 유형 대비 보육환경 비교 카드(타일 4개+범위 막대)와 연령별 표 "반당 아동" 열을 추가한다.

**Architecture:** 시군구×유형 분포는 매일 ETL이 `DashboardSnapshot`(`fac_cc_<sigunguCode>`)에 미리 계산하고, 상세는 PK 1회 조회로 읽는다. 타일 판정은 순수 함수(`lib/childcare-env/tiles.ts`) 하나를 카드·SQL 조건·목록 점수가 공유한다.

**Tech Stack:** Next.js App Router(서버 컴포넌트, ISR 7일), Prisma + PostgreSQL, vitest(`renderToStaticMarkup` SSR 테스트), bash ETL(`deploy/run-etl.sh`).

**Spec:** `docs/superpowers/specs/2026-12-02-childcare-care-environment-design.md` (로드맵 `docs/superpowers/specs/2026-12-02-amenity-detail-analysis-roadmap.md`)

## Global Constraints

- 렌더 경로에 지역 집계 쿼리 금지 — 상세가 추가로 하는 DB 작업은 `dashboardSnapshot.findUnique` 1회뿐.
- 스냅샷 키 접두어 `fac_cc_`, 키 길이 ≤ 40.
- 비교 집단: `Childcare.sigunguCode` × `crType`, `status = '정상'`만. 비교 표본 하한 `MIN_COMPARE = 3`.
- 판단 문구(좋음·나쁨·우수·열악 등) 금지. 비교 문장은 "중앙값보다 높음 / 중앙값보다 낮음 / 중앙값과 비슷"(|차이| < |중앙값|×3%)만.
- JSX에서 숫자+단위처럼 붙은 텍스트는 템플릿 문자열 하나로 쓴다(`renderToStaticMarkup`이 인접 텍스트 사이에 `<!-- -->`를 넣어 문자열 검사가 깨진다).
- 숫자 표시는 소수 1자리(`fmt1`), 한글 본문 14px 이상(`text-sm` 이상), 색은 기존 CSS 변수만.
- 결측 시 빈 섹션·가상 수치 금지(타일 숨김 → 카드 숨김).
- main 직접 커밋 금지 — 브랜치 `feat/amenity-analysis`. 커밋마다 `git show --stat HEAD`로 범위 확인(미추적 `docs/adsense/audit-2026-10/` 등 섞지 말 것).

## Review Focus

- 상태가 '정상'이 아닌 어린이집(휴지·재개·null) → 카드 전체가 안 보여야 한다. (Task 1 테스트)
- 유형(`crType`)이 null인 정상 어린이집 → 자기 값 타일은 보이고 비교 문장·막대는 없어야 한다(스냅샷 조회 키가 없음). (Task 3 테스트)
- 최솟값 = 최댓값인 분포(전부 같은 값) → 막대 점이 0으로 나누기 없이 가운데(50%)에 놓여야 한다. (Task 1 테스트)
- 분모가 0이 될 수 있는 행이 집계에 섞여도 SQL이 division-by-zero로 실패하지 않아야 한다(NULLIF). (Task 2 테스트: capacity 0 행 시드)
- 연령별 반 수 합 ≠ 공시 합계(운영 실측) → 합계 행 반당 아동은 공시 합계로 계산. (Task 4 테스트)

---

## File Structure

| 파일 | 책임 |
|---|---|
| Create `lib/childcare-env/tiles.ts` | 순수: 타입, 타일 판정, 비교 문장, 막대 위치, 숫자 포맷, 반당 아동 |
| Create `lib/childcare-env/snapshot.ts` | 스냅샷 compute(SQL) / write(upsert+옛 키 삭제) / read(cache) |
| Create `scripts/childcare/refresh-env-snapshot.ts` | ETL 진입점 |
| Modify `deploy/run-etl.sh` | content-score-daily 잡 앞단에 스냅샷 갱신 |
| Create `app/(public)/childcare/[sigunguCode]/[id]/_components/childcare-care-env.tsx` | 카드(서버 컴포넌트) |
| Modify `app/(public)/childcare/[sigunguCode]/[id]/_components/childcare-age-breakdown.tsx` | "반당 아동" 열 |
| Modify `app/(public)/childcare/[sigunguCode]/[id]/page.tsx` | 스냅샷 읽기 + 카드 배치 |
| Modify `lib/content-score/childcare.ts` | `careEnv` 1점 |
| Tests | `tests/lib/childcare-env-tiles.test.ts`, `tests/integration/childcare-env-snapshot.test.ts`, `tests/ops/content-score-etl-wiring.test.ts`(수정), `tests/components/childcare-care-env-ssr.test.ts`, `tests/components/childcare-age-breakdown-ssr.test.ts`, `tests/lib/content-score/medical-school.test.ts`(수정) |

---

### Task 1: 순수 판정 모듈 `tiles.ts`

**Files:**
- Create: `lib/childcare-env/tiles.ts`
- Test: `tests/lib/childcare-env-tiles.test.ts`

**Interfaces:**
- Produces:
  - `type CareEnvMetric = 'fill' | 'ratio' | 'room' | 'wait'`
  - `type Dist = { n: number; min: number; median: number; max: number }`
  - `type ChildcareEnvSnapshot = { label: string; byType: Record<string, Partial<Record<CareEnvMetric, Dist>>> }`
  - `type CareEnvTile = { metric: CareEnvMetric; label: string; value: number; unit: '%' | '명' | '㎡' | '배'; detail: string }`
  - `const MIN_COMPARE = 3`
  - `careEnvTiles(c: CareEnvSource): CareEnvTile[]`, `hasCareEnv(c: CareEnvSource): boolean`
  - `compareWord(v: number, median: number): '중앙값보다 높음' | '중앙값보다 낮음' | '중앙값과 비슷'`
  - `rangePos(v: number, d: Dist): number` (0~100)
  - `comparable(d: Dist | undefined): d is Dist`
  - `fmt1(v: number): string`, `perClass(children: number | null, classes: number | null): string`
  - `type CareEnvSource = Pick<Childcare, 'status' | 'capacity' | 'currentCount' | 'childCntTot' | 'emRoleTeacher' | 'roomSize' | 'waitCntTot'>`

- [ ] **Step 1: Write the failing test**

```ts
// tests/lib/childcare-env-tiles.test.ts
import { describe, it, expect } from 'vitest';
import {
  careEnvTiles, hasCareEnv, compareWord, rangePos, comparable, fmt1, perClass, MIN_COMPARE,
  type CareEnvSource,
} from '@/lib/childcare-env/tiles';

// 운영 실측: 신석어린이집(마포 국공립, id 1836, 2026-12-01)
const sinseok: CareEnvSource = {
  status: '정상', capacity: 150, currentCount: 99, childCntTot: 99, emRoleTeacher: 22, roomSize: 481, waitCntTot: 168,
};
const empty: CareEnvSource = {
  status: '정상', capacity: null, currentCount: null, childCntTot: null, emRoleTeacher: null, roomSize: null, waitCntTot: null,
};

describe('careEnvTiles', () => {
  it('운영 사례: 4개 타일과 값', () => {
    const t = careEnvTiles(sinseok);
    expect(t.map((x) => x.metric)).toEqual(['fill', 'ratio', 'room', 'wait']);
    expect(fmt1(t[0].value)).toBe('66.0');
    expect(fmt1(t[1].value)).toBe('4.5');
    expect(fmt1(t[2].value)).toBe('4.9');
    expect(fmt1(t[3].value)).toBe('1.1');
    expect(t[0].detail).toBe('현원 99 / 정원 150명');
    expect(t[1].detail).toBe('아동 99 / 보육교사 22명');
    expect(t[2].detail).toBe('보육실 481㎡');
    expect(t[3].detail).toBe('대기 168명');
  });

  it("상태가 '정상'이 아니면 타일 없음", () => {
    for (const status of ['휴지', '재개', null]) {
      expect(careEnvTiles({ ...sinseok, status })).toEqual([]);
      expect(hasCareEnv({ ...sinseok, status })).toBe(false);
    }
  });

  it('분모 0·결측이면 그 타일만 빠진다', () => {
    expect(careEnvTiles({ ...sinseok, capacity: 0 }).map((x) => x.metric)).toEqual(['ratio', 'room']);
    expect(careEnvTiles({ ...sinseok, emRoleTeacher: 0 }).map((x) => x.metric)).toEqual(['fill', 'room', 'wait']);
    expect(careEnvTiles({ ...sinseok, currentCount: 0 }).map((x) => x.metric)).toEqual(['fill', 'ratio', 'wait']);
    expect(careEnvTiles({ ...sinseok, waitCntTot: 0 }).map((x) => x.metric)).toEqual(['fill', 'ratio', 'room']);
  });

  it('전부 결측이면 카드 없음', () => {
    expect(careEnvTiles(empty)).toEqual([]);
    expect(hasCareEnv(empty)).toBe(false);
  });
});

describe('compareWord', () => {
  it('±3% 안은 비슷', () => {
    expect(compareWord(102, 100)).toBe('중앙값과 비슷');
    expect(compareWord(98, 100)).toBe('중앙값과 비슷');
  });
  it('밖은 높음/낮음', () => {
    expect(compareWord(110, 100)).toBe('중앙값보다 높음');
    expect(compareWord(4.5, 3.6)).toBe('중앙값보다 높음');
    expect(compareWord(66, 76.8)).toBe('중앙값보다 낮음');
  });
});

describe('rangePos', () => {
  const d = { n: 79, min: 37.7, median: 76.8, max: 96.7 };
  it('비례 위치', () => expect(Math.round(rangePos(66, d))).toBe(48));
  it('범위 밖은 0~100으로 자른다', () => {
    expect(rangePos(10, d)).toBe(0);
    expect(rangePos(200, d)).toBe(100);
  });
  it('최솟값=최댓값이면 가운데', () => expect(rangePos(5, { n: 3, min: 5, median: 5, max: 5 })).toBe(50));
});

describe('comparable', () => {
  it('표본 3 미만·없음은 비교 안 함', () => {
    expect(MIN_COMPARE).toBe(3);
    expect(comparable(undefined)).toBe(false);
    expect(comparable({ n: 2, min: 1, median: 1, max: 1 })).toBe(false);
    expect(comparable({ n: 3, min: 1, median: 1, max: 1 })).toBe(true);
  });
});

describe('perClass', () => {
  it('반 없음·결측은 -', () => {
    expect(perClass(5, 0)).toBe('-');
    expect(perClass(5, null)).toBe('-');
    expect(perClass(null, 2)).toBe('-');
  });
  it('아동 0명 반은 0.0명(운영 실측: 가온 만 0세 1반 0명)', () => expect(perClass(0, 1)).toBe('0.0명'));
  it('소수 1자리', () => expect(perClass(13, 3)).toBe('4.3명'));
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm exec dotenv -e .env.test -- vitest run tests/lib/childcare-env-tiles.test.ts`
Expected: FAIL — `Failed to resolve import "@/lib/childcare-env/tiles"`

- [ ] **Step 3: Write minimal implementation**

```ts
// lib/childcare-env/tiles.ts
/**
 * 어린이집 상세 보육환경 카드 — 순수 판정. 카드(childcare-care-env.tsx)·스냅샷 SQL 조건(snapshot.ts)·
 * 목록 점수(content-score/childcare.ts)가 같은 판정을 쓴다. 조건을 바꾸면 snapshot.ts METRICS도 함께 바꿀 것.
 * 설계: docs/superpowers/specs/2026-12-02-childcare-care-environment-design.md
 */
import type { Childcare } from '@prisma/client';

export type CareEnvMetric = 'fill' | 'ratio' | 'room' | 'wait';
export type Dist = { n: number; min: number; median: number; max: number };
export type ChildcareEnvSnapshot = { label: string; byType: Record<string, Partial<Record<CareEnvMetric, Dist>>> };
export type CareEnvTile = { metric: CareEnvMetric; label: string; value: number; unit: '%' | '명' | '㎡' | '배'; detail: string };
export type CareEnvSource = Pick<
  Childcare,
  'status' | 'capacity' | 'currentCount' | 'childCntTot' | 'emRoleTeacher' | 'roomSize' | 'waitCntTot'
>;

export const MIN_COMPARE = 3;

const area = (v: number) => v.toLocaleString('ko-KR', { maximumFractionDigits: 1 });

export function fmt1(v: number): string {
  return (Math.round(v * 10) / 10).toLocaleString('ko-KR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

export function careEnvTiles(c: CareEnvSource): CareEnvTile[] {
  if (c.status !== '정상') return [];
  const out: CareEnvTile[] = [];
  if (c.capacity != null && c.capacity > 0 && c.currentCount != null) {
    out.push({ metric: 'fill', label: '정원 충족률', value: (c.currentCount * 100) / c.capacity, unit: '%',
      detail: `현원 ${c.currentCount} / 정원 ${c.capacity}명` });
  }
  if (c.emRoleTeacher != null && c.emRoleTeacher > 0 && c.childCntTot != null) {
    out.push({ metric: 'ratio', label: '교사 1명당 아동', value: c.childCntTot / c.emRoleTeacher, unit: '명',
      detail: `아동 ${c.childCntTot} / 보육교사 ${c.emRoleTeacher}명` });
  }
  if (c.roomSize != null && c.roomSize > 0 && c.currentCount != null && c.currentCount > 0) {
    out.push({ metric: 'room', label: '아동 1명당 보육실 면적', value: c.roomSize / c.currentCount, unit: '㎡',
      detail: `보육실 ${area(c.roomSize)}㎡` });
  }
  if (c.capacity != null && c.capacity > 0 && c.waitCntTot != null && c.waitCntTot > 0) {
    out.push({ metric: 'wait', label: '정원 대비 대기', value: c.waitCntTot / c.capacity, unit: '배',
      detail: `대기 ${c.waitCntTot}명` });
  }
  return out;
}

export function hasCareEnv(c: CareEnvSource): boolean {
  return careEnvTiles(c).length > 0;
}

export function compareWord(v: number, median: number): '중앙값보다 높음' | '중앙값보다 낮음' | '중앙값과 비슷' {
  if (Math.abs(v - median) < Math.abs(median) * 0.03) return '중앙값과 비슷';
  return v > median ? '중앙값보다 높음' : '중앙값보다 낮음';
}

export function rangePos(v: number, d: Dist): number {
  if (d.max === d.min) return 50;
  return Math.max(0, Math.min(100, ((v - d.min) / (d.max - d.min)) * 100));
}

export function comparable(d: Dist | undefined): d is Dist {
  return !!d && d.n >= MIN_COMPARE;
}

/** 연령별 표 "반당 아동". 반이 없거나 아동 결측이면 '-', 아동 0명 반은 0.0명. */
export function perClass(children: number | null, classes: number | null): string {
  if (!classes || children == null) return '-';
  return `${fmt1(children / classes)}명`;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm exec dotenv -e .env.test -- vitest run tests/lib/childcare-env-tiles.test.ts`
Expected: PASS (전부)

- [ ] **Step 5: Commit**

```bash
git add lib/childcare-env/tiles.ts tests/lib/childcare-env-tiles.test.ts
git commit -m "feat(childcare): 보육환경 카드 타일 판정 순수 모듈"
git show --stat HEAD
```

---

### Task 2: 시군구×유형 스냅샷 + ETL 배선

**Files:**
- Create: `lib/childcare-env/snapshot.ts`
- Create: `scripts/childcare/refresh-env-snapshot.ts`
- Modify: `deploy/run-etl.sh` (`content-score-daily)` 한 줄)
- Modify: `tests/ops/content-score-etl-wiring.test.ts`
- Test: `tests/integration/childcare-env-snapshot.test.ts`

**Interfaces:**
- Consumes: Task 1 `ChildcareEnvSnapshot`, `CareEnvMetric`, `Dist`, `MIN_COMPARE`
- Produces:
  - `const CHILDCARE_ENV_KEY_PREFIX = 'fac_cc_'`
  - `computeChildcareEnvSnapshots(): Promise<Record<string, ChildcareEnvSnapshot>>` (키 = sigunguCode)
  - `writeChildcareEnvSnapshots(): Promise<number>` (반영 키 수, 0이면 아무것도 안 씀)
  - `readChildcareEnvSnapshot(sigunguCode: string | null): Promise<ChildcareEnvSnapshot | null>` (React `cache`)

- [ ] **Step 1: Write the failing integration test**

```ts
// tests/integration/childcare-env-snapshot.test.ts
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { prisma } from '@/lib/db';
import {
  CHILDCARE_ENV_KEY_PREFIX, computeChildcareEnvSnapshots, writeChildcareEnvSnapshots, readChildcareEnvSnapshot,
} from '@/lib/childcare-env/snapshot';

// 실제 시군구 코드와 겹치지 않는 sentinel. 로컬 테스트 DB는 비어 있다(project memory: env별 DB 타깃).
const SGG = '88881';
const STALE = `${CHILDCARE_ENV_KEY_PREFIX}88889`;
const base = { address: '테스트 주소', sigunguCode: SGG, sigungu: '테스트구' };
let seq = 0;
const row = (over: Record<string, unknown>) => ({ ...base, sourceId: `T88881${String(++seq).padStart(5, '0')}`, name: `테스트${seq}`, ...over });

describe('어린이집 보육환경 스냅샷', () => {
  beforeAll(async () => {
    await prisma.childcare.deleteMany({ where: { sigunguCode: SGG } });
    await prisma.childcare.createMany({
      data: [
        // 국공립 3곳: 충족률 50/80/100, 교사당 2/3/4, 보육실 2/3/4㎡, 대기 0.5/1/1.5배
        row({ status: '정상', crType: '국공립', capacity: 100, currentCount: 50, childCntTot: 50, emRoleTeacher: 25, roomSize: 100, waitCntTot: 50 }),
        row({ status: '정상', crType: '국공립', capacity: 100, currentCount: 80, childCntTot: 81, emRoleTeacher: 27, roomSize: 240, waitCntTot: 100 }),
        row({ status: '정상', crType: '국공립', capacity: 100, currentCount: 100, childCntTot: 100, emRoleTeacher: 25, roomSize: 400, waitCntTot: 150 }),
        // 분모 0 행이 섞여도 SQL이 실패하지 않아야 한다(모든 지표에서 제외)
        row({ status: '정상', crType: '국공립', capacity: 0, currentCount: 0, childCntTot: 0, emRoleTeacher: 0, roomSize: 0, waitCntTot: 0 }),
        // 휴지는 집계 제외(충족률 1%라 섞이면 min이 바뀐다)
        row({ status: '휴지', crType: '국공립', capacity: 100, currentCount: 1, childCntTot: 1, emRoleTeacher: 1, roomSize: 10, waitCntTot: 1 }),
        // 가정 2곳: 표본 3 미만이라 지표가 저장되지 않는다
        row({ status: '정상', crType: '가정', capacity: 20, currentCount: 10, childCntTot: 10, emRoleTeacher: 3, roomSize: 60, waitCntTot: 5 }),
        row({ status: '정상', crType: '가정', capacity: 20, currentCount: 15, childCntTot: 15, emRoleTeacher: 3, roomSize: 60, waitCntTot: 5 }),
      ],
    });
    await prisma.dashboardSnapshot.upsert({ where: { key: STALE }, create: { key: STALE, payload: {} }, update: {} });
  });

  afterAll(async () => {
    await prisma.childcare.deleteMany({ where: { sigunguCode: SGG } });
    await prisma.dashboardSnapshot.deleteMany({ where: { key: { startsWith: CHILDCARE_ENV_KEY_PREFIX } } });
  });

  it('키 길이 ≤ 40', () => expect(`${CHILDCARE_ENV_KEY_PREFIX}${SGG}`.length).toBeLessThanOrEqual(40));

  it('국공립 분포: 정상·분모>0만, 지표별 n/min/median/max', async () => {
    const snaps = await computeChildcareEnvSnapshots();
    const s = snaps[SGG];
    expect(s.label).toBe('테스트구');
    expect(s.byType['국공립'].fill).toEqual({ n: 3, min: 50, median: 80, max: 100 });
    expect(s.byType['국공립'].ratio).toEqual({ n: 3, min: 2, median: 3, max: 4 });
    expect(s.byType['국공립'].room).toEqual({ n: 3, min: 2, median: 3, max: 4 });
    expect(s.byType['국공립'].wait).toEqual({ n: 3, min: 0.5, median: 1, max: 1.5 });
  });

  it('표본 3 미만 유형은 지표 없음', async () => {
    const snaps = await computeChildcareEnvSnapshots();
    expect(snaps[SGG].byType['가정']).toEqual({});
  });

  it('write: 결과 키를 쓰고 옛 키를 지운다, read는 그 값을 돌려준다', async () => {
    const n = await writeChildcareEnvSnapshots();
    expect(n).toBeGreaterThanOrEqual(1);
    expect(await prisma.dashboardSnapshot.findUnique({ where: { key: STALE } })).toBeNull();
    const read = await readChildcareEnvSnapshot(SGG);
    expect(read?.byType['국공립'].fill?.median).toBe(80);
    expect(await readChildcareEnvSnapshot(null)).toBeNull();
    expect(await readChildcareEnvSnapshot('99999')).toBeNull();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm exec dotenv -e .env.test -- vitest run tests/integration/childcare-env-snapshot.test.ts --no-file-parallelism`
Expected: FAIL — `Failed to resolve import "@/lib/childcare-env/snapshot"`
(로컬 docker DB가 꺼져 있으면 먼저 켜고 `pnpm test:db:migrate`.)

- [ ] **Step 3: Write implementation**

```ts
// lib/childcare-env/snapshot.ts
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

const round2 = (v: unknown) => Math.round(Number(v) * 100) / 100;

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
      m[k] = { n, min: round2(r[`${k}_min`]), median: round2(r[`${k}_med`]), max: round2(r[`${k}_max`]) };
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
```

```ts
// scripts/childcare/refresh-env-snapshot.ts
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
```

`deploy/run-etl.sh` — 기존 한 줄

```bash
  content-score-daily)  $DC pnpm tsx scripts/ingest/content-score/runner.ts --mode=daily ;;   # 목록 정렬 점수(자체 정보)
```

을 다음으로 교체:

```bash
  content-score-daily)
    # 어린이집 상세 보육환경 비교(시군구×유형 분포) — 실패해도 점수 갱신은 계속(전날 스냅샷 유지)
    $DC pnpm tsx scripts/childcare/refresh-env-snapshot.ts || echo "WARN: childcare-env snapshot failed"
    $DC pnpm tsx scripts/ingest/content-score/runner.ts --mode=daily ;;   # 목록 정렬 점수(자체 정보)
```

`tests/ops/content-score-etl-wiring.test.ts` — 첫 `it`을 교체하고 하나 추가:

```ts
  it('run-etl.sh에 daily·weekly 잡이 있다', () => {
    expect(etl).toMatch(/content-score-daily\)[\s\S]*?\$DC pnpm tsx scripts\/ingest\/content-score\/runner\.ts --mode=daily ;;/);
    expect(etl).toMatch(/content-score-weekly\)\s+\$DC pnpm tsx scripts\/ingest\/content-score\/runner\.ts --mode=weekly/);
  });
  it('daily 잡이 점수 계산 전에 어린이집 보육환경 스냅샷을 갱신하고, 실패해도 점수는 계속한다', () => {
    const arm = etl.slice(etl.indexOf('content-score-daily)'), etl.indexOf('content-score-weekly)'));
    const snap = arm.indexOf('scripts/childcare/refresh-env-snapshot.ts || echo');
    const score = arm.indexOf('scripts/ingest/content-score/runner.ts --mode=daily');
    expect(snap).toBeGreaterThan(-1);
    expect(snap).toBeLessThan(score);
  });
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `pnpm exec dotenv -e .env.test -- vitest run tests/integration/childcare-env-snapshot.test.ts tests/ops/content-score-etl-wiring.test.ts --no-file-parallelism`
Expected: PASS. 그리고 `bash -n deploy/run-etl.sh` → 출력 없음(문법 OK).

- [ ] **Step 5: Commit**

```bash
git add lib/childcare-env/snapshot.ts scripts/childcare/refresh-env-snapshot.ts deploy/run-etl.sh tests/integration/childcare-env-snapshot.test.ts tests/ops/content-score-etl-wiring.test.ts
git commit -m "feat(childcare): 시군구×유형 보육환경 분포 스냅샷 + daily 잡 배선"
git show --stat HEAD
```

---

### Task 3: 보육환경 카드 컴포넌트

**Files:**
- Create: `app/(public)/childcare/[sigunguCode]/[id]/_components/childcare-care-env.tsx`
- Test: `tests/components/childcare-care-env-ssr.test.ts`

**Interfaces:**
- Consumes: Task 1 전부, Task 2 `ChildcareEnvSnapshot` 형태(값만 — 컴포넌트는 DB를 모른다)
- Produces: `ChildcareCareEnv({ item: Childcare; snap: ChildcareEnvSnapshot | null }): JSX.Element | null`

- [ ] **Step 1: Write the failing test**

```ts
// tests/components/childcare-care-env-ssr.test.ts
import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ChildcareCareEnv } from '@/app/(public)/childcare/[sigunguCode]/[id]/_components/childcare-care-env';
import type { Childcare } from '@prisma/client';
import type { ChildcareEnvSnapshot } from '@/lib/childcare-env/tiles';

(globalThis as unknown as { React: typeof React }).React = React;

// 운영 실측(마포구 국공립, 2026-12-01)
const item = {
  name: '신석어린이집', status: '정상', crType: '국공립', sigunguCode: '11440',
  capacity: 150, currentCount: 99, childCntTot: 99, emRoleTeacher: 22, roomSize: 481, waitCntTot: 168,
  dataStdDate: new Date('2026-12-01T00:00:00Z'),
} as unknown as Childcare;
const snap: ChildcareEnvSnapshot = {
  label: '마포구',
  byType: { '국공립': {
    fill: { n: 79, min: 37.7, median: 76.8, max: 96.7 },
    ratio: { n: 79, min: 2.2, median: 3.6, max: 5.8 },
    room: { n: 79, min: 2.9, median: 4.8, max: 16.3 },
    wait: { n: 70, min: 0.35, median: 1.38, max: 4.99 },
  } },
};
const html = (i: Childcare, s: ChildcareEnvSnapshot | null) => renderToStaticMarkup(createElement(ChildcareCareEnv, { item: i, snap: s }));

describe('ChildcareCareEnv SSR', () => {
  it('제목·자기 값·비교 문장(시안 값)', () => {
    const h = html(item, snap);
    expect(h).toContain('보육환경, 마포구 국공립 어린이집과 비교');
    expect(h).toContain('같은 유형 79곳과 비교');
    expect(h).toContain('66.0%');
    expect(h).toContain('마포구 국공립 79곳 중앙값 76.8% · 중앙값보다 낮음');
    expect(h).toContain('4.5명');
    expect(h).toContain('중앙값 3.6명 · 중앙값보다 높음');
    expect(h).toContain('1.1배');
    expect(h).toContain('기준일 2026-12-01');
  });

  it('판단 문구를 쓰지 않는다', () => {
    const h = html(item, snap);
    for (const w of ['좋', '나쁨', '우수', '열악', '양호']) expect(h).not.toContain(w);
  });

  it("상태가 '정상'이 아니면 아무것도 그리지 않는다", () => {
    expect(html({ ...item, status: '휴지' } as Childcare, snap)).toBe('');
  });

  it('스냅샷 없음 → 자기 값만, 비교 문장·막대 없음', () => {
    const h = html(item, null);
    expect(h).toContain('66.0%');
    expect(h).toContain('<h2');
    expect(h).not.toContain('중앙값');
    expect(h).not.toContain('data-range');
  });

  it('유형이 null → 자기 값만', () => {
    const h = html({ ...item, crType: null } as Childcare, snap);
    expect(h).toContain('66.0%');
    expect(h).not.toContain('중앙값');
  });

  it('표본 부족 지표만 비교가 빠진다', () => {
    const thin: ChildcareEnvSnapshot = { label: '마포구', byType: { '국공립': { fill: snap.byType['국공립'].fill } } };
    const h = html(item, thin);
    expect(h).toContain('중앙값 76.8%');
    expect(h).not.toContain('중앙값 3.6명');
    expect((h.match(/data-range/g) ?? []).length).toBe(1);
  });

  it('대기 타일이 없으면 대기 안내 문구도 없다', () => {
    const h = html({ ...item, waitCntTot: 0 } as Childcare, snap);
    expect(h).not.toContain('정원 대비 대기');
    expect(h).not.toContain('함께 신청한');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm exec dotenv -e .env.test -- vitest run tests/components/childcare-care-env-ssr.test.ts`
Expected: FAIL — `Failed to resolve import ".../childcare-care-env"`

- [ ] **Step 3: Write implementation**

```tsx
// app/(public)/childcare/[sigunguCode]/[id]/_components/childcare-care-env.tsx
import type { Childcare } from '@prisma/client';
import { Card } from '@/components/ui/card';
import { SourceCaption } from '@/components/ui/source-caption';
import {
  careEnvTiles, compareWord, rangePos, comparable, fmt1,
  type ChildcareEnvSnapshot, type Dist,
} from '@/lib/childcare-env/tiles';

const NOTES = {
  fill: '정원과 현원의 차이는 실제 입소 가능 인원이 아닙니다.',
  ratio: '교사 1명당 아동 수는 연령 구성에 따라 법정 기준이 달라 보육 품질을 뜻하지 않습니다.',
  wait: '대기 아동에는 여러 어린이집에 함께 신청한 경우가 포함됩니다.',
} as const;

function RangeBar({ v, d, unit }: { v: number; d: Dist; unit: string }) {
  return (
    <div data-range aria-hidden="true" className="mt-1">
      <div className="relative h-[22px]">
        <span className="absolute inset-x-0 top-[9px] h-1 rounded bg-[var(--color-line)]" />
        <span className="absolute top-1 h-3.5 w-0.5 -translate-x-px bg-[var(--color-blue-dark)]" style={{ left: `${rangePos(d.median, d)}%` }} />
        <span className="absolute top-1 h-3.5 w-3.5 -translate-x-[7px] rounded-full border-2 border-[var(--color-card)] bg-[var(--color-blue)]" style={{ left: `${rangePos(v, d)}%` }} />
      </div>
      <div className="flex justify-between text-xs text-[var(--color-muted-on-soft)]">
        <span>{`${fmt1(d.min)}${unit}`}</span><span>{`${fmt1(d.max)}${unit}`}</span>
      </div>
    </div>
  );
}

export function ChildcareCareEnv({ item, snap }: { item: Childcare; snap: ChildcareEnvSnapshot | null }) {
  const tiles = careEnvTiles(item);
  if (tiles.length === 0) return null;
  const type = item.crType;
  const dists = (type && snap?.byType[type]) || {};
  const scope = snap?.label && type ? `${snap.label} ${type}` : null;
  const ns = tiles.map((t) => dists[t.metric]).filter(comparable).map((d) => d.n);
  const groupN = scope && ns.length > 0 ? Math.max(...ns) : null;
  const notes = tiles.map((t) => (t.metric in NOTES ? NOTES[t.metric as keyof typeof NOTES] : null)).filter((n): n is string => !!n);
  const std = item.dataStdDate ? item.dataStdDate.toISOString().slice(0, 10) : null;

  return (
    <Card id="care-env">
      <h2 className="mb-1 text-lg font-bold text-[var(--color-blue-dark)]">
        {groupN ? `보육환경, ${scope} 어린이집과 비교` : '보육환경'}
      </h2>
      {groupN && <p className="mb-4 text-sm text-[var(--color-muted)]">{`${item.name} · 같은 유형 ${groupN}곳과 비교`}</p>}
      <div className={`grid grid-cols-1 gap-3 sm:grid-cols-2 ${groupN ? '' : 'mt-3'}`}>
        {tiles.map((t) => {
          const d = dists[t.metric];
          const ok = scope && comparable(d);
          return (
            <div key={t.metric} className="flex flex-col gap-1.5 rounded-2xl bg-[var(--color-soft)] p-4">
              <p className="text-xs font-bold text-[var(--color-text)]">{t.label}</p>
              <p className="text-xl font-extrabold tabular-nums text-[var(--color-blue-dark)]">
                {`${fmt1(t.value)}${t.unit}`}
                <span className="ml-1.5 text-sm font-semibold text-[var(--color-muted-on-soft)]">{t.detail}</span>
              </p>
              {ok && (
                <>
                  <p className="text-sm tabular-nums text-[var(--color-text)]">
                    {`${scope} ${d.n}곳 중앙값 ${fmt1(d.median)}${t.unit} · ${compareWord(t.value, d.median)}`}
                  </p>
                  <RangeBar v={t.value} d={d} unit={t.unit} />
                </>
              )}
            </div>
          );
        })}
      </div>
      {groupN && (
        <p className="mt-3 text-xs text-[var(--color-muted)]">
          ● 이 어린이집 · ┃ 중앙값 · 막대 양 끝은 같은 유형의 최솟값·최댓값
        </p>
      )}
      {notes.length > 0 && (
        <ul className="mt-3 flex flex-col gap-0.5 rounded-xl bg-[var(--color-soft)] px-4 py-3 text-xs text-[var(--color-muted-on-soft)]">
          {notes.map((n) => <li key={n}>{n}</li>)}
        </ul>
      )}
      <p className="mt-3 text-xs text-[var(--color-muted)]">
        {[std ? `기준일 ${std}` : null, groupN ? '비교: 같은 시군구, 같은 유형, 운영 중인 곳' : null].filter(Boolean).join(' · ')}
      </p>
      <SourceCaption ids={['childcare']} className="mt-1" />
    </Card>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm exec dotenv -e .env.test -- vitest run tests/components/childcare-care-env-ssr.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add "app/(public)/childcare/[sigunguCode]/[id]/_components/childcare-care-env.tsx" tests/components/childcare-care-env-ssr.test.ts
git commit -m "feat(childcare): 보육환경 비교 카드 컴포넌트"
git show --stat HEAD
```

---

### Task 4: 연령별 표 "반당 아동" 열

**Files:**
- Modify: `app/(public)/childcare/[sigunguCode]/[id]/_components/childcare-age-breakdown.tsx`
- Test: `tests/components/childcare-age-breakdown-ssr.test.ts`

**Interfaces:**
- Consumes: Task 1 `perClass`

- [ ] **Step 1: Write the failing test**

```ts
// tests/components/childcare-age-breakdown-ssr.test.ts
import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ChildcareAgeBreakdown } from '@/app/(public)/childcare/[sigunguCode]/[id]/_components/childcare-age-breakdown';
import type { Childcare } from '@prisma/client';

(globalThis as unknown as { React: typeof React }).React = React;

// 운영 실측: 신석(1836) — 연령별 19반 + 유아혼합 2반 = 21반인데 공시 합계는 24반
const sinseok = {
  classCnt00: 2, childCnt00: 6, classCnt01: 6, childCnt01: 30, classCnt02: 4, childCnt02: 24,
  classCnt03: 3, childCnt03: 13, classCnt04: 2, childCnt04: 10, classCnt05: 2, childCnt05: 11,
  classCntM5: 2, childCntM5: 0, classCntTot: 24, childCntTot: 99,
} as unknown as Childcare;
// 운영 실측: 가온(1753) — 만 0세 1반 0명
const gaon = { classCnt00: 1, childCnt00: 0, classCnt02: 2, childCnt02: 6, classCntM2: 1, childCntM2: 3, classCntTot: 4, childCntTot: 9 } as unknown as Childcare;
const html = (i: Childcare) => renderToStaticMarkup(createElement(ChildcareAgeBreakdown, { item: i }));

describe('ChildcareAgeBreakdown 반당 아동', () => {
  it('열 제목과 행별 값', () => {
    const h = html(sinseok);
    expect(h).toContain('반당 아동');
    expect(h).toContain('5.0명'); // 만 1세 30/6
    expect(h).toContain('4.3명'); // 만 3세 13/3
  });
  it('합계 행은 공시 합계(99/24)로 계산한다 — 연령별 합(21반)이 아니다', () => {
    const h = html(sinseok);
    expect(h).toContain('4.1명'); // 99/24 = 4.125
    expect(h).not.toContain('4.7명'); // 99/21
  });
  it('아동 0명 반은 0.0명, 반 없는 연령은 -', () => {
    const h = html(gaon);
    expect(h).toContain('0.0명');
    expect(h).toContain('2.3명'); // 9/4 = 2.25 → 2.3
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm exec dotenv -e .env.test -- vitest run tests/components/childcare-age-breakdown-ssr.test.ts`
Expected: FAIL — `expected ... to contain '반당 아동'`

- [ ] **Step 3: Modify the component**

`childcare-age-breakdown.tsx`에서:

import 추가(기존 import 블록 끝):

```tsx
import { perClass } from '@/lib/childcare-env/tiles';
```

`<thead>` 행의 아동 `<th>` 다음에 추가:

```tsx
              <th className="px-3 py-2 text-right text-[var(--color-muted)]">반당 아동</th>
```

연령(AGES) 행과 혼합(MIXED) 행 각각, 아동 `<td>` 다음에 추가:

```tsx
                  <td className="px-3 py-2 text-right font-mono">{perClass(r.chd, r.cls)}</td>
```

합계 행의 아동 `<td>` 다음에 추가:

```tsx
              <td className="px-3 py-2 text-right font-mono font-bold">{perClass(item.childCntTot, item.classCntTot)}</td>
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm exec dotenv -e .env.test -- vitest run tests/components/childcare-age-breakdown-ssr.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add "app/(public)/childcare/[sigunguCode]/[id]/_components/childcare-age-breakdown.tsx" tests/components/childcare-age-breakdown-ssr.test.ts
git commit -m "feat(childcare): 연령별 현황에 반당 아동 열"
git show --stat HEAD
```

---

### Task 5: 상세 페이지 배선 + 목록 점수

**Files:**
- Modify: `app/(public)/childcare/[sigunguCode]/[id]/page.tsx`
- Modify: `lib/content-score/childcare.ts`
- Modify: `tests/lib/content-score/medical-school.test.ts`
- Modify: `docs/superpowers/specs/2026-10-30-list-content-score-design.md` (§3.4 표)

**Interfaces:**
- Consumes: Task 1 `hasCareEnv`, Task 2 `readChildcareEnvSnapshot`, Task 3 `ChildcareCareEnv`

- [ ] **Step 1: Write the failing test** — `tests/lib/content-score/medical-school.test.ts`의 어린이집 describe를 교체:

```ts
describe('어린이집 점수(최대 15)', () => {
  it('시설 전부 - 이면 시설 0점', () => {
    expect(ownChildcare(cc0 as never, false).facility).toBe(0);
  });
  it('전부 → 15 (보육환경 카드 1 포함)', () => {
    const c = { ...cc0, tel: '02', fax: '02', homepage: 'h', repName: 'r', confirmDate: new Date(), vehicleOp: '운영', services: '일반', status: '정상', roomCount: 3, playgroundCount: 1, cctvCount: 5, staffCount: 4, classCntTot: 3, childCntTot: 40, waitCntTot: 2, emRoleTeacher: 4 };
    expect(sum(ownChildcare(c as never, true)) + sum(weeklyChildcare({ childcare: true, apts: true, subway: true, infra: true }))).toBe(15);
  });
  it('보육환경 카드: 화면 판정과 같다(정상+타일≥1이면 1, 휴지면 0)', () => {
    const c = { ...cc0, status: '정상', capacity: 10, currentCount: 5 };
    expect(ownChildcare(c as never, false).careEnv).toBe(1);
    expect(ownChildcare({ ...c, status: '휴지' } as never, false).careEnv).toBe(0);
    expect(ownChildcare(cc0 as never, false).careEnv).toBe(0);
  });
});
```

그리고 `cc0` 정의에 누락 필드 추가(`capacity: null, currentCount: null, emRoleTeacher: null` — 이미 있는 키는 그대로):

```ts
const cc0 = { address: 'a', tel: null, fax: null, homepage: null, repName: null, confirmDate: null, vehicleOp: null, services: null, status: null, roomCount: null, roomSize: null, playgroundCount: null, cctvCount: null, staffCount: null, classCntTot: null, childCntTot: null, waitCntTot: null, capacity: null, currentCount: null, emRoleTeacher: null };
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm exec dotenv -e .env.test -- vitest run tests/lib/content-score/medical-school.test.ts`
Expected: FAIL — `expected 14 to be 15`, `expected undefined to be 1`

- [ ] **Step 3: Implement**

`lib/content-score/childcare.ts`:

```ts
// 어린이집 상세 내용 점수(최대 15) — 설계 §3.4 + 보육환경 카드(2026-12-02)
import type { Childcare } from '@prisma/client';
import { childcareInfoRows, childcareStaffRows, childcareFacilityRows } from '@/lib/childcare';
import { hasCareEnv } from '@/lib/childcare-env/tiles';
import { type Breakdown, tier, nearbyPoints, filled } from './core';
```

반환 객체의 `wait` 줄 다음에 추가:

```ts
    careEnv: hasCareEnv(c) ? 1 : 0, // 보육환경 카드가 보이는 조건과 같은 판정(childcare-env/tiles)
```

`page.tsx`:

import 추가(`./_components/childcare-staff` import 다음):

```tsx
import { ChildcareCareEnv } from './_components/childcare-care-env';
import { readChildcareEnvSnapshot } from '@/lib/childcare-env/snapshot';
```

두 번째 `Promise.all`의 구조분해와 배열에 스냅샷 추가:

```tsx
  const [apts, infra, nearbyChildren, otherList, subway, careEnvSnap] = await Promise.all([
```

배열 마지막 항목(`cachedNearbySubwayCC` 삼항식) 다음 줄에:

```tsx
    readChildcareEnvSnapshot(item.sigunguCode),
```

본문에서 `<ChildcareFacility item={item} />` 다음 줄에:

```tsx
          <ChildcareCareEnv item={item} snap={careEnvSnap} />
```

`docs/superpowers/specs/2026-10-30-list-content-score-design.md` §3.4: 제목 `(최대 14점)` → `(최대 15점)`, 표의 `| 부가 | 대기 인원 |` 행 다음에:

```
| 부가 | 보육환경 카드 | `hasCareEnv`(정상 + 타일 ≥1) — 2026-12-02 추가 | 정확 | 1 |
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `pnpm exec dotenv -e .env.test -- vitest run tests/lib/content-score tests/lib/childcare-env-tiles.test.ts tests/components/childcare-care-env-ssr.test.ts tests/components/childcare-age-breakdown-ssr.test.ts`
Expected: PASS. 이어서 `pnpm typecheck` → 오류 없음.

- [ ] **Step 5: Commit**

```bash
git add "app/(public)/childcare/[sigunguCode]/[id]/page.tsx" lib/content-score/childcare.ts tests/lib/content-score/medical-school.test.ts docs/superpowers/specs/2026-10-30-list-content-score-design.md
git commit -m "feat(childcare): 상세에 보육환경 카드 배치 + 목록 점수 반영"
git show --stat HEAD
```

---

### Task 6: 전체 검증 + 실데이터 QA

**Files:** 없음(검증만). 발견 결함은 해당 Task 파일에서 고치고 별도 커밋.

- [ ] **Step 1: 전체 게이트**

Run: `pnpm test:unit && pnpm test:integration && pnpm lint && pnpm typecheck && pnpm build`
Expected: 전부 성공. (`test:integration`의 briefing 병렬 집계 flake는 기존 알려진 문제 — 해당 테스트만 실패하면 단독 재실행으로 확인.)

- [ ] **Step 2: 운영 데이터로 분포 값 대조(읽기 전용)**

Task 2 SQL의 `fill` 식만 떼어 마포(11440)에 실행한다. 박스 셸 따옴표 문제를 피하려고 SQL 파일을 `scp` → `docker cp` → `psql -f`로 돌리고, 세션은 `PGOPTIONS="-c default_transaction_read_only=on"`:

```sql
SELECT "crType", count(*) FILTER (WHERE capacity > 0 AND "currentCount" IS NOT NULL) AS n,
  percentile_cont(0.5) WITHIN GROUP (ORDER BY "currentCount"::float8 * 100 / NULLIF(capacity, 0))
    FILTER (WHERE capacity > 0 AND "currentCount" IS NOT NULL) AS med
FROM "Childcare" WHERE status = '정상' AND "sigunguCode" = '11440' GROUP BY 1 ORDER BY 2 DESC;
```

Expected: 국공립 76.8 / 가정 89.5 / 민간 76.9(소수 1자리 반올림) — 시안·spec 값과 일치. 전국 `computeChildcareEnvSnapshots()` 소요 시간은 Step 3의 터널 세션에서 1회 실행해 측정(목표 < 10초, 읽기만 함).

- [ ] **Step 3: 화면 확인 — 읽기 전용 터널 + 로컬 dev**

`feedback_readonly_tunnel_qa` 절차: 터널 `-L 5434:127.0.0.1:5432`, `.env.qa.local`(커밋 금지 패턴)에 `?options=-c%20default_transaction_read_only%3Don`. 운영에는 `fac_cc_` 키가 아직 없으므로, 터널 DB에선 비교 없는 상태(자기 값만)를 확인하고, 비교 있는 상태는 로컬 docker DB에 마포 어린이집 슬라이스를 복사(`\copy`) 후 `pnpm tsx scripts/childcare/refresh-env-snapshot.ts`로 확인한다. 확인 페이지: `/childcare/11440/1836`(신석), `/1754`(강변), `/1753`(가온) — 값이 시안(https://claude.ai/artifact/U97LuCxqad2pRp5BNkBRzW)과 일치, 모바일 폭 400px에서 타일 1열. 끝나면 터널·dev 종료, env 파일 삭제, 로컬 DB 되비우기.

- [ ] **Step 4: 사용자 보고 후 승인 대기** — test·lint·build·QA 결과와 스크린샷을 보고. **머지(=배포)는 사용자 승인 후에만.** 배포 후 할 일(보고서에 명시): `deploy/run-etl.sh` 변경은 박스 git pull 이후 다음 04:00 UTC 잡부터 적용 — 즉시 반영하려면 박스에서 `docker compose ... run --rm etl pnpm tsx scripts/childcare/refresh-env-snapshot.ts` 1회 수동 실행(사용자 승인 필요). ISR 7일이라 기존 캐시 페이지는 재검증 시점에 카드가 붙는다.
