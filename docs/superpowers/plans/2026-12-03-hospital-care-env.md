# 병원 진료시간·개설 연차·드문 장비 비교 카드 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 병원 상세에 주간 진료시간(막대 4줄 + 토·일·야간 칩), 개설 연차, 같은 그룹에서 드문 장비를 같은 시군구·같은 종별(의원은 이름의 진료과까지) 그룹과 비교하는 카드를 추가한다.

**Architecture:** 매일 content-score-daily 잡 앞단에서 심평원 시군구 코드별(`fac_hp_<Hospital.sigunguCode>`) 스냅샷을 계산한다(진료시간은 `effectiveHoursJoin`과 같은 규칙). 상세는 PK 1회 조회 + 순수 함수 `hospitalEnvBlocks`, 목록 점수(weekly)도 같은 함수를 쓰고 스냅샷은 시군구 코드별 1회만 읽는다.

**Tech Stack:** Next.js App Router(ISR 7일), Prisma + PostgreSQL, vitest.

**Spec:** `docs/superpowers/specs/2026-12-03-hospital-care-env-design.md`

## Global Constraints

- 렌더 경로 추가 DB 작업은 `dashboardSnapshot.findUnique` 1회.
- 진료시간 출처 규칙은 `lib/hospital/hours.ts`(`hiraHasHours` → 심평원, 아니면 국립중앙의료원)와 같아야 한다. 야간 = 월~금 종료 > 2000(정각 제외).
- 스냅샷 키 `fac_hp_` + Hospital.sigunguCode, 정밀도 4자리, 개설은 **연도** 분포 저장.
- 그룹 키 `${typeName}|${의원이면 primaryDept ?? '' , 아니면 ''}`. 하한: 진료시간·연차 n ≥ 3, 장비 n ≥ 5, 드문 장비 비율 ≤ 0.2, 최대 3.
- 판단 문구 금지. 비교어: 진료시간 "중앙값보다 김/짧음", 연차 "중앙값보다 오래됨/최근", 공통 "중앙값과 비슷"(±3%).
- JSX 숫자+단위 템플릿 문자열 하나로. 안내 문장 `text-sm`.
- 브랜치 `feat/amenity-analysis`, 커밋마다 `git show --stat HEAD`. 머지·배포 금지.

## Review Focus

- 심평원 행은 있으나 시간이 전부 null → 국립중앙의료원 시간으로 대체(화면 탭과 같은 값). (Task 1 테스트)
- 종료 ≤ 시작, 2400 초과 같은 잘못된 요일 시각 → 그 요일 제외. (Task 1 테스트)
- 평일 20:00 정각 종료 → 야간 아님. (Task 1 테스트)
- 개설일이 미래(데이터 오류) → 연차 블록 없음. (Task 1 테스트)
- 스냅샷 값 일부 누락(비율 NaN, Dist 필드 없음) → 500 없이 블록만 숨김. (Task 1·3 테스트)

---

## File Structure

| 파일 | 책임 |
|---|---|
| Create `lib/hospital-env/blocks.ts` | 순수: 타입, `effectiveWeek`, `weekStats`, `groupKey`, `groupLabel`, `hospitalEnvBlocks`, 비교어·포맷 |
| Create `lib/hospital-env/snapshot.ts` | compute / write / read |
| Create `scripts/hospital/refresh-env-snapshot.ts` | ETL 진입점 |
| Modify `deploy/run-etl.sh` | content-score-daily 앞단에 한 줄 |
| Create `app/(public)/medical/hospital/[sigunguCode]/[id]/_components/hospital-care-env.tsx` | 카드 |
| Modify `app/(public)/medical/hospital/[sigunguCode]/[id]/page.tsx` | 스냅샷 읽기 + 배치 |
| Modify `lib/content-score/hospital.ts`, `scripts/ingest/content-score/entities.ts` | 점수 +1 |
| Tests | `tests/lib/hospital-env-blocks.test.ts`, `tests/integration/hospital-env-snapshot.test.ts`, `tests/components/hospital-care-env-ssr.test.ts`, `tests/ops/content-score-etl-wiring.test.ts`(추가), `tests/lib/content-score/medical-school.test.ts`(수정) |

---

### Task 1: 순수 판정 모듈 `blocks.ts`

**Files:**
- Create: `lib/hospital-env/blocks.ts`
- Test: `tests/lib/hospital-env-blocks.test.ts`

**Interfaces:**
- Produces:
  - `type Week = Pick<HospitalDetail, 'openMon'|'closeMon'|…|'openSun'|'closeSun'>`
  - `type Dist = { n: number; min: number; median: number; max: number }`
  - `type HospitalGroupStats = { n: number; hours?: Dist & { sat: number; sun: number; night: number }; openedYear?: Dist; equip?: Record<string, number> }`
  - `type HospitalEnvSnapshot = { label: string; byGroup: Record<string, HospitalGroupStats> }`
  - `type HospitalEnvInput = { name: string; typeName: string; openedAt: Date | null; depts: { deptName: string }[]; equipment: { equipName: string }[]; detail: Week | null; nemcHours: Week | null }`
  - `type WeekStats = { hours: number; sat: boolean; sun: boolean; night: boolean }`
  - `type HospitalEnvBlock = { kind: 'hours'; stats: WeekStats; dist: Dist; share: { sat: number; sun: number; night: number } } | { kind: 'tenure'; years: number; openedYear: number; dist: Dist /* 연차 단위 */ } | { kind: 'equip'; n: number; rare: { name: string; count: number }[] }`
  - `effectiveWeek(detail, nemc): Week | null`, `weekStats(w: Week | null): WeekStats | null`
  - `groupKey(typeName: string, dept: string | null): string`, `groupLabel(sgg: string, typeName: string, dept: string | null): string`
  - `hospitalEnvBlocks(h: HospitalEnvInput, snap: HospitalEnvSnapshot | null, nowYear: number): { label: string; n: number; blocks: HospitalEnvBlock[] } | null`
  - `cmpWord(v: number, median: number, up: string, down: string): string`, `fmtH(v: number): string`, `pct(v: number): string`
  - 상수 `MIN_GROUP = 3`, `MIN_EQUIP_GROUP = 5`, `RARE_SHARE = 0.2`, `RARE_MAX = 3`

- [ ] **Step 1: Write the failing test**

