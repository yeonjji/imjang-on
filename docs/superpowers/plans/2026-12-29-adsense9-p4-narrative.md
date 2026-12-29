# AdSense 9차 P4 — 템플릿 문장 제거(R1-a) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 다음 공통 문장을 요약 문장(narrative)과 meta description에서 없앤다.
- "인근 지하철역은 … 생활 편의가 양호한 편입니다"
- "도보권 아파트 실거래가는 …"
- 아파트 중심 폴백 설명문

색인 판정(`fired`)은 지금과 똑같이 유지한다(R1-a). 공원·학교에는 이미 있는 값으로 만든 고유 문장을 더한다.

**Architecture:**
- **신호 전용 모듈:** 접근성·시세 모듈은 계속 "성립 여부"를 계산하되, 문장을 빈 문자열로 둔다.
- **조립 함수:** 빈 문장은 sentences에서 빼고, 이름 접두는 첫 비어 있지 않은 문장에 붙인다. 새 고유 문장은 `extras`로 넘겨 sentences에만 넣고 `fired`에는 넣지 않는다. 아파트 빌더의 `complex` 패턴과 같다.
- **아파트 빌더:** 문장을 끄는 옵션을 받아 villa·officetel에서만 끈다.

**Tech Stack:** TypeScript, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-29-adsense-9th-detail-shared-module-trim-design.md` (W3, R1-a, G3)

**Branch:** `feat/adsense9-p4-narrative`, base `origin/main`. P2·P3가 같은 페이지 파일의 `generateMetadata`를 건드리지 않으므로 독립이다. 머지 전 main에 rebase한다.

## Global Constraints

- **R1-a:** 모든 빌더의 `fired` 배열과 `null` 반환 조건은 변경 전과 같아야 한다(색인 페이지 수 불변).
- **결과에 없어야 할 문구:** `생활 편의가 양호한 편입니다`, `기본 생활 인프라를 갖췄습니다`, `도보권 아파트 실거래가`, `인근 지하철역은`. 대상은 시설·villa·officetel의 narrative와 meta description이다. 아파트(`APARTMENT`) narrative는 그대로 둔다.
- 새 고유 문장은 이미 조회된 값만 쓴다. 메타데이터 경로에 새 집계 쿼리를 넣지 않는다. 학교의 `SchoolInfoStat` 최신 1행 조회는 예외로 허용한다. 기본키 범위 조회이고, 로더가 React `cache`로 감싸져 있다.
- meta description: `narrative?.text` 대신 `narrative?.text || <폴백>`을 쓴다. 빈 문자열이면 폴백으로 간다.
- 커밋은 고친 파일만 경로로 `git add`한다. 완료 전 lint·typecheck·test:unit·build가 통과해야 한다.

## Review Focus

- **이름 접두 위치:** 첫 모듈(접근성)이 빈 문장이면 이름이 다음 문장에 붙어야 한다("한남공원은 …"). 빈 문장 앞에 붙어 사라지면 안 된다. → Task 1 테스트.
- **조사:** `extras` 문장에 이름이 붙을 수 있으니, `josa(name, '은', '는')`가 받침 있는·없는 이름 모두 맞아야 한다. → Task 1 테스트에서 "서울예술고등학교는"과 "한남공원은" 단언.
- **값 없는 필드:** `designatedAt`·`managingOrg`·`facility*`·`foundedAt`·`SchoolInfoStat`이 없거나 0이면 그 조각만 빠지고 "null년" 같은 문자열이 나오면 안 된다. → Task 3 테스트.
- **meta description 150자 자르기:** 문장 순서가 바뀌어 핵심 고유 문장이 150자 뒤로 밀리면 안 된다. extras는 intro 바로 다음에 온다. → Task 3 테스트에서 공원 narrative text 앞 150자에 `지정`이 포함되는지 단언.
- **아파트 회귀:** 아파트 narrative 문장이 한 글자도 바뀌면 안 된다. → Task 2 테스트에서 기존 아파트 픽스처 결과를 그대로 단언.

---

### Task 1: `shared.ts` — 신호 전용 모듈 + 조립 규칙

**Files:**
- Modify: `lib/insights/shared.ts:32-80`
- Test: `tests/lib/insights-shared.test.ts`

**Interfaces:**
- Produces:
  - `accessInsight(...)`: 성립 조건은 지금과 같고, 반환은 `{ key: 'access', text: '' }`.
  - `priceContextInsight(...)`: 같음. 반환은 `{ key: 'price', text: '' }`.
  - `assembleNarrative(name, mods, opts: { minFired: number; requireKeys: string[]; extras?: (Insight | null)[] }): Narrative | null`
    - `fired`: `mods` 중 null이 아닌 것의 key(지금과 같음).
    - `null` 조건: 지금과 같음(`extras`는 판정에 쓰지 않음).
    - `sentences`: `[...mods 성립분, ...extras 성립분]` 중 `text !== ''`인 것. 첫 원소에만 `${josa(name,'은','는')} ` 접두.
    - `text`: `sentences.join(' ')`.
- [ ] **Step 1: 테스트 수정·추가**
  - 기존 `역+인프라≥2면 발화, 도보분 계산`: 성립(`not.toBeNull()`)과 `key`만 단언하고, `text`는 `''`로 바꾼다.
  - 기존 `표본≥3이면 억 범위 발화`: 같은 방식으로 바꾼다.
  - 새 케이스 `빈 문장은 빠지고 이름은 첫 비어 있지 않은 문장에`: mods `[{key:'access',text:''},{key:'intro',text:'소공원입니다.'}]` → `sentences`가 `['한남공원은 소공원입니다.']`, `fired`가 `['access','intro']`.
  - 새 케이스 `extras는 sentences에만`: `extras: [{key:'x',text:'2010년 지정됐습니다.'}]` → `fired`에 `x`가 없고 sentences 끝에 있다.
  - 새 케이스 `extras만으로는 게이트를 못 넘는다`: mods 성립 1개, `minFired: 2`, extras 2개 → `null`.
  - 조사: 이름 `서울예술고등학교`는 `서울예술고등학교는`으로 시작한다.
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/lib/insights-shared.test.ts` → FAIL.
- [ ] **Step 3: 구현** — 위 Interfaces대로. `walkMinutes`·`formatBillion`·`josa` import가 미사용이 되면 지운다.
- [ ] **Step 4: 통과 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/lib` → `insights-park`·`insights-childcare`·`insights-shared`가 PASS. 문장 기대값이 바뀐 곳은 접근성·시세 문장이 빠진 결과로만 고치고, `fired` 단언은 고치지 않는다.
- [ ] **Step 5: 커밋**
```bash
git add lib/insights/shared.ts tests/lib/insights-shared.test.ts tests/lib/insights-park.test.ts tests/lib/insights-childcare.test.ts
git commit -m "feat(insights): 접근성·시세 모듈을 판정 전용으로 — 공통 문장 제거, fired 불변(R1-a)"
```
`git status`로 실제로 고친 테스트만 올렸는지 확인한다.

### Task 2: 아파트 빌더 — villa·officetel만 접근성 문장 끄기

**Files:**
- Modify: `lib/insights/apt.ts:123-145` (`aAccess`), `:252-275` (`buildAptNarrative`)
- Modify: `lib/insights/apt-loader.ts:99` 부근
- Test: `tests/lib/insights-apt.test.ts`

**Interfaces:**
- Produces: `buildAptNarrative(d: AptInsightInput, opts?: { accessText?: boolean }): AptNarrative | null`. 기본값은 `accessText: true`(아파트 동작 그대로)다.
  - `false`면 `aAccess`는 성립 조건 그대로 `text: ''`를 반환한다. 대시보드용 `display`는 유지한다.
  - sentences 조립은 Task 1과 같은 규칙이다. 빈 문장은 빼고, 첫 비어 있지 않은 문장에 이름을 붙인다.
- `apt-loader.ts`: `buildAptNarrative({...}, { accessText: isApt })`(`:52`의 `isApt` 재사용).
- [ ] **Step 1: 테스트**
  - 기존 아파트 케이스는 손대지 않고 통과해야 한다(회귀 기준).
  - 새 케이스 `accessText=false면 '인근 지하철역은'이 없고 fired는 같다`: 같은 픽스처로 기본값과 `false` 결과를 비교한다. `fired`는 `toEqual`, `text`는 `not.toContain('인근 지하철역은')`.
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/lib/insights-apt.test.ts` → FAIL.
- [ ] **Step 3: 구현**
- [ ] **Step 4: 통과 확인** → PASS.
- [ ] **Step 5: 커밋**
```bash
git add lib/insights/apt.ts lib/insights/apt-loader.ts tests/lib/insights-apt.test.ts
git commit -m "feat(insights): 빌라·오피스텔 요약에서 접근성 문장 제외(아파트 불변)"
```

