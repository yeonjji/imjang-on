# 학교 교육환경 카드 + 학교알리미 수집 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 학교알리미 공시(학생·학급·수업교원·학년별)를 매월 수집해 `SchoolInfoStat`에 연도별로 쌓고, 학교 상세에 학급당·교원당 학생, 학생 수 변화, 학년별 학생, 학구도 안 아파트 단지 수를 같은 시군구·같은 학교급과 비교하는 카드를 추가한다.

**Architecture:** `schoolinfo` 잡(매월 3일)이 시군구 256개 × 학교급 3개로 학교알리미를 호출(기본정보 1 + 공시 3년)하고 학교명+시도교육청+학교급으로 매칭해 upsert한 뒤, `fac_sc_<School.sigunguCode>` 스냅샷(그룹 분포 + 학구도 단지 수)을 계산한다. 상세는 자기 학교 `SchoolInfoStat` + 스냅샷 PK 1회를 읽고 순수 함수 `schoolEduBlocks`로 블록을 정한다.

**Tech Stack:** Next.js App Router(ISR 7일), Prisma + PostgreSQL/PostGIS, vitest, bash ETL + systemd timer.

**Spec:** `docs/superpowers/specs/2026-12-03-school-edu-env-design.md`

## Global Constraints

- 인증키 `SCHOOLINFO_API_KEY`는 환경변수로만. 코드·테스트·커밋에 키 금지(테스트는 가짜 fetcher).
- 학교알리미 실패 메시지 중 "최근 3년", "공시되지 않은", "FileInfo Empty"는 **정상 건너뜀**. 그 외 실패는 1회 재시도 후 오류 집계.
- 매칭: 학교명(공백 제거)+시도교육청(공백 제거)+학교급 정확 일치. 동명 후보가 여럿이면 학교알리미 좌표 500m 안 후보가 정확히 1곳일 때만. 유사 매칭 금지.
- `SchoolInfoStat`은 과거 연도를 지우지 않는다(누적). `grades`는 초 6칸·중고 3칸, 값 없으면 0.
- 스냅샷 키 `fac_sc_` + School.sigunguCode, 정밀도 4자리, 비교 하한 n ≥ 3. 학구도 단지 = `Property(APARTMENT, redirectToId IS NULL, txCount12m > 0)` — 공원 카드와 같은 기준, 학교별 DISTINCT.
- 마이그레이션은 새 폴더 하나만 `git add`(기존 docker 잔여 마이그레이션을 쓸어담지 말 것 — 메모리). 로컬 테스트 DB에는 `prisma db execute`로 적용하고 `migrate diff`로 스키마와 일치 확인.
- 타이머는 `install-timers.sh`의 JOBS 목록과 **하드코딩 start 목록 둘 다**에 추가.
- 판단 문구 금지, JSX 숫자+단위 템플릿 문자열 하나, 안내 `text-sm`.
- 브랜치 `feat/amenity-analysis`, 커밋마다 `git show --stat HEAD`. 머지·배포·박스 env 변경 금지(사용자 승인 사항).

## Review Focus

- 동명 학교(같은 교육청에 "중앙초등학교" 여럿) → 좌표로 하나가 정해질 때만 매칭, 아니면 건너뜀. (Task 2 테스트)
- 학교알리미가 해당 연도 미공시를 돌려줄 때 → 오류가 아니라 건너뜀, 다른 연도는 계속. (Task 1·2 테스트)
- 공시가 1개 연도뿐인 학교 → 추이 블록 없음. (Task 3 테스트)
- 학구도 구역이 2개인 학교 → 단지 중복 없이 셈. (Task 4 테스트)
- 시군구 코드가 없는 학교(2%) → 비교만 없고 자기 값·추이·학년은 표시. (Task 3 테스트)

---

## File Structure

| 파일 | 책임 |
|---|---|
| Create `lib/schoolinfo/sgg-codes.json` | 학교알리미 시군구 코드 256개 |
| Create `lib/schoolinfo/client.ts` | 응답 분류·파싱·재시도, 실제 HTTP fetcher |
| Create `lib/schoolinfo/match.ts` | 순수 매칭 |
| Modify `prisma/schema.prisma` + Create `prisma/migrations/20261203000000_add_school_info_stat/migration.sql` | 새 테이블 |
| Create `scripts/ingest/schoolinfo/runner.ts` | 수집·매칭·upsert·IngestionRun |
| Create `lib/school-edu/blocks.ts` | 순수 블록 판정 |
| Create `lib/school-edu/snapshot.ts`, `scripts/school/refresh-edu-snapshot.ts` | 스냅샷 |
| Modify `deploy/run-etl.sh`, `deploy/systemd/install-timers.sh`, `deploy/.env.production.example` | 잡·타이머·env 예시 |
| Create `app/(public)/school/[sigunguCode]/[id]/_components/school-edu-env.tsx` | 카드 |
| Modify `app/(public)/school/[sigunguCode]/[id]/page.tsx`, `lib/content-score/school.ts`, `scripts/ingest/content-score/entities.ts` | 배선·점수 |

---

### Task 1: 학교알리미 클라이언트 (분류·파싱·재시도) + 시군구 코드

**Files:**
- Create: `lib/schoolinfo/client.ts`, `lib/schoolinfo/sgg-codes.json`
- Test: `tests/lib/schoolinfo-client.test.ts`

**Interfaces:**
- Produces:
  - `type KindCode = '02' | '03' | '04'`, `const KIND_NAME: Record<KindCode, string>` = 초등학교/중학교/고등학교
  - `type BasicRow = { schulCode: string; name: string; eduOffice: string; kind: KindCode; lat: number | null; lng: number | null }`
  - `type StatRow = { schulCode: string; year: number; students: number | null; classes: number | null; teachers: number | null; perClass: number | null; perTeacher: number | null; grades: number[] }`
  - `type Fetcher = (params: Record<string, string>) => Promise<unknown>`
  - `type CallOutcome = { status: 'ok'; list: Record<string, unknown>[] } | { status: 'skipped'; reason: string } | { status: 'error'; reason: string }`
  - `classify(json: unknown): CallOutcome`, `parseBasic(list, kind): BasicRow[]`, `parseStat(list, year, kind): StatRow[]`
  - `callWithRetry(fetcher, params, retryDelayMs?): Promise<CallOutcome>`, `httpFetcher(apiKey: string): Fetcher`
  - `SGG_CODES: { sido: string; sgg: string; sidoName: string; sggName: string }[]`

- [ ] **Step 1: 시군구 코드 JSON 생성** (학교알리미 공식 파일에서, 한 번만)

```bash
curl -s -o /tmp/sido_sggCode.xlsx https://www.schoolinfo.go.kr/download/sido_sggCode.xlsx
node -e "
const XLSX=require('xlsx');const wb=XLSX.readFile('/tmp/sido_sggCode.xlsx');
const rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1});
const out=rows.slice(3).filter(r=>r.length>=4&&String(r[1])!=='00').map(r=>({sido:String(r[1]).padStart(2,'0'),sgg:String(r[3]),sidoName:r[0],sggName:r[2]}));
require('fs').writeFileSync('lib/schoolinfo/sgg-codes.json',JSON.stringify(out,null,1));console.log(out.length);"
rm /tmp/sido_sggCode.xlsx
```
Expected: `256`

- [ ] **Step 2: Write the failing test**

```ts
// tests/lib/schoolinfo-client.test.ts
import { describe, it, expect } from 'vitest';
import { classify, parseBasic, parseStat, callWithRetry, SGG_CODES, KIND_NAME } from '@/lib/schoolinfo/client';

// 실제 응답 형태(2026-12-02 실호출, 서울 종로구 초·상명대부속초)를 줄인 것
const stat2026 = { resultCode: 'success', resultMsg: '성공', list: [{
  SCHUL_CODE: 'S010002368', SCHUL_NM: '상명대학교사범대학부속초등학교', COL_S_SUM: 323, COL_C_SUM: 12, TEACH_CNT: 15,
  COL_SUM: 26.9, TEACH_CAL: 21.5, COL_S1: 57, COL_S2: 57, COL_S3: 56, COL_S4: 56, COL_S5: 58, COL_S6: 39, COL_S7: 0,
}] };
const basic = { resultCode: 'success', resultMsg: '성공', list: [{
  SCHUL_CODE: 'S010002368', SCHUL_NM: '상명대학교사범대학부속초등학교', ATPT_OFCDC_ORG_NM: '서울특별시교육청',
  SCHUL_KND_SC_CODE: '02', LTTUD: 37.5778, LGTUD: 127.0029,
}] };

describe('classify', () => {
  it('성공', () => expect(classify(stat2026)).toEqual({ status: 'ok', list: stat2026.list }));
  it('정상 건너뜀 3종', () => {
    for (const m of ['오픈API는 최근 3년동안의 데이터만 제공합니다.', '선택하신 항목은 해당 연도에 공시되지 않은 항목으로 제공이 불가합니다.', '정보를 가져오는데 실패했습니다.(FileInfo Empty)']) {
      expect(classify({ resultCode: 'fail', resultMsg: m }).status).toBe('skipped');
    }
  });
  it('그 외 실패·이상 응답은 오류', () => {
    expect(classify({ resultCode: 'fail', resultMsg: '유효하지 않은 시군구 코드(sggCode)입니다.' }).status).toBe('error');
    expect(classify('<html>').status).toBe('error');
  });
});

describe('parse', () => {
  it('기본정보', () => {
    expect(parseBasic(basic.list, '02')).toEqual([{ schulCode: 'S010002368', name: '상명대학교사범대학부속초등학교', eduOffice: '서울특별시교육청', kind: '02', lat: 37.5778, lng: 127.0029 }]);
  });
  it('공시: 초 6학년, 중·고 3학년, 없으면 0', () => {
    expect(parseStat(stat2026.list, 2026, '02')[0]).toEqual({ schulCode: 'S010002368', year: 2026, students: 323, classes: 12, teachers: 15, perClass: 26.9, perTeacher: 21.5, grades: [57, 57, 56, 56, 58, 39] });
    expect(parseStat([{ SCHUL_CODE: 'X', COL_S_SUM: 538, COL_S1: 170, COL_S2: 183, COL_S3: 185, COL_S4: null }], 2026, '03')[0].grades).toEqual([170, 183, 185]);
    expect(parseStat([{ SCHUL_CODE: 'Y', COL_S1: null }], 2026, '04')[0]).toMatchObject({ students: null, grades: [0, 0, 0] });
    expect(parseStat([{ COL_S_SUM: 1 }], 2026, '04')).toEqual([]); // 코드 없는 행은 버림
  });
});

describe('callWithRetry', () => {
  it('오류면 1회 재시도, 건너뜀은 재시도 안 함', async () => {
    let n = 0;
    const flaky = async () => (++n === 1 ? Promise.reject(new Error('net')) : stat2026);
    expect((await callWithRetry(flaky, {}, 0)).status).toBe('ok');
    expect(n).toBe(2);
    let m = 0;
    const skip = async () => { m++; return { resultCode: 'fail', resultMsg: '오픈API는 최근 3년동안의 데이터만 제공합니다.' }; };
    expect((await callWithRetry(skip, {}, 0)).status).toBe('skipped');
    expect(m).toBe(1);
    const dead = async () => { throw new Error('down'); };
    expect(await callWithRetry(dead, {}, 0)).toEqual({ status: 'error', reason: 'Error: down' });
  });
});

describe('상수', () => {
  it('시군구 256개, 학교급 3개', () => {
    expect(SGG_CODES).toHaveLength(256);
    expect(SGG_CODES).toContainEqual({ sido: '11', sgg: '11500', sidoName: '서울특별시', sggName: '강서구' });
    expect(KIND_NAME).toEqual({ '02': '초등학교', '03': '중학교', '04': '고등학교' });
  });
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `pnpm exec dotenv -e .env.test -- vitest run tests/lib/schoolinfo-client.test.ts`
Expected: FAIL — `Cannot find module '@/lib/schoolinfo/client'`

- [ ] **Step 4: Implement**

```ts
// lib/schoolinfo/client.ts
/**
 * 학교알리미 OpenAPI(https://www.schoolinfo.go.kr/openApi.do). 2026-01-01 이후 가입 키는 시도 전체·학교급 전체
 * 호출이 막혀 시군구 × 학교급 단위로 부른다. 실패 메시지 중 '최근 3년'·'공시되지 않은'·'FileInfo Empty'는 정상 건너뜀.
 * 설계: docs/superpowers/specs/2026-12-03-school-edu-env-design.md
 */