```ts
// tests/lib/hospital-env-blocks.test.ts
import { describe, it, expect } from 'vitest';
import {
  effectiveWeek, weekStats, groupKey, groupLabel, hospitalEnvBlocks, cmpWord, fmtH, pct,
  type HospitalEnvInput, type HospitalEnvSnapshot, type Week,
} from '@/lib/hospital-env/blocks';

const empty: Week = { openMon: null, closeMon: null, openTue: null, closeTue: null, openWed: null, closeWed: null, openThu: null, closeThu: null, openFri: null, closeFri: null, openSat: null, closeSat: null, openSun: null, closeSun: null };
const weekday = (o: number, c: number): Partial<Week> => ({ openMon: o, closeMon: c, openTue: o, closeTue: c, openWed: o, closeWed: c, openThu: o, closeThu: c, openFri: o, closeFri: c });
// 운영 실측(서울 강서구, 2026-12-03): 바른메디내과의원 — 평일 08:00~19:00, 토 08:00~14:00 → 주 61시간
const barun: HospitalEnvInput = {
  name: '바른메디내과의원', typeName: '의원', openedAt: new Date('2021-06-16T00:00:00Z'),
  depts: [{ deptName: '내과' }, { deptName: '가정의학과' }],
  equipment: [{ equipName: 'CT' }, { equipName: '골밀도검사기' }, { equipName: '유방촬영장치' }, { equipName: '초음파영상진단기' }],
  detail: { ...empty, ...weekday(800, 1900), openSat: 800, closeSat: 1400 }, nemcHours: null,
};
const snap: HospitalEnvSnapshot = {
  label: '강서구',
  byGroup: { '의원|내과': {
    n: 79,
    hours: { n: 78, min: 16, median: 49.25, max: 64, sat: 0.987, sun: 0.051, night: 0 },
    openedYear: { n: 79, min: 1985, median: 2011, max: 2026 },
    equip: { 초음파영상진단기: 71, 골밀도검사기: 59, 유방촬영장치: 30, 혈액투석을위한인공신장기: 11, CT: 2 },
  } },
};

describe('진료시간 계산', () => {
  it('심평원에 시간이 하나라도 있으면 심평원, 전부 null이면 국립중앙의료원', () => {
    const nemc = { ...empty, openMon: 900, closeMon: 1800 };
    expect(effectiveWeek({ ...empty, openSat: 900, closeSat: 1300 }, nemc)!.openSat).toBe(900);
    expect(effectiveWeek(empty, nemc)!.openMon).toBe(900);
    expect(effectiveWeek(null, null)).toBeNull();
  });
  it('주간 합·토·일·야간', () => {
    expect(weekStats(barun.detail)).toEqual({ hours: 61, sat: true, sun: false, night: false });
    expect(weekStats({ ...empty, ...weekday(900, 2030), openSun: 1000, closeSun: 1300 })).toEqual({ hours: 60.5, sat: false, sun: true, night: true }); // 11.5h×5 + 3h
  });
  it('20:00 정각 종료는 야간 아님, 잘못된 시각은 그 요일 제외', () => {
    expect(weekStats({ ...empty, openMon: 900, closeMon: 2000 })!.night).toBe(false);
    expect(weekStats({ ...empty, openMon: 1800, closeMon: 900, openTue: 900, closeTue: 2500, openWed: 900, closeWed: 1200 })).toEqual({ hours: 3, sat: false, sun: false, night: false });
    expect(weekStats(empty)).toBeNull();
    expect(weekStats(null)).toBeNull();
  });
});

describe('그룹', () => {
  it('의원만 진료과로 나눈다', () => {
    expect(groupKey('의원', '내과')).toBe('의원|내과');
    expect(groupKey('의원', null)).toBe('의원|');
    expect(groupKey('병원', '내과')).toBe('병원|');
    expect(groupLabel('강서구', '의원', '내과')).toBe('강서구 내과 의원');
    expect(groupLabel('강서구', '의원', null)).toBe('이름에 진료과가 없는 강서구 의원');
    expect(groupLabel('강서구', '병원', null)).toBe('강서구 병원');
  });
});

describe('hospitalEnvBlocks', () => {
  it('바른메디내과의원 — 3블록, 드문 장비는 CT만', () => {
    const r = hospitalEnvBlocks(barun, snap, 2026)!;
    expect(r.label).toBe('강서구 내과 의원');
    expect(r.n).toBe(79);
    expect(r.blocks.map((b) => b.kind)).toEqual(['hours', 'tenure', 'equip']);
    expect(r.blocks[1]).toEqual({ kind: 'tenure', years: 5, openedYear: 2021, dist: { n: 79, min: 0, median: 15, max: 41 } });
    expect(r.blocks[2]).toEqual({ kind: 'equip', n: 79, rare: [{ name: 'CT', count: 2 }] });
  });
  it('진료시간 비공개면 시간 블록 없음, 개설일이 미래면 연차 블록 없음', () => {
    const r = hospitalEnvBlocks({ ...barun, detail: null, openedAt: new Date('2030-01-01T00:00:00Z') }, snap, 2026)!;
    expect(r.blocks.map((b) => b.kind)).toEqual(['equip']);
  });
  it('그룹이 없거나 스냅샷이 없으면 null', () => {
    expect(hospitalEnvBlocks({ ...barun, name: '바른의원' }, snap, 2026)).toBeNull(); // '의원|' 그룹 없음
    expect(hospitalEnvBlocks(barun, null, 2026)).toBeNull();
  });
  it('손상 payload는 블록만 숨긴다', () => {
    const bad = { label: '강서구', byGroup: { '의원|내과': { n: 79, hours: { n: 78, sat: 0.9 }, openedYear: { n: 3 }, equip: { CT: 2 } } } } as unknown as HospitalEnvSnapshot;
    expect(hospitalEnvBlocks(barun, bad, 2026)!.blocks.map((b) => b.kind)).toEqual(['equip']);
    expect(hospitalEnvBlocks(barun, { byGroup: snap.byGroup } as unknown as HospitalEnvSnapshot, 2026)).toBeNull();
  });
});

describe('표시 보조', () => {
  it('비교어·포맷', () => {
    expect(cmpWord(61, 49.25, '중앙값보다 김', '중앙값보다 짧음')).toBe('중앙값보다 김');
    expect(cmpWord(49, 49, '김', '짧음')).toBe('중앙값과 비슷');
    expect(fmtH(61)).toBe('61');
    expect(fmtH(49.25)).toBe('49.3');
    expect(pct(0.987)).toBe('99%');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm exec dotenv -e .env.test -- vitest run tests/lib/hospital-env-blocks.test.ts`
Expected: FAIL — `Cannot find module '@/lib/hospital-env/blocks'`

