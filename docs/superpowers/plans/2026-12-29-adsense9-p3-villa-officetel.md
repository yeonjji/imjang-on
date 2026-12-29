# AdSense 9차 P3 — 빌라·오피스텔 상세 정리 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 빌라·오피스텔 상세에서 다음을 정리한다.
- 실거래 표와 주변 단지 가격의 이중 렌더를 없앤다.
- 주변 단지를 5곳으로 줄인다.
- 생활 인프라·지하철 섹션을 P2의 블록으로 바꾼다.
- 가이드를 주제 맞는 1편으로 줄이고, FAQ의 공통 문항을 뺀다.

**Architecture:** 공용 컴포넌트(`UnifiedTransactionTable`, `NearbyPriceComparison`)는 마크업을 한 벌로 바꾼다. 아파트에도 적용되지만 보이는 모양은 같게 유지한다. 개수·가이드·FAQ·사이드바처럼 아파트와 달라야 하는 부분은 prop과 옵션으로 갈라 villa·officetel 페이지에서만 켠다.

**Tech Stack:** Next.js App Router, React, Tailwind(`max-sm:` 변형), Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-29-adsense-9th-detail-shared-module-trim-design.md` (W2, G2, G4). 시안 "개선안 — 빌라 상세". 가격 흐름 그래프·면적별 비교는 거래가 적어도 그대로 표시한다(사용자 결정).

**Branch:** `feat/adsense9-p3-villa-officetel`, base `feat/adsense9-p2-facility-summary`. P2의 `NearbySummary`·`LocationFacts`를 쓴다. P2가 main에 머지되면 `git rebase --onto origin/main <P2 끝 커밋>`으로 옮긴다.

## Global Constraints

- 아파트 상세의 보이는 모양·섹션 구성은 바꾸지 않는다. 바뀌는 건 HTML 중복 제거뿐이다.
- 주변 단지 표시 개수: villa·officetel 5곳, 아파트 10곳(기존).
- 빌라·오피스텔 가이드 slug: `빌라오피스텔시세거래가드문집은어떻게판단할까` (`lib/home/featured-analysis.ts:9`와 같은 값).
- 빌라·오피스텔 "이 단지 주변" 블록에는 아파트 칸을 넣지 않는다(주변 단지 비교가 이미 있다).
- 사이드바: villa·officetel은 `#poi`(주변 생활 인프라) 대신 `{ href: '#near', label: '주변 시설' }`을 쓴다. 아파트는 그대로 둔다.
- 커밋은 고친 파일만 경로로 `git add`한다. 완료 전 lint·typecheck·test:unit·build·관련 e2e가 통과해야 한다.

## Review Focus

- **해제 거래 행:** 한 벌 마크업에서도 해제 배지(`data-cancelled-badge`)와 취소선이 모바일·데스크톱 둘 다 보여야 한다. 배지는 HTML에 행당 1번이다. → Task 1 테스트.
- **모바일 표의 접근성:** 모바일에서 표 머리줄을 시각적으로 숨겨도 스크린리더는 읽어야 한다(`sr-only`, `hidden` 금지). → Task 1 테스트에서 `max-sm:sr-only` 단언.
- **거래유형 탭 전환:** 탭(`매매`·`전세`·`월세`)을 바꿔도 행이 한 번만 렌더된다. → Task 1·2 테스트에서 탭 상태별 렌더를 단언.
- **5곳보다 적은 주변 단지:** 5곳 미만이면 "더 보기"가 없어야 한다. → Task 2 테스트.
- **가이드가 비공개(PUBLISHED 아님)인 경우:** slug 지정 가이드가 없으면 섹션 자체가 없어야 한다(빈 제목 금지). → Task 4 테스트.

---

### Task 1: `UnifiedTransactionTable` 한 벌 마크업

**Files:**
- Modify: `app/(public)/apt/[id]/_components/unified-transaction-table.tsx:124-173`
- Test: `tests/components/unified-transaction-table.test.tsx`

