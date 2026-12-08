# 약국 요일별 영업시간 표 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 국립중앙의료원 약국 정보를 주 1회 수집해 `PharmacyNemcHours`에 저장하고, 약국 상세에 요일별 영업시간 표(같은 시간 요일 묶기, 잘못된 값 "확인 필요", 오늘 배지)를 보여 준다.

**Architecture:** 병원 진료시간(`hospital-nemc`)과 같은 구조. 응답 파서(`parseNemcPage`)·매칭(`buildMatcher`)은 그대로 재사용하고, 페이지 호출 함수에 주소 인자만 더한다. 화면 판정은 순수 함수 `pharmacyHoursRows` 하나를 카드와 목록 점수가 같이 쓴다. 표는 서버 렌더, "오늘" 배지만 클라이언트.

**Tech Stack:** Next.js App Router(ISR 7일), Prisma + PostgreSQL, vitest, bash ETL + systemd timer.

**Spec:** `docs/superpowers/specs/2026-12-08-pharmacy-hours-design.md`

## Global Constraints

- 키는 기존 `PUBLIC_DATA_KEY`(환경변수). 코드·테스트·커밋에 키 금지.
- 유효 기준: 0 ≤ 시각 ≤ 2400, 분 < 60, 종료 − 시작 ≥ 60분. 원천값은 그대로 저장하고 화면에서 판정.
- 매칭 1:1만, 두 기관이 한 약국을 잡으면 둘 다 버림. 완주(받은 수 ≥ totalCount > 0)일 때만 못 본 행 삭제.
- 마이그레이션은 새 폴더 하나만 `git add`. 로컬 DB는 `prisma db execute` + `migrate diff`로 확인. `prisma format` 금지(전체 재정렬됨).
- 타이머는 `install-timers.sh` JOBS와 하드코딩 start 목록 둘 다. 운영 설치는 이 타이머만 수동.
- JSX 숫자+단위는 템플릿 문자열 하나, 안내 `text-sm`, 판단 문구 금지.
- 브랜치 `feat/pharmacy-hours`, 커밋마다 `git show --stat HEAD`. 머지·배포·박스 작업은 사용자 승인 후.

## Review Focus

- 원천에 시작만 있고 종료가 없는 요일 → "공개 시간 없음"(잘못된 값 아님). (Task 1 테스트)
- 이웃 요일이 둘 다 "확인 필요" → 묶지 않고 각자 한 줄. (Task 1 테스트)
- 8칸이 전부 비어 있는 행 → 카드 숨김·점수 0. (Task 1·3·4 테스트)
- 수집 중간 실패 → 지우지 않음, exit 1. (Task 2 테스트)
- 첫 서버 렌더에 "오늘" 배지가 없다(hydration 불일치 방지). (Task 3 테스트)

---

## File Structure

| 파일 | 책임 |
|---|---|
| Create `lib/pharmacy/hours.ts` | 순수: 유효 판정, 표 행 만들기 |
| Modify `prisma/schema.prisma` + Create `prisma/migrations/20261208000000_add_pharmacy_nemc_hours/migration.sql` | 새 테이블 |
| Modify `scripts/ingest/hospital-nemc/http.ts` | `fetchNemcPage(pageNo, baseUrl?)` |
| Create `scripts/ingest/pharmacy-nemc/{load,runner}.ts` | 수집·매칭·저장 |
| Modify `deploy/run-etl.sh`, `deploy/systemd/install-timers.sh`, `package.json` | 잡·타이머·스크립트 |
| Modify `lib/data-sources.ts` | 출처 `nemc-pharmacy` |
| Create `app/(public)/medical/pharmacy/[sigunguCode]/[id]/_components/{pharmacy-hours,today-badge}.tsx` | 카드 |
| Modify `lib/pharmacy/index.ts`, 상세 `page.tsx` | 조회·배치 |
| Modify `lib/content-score/pharmacy.ts`, `scripts/ingest/content-score/entities.ts`, `docs/superpowers/specs/2026-10-30-list-content-score-design.md` | 점수 |

---

### Task 1: 순수 표 행 만들기 `lib/pharmacy/hours.ts`

**Files:** Create `lib/pharmacy/hours.ts`; Test `tests/lib/pharmacy-hours.test.ts`

**Interfaces — Produces:**
- `type HoursLike = { openMon: number | null; closeMon: number | null; … openSun; closeSun; openHol; closeHol }` (병원 `NemcHoursValues`와 같은 키)
- `type HoursRow = { label: string; from: number; to: number; kind: 'open' | 'none' | 'bad'; text: string; raw: string | null }` — from/to: 월=0…일=6, 공휴일=7
- `validSpan(open: number | null, close: number | null): boolean`
- `pharmacyHoursRows(h: HoursLike | null): HoursRow[]` — 값 있는 칸이 하나도 없으면 `[]`

- [ ] **Step 1: Write the failing test**