### Task 3: 공원·학교 고유 문장(extras)

**Files:**
- Modify: `lib/insights/park.ts`, `lib/insights/park-loader.ts:30-45`
- Modify: `lib/insights/school.ts`, `lib/insights/school-loader.ts:37-48`
- Test: `tests/lib/insights-park.test.ts`, `tests/lib/insights-school.test.ts` (없으면 새로)

**Interfaces:**
- `ParkInsightInput`에 다음 필드를 추가한다.
  - `designatedYear: number | null`
  - `facilities: string[]`: `facilityPlay`·`facilitySport`·`facilityConvenience`·`facilityCulture`를 `+`·`,`로 쪼개 trim·중복 제거, 최대 3개.
  - `managingOrg: string | null`
- park extras(intro 바로 뒤, 이 순서):
  - `{designatedYear}년 지정됐습니다.`
  - `{facilities.join('·')} 시설이 있습니다.`
  - `관리는 {managingOrg}이 맡습니다.`(`josa(managingOrg,'이','가')`)
- `SchoolInfoStat` 최신 행은 로더에서 `prisma.schoolInfoStat.findFirst({ where: { schoolId }, orderBy: { year: 'desc' }, select: { year, students, perClass } })`로 읽는다.
- `SchoolInsightInput`에 다음 필드를 추가한다.
  - `foundedYear: number | null`
  - `track: string | null`: `specialPurpose ?? hsTrack`
  - `latestStat: { year: number; students: number | null; perClass: number | null } | null`