- [ ] **Step 3: Write minimal implementation**

```ts
// lib/hospital-env/blocks.ts
/**
 * 병원 상세 '진료환경' 카드 — 순수 판정. 카드·스냅샷·목록 점수가 공유한다.
 * 진료시간 출처는 lib/hospital/hours.ts와 같은 규칙(심평원 14칸 중 하나라도 있으면 심평원, 아니면 국립중앙의료원).
 * 설계: docs/superpowers/specs/2026-12-03-hospital-care-env-design.md
 */
import type { HospitalDetail } from '@prisma/client';
import { hiraHasHours } from '@/lib/hospital/hours';
import { primaryDept } from '@/lib/hospital/context';

export type Week = Pick<HospitalDetail,
  'openMon' | 'closeMon' | 'openTue' | 'closeTue' | 'openWed' | 'closeWed' | 'openThu' | 'closeThu' |
  'openFri' | 'closeFri' | 'openSat' | 'closeSat' | 'openSun' | 'closeSun'>;
export type Dist = { n: number; min: number; median: number; max: number };
export type HospitalGroupStats = {
  n: number;
  hours?: Dist & { sat: number; sun: number; night: number };
  openedYear?: Dist;
  equip?: Record<string, number>;
};
export type HospitalEnvSnapshot = { label: string; byGroup: Record<string, HospitalGroupStats> };
export type HospitalEnvInput = {
  name: string; typeName: string; openedAt: Date | null;
  depts: { deptName: string }[]; equipment: { equipName: string }[];
  detail: Week | null; nemcHours: Week | null;
};
export type WeekStats = { hours: number; sat: boolean; sun: boolean; night: boolean };
export type HospitalEnvBlock =
  | { kind: 'hours'; stats: WeekStats; dist: Dist; share: { sat: number; sun: number; night: number } }
  | { kind: 'tenure'; years: number; openedYear: number; dist: Dist }
  | { kind: 'equip'; n: number; rare: { name: string; count: number }[] };

export const MIN_GROUP = 3;
export const MIN_EQUIP_GROUP = 5;
export const RARE_SHARE = 0.2;
export const RARE_MAX = 3;

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] as const;

export function effectiveWeek(detail: Week | null, nemc: Week | null): Week | null {
  if (hiraHasHours(detail)) return detail;
  return nemc;
}

const valid = (o: number | null, c: number | null): o is number => o != null && c != null && o >= 0 && c <= 2400 && c > o;
const toMin = (v: number) => Math.floor(v / 100) * 60 + (v % 100);

/** 유효 요일이 하나도 없으면 null. 주간 시간에는 점심시간이 포함된다(점심은 자유 문장이라 뺄 수 없음). */
export function weekStats(w: Week | null): WeekStats | null {
  if (!w) return null;
  let minutes = 0;
  let any = false;
  for (const d of DAYS) {
    const o = w[`open${d}`];
    const c = w[`close${d}`];
    if (valid(o, c)) {
      any = true;
      minutes += toMin(c!) - toMin(o);
    }
  }
  if (!any) return null;
  return {
    hours: minutes / 60,
    sat: valid(w.openSat, w.closeSat),
    sun: valid(w.openSun, w.closeSun),
    night: WEEKDAYS.some((d) => valid(w[`open${d}`], w[`close${d}`]) && w[`close${d}`]! > 2000),
  };
}

export function groupKey(typeName: string, dept: string | null): string {
  return `${typeName}|${typeName === '의원' ? dept ?? '' : ''}`;
}

export function groupLabel(sgg: string, typeName: string, dept: string | null): string {
  if (typeName !== '의원') return `${sgg} ${typeName}`;
  return dept ? `${sgg} ${dept} 의원` : `이름에 진료과가 없는 ${sgg} 의원`;
}

const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
function isDist(d: unknown): d is Dist {
  const x = d as Partial<Dist> | null | undefined;
  return !!x && [x.n, x.min, x.median, x.max].every(finite);
}

export function hospitalEnvBlocks(
  h: HospitalEnvInput,
  snap: HospitalEnvSnapshot | null,
  nowYear: number,
): { label: string; n: number; blocks: HospitalEnvBlock[] } | null {
  if (!snap || typeof snap.label !== 'string') return null;
  const dept = h.typeName === '의원' ? primaryDept(h.name, h.depts.map((d) => d.deptName)) : null;
  const g = snap.byGroup?.[groupKey(h.typeName, dept)];
  if (!g || !finite(g.n)) return null;
  const blocks: HospitalEnvBlock[] = [];

  const stats = weekStats(effectiveWeek(h.detail, h.nemcHours));
  const gh = g.hours;
  if (stats && isDist(gh) && gh.n >= MIN_GROUP && [gh.sat, gh.sun, gh.night].every(finite)) {
    blocks.push({ kind: 'hours', stats, dist: { n: gh.n, min: gh.min, median: gh.median, max: gh.max }, share: { sat: gh.sat, sun: gh.sun, night: gh.night } });
  }

  const oy = g.openedYear;
  const year = h.openedAt ? h.openedAt.getUTCFullYear() : null;
  if (year != null && year <= nowYear && isDist(oy) && oy.n >= MIN_GROUP) {
    blocks.push({
      kind: 'tenure', years: nowYear - year, openedYear: year,
      dist: { n: oy.n, min: nowYear - oy.max, median: nowYear - oy.median, max: nowYear - oy.min },
    });
  }

  if (g.n >= MIN_EQUIP_GROUP && g.equip) {
    const own = Array.from(new Set(h.equipment.map((e) => e.equipName)));
    const rare = own
      .map((name) => ({ name, count: g.equip?.[name] ?? 0 }))
      .filter((x) => finite(x.count) && x.count > 0 && x.count / g.n <= RARE_SHARE)
      .sort((a, b) => a.count - b.count || a.name.localeCompare(b.name, 'ko'))
      .slice(0, RARE_MAX);
    if (rare.length > 0) blocks.push({ kind: 'equip', n: g.n, rare });
  }

  if (blocks.length === 0) return null;
  return { label: groupLabel(snap.label, h.typeName, dept), n: g.n, blocks };
}

export function cmpWord(v: number, median: number, up: string, down: string): string {
  if (v === median || Math.abs(v - median) < Math.abs(median) * 0.03) return '중앙값과 비슷';
  return v > median ? up : down;
}

export function fmtH(v: number): string {
  return (Math.round(v * 10) / 10).toLocaleString('ko-KR', { maximumFractionDigits: 1 });
}

export function pct(v: number): string {
  return `${Math.round(v * 100)}%`;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm exec dotenv -e .env.test -- vitest run tests/lib/hospital-env-blocks.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add lib/hospital-env/blocks.ts tests/lib/hospital-env-blocks.test.ts
git commit -m "feat(hospital): 진료시간·연차·장비 블록 판정 순수 모듈"
git show --stat HEAD
```