import codes from './sgg-codes.json';

export type KindCode = '02' | '03' | '04';
export const KIND_NAME: Record<KindCode, string> = { '02': '초등학교', '03': '중학교', '04': '고등학교' };
export const SGG_CODES = codes as { sido: string; sgg: string; sidoName: string; sggName: string }[];

export type BasicRow = { schulCode: string; name: string; eduOffice: string; kind: KindCode; lat: number | null; lng: number | null };
export type StatRow = {
  schulCode: string; year: number; students: number | null; classes: number | null; teachers: number | null;
  perClass: number | null; perTeacher: number | null; grades: number[];
};
export type Fetcher = (params: Record<string, string>) => Promise<unknown>;
export type CallOutcome =
  | { status: 'ok'; list: Record<string, unknown>[] }
  | { status: 'skipped'; reason: string }
  | { status: 'error'; reason: string };

const SKIP = [/최근 3년/, /공시되지 않은/, /FileInfo Empty/];

export function classify(json: unknown): CallOutcome {
  const d = (json ?? {}) as { resultCode?: unknown; resultMsg?: unknown; list?: unknown };
  if (typeof json === 'object' && d.resultCode === 'success' && Array.isArray(d.list)) {
    return { status: 'ok', list: d.list as Record<string, unknown>[] };
  }
  const reason = typeof d.resultMsg === 'string' ? d.resultMsg : `unexpected response: ${String(json).slice(0, 80)}`;
  return SKIP.some((r) => r.test(reason)) ? { status: 'skipped', reason } : { status: 'error', reason };
}

const num = (v: unknown): number | null => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v))) return Number(v);
  return null;
};
const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');

export function parseBasic(list: Record<string, unknown>[], kind: KindCode): BasicRow[] {
  return list
    .map((r) => ({ schulCode: str(r.SCHUL_CODE), name: str(r.SCHUL_NM), eduOffice: str(r.ATPT_OFCDC_ORG_NM), kind, lat: num(r.LTTUD), lng: num(r.LGTUD) }))
    .filter((r) => r.schulCode && r.name);
}

export function parseStat(list: Record<string, unknown>[], year: number, kind: KindCode): StatRow[] {
  const nGrades = kind === '02' ? 6 : 3;
  return list
    .filter((r) => str(r.SCHUL_CODE))
    .map((r) => ({
      schulCode: str(r.SCHUL_CODE), year,
      students: num(r.COL_S_SUM), classes: num(r.COL_C_SUM), teachers: num(r.TEACH_CNT),
      perClass: num(r.COL_SUM), perTeacher: num(r.TEACH_CAL),
      grades: Array.from({ length: nGrades }, (_, i) => num(r[`COL_S${i + 1}`]) ?? 0),
    }));
}

export async function callWithRetry(fetcher: Fetcher, params: Record<string, string>, retryDelayMs = 1000): Promise<CallOutcome> {
  let last: CallOutcome = { status: 'error', reason: 'not called' };
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      last = classify(await fetcher(params));
    } catch (err) {
      last = { status: 'error', reason: String(err) };
    }
    if (last.status !== 'error') return last;
    if (attempt === 0 && retryDelayMs > 0) await new Promise((r) => setTimeout(r, retryDelayMs));
  }
  return last;
}