- school extras:
  - `{foundedYear}년 개교했습니다.`
  - `{track} 계열입니다.`(track이 있을 때)
  - `{year}년 공시 기준 학생 {students:toLocaleString}명, 학급당 {perClass.toFixed(1)}명입니다.`(students·perClass 둘 다 있을 때만)
- 각 빌더는 `assembleNarrative(name, mods, { ..., extras })`로 넘긴다.
- [ ] **Step 1: 실패하는 테스트**
  - 공원 전체 필드: text가 `한남공원은 면적 432㎡의 소규모 소공원입니다. 2010년 지정됐습니다. 조합놀이대 시설이 있습니다. 관리는 서울특별시 용산구청이 맡습니다.`로 시작한다. `fired`는 변경 전과 같다(`['intro','access','price']` 등 픽스처 기준).
  - 공원 필드 없음: `designatedYear:null, facilities:[], managingOrg:null` → `null`·`undefined`가 text에 없다.
  - 공원 앞 150자에 `지정`이 있다.
  - 학교 전체 필드: `2026년 공시 기준 학생 1,051명, 학급당 35.0명입니다.` 포함. `fired` 불변.
  - 학교 `latestStat: null` → 공시 문장이 없다.
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/lib/insights-park.test.ts tests/lib/insights-school.test.ts` → FAIL.
- [ ] **Step 3: 구현**(빌더 + 로더에서 필드 채우기)
- [ ] **Step 4: 통과 확인** → PASS.
- [ ] **Step 5: 커밋**
```bash
git add lib/insights/park.ts lib/insights/park-loader.ts lib/insights/school.ts lib/insights/school-loader.ts tests/lib/insights-park.test.ts tests/lib/insights-school.test.ts
git commit -m "feat(insights): 공원·학교 요약에 고유 값 문장(지정연도·시설·관리 / 개교·계열·공시)"
```

### Task 4: 폴백 설명문 교체

**Files** (각 `generateMetadata`):
- `app/(public)/urban/[category]/[id]/page.tsx:78-92`
- `app/(public)/urban/charger/[id]/page.tsx:64`
- `app/(public)/childcare/[sigunguCode]/[id]/page.tsx:67`
- `app/(public)/medical/pharmacy/[sigunguCode]/[id]/page.tsx:51`
- `app/(public)/medical/hospital/[sigunguCode]/[id]/page.tsx:57`
- `app/(public)/school/[sigunguCode]/[id]/page.tsx:65`
- Test: `tests/components/facility-title-metadata.test.ts` (기존 파일에 추가)

**새 폴백 문구(그대로)**. 변수는 각 파일에 이미 있는 것을 쓴다.
- 공원: `` `${nameWithAddress(item.name, item.address)} ${(item.raw as ParkRaw).parkType ?? '도시공원'} 정보 — 면적·시설·관리기관을 공공데이터로 확인하세요.` ``
- 주차장: `` `${nameWithAddress(item.name, item.address)} ${def.label} 정보 — 운영시간·요금을 공공데이터로 확인하세요.` ``
- 충전소: `` `${nameWithAddress(item.name, item.address)}${spot} 전기차충전소(${raw.chargeSpeed} ${raw.chargerCount}기) — 충전기 현황과 운영 정보를 공공데이터로 확인하세요.` ``
- 어린이집: `` `${nameWithAddress(item.name, item.address)}${type}${stat} — 정원·현원과 보육 정보를 공공데이터로 확인하세요.` ``
- 약국: `` `${pharmacy.name} 위치·연락처·영업시간. ${regionPart}약국 정보를 공공데이터로 확인하세요.` ``
- 병원: `` `${nameWithAddress(hospital.name, hospital.address)} ${hospital.typeName}${docs}. 진료과·의료진·시설·진료시간을 공공데이터로 확인하세요.` ``
- 학교: `` `${school.name}${tagPart} ${school.schoolKind ?? '학교'} 정보. ${regionPart}학교 기본정보와 교육환경을 공공데이터로 확인하세요.` ``

narrative를 쓰는 곳(공원·어린이집·병원·학교)은 `narrative?.text.slice(0, 150) ?? …`을 `(narrative?.text || '').slice(0, 150) || …`로 바꾼다.

- [ ] **Step 1: 실패하는 테스트** — 소스 정적 검사.
  - 위 6개 파일에 `도보권 아파트 실거래가`·`주변 시세를`·`주변 생활 인프라를 한눈에`가 없다.
  - narrative를 쓰는 4개 파일에 `narrative?.text.slice(0, 150) ??`가 없다.
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/facility-title-metadata.test.ts` → FAIL.
- [ ] **Step 3: 6개 파일 수정**
- [ ] **Step 4: 통과 확인** → PASS.
- [ ] **Step 5: 커밋**
```bash
git add "app/(public)/urban/[category]/[id]/page.tsx" "app/(public)/urban/charger/[id]/page.tsx" "app/(public)/childcare/[sigunguCode]/[id]/page.tsx" "app/(public)/medical/pharmacy/[sigunguCode]/[id]/page.tsx" "app/(public)/medical/hospital/[sigunguCode]/[id]/page.tsx" "app/(public)/school/[sigunguCode]/[id]/page.tsx" tests/components/facility-title-metadata.test.ts
git commit -m "feat(seo): 시설 상세 폴백 설명문을 시설 고유 정보 중심으로"
```

### Task 5: 전체 검증

- [ ] **Step 1:** `pnpm lint && pnpm typecheck && pnpm test:unit && pnpm build` → 통과.
- [ ] **Step 2:** `grep -rn "생활 편의가 양호\|기본 생활 인프라를 갖췄\|도보권 아파트 실거래가는" lib app --include=*.ts --include=*.tsx` → `lib/insights/apt.ts`의 아파트 경로(`accessText` true 분기) 1곳만 남는다.
- [ ] **Step 3:** 실데이터 QA(읽기전용 터널). 공원 12372·학교 778·병원 52916·빌라 236473·오피스텔 10222의 `<meta name="description">`과 villa "한눈에 보기"를 확인한다.
  - 공통 문장이 없어야 한다.
  - 공원·학교에 새 고유 문장이 있어야 한다.
  - `<meta name="robots">`는 기준선(`docs/adsense/audit-2026-12/baseline-2026-12-29.md`의 robots 줄)과 같아야 한다.
- [ ] **Step 4:** 같은 HTML에 `measure.py`를 돌린다. 템플릿 열이 0이어야 하고, 결과를 PR 본문에 붙인다.
