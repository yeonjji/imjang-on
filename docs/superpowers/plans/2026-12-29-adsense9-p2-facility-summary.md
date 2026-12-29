# AdSense 9차 P2 — 시설 상세 공용 모듈 → "이 ○○ 주변" 블록 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 시설 상세 6종(병원·약국·학교·어린이집·공원/주차장·충전소)에서 주변 아파트 목록·주변 생활 인프라 목록·근처 지하철역 섹션·브리핑을 빼고, 개수만 보이는 "이 ○○ 주변" 블록과 위치 섹션의 주소·가까운 역 한 줄로 바꾼다.

**Architecture:** 클라이언트 컴포넌트 `NearbySummary`를 새로 만든다. 시설 종류별 개수 칸을 렌더하고, 칸을 누르면 기존 `Modal`로 그 목록을 연다. 모달은 닫혀 있으면 HTML에 없으므로 처음 HTML에는 개수만 남는다. 위치 섹션에는 `LocationFacts`(서버 컴포넌트)를 넣어 주소와 가장 가까운 역을 `dl`로 보여 준다. 데이터 조회 함수는 바꾸지 않는다.

**Tech Stack:** Next.js App Router, React(client component + Radix Dialog `Modal`), Tailwind, Vitest SSR 렌더 테스트, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-29-adsense-9th-detail-shared-module-trim-design.md` (W1, G1). 시안: https://claude.ai/artifact/5rJvJ7aL53VmQPkW7s9Z8g "개선안 — 공원 상세" 보드.

**Branch:** `feat/adsense9-p2-facility-summary`, base `origin/main`. P3가 이 브랜치 위에 쌓인다.

## Global Constraints

- 섹션 제목: `이 {종류} 주변`. 종류는 병원·약국·학교·어린이집·공원·주차장·충전소다.
- 섹션 id는 `near`, 제목 id는 `near-h`다.
- 설명 문구(그대로): `반경 500m~1km 안의 시설 수예요. 눌러서 목록을 볼 수 있어요.`
- 개수 표기: `capped`면 `{n}곳 이상`, 아니면 `{n}곳`.
- 아파트 칸: 라벨 `아파트 실거래가`, 값 `반경 1km {n}곳`. 조회 상한 10에 닿으면 `반경 1km 10곳 이상`. 아파트가 0곳이면 칸을 뺀다.
- 위치 섹션: `dl`에 `주소`와 `가까운 역`. 역 줄 형식은 `{역이름}역({노선1}·{노선2}) {거리} · 도보 {분}분`, 거리는 1000m 미만이면 `560m`, 이상이면 `1.7km`. 역이 없으면 `가까운 역` 행을 뺀다.
- 기존 디자인 토큰만 쓴다(DESIGN.md). 활성·칸 면에 검정 면을 쓰지 않는다(`feedback_no_black_active_states`). 터치 영역은 44px 이상, 한글 본문은 14px 이상이다.
- 아파트·빌라·오피스텔·청약 상세는 바꾸지 않는다. `NearbyInfra`·`NearbySubway`·`NearbyApartments` 컴포넌트는 그 페이지들이 계속 쓰므로 지우지 않는다.
- 커밋은 고친 파일만 경로로 `git add`한다.
- 완료 전 `pnpm lint`·`pnpm typecheck`·`pnpm test:unit`·`pnpm build`·관련 e2e가 통과해야 한다.

## Review Focus

- **같은 역 이름이 노선별로 다르게 저장된 경우:** 실데이터에 `옥수역`(경원선)과 `옥수`(3호선)가 따로 있다. 끝의 `역`을 떼고 같은 이름이면 하나로 합쳐 `옥수역(경원선·3호선) 560m`가 되어야 한다. 거리는 가까운 쪽이다. → Task 1 테스트.
- **좌표 없는 시설:** `coord`가 없으면 위치 섹션 대신 기존 안내 블록이 나오고, `NearbySummary`도 렌더하지 않는다. → Task 3·4에서 기존 분기를 유지했는지 리뷰.
- **모든 칸이 0곳:** 인프라가 빈 배열이고 아파트도 0이면 섹션 자체가 없어야 한다(빈 제목 금지). → Task 2 테스트.
- **bigint·Decimal 직렬화:** `NearbyApartment.id`는 bigint, 거리는 Decimal일 수 있다. 클라이언트 컴포넌트에 넘기기 전에 `String`/`Number`로 바꾸지 않으면 RSC 직렬화 오류가 난다. → Task 3 단계에 명시.
- **사이드바 바로가기:** `#apt`·`#subway`·`#poi`로 가던 앵커가 사라진다. 남은 링크가 없는 id를 가리키면 안 된다. → Task 3·4 테스트에서 앵커 목록을 단언한다.