- [ ] **Step 1: 테스트 수정·추가**
  - `:24`의 `toHaveLength(2)`를 `toHaveLength(1)`로 바꾼다. 주석은 "표 한 벌"로 고친다.
  - 새 케이스 `행은 HTML에 한 번만`: 픽스처 행의 거래가 문자열(예: `31억`)이 `html.match(/31억/g)`로 1번인지 단언한다.
  - 새 케이스 `모바일 머리줄은 sr-only`: `<thead class="[^"]*max-sm:sr-only`.
  - 새 케이스 `모바일 sm:hidden 목록이 없다`: `not.toContain('sm:hidden')`.
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/unified-transaction-table.test.tsx` → FAIL.
- [ ] **Step 3: 구현**
  - `<ul className="… sm:hidden">` 블록을 지운다.
  - `<table>`의 `hidden … sm:table`을 `w-full`로 바꾼다. `<thead>`에는 `max-sm:sr-only`를 붙인다.
  - 모바일에서 각 `<tr>`은 `max-sm:grid max-sm:grid-cols-[1fr_auto] max-sm:py-3 max-sm:border-b max-sm:border-fill`로 카드처럼 보이게 한다.
    - 유형 셀: 1행 왼쪽.
    - 계약일 셀: 1행 오른쪽, 13px muted.
    - 평형·층 셀: 2행, `col-span-2`, 13px muted. 층 셀 앞에 `max-sm:before:content-['·_']`.
    - 거래가 셀: 3행, `col-span-2`, 왼쪽 정렬.
  - 셀 테두리 클래스는 `sm:` 접두로 옮긴다. 데스크톱 모양은 지금과 같아야 한다.
- [ ] **Step 4: 통과 확인** — 같은 명령 → PASS.
- [ ] **Step 5: 커밋**
```bash
git add "app/(public)/apt/[id]/_components/unified-transaction-table.tsx" tests/components/unified-transaction-table.test.tsx
git commit -m "refactor(detail): 실거래 표를 한 벌 마크업으로(모바일은 CSS 카드)"
```

### Task 2: `NearbyPriceComparison` 중복 제거 + 표시 개수

**Files:**
- Modify: `app/(public)/apt/[id]/_components/nearby-price-comparison.tsx`
- Test: `tests/components/nearby-price-comparison-ssr.test.ts` (새 파일)

**Interfaces:**
- Produces: `NearbyPriceComparison`에 `limit?: number` prop 추가. 기본값은 없음(전부 표시 = 지금 동작).

- [ ] **Step 1: 실패하는 테스트** (`renderToStaticMarkup`, `NearbyProperty` 픽스처 7개)
  - `가격은 한 번만`: 첫 단지의 매매가 문자열이 1번 나온다.
  - `limit=5면 5곳 + 더 보기`: 6번째 단지 이름이 없고, `<button[^>]*>[^<]*더 보기` 형태로 `주변 단지 2곳 더 보기`가 있다.
  - `limit보다 적으면 더 보기 없음`: 픽스처 4개, `limit=5` → `더 보기` 없음.
  - `limit 없으면 전부`: 7개 모두 렌더된다(아파트 동작).
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/nearby-price-comparison-ssr.test.ts` → FAIL.
- [ ] **Step 3: 구현**
  - `tab === 'ALL'`일 때 두 `span`(데스크톱 한 줄, 모바일 세로) 대신 `formatNearbyParts(it)` 한 벌만 렌더한다. 컨테이너는 `flex flex-col items-end gap-0.5 sm:flex-row sm:gap-2`이다.
  - 상태 `expanded`를 둔다. `limit`이 있고 펼치지 않았으면 `items.slice(0, limit)`만 렌더하고, 남은 수가 있으면 목록 아래 `<button type="button">주변 단지 {남은 수}곳 더 보기</button>`를 둔다(44px 높이, brand 글자).
- [ ] **Step 4: 통과 확인** — 같은 명령 + `pnpm exec dotenv -e .env.test -- vitest run tests/components` → PASS.
- [ ] **Step 5: 커밋**
```bash
git add "app/(public)/apt/[id]/_components/nearby-price-comparison.tsx" tests/components/nearby-price-comparison-ssr.test.ts
git commit -m "refactor(detail): 주변 단지 가격 한 벌 렌더 + 표시 개수 limit"
```

### Task 3: FAQ 빌더 `compact` 옵션

**Files:**
- Modify: `lib/faq/builders/apt.ts`
- Test: `tests/lib/faq-apt.test.ts`