---

### Task 2: 스냅샷 + ETL 배선

**Files:**
- Create: `lib/hospital-env/snapshot.ts`, `scripts/hospital/refresh-env-snapshot.ts`
- Modify: `deploy/run-etl.sh` (content-score-daily 어린이집 줄 다음), `tests/ops/content-score-etl-wiring.test.ts`
- Test: `tests/integration/hospital-env-snapshot.test.ts`

**Interfaces:**
- Consumes: Task 1 `effectiveWeek`(쓰지 않고 SQL `effectiveHoursJoin`으로 같은 규칙), `weekStats`, `groupKey`, 상수, 타입
- Produces: `HOSPITAL_ENV_KEY_PREFIX = 'fac_hp_'`, `computeHospitalEnvSnapshots(): Promise<Record<string, HospitalEnvSnapshot>>`(키=Hospital.sigunguCode), `writeHospitalEnvSnapshots(): Promise<number>`, `readHospitalEnvSnapshot(code: string | null): Promise<HospitalEnvSnapshot | null>`

- [ ] **Step 1: Write the failing integration test**

```ts
// tests/integration/hospital-env-snapshot.test.ts
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { prisma } from '@/lib/db';
import {
  HOSPITAL_ENV_KEY_PREFIX, computeHospitalEnvSnapshots, writeHospitalEnvSnapshots, readHospitalEnvSnapshot,
} from '@/lib/hospital-env/snapshot';

const SGG = '889991'; // 심평원 코드 형식 sentinel(테스트 DB는 비어 있다)
const STALE = `${HOSPITAL_ENV_KEY_PREFIX}889999`;
const wk = (o: number, c: number) => ({ openMon: o, closeMon: c, openTue: o, closeTue: c, openWed: o, closeWed: c, openThu: o, closeThu: c, openFri: o, closeFri: c });

async function cleanup() {
  await prisma.hospital.deleteMany({ where: { sourceId: { startsWith: 'UT-HE-' } } }); // 하위 테이블은 cascade
  await prisma.dashboardSnapshot.deleteMany({ where: { key: { startsWith: HOSPITAL_ENV_KEY_PREFIX } } });
}
const mk = async (sid: string, name: string, typeName: string, openedAt: string | null, dept: string, equips: string[]) => {
  const h = await prisma.hospital.create({
    data: { sourceId: sid, name, typeCode: '31', typeName, address: 'UT', sigunguCode: SGG, sigungu: '테스트구', openedAt: openedAt ? new Date(openedAt) : null },
  });
  await prisma.hospitalDept.create({ data: { hospitalId: h.id, deptCode: '01', deptName: dept } });
  for (const [i, e] of equips.entries()) await prisma.hospitalEquipment.create({ data: { hospitalId: h.id, equipCode: `E${i}`, equipName: e } });
  return h;
};

describe('병원 진료환경 스냅샷', () => {
  beforeAll(async () => {
    await cleanup();
    const a = await mk('UT-HE-A', '테스트내과의원A', '의원', '2000-03-01', '내과', ['초음파영상진단기', 'CT']);
    const b = await mk('UT-HE-B', '테스트내과의원B', '의원', '2010-03-01', '내과', ['초음파영상진단기']);
    const c = await mk('UT-HE-C', '테스트내과의원C', '의원', '2020-03-01', '내과', ['초음파영상진단기']);
    await mk('UT-HE-D', '테스트내과의원D', '의원', null, '내과', ['초음파영상진단기']);
    await mk('UT-HE-E', '테스트내과의원E', '의원', null, '내과', ['초음파영상진단기']);
    await mk('UT-HE-Z', '테스트의원Z', '의원', '2015-01-01', '피부과', []);
    await mk('UT-HE-P', '테스트병원', '병원', '2005-01-01', '내과', ['MRI']);
    // A: 심평원 평일 09~18 + 토 09~13 = 49h. B: 심평원 평일 09~21 = 60h(야간). C: 심평원 행은 있으나 전부 null → 국립중앙의료원 평일 10~17 + 일 10~13 = 38h.
    await prisma.hospitalDetail.create({ data: { hospitalId: a.id, ...wk(900, 1800), openSat: 900, closeSat: 1300 } });
    await prisma.hospitalDetail.create({ data: { hospitalId: b.id, ...wk(900, 2100) } });
    await prisma.hospitalDetail.create({ data: { hospitalId: c.id } });
    await prisma.hospitalNemcHours.create({ data: { hospitalId: c.id, hpid: 'UT-HE-C', fetchedAt: new Date(), ...wk(1000, 1700), openSun: 1000, closeSun: 1300 } });
    await prisma.dashboardSnapshot.upsert({ where: { key: STALE }, create: { key: STALE, payload: {} }, update: {} });
  });
  afterAll(cleanup);

  it('내과 의원 그룹: 진료시간 분포·비율, 개설 연도, 장비 빈도', async () => {
    const s = (await computeHospitalEnvSnapshots())[SGG];
    expect(s.label).toBe('테스트구');
    expect(s.byGroup['의원|내과']).toEqual({
      n: 5,
      hours: { n: 3, min: 38, median: 49, max: 60, sat: 0.3333, sun: 0.3333, night: 0.3333 },
      openedYear: { n: 3, min: 2000, median: 2010, max: 2020 },
      equip: { 초음파영상진단기: 5, CT: 1 },
    });
  });

  it('진료과 없는 의원·병원은 따로, 표본 부족 통계는 없음', async () => {
    const s = (await computeHospitalEnvSnapshots())[SGG];
    expect(s.byGroup['의원|']).toEqual({ n: 1 });
    expect(s.byGroup['병원|']).toEqual({ n: 1 });
  });

  it('write: 결과 키 쓰고 옛 키 삭제, read는 같은 값', async () => {
    expect(await writeHospitalEnvSnapshots()).toBeGreaterThanOrEqual(1);
    expect(await prisma.dashboardSnapshot.findUnique({ where: { key: STALE } })).toBeNull();
    expect((await readHospitalEnvSnapshot(SGG))?.byGroup['의원|내과'].n).toBe(5);
    expect(await readHospitalEnvSnapshot(null)).toBeNull();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm exec dotenv -e .env.test -- vitest run tests/integration/hospital-env-snapshot.test.ts --no-file-parallelism`