---

### Task 1: 가까운 역 한 줄 + `LocationFacts`

**Files:**
- Create: `lib/subway/format.ts`
- Create: `components/ui/location-facts.tsx`
- Modify: `components/ui/nearby-subway.tsx:8-10` (로컬 `formatDistance` → `formatStationDistance` import)
- Test: `tests/lib/subway-format.test.ts`, `tests/components/location-facts-ssr.test.ts`

**Interfaces:**
- Produces:
  - `formatStationDistance(m: number): string`. 1000 미만이면 `${m}m`, 이상이면 `${(m/1000).toFixed(1)}km`. 지금 `nearby-subway.tsx`의 로컬 함수를 그대로 옮긴다.
  - `nearestStationLine(result: NearbySubwayResult): string | null`
  - `LocationFacts({ address, subway }: { address: string; subway: NearbySubwayResult | null })`: 서버 컴포넌트, `<dl>`를 렌더한다.

- [ ] **Step 1: 실패하는 테스트**

```ts
// tests/lib/subway-format.test.ts
import { describe, it, expect } from 'vitest';
import { nearestStationLine, formatStationDistance } from '@/lib/subway/format';
const st = (name: string, lines: string[], d: number) => ({ id: name + d, name, lines, isTransfer: false, distanceMeters: d });

describe('nearestStationLine', () => {
  it('끝의 "역"을 뗀 이름이 같으면 노선을 합치고 가까운 거리를 쓴다', () => {
    expect(nearestStationLine({ stations: [st('옥수역', ['경원선'], 560), st('옥수', ['3호선'], 576)], fallback: false }))
      .toBe('옥수역(경원선·3호선) 560m · 도보 7분');
  });
  it('반경 밖 fallback 역도 같은 형식(km)', () => {
    expect(nearestStationLine({ stations: [st('화서', ['경부선'], 1700)], fallback: true })).toBe('화서역(경부선) 1.7km · 도보 21분');
  });
  it('역이 없으면 null', () => {
    expect(nearestStationLine({ stations: [], fallback: false })).toBeNull();
  });
  it('formatStationDistance 경계', () => {
    expect(formatStationDistance(999)).toBe('999m');
    expect(formatStationDistance(1000)).toBe('1.0km');
  });
});
```

`도보 7분`·`21분`은 `lib/walk-minutes.ts`의 `walkMinutes` 결과다. 그 함수가 560m→7, 1700m→21이 아니면 기대값을 그 함수 결과로 맞춘다(함수는 바꾸지 않는다).

`tests/components/location-facts-ssr.test.ts`는 `renderToStaticMarkup`으로 다음을 단언한다.
- `<dt[^>]*>주소</dt>`, `<dd` 안에 주소.
- 역이 있으면 `<dt[^>]*>가까운 역</dt>`.
- `subway: null`이거나 역이 0개면 `가까운 역`이 없다.

- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/lib/subway-format.test.ts tests/components/location-facts-ssr.test.ts` → FAIL(모듈 없음).

- [ ] **Step 3: 구현**

`nearestStationLine`: 첫 역(가장 가까운 역)의 정규화 이름(`name.replace(/역$/, '')`)과 같은 이름의 역을 모두 모은다. 노선은 등장 순서대로 중복 없이 `·`로 잇는다.

`LocationFacts`: 기존 `dl` 스타일(`app/(public)/urban/[category]/_components/park-info.tsx`의 `INFO_GRID`·`INFO_ROW`·`INFO_LABEL`)과 같은 클래스를 쓴다. 출처 캡션은 역 행이 있을 때만 `<SourceCaption ids={['subway']} />`를 붙인다.

- [ ] **Step 4: 통과 확인** — 같은 명령 → PASS. `tests/components/detail-shared-variants-ssr.test.ts`도 PASS여야 한다(`NearbySubway` 표시는 그대로).

- [ ] **Step 5: 커밋**
```bash
git add lib/subway/format.ts components/ui/location-facts.tsx components/ui/nearby-subway.tsx tests/lib/subway-format.test.ts tests/components/location-facts-ssr.test.ts
git commit -m "feat(detail): 위치 섹션용 주소·가까운 역 한 줄(LocationFacts)"
```

### Task 2: `NearbySummary` 컴포넌트

**Files:**
- Create: `components/ui/nearby-summary.tsx` (`'use client'`)
- Create: `components/ui/infra-row.tsx` (`nearby-infra.tsx`의 `InfraRow`를 옮겨 export)
- Modify: `components/ui/nearby-infra.tsx`
  - `InfraRow`를 `infra-row.tsx`에서 import한다.
  - `INFRA_SOURCE`를 `export`한다.
- Test: `tests/components/nearby-summary-ssr.test.ts`

**Interfaces:**
- Consumes: `InfraCategory`(`lib/amenity/infra.ts`), `Modal`(`components/ui/modal.tsx`), `SourceCaption`, `DetailSection`
- Produces:
```ts
export interface NearbySummaryApartment { id: string; name: string; distanceMeters: number; saleLastPrice: number | null; jeonseLastDeposit: number | null }
export function NearbySummary(props: {
  kind: string;                         // '공원' → 제목 '이 공원 주변'
  infra: InfraCategory[];
  apartments?: NearbySummaryApartment[];
  apartmentLimit?: number;              // 기본 10, 이 수에 닿으면 '이상'
}): JSX.Element | null
```

- [ ] **Step 1: 실패하는 테스트** (`renderToStaticMarkup`, 픽스처는 테스트 안에서 만든다)

```ts
it('제목·설명·칸 개수 표기', () => {
  const html = render({ kind: '공원', infra: [cat('hospital', '병원', 12, true), cat('pharmacy', '약국', 1, false)], apartments: apts(10) });
  expect(html).toMatch(/<h2 id="near-h"[^>]*>이 공원 주변<\/h2>/);
  expect(html).toContain('반경 500m~1km 안의 시설 수예요. 눌러서 목록을 볼 수 있어요.');
  expect(html).toContain('12곳 이상');
  expect(html).toContain('1곳');
  expect(html).toContain('반경 1km 10곳 이상');
});
it('닫힌 상태의 HTML에는 시설·단지 이름이 없다', () => {
  const html = render({ kind: '병원', infra: [cat('pharmacy', '약국', 2, false, ['보람약국', '하나약국'])], apartments: apts(3, '힐탑트레져') });
  expect(html).not.toContain('보람약국');
  expect(html).not.toContain('힐탑트레져');
});
it('칸은 button이고 접근 가능한 이름이 있다', () => {
  const html = render({ kind: '학교', infra: [cat('park', '공원', 3, false)] });
  expect(html).toMatch(/<button[^>]*type="button"[^>]*>[\s\S]*공원[\s\S]*3곳/);
});
it('인프라 0·아파트 0이면 아무것도 렌더하지 않는다', () => {
  expect(render({ kind: '공원', infra: [], apartments: [] })).toBe('');
});
it('아파트 0곳이면 아파트 칸이 없다', () => {
  expect(render({ kind: '공원', infra: [cat('park', '공원', 3, false)], apartments: [] })).not.toContain('아파트 실거래가');
});
```

- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/nearby-summary-ssr.test.ts` → FAIL.

- [ ] **Step 3: 구현**
  - `DetailSection id="near" titleId="near-h" title={`이 ${kind} 주변`}`, 설명은 `caption`이 아니라 본문 첫 `p`(14px, `text-ink-sub`)에 둔다.
  - 칸은 `grid grid-cols-2 gap-2 sm:grid-cols-3`이고, 각 칸은 `<button type="button">`이다.
    - 라벨은 13px `text-muted`, 값은 15px `font-bold`이고 값 뒤에 `→`를 붙인다.
    - 테두리 `border-line`, `rounded-card`, hover `bg-brand-soft`.
  - 상태 `open: InfraCategoryKey | 'apt' | null`을 둔다.
    - 인프라 모달은 `nearby-infra.tsx`와 같은 제목 형식이고, 목록은 `InfraRow`다.
    - 아파트 모달 제목은 `반경 1km 아파트 {n}곳`이다. 행은 `/apt/{id}` 링크이고 이름·`{distanceMeters}m`·`formatBillion(saleLastPrice)`·`전세 …`을 보여 준다.
  - 출처: 인프라 종류의 `INFRA_SOURCE` + 아파트가 있으면 `'molit-rtms'`, 중복 제거 후 `<SourceCaption>`.