export function httpFetcher(apiKey: string): Fetcher {
  return async (params) => {
    const qs = new URLSearchParams({ apiKey, ...params });
    const res = await fetch(`https://www.schoolinfo.go.kr/openApi.do?${qs}`, { signal: AbortSignal.timeout(20_000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  };
}
```

- [ ] **Step 5: Run test to verify it passes** — same command. Expected: PASS. 그리고 `grep -c "fa50" lib/schoolinfo/*` → 0(키 없음 확인).

- [ ] **Step 6: Commit**

```bash
git add lib/schoolinfo/client.ts lib/schoolinfo/sgg-codes.json tests/lib/schoolinfo-client.test.ts
git commit -m "feat(school): 학교알리미 클라이언트 — 응답 분류·파싱·재시도 + 시군구 코드"
git show --stat HEAD
```

---

### Task 2: 매칭 + `SchoolInfoStat` 테이블 + 수집 러너 + 잡·타이머

**Files:**
- Create: `lib/schoolinfo/match.ts`, `prisma/migrations/20261203000000_add_school_info_stat/migration.sql`, `scripts/ingest/schoolinfo/runner.ts`
- Modify: `prisma/schema.prisma`, `deploy/run-etl.sh`, `deploy/systemd/install-timers.sh`, `deploy/.env.production.example`
- Test: `tests/lib/schoolinfo-match.test.ts`, `tests/integration/schoolinfo-runner.test.ts`, `tests/ops/schoolinfo-etl-wiring.test.ts`

**Interfaces:**
- Consumes: Task 1 전부
- Produces:
  - `type SchoolCand = { id: bigint; name: string; eduOffice: string | null; schoolKind: string | null; lat: number | null; lng: number | null }`
  - `buildIndex(schools: SchoolCand[]): Map<string, SchoolCand[]>`, `matchSchool(b: BasicRow, index): { schoolId: bigint } | { reason: 'none' | 'ambiguous' }`
  - `runSchoolInfo(fetcher: Fetcher, opts: { years: number[]; sggCodes: typeof SGG_CODES; sleepMs: number }): Promise<SchoolInfoResult>` where `SchoolInfoResult = { basic: number; matched: number; none: number; ambiguous: number; rows: number; calls: number; errors: number; skipped: number }`
  - Prisma `SchoolInfoStat`

- [ ] **Step 1: Write the failing match test**

```ts
// tests/lib/schoolinfo-match.test.ts
import { describe, it, expect } from 'vitest';
import { buildIndex, matchSchool, type SchoolCand } from '@/lib/schoolinfo/match';
import type { BasicRow } from '@/lib/schoolinfo/client';

const cand = (id: number, name: string, lat: number | null = null, lng: number | null = null, kind = '초등학교', edu = '서울특별시교육청'): SchoolCand =>
  ({ id: BigInt(id), name, eduOffice: edu, schoolKind: kind, lat, lng });
const b = (name: string, lat: number | null = null, lng: number | null = null, kind: BasicRow['kind'] = '02', edu = '서울특별시교육청'): BasicRow =>
  ({ schulCode: 'S1', name, eduOffice: edu, kind, lat, lng });

describe('matchSchool', () => {
  // 운영 실측: '서울가양초등학교'는 우리 DB 주소가 '서울 강서구…'(약칭)여도 이름+교육청으로 잡힌다
  const idx = buildIndex([
    cand(330, '서울가양초등학교'),
    cand(1, '중앙초등학교', 37.50, 127.00), cand(2, '중앙초등학교', 37.60, 127.10),
    cand(3, '동명중학교', 37.5, 127.0, '중학교'), cand(4, '동명중학교', 37.5005, 127.0, '중학교'),
  ]);
  it('유일하면 매칭(공백 차이 무시)', () => expect(matchSchool(b('서울 가양초등학교'), idx)).toEqual({ schoolId: 330n }));
  it('동명: 500m 안 후보가 정확히 1곳이면 매칭', () => expect(matchSchool(b('중앙초등학교', 37.501, 127.0), idx)).toEqual({ schoolId: 1n }));
  it('동명: 둘 다 가깝거나 좌표 없으면 매칭 안 함', () => {
    expect(matchSchool(b('동명중학교', 37.5002, 127.0, '03'), idx)).toEqual({ reason: 'ambiguous' });
    expect(matchSchool(b('중앙초등학교'), idx)).toEqual({ reason: 'ambiguous' });
  });
  it('학교급·교육청이 다르면 매칭 안 함(유사 매칭 금지)', () => {
    expect(matchSchool(b('서울가양초등학교', null, null, '03'), idx)).toEqual({ reason: 'none' });
    expect(matchSchool(b('서울가양초등학교', null, null, '02', '경기도교육청'), idx)).toEqual({ reason: 'none' });
    expect(matchSchool(b('가양초등학교'), idx)).toEqual({ reason: 'none' });
  });
});
```

- [ ] **Step 2: Run — FAIL** (`Cannot find module '@/lib/schoolinfo/match'`): `pnpm exec dotenv -e .env.test -- vitest run tests/lib/schoolinfo-match.test.ts`

- [ ] **Step 3: Implement match**

```ts
// lib/schoolinfo/match.ts
/** 학교알리미 → School 매칭. 학교명+시도교육청+학교급 정확 일치(공백 무시), 동명은 500m 안 유일 후보만. 유사 매칭 금지. */
import { KIND_NAME, type BasicRow } from './client';

export type SchoolCand = { id: bigint; name: string; eduOffice: string | null; schoolKind: string | null; lat: number | null; lng: number | null };

const n = (s: string | null) => (s ?? '').replace(/\s+/g, '');
const key = (name: string, edu: string | null, kind: string | null) => `${n(name)}|${n(edu)}|${kind ?? ''}`;
export const SAME_NAME_RADIUS_M = 500;

export function buildIndex(schools: SchoolCand[]): Map<string, SchoolCand[]> {
  const m = new Map<string, SchoolCand[]>();
  for (const s of schools) {
    const k = key(s.name, s.eduOffice, s.schoolKind);
    const list = m.get(k) ?? [];
    list.push(s);
    m.set(k, list);
  }
  return m;
}

function meters(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const R = 6371000, rad = Math.PI / 180;
  const dLat = (bLat - aLat) * rad, dLng = (bLng - aLng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(aLat * rad) * Math.cos(bLat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function matchSchool(b: BasicRow, index: Map<string, SchoolCand[]>): { schoolId: bigint } | { reason: 'none' | 'ambiguous' } {
  const cands = index.get(key(b.name, b.eduOffice, KIND_NAME[b.kind])) ?? [];
  if (cands.length === 0) return { reason: 'none' };
  if (cands.length === 1) return { schoolId: cands[0].id };
  if (b.lat == null || b.lng == null) return { reason: 'ambiguous' };
  const near = cands.filter((c) => c.lat != null && c.lng != null && meters(b.lat!, b.lng!, c.lat, c.lng) <= SAME_NAME_RADIUS_M);
  return near.length === 1 ? { schoolId: near[0].id } : { reason: 'ambiguous' };
}
```

Run match test → PASS.

- [ ] **Step 4: 스키마 + 마이그레이션**

`prisma/schema.prisma` — `model School`의 `updatedAt` 줄 다음에 `infoStats SchoolInfoStat[]` 추가, 그리고 파일의 `model School { … }` 블록 바로 다음에:

```prisma
/// 학교알리미 공시(학년별·학급별 학생수, apiType 09). 학교 × 공시연도, 과거 연도 누적. 수집: scripts/ingest/schoolinfo
model SchoolInfoStat {
  schoolId   BigInt
  school     School   @relation(fields: [schoolId], references: [id], onDelete: Cascade)
  year       Int
  schulCode  String   @db.VarChar(20)
  students   Int?
  classes    Int?
  teachers   Int?
  perClass   Float?
  perTeacher Float?
  /// 학년별 학생(초 6칸, 중·고 3칸, 값 없으면 0)
  grades     Int[]    @default([])
  fetchedAt  DateTime

  @@id([schoolId, year])
}
```

`prisma/migrations/20261203000000_add_school_info_stat/migration.sql`:

```sql
-- CreateTable
CREATE TABLE "SchoolInfoStat" (
    "schoolId" BIGINT NOT NULL,
    "year" INTEGER NOT NULL,
    "schulCode" VARCHAR(20) NOT NULL,
    "students" INTEGER,
    "classes" INTEGER,
    "teachers" INTEGER,
    "perClass" DOUBLE PRECISION,
    "perTeacher" DOUBLE PRECISION,
    "grades" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
    "fetchedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SchoolInfoStat_pkey" PRIMARY KEY ("schoolId","year")
);

-- AddForeignKey
ALTER TABLE "SchoolInfoStat" ADD CONSTRAINT "SchoolInfoStat_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;
```

로컬(테스트·개발 공용 docker DB)에 적용하고 스키마와 일치 확인:

```bash
pnpm exec prisma generate
pnpm exec dotenv -e .env.test -- prisma db execute --file prisma/migrations/20261203000000_add_school_info_stat/migration.sql --schema prisma/schema.prisma
pnpm exec dotenv -e .env.test -- prisma migrate diff --from-url "$(grep -E '^DATABASE_URL' .env.test | sed -E 's/^DATABASE_URL=\"(.*)\"$/\1/')" --to-schema-datamodel prisma/schema.prisma --script | grep -i "SchoolInfoStat" || echo "SCHEMA_MATCH"
```
Expected: `SCHEMA_MATCH` (새 테이블에 대한 차이 없음)

- [ ] **Step 5: Write the failing runner integration test**

```ts
// tests/integration/schoolinfo-runner.test.ts
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { prisma } from '@/lib/db';
import { runSchoolInfo } from '@/scripts/ingest/schoolinfo/runner';
import type { Fetcher } from '@/lib/schoolinfo/client';

const SGG = [{ sido: '88', sgg: '88881', sidoName: '테스트시', sggName: '테스트구' }];
let calls: Record<string, string>[] = [];
// 가짜 학교알리미: 초등만 응답. 2024년은 '최근 3년' 밖(건너뜀), 중·고는 FileInfo Empty.
const fake: Fetcher = async (p) => {
  calls.push(p);
  if (p.schulKndCode !== '02') return { resultCode: 'fail', resultMsg: '정보를 가져오는데 실패했습니다.(FileInfo Empty)' };
  if (p.apiType === '0') return { resultCode: 'success', list: [
    { SCHUL_CODE: 'S-A', SCHUL_NM: '테스트초등학교', ATPT_OFCDC_ORG_NM: '테스트교육청', SCHUL_KND_SC_CODE: '02', LTTUD: 37.5, LGTUD: 127 },
    { SCHUL_CODE: 'S-X', SCHUL_NM: '없는초등학교', ATPT_OFCDC_ORG_NM: '테스트교육청', SCHUL_KND_SC_CODE: '02' },
  ] };
  if (p.pbanYr === '2024') return { resultCode: 'fail', resultMsg: '오픈API는 최근 3년동안의 데이터만 제공합니다.' };
  const s = p.pbanYr === '2025' ? 500 : 480;
  return { resultCode: 'success', list: [
    { SCHUL_CODE: 'S-A', COL_S_SUM: s, COL_C_SUM: 20, TEACH_CNT: 30, COL_SUM: s / 20, TEACH_CAL: s / 30, COL_S1: 80 },
    { SCHUL_CODE: 'S-X', COL_S_SUM: 1 },
  ] };
};

describe('runSchoolInfo', () => {
  let schoolId: bigint;
  beforeAll(async () => {
    await prisma.school.deleteMany({ where: { sourceId: { startsWith: 'UT-SI-' } } });
    schoolId = (await prisma.school.create({ data: { sourceId: 'UT-SI-A', name: '테스트초등학교', address: '테스트시 테스트구 1', schoolKind: '초등학교', eduOffice: '테스트교육청', sigunguCode: '88881' } })).id;
  });
  afterAll(async () => { await prisma.school.deleteMany({ where: { sourceId: { startsWith: 'UT-SI-' } } }); });

  it('매칭된 학교만 연도별로 쌓고, 건너뜀·미매칭을 센다', async () => {
    calls = [];
    const r = await runSchoolInfo(fake, { years: [2024, 2025, 2026], sggCodes: SGG, sleepMs: 0 });
    expect(r).toMatchObject({ basic: 2, matched: 1, none: 1, ambiguous: 0, rows: 2, errors: 0 });
    // 초: 기본정보 1 + 공시 3(2024는 '최근 3년' 밖 → 건너뜀). 중·고: 기본정보가 FileInfo Empty → 그 학교급 공시 호출 안 함
    expect(r.skipped).toBe(1 + 2);
    expect(calls).toHaveLength(4 + 1 + 1);
    const rows = await prisma.schoolInfoStat.findMany({ where: { schoolId }, orderBy: { year: 'asc' } });
    expect(rows.map((x) => [x.year, x.students, x.grades])).toEqual([[2025, 500, [80, 0, 0, 0, 0, 0]], [2026, 480, [80, 0, 0, 0, 0, 0]]]);
  });

  it('다시 돌려도 과거 연도는 남고 값만 갱신', async () => {
    await prisma.schoolInfoStat.create({ data: { schoolId, year: 2023, schulCode: 'S-A', students: 520, grades: [], fetchedAt: new Date() } });
    await runSchoolInfo(fake, { years: [2025, 2026], sggCodes: SGG, sleepMs: 0 });
    expect((await prisma.schoolInfoStat.findMany({ where: { schoolId } })).map((x) => x.year).sort()).toEqual([2023, 2025, 2026]);
  });
});
```

Run: `pnpm exec dotenv -e .env.test -- vitest run tests/integration/schoolinfo-runner.test.ts --no-file-parallelism` → FAIL (module missing).

- [ ] **Step 6: Implement runner**

```ts
// scripts/ingest/schoolinfo/runner.ts
/**
 * 학교알리미 → SchoolInfoStat. 시군구 256 × 학교급 3 × (기본정보 1 + 공시 최근 3년) ≈ 3,100호출. 매월 3일(run-etl.sh schoolinfo).
 *   SCHOOLINFO_API_KEY 필요. 화면은 DB만 읽는다.
 */
import { prisma } from '@/lib/db';
import { logger } from '@/lib/logger';
import { notify } from '@/scripts/ingest/notify';
import {
  callWithRetry, httpFetcher, parseBasic, parseStat, SGG_CODES, type Fetcher, type KindCode,
} from '@/lib/schoolinfo/client';
import { buildIndex, matchSchool, type SchoolCand } from '@/lib/schoolinfo/match';

export const SCHOOLINFO_SOURCE = 'schoolinfo';
const KINDS: KindCode[] = ['02', '03', '04'];
export type SchoolInfoResult = { basic: number; matched: number; none: number; ambiguous: number; rows: number; calls: number; errors: number; skipped: number };

export async function runSchoolInfo(
  fetcher: Fetcher,
  opts: { years: number[]; sggCodes: typeof SGG_CODES; sleepMs: number },
): Promise<SchoolInfoResult> {
  const schools = await prisma.$queryRaw<SchoolCand[]>`
    SELECT id, name, "eduOffice", "schoolKind",
      CASE WHEN location IS NULL THEN NULL ELSE ST_Y(location::geometry) END AS lat,
      CASE WHEN location IS NULL THEN NULL ELSE ST_X(location::geometry) END AS lng
    FROM "School" WHERE "schoolKind" IN ('초등학교', '중학교', '고등학교')
  `;
  const index = buildIndex(schools);
  const r: SchoolInfoResult = { basic: 0, matched: 0, none: 0, ambiguous: 0, rows: 0, calls: 0, errors: 0, skipped: 0 };
  const fetchedAt = new Date();
  const pause = () => (opts.sleepMs > 0 ? new Promise((res) => setTimeout(res, opts.sleepMs)) : Promise.resolve());

  for (const { sido, sgg } of opts.sggCodes) {
    for (const kind of KINDS) {
      const base = { sidoCode: sido, sggCode: sgg, schulKndCode: kind };
      r.calls++;
      const b = await callWithRetry(fetcher, { ...base, apiType: '0' });
      await pause();
      if (b.status !== 'ok') {
        if (b.status === 'skipped') r.skipped++;
        else r.errors++;
        continue;
      }
      const idByCode = new Map<string, bigint>();
      for (const row of parseBasic(b.list, kind)) {
        r.basic++;
        const m = matchSchool(row, index);
        if ('schoolId' in m) { r.matched++; idByCode.set(row.schulCode, m.schoolId); } else r[m.reason]++;
      }
      for (const year of opts.years) {
        r.calls++;
        const s = await callWithRetry(fetcher, { ...base, apiType: '09', pbanYr: String(year) });
        await pause();
        if (s.status !== 'ok') {
          if (s.status === 'skipped') r.skipped++;
          else r.errors++;
          continue;
        }
        const ups = parseStat(s.list, year, kind).flatMap((st) => {
          const schoolId = idByCode.get(st.schulCode);
          if (!schoolId) return [];
          const data = { schulCode: st.schulCode, students: st.students, classes: st.classes, teachers: st.teachers, perClass: st.perClass, perTeacher: st.perTeacher, grades: st.grades, fetchedAt };
          return [prisma.schoolInfoStat.upsert({ where: { schoolId_year: { schoolId, year } }, create: { schoolId, year, ...data }, update: data })];
        });
        if (ups.length) { await prisma.$transaction(ups); r.rows += ups.length; }
      }
    }
  }
  return r;
}

async function main(): Promise<void> {
  const apiKey = process.env.SCHOOLINFO_API_KEY;
  const run = await prisma.ingestionRun.create({ data: { source: SCHOOLINFO_SOURCE, targetKey: 'monthly', status: 'RUNNING' } });
  try {
    if (!apiKey) throw new Error('SCHOOLINFO_API_KEY 미설정');
    const y = new Date().getUTCFullYear();
    const r = await runSchoolInfo(httpFetcher(apiKey), { years: [y - 2, y - 1, y], sggCodes: SGG_CODES, sleepMs: 300 });
    const unmatched = r.basic ? (r.none + r.ambiguous) / r.basic : 1;
    const ok = r.rows > 0 && unmatched <= 0.1 && r.errors <= r.calls * 0.05;
    await prisma.ingestionRun.update({
      where: { id: run.id },
      data: { status: ok ? 'OK' : 'ERROR', rowsUpserted: r.rows, finishedAt: new Date(), errorMessage: ok ? null : JSON.stringify(r) },
    });
    await notify(ok ? 'info' : 'warn', `schoolinfo ${ok ? '완료' : '확인 필요'}`, { ...r, unmatchedRate: Math.round(unmatched * 1000) / 10 });
    if (!ok) process.exitCode = 1;
  } catch (err) {
    await prisma.ingestionRun.update({ where: { id: run.id }, data: { status: 'ERROR', errorMessage: String(err), finishedAt: new Date() } });
    logger.error({ err }, 'schoolinfo failed');
    await notify('error', 'schoolinfo failed', { err: String(err) });
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

if (process.argv[1] && process.argv[1].includes('schoolinfo/runner')) {
  main().catch((err) => { logger.error({ err }, 'schoolinfo runner fatal'); process.exit(1); });
}
```

Run integration test → PASS.

- [ ] **Step 7: 잡·타이머·env — test first**

```ts
// tests/ops/schoolinfo-etl-wiring.test.ts
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const etl = readFileSync('deploy/run-etl.sh', 'utf8');
const timers = readFileSync('deploy/systemd/install-timers.sh', 'utf8');
const envEx = readFileSync('deploy/.env.production.example', 'utf8');

describe('schoolinfo ETL 배선', () => {
  it('수집 후 스냅샷, 수집 실패면 스냅샷 안 함', () => {
    const arm = etl.slice(etl.indexOf('schoolinfo)'), etl.indexOf(';;', etl.indexOf('schoolinfo)')));
    expect(arm).toMatch(/scripts\/ingest\/schoolinfo\/runner\.ts \|\| exit \$\?/);
    expect(arm.indexOf('runner.ts')).toBeLessThan(arm.indexOf('scripts/school/refresh-edu-snapshot.ts'));
  });
  it('타이머 매월 3일 03:00 UTC, 설치 직후 start 목록에도', () => {
    expect(timers).toContain('schoolinfo|*-*-03 03:00:00');
    expect(timers.split('\n').find((l) => l.startsWith('sudo systemctl start'))!).toContain('imjang-etl@schoolinfo.timer');
  });
  it('env 예시에 키 이름만', () => expect(envEx).toMatch(/^SCHOOLINFO_API_KEY=$/m));
});
```

Run → FAIL. 그다음:

`deploy/run-etl.sh` — `content-score-daily)` 줄 바로 앞에:

```bash
  schoolinfo)
    # 학교알리미 공시(학생·학급·교원) 수집 → 학교 상세 교육환경 비교 스냅샷. SCHOOLINFO_API_KEY 필요
    $DC pnpm tsx scripts/ingest/schoolinfo/runner.ts || exit $?
    $DC pnpm tsx scripts/school/refresh-edu-snapshot.ts ;;
```

`deploy/systemd/install-timers.sh` — JOBS의 `content-score-weekly|*-*-02 04:30:00` 다음 줄에 `schoolinfo|*-*-03 03:00:00`, `sudo systemctl start …` 줄 끝에 ` imjang-etl@schoolinfo.timer`.

`deploy/.env.production.example` — `NEIS_API_KEY=` 다음 줄에 `SCHOOLINFO_API_KEY=`.

Run ops test + `bash -n deploy/run-etl.sh` → PASS(스냅샷 스크립트는 Task 4에서 생성 — 이 테스트는 문자열만 본다).

- [ ] **Step 8: Commit** (마이그레이션은 새 폴더만)

```bash
git add lib/schoolinfo/match.ts prisma/schema.prisma prisma/migrations/20261203000000_add_school_info_stat scripts/ingest/schoolinfo/runner.ts deploy/run-etl.sh deploy/systemd/install-timers.sh deploy/.env.production.example tests/lib/schoolinfo-match.test.ts tests/integration/schoolinfo-runner.test.ts tests/ops/schoolinfo-etl-wiring.test.ts
git commit -m "feat(school): 학교알리미 매칭·SchoolInfoStat·월간 수집 잡"
git show --stat HEAD
```

---

### Task 3: 순수 블록 판정 `lib/school-edu/blocks.ts`

**Files:** Create `lib/school-edu/blocks.ts`; Test `tests/lib/school-edu-blocks.test.ts`

**Interfaces:**
- Produces:
  - `type Dist = { n: number; min: number; median: number; max: number }`
  - `type SchoolKindStats = { n: number; perClass?: Dist; perTeacher?: Dist; change?: Dist; zone?: Dist }`
  - `type SchoolEduSnapshot = { label: string; byKind: Record<string, SchoolKindStats>; zoneById: Record<string, number> }`
  - `type StatLike = { year: number; students: number | null; perClass: number | null; perTeacher: number | null; grades: number[] }`
  - `type SchoolEduBlock = { kind: 'perClass' | 'perTeacher'; value: number; dist: Dist | null } | { kind: 'trend'; change: number; years: { year: number; students: number }[]; dist: Dist | null } | { kind: 'grades'; grades: { label: string; count: number }[] } | { kind: 'zone'; count: number; dist: Dist | null }`
  - `studentChange(stats: StatLike[]): { change: number; years: { year: number; students: number }[] } | null`
  - `schoolEduBlocks(school: { id: bigint; schoolKind: string | null }, stats: StatLike[], snap: SchoolEduSnapshot | null): { scope: string | null; n: number | null; year: number | null; blocks: SchoolEduBlock[] } | null`
  - `cmpWord(v, median): '중앙값보다 많음' | '중앙값보다 적음' | '중앙값과 비슷'`, `fmt1(v)`, `signed(v)` ("+1.2" / "−3.4")

- [ ] **Step 1: Write the failing test**

```ts
// tests/lib/school-edu-blocks.test.ts
import { describe, it, expect } from 'vitest';
import { studentChange, schoolEduBlocks, cmpWord, fmt1, signed, type SchoolEduSnapshot, type StatLike } from '@/lib/school-edu/blocks';

// 학교알리미 실측(서울수명초, 2024~2026 공시)
const sumyeong: StatLike[] = [
  { year: 2024, students: 843, perClass: 19.2, perTeacher: 16.2, grades: [] },
  { year: 2025, students: 742, perClass: 20.6, perTeacher: 17.3, grades: [] },
  { year: 2026, students: 656, perClass: 18.7, perTeacher: 16, grades: [82, 94, 102, 129, 121, 124] },
];
const snap: SchoolEduSnapshot = {
  label: '강서구',
  byKind: { 초등학교: {
    n: 35,
    perClass: { n: 35, min: 8.2, median: 18.2, max: 29.5 },
    perTeacher: { n: 35, min: 7, median: 15.4, max: 29.5 },
    change: { n: 35, min: -40, median: -14.3, max: 12 },
    zone: { n: 34, min: 4, median: 13.5, max: 48 },
  } },
  zoneById: { '9001': 7 },
};
const school = { id: 9001n, schoolKind: '초등학교' };

describe('studentChange', () => {
  it('가장 이른 연도 → 최신', () => {
    const c = studentChange(sumyeong)!;
    expect(fmt1(c.change)).toBe('-22.2');
    expect(c.years.map((y) => y.year)).toEqual([2024, 2025, 2026]);
  });
  it('공시 1개 연도·학생 0/null이면 없음', () => {
    expect(studentChange([sumyeong[2]])).toBeNull();
    expect(studentChange([{ ...sumyeong[0], students: 0 }, { ...sumyeong[2], students: null }])).toBeNull();
  });
});

describe('schoolEduBlocks', () => {
  it('수명초 — 5블록', () => {
    const r = schoolEduBlocks(school, sumyeong, snap)!;
    expect(r).toMatchObject({ scope: '강서구 초등학교', n: 35, year: 2026 });
    expect(r.blocks.map((b) => b.kind)).toEqual(['perClass', 'perTeacher', 'trend', 'grades', 'zone']);
    expect(r.blocks[0]).toEqual({ kind: 'perClass', value: 18.7, dist: snap.byKind['초등학교'].perClass });
    expect(r.blocks[3]).toEqual({ kind: 'grades', grades: [82, 94, 102, 129, 121, 124].map((c, i) => ({ label: `${i + 1}학년`, count: c })) });
    expect(r.blocks[4]).toEqual({ kind: 'zone', count: 7, dist: snap.byKind['초등학교'].zone });
  });
  it('스냅샷 없음(시군구 코드 없음) → 비교 없이 자기 값·추이·학년', () => {
    const r = schoolEduBlocks(school, sumyeong, null)!;
    expect(r.scope).toBeNull();
    expect(r.blocks.map((b) => b.kind)).toEqual(['perClass', 'perTeacher', 'trend', 'grades']);
    expect(r.blocks.every((b) => !('dist' in b) || b.dist === null)).toBe(true);
  });
  it('중학교는 학구도 블록 없음, 공시 없고 학구도도 없으면 null', () => {
    expect(schoolEduBlocks({ id: 9001n, schoolKind: '중학교' }, sumyeong, snap)!.blocks.some((b) => b.kind === 'zone')).toBe(false);
    expect(schoolEduBlocks({ id: 1n, schoolKind: '초등학교' }, [], snap)).toBeNull();
  });
  it('공시가 없어도 학구도만 있으면 카드', () => {
    expect(schoolEduBlocks(school, [], snap)!.blocks.map((b) => b.kind)).toEqual(['zone']);
  });
  it('손상 payload는 비교만 숨김', () => {
    const bad = { label: '강서구', byKind: { 초등학교: { n: 35, perClass: { n: 35 } } }, zoneById: { '9001': 'x' } } as unknown as SchoolEduSnapshot;
    const r = schoolEduBlocks(school, sumyeong, bad)!;
    expect(r.blocks[0]).toEqual({ kind: 'perClass', value: 18.7, dist: null });
    expect(r.blocks.some((b) => b.kind === 'zone')).toBe(false);
  });
});

describe('표시 보조', () => {
  it('비교어·부호', () => {
    expect(cmpWord(29.9, 22.8)).toBe('중앙값보다 많음');
    expect(cmpWord(24.1, 24.1)).toBe('중앙값과 비슷');
    expect(signed(-22.24)).toBe('−22.2');
    expect(signed(3)).toBe('+3.0');
  });
});
```

- [ ] **Step 2: Run — FAIL**: `pnpm exec dotenv -e .env.test -- vitest run tests/lib/school-edu-blocks.test.ts`

- [ ] **Step 3: Implement**

```ts
// lib/school-edu/blocks.ts
/**
 * 학교 상세 '교육환경' 카드 — 순수 판정(카드·스냅샷·목록 점수 공유). 설계: docs/superpowers/specs/2026-12-03-school-edu-env-design.md
 */
export type Dist = { n: number; min: number; median: number; max: number };
export type SchoolKindStats = { n: number; perClass?: Dist; perTeacher?: Dist; change?: Dist; zone?: Dist };
export type SchoolEduSnapshot = { label: string; byKind: Record<string, SchoolKindStats>; zoneById: Record<string, number> };
export type StatLike = { year: number; students: number | null; perClass: number | null; perTeacher: number | null; grades: number[] };
export type SchoolEduBlock =
  | { kind: 'perClass' | 'perTeacher'; value: number; dist: Dist | null }
  | { kind: 'trend'; change: number; years: { year: number; students: number }[]; dist: Dist | null }
  | { kind: 'grades'; grades: { label: string; count: number }[] }
  | { kind: 'zone'; count: number; dist: Dist | null };

export const MIN_GROUP = 3;
const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
function cmpDist(d: unknown): Dist | null {
  const x = d as Partial<Dist> | null | undefined;
  return x && [x.n, x.min, x.median, x.max].every(finite) && (x.n as number) >= MIN_GROUP ? (x as Dist) : null;
}

export function studentChange(stats: StatLike[]): { change: number; years: { year: number; students: number }[] } | null {
  const years = stats
    .filter((s) => finite(s.students) && (s.students as number) > 0)
    .map((s) => ({ year: s.year, students: s.students as number }))
    .sort((a, b) => a.year - b.year);
  if (years.length < 2) return null;
  const first = years[0].students;
  return { change: ((years[years.length - 1].students - first) / first) * 100, years };
}

export function schoolEduBlocks(
  school: { id: bigint; schoolKind: string | null },
  stats: StatLike[],
  snap: SchoolEduSnapshot | null,
): { scope: string | null; n: number | null; year: number | null; blocks: SchoolEduBlock[] } | null {
  const kind = school.schoolKind ?? '';
  const g = snap && typeof snap.label === 'string' ? snap.byKind?.[kind] : undefined;
  const latest = [...stats].sort((a, b) => b.year - a.year)[0] ?? null;
  const blocks: SchoolEduBlock[] = [];

  if (latest && finite(latest.perClass)) blocks.push({ kind: 'perClass', value: latest.perClass, dist: cmpDist(g?.perClass) });
  if (latest && finite(latest.perTeacher)) blocks.push({ kind: 'perTeacher', value: latest.perTeacher, dist: cmpDist(g?.perTeacher) });
  const ch = studentChange(stats);
  if (ch) blocks.push({ kind: 'trend', change: ch.change, years: ch.years, dist: cmpDist(g?.change) });
  if (latest && latest.grades.some((c) => c > 0)) {
    blocks.push({ kind: 'grades', grades: latest.grades.map((count, i) => ({ label: `${i + 1}학년`, count })) });
  }
  const zone = snap?.zoneById?.[String(school.id)];
  if (kind === '초등학교' && finite(zone)) blocks.push({ kind: 'zone', count: zone, dist: cmpDist(g?.zone) });

  if (blocks.length === 0) return null;
  return {
    scope: g ? `${snap!.label} ${kind}` : null,
    n: g && finite(g.n) ? g.n : null,
    year: latest?.year ?? null,
    blocks,
  };
}

export function cmpWord(v: number, median: number): '중앙값보다 많음' | '중앙값보다 적음' | '중앙값과 비슷' {
  if (v === median || Math.abs(v - median) < Math.abs(median) * 0.03) return '중앙값과 비슷';
  return v > median ? '중앙값보다 많음' : '중앙값보다 적음';
}

export function fmt1(v: number): string {
  return (Math.round(v * 10) / 10).toLocaleString('ko-KR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

/** 증감 표시: 양수 '+', 음수 '−'(U+2212). */
export function signed(v: number): string {
  const r = Math.round(v * 10) / 10;
  return `${r > 0 ? '+' : r < 0 ? '−' : ''}${fmt1(Math.abs(r))}`;
}
```

- [ ] **Step 4: Run — PASS.**

- [ ] **Step 5: Commit**

```bash
git add lib/school-edu/blocks.ts tests/lib/school-edu-blocks.test.ts
git commit -m "feat(school): 교육환경 블록 판정 순수 모듈"
git show --stat HEAD
```

---

### Task 4: 비교 스냅샷(그룹 분포 + 학구도 단지 수)

**Files:** Create `lib/school-edu/snapshot.ts`, `scripts/school/refresh-edu-snapshot.ts`; Test `tests/integration/school-edu-snapshot.test.ts`

**Interfaces:**
- Consumes: Task 3 타입·`studentChange`·`MIN_GROUP`
- Produces: `SCHOOL_EDU_KEY_PREFIX = 'fac_sc_'`, `computeSchoolEduSnapshots(): Promise<Record<string, SchoolEduSnapshot>>`(키=School.sigunguCode), `writeSchoolEduSnapshots(): Promise<number>`, `readSchoolEduSnapshot(code: string | null)`

- [ ] **Step 1: Write the failing integration test**

```ts
// tests/integration/school-edu-snapshot.test.ts
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { prisma } from '@/lib/db';
import { SCHOOL_EDU_KEY_PREFIX, computeSchoolEduSnapshots, writeSchoolEduSnapshots, readSchoolEduSnapshot } from '@/lib/school-edu/snapshot';

const REGION = '8888300000'; const SGG = '88883'; const STALE = `${SCHOOL_EDU_KEY_PREFIX}88889`;
const pt = (lat: number, lng: number) => `ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)`;
const square = (lat: number, lng: number, d: number) =>
  `ST_Multi(ST_GeomFromText('POLYGON((${lng - d} ${lat - d}, ${lng + d} ${lat - d}, ${lng + d} ${lat + d}, ${lng - d} ${lat + d}, ${lng - d} ${lat - d}))', 4326))`;
const ids: bigint[] = [];

async function cleanup() {
  await prisma.$executeRawUnsafe(`DELETE FROM "SchoolZoneSchool" WHERE "hakgudoId" LIKE 'UT-SE-%'`);
  await prisma.$executeRawUnsafe(`DELETE FROM "SchoolZone" WHERE "hakgudoId" LIKE 'UT-SE-%'`);
  await prisma.$executeRawUnsafe(`DELETE FROM "Property" WHERE "nameNorm" LIKE 'UT-SE-%'`);
  await prisma.school.deleteMany({ where: { sourceId: { startsWith: 'UT-SE-' } } });
  await prisma.region.deleteMany({ where: { code: REGION } });
  await prisma.dashboardSnapshot.deleteMany({ where: { key: { startsWith: SCHOOL_EDU_KEY_PREFIX } } });
}

describe('학교 교육환경 스냅샷', () => {
  beforeAll(async () => {
    await cleanup();
    await prisma.region.create({ data: { code: REGION, sido: '테스트시', sigungu: '테스트구', fullName: '테스트시 테스트구', level: 2, sourceVersion: 'test' } });
    // 초등 3곳: 학급당 20/22/24, 교원당 15/16/17, 학생 변화 -10%/0%/+10%
    for (const [i, [pc, pt2, s0, s1]] of [[20, 15, 100, 90], [22, 16, 100, 100], [24, 17, 100, 110]].entries()) {
      const s = await prisma.school.create({ data: { sourceId: `UT-SE-${i}`, name: `UT초${i}`, address: '테스트시 테스트구', schoolKind: '초등학교', sigunguCode: SGG } });
      ids.push(s.id);
      await prisma.schoolInfoStat.createMany({ data: [
        { schoolId: s.id, year: 2025, schulCode: `C${i}`, students: s0, perClass: pc - 1, perTeacher: pt2 - 1, grades: [], fetchedAt: new Date() },
        { schoolId: s.id, year: 2026, schulCode: `C${i}`, students: s1, perClass: pc, perTeacher: pt2, grades: [], fetchedAt: new Date() },
      ] });
    }
    // 학구도: 학교0은 구역 2개(겹침) — 단지는 중복 없이. 학교1은 구역 1개, 학교2는 학구도 없음.
    await prisma.$executeRawUnsafe(`INSERT INTO "SchoolZone"("hakgudoId",name,kind,"baseDate",geom) VALUES
      ('UT-SE-Z1','z1','general','2026-01-01',${square(37.5, 127.0, 0.01)}),
      ('UT-SE-Z2','z2','general','2026-01-01',${square(37.505, 127.0, 0.01)}),
      ('UT-SE-Z3','z3','general','2026-01-01',${square(37.7, 127.2, 0.01)})`);
    await prisma.$executeRawUnsafe(`INSERT INTO "SchoolZoneSchool"("hakgudoId","schId","schoolName","eduOffice","schoolId","isPrimary") VALUES
      ('UT-SE-Z1','A','UT초0','테스트',${ids[0]},true), ('UT-SE-Z2','A','UT초0','테스트',${ids[0]},true), ('UT-SE-Z3','B','UT초1','테스트',${ids[1]},true)`);
    const apt = (name: string, lat: number, lng: number, tx: number) => prisma.$executeRawUnsafe(
      `INSERT INTO "Property"("propertyType",name,"nameNorm","regionCode",address,location,"txCount12m","updatedAt")
       VALUES ('APARTMENT',$1,$1,$2,'UT',${pt(lat, lng)}::geography,$3,now())`, name, REGION, tx);
    await apt('UT-SE-P1', 37.505, 127.0, 3); // Z1·Z2 겹침 안 — 1번만
    await apt('UT-SE-P2', 37.512, 127.0, 3); // Z2만
    await apt('UT-SE-P3', 37.5, 127.0, 0);   // 거래 없음 — 제외
    await apt('UT-SE-P4', 37.7, 127.2, 1);   // Z3
    await prisma.dashboardSnapshot.upsert({ where: { key: STALE }, create: { key: STALE, payload: {} }, update: {} });
  });
  afterAll(cleanup);

  it('그룹 분포(최신 연도)·변화율·학구도 단지 수', async () => {
    const s = (await computeSchoolEduSnapshots())[SGG];
    expect(s.label).toBe('테스트구');
    expect(s.byKind['초등학교']).toMatchObject({
      n: 3,
      perClass: { n: 3, min: 20, median: 22, max: 24 },
      perTeacher: { n: 3, min: 15, median: 16, max: 17 },
      change: { n: 3, min: -10, median: 0, max: 10 },
    });
    expect(s.zoneById).toEqual({ [String(ids[0])]: 2, [String(ids[1])]: 1 });
    expect(s.byKind['초등학교'].zone).toBeUndefined(); // 학구도 있는 학교 2곳 < 3
  });

  it('write/read, 옛 키 삭제', async () => {
    expect(await writeSchoolEduSnapshots()).toBeGreaterThanOrEqual(1);
    expect(await prisma.dashboardSnapshot.findUnique({ where: { key: STALE } })).toBeNull();
    expect((await readSchoolEduSnapshot(SGG))?.byKind['초등학교'].n).toBe(3);
    expect(await readSchoolEduSnapshot(null)).toBeNull();
  });
});
```

- [ ] **Step 2: Run — FAIL** (module missing): `pnpm exec dotenv -e .env.test -- vitest run tests/integration/school-edu-snapshot.test.ts --no-file-parallelism`

- [ ] **Step 3: Implement**

```ts
// lib/school-edu/snapshot.ts
import { cache } from 'react';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { studentChange, MIN_GROUP, type Dist, type SchoolEduSnapshot, type SchoolKindStats, type StatLike } from './blocks';

/**
 * 학교 상세 '교육환경' — School.sigunguCode별 스냅샷. schoolinfo 잡(매월 3일)이 수집 직후 계산.
 * 학구도 단지 수는 공원 카드와 같은 단지 기준(APARTMENT·redirect 아님·최근 12개월 거래), 학교별 DISTINCT.
 * 공간 조건은 geography 인덱스로 거른 뒤(ST_Intersects) 평면 포함(ST_Covers) — 강서 35곳 4.4s → 0.19s(운영 실측).
 */
export const SCHOOL_EDU_KEY_PREFIX = 'fac_sc_';
const keyFor = (code: string) => `${SCHOOL_EDU_KEY_PREFIX}${code}`;
const round4 = (v: number) => Math.round(v * 10000) / 10000;

function median(sorted: number[]): number {
  const m = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[m] : (sorted[m - 1] + sorted[m]) / 2;
}
function dist(values: number[]): Dist | undefined {
  if (values.length < MIN_GROUP) return undefined;
  const s = [...values].sort((a, b) => a - b);
  return { n: s.length, min: round4(s[0]), median: round4(median(s)), max: round4(s[s.length - 1]) };
}

type Row = StatLike & { schoolId: bigint; sigunguCode: string; schoolKind: string };

export async function computeSchoolEduSnapshots(): Promise<Record<string, SchoolEduSnapshot>> {
  const stats = await prisma.$queryRaw<Row[]>`
    SELECT s.id AS "schoolId", s."sigunguCode", s."schoolKind", t.year, t.students, t."perClass", t."perTeacher", t.grades
    FROM "SchoolInfoStat" t JOIN "School" s ON s.id = t."schoolId"
    WHERE s."sigunguCode" IS NOT NULL AND s."schoolKind" IS NOT NULL
  `;
  const zones = await prisma.$queryRaw<{ schoolId: bigint; sigunguCode: string; n: number }[]>`
    SELECT zs."schoolId", s."sigunguCode", count(DISTINCT p.id)::int AS n
    FROM "SchoolZoneSchool" zs
    JOIN "School" s ON s.id = zs."schoolId"
    JOIN "SchoolZone" g ON g."hakgudoId" = zs."hakgudoId"
    LEFT JOIN "Property" p ON p."propertyType" = 'APARTMENT' AND p."redirectToId" IS NULL AND p."txCount12m" > 0
      AND p.location IS NOT NULL AND ST_Intersects(p.location, g.geom::geography) AND ST_Covers(g.geom, p.location::geometry)
    WHERE zs."isPrimary" AND zs."schoolId" IS NOT NULL AND s."sigunguCode" IS NOT NULL
    GROUP BY zs."schoolId", s."sigunguCode"
  `;
  const labels = new Map(
    (await prisma.$queryRaw<{ code: string; sigungu: string }[]>`
      SELECT "sigunguCode" AS code, MIN(sigungu) AS sigungu FROM "Region"
      WHERE level = 2 AND "isAbolished" = false AND "sigunguCode" IS NOT NULL AND sigungu IS NOT NULL GROUP BY 1
    `).map((r) => [r.code, r.sigungu]),
  );

  // 학교별 연도 묶기
  const bySchool = new Map<string, { code: string; kind: string; stats: StatLike[] }>();
  for (const r of stats) {
    const k = String(r.schoolId);
    const e = bySchool.get(k) ?? { code: r.sigunguCode, kind: r.schoolKind, stats: [] };
    e.stats.push({ year: r.year, students: r.students, perClass: r.perClass, perTeacher: r.perTeacher, grades: r.grades });
    bySchool.set(k, e);
  }
  type Acc = { n: number; perClass: number[]; perTeacher: number[]; change: number[]; zone: number[] };
  const acc = new Map<string, Map<string, Acc>>(); // code → kind → acc
  const zoneById = new Map<string, Record<string, number>>();
  const get = (code: string, kind: string) => {
    let byKind = acc.get(code);
    if (!byKind) { byKind = new Map(); acc.set(code, byKind); }
    let a = byKind.get(kind);
    if (!a) { a = { n: 0, perClass: [], perTeacher: [], change: [], zone: [] }; byKind.set(kind, a); }
    return a;
  };
  for (const { code, kind, stats: st } of bySchool.values()) {
    const a = get(code, kind);
    a.n++;
    const latest = [...st].sort((x, y) => y.year - x.year)[0];
    if (latest.perClass != null) a.perClass.push(latest.perClass);
    if (latest.perTeacher != null) a.perTeacher.push(latest.perTeacher);
    const ch = studentChange(st);
    if (ch) a.change.push(ch.change);
  }
  const kinds = new Map(
    (await prisma.school.findMany({ where: { id: { in: zones.map((z) => z.schoolId) } }, select: { id: true, schoolKind: true } }))
      .map((s) => [String(s.id), s.schoolKind ?? '']),
  );
  for (const z of zones) {
    const m = zoneById.get(z.sigunguCode) ?? {};
    m[String(z.schoolId)] = Number(z.n);
    zoneById.set(z.sigunguCode, m);
    get(z.sigunguCode, kinds.get(String(z.schoolId)) ?? '').zone.push(Number(z.n));
  }

  const out: Record<string, SchoolEduSnapshot> = {};
  for (const [code, byKind] of acc) {
    const label = labels.get(code);
    if (!label) continue;
    const snap: SchoolEduSnapshot = { label, byKind: {}, zoneById: zoneById.get(code) ?? {} };
    for (const [kind, a] of byKind) {
      if (!kind) continue;
      const st: SchoolKindStats = { n: a.n };
      const pc = dist(a.perClass), ptc = dist(a.perTeacher), ch = dist(a.change), zn = dist(a.zone);
      if (pc) st.perClass = pc;
      if (ptc) st.perTeacher = ptc;
      if (ch) st.change = ch;
      if (zn) st.zone = zn;
      snap.byKind[kind] = st;
    }
    out[code] = snap;
  }
  return out;
}

export async function writeSchoolEduSnapshots(): Promise<number> {
  const snaps = await computeSchoolEduSnapshots();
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
  await prisma.dashboardSnapshot.deleteMany({ where: { key: { startsWith: SCHOOL_EDU_KEY_PREFIX, notIn: codes.map(keyFor) } } });
  return codes.length;
}

export const readSchoolEduSnapshot = cache(async (code: string | null): Promise<SchoolEduSnapshot | null> => {
  if (!code) return null;
  const row = await prisma.dashboardSnapshot.findUnique({ where: { key: keyFor(code) } });
  return (row?.payload as unknown as SchoolEduSnapshot) ?? null;
});
```

> 주의(테스트 기대값과 맞추기): 학교2(학구도 없음)는 `zone` 배열에 안 들어가고, 학교0·1만 들어가 `zone` n=2 < 3 → `zone` 없음. 학교0의 단지는 P1(겹침 1회)·P2 = 2, 학교1은 P4 = 1.

```ts
// scripts/school/refresh-edu-snapshot.ts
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
```

- [ ] **Step 4: Run — PASS.**

- [ ] **Step 5: Commit**

```bash
git add lib/school-edu/snapshot.ts scripts/school/refresh-edu-snapshot.ts tests/integration/school-edu-snapshot.test.ts
git commit -m "feat(school): 교육환경 비교 스냅샷(그룹 분포 + 학구도 단지 수)"
git show --stat HEAD
```

---

### Task 5: 카드 컴포넌트

**Files:** Create `app/(public)/school/[sigunguCode]/[id]/_components/school-edu-env.tsx`; Test `tests/components/school-edu-env-ssr.test.ts`

**Interfaces:** Consumes Task 3 + `withGwa`(`lib/park-catchment/blocks.ts`). Produces `SchoolEduEnv({ school: { id: bigint; name: string; schoolKind: string | null }; stats: StatLike[]; snap: SchoolEduSnapshot | null })`

- [ ] **Step 1: Write the failing test**

```ts
// tests/components/school-edu-env-ssr.test.ts
import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SchoolEduEnv } from '@/app/(public)/school/[sigunguCode]/[id]/_components/school-edu-env';
import type { SchoolEduSnapshot, StatLike } from '@/lib/school-edu/blocks';

(globalThis as unknown as { React: typeof React }).React = React;

const stats: StatLike[] = [
  { year: 2024, students: 843, perClass: 19.2, perTeacher: 16.2, grades: [] },
  { year: 2025, students: 742, perClass: 20.6, perTeacher: 17.3, grades: [] },
  { year: 2026, students: 656, perClass: 18.7, perTeacher: 16, grades: [82, 94, 102, 129, 121, 124] },
];
const snap: SchoolEduSnapshot = {
  label: '강서구',
  byKind: { 초등학교: {
    n: 35, perClass: { n: 35, min: 8.2, median: 18.2, max: 29.5 }, perTeacher: { n: 35, min: 7, median: 15.4, max: 29.5 },
    change: { n: 35, min: -40, median: -14.3, max: 12 }, zone: { n: 34, min: 4, median: 13.5, max: 48 },
  } },
  zoneById: { '9001': 7 },
};
const school = { id: 9001n, name: '서울수명초등학교', schoolKind: '초등학교' };
const html = (s: SchoolEduSnapshot | null, st = stats) => renderToStaticMarkup(createElement(SchoolEduEnv, { school, stats: st, snap: s }));

describe('SchoolEduEnv SSR', () => {
  it('수명초 — 시안 값', () => {
    const h = html(snap);
    expect(h).toContain('교육환경, 강서구 초등학교와 비교');
    expect(h).toContain('서울수명초등학교 · 같은 학교급 35곳 · 2026년 공시(4월 1일 기준)');
    expect(h).toContain('18.7명');
    expect(h).toContain('강서구 초등학교 35곳 중앙값 18.2명 · 중앙값과 비슷'); // 18.7 vs 18.2 — 차이 3% 안
    expect(h).toContain('16.0명');
    expect(h).toContain('−22.2%');
    expect(h).toContain('2024 843명 → 2026 656명');
    expect(h).toContain('강서구 초등학교 학생 수 변화 중앙값 −14.3%');
    expect(h).toContain('1학년');
    expect(h).toContain('124명');
    expect(h).toContain('7개 단지');
    expect(h).toContain('학구도가 있는 강서구 초등학교 34곳 중앙값 13.5개 단지');
    expect(h).toContain('실제 배정은');
  });
  it('스냅샷 없으면 비교 없이 "교육환경"', () => {
    const h = html(null);
    expect(h).toContain('>교육환경<');
    expect(h).not.toContain('곳 중앙값');
    expect(h).not.toContain('중앙값보다');
  });
  it('판단 문구 없음, 안내 text-sm, 아무 블록 없으면 빈 출력', () => {
    const h = html(snap);
    for (const w of ['좋', '우수', '명문', '추천']) expect(h).not.toContain(w);
    expect(h).toMatch(/<ul class="[^"]*text-sm[^"]*">/);
    expect(renderToStaticMarkup(createElement(SchoolEduEnv, { school: { ...school, id: 1n }, stats: [], snap }))).toBe('');
  });
});
```

- [ ] **Step 2: Run — FAIL**: `pnpm exec dotenv -e .env.test -- vitest run tests/components/school-edu-env-ssr.test.ts`

- [ ] **Step 3: Implement**

```tsx
// app/(public)/school/[sigunguCode]/[id]/_components/school-edu-env.tsx
import { Card } from '@/components/ui/card';
import { withGwa } from '@/lib/park-catchment/blocks';
import { schoolEduBlocks, cmpWord, fmt1, signed, type Dist, type SchoolEduSnapshot, type StatLike } from '@/lib/school-edu/blocks';

const pos = (v: number, d: Dist) => (d.max <= d.min ? 50 : Math.max(0, Math.min(100, ((v - d.min) / (d.max - d.min)) * 100)));

function Range({ v, d, unit }: { v: number; d: Dist; unit: string }) {
  return (
    <>
      <div data-range aria-hidden="true" className="relative mt-1 h-[22px]">
        <span className="absolute inset-x-0 top-[9px] h-1 rounded bg-[var(--color-line)]" />
        <span className="absolute top-1 h-3.5 w-0.5 -translate-x-px bg-[var(--color-blue-dark)]" style={{ left: `${pos(d.median, d)}%` }} />
        <span className="absolute top-1 h-3.5 w-3.5 -translate-x-[7px] rounded-full border-2 border-[var(--color-card)] bg-[var(--color-blue)]" style={{ left: `${pos(v, d)}%` }} />
      </div>
      <div className="flex justify-between text-xs tabular-nums text-[var(--color-muted-on-soft)]">
        <span>{`${fmt1(d.min)}${unit}`}</span><span>{`${fmt1(d.max)}${unit}`}</span>
      </div>
    </>
  );
}

const box = 'flex min-w-0 flex-col gap-1.5 rounded-2xl bg-[var(--color-soft)] p-4';
const lab = 'text-xs font-bold text-[var(--color-text)]';
const val = 'text-xl font-extrabold tabular-nums text-[var(--color-blue-dark)]';
const cmp = 'text-sm tabular-nums text-[var(--color-text)]';

export function SchoolEduEnv({ school, stats, snap }: { school: { id: bigint; name: string; schoolKind: string | null }; stats: StatLike[]; snap: SchoolEduSnapshot | null }) {
  const r = schoolEduBlocks(school, stats, snap);
  if (!r) return null;
  const { scope, n, year, blocks } = r;
  const has = (k: string) => blocks.some((b) => b.kind === k);
  const statShown = has('perClass') || has('perTeacher') || has('trend') || has('grades');
  const notes = [
    statShown ? '공시 수치는 매년 4월 1일 기준입니다. 학급당 학생·교원당 학생은 학교알리미가 계산해 공시한 값이고, 비교 중앙값은 학교별 값의 중앙값입니다.' : null,
    has('trend') ? '학생 수 변화는 공시가 있는 연도로 계산했습니다(통폐합·신설 학교는 연속 비교가 어려울 수 있습니다).' : null,
    has('zone') ? '학구도는 참고용입니다. 실제 배정은 거주지와 교육지원청 기준으로 정해지니 교육지원청에 확인하세요.' : null,
    '이 수치들은 학교의 우열이나 교육의 질을 뜻하지 않습니다.',
  ].filter((x): x is string => x !== null);
  const sources = [statShown ? '학교알리미(한국교육학술정보원) 공시' : null, has('zone') ? '학교구역(학구도) · 국토교통부 실거래가' : null, scope ? '비교: 같은 시군구, 같은 학교급' : null]
    .filter(Boolean).join(' · ');

  return (
    <Card id="edu-env">
      <h2 className="mb-1 text-lg font-bold text-[var(--color-blue-dark)]">{scope ? `교육환경, ${withGwa(scope)} 비교` : '교육환경'}</h2>
      <p className="mb-4 text-sm text-[var(--color-muted)]">
        {[school.name, scope && n ? `같은 학교급 ${n}곳` : null, statShown && year ? `${year}년 공시(4월 1일 기준)` : null].filter(Boolean).join(' · ')}
      </p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {blocks.map((b) => {
          if (b.kind === 'perClass' || b.kind === 'perTeacher') {
            return (
              <div key={b.kind} className={box}>
                <p className={lab}>{b.kind === 'perClass' ? '학급당 학생' : '수업교원 1명당 학생'}</p>
                <p className={val}>{`${fmt1(b.value)}명`}</p>
                {b.dist && scope && (
                  <>
                    <p className={cmp}>{`${scope} ${b.dist.n}곳 중앙값 ${fmt1(b.dist.median)}명 · ${cmpWord(b.value, b.dist.median)}`}</p>
                    <Range v={b.value} d={b.dist} unit="명" />
                  </>
                )}
              </div>
            );
          }
          if (b.kind === 'trend') {
            const first = b.years[0], last = b.years[b.years.length - 1];
            const max = Math.max(...b.years.map((y) => y.students));
            return (
              <div key="trend" className={box}>
                <p className={lab}>{`학생 수 ${b.years.length}년 변화`}</p>
                <p className={val}>
                  {`${signed(b.change)}%`}
                  <span className="ml-1.5 text-sm font-semibold text-[var(--color-muted-on-soft)]">{`${first.year} ${first.students.toLocaleString('ko-KR')}명 → ${last.year} ${last.students.toLocaleString('ko-KR')}명`}</span>
                </p>
                {b.dist && scope && <p className={cmp}>{`${scope} 학생 수 변화 중앙값 ${signed(b.dist.median)}%`}</p>}
                <div aria-hidden="true" className="mt-2 grid h-28 items-end gap-2.5" style={{ gridTemplateColumns: `repeat(${b.years.length}, minmax(0, 1fr))` }}>
                  {b.years.map((y, i) => (
                    <div key={y.year} className="flex h-full flex-col items-center justify-end gap-1">
                      <span className="text-sm font-bold tabular-nums">{y.students.toLocaleString('ko-KR')}</span>
                      <span className={`block w-3/5 max-w-14 rounded-t-lg ${i === b.years.length - 1 ? 'bg-[var(--color-blue)]' : 'bg-[var(--color-muted)]'}`} style={{ height: `${Math.round((y.students / max) * 72)}px` }} />
                      <span className="text-xs text-[var(--color-muted-on-soft)]">{y.year}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          }
          if (b.kind === 'grades') {
            const max = Math.max(...b.grades.map((g) => g.count), 1);
            return (
              <div key="grades" className={box}>
                <p className={lab}>학년별 학생</p>
                <div className="mt-1 flex flex-col gap-1.5">
                  {b.grades.map((g) => (
                    <div key={g.label} className="grid grid-cols-[3.5em_1fr_3.5em] items-center gap-2 text-sm">
                      <span>{g.label}</span>
                      <span className="h-2 overflow-hidden rounded bg-[var(--color-line)]"><span className="block h-full rounded bg-[var(--color-muted)]" style={{ width: `${Math.round((g.count / max) * 100)}%` }} /></span>
                      <span className="text-right font-semibold tabular-nums">{`${g.count}명`}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          }
          return (
            <div key="zone" className={`${box} sm:col-span-2`}>
              <p className={lab}>배정 구역(학구도) 안 아파트</p>
              <p className={val}>
                {`${b.count}개 단지`}
                <span className="ml-1.5 text-sm font-semibold text-[var(--color-muted-on-soft)]">최근 12개월 실거래가 있는 단지</span>
              </p>
              {b.dist && scope && <p className={cmp}>{`학구도가 있는 ${scope} ${b.dist.n}곳 중앙값 ${fmt1(b.dist.median)}개 단지`}</p>}
            </div>
          );
        })}
      </div>
      <ul className="mt-3 flex flex-col gap-1 rounded-xl bg-[var(--color-soft)] px-4 py-3 text-sm text-[var(--color-muted-on-soft)]">
        {notes.map((x) => <li key={x}>{x}</li>)}
      </ul>
      {sources && <p className="mt-3 text-xs text-[var(--color-muted)]">{`출처: ${sources}`}</p>}
    </Card>
  );
}
```

- [ ] **Step 4: Run — PASS.** (zone 중앙값 13.5는 `fmt1` → "13.5", 학급당 "16.0명"은 `fmt1(16)`.)

- [ ] **Step 5: Commit**

```bash
git add "app/(public)/school/[sigunguCode]/[id]/_components/school-edu-env.tsx" tests/components/school-edu-env-ssr.test.ts
git commit -m "feat(school): 교육환경 비교 카드 컴포넌트"
git show --stat HEAD
```

---

### Task 6: 페이지 배선 + 목록 점수

**Files:** Modify `app/(public)/school/[sigunguCode]/[id]/page.tsx`, `lib/content-score/school.ts`, `scripts/ingest/content-score/entities.ts`, `tests/lib/content-score/medical-school.test.ts`, `docs/superpowers/specs/2026-10-30-list-content-score-design.md`(§3.5)

- [ ] **Step 1: Failing test** — `medical-school.test.ts`의 학교 두 줄 `weeklySchool({ childcare: true, apts: true, subway: true, infra: true })` → `weeklySchool({ eduEnv: true, childcare: true, apts: true, subway: true, infra: true })`, 기대값 9→10, 8→9, describe `고교 최대 9, 초·중 최대 8` → `고교 최대 10, 초·중 최대 9`. Run → FAIL.

- [ ] **Step 2: Implement**

`lib/content-score/school.ts`: 주석 `(고교 최대 9, 초·중 8)` → `(고교 최대 10, 초·중 9)`, 그리고

```ts
export function weeklySchool(f: { eduEnv: boolean; childcare: boolean; apts: boolean; subway: boolean; infra: boolean }): Breakdown {
  return { eduEnv: f.eduEnv ? 1 : 0, nearby: nearbyPoints([f.childcare, f.apts, f.subway, f.infra]) };
}
```

`scripts/ingest/content-score/entities.ts` school `score`:
- import 추가: `import { schoolEduBlocks } from '@/lib/school-edu/blocks';`, `import { readSchoolEduSnapshot } from '@/lib/school-edu/snapshot';`
- `findMany`에 `include: { infoStats: { select: { year: true, students: true, perClass: true, perTeacher: true, grades: true } } }` 추가
- `return rows.map((s) => ({` 를 순차 루프로 바꿔 스냅샷을 시군구별 1회 읽는다:

```ts
      const eduSnap = memoByKey(async (code: string) => readSchoolEduSnapshot(code)); // 시군구 코드별 1회
      const out: ScoredRow[] = [];
      for (const s of rows) {
        let wk: number | undefined;
        if (weekly) {
          const eduEnv = schoolEduBlocks(s, s.infoStats, s.sigunguCode ? await eduSnap(s.sigunguCode) : null) !== null;
          wk = sum(weeklySchool({ eduEnv, ...(near!.get(String(s.id)) ?? NO_FLAG) }));
        }
        out.push({ id: s.id, own: sum(ownSchool(s, xy.has(String(s.id)))), weekly: wk, seoul: isSeoulCode(s.sigunguCode) });
      }
      return out;
```

`page.tsx`:
- import: `import { SchoolEduEnv } from './_components/school-edu-env';`, `import { readSchoolEduSnapshot } from '@/lib/school-edu/snapshot';`, `import { prisma } from '@/lib/db';`(이미 있으면 생략)
- 94행 `const [apts, infra, nearbyChildren, otherList, subway] = await Promise.all([` → 끝에 `eduStats, eduSnap` 추가, 배열 끝에:

```tsx
    prisma.schoolInfoStat.findMany({ where: { schoolId: school.id }, select: { year: true, students: true, perClass: true, perTeacher: true, grades: true } }),
    readSchoolEduSnapshot(school.sigunguCode),
```

- `<SchoolInfo school={school} regionFullName={regionDisplay.fullName} />` 다음 줄에:

```tsx
          <SchoolEduEnv school={school} stats={eduStats} snap={eduSnap} />
```

`docs/superpowers/specs/2026-10-30-list-content-score-design.md` §3.5 제목 최대 점수 +1(고교 10, 초·중 9), 표에 `| 부가 | 교육환경 카드 | schoolEduBlocks ≠ null (월간 스냅샷) — 2026-12-03 추가 | 정확(주간) | 1 |`.

- [ ] **Step 3: Run** `pnpm exec dotenv -e .env.test -- vitest run tests/lib/content-score tests/lib/school-edu-blocks.test.ts tests/components/school-edu-env-ssr.test.ts` + `pnpm typecheck` + `pnpm lint` → PASS.

- [ ] **Step 4: Commit**

```bash
git add "app/(public)/school/[sigunguCode]/[id]/page.tsx" lib/content-score/school.ts scripts/ingest/content-score/entities.ts tests/lib/content-score/medical-school.test.ts docs/superpowers/specs/2026-10-30-list-content-score-design.md
git commit -m "feat(school): 상세에 교육환경 카드 배치 + 목록 점수 반영"
git show --stat HEAD
```

---

### Task 7: 전체 검증 + 실데이터 QA

- [ ] **Step 1: 게이트** — `pnpm test:unit && pnpm test:integration && pnpm lint && pnpm typecheck && pnpm build`.
- [ ] **Step 2: 강서구 실수집(로컬)** — 운영 DB 읽기 전용 터널로 강서구 학교(School, `address LIKE '서울%강서구%'`) + 강서구 Region(level 2) + 해당 학구도(SchoolZone·SchoolZoneSchool)와 구역 안 아파트(Property: location은 ST_AsText로) 를 로컬 DB에 복사. 키는 셸 변수로만 넘겨 `runSchoolInfo(httpFetcher(key), { years: [2024, 2025, 2026], sggCodes: [{sido:'11', sgg:'11500', …}], sleepMs: 300 })`를 로컬 DB에 실행(12호출) → `refresh-edu-snapshot.ts` → `next dev`로 수명초·화곡중·공항고 상세가 시안 값과 일치하는지 확인. 끝나면 넣은 행·`fac_sc_` 키·터널·접속정보 파일 삭제.
- [ ] **Step 3: 운영 전국 계산 시간(읽기 전용)** — 학구도 단지 수 SQL 전체를 운영에서 1회 `\timing`(목표 < 120초).
- [ ] **Step 4: 새 리뷰어 리뷰 → 지적 반영(TDD) → 보고.** 머지·배포·박스 env 추가 금지(승인 필요). 배포 후 할 일: 박스 `.env.production`에 `SCHOOLINFO_API_KEY` 추가 → `install-timers.sh` 재실행(새 타이머 등록) → `run-etl.sh schoolinfo` 수동 1회.