Expected: FAIL — `Cannot find module '@/lib/hospital-env/snapshot'`

- [ ] **Step 3: Write implementation**

```ts
// lib/hospital-env/snapshot.ts
import { cache } from 'react';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { effectiveHoursJoin } from '@/lib/hospital/hours';
import { primaryDept } from '@/lib/hospital/context';
import {
  weekStats, groupKey, MIN_GROUP, MIN_EQUIP_GROUP,
  type Dist, type HospitalEnvSnapshot, type HospitalGroupStats, type Week,
} from './blocks';

/**
 * 병원 상세 '진료환경' — 심평원 시군구 코드(Hospital.sigunguCode)별 스냅샷. 진료시간은 effectiveHoursJoin(화면과 같은 규칙).
 * 매일 content-score-daily 잡 앞단에서 갱신. 상세는 자기 코드 1행만 읽는다.
 */
export const HOSPITAL_ENV_KEY_PREFIX = 'fac_hp_';
const keyFor = (code: string) => `${HOSPITAL_ENV_KEY_PREFIX}${code}`;
const round4 = (v: number) => Math.round(v * 10000) / 10000;

type Row = Week & {
  id: bigint; name: string; typeName: string; sigunguCode: string; sigungu: string | null;
  openedAt: Date | null; depts: string[] | null; equips: string[] | null;
};

function median(sorted: number[]): number {
  const m = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[m] : (sorted[m - 1] + sorted[m]) / 2;
}
function dist(values: number[]): Dist {
  const s = [...values].sort((a, b) => a - b);
  return { n: s.length, min: round4(s[0]), median: round4(median(s)), max: round4(s[s.length - 1]) };
}

function buildGroup(rows: Row[]): HospitalGroupStats {
  const g: HospitalGroupStats = { n: rows.length };
  const stats = rows.map((r) => weekStats(r)).filter((s): s is NonNullable<typeof s> => s !== null);
  if (stats.length >= MIN_GROUP) {
    const share = (f: (s: (typeof stats)[number]) => boolean) => round4(stats.filter(f).length / stats.length);
    g.hours = { ...dist(stats.map((s) => s.hours)), sat: share((s) => s.sat), sun: share((s) => s.sun), night: share((s) => s.night) };
  }
  const years = rows.filter((r) => r.openedAt).map((r) => r.openedAt!.getUTCFullYear());
  if (years.length >= MIN_GROUP) g.openedYear = dist(years);
  if (rows.length >= MIN_EQUIP_GROUP) {
    const equip: Record<string, number> = {};
    for (const r of rows) for (const e of new Set(r.equips ?? [])) equip[e] = (equip[e] ?? 0) + 1;
    if (Object.keys(equip).length > 0) g.equip = equip;
  }
  return g;
}

export async function computeHospitalEnvSnapshots(): Promise<Record<string, HospitalEnvSnapshot>> {
  const rows = await prisma.$queryRaw<Row[]>`
    SELECT x.id, x.name, x."typeName", x."sigunguCode", x.sigungu, x."openedAt",
      e."openMon", e."closeMon", e."openTue", e."closeTue", e."openWed", e."closeWed", e."openThu", e."closeThu",
      e."openFri", e."closeFri", e."openSat", e."closeSat", e."openSun", e."closeSun",
      (SELECT array_agg(dp."deptName") FROM "HospitalDept" dp WHERE dp."hospitalId" = x.id) AS depts,
      (SELECT array_agg(DISTINCT q."equipName") FROM "HospitalEquipment" q WHERE q."hospitalId" = x.id) AS equips
    FROM "Hospital" x
    ${effectiveHoursJoin('x')}
    WHERE x."sigunguCode" IS NOT NULL
  `;
  const byCode = new Map<string, { label: string | null; groups: Map<string, Row[]> }>();
  for (const r of rows) {
    let c = byCode.get(r.sigunguCode);
    if (!c) {
      c = { label: null, groups: new Map() };
      byCode.set(r.sigunguCode, c);
    }
    if (r.sigungu && (c.label === null || r.sigungu < c.label)) c.label = r.sigungu; // MIN(sigungu) — 결정적
    const dept = r.typeName === '의원' ? primaryDept(r.name, r.depts ?? []) : null;
    const key = groupKey(r.typeName, dept);
    const list = c.groups.get(key) ?? [];
    list.push(r);
    c.groups.set(key, list);
  }
  const out: Record<string, HospitalEnvSnapshot> = {};
  for (const [code, c] of byCode) {
    if (!c.label) continue;
    const byGroup: Record<string, HospitalGroupStats> = {};
    for (const [k, rs] of c.groups) byGroup[k] = buildGroup(rs);
    out[code] = { label: c.label, byGroup };
  }
  return out;
}

/** 시군구별 키로 쓰고 이번 결과에 없는 옛 키는 지운다. 빈 결과면 아무것도 안 하고 0(호출부가 실패 처리). */
export async function writeHospitalEnvSnapshots(): Promise<number> {
  const snaps = await computeHospitalEnvSnapshots();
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
  await prisma.dashboardSnapshot.deleteMany({ where: { key: { startsWith: HOSPITAL_ENV_KEY_PREFIX, notIn: codes.map(keyFor) } } });
  return codes.length;
}

/** 상세(요청당 1회)·목록 점수 배치가 읽는다. 없으면 null → 카드 없음. */
export const readHospitalEnvSnapshot = cache(async (code: string | null): Promise<HospitalEnvSnapshot | null> => {
  if (!code) return null;
  const row = await prisma.dashboardSnapshot.findUnique({ where: { key: keyFor(code) } });
  return (row?.payload as unknown as HospitalEnvSnapshot) ?? null;
});
```

```ts
// scripts/hospital/refresh-env-snapshot.ts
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
```

`deploy/run-etl.sh` content-score-daily — 어린이집 줄

```bash
    $DC pnpm tsx scripts/childcare/refresh-env-snapshot.ts || { echo "WARN: childcare-env snapshot failed"; snap_fail=1; }
```

바로 다음에 추가:

```bash
    $DC pnpm tsx scripts/hospital/refresh-env-snapshot.ts || { echo "WARN: hospital-env snapshot failed"; snap_fail=1; }  # 병원 상세 진료환경 비교
```

`tests/ops/content-score-etl-wiring.test.ts`에 추가:

```ts
  it('daily 잡이 점수 계산 전에 병원 진료환경 스냅샷도 갱신하고, 실패는 잡 실패로 남긴다', () => {
    const arm = etl.slice(etl.indexOf('content-score-daily)'), etl.indexOf('content-score-weekly)'));
    const snap = arm.indexOf('scripts/hospital/refresh-env-snapshot.ts ||');
    expect(snap).toBeGreaterThan(-1);
    expect(snap).toBeLessThan(arm.indexOf('runner.ts --mode=daily'));
    expect(arm).toMatch(/hospital\/refresh-env-snapshot\.ts \|\| \{[^}]*snap_fail=1/);
  });
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `pnpm exec dotenv -e .env.test -- vitest run tests/integration/hospital-env-snapshot.test.ts tests/ops/content-score-etl-wiring.test.ts --no-file-parallelism` 그리고 `bash -n deploy/run-etl.sh`
Expected: PASS, 문법 OK

- [ ] **Step 5: Commit**

```bash
git add lib/hospital-env/snapshot.ts scripts/hospital/refresh-env-snapshot.ts deploy/run-etl.sh tests/integration/hospital-env-snapshot.test.ts tests/ops/content-score-etl-wiring.test.ts
git commit -m "feat(hospital): 시군구별 진료환경 스냅샷 + daily 잡 배선"
git show --stat HEAD
```

---

### Task 3: 카드 컴포넌트

**Files:**
- Create: `app/(public)/medical/hospital/[sigunguCode]/[id]/_components/hospital-care-env.tsx`
- Test: `tests/components/hospital-care-env-ssr.test.ts`

**Interfaces:**
- Consumes: Task 1 전부, `withGwa`(`lib/park-catchment/blocks.ts`)
- Produces: `HospitalCareEnv({ hospital: HospitalEnvInput; snap: HospitalEnvSnapshot | null; nowYear: number })`

- [ ] **Step 1: Write the failing test**

```ts
// tests/components/hospital-care-env-ssr.test.ts
import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { HospitalCareEnv } from '@/app/(public)/medical/hospital/[sigunguCode]/[id]/_components/hospital-care-env';
import type { HospitalEnvInput, HospitalEnvSnapshot, Week } from '@/lib/hospital-env/blocks';

(globalThis as unknown as { React: typeof React }).React = React;

const empty: Week = { openMon: null, closeMon: null, openTue: null, closeTue: null, openWed: null, closeWed: null, openThu: null, closeThu: null, openFri: null, closeFri: null, openSat: null, closeSat: null, openSun: null, closeSun: null };
const barun: HospitalEnvInput = {
  name: '바른메디내과의원', typeName: '의원', openedAt: new Date('2021-06-16T00:00:00Z'),
  depts: [{ deptName: '내과' }],
  equipment: [{ equipName: 'CT' }, { equipName: '골밀도검사기' }, { equipName: '유방촬영장치' }, { equipName: '초음파영상진단기' }],
  detail: { ...empty, openMon: 800, closeMon: 1900, openTue: 800, closeTue: 1900, openWed: 800, closeWed: 1900, openThu: 800, closeThu: 1900, openFri: 800, closeFri: 1900, openSat: 800, closeSat: 1400 },
  nemcHours: null,
};
const snap: HospitalEnvSnapshot = {
  label: '강서구',
  byGroup: { '의원|내과': {
    n: 79,
    hours: { n: 78, min: 16, median: 49.25, max: 64, sat: 0.987, sun: 0.051, night: 0 },
    openedYear: { n: 79, min: 1985, median: 2011, max: 2026 },
    equip: { 초음파영상진단기: 71, 골밀도검사기: 59, 유방촬영장치: 30, 혈액투석을위한인공신장기: 11, CT: 2 },
  } },
};
const html = (h: HospitalEnvInput, s: HospitalEnvSnapshot | null) => renderToStaticMarkup(createElement(HospitalCareEnv, { hospital: h, snap: s, nowYear: 2026 }));