- [ ] **Step 4: 통과 확인** — 같은 명령 + `tests/components/detail-shared-variants-ssr.test.ts` → PASS.

- [ ] **Step 5: 커밋**
```bash
git add components/ui/nearby-summary.tsx components/ui/infra-row.tsx components/ui/nearby-infra.tsx tests/components/nearby-summary-ssr.test.ts
git commit -m "feat(detail): 주변 시설 개수 블록 NearbySummary(눌러서 목록)"
```

### Task 3: 병원·약국·학교·어린이집 상세에 적용

**Files:**
- Modify: `app/(public)/medical/hospital/[sigunguCode]/[id]/page.tsx:179-195` 부근
- Modify: `app/(public)/medical/pharmacy/[sigunguCode]/[id]/page.tsx`
- Modify: `app/(public)/school/[sigunguCode]/[id]/page.tsx`
- Modify: `app/(public)/childcare/[sigunguCode]/[id]/page.tsx`
- Modify: 각 페이지 사이드바의 바로가기 앵커 목록. `grep -rn "'#apt'\|'#subway'\|'#poi'\|#apt\"\|#poi\"" app/(public)`로 찾는다. 예: `hospital-sidebar.tsx`.
- Test: `tests/components/facility-detail-pages-structure.test.ts` (기존 파일에 추가)

**Interfaces:**
- Consumes: Task 1 `LocationFacts`, Task 2 `NearbySummary`·`NearbySummaryApartment`

각 페이지에서 할 일:
1. `<DetailSection id="map">` 안 `LocationViewer` 아래에 `<LocationFacts address={…페이지가 이미 쓰는 주소 문자열} subway={subway} />`를 넣는다.
2. `<NearbyApartments …/>`·`<NearbySubway …/>`·`<NearbyInfra …/>`·`<BoardBriefingSection />`를 지운다. 그 자리에 `coord`가 있을 때만 `<NearbySummary kind="병원" infra={infra} apartments={apts.map(toSummaryApt)} />`를 넣는다. kind는 페이지에 맞게 쓴다.
   - `toSummaryApt`는 `components/ui/nearby-summary.tsx`에 `export function toSummaryApt(a: NearbyApartment): NearbySummaryApartment`로 둔다. id는 `String`, 거리·가격은 `Number`/`null`로 바꾼다.
3. `RelatedGuides`와 `Faq`, `MainSourceBlock`은 그대로 둔다(MEDICAL·SCHOOL·CHILDCARE 매핑 유지).
4. 미사용 import를 지운다(`pnpm lint`가 잡는다).
5. 사이드바 앵커: `#apt`·`#subway`·`#poi`를 빼고 `{ href: '#near', label: '주변' }`을 위치 다음에 넣는다. 형식은 각 사이드바 기존 앵커 배열 형식을 따른다.

- [ ] **Step 1: 실패하는 테스트**

`facility-detail-pages-structure.test.ts`의 기존 방식(소스 정적 검사)을 따라, 4개 페이지 파일마다 다음을 단언한다.
- `NearbySummary`·`LocationFacts`를 포함한다.
- `NearbyApartments`·`NearbySubway`·`NearbyInfra`·`BoardBriefingSection`을 포함하지 않는다.
- 사이드바 소스에 `#poi`·`#subway`·`#apt`가 없고 `#near`가 있다.

- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/facility-detail-pages-structure.test.ts` → FAIL.
- [ ] **Step 3: 4개 페이지와 사이드바 수정**
- [ ] **Step 4: 통과 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components` → PASS. 깨진 스냅샷(`facility-detail-shell-ssr`, `facility-detail-*-ssr`)은 diff가 위 섹션 변경뿐인지 확인한 뒤 `-u`로 갱신한다.
- [ ] **Step 5: 커밋**
```bash
git add "app/(public)/medical" "app/(public)/school" "app/(public)/childcare" components/ui/nearby-summary.tsx tests/components
git commit -m "feat(facility): 병원·약국·학교·어린이집 상세 — 공용 목록을 '이 ○○ 주변'으로"
```
`git add`할 때 `git status`로 이 태스크에서 고친 파일만 올라갔는지 확인한다.