```ts
// tests/lib/pharmacy-hours.test.ts
import { describe, it, expect } from 'vitest';
import { validSpan, pharmacyHoursRows, type HoursLike } from '@/lib/pharmacy/hours';

const D = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun', 'Hol'] as const;
// [open, close] × 월~일·공휴일 8칸 → HoursLike
const H = (cells: ([number | null, number | null] | null)[]): HoursLike =>
  Object.fromEntries(D.flatMap((d, i) => [[`open${d}`, cells[i]?.[0] ?? null], [`close${d}`, cells[i]?.[1] ?? null]])) as HoursLike;
const pick = (rows: ReturnType<typeof pharmacyHoursRows>) => rows.map((r) => [r.label, r.kind, r.text, r.raw]);

describe('validSpan', () => {
  it('0~2400, 분<60, 1시간 이상', () => {
    expect(validSpan(830, 1930)).toBe(true);
    expect(validSpan(0, 2400)).toBe(true);
    expect(validSpan(900, 2900)).toBe(false);  // 24시 초과(운영 실측)
    expect(validSpan(900, 901)).toBe(false);   // 1분(운영 실측)
    expect(validSpan(900, 959)).toBe(false);   // 59분
    expect(validSpan(900, 1000)).toBe(true);   // 정확히 1시간
    expect(validSpan(970, 1900)).toBe(false);  // 분 70
    expect(validSpan(1900, 900)).toBe(false);  // 종료 < 시작
    expect(validSpan(null, 1900)).toBe(false);
  });
});

describe('pharmacyHoursRows — 시안 3곳(강서구 실데이터)', () => {
  it('초록문약국: 월~금 묶음, 토, 일·공휴일 없음', () => {
    const r = pharmacyHoursRows(H([[830, 1930], [830, 1930], [830, 1930], [830, 1930], [830, 1930], [830, 1400], null, null]));
    expect(pick(r)).toEqual([
      ['월~금', 'open', '08:30 – 19:30', null],
      ['토요일', 'open', '08:30 – 14:00', null],
      ['일요일', 'none', '공개 시간 없음', null],
      ['공휴일', 'none', '공개 시간 없음', null],
    ]);
  });
  it('햇살약국: 24시간 표기', () => {
    const r = pharmacyHoursRows(H([[0, 2400], [0, 2400], [0, 2400], [0, 2400], [0, 2400], [900, 1500], null, [0, 2400]]));
    expect(pick(r)).toEqual([
      ['월~금', 'open', '24시간', null],
      ['토요일', 'open', '09:00 – 15:00', null],
      ['일요일', 'none', '공개 시간 없음', null],
      ['공휴일', 'open', '24시간', null],
    ]);
  });
  it('온누리큰사랑약국: 잘못된 목요일은 따로, 같은 시간이어도 떨어진 금요일은 따로, 토·일 이틀 묶음', () => {
    const r = pharmacyHoursRows(H([[900, 1900], [900, 1900], [900, 1900], [900, 2900], [900, 1900], [900, 1600], [900, 1600], null]));
    expect(pick(r)).toEqual([
      ['월~수', 'open', '09:00 – 19:00', null],
      ['목요일', 'bad', '확인 필요', '09:00–29:00'],
      ['금요일', 'open', '09:00 – 19:00', null],
      ['토·일', 'open', '09:00 – 16:00', null],
      ['공휴일', 'none', '공개 시간 없음', null],
    ]);
  });
});

describe('pharmacyHoursRows — 경계', () => {
  it('시작만 있고 종료가 없으면 값 없음(잘못된 값 아님)', () => {
    expect(pharmacyHoursRows(H([[900, null], [900, 1800]]))[0]).toMatchObject({ label: '월요일', kind: 'none' });
  });
  it('이웃한 잘못된 값끼리도 묶지 않는다', () => {
    const r = pharmacyHoursRows(H([[900, 2900], [900, 2900], [900, 1800]]));
    expect(r.slice(0, 2).map((x) => x.label)).toEqual(['월요일', '화요일']);
  });
  it('값 없는 요일끼리는 묶는다', () => {
    const r = pharmacyHoursRows(H([[900, 1800], null, null, null, null, null, null, null]));
    expect(pick(r)).toEqual([
      ['월요일', 'open', '09:00 – 18:00', null],
      ['화~일', 'none', '공개 시간 없음', null],
      ['공휴일', 'none', '공개 시간 없음', null],
    ]);
  });
  it('8칸이 전부 비었거나 행이 없으면 []', () => {
    expect(pharmacyHoursRows(H([]))).toEqual([]);
    expect(pharmacyHoursRows(null)).toEqual([]);
  });
  it('from/to는 월=0 … 일=6, 공휴일=7', () => {
    const r = pharmacyHoursRows(H([[900, 1800], [900, 1800], [900, 1800], [900, 1800], [900, 1800], null, null, [900, 1300]]));
    expect(r.map((x) => [x.from, x.to])).toEqual([[0, 4], [5, 6], [7, 7]]);
  });
});
```

- [ ] **Step 2: Run — FAIL**: `pnpm exec vitest run tests/lib/pharmacy-hours.test.ts` → `Cannot find module '@/lib/pharmacy/hours'`

- [ ] **Step 3: Implement**