**Interfaces:**
- Produces: `buildAptFaq(input: AptFaqInput, opts?: { compact?: boolean }): FaqItem[]`. `compact`일 때 다음 두 문항을 뺀다.
  - `…실거래 정보는 어떤 자료 기준인가요?` 문항.
  - `property.saleCount12m <= 1`이면 `…최근 1년 매매 시세…` 문항.
- [ ] **Step 1: 실패하는 테스트**
  - `compact면 자료 기준 문항이 없다`: `q`에 `어떤 자료 기준`이 없다.
  - `compact + 매매 1건이면 1년 시세 문항이 없다`: `saleCount12m: 1`.
  - `compact + 매매 3건이면 1년 시세 문항이 있다`.
  - `옵션 없으면 기존과 같다`: 기존 테스트 그대로 통과.
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/lib/faq-apt.test.ts` → FAIL.
- [ ] **Step 3: 구현** — 위 시그니처.
- [ ] **Step 4: 통과 확인** → PASS.
- [ ] **Step 5: 커밋**
```bash
git add lib/faq/builders/apt.ts tests/lib/faq-apt.test.ts
git commit -m "feat(faq): 매물 FAQ compact — 공통 '자료 기준'·거래 1건 중복 문항 제외"
```

### Task 4: 관련 가이드 slug 지정 + 사이드바 앵커 옵션

**Files:**
- Modify: `lib/guide/queries.ts` (`getGuidesBySlugs` 추가)
- Modify: `app/(public)/_components/related-guides.tsx`
- Modify: `lib/guide/page-category.ts` (상수 추가)
- Modify: `app/(public)/apt/[id]/_components/detail-sidebar.tsx`
- Test: `tests/components/related-guides-ssr.test.ts`, `tests/components/detail-sidebar-ssr.test.ts`

**Interfaces:**
- Produces:
  - `getGuidesBySlugs(slugs: string[]): Promise<RelatedGuideItem[]>`: PUBLISHED만, 인자 순서대로 반환.
  - `RelatedGuides({ pageKey, slugs?, … })`: `slugs`가 있으면 카테고리 대신 그 slug들을 쓰고, 결과가 0개면 `null`.
  - `export const VILLA_OFFICETEL_GUIDE_SLUGS = ['빌라오피스텔시세거래가드문집은어떻게판단할까'] as const` (`lib/guide/page-category.ts`)
  - `DetailSidebar`에 `nearAnchor?: boolean` 추가. true면 `#poi` 항목을 `{ href: '#near', label: '주변 시설' }`로 바꾼다.