### Task 4: 공원·주차장·충전소 상세에 적용

**Files:**
- Modify: `app/(public)/urban/[category]/[id]/page.tsx:236-257`
- Modify: `app/(public)/urban/charger/[id]/page.tsx`
- Modify: `app/(public)/urban/[category]/[id]/page.tsx`의 `PARK_ANCHORS`, `app/(public)/urban/[category]/_components/urban-detail-sidebar.tsx`의 기본 앵커, 충전소 사이드바
- Test: `tests/components/facility-detail-pages-structure.test.ts`

Task 3과 같은 교체를 한다(kind: `def.slug === 'park' ? '공원' : '주차장'`, 충전소는 `'충전소'`). 그리고 **`RelatedGuides`를 지운다.** 이 페이지들은 LIFE 카테고리 가이드를 받아서 주제가 맞지 않는다(spec W1).

- [ ] **Step 1: 실패하는 테스트**

Task 3 단언을 urban 두 파일에도 추가한다. 추가로 두 파일에 `RelatedGuides`가 없음을 단언한다.

- [ ] **Step 2: 실패 확인** → FAIL.
- [ ] **Step 3: 수정**
- [ ] **Step 4: 통과 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components tests/lib` → PASS(스냅샷 갱신은 Task 3과 같은 기준).
- [ ] **Step 5: 커밋**
```bash
git add "app/(public)/urban" tests/components
git commit -m "feat(urban): 공원·주차장·충전소 상세 — 공용 목록 축소, 무관 가이드 제거"
```

### Task 5: e2e 갱신과 전체 검증

**Files:**
- Modify: `tests/e2e/facility-detail.spec.ts`, `tests/e2e/urban-park-detail.spec.ts`, `tests/e2e/urban-parking-detail.spec.ts`, `tests/e2e/school-detail.spec.ts`, `tests/e2e/childcare.spec.ts`, `tests/e2e/subway.spec.ts`. 시설 상세에서 `주변 생활 인프라`·`근처 지하철역`·`주변 아파트 실거래가`를 기대하는 줄만 고친다. 아파트·빌라·오피스텔 기대값은 그대로 둔다.

- [ ] **Step 1:** `grep -n "주변 생활 인프라\|근처 지하철역\|주변 아파트 실거래가\|관련 가이드\|브리핑" tests/e2e/*.spec.ts`로 시설 상세 대상 줄을 찾는다. 그 줄을 `이 {종류} 주변` 섹션과 칸 버튼 클릭 → 모달 제목 확인으로 바꾼다. 모달 확인은 병원 상세 1곳에만 넣는다.
- [ ] **Step 2:** `pnpm seed:e2e && pnpm test:e2e:local tests/e2e/facility-detail.spec.ts tests/e2e/urban-park-detail.spec.ts tests/e2e/urban-parking-detail.spec.ts tests/e2e/school-detail.spec.ts tests/e2e/childcare.spec.ts tests/e2e/subway.spec.ts tests/e2e/apt-detail.spec.ts tests/e2e/officetel-villa-infra.spec.ts` → 통과. 아파트·빌라 spec이 바뀌지 않고 통과해야 한다.
- [ ] **Step 3:** `pnpm lint && pnpm typecheck && pnpm test:unit && pnpm build` → 통과.
- [ ] **Step 4:** 실데이터 QA(읽기전용 터널). 공원·병원·학교·어린이집·약국·충전소 각 1곳을 360px·1280px에서 캡처하고 다음을 확인한다.
  - 칸을 눌렀을 때 모달 목록이 뜬다.
  - 위치 아래 역 줄이 맞다.
  - 같은 이름의 역(옥수 등)이 한 줄로 합쳐진다.
- [ ] **Step 5:** Step 4의 읽기전용 터널 서버에서 시설 상세 HTML을 `curl`로 저장한다. 로컬 `.env.local` DB는 비어 있어서 내용 없는 200이 나오니 쓰지 않는다. `python3 -I docs/adsense/audit-2026-12/scripts/measure.py <파일들>`로 공용 비율이 25% 이하인지 확인하고, 결과를 PR 본문에 붙인다.
- [ ] **Step 6: 커밋**
```bash
git add tests/e2e
git commit -m "test(e2e): 시설 상세 '이 ○○ 주변' 블록 기대값"
```