```ts
// lib/pharmacy/hours.ts
/**
 * 약국 상세 '요일별 영업시간' 표 — 순수 판정(카드·목록 점수 공유). 설계: docs/superpowers/specs/2026-12-08-pharmacy-hours-design.md
 * 원천(국립중앙의료원)값은 그대로 저장돼 있고, 유효성은 여기서만 판정한다.
 */
export type HoursLike = {
  openMon: number | null; closeMon: number | null; openTue: number | null; closeTue: number | null;
  openWed: number | null; closeWed: number | null; openThu: number | null; closeThu: number | null;
  openFri: number | null; closeFri: number | null; openSat: number | null; closeSat: number | null;
  openSun: number | null; closeSun: number | null; openHol: number | null; closeHol: number | null;
};
export type HoursRow = { label: string; from: number; to: number; kind: 'open' | 'none' | 'bad'; text: string; raw: string | null };

const KEYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun', 'Hol'] as const;
const FULL = ['월요일', '화요일', '수요일', '목요일', '금요일', '토요일', '일요일', '공휴일'];
const SHORT = ['월', '화', '수', '목', '금', '토', '일'];
const MIN_SPAN = 60; // 분. 운영 실측 09:00–09:01 같은 값을 거른다

const hm = (v: number) => { const s = String(v).padStart(4, '0'); return `${s.slice(0, 2)}:${s.slice(2)}`; };
const okClock = (v: number) => Number.isInteger(v) && v >= 0 && v <= 2400 && v % 100 < 60;
const minutes = (v: number) => Math.floor(v / 100) * 60 + (v % 100);

export function validSpan(open: number | null, close: number | null): boolean {
  if (open == null || close == null || !okClock(open) || !okClock(close)) return false;
  return minutes(close) - minutes(open) >= MIN_SPAN;
}

type Cell = { kind: HoursRow['kind']; open: number | null; close: number | null };
function cell(h: HoursLike, i: number): Cell {
  const open = h[`open${KEYS[i]}`], close = h[`close${KEYS[i]}`];
  if (open == null || close == null) return { kind: 'none', open, close };
  return { kind: validSpan(open, close) ? 'open' : 'bad', open, close };
}
function toRow(c: Cell, from: number, to: number, label: string): HoursRow {
  if (c.kind === 'none') return { label, from, to, kind: 'none', text: '공개 시간 없음', raw: null };
  if (c.kind === 'bad') return { label, from, to, kind: 'bad', text: '확인 필요', raw: `${hm(c.open!)}–${hm(c.close!)}` };
  const text = c.open === 0 && c.close === 2400 ? '24시간' : `${hm(c.open!)} – ${hm(c.close!)}`;
  return { label, from, to, kind: 'open', text, raw: null };
}
const same = (a: Cell, b: Cell) =>
  a.kind === b.kind && (a.kind === 'none' || (a.kind === 'open' && a.open === b.open && a.close === b.close));
const labelOf = (from: number, to: number) =>
  from === to ? FULL[from] : `${SHORT[from]}${to - from === 1 ? '·' : '~'}${SHORT[to]}`;

export function pharmacyHoursRows(h: HoursLike | null): HoursRow[] {
  if (!h) return [];
  const cells = KEYS.map((_, i) => cell(h, i));
  if (cells.every((c) => c.kind === 'none')) return [];
  const rows: HoursRow[] = [];
  let from = 0;
  for (let d = 1; d <= 7; d++) {
    if (d < 7 && same(cells[d], cells[from])) continue;
    rows.push(toRow(cells[from], from, d - 1, labelOf(from, d - 1)));
    from = d;
  }
  rows.push(toRow(cells[7], 7, 7, FULL[7]));
  return rows;
}
```

- [ ] **Step 4: Run — PASS** (same command).

- [ ] **Step 5: Commit**

```bash
git add lib/pharmacy/hours.ts tests/lib/pharmacy-hours.test.ts
git commit -m "feat(pharmacy): 요일별 영업시간 표 행 만들기 순수 모듈"
git show --stat HEAD
```

---

### Task 2: 테이블 + 수집 잡 + 출처

**Files:**
- Modify `prisma/schema.prisma`, Create `prisma/migrations/20261208000000_add_pharmacy_nemc_hours/migration.sql`
- Modify `scripts/ingest/hospital-nemc/http.ts`
- Create `scripts/ingest/pharmacy-nemc/load.ts`, `scripts/ingest/pharmacy-nemc/runner.ts`
- Modify `deploy/run-etl.sh`, `deploy/systemd/install-timers.sh`, `package.json`, `lib/data-sources.ts`
- Test `tests/integration/pharmacy-nemc-load.test.ts`, `tests/ops/pharmacy-nemc-wiring.test.ts`, `tests/lib/data-sources.test.ts`(추가)

**Interfaces:**
- Consumes: `parseNemcPage`, `NemcHospital`(lib/hospital/nemc), `buildMatcher`(lib/hospital/nemc-match)
- Produces: Prisma `PharmacyNemcHours`(`pharmacyId` PK) + `Pharmacy.nemcHours`; `fetchNemcPage(pageNo, baseUrl = HOSPITAL_URL)`; `PHARMACY_NEMC_URL`; `loadPharmacyHours(items, { complete, fetchedAt })`; `runPharmacyCollect(fetchPage?)` → `{ complete, pages, result }`; 데이터 출처 id `'nemc-pharmacy'`

- [ ] **Step 1: 스키마 + 마이그레이션** (`prisma format` 쓰지 말 것)

`prisma/schema.prisma` — `model Pharmacy`의 `updatedAt DateTime @updatedAt` 줄 다음에 `  nemcHours PharmacyNemcHours?`, 그리고 `model Pharmacy { … }` 블록 바로 뒤에:

```prisma
/// 국립중앙의료원 전국 약국 정보 — 요일별 영업시간(원천값 그대로, 유효성은 lib/pharmacy/hours). 수집: scripts/ingest/pharmacy-nemc
model PharmacyNemcHours {
  pharmacyId BigInt   @id
  pharmacy   Pharmacy @relation(fields: [pharmacyId], references: [id], onDelete: Cascade)
  hpid       String   @db.VarChar(20)
  openMon  Int?
  closeMon Int?
  openTue  Int?
  closeTue Int?
  openWed  Int?
  closeWed Int?
  openThu  Int?
  closeThu Int?
  openFri  Int?
  closeFri Int?
  openSat  Int?
  closeSat Int?
  openSun  Int?
  closeSun Int?
  openHol  Int?
  closeHol Int?
  note      String?  @db.VarChar(300)
  fetchedAt DateTime
}
```