describe('HospitalCareEnv SSR', () => {
  it('바른메디내과의원 — 시안 값', () => {
    const h = html(barun, snap);
    expect(h).toContain('진료환경, 강서구 내과 의원과 비교');
    expect(h).toContain('바른메디내과의원 · 같은 그룹 79곳');
    expect(h).toContain('주 61시간');
    expect(h).toContain('강서구 내과 의원 78곳 중앙값 49.3시간 · 중앙값보다 김');
    expect(h).toContain('그룹 최고');
    expect(h).toContain('토요일 진료');
    expect(h).toContain('같은 그룹 99%');
    expect(h).toContain('일요일 없음');
    expect(h).toContain('평일 20시 이후 없음');
    expect(h).toContain('5년차');
    expect(h).toContain('2021년 개설');
    expect(h).toContain('강서구 내과 의원 79곳 중앙값 15년차 · 중앙값보다 최근');
    expect(h).toContain('79곳 중 2곳 보유');
    expect(h).not.toContain('유방촬영장치'); // 30/79 = 38% — 드물지 않음
  });
  it('판단 문구 없음, 안내는 text-sm', () => {
    const h = html(barun, snap);
    for (const w of ['좋', '우수', '추천', '양호']) expect(h).not.toContain(w);
    expect(h).toMatch(/<ul class="[^"]*text-sm[^"]*"><li>진료시간은/);
  });
  it('블록이 없으면 빈 출력', () => {
    expect(html(barun, null)).toBe('');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm exec dotenv -e .env.test -- vitest run tests/components/hospital-care-env-ssr.test.ts`
Expected: FAIL — `Cannot find module '.../hospital-care-env'`

- [ ] **Step 3: Write implementation**

```tsx
// app/(public)/medical/hospital/[sigunguCode]/[id]/_components/hospital-care-env.tsx
import { Card } from '@/components/ui/card';
import { withGwa } from '@/lib/park-catchment/blocks';
import {
  hospitalEnvBlocks, cmpWord, fmtH, pct,
  type HospitalEnvInput, type HospitalEnvSnapshot,
} from '@/lib/hospital-env/blocks';

const pos = (v: number, min: number, max: number) => (max <= min ? 50 : Math.max(0, Math.min(100, ((v - min) / (max - min)) * 100)));

export function HospitalCareEnv({ hospital, snap, nowYear }: { hospital: HospitalEnvInput; snap: HospitalEnvSnapshot | null; nowYear: number }) {
  const r = hospitalEnvBlocks(hospital, snap, nowYear);
  if (!r) return null;
  const { label, n, blocks } = r;
  const has = (k: string) => blocks.some((b) => b.kind === k);
  const notes = [
    has('hours') ? '진료시간은 공개된 요일별 시작·종료 시각으로 계산했고 점심시간이 포함돼 있습니다. "없음"은 공개 시간표에 없다는 뜻이니 방문 전 전화로 확인하세요.' : null,
    has('tenure') ? '개설 연차는 개설일 기준입니다. 이전·대표자 변경 시 개설일이 새로 잡힐 수 있습니다.' : null,
    '진료시간·연차·장비는 진료의 질을 뜻하지 않습니다.',
  ].filter((x): x is string => x !== null);

  return (
    <Card id="care-env">
      <h2 className="mb-1 text-lg font-bold text-[var(--color-blue-dark)]">{`진료환경, ${withGwa(label)} 비교`}</h2>
      <p className="mb-4 text-sm text-[var(--color-muted)]">{`${hospital.name} · 같은 그룹 ${n}곳`}</p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {blocks.map((b) => {
          if (b.kind === 'hours') {
            const rows: [string, number, boolean][] = [
              ['그룹 최저', b.dist.min, false], ['이곳', b.stats.hours, true], ['그룹 중앙값', b.dist.median, false], ['그룹 최고', b.dist.max, false],
            ];
            const chips: [string, boolean, number][] = [
              ['토요일', b.stats.sat, b.share.sat], ['일요일', b.stats.sun, b.share.sun], ['평일 20시 이후', b.stats.night, b.share.night],
            ];
            return (
              <div key="hours" className="flex flex-col gap-1.5 rounded-2xl bg-[var(--color-soft)] p-4 sm:col-span-2">
                <p className="text-xs font-bold text-[var(--color-text)]">주간 진료시간</p>
                <p className="text-xl font-extrabold tabular-nums text-[var(--color-blue-dark)]">{`주 ${fmtH(b.stats.hours)}시간`}</p>
                <p className="text-sm tabular-nums text-[var(--color-text)]">
                  {`${label} ${b.dist.n}곳 중앙값 ${fmtH(b.dist.median)}시간 · ${cmpWord(b.stats.hours, b.dist.median, '중앙값보다 김', '중앙값보다 짧음')}`}
                </p>
                <div className="mt-1 flex flex-col gap-2">
                  {rows.map(([name, v, me]) => (
                    <div key={name} className="grid grid-cols-[7em_1fr_4.5em] items-center gap-2.5 text-sm">
                      <span className={me ? 'font-bold text-[var(--color-blue-dark)]' : 'text-[var(--color-text)]'}>{name}</span>
                      <span className="h-2.5 overflow-hidden rounded-md bg-[var(--color-line)]">
                        <span className={`block h-full rounded-md ${me ? 'bg-[var(--color-blue)]' : 'bg-[var(--color-muted)]'}`} style={{ width: `${b.dist.max > 0 ? Math.min(100, (v / b.dist.max) * 100) : 0}%` }} />
                      </span>
                      <span className="text-right font-bold tabular-nums">{`${fmtH(v)}시간`}</span>
                    </div>
                  ))}
                </div>
                <ul className="mt-1 flex flex-wrap gap-2">
                  {chips.map(([name, on, share]) => (
                    <li key={name} className={`rounded-full border border-[var(--color-line)] bg-[var(--color-card)] px-3 py-1 text-sm ${on ? 'font-semibold text-[var(--color-blue-dark)]' : 'text-[var(--color-muted-on-soft)]'}`}>
                      {`${name} ${on ? '진료' : '없음'}`}
                      <span className="ml-1.5 font-normal tabular-nums text-[var(--color-muted-on-soft)]">{`같은 그룹 ${pct(share)}`}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          }
          if (b.kind === 'tenure') {
            return (
              <div key="tenure" className="flex flex-col gap-1.5 rounded-2xl bg-[var(--color-soft)] p-4">
                <p className="text-xs font-bold text-[var(--color-text)]">개설 연차</p>
                <p className="text-xl font-extrabold tabular-nums text-[var(--color-blue-dark)]">
                  {`${b.years}년차`}
                  <span className="ml-1.5 text-sm font-semibold text-[var(--color-muted-on-soft)]">{`${b.openedYear}년 개설`}</span>
                </p>
                <p className="text-sm tabular-nums text-[var(--color-text)]">
                  {`${label} ${b.dist.n}곳 중앙값 ${fmtH(b.dist.median)}년차 · ${cmpWord(b.years, b.dist.median, '중앙값보다 오래됨', '중앙값보다 최근')}`}
                </p>
                <div data-range aria-hidden="true" className="relative mt-1 h-[22px]">
                  <span className="absolute inset-x-0 top-[9px] h-1 rounded bg-[var(--color-line)]" />
                  <span className="absolute top-1 h-3.5 w-0.5 -translate-x-px bg-[var(--color-blue-dark)]" style={{ left: `${pos(b.dist.median, b.dist.min, b.dist.max)}%` }} />
                  <span className="absolute top-1 h-3.5 w-3.5 -translate-x-[7px] rounded-full border-2 border-[var(--color-card)] bg-[var(--color-blue)]" style={{ left: `${pos(b.years, b.dist.min, b.dist.max)}%` }} />
                </div>
                <div className="flex justify-between text-xs tabular-nums text-[var(--color-muted-on-soft)]">
                  <span>{`${fmtH(b.dist.min)}년차`}</span><span>{`${fmtH(b.dist.max)}년차`}</span>
                </div>
              </div>
            );
          }
          return (
            <div key="equip" className="flex flex-col gap-1.5 rounded-2xl bg-[var(--color-soft)] p-4">
              <p className="text-xs font-bold text-[var(--color-text)]">같은 그룹에서 드문 장비</p>
              <ul className="flex flex-wrap gap-2">
                {b.rare.map((x) => (
                  <li key={x.name} className="rounded-full border border-[var(--color-line)] bg-[var(--color-card)] px-3 py-1 text-sm font-semibold text-[var(--color-blue-dark)]">
                    {x.name}
                    <span className="ml-1.5 font-normal tabular-nums text-[var(--color-muted-on-soft)]">{`${b.n}곳 중 ${x.count}곳 보유`}</span>
                  </li>
                ))}
              </ul>
              <p className="text-sm text-[var(--color-muted-on-soft)]">심평원에 신고된 의료장비 기준</p>
            </div>
          );
        })}
      </div>
      <ul className="mt-3 flex flex-col gap-1 rounded-xl bg-[var(--color-soft)] px-4 py-3 text-sm text-[var(--color-muted-on-soft)]">
        {notes.map((x) => <li key={x}>{x}</li>)}
      </ul>
      <p className="mt-3 text-xs text-[var(--color-muted)]">
        출처: 건강보험심사평가원 병원정보서비스 · 국립중앙의료원 병·의원 진료시간 · 비교: 같은 시군구, 같은 종별(의원은 이름에 든 진료과까지)
      </p>
    </Card>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm exec dotenv -e .env.test -- vitest run tests/components/hospital-care-env-ssr.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add "app/(public)/medical/hospital/[sigunguCode]/[id]/_components/hospital-care-env.tsx" tests/components/hospital-care-env-ssr.test.ts
git commit -m "feat(hospital): 진료환경 비교 카드 컴포넌트"
git show --stat HEAD
```

---

### Task 4: 페이지 배선 + 목록 점수

**Files:**
- Modify: `app/(public)/medical/hospital/[sigunguCode]/[id]/page.tsx`
- Modify: `lib/content-score/hospital.ts`, `scripts/ingest/content-score/entities.ts`
- Modify: `tests/lib/content-score/medical-school.test.ts`, `docs/superpowers/specs/2026-10-30-list-content-score-design.md`(§3.2)

- [ ] **Step 1: Write the failing test** — `tests/lib/content-score/medical-school.test.ts`:
  - 15행 `weeklyHospital({ sameDept: false, apts: false, subway: false, infra: false })` → `weeklyHospital({ sameDept: false, careEnv: false, apts: false, subway: false, infra: false })`
  - 30행 `…weeklyHospital({ sameDept: true, apts: true, subway: true, infra: true }))).toBe(22);` → `…weeklyHospital({ sameDept: true, careEnv: true, apts: true, subway: true, infra: true }))).toBe(23);`
  - describe 이름의 `최대 22` → `최대 23`

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm exec dotenv -e .env.test -- vitest run tests/lib/content-score/medical-school.test.ts`
Expected: FAIL — `expected 22 to be 23`

- [ ] **Step 3: Implement**

`lib/content-score/hospital.ts`:

```ts
export function weeklyHospital(f: { sameDept: boolean; careEnv: boolean; apts: boolean; subway: boolean; infra: boolean }): Breakdown {
  return { careEnv: f.careEnv ? 1 : 0, nearby: nearbyPoints([f.sameDept, f.apts, f.subway, f.infra]) };
}
```

(파일 첫 줄 주석의 최대 점수도 23으로.)

`scripts/ingest/content-score/entities.ts`:
- import 추가: `import { hospitalEnvBlocks } from '@/lib/hospital-env/blocks';`, `import { readHospitalEnvSnapshot } from '@/lib/hospital-env/snapshot';`
- hospital `include`에 `equipment: { select: { equipName: true } },` 추가
- `const out: ScoredRow[] = [];`(hospital) 앞에: `const envSnap = memoByKey(async (code: string) => readHospitalEnvSnapshot(code)); // 시군구 코드별 1회`
- `wk = sum(weeklyHospital({ sameDept: same, apts: f.apts, subway: f.subway, infra: f.infra }));` 교체:

```ts
          const careEnv = hospitalEnvBlocks(h, h.sigunguCode ? await envSnap(h.sigunguCode) : null, new Date().getUTCFullYear()) !== null;
          wk = sum(weeklyHospital({ sameDept: same, careEnv, apts: f.apts, subway: f.subway, infra: f.infra }));
```

`page.tsx`:
- import: `import { HospitalCareEnv } from './_components/hospital-care-env';`, `import { readHospitalEnvSnapshot } from '@/lib/hospital-env/snapshot';`
- `const [apts, infra, otherList, subway] = await Promise.all([` → `const [apts, infra, otherList, subway, envSnap] = await Promise.all([`, 배열 끝(subway 삼항식 다음)에 `readHospitalEnvSnapshot(hospital.sigunguCode),`
- `<SourceCaption ids={hours?.source === 'nemc' ? ['hira', 'nemc'] : ['hira']} />` 다음 줄에:

```tsx
          <HospitalCareEnv hospital={hospital} snap={envSnap} nowYear={new Date().getFullYear()} />
```

`docs/superpowers/specs/2026-10-30-list-content-score-design.md` §3.2: `(최대 22점)` → `(최대 23점)`, 표 마지막 부가 행 다음에:

```
| 부가 | 진료환경 카드 | `hospitalEnvBlocks` ≠ null (매일 스냅샷) — 2026-12-03 추가 | 스냅샷 PK | 정확(주간) | 1 |
```

- [ ] **Step 4: Run tests + typecheck**

Run: `pnpm exec dotenv -e .env.test -- vitest run tests/lib/content-score tests/lib/hospital-env-blocks.test.ts tests/components/hospital-care-env-ssr.test.ts` 그리고 `pnpm typecheck` 그리고 `pnpm lint`
Expected: PASS, 오류 없음

- [ ] **Step 5: Commit**

```bash
git add "app/(public)/medical/hospital/[sigunguCode]/[id]/page.tsx" lib/content-score/hospital.ts scripts/ingest/content-score/entities.ts tests/lib/content-score/medical-school.test.ts docs/superpowers/specs/2026-10-30-list-content-score-design.md
git commit -m "feat(hospital): 상세에 진료환경 카드 배치 + 목록 점수 반영"
git show --stat HEAD
```

---

### Task 5: 전체 검증 + 실데이터 QA

- [ ] **Step 1: 게이트** — `pnpm test:unit && pnpm test:integration && pnpm lint && pnpm typecheck && pnpm build`.
- [ ] **Step 2: 운영 계산(읽기 전용 터널)** — 공원 때와 같이 읽기 전용 터널(`?options=-c%20default_transaction_read_only%3Don`)로 `computeHospitalEnvSnapshots()`만 실행해 소요 시간과 강서구(110003) 그룹 값을 출력, 시안과 대조(내과 의원 n 79·시간 중앙값 49.25·토 0.987, 병원 n 20·시간 중앙값 49, 진료과 없는 의원 n 133·야간 0.279). 쓰기 없음. 끝나면 터널 종료·접속정보 파일 삭제.
- [ ] **Step 3: 화면 QA** — 로컬 DB에 세 기관(24075·34807·43378)의 Hospital + 진료과·장비·HospitalDetail·NemcHours 행과 Step 2의 `fac_hp_110003` payload를 넣고 `next dev`로 `/medical/hospital/110003/{id}` 세 페이지 확인. 끝나면 넣은 행만 삭제.
- [ ] **Step 4: 새 리뷰어 리뷰 → 지적 반영(TDD) → 보고.** 머지·배포 금지.