- [ ] **Step 1: 실패하는 테스트**
  - `RelatedGuidesView`는 순수 뷰라 DB가 필요 없다. 이미 테스트가 있으니, `getGuidesBySlugs`의 순서 보존은 `tests/integration`이 아니라 뷰에 넘길 정렬 함수로 분리해 유닛 테스트한다.
    - `export function orderBySlugs<T extends { slug: string }>(rows: T[], slugs: string[]): T[]`
    - 단언: 없는 slug는 빠지고 순서가 인자와 같다.
  - `detail-sidebar-ssr`: `nearAnchor` 렌더 시 `href="#near"`가 있고 `href="#poi"`가 없다. 기본은 `#poi`.
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/related-guides-ssr.test.ts tests/components/detail-sidebar-ssr.test.ts` → FAIL.
- [ ] **Step 3: 구현**
- [ ] **Step 4: 통과 확인** → PASS.
- [ ] **Step 5: 커밋**
```bash
git add lib/guide/queries.ts lib/guide/page-category.ts "app/(public)/_components/related-guides.tsx" "app/(public)/apt/[id]/_components/detail-sidebar.tsx" tests/components/related-guides-ssr.test.ts tests/components/detail-sidebar-ssr.test.ts
git commit -m "feat(detail): 관련 가이드 slug 지정, 사이드바 '주변 시설' 앵커 옵션"
```

### Task 5: 빌라·오피스텔 페이지에 적용

**Files:**
- Modify: `app/(public)/villa/[id]/page.tsx:186-281`
- Modify: `app/(public)/officetel/[id]/page.tsx` (같은 구조)
- Test: `tests/components/detail-page-structure.test.ts` (기존 소스 정적 검사에 추가)

**Interfaces:**
- Consumes: P2 `LocationFacts`·`NearbySummary`, Task 2 `limit`, Task 3 `compact`, Task 4 `slugs`·`nearAnchor`

두 페이지에서 할 일:
1. `DetailSection id="map"` 안 `LocationViewer` 아래에 `<LocationFacts address={addr.display} subway={subway} />`를 넣는다. `AddressLine`이 이미 주소를 보여 주면 `LocationFacts`의 주소 행과 겹친다. 이 경우 `LocationFacts`에 `showAddress?: boolean`(기본 true)을 추가해 false로 넘긴다. 이 prop은 P2 파일을 고치는 것이니 Task 1 테스트에 `showAddress=false` 케이스도 추가한다.
2. `<NearbySubway …/>`를 지운다. `<NearbyInfra …/>`를 `<NearbySummary kind="단지" infra={infra} />`로 바꾼다(아파트 칸 없음).
3. `<BoardBriefingSection />`을 지운다.
4. `<NearbyPriceComparison … slug="villa" limit={5} />`(officetel도 `limit={5}`).
5. `<RelatedGuides pageKey="villa" slugs={[...VILLA_OFFICETEL_GUIDE_SLUGS]} variant="section" />`.
6. `buildAptFaq({...}, { compact: true })`.
7. `<DetailSidebar … nearAnchor />`.
8. 미사용 import를 정리한다.

- [ ] **Step 1: 실패하는 테스트** — 두 페이지 소스에 대해 단언한다.
  - `NearbySummary`·`LocationFacts`·`limit={5}`·`compact: true`·`nearAnchor`·`VILLA_OFFICETEL_GUIDE_SLUGS`를 포함한다.
  - `NearbySubway`·`NearbyInfra`·`BoardBriefingSection`을 포함하지 않는다.
  - `app/(public)/apt/[id]/page.tsx`는 여전히 `NearbyInfra`·`NearbySubway`를 포함한다(아파트 불변).
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/detail-page-structure.test.ts` → FAIL.
- [ ] **Step 3: 두 페이지 수정**
- [ ] **Step 4: 통과 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components tests/lib` → PASS(스냅샷은 diff 확인 후 갱신).
- [ ] **Step 5: 커밋**
```bash
git add "app/(public)/villa/[id]/page.tsx" "app/(public)/officetel/[id]/page.tsx" components/ui/location-facts.tsx tests/components
git commit -m "feat(villa,officetel): 상세 공용 모듈 축소 — 주변 단지 5곳·이 단지 주변·가이드 1편·FAQ compact"
```

### Task 6: e2e와 전체 검증

- [ ] **Step 1:** `tests/e2e/officetel-villa-infra.spec.ts`의 `주변 생활 인프라`·`근처 지하철역` 기대값을 `이 단지 주변` 섹션 + 칸 클릭 → 모달로 바꾼다. `apt-detail.spec.ts`는 고치지 않는다.
- [ ] **Step 2:** `pnpm seed:e2e && pnpm test:e2e:local tests/e2e/officetel-villa-infra.spec.ts tests/e2e/apt-detail.spec.ts tests/e2e/subway.spec.ts` → 통과.
- [ ] **Step 3:** `pnpm lint && pnpm typecheck && pnpm test:unit && pnpm build` → 통과.
- [ ] **Step 4:** 실데이터 QA(읽기전용 터널). 다음 4곳을 360px·1280px에서 캡처한다.
  - 빌라: 거래 적은 곳(예: 236473)과 많은 곳 각 1곳.
  - 오피스텔: 10222 1곳.
  - 아파트: 84710 1곳. 아파트는 지금 운영 화면과 같아야 한다.
- [ ] **Step 5:** 같은 터널 서버에서 villa·officetel·apt HTML을 받아 `measure.py`를 돌린다. 기준은 villa·officetel 공용 비율 25% 이하, 중복 0이다. apt는 중복 0이고 공용 비율은 기준선과 비슷해야 한다. 결과를 PR 본문에 붙인다.
- [ ] **Step 6: 커밋**
```bash
git add tests/e2e/officetel-villa-infra.spec.ts
git commit -m "test(e2e): 빌라·오피스텔 '이 단지 주변' 기대값"
```