```sql
-- prisma/migrations/20261208000000_add_pharmacy_nemc_hours/migration.sql
-- CreateTable
CREATE TABLE "PharmacyNemcHours" (
    "pharmacyId" BIGINT NOT NULL,
    "hpid" VARCHAR(20) NOT NULL,
    "openMon" INTEGER, "closeMon" INTEGER, "openTue" INTEGER, "closeTue" INTEGER,
    "openWed" INTEGER, "closeWed" INTEGER, "openThu" INTEGER, "closeThu" INTEGER,
    "openFri" INTEGER, "closeFri" INTEGER, "openSat" INTEGER, "closeSat" INTEGER,
    "openSun" INTEGER, "closeSun" INTEGER, "openHol" INTEGER, "closeHol" INTEGER,
    "note" VARCHAR(300),
    "fetchedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PharmacyNemcHours_pkey" PRIMARY KEY ("pharmacyId")
);

-- AddForeignKey
ALTER TABLE "PharmacyNemcHours" ADD CONSTRAINT "PharmacyNemcHours_pharmacyId_fkey" FOREIGN KEY ("pharmacyId") REFERENCES "Pharmacy"("id") ON DELETE CASCADE ON UPDATE CASCADE;
```

```bash
pnpm exec prisma validate && pnpm exec prisma generate
pnpm exec dotenv -e .env.test -- prisma db execute --file prisma/migrations/20261208000000_add_pharmacy_nemc_hours/migration.sql --schema prisma/schema.prisma
pnpm exec dotenv -e .env.test -- prisma migrate diff --from-url "$(grep -E '^DATABASE_URL' .env.test | sed -E 's/^DATABASE_URL="(.*)"$/\1/')" --to-schema-datamodel prisma/schema.prisma --script | grep -i "PharmacyNemcHours" || echo "SCHEMA_MATCH"
```
Expected: `SCHEMA_MATCH`, `git diff --stat prisma/schema.prisma` 약 25줄 추가만.

- [ ] **Step 2: Write the failing integration test**

```ts
// tests/integration/pharmacy-nemc-load.test.ts
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { prisma } from '@/lib/db';
import { loadPharmacyHours } from '@/scripts/ingest/pharmacy-nemc/load';
import { runPharmacyCollect } from '@/scripts/ingest/pharmacy-nemc/runner';
import type { NemcHospital } from '@/lib/hospital/nemc';

const PFX = 'UT-PNEMC-';
const hours = (o: Record<string, number>) => ({
  openMon: null, closeMon: null, openTue: null, closeTue: null, openWed: null, closeWed: null,
  openThu: null, closeThu: null, openFri: null, closeFri: null, openSat: null, closeSat: null,
  openSun: null, closeSun: null, openHol: null, closeHol: null, ...o,
});
const n = (name: string, addr: string, h: Record<string, number> = { openMon: 900, closeMon: 1800 }, hpid = `C-${name}`): NemcHospital =>
  ({ hpid, name, addr, tel: '', note: '24시간 영업 / 연중무휴', hours: hours(h) });
let a: bigint; let b: bigint;

beforeAll(async () => {
  await prisma.pharmacy.deleteMany({ where: { sourceId: { startsWith: PFX } } });
  a = (await prisma.pharmacy.create({ data: { sourceId: `${PFX}A`, name: 'UT가나약국', address: 'UT도 UT시 가나로 1, 1층 (UT동)' } })).id;
  b = (await prisma.pharmacy.create({ data: { sourceId: `${PFX}B`, name: 'UT다라약국', address: 'UT도 UT시 다라로 2' } })).id;
});
afterAll(async () => {
  await prisma.pharmacy.deleteMany({ where: { sourceId: { startsWith: PFX } } });
});

describe('loadPharmacyHours', () => {
  it('매칭된 약국만 원천값 그대로 저장(잘못된 값 포함)', async () => {
    const r = await loadPharmacyHours(
      [n('UT가나약국', 'UT도 UT시 가나로 1 (UT동)', { openMon: 900, closeMon: 1900, openThu: 900, closeThu: 2900 }), n('UT없는약국', 'UT도 UT시 없는로 9')],
      { complete: false, fetchedAt: new Date() },
    );
    expect(r).toMatchObject({ received: 2, matched: 1, unmatched: 1, upserted: 1, deleted: 0 });
    expect(await prisma.pharmacyNemcHours.findUnique({ where: { pharmacyId: a } })).toMatchObject({
      openMon: 900, closeMon: 1900, openThu: 900, closeThu: 2900, note: '24시간 영업 / 연중무휴',
    });
  });
  it('두 기관이 한 약국을 잡으면 둘 다 버린다', async () => {
    const r = await loadPharmacyHours(
      [n('UT다라약국', 'UT도 UT시 다라로 2', { openMon: 900, closeMon: 1800 }, 'C-1'), n('UT다라약국', 'UT도 UT시 다라로 2', { openMon: 1000, closeMon: 1900 }, 'C-2')],
      { complete: false, fetchedAt: new Date() },
    );
    expect(r).toMatchObject({ matched: 0, duplicate: 1 });
    expect(await prisma.pharmacyNemcHours.findUnique({ where: { pharmacyId: b } })).toBeNull();
  });
  it('완주면 이번에 못 본 행을 지운다', async () => {
    const r = await loadPharmacyHours([n('UT다라약국', 'UT도 UT시 다라로 2')], { complete: true, fetchedAt: new Date() });
    expect(r.deleted).toBeGreaterThanOrEqual(1);
    expect(await prisma.pharmacyNemcHours.findUnique({ where: { pharmacyId: a } })).toBeNull();
    expect(await prisma.pharmacyNemcHours.findUnique({ where: { pharmacyId: b } })).not.toBeNull();
  });
});

describe('runPharmacyCollect', () => {
  const item = (name: string, addr: string) =>
    `<item><hpid>C-${name}</hpid><dutyName>${name}</dutyName><dutyAddr>${addr}</dutyAddr><dutyTime1s>0900</dutyTime1s><dutyTime1c>1800</dutyTime1c></item>`;
  const xml = (items: string, total: number) =>
    `<response><header><resultCode>00</resultCode></header><body><items>${items}</items><totalCount>${total}</totalCount></body></response>`;

  it('totalCount까지 받으면 완주', async () => {
    const r = await runPharmacyCollect(async () => xml(item('UT가나약국', 'UT도 UT시 가나로 1'), 1));
    expect(r).toMatchObject({ complete: true, pages: 1 });
    expect(r.result.matched).toBe(1);
  });
  it('중간 페이지 실패면 완주 아님 → 지우지 않음', async () => {
    const before = await prisma.pharmacyNemcHours.count({ where: { pharmacyId: { in: [a, b] } } });
    const r = await runPharmacyCollect(async (p) => { if (p === 2) throw new Error('down'); return xml(item('UT가나약국', 'UT도 UT시 가나로 1'), 2); });
    expect(r.complete).toBe(false);
    expect(r.result.deleted).toBe(0);
    expect(await prisma.pharmacyNemcHours.count({ where: { pharmacyId: { in: [a, b] } } })).toBe(before);
  });
  it('0건이면 오류', async () => {
    await expect(runPharmacyCollect(async () => xml('', 0))).rejects.toThrow('0건');
  });
});
```

Run: `pnpm exec dotenv -e .env.test -- vitest run tests/integration/pharmacy-nemc-load.test.ts --no-file-parallelism` → FAIL (module missing).

- [ ] **Step 3: Implement**

`scripts/ingest/hospital-nemc/http.ts` — 주소를 인자로(기본값 = 기존 병원 주소, 병원 동작 그대로):

```ts
export const HOSPITAL_NEMC_URL = 'https://apis.data.go.kr/B552657/HsptlAsembySearchService/getHsptlMdcncListInfoInqire';
export const PHARMACY_NEMC_URL = 'https://apis.data.go.kr/B552657/ErmctInsttInfoInqireService/getParmacyListInfoInqire';
…
export async function fetchNemcPage(pageNo: number, baseUrl: string = HOSPITAL_NEMC_URL): Promise<string> {
  …
  const url = new URL(baseUrl);
```
(`const BASE_URL = …` 줄은 `HOSPITAL_NEMC_URL`로 바꾸고, 로그 메시지는 그대로 둔다.)

```ts
// scripts/ingest/pharmacy-nemc/load.ts
import { prisma } from '@/lib/db';
import { buildMatcher } from '@/lib/hospital/nemc-match';
import type { NemcHospital } from '@/lib/hospital/nemc';

export interface LoadResult { received: number; matched: number; unmatched: number; duplicate: number; upserted: number; deleted: number }

/** 매칭된 약국만 upsert(원천값 그대로). complete일 때만 이번 실행에서 못 본 행을 지운다(폐업·매칭 해제). */
export async function loadPharmacyHours(items: NemcHospital[], opts: { complete: boolean; fetchedAt: Date }): Promise<LoadResult> {
  const ours = await prisma.pharmacy.findMany({ select: { id: true, name: true, address: true, tel: true } });
  const match = buildMatcher(ours);
  const seen = new Map<bigint, NemcHospital>();
  const collided = new Set<bigint>();
  let unmatched = 0;
  for (const it of items) {
    const id = match(it);
    if (id == null) unmatched++;
    else if (seen.has(id)) collided.add(id);
    else seen.set(id, it);
  }
  // 두 기관이 같은 약국에 붙으면 어느 쪽이 맞는지 모른다 — 둘 다 버린다.
  for (const id of collided) seen.delete(id);
  const rows = [...seen.entries()];
  for (let i = 0; i < rows.length; i += 500) {
    await prisma.$transaction(rows.slice(i, i + 500).map(([pharmacyId, it]) => {
      const data = { hpid: it.hpid.slice(0, 20), ...it.hours, note: it.note, fetchedAt: opts.fetchedAt };
      return prisma.pharmacyNemcHours.upsert({ where: { pharmacyId }, create: { pharmacyId, ...data }, update: data });
    }));
  }
  let deleted = 0;
  if (opts.complete) {
    deleted = (await prisma.pharmacyNemcHours.deleteMany({ where: { fetchedAt: { lt: opts.fetchedAt } } })).count;
  }
  return { received: items.length, matched: rows.length, unmatched, duplicate: collided.size, upserted: rows.length, deleted };
}
```

```ts
// scripts/ingest/pharmacy-nemc/runner.ts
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
  const result = await loadPharmacyHours(items, { complete, fetchedAt });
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
```

Run integration test → PASS. Also run `tests/integration/hospital-nemc-load.test.ts` → still PASS (주소 기본값).

- [ ] **Step 4: 잡·타이머·출처 — test first**

```ts
// tests/ops/pharmacy-nemc-wiring.test.ts
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const etl = readFileSync('deploy/run-etl.sh', 'utf8');
const timers = readFileSync('deploy/systemd/install-timers.sh', 'utf8');
const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as { scripts: Record<string, string> };

describe('pharmacy-nemc ETL 배선', () => {
  it('잡이 수집기를 부른다', () => expect(etl).toMatch(/pharmacy-nemc\)\s+\$DC pnpm tsx scripts\/ingest\/pharmacy-nemc\/runner\.ts/));
  it('타이머 토 21:00 UTC, 설치 직후 start 목록에도', () => {
    expect(timers).toContain('pharmacy-nemc|Sat *-*-* 21:00:00');
    expect(timers.split('\n').find((l) => l.startsWith('sudo systemctl start'))!).toContain('imjang-etl@pharmacy-nemc.timer');
  });
  it('수동 실행 스크립트', () => expect(pkg.scripts['ingest:pharmacy-nemc']).toContain('scripts/ingest/pharmacy-nemc/runner.ts'));
});
```

`tests/lib/data-sources.test.ts` 끝에 추가:

```ts
describe('국립중앙의료원 약국 출처', () => {
  it('약국 영업시간 출처가 레지스트리에 있다', () => {
    expect(DATA_SOURCES['nemc-pharmacy' as DataSourceId]).toMatchObject({ provider: '국립중앙의료원', category: '의료' });
  });
});
```

Run → FAIL. 그다음:
- `deploy/run-etl.sh` — `hospital-nemc)` 줄 다음에 `  pharmacy-nemc)     $DC pnpm tsx scripts/ingest/pharmacy-nemc/runner.ts ;;  # 주 1회 전국 약국 영업시간`
- `deploy/systemd/install-timers.sh` — JOBS의 `hospital-nemc|Sat *-*-* 19:00:00` 다음 줄에 `pharmacy-nemc|Sat *-*-* 21:00:00`, `sudo systemctl start …` 줄 끝에 ` imjang-etl@pharmacy-nemc.timer`
- `package.json` scripts — `ingest:hospital-nemc` 다음에 `"ingest:pharmacy-nemc": "dotenv -e .env.local -- tsx scripts/ingest/pharmacy-nemc/runner.ts"` (병원 항목과 같은 형식으로)
- `lib/data-sources.ts` — `DataSourceId`에 `| 'nemc-pharmacy'`(`'nemc'` 다음), 항목:

```ts
  'nemc-pharmacy': {
    id: 'nemc-pharmacy',
    provider: '국립중앙의료원',
    dataset: '전국 약국 정보 조회 서비스',
    url: 'https://www.data.go.kr/data/15000576/openapi.do',
    category: '의료',
  },
```

Run ops·data-sources tests + `bash -n deploy/run-etl.sh` → PASS.

- [ ] **Step 5: Commit** (마이그레이션은 새 폴더만)

```bash
git add prisma/schema.prisma prisma/migrations/20261208000000_add_pharmacy_nemc_hours scripts/ingest/hospital-nemc/http.ts scripts/ingest/pharmacy-nemc deploy/run-etl.sh deploy/systemd/install-timers.sh package.json lib/data-sources.ts tests/integration/pharmacy-nemc-load.test.ts tests/ops/pharmacy-nemc-wiring.test.ts tests/lib/data-sources.test.ts
git commit -m "feat(pharmacy): 국립중앙의료원 약국 영업시간 수집 잡 + PharmacyNemcHours"
git show --stat HEAD
```

---

### Task 3: 카드 + 상세 배치

**Files:** Create `app/(public)/medical/pharmacy/[sigunguCode]/[id]/_components/pharmacy-hours.tsx`, `today-badge.tsx`; Modify `lib/pharmacy/index.ts`, 상세 `page.tsx`; Test `tests/components/pharmacy-hours-ssr.test.ts`

**Interfaces:** Consumes Task 1 `pharmacyHoursRows`, `HoursLike`. Produces `PharmacyHours({ name, address, hours: (HoursLike & { note: string | null }) | null })`, `TodayBadge({ from, to })`, `getPharmacyHours(id: bigint)`.

- [ ] **Step 1: Write the failing test**

```ts
// tests/components/pharmacy-hours-ssr.test.ts
import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PharmacyHours } from '@/app/(public)/medical/pharmacy/[sigunguCode]/[id]/_components/pharmacy-hours';

(globalThis as unknown as { React: typeof React }).React = React;

const D = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun', 'Hol'] as const;
const H = (cells: ([number, number] | null)[], note: string | null = null) => ({
  ...Object.fromEntries(D.flatMap((d, i) => [[`open${d}`, cells[i]?.[0] ?? null], [`close${d}`, cells[i]?.[1] ?? null]])),
  note,
}) as never;
const html = (hours: unknown, name = '햇살약국') =>
  renderToStaticMarkup(createElement(PharmacyHours, { name, address: '서울특별시 강서구 곰달래로 223, 화곡동상가 104호 (화곡동)', hours: hours as never }));

describe('PharmacyHours SSR', () => {
  it('햇살약국 — 묶음·24시간·약국 안내·출처', () => {
    const h = html(H([[0, 2400], [0, 2400], [0, 2400], [0, 2400], [0, 2400], [900, 1500], null, [0, 2400]], '24시간 영업 / 연중무휴'));
    expect(h).toContain('요일별 영업시간');
    expect(h).toContain('햇살약국 · 서울특별시 강서구 곰달래로 223');
    expect(h).toContain('월~금');
    expect(h).toContain('24시간');
    expect(h).toContain('09:00 – 15:00');
    expect(h).toContain('공개 시간 없음');
    expect(h).toContain('약국 안내');
    expect(h).toContain('24시간 영업 / 연중무휴');
    expect(h).toContain('국립중앙의료원');
    expect(h).toMatch(/<th scope="row"[^>]*>/);
  });
  it('온누리큰사랑약국 — 잘못된 목요일은 확인 필요 + 공개값', () => {
    const h = html(H([[900, 1900], [900, 1900], [900, 1900], [900, 2900], [900, 1900], [900, 1600], [900, 1600], null]), '온누리큰사랑약국');
    expect(h).toContain('확인 필요');
    expect(h).toContain('공개값 09:00–29:00');
    expect(h).toContain('토·일');
  });
  it('첫 렌더에 오늘 배지 없음, 안내 text-sm, 판단 문구 없음', () => {
    const h = html(H([[830, 1930], [830, 1930], [830, 1930], [830, 1930], [830, 1930], [830, 1400], null, null]), '초록문약국');
    expect(h).not.toContain('오늘');
    expect(h).toMatch(/<p class="[^"]*text-sm[^"]*">공개된 시간표 기준입니다/);
    for (const w of ['좋', '우수', '추천']) expect(h).not.toContain(w);
  });
  it('행이 없거나 8칸이 비면 빈 출력', () => {
    expect(html(null)).toBe('');
    expect(html(H([]))).toBe('');
  });
});
```

Run: `pnpm exec vitest run tests/components/pharmacy-hours-ssr.test.ts` → FAIL (module missing).

- [ ] **Step 2: Implement**

```tsx
// app/(public)/medical/pharmacy/[sigunguCode]/[id]/_components/today-badge.tsx
'use client';
import { useEffect, useState } from 'react';

/** 오늘 요일이 [from, to] 안이면 '오늘' 배지. ISR 캐시 때문에 서버가 아니라 브라우저에서 정한다(첫 렌더는 항상 없음). from/to: 월=0…일=6, 공휴일=7. */
export function TodayBadge({ from, to }: { from: number; to: number }) {
  const [today, setToday] = useState(false);
  useEffect(() => {
    const d = (new Date().getDay() + 6) % 7;
    setToday(from <= 6 && d >= from && d <= to);
  }, [from, to]);
  if (!today) return null;
  return <span data-today className="ml-2 rounded-full bg-[var(--color-blue)] px-2 py-px align-[1px] text-xs font-extrabold text-white">오늘</span>;
}
```

```tsx
// app/(public)/medical/pharmacy/[sigunguCode]/[id]/_components/pharmacy-hours.tsx
import { Card } from '@/components/ui/card';
import { SourceCaption } from '@/components/ui/source-caption';
import { pharmacyHoursRows, type HoursLike } from '@/lib/pharmacy/hours';
import { TodayBadge } from './today-badge';

interface Props { name: string; address: string; hours: (HoursLike & { note: string | null }) | null }

export function PharmacyHours({ name, address, hours }: Props) {
  const rows = pharmacyHoursRows(hours);
  if (rows.length === 0) return null;
  const addr = address.split(',')[0].trim();
  return (
    <Card id="hours">
      <h2 className="mb-1 text-lg font-bold text-[var(--color-blue-dark)]">요일별 영업시간</h2>
      <p className="mb-4 text-sm text-[var(--color-muted)]">{`${name} · ${addr}`}</p>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse tabular-nums">
          <tbody>
            {rows.map((r) => (
              <tr key={r.label} className="border-b border-[var(--color-line)] [&:has([data-today])]:bg-[var(--color-soft)]">
                <th scope="row" className="w-28 px-3 py-2 text-left text-sm font-bold text-[var(--color-text)]">
                  {r.label}
                  <TodayBadge from={r.from} to={r.to} />
                </th>
                <td className={`px-3 py-2 text-sm ${r.kind === 'none' ? 'text-[var(--color-muted)]' : r.kind === 'bad' ? 'text-[var(--color-warn,#9a5b00)]' : 'font-semibold text-[var(--color-blue-dark)]'}`}>
                  {r.text}
                  {r.raw && <span className="block text-xs text-[var(--color-muted)]">{`공개값 ${r.raw}`}</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {hours?.note && (
        <p className="mt-3 rounded-xl bg-[var(--color-soft)] px-4 py-2.5 text-sm text-[var(--color-text)]">
          <span className="mr-1.5 font-bold">약국 안내</span>
          {hours.note}
        </p>
      )}
      <p className="mt-3 rounded-xl bg-[var(--color-soft)] px-4 py-3 text-sm text-[var(--color-muted-on-soft)]">공개된 시간표 기준입니다. 공휴일·명절에는 달라질 수 있으니 방문 전 전화로 확인하세요.</p>
      <SourceCaption ids={['nemc-pharmacy']} className="mt-3" />
    </Card>
  );
}
```

`lib/pharmacy/index.ts` 끝에:

```ts
/** 약국 상세 영업시간(국립중앙의료원). 없으면 null. */
export async function getPharmacyHours(id: bigint) {
  return prisma.pharmacyNemcHours.findUnique({ where: { pharmacyId: id } });
}
```

상세 `page.tsx`:
- import `getPharmacyHours`(기존 `@/lib/pharmacy` import 줄에 추가), `import { PharmacyHours } from './_components/pharmacy-hours';`
- `const [apts, infra, otherList, subway, dong, sundayClinics] = await Promise.all([` → 끝에 `, hours` 추가, 배열 끝에 `getPharmacyHours(pharmacy.id),`
- `<SourceCaption ids={['hira']} />`(PharmacyInfo 다음) 다음 줄에 `<PharmacyHours name={pharmacy.name} address={pharmacy.address} hours={hours} />`

- [ ] **Step 3: Run — PASS** + `pnpm typecheck`.

- [ ] **Step 4: Commit**

```bash
git add "app/(public)/medical/pharmacy/[sigunguCode]/[id]/_components/pharmacy-hours.tsx" "app/(public)/medical/pharmacy/[sigunguCode]/[id]/_components/today-badge.tsx" "app/(public)/medical/pharmacy/[sigunguCode]/[id]/page.tsx" lib/pharmacy/index.ts tests/components/pharmacy-hours-ssr.test.ts
git commit -m "feat(pharmacy): 상세에 요일별 영업시간 카드"
git show --stat HEAD
```

---

### Task 4: 목록 점수

**Files:** Modify `lib/content-score/pharmacy.ts`, `scripts/ingest/content-score/entities.ts`, `tests/lib/content-score/medical-school.test.ts`, `docs/superpowers/specs/2026-10-30-list-content-score-design.md`

- [ ] **Step 1: Failing test** — `medical-school.test.ts` 약국: describe `약국 점수(최대 9)` → `약국 점수(최대 10)`, 37행의 `p`에 `hasHours: true`를 넣고 기대값 9 → 10, 40행 객체 리터럴에 `hasHours: false` 추가. 그리고 같은 describe에 추가:

```ts
  it('영업시간 카드가 보이면 +1', () => {
    const base = { typeName: '약국', openedAt: null, tel: null, zipcode: null, sido: null, sigungu: null, eupmyeondong: null, hasLocation: false };
    expect(ownPharmacy({ ...base, hasHours: true }, 2026).hours).toBe(1);
    expect(ownPharmacy({ ...base, hasHours: false }, 2026).hours).toBe(0);
  });
```

Run `pnpm exec vitest run tests/lib/content-score/medical-school.test.ts` → FAIL.

- [ ] **Step 2: Implement**

`lib/content-score/pharmacy.ts`: 첫 줄 주석 `(최대 9)` → `(최대 10)`, `PharmacyScoreInput`에 `hasHours: boolean;`, `ownPharmacy` 반환에 `hours: p.hasHours ? 1 : 0,`.

`scripts/ingest/content-score/entities.ts` pharmacy:
- import `import { pharmacyHoursRows } from '@/lib/pharmacy/hours';`
- `findMany`에 `include: { nemcHours: true }`
- `ownPharmacy({ ...p, hasLocation: !!c }, nowYear())` → `ownPharmacy({ ...p, hasLocation: !!c, hasHours: pharmacyHoursRows(p.nemcHours).length > 0 }, nowYear())`

설계 문서 §3.3: 제목 `(최대 9점)` → `(최대 10점)`, 표에 `| 부가 | 요일별 영업시간 | pharmacyHoursRows 행 ≥ 1 (국립중앙의료원, 주간 수집) — 2026-12-08 추가 | 정확 | 1 |`, 95행 "약국 테이블에는 영업시간 컬럼이 없음" 문장 뒤에 "(2026-12-08 PharmacyNemcHours로 보강)" 추가.

- [ ] **Step 3: Run** content-score tests + `pnpm typecheck` + `pnpm lint` → PASS.

- [ ] **Step 4: Commit**

```bash
git add lib/content-score/pharmacy.ts scripts/ingest/content-score/entities.ts tests/lib/content-score/medical-school.test.ts docs/superpowers/specs/2026-10-30-list-content-score-design.md
git commit -m "feat(pharmacy): 영업시간 카드 목록 점수 반영"
git show --stat HEAD
```

---

### Task 5: 전체 검증 + 실데이터 QA

- [ ] **Step 1: 게이트** — `pnpm test:unit && pnpm test:integration && pnpm lint && pnpm typecheck && pnpm build`. 바뀐 문구를 검사하는 e2e가 있는지 `grep -rn "영업시간" tests/e2e`.
- [ ] **Step 2: 실데이터 QA(로컬)** — 박스에서 `PUBLIC_DATA_KEY`로 전국 6페이지를 받아(키 출력 금지) 스크래치패드로 가져오고, 운영 읽기 전용으로 강서구 약국(`sigunguCode='110003'`) 행을 로컬 DB에 복사한다. `runPharmacyCollect`에 파일을 돌려주는 fetchPage를 넣어 로컬에 적재 → `next dev`로 초록문(21308)·햇살(24339)·온누리큰사랑(16150) 상세가 시안과 같은지 확인. 끝나면 넣은 행·터널·접속정보 파일 삭제.
- [ ] **Step 3: 새 리뷰어 리뷰 → 지적 반영(TDD) → 보고.** 머지·배포는 승인 후. 배포 후 할 일(승인 후): `pharmacy-nemc` 타이머만 수동 설치 → `run-etl.sh pharmacy-nemc` 1회(매칭률·시간 확인).
