# 디자인 B안 PR5 — 시설 목록·지역(T4) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** T4 시설 목록·지역 라우트 11개를 B안 시안(병원·의원 목록이 대표)의 레이아웃으로 바꾼다. 머리는 형제 탭이 붙은 전폭 흰 띠가 되고, 필터는 260px 흰 블록 안에서 fill 구분선으로 그룹을 나눈다. 결과는 카드 더미 대신 한 블록 안의 행 목록이 되고(xl부터 오른쪽 300px 수치 열), FAQ는 본문 열 안의 블록형이 된다. 문구, 필터 항목과 동작, 페이지 이동 방식, 데이터 조회, `metadata`/`revalidate`/redirect/notFound는 그대로 둔다.

**Architecture:** 9개 목록 페이지는 지금 같은 셸(빵부스러기 → 흰 카드 히어로 → `SiblingTabs` 카드 → 모바일 필터 버튼 → 280px 사이드바 + 건수 카드 + 카드 목록 + 페이지 + 출처 → 전폭 FAQ)을 각자 복사해 쓰고 있다. 그래서 셸을 `FacilityListLayout` 하나로 모으고, 행은 `FacilityRow` 하나로 모은다. 카드 7종은 이 행에 자기 필드를 넘기는 얇은 래퍼가 된다. `PageHeader`에는 `actions`·`tabs` 슬롯을 opt-in으로 더한다. 넘기지 않으면 마크업이 지금과 같아서 목록·허브·상세 히어로는 바뀌지 않는다. FAQ는 PR3의 `variant="block"`을 T4 페이지에서만 켠다. `SiblingTabs`·`FilterSelect`·카드·필터 패널·모바일 시트는 T4 라우트에서만 쓰므로 직접 바꾼다.

**Tech Stack:** Next.js 15 App Router, React 19, Tailwind v4 `@theme` 유틸리티, `cn`(clsx + tailwind-merge **v2**), lucide-react, vitest `renderToStaticMarkup` SSR 테스트(node 환경, `globalThis.React` shim + `createElement`, testing-library 없음, 클라이언트 훅은 `vi.mock('next/navigation')`), Playwright e2e.

**Spec:** `docs/superpowers/specs/2026-12-08-design-system-b-rollout.md` (§1 범위, §2 토큰, §3 `PageHeader`·`Block`/`Row`·`Chip`·`Pagination`, §4 T4 행, §5 PR5, §6 검증, §9 "같은 템플릿의 다른 라우트는 대표 화면 구조를 따른다")

**시안(레이아웃 기준):** `/private/tmp/claude-501/-Users-jiyeonjeong-project-imjang-on/81c23a34-d97f-409c-ba63-e6a7c718bf67/scratchpad/canvas/project/B-T4-Facility-List-Desktop.dc.html`(1280)과 `B-T4-Facility-List-Mobile.dc.html`(390)이다. 둘 다 병원·의원 목록이다. 구현자는 태스크마다 해당 마크업을 열어 간격과 크기를 맞춘다. 시안 캡션색 `#646f7c`는 `text-muted`, 칩 글자 `#333d4b`는 PR1 `Chip` 그대로 쓴다. **시안 문구가 운영과 다르면 운영 문구를 유지한다.** 차이는 문서 끝 표에 있다. 약국·어린이집·학교·도시인프라·상권 목록과 지역 페이지는 시안이 없으므로 같은 구조를 따른다. 지역 인덱스(`/childcare/regions`·`/school/regions`)는 머리 띠 + 시도별 `Section`/`Block`으로 맞춘다.

**Branch:** `feat/design-b-facility-list`(체크아웃됨). 이 브랜치는 `feat/design-b-detail`(PR #386) 위에 있고, 그 브랜치는 `feat/design-b-list`(PR #385) 위에 있다. 둘 다 아직 머지 전이다. PR base는 `feat/design-b-detail`이고, 앞 PR이 머지되면 main으로 rebase한다.

## Global Constraints

- 범위는 레이아웃과 표현만이다(스펙 §1). 문구, 필터 항목·옵션·URL 파라미터·`page` 삭제·`router.push` 경로, 시트의 초기화/조회 동작, 페이지 이동 방식은 바꾸지 않는다. 병원·약국은 `<Link>` 번호 목록이고, 나머지는 공용 `Pagination`이다. 데이터 조회, `metadata`, `revalidate`, `redirect`, `notFound`, `generateStaticParams`도 그대로 둔다. 기존 테스트의 문구 단언도 수정하지 않는다. 깨지면 구현이 틀린 것이다.
- 새 컨트롤을 만들지 않는다. 시안의 병원 "종류" 칩 16개는 지금의 `FilterSelect`로 둔다. 시안의 모바일 sticky 이름 검색과 칩 줄도 만들지 않고, PR3처럼 흰 필터 줄 + `필터` 버튼 + `BottomSheet`를 쓴다. 시안의 "출처 + 페이지" 한 줄 배치도 쓰지 않는다. 지금처럼 페이지 아래에 출처가 온다.
- **e2e가 기대는 구조는 지킨다.** 결과 행은 `<a><article>…</article></a>`여야 한다(`page.locator('article')`, `a:has(article)`). 형제 탭은 `data-testid="sibling-tabs"`를 유지하고, 활성 탭은 `aria-current="page"`인 `<span>`이어야 한다. 필터 그룹 제목은 `h3`이고(`'운영 형태'`·`'마트 종류'`), h1 이름도 그대로다(`'주차장'`·`/송파구.*어린이집/`·`'어린이집찾기'`). 체크박스 접근 이름(`/24시간/`)과 모바일 버튼 이름(`/필터/`), 빈 결과 문구(`조건에 맞는 주차장이 없습니다.`)도 바꾸지 않는다.
- 색은 PR1 유틸리티만 쓴다(`bg`·`surface`·`fill`·`fill-subtle`·`line`·`ink`·`ink-sub`·`muted`·`brand`·`brand-strong`·`brand-soft`·`deal-*`). 수정하는 줄에서는 `var(--color-*)` 표기와 `bg-white`·`text-white`·`rounded-xl`을 유틸리티로 바꾼다. 하드코딩 hex 예외는 `#C3D3F7` 하나다(활성 페이지 번호의 안쪽 테두리, PR1 `Chip`·`Pagination`과 같은 값). 테스트가 `var()`를 걷어낼 필요가 없게, 바꾼 파일의 렌더 결과에는 `var(--color-`가 없어야 한다.
- **twMerge v2 함정:** `cn`은 커스텀 radius 이름(`rounded-card`·`rounded-section`)을 병합하지 못해 둘 다 남긴다. 또 호출자가 `bg-*`를 넘기면 톤이 있는 `Badge`/`Chip`의 bg가 지워진다. 그래서 `Badge`에는 `className`으로 bg나 radius를 넘기지 않는다. 색은 `tone`으로만 고른다.
- 활성 표시는 검정 면을 쓰지 않는다. 칩과 활성 페이지 번호는 `bg-brand-soft text-brand-strong shadow-[inset_0_0_0_1px_#C3D3F7]`이고, 형제 탭 활성은 `text-brand` + 2px `border-brand` 밑줄이다. 표면(블록·행)에는 그림자 없이 1px `border-line`(바깥)과 `border-fill`(블록 안 구분선)을 쓴다. 그림자는 `BottomSheet`의 `shadow-overlay`뿐이다.
- radius: 블록 `md:rounded-section`(20), 지역 셀 `rounded-card`(14), 입력·셀렉트·버튼 `rounded-field`(10), 칩·페이지 번호·필터 버튼 `rounded-chip`(8), 태그 `rounded-tag`(6, `Badge` 기본값).
- 모바일(md 미만): 행 블록은 좌우 꽉 찬 흰 띠(`border-y`)다. 건수 줄·출처·페이지처럼 블록 밖 글자는 `px-4`로 들인다. **768~1279**에서는 사이드바(260)가 있어 본문 열이 440~696px이므로 행은 모바일과 같은 세로 쌓기다. 수치 열을 오른쪽 300px로 빼는 2열 행은 **xl(1280)부터**다.
- 한글 본문은 14px 이상이다. 13px(`text-[13px]`)은 라벨·메타·출처(주소·전화 줄, 행 수치, 건수 캡션, 지역 셀 개수)에만 쓴다. 지금 `text-xs`(12)인 행의 보조 줄(의사·개원, 주차 요약, 시장 유형)은 14px `text-ink-sub`로 올린다. 이것은 읽는 문장이다. 12px은 `Badge`와 필터 개수 점에만 남긴다.
- 긴 글자는 `min-w-0` + `break-words`로 감싼다. 시안의 `학교법인가톨릭학원가톨릭대학교서울성모병원`처럼 공백 없는 이름과 긴 도로명 주소가 대상이다. 주소 `truncate`는 풀어서 줄바꿈한다. 390에서 `document.scrollingElement.scrollWidth === 390`이어야 한다. 숫자 값과 건수에는 `tabular-nums`를 붙인다.
- 이모지 교체는 PR11 몫이다. `📍 지역별 … 찾기 →`, `♿`, `⏰`, 필터 라벨의 `♿`·`⏰`은 남긴다. 단, 행 왼쪽의 48px 이모지 타일(🏥 💊 👶 🏫 `def.emoji`, `PARK_TYPE_EMOJI`)은 시안에 없는 레이아웃 장식이므로 PR4의 🏢 타일처럼 뺀다. 그 결과 안 쓰게 된 import는 지운다.
- 광고는 계속 렌더하지 않는다. 사이드바의 주석 처리된 광고 블록은 `FacilityListLayout` 안에 한 벌로 옮겨 남긴다.
- 상권·편의(`/amenity/[category]`)는 비공개다. `lib/amenity/visibility.ts`의 `isAmenityPublic()`이 `false`이고, `middleware.ts`가 `/amenity/**`를 `/_amenity-hidden`으로 rewrite해 404를 낸다. 같은 셸·행·필터를 쓰므로 코드는 함께 옮기지만, 검증은 유닛 테스트와 빌드까지만 한다. 스크린샷과 e2e는 하지 않는다(`amenity-*` e2e는 `test.skip(!isAmenityPublic())`).
- 테스트는 시각에 기대지 않는다. 개원·개설 연도는 고정 ISO 문자열에서 `getUTCFullYear()`로 읽으므로 그대로 둔다. `Date.now()`가 필요한 단언이 생기면 `vi.useFakeTimers()` + `vi.setSystemTime`을 쓴다.
- 커밋은 태스크마다 한다. `git add`에는 파일 이름을 지정한다. 미추적 `.claude/agents/`, `.github/agents/`, `.github/hooks/`, `docs/adsense/audit-2026-10/`, `docs/superpowers/specs/2026-11-03-…`과 무시되는 `app/(public)/urban/**/.omc/`가 섞이면 안 된다. 커밋 메시지 끝에 빈 줄을 두고 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`를 붙인다.
- 유닛 실행 명령은 `pnpm exec dotenv -e .env.test -- vitest run <파일>`이다. 완료 전에 `pnpm lint`를 반드시 돌린다. typecheck는 미사용 import(이모지 상수, `Badge`, `Link`, `SourceCaption`)를 잡지 못한다.

## Review Focus

1. **390px 가로 넘침:** 넘침 후보는 공백 없는 긴 병원 이름 h3 + 태그 2개, 긴 도로명 주소(지금은 `truncate`), 상권 4개 형제 탭, 필터 줄, 지역 셀 그리드다. Task 3 테스트가 `min-w-0 break-words`와 `truncate` 부재를 고정한다. Task 1 테스트는 탭 `overflow-x-auto`를 고정한다. Task 4의 새 e2e가 5개 경로에서 `scrollWidth === 390`을 재고, Task 6 실데이터 실측이 결과를 확인한다.
2. **사이드바 필터가 뷰포트보다 긴 경우:** 주차장 필터는 6그룹(이름·지역·운영 형태·요금·주차장 종류·부가)이라 1280×800에서 sticky 사이드바가 화면보다 길어진다. PR3처럼 `max-h-[calc(100vh-104px)] overflow-y-auto`가 블록에 있어야 아래 그룹에 닿는다. FAQ가 본문 열로 들어오므로, FAQ까지 스크롤하는 동안 사이드바가 붙어 있어도 겹치지 않아야 한다. Task 1 테스트가 클래스를 단언하고, Task 6이 1280×800에서 확인한다.
3. **e2e 셀렉터가 깨지는 경우:** 행에서 `<article>`이 빠지거나, 활성 탭이 `Link`가 되거나, `data-testid`가 내부 `nav`로 옮겨지면 `childcare`·`sibling-tabs`·`urban-parking-list` e2e가 조용히 다른 요소를 잡거나 실패한다. Task 1 테스트가 `data-testid` 위치와 `aria-current` span을 단언하고, Task 3 테스트가 `<a …><article`을 단언한다.
4. **빈 결과·DB 폴백:** 도시인프라·상권 목록은 조회가 실패하면 `rows: []`, `total: 0`으로 폴백한다. 이때 건수 줄 `0개 주차장`과 빈 블록 안의 기존 문구만 나와야 한다. 페이지 영역은 `totalPages > 1`일 때만 그린다. 지역 인덱스에서 `counts`가 빈 `Map`이면 모든 셀이 `0`이다. Task 1 테스트가 `isEmpty` 렌더를, Task 5 테스트가 빈 지역 목록 렌더를 단언한다.
5. **다른 템플릿으로 번지는 변경:** `PageHeader`는 목록·허브 3·상세 3에서 쓴다. `actions`/`tabs`를 넘기지 않으면 출력이 바이트 단위로 같아야 한다. `CategoryFaq` 기본 `'cards'`는 finance·subscription·jeonse-guarantee에서 그대로여야 한다. 공용 `Pagination`(청약·금융·게시판·실거래 표)은 손대지 않는다. Task 1 테스트가 `PageHeader` 기본 출력 불변을 단언한다. Task 2·4 Step은 `grep`으로 `FilterSelect`·`SiblingTabs` 사용처가 T4뿐인지 확인한다.

---

## 라우트 매핑표 (시안 → 현재 파일 → 바꾸는 것)

| 라우트 | 페이지 파일 | 머리 띠(`PageHeader`) | 필터(사이드바·시트) | 행 | 페이지 이동 | 출처 | FAQ | Task |
|---|---|---|---|---|---|---|---|---|
| `/medical/hospital` | `medical/hospital/page.tsx` | 빵 `홈 › 의료시설 › 병원·의원`, eyebrow `의료시설 · 병원·의원`, 설명(건수 굵게), `tabs` 형제 탭 | `hospital-filter-panel`·`-mobile-filter-sheet` | `HospitalCard` | `<Link>` 번호 → `MedicalPageLinks`(칩 규칙) | `hira` | `hospital` block | 4 |
| `/medical/pharmacy` | `medical/pharmacy/page.tsx` | 같은 구조(약국) | `pharmacy-*` | `PharmacyCard` | `MedicalPageLinks` | `hira` | `pharmacy` block | 4 |
| `/childcare` | `childcare/page.tsx` | 빵 `홈 › 어린이집찾기`, eyebrow `생활편의 · 어린이집찾기`, `actions` `📍 지역별 어린이집 찾기 →`, `tabs` | `childcare-*` | `ChildcareCard` | `ChildcarePagination`(공용 `Pagination`, 변경 없음) | 없음 유지 | `childcare` block | 4 |
| `/childcare/[sigunguCode]` | `childcare/[sigunguCode]/page.tsx` | 빵 `홈 › 어린이집찾기 › {fullName}`, eyebrow `어린이집찾기 · {fullName}`, h1 `{sigungu} 어린이집`, 설명 `전체 N개 · 전국에서 검색 →`. 탭 없음 | 같음(`sidoList` 없음) | `ChildcareCard` | 같음 | `childcare` | 없음 | 4 |
| `/childcare/regions` | `childcare/regions/page.tsx` | 빵 `홈 › 어린이집찾기 › 지역별`, h1 | — | 시도별 `Section` + 셀 그리드 | — | 없음 | 없음 | 5 |
| `/school` | `school/page.tsx` | `/childcare`와 같은 구조(학교) | `school-*` | `SchoolCard` | `SchoolPagination` | 없음 유지 | `school` block | 4 |
| `/school/[sigunguCode]` | `school/[sigunguCode]/page.tsx` | `/childcare/[sgg]`와 같은 구조(`regionDisplay`) | 같음 | `SchoolCard` | 같음 | `neis` | 없음 | 4 |
| `/school/regions` | `school/regions/page.tsx` | 빵 `홈 › 학교찾기 › 지역별`, h1, 설명 | — | 시도별 `Section` + 셀 그리드 | — | 없음 | 없음 | 5 |
| `/urban/[category]` | `urban/[category]/page.tsx` | 빵 `홈 › 도시인프라 › {breadcrumbLabel}`, eyebrow `도시인프라 · {breadcrumbLabel}`, `tabs` | `urban-*` | `UrbanCard`(주차장·충전소) / `ParkCard`(공원) | `UrbanPagination` | `URBAN_SOURCE[slug]` | `{slug}` block | 4 |
| `/amenity/[category]` (비공개) | `amenity/[category]/page.tsx` | 같은 구조(상권·편의) | `amenity-*` | `AmenityCard` | `AmenityPagination` | `AMENITY_SOURCE[slug]` | 없음(지금도 없음) | 4 |

페이지 파일 경로의 앞부분 `app/(public)/`은 생략했다. 시안 부분과 컴포넌트의 대응은 다음과 같다.

| 시안 부분 | 컴포넌트 | 변경 | Task |
|---|---|---|---|
| 흰 머리 띠 + 아래 형제 탭(2px brand 밑줄) | `components/ui/page-header.tsx`, `app/(public)/_components/sibling-tabs.tsx` | `PageHeader`에 `actions`·`tabs` 슬롯. `SiblingTabs` 카드 → 띠 바닥에 붙는 밑줄 탭 | 1 |
| 260px 필터 블록 + 결과 열 + 본문 열 FAQ | 신규 `app/(public)/_components/facility-list-layout.tsx` | 셸 한 벌(`FacilityListLayout`, `ListBreadcrumb`) | 1 |
| 필터 그룹(fill 구분선)·42px 필드 | `filter-select.tsx`, 신규 `facility-filter.tsx`, 필터 패널 6개 | `gap-6` → 그룹 구분선, 필드 `rounded-field`, brand 포커스 | 2 |
| 모바일 흰 필터 줄 | 모바일 시트 6개 | `rounded-xl bg-brand text-white` 버튼 → PR3 흰 칩 버튼 + `SlidersHorizontal` | 2 |
| 행(이름+태그 / 주소·전화 캡션 / 보조 줄 / 수치 열) | 신규 `app/(public)/_components/facility-row.tsx`, 카드 7개 | 카드 → `FacilityRow`. 타입 태그 `neutral`, 응급실 `brand` | 3 |
| 페이지 번호 칩 | 신규 `app/(public)/medical/_components/medical-page-links.tsx` | 병원·약국 인라인 링크 목록을 모아 칩 규칙으로 | 4 |
| 자주 묻는 질문 블록 | `CategoryFaq variant="block"`(PR3, 코드 변경 없음) | 페이지에서 켜고 본문 열로 | 4 |

---

### Task 1: 셸 — `PageHeader` `actions`·`tabs` 슬롯, 밑줄 형제 탭, `FacilityListLayout`

**Files:**
- Modify: `components/ui/page-header.tsx`
- Modify: `app/(public)/_components/sibling-tabs.tsx`
- Create: `app/(public)/_components/facility-list-layout.tsx`
- Modify: `DESIGN.md:266-270`("상세 컴포넌트" 단락 끝에 "시설 목록(PR5)" 두 줄: `PageHeader actions/tabs`, `FacilityListLayout`/`FacilityRow`)
- Test: `tests/components/facility-list-shell-ssr.test.ts`(신규)

**Interfaces:**
- Produces:
  ```ts
  // components/ui/page-header.tsx — 기존 props + 두 슬롯
  actions?: React.ReactNode;   // 설명 아래 링크 줄: <div className="mt-3 flex flex-wrap gap-2">
  tabs?: React.ReactNode;      // 띠 바닥 탭: <div className="mt-4 md:mt-5">. 있으면 안쪽 컨테이너 pb-0 md:pb-0
  // 렌더 순서: breadcrumb → eyebrow → h1 → description → actions → stats → tabs
  // app/(public)/_components/facility-list-layout.tsx — 훅 없음(서버 컴포넌트)
  export interface BreadcrumbItem { label: React.ReactNode; href?: string }
  export function ListBreadcrumb({ items }: { items: BreadcrumbItem[] }): JSX.Element
  export interface FacilityListLayoutProps {
    header: React.ReactNode;        // <PageHeader …/>
    mobileFilter: React.ReactNode;  // <Suspense><XMobileFilterSheet …/></Suspense>
    filterPanel: React.ReactNode;   // <Suspense fallback={…}><XFilterPanel …/></Suspense>
    countLabel: React.ReactNode;    // <><span className="tabular-nums">{n}</span>개 병원·의원</>
    isEmpty: boolean;
    emptyText: React.ReactNode;     // 기존 문구 그대로
    children?: React.ReactNode;     // 행들(FacilityRow)
    pagination?: React.ReactNode;   // 페이지 컴포넌트(자체적으로 totalPages<=1이면 null이거나 호출자가 조건부로)
    source?: React.ReactNode;       // <SourceCaption … className="px-4 md:px-0" />
    faq?: React.ReactNode;          // <CategoryFaq … variant="block" />
  }
  export function FacilityListLayout(p: FacilityListLayoutProps): JSX.Element
  ```
- `PageHeader` 클래스 계약: 안쪽 컨테이너를 `cn('mx-auto max-w-[1180px] px-4 pb-5 pt-1.5 md:px-6 md:pb-7 md:pt-6', tabs && 'pb-0 md:pb-0')`로 바꾼다. 둘 다 표준 유틸리티라 twMerge가 병합한다. `tabs`가 없으면 클래스 문자열이 지금과 같아야 한다.
- `ListBreadcrumb`: `<nav className="flex flex-wrap items-center gap-1.5 text-[13px] text-muted">`. 각 항목 사이에 `<span>›</span>`(지금처럼 aria-hidden 없음)을 둔다. `href`가 있으면 `<Link href>`, 없으면(마지막) `<span className="font-semibold text-ink-sub">`.
- `SiblingTabs`: 바깥 `<div data-testid="sibling-tabs" className="-mb-px">`(띠 바닥선 위에 밑줄을 겹친다). 카드 클래스는 뺀다. `nav`는 `flex gap-5 overflow-x-auto overflow-y-hidden md:gap-6`이다. 항목 공통은 `whitespace-nowrap border-b-2 pb-2.5 text-[15px] font-bold md:pb-3 md:text-base`이다. 활성은 `border-brand text-brand`(`<span aria-current="page">`), 비활성은 `border-transparent text-muted hover:text-ink`. `Soon` 버튼·`SoonModal`·`Badge tone="gray"`는 그대로 둔다. `-mb-px`를 항목이 아니라 바깥 div에 두는 이유는, `nav`의 `overflow-y-hidden`이 항목의 음수 마진을 잘라 내기 때문이다.
- `FacilityListLayout` 마크업(PR3 `/list` 셸과 같은 값):
  ```tsx
  <>
    {header}
    {mobileFilter}
    <div className="mx-auto max-w-[1180px] pb-16 md:flex md:items-start md:gap-5 md:px-6 md:pt-6">
      <aside className="sticky top-[88px] hidden w-[260px] shrink-0 md:block">
        <div className="max-h-[calc(100vh-104px)] overflow-y-auto rounded-section border border-line bg-surface px-5 pb-3.5 pt-1.5">{filterPanel}</div>
        {/* 광고 영역 (AdSense 미연동 — 연동 후 활성화) … 기존 주석 한 벌 */}
      </aside>
      <main className="min-w-0 flex-1">
        <p className="px-4 pb-2 pt-3 text-sm font-bold text-ink md:px-0 md:pb-3 md:pt-0 md:text-base">{countLabel}</p>
        {isEmpty
          ? <Block className="border-y border-line bg-surface px-4 py-12 text-center text-muted">{emptyText}</Block>
          : <Block className="border-y border-line bg-surface md:overflow-hidden">{children}</Block>}
        {pagination ? <div className="mt-4 px-4 md:mt-6 md:px-0">{pagination}</div> : null}
        {source}
        {faq}
      </main>
    </div>
  </>
  ```

- [ ] **Step 1: 실패하는 테스트 작성** — `facility-list-shell-ssr.test.ts`. `vi.mock('@/app/(public)/_components/soon-modal', () => ({ SoonModal: () => null }))`(Modal 포털을 SSR에서 피함). `r = renderToStaticMarkup`.
  ```ts
  describe('PageHeader 슬롯', () => {
    it('actions·tabs가 없으면 지금 마크업 그대로(목록·허브·상세 보호)', () => {
      const h = r(createElement(PageHeader, { title: 'T', description: 'D' }));
      expect(h).toContain('class="mx-auto max-w-[1180px] px-4 pb-5 pt-1.5 md:px-6 md:pb-7 md:pt-6"');
      expect(h).not.toContain('mt-4 md:mt-5'); expect(h).not.toContain('mt-3 flex flex-wrap gap-2');
    });
    it('tabs가 있으면 바닥 여백 0, 설명 → actions → tabs 순서', () => {
      const h = r(createElement(PageHeader, { title: 'T', description: 'D', actions: createElement('a', { href: '/r' }, 'ACT'), tabs: createElement('div', { 'data-t': '1' }) }));
      expect(h).toMatch(/pb-0 md:pb-0/); expect(h).not.toMatch(/\bpb-5\b|md:pb-7/);
      expect(h.indexOf('>D<')).toBeLessThan(h.indexOf('ACT')); expect(h.indexOf('ACT')).toBeLessThan(h.indexOf('data-t'));
    });
  });
  describe('SiblingTabs 밑줄 탭', () => {
    it('testid는 바깥, 활성은 aria-current span + brand 밑줄, 카드 없음', () => {
      const h = r(createElement(SiblingTabs, { currentHref: '/medical/hospital' }));
      expect(h).toMatch(/^<div data-testid="sibling-tabs" class="-mb-px">/);
      expect(h).toMatch(/<span aria-current="page" class="[^"]*border-brand[^"]*text-brand[^"]*">병원·의원<\/span>/);
      expect(h).toMatch(/<a [^>]*href="\/medical\/pharmacy"[^>]*class="[^"]*border-transparent[^"]*text-muted/);
      for (const c of ['overflow-x-auto', 'border-b-2', 'text-[15px]', 'md:text-base']) expect(h).toContain(c);
      for (const bad of ['rounded-card', 'var(--color-', 'bg-white']) expect(h).not.toContain(bad);
    });
    it('그룹에 없는 경로는 렌더하지 않음', () => {
      expect(r(createElement(SiblingTabs, { currentHref: '/childcare/11710' }))).toBe('');
    });
  });
  describe('FacilityListLayout', () => {
    const base = { header: createElement('header', null, 'H'), mobileFilter: createElement('div', { 'data-m': '1' }), filterPanel: createElement('div', { 'data-f': '1' }), countLabel: '3개 병원·의원', emptyText: '조건에 맞는 병원·의원이 없습니다.' };
    it('260 사이드바 블록(sticky·max-h 스크롤), 건수 줄, 행 블록, 순서', () => {
      const h = r(createElement(FacilityListLayout, { ...base, isEmpty: false, children: createElement('a', { href: '/x' }, 'ROW'), pagination: createElement('nav', null, 'PG'), source: createElement('p', null, 'SRC'), faq: createElement('section', null, 'FAQ') }));
      for (const c of ['w-[260px]', 'sticky top-[88px]', 'max-h-[calc(100vh-104px)] overflow-y-auto', 'rounded-section border border-line bg-surface', 'md:overflow-hidden', 'border-y border-line', 'md:items-start']) expect(h).toContain(c);
      const order = ['H', 'data-m', 'data-f', '3개 병원·의원', 'ROW', 'PG', 'SRC', 'FAQ'].map((s) => h.indexOf(s));
      expect(order.every((v) => v >= 0)).toBe(true); expect(order).toEqual([...order].sort((a, b) => a - b));
      expect(h.indexOf('<main')).toBeLessThan(h.indexOf('FAQ'));   // FAQ는 본문 열 안
      for (const bad of ['var(--color-', 'rounded-xl', 'w-[280px]', 'shadow']) expect(h).not.toContain(bad);
    });
    it('빈 결과: 문구만 든 블록, 행·페이지 없음', () => {
      const h = r(createElement(FacilityListLayout, { ...base, countLabel: '0개 주차장', emptyText: '조건에 맞는 주차장이 없습니다.', isEmpty: true }));
      expect(h).toMatch(/py-12 text-center text-muted">조건에 맞는 주차장이 없습니다\.</); expect(h).toContain('0개 주차장');
      expect(h).not.toContain('md:overflow-hidden');
    });
    it('ListBreadcrumb: 링크 + 마지막 span, 13px muted', () => {
      const h = r(createElement(ListBreadcrumb, { items: [{ label: '홈', href: '/' }, { label: '의료시설', href: '/medical/hospital' }, { label: '병원·의원' }] }));
      expect(h).toMatch(/^<nav class="flex flex-wrap items-center gap-1.5 text-\[13px\] text-muted">/);
      expect(h).toContain('<a href="/">홈</a><span>›</span>'); expect(h).toMatch(/<span class="font-semibold text-ink-sub">병원·의원<\/span><\/nav>$/);
    });
  });
  ```
  기존 `tests/components/list-page-ssr.test.ts`·`hub-ssr.test.ts`·`property-detail-hero-ssr.test.ts`·`detail-primitives-ssr.test.ts`는 손대지 않고 그대로 통과해야 한다.
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/facility-list-shell-ssr.test.ts` → FAIL(`facility-list-layout` 모듈 없음, `SiblingTabs` 카드 클래스)
- [ ] **Step 3: 구현** — Interfaces대로 바꾼다. `SiblingTabs` 사용처가 T4 목록 6개뿐인지 `grep -rn "SiblingTabs" app` 결과로 확인한다(`finance-tabs.tsx`는 주석에서 이름만 언급하고 import하지 않는다).
- [ ] **Step 4: 통과 확인** — Step 2 명령 + `pnpm exec dotenv -e .env.test -- vitest run tests/components/list-page-ssr.test.ts tests/components/hub-ssr.test.ts tests/components/property-detail-hero-ssr.test.ts tests/components/detail-primitives-ssr.test.ts` → 전부 PASS
- [ ] **Step 5: 커밋**
  ```bash
  git add components/ui/page-header.tsx 'app/(public)/_components/sibling-tabs.tsx' 'app/(public)/_components/facility-list-layout.tsx' DESIGN.md tests/components/facility-list-shell-ssr.test.ts
  git commit -m "feat(facility-list): PageHeader actions·tabs 슬롯, 밑줄 형제 탭, 시설 목록 셸

  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
  ```

### Task 2: 필터 — 그룹 구분선·42px 필드, 흰 모바일 필터 줄

**Files:**
- Create: `app/(public)/_components/facility-filter.tsx`
- Modify: `app/(public)/_components/filter-select.tsx`
- Modify: 필터 패널 6개 — `medical/hospital/_components/hospital-filter-panel.tsx`, `medical/pharmacy/_components/pharmacy-filter-panel.tsx`, `childcare/_components/childcare-filter-panel.tsx`, `school/_components/school-filter-panel.tsx`, `urban/[category]/_components/urban-filter-panel.tsx`, `amenity/[category]/_components/amenity-filter-panel.tsx`
- Modify: 모바일 시트 6개 — 같은 폴더의 `*-mobile-filter-sheet.tsx`
- Test: `tests/components/facility-filter-ssr.test.ts`(신규)

**Interfaces:**
- Produces:
  ```ts
  // app/(public)/_components/facility-filter.tsx — 훅 없음(클라이언트 패널·시트에서 import)
  export const FILTER_FIELD_CLASS =
    'h-11 w-full rounded-field border border-line bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-soft md:h-[42px]';
  export const FILTER_GROUP_CLASS = 'border-t border-fill py-3 first:border-t-0 md:py-4';
  export const FILTER_TITLE_CLASS = 'text-sm font-bold text-ink';
  export const MOBILE_FILTER_BAR_CLASS = 'flex items-center gap-1.5 border-b border-line bg-surface px-4 py-2.5 md:hidden';
  export function MobileFilterButton({ activeCount, onClick }: { activeCount: number; onClick: () => void }): JSX.Element
  ```
- `MobileFilterButton`의 마크업은 PR3 `list/_components/mobile-filter-sheet.tsx`의 버튼과 같다. `rounded-chip border border-line bg-surface px-3 py-2 text-sm font-semibold text-ink`, `<SlidersHorizontal size={14} aria-hidden />`, `필터`, 개수가 0보다 크면 `rounded-tag bg-brand-soft px-1.5 py-0.5 text-xs font-bold leading-none text-brand-strong tabular-nums` 점이다. 접근 이름은 "필터" 또는 "필터 N"이다.
- 시트 6개: 바깥 `mb-4 flex items-center gap-2 md:hidden` → `MOBILE_FILTER_BAR_CLASS`, 버튼 → `<MobileFilterButton activeCount={activeCount} onClick={…기존 onClick 본문 그대로} />`. `activeCount` 계산, `BottomSheet`, 푸터(초기화·조회), `seq` 리마운트는 그대로 둔다.
- `FilterSelect`: `baseCls = FILTER_FIELD_CLASS + ' appearance-none pr-9 font-semibold'`, chevron `text-muted`. `className` 이어 붙이기 방식(`cn` 아님)은 그대로 둔다.
- 패널 6개: 최상위 `flex flex-col gap-6` → `flex flex-col`. 각 `<section>`에 `FILTER_GROUP_CLASS`. `h3`은 `FILTER_TITLE_CLASS`(텍스트 그대로). 이름 입력은 `cn('mt-2', FILTER_FIELD_CLASS, 'placeholder:text-muted')`(placeholder 문구 그대로). 칩 줄 `gap-2` → `gap-1.5`. 지역 셀렉트 묶음 `mt-2 flex flex-col gap-2`는 그대로. 체크박스 라벨은 `text-sm text-ink-sub`, 입력에 `h-4 w-4 accent-brand`(어린이집 `rounded border-[var(--color-line)]` 제거). 어린이집 "운영중지(휴지) 포함"처럼 `<section>`이 체크박스만 감싼 그룹도 같은 그룹 클래스를 쓴다.

- [ ] **Step 1: 실패하는 테스트 작성** — `facility-filter-ssr.test.ts`. `vi.mock('next/navigation', () => ({ useRouter: () => ({ push() {} }), useSearchParams: () => new URLSearchParams() }))`. 패널은 `params`·`onParamsChange`를 넘겨 외부 상태로 렌더한다.
  ```ts
  const SIDO = [{ code: '11', sido: '서울', fullName: '서울특별시' }];
  const REG = [{ sido: '서울특별시', sigungu: '중랑구', sigunguCode: '11260' }];
  const P = (qs = '') => ({ params: new URLSearchParams(qs), onParamsChange: () => {} });
  const parking = toUrbanCategoryView(getUrbanCategoryDef('parking')!);
  const PANELS = [
    ['hospital', () => createElement(HospitalFilterPanel, { regions: REG, typeCodes: [{ typeCode: '21', typeName: '병원' }], ...P() }), ['병원 이름', '지역', '종류']],
    ['pharmacy', () => createElement(PharmacyFilterPanel, { regions: REG, ...P() }), ['약국 이름', '지역']],
    ['childcare', () => createElement(ChildcareFilterPanel, { basePath: '/childcare', sidoList: SIDO, ...P('type=public') }), ['어린이집명', '지역', '운영유형']],
    ['school', () => createElement(SchoolFilterPanel, { basePath: '/school', sidoList: SIDO, ...P() }), ['학교명', '지역']],
    ['urban parking', () => createElement(UrbanFilterPanel, { def: parking, basePath: '/urban/parking', sidoList: SIDO, ...P('open24=on') }), ['주차장 이름', '지역', '운영 형태', '요금', '주차장 종류', '부가']],
  ] as const;
  it.each(PANELS)('%s: fill 구분선 그룹·42px 필드·h3 제목 그대로', (_n, el, titles) => {
    const h = r(el());
    for (const c of ['border-t border-fill', 'first:border-t-0', 'rounded-field', 'md:h-[42px]', 'focus:ring-brand-soft', 'placeholder:text-muted']) expect(h).toContain(c);
    for (const t of titles) expect(h).toContain(`>${t}</h3>`);
    for (const bad of ['gap-6', 'rounded-xl', 'var(--color-', 'bg-white']) expect(h).not.toContain(bad);
  });
  it('어린이집 운영유형 활성 칩은 brand-soft(검정 아님), 체크박스 accent-brand', () => {
    const h = r(PANELS[2][1]());
    expect(h).toMatch(/aria-pressed="true"[^>]*class="[^"]*bg-brand-soft[^"]*"[^>]*>국공립|class="[^"]*bg-brand-soft[^"]*"[^>]*aria-pressed="true"[^>]*>국공립/);
    expect(h).toContain('accent-brand'); expect(h).not.toMatch(/bg-ink\b/);
  });
  it('주차장 체크박스 문구·이모지 그대로(e2e /24시간/)', () => {
    const h = r(PANELS[4][1]());
    expect(h).toContain('⏰ 24시간 운영 (평일 기준)'); expect(h).toContain('♿ 장애인전용 구획 있음');
  });
  it('MobileFilterButton: 흰 칩 버튼 + 아이콘 + brand-soft 개수 점', () => {
    const on = r(createElement(MobileFilterButton, { activeCount: 2, onClick: () => {} }));
    for (const c of ['rounded-chip border border-line bg-surface', 'bg-brand-soft', 'text-brand-strong', 'tabular-nums', 'aria-hidden="true"']) expect(on).toContain(c);
    expect(on).toMatch(/필터<span[^>]*>2<\/span><\/button>$/);
    const off = r(createElement(MobileFilterButton, { activeCount: 0, onClick: () => {} }));
    expect(off).not.toContain('bg-brand-soft'); expect(off).not.toContain('bg-brand ');
  });
  it('FilterSelect: 필드 규칙 + muted chevron', () => {
    const h = r(createElement(FilterSelect, { value: '', onChange: () => {} }, createElement('option', { value: '' }, '시도 전체')));
    for (const c of ['appearance-none', 'rounded-field', 'md:h-[42px]', 'font-semibold', 'text-muted']) expect(h).toContain(c);
  });
  ```
  시트 6개는 `useState`·`BottomSheet`가 섞여 SSR 렌더 비용이 커서 소스 단언으로 고정한다. 각 시트 파일을 `readFileSync`로 읽어 `MOBILE_FILTER_BAR_CLASS`·`<MobileFilterButton`이 있고 `rounded-xl bg-brand`·`text-white`가 없는지 `it.each`로 확인한다.
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/facility-filter-ssr.test.ts` → FAIL
- [ ] **Step 3: 구현** — Interfaces대로 고친다. `grep -rln "FilterSelect" app` 결과가 T4 패널 6개 + 정의 파일뿐인지 확인한다(다른 템플릿이 쓰면 그곳은 바뀌면 안 되므로 멈추고 보고).
- [ ] **Step 4: 통과 확인** — Step 2 명령 + `pnpm exec dotenv -e .env.test -- vitest run tests/components` → 전부 PASS. `pnpm lint` → 0 errors
- [ ] **Step 5: 커밋**
  ```bash
  git add 'app/(public)/_components/facility-filter.tsx' 'app/(public)/_components/filter-select.tsx' \
    'app/(public)/medical/hospital/_components/hospital-filter-panel.tsx' 'app/(public)/medical/hospital/_components/hospital-mobile-filter-sheet.tsx' \
    'app/(public)/medical/pharmacy/_components/pharmacy-filter-panel.tsx' 'app/(public)/medical/pharmacy/_components/pharmacy-mobile-filter-sheet.tsx' \
    'app/(public)/childcare/_components/childcare-filter-panel.tsx' 'app/(public)/childcare/_components/childcare-mobile-filter-sheet.tsx' \
    'app/(public)/school/_components/school-filter-panel.tsx' 'app/(public)/school/_components/school-mobile-filter-sheet.tsx' \
    'app/(public)/urban/[category]/_components/urban-filter-panel.tsx' 'app/(public)/urban/[category]/_components/urban-mobile-filter-sheet.tsx' \
    'app/(public)/amenity/[category]/_components/amenity-filter-panel.tsx' 'app/(public)/amenity/[category]/_components/amenity-mobile-filter-sheet.tsx' \
    tests/components/facility-filter-ssr.test.ts
  git commit -m "feat(facility-list): 필터 그룹 구분선·42px 필드, 흰 모바일 필터 줄

  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
  ```

### Task 3: 행 — `FacilityRow` + 카드 7종

**Files:**
- Create: `app/(public)/_components/facility-row.tsx`
- Modify: `app/(public)/medical/hospital/_components/hospital-card.tsx`, `app/(public)/medical/pharmacy/_components/pharmacy-card.tsx`, `app/(public)/childcare/_components/childcare-card.tsx`, `app/(public)/school/_components/school-card.tsx`, `app/(public)/urban/[category]/_components/urban-card.tsx`, `app/(public)/urban/[category]/_components/park-card.tsx`, `app/(public)/amenity/[category]/_components/amenity-card.tsx`
- Test: `tests/components/facility-rows-ssr.test.ts`(신규). 기존 `tests/components/amenity-card-ssr.test.ts`는 수정 없이 통과해야 한다.

**Interfaces:**
- Produces:
  ```ts
  // app/(public)/_components/facility-row.tsx — 서버 컴포넌트(훅 없음)
  export interface FacilityRowProps {
    href: string;
    title: React.ReactNode;              // h3 텍스트
    tags?: React.ReactNode;              // <Badge …/> 들
    meta?: React.ReactNode;              // 13px muted: 주소( · 전화)
    sub?: React.ReactNode;               // 14px ink-sub: 의사·개원 / 개설 / 주차 요약 / 시장 유형
    stats?: React.ReactNode[];           // 수치 항목. falsy는 걸러서 렌더
  }
  export function FacilityRow(p: FacilityRowProps): JSX.Element
  ```
- 마크업:
  ```tsx
  <Link prefetch={false} href={href} className="block border-b border-fill transition last:border-b-0 hover:bg-fill-subtle">
    <article className="flex flex-col gap-0.5 px-4 py-4 md:px-6 md:py-[18px] xl:grid xl:grid-cols-[minmax(0,1fr)_300px] xl:items-center xl:gap-6">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <h3 className="min-w-0 break-words text-base font-bold text-ink md:text-[17px]">{title}</h3>{tags}
        </div>
        {meta ? <p className="mt-0.5 break-words text-[13px] font-medium text-muted">{meta}</p> : null}
        {sub ? <p className="mt-0.5 text-sm text-ink-sub">{sub}</p> : null}
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[13px] text-ink-sub tabular-nums xl:mt-0 xl:justify-end xl:gap-x-[18px] xl:text-sm">
        {stats.filter(Boolean).map((s, i) => <span key={i}>{s}</span>)}
        <span className="ml-auto text-[13px] text-muted xl:ml-0">상세 →</span>
      </div>
    </article>
  </Link>
  ```
  수치 안의 숫자는 카드가 `<b className="font-bold text-ink">`로 감싼다. 글자는 그대로 둔다. 예를 들어 `진료과 <b>6</b>개`는 텍스트로 "진료과 6개"다.
- 카드별 매핑(텍스트·조건은 지금 그대로, 위치만 이동):

  | 카드 | tags | meta | sub | stats |
  |---|---|---|---|---|
  | Hospital | `Badge neutral {typeName}`, `er`면 `Badge brand 응급실 운영` | `address · tel` | `의사 N명 · YYYY년 개원`(지금 조건) | `진료과 N개`(>0), `일반병상 N개`(>0), `주차 N면`(≠null) |
  | Pharmacy | `Badge neutral 약국` | `address · tel` | `개설 YYYY년` | — |
  | Childcare | `neutral {crType}`, `휴지`=gray, `재개`=green | `address · tel` | — | `정원 N · P%`(지금 pill 문구), `대기 N명`, `보육교사 N명`, `CCTV N대`, `통학차량` |
  | School | `neutral` kind·found·coedu | `address` | — | — |
  | Urban(주차·충전) | `neutral {prkplceSe}`, `chargeInfo`(무료=green, 그 밖 gray), `♿`=orange | `address` | `{summary} · 24시간 ⏰`(지금 조건) | — |
  | Park | `neutral {parkType}`, `neutral {area}` | `address` | — | — |
  | Amenity | `neutral {summary}` | `address` | 시장 `marketType`(지금 조건) | — |

  이름은 태그 **앞**에 온다(시안 순서). 도시인프라·공원은 지금 태그가 앞이다. 어린이집의 `tel`은 메타 줄로 옮긴다(병원·약국과 같은 자리). 이모지 타일과 그 때문에 쓰던 import(`PARK_TYPE_EMOJI` 등)는 지운다. 공원의 `def.emoji`는 lib에서 다른 곳도 쓰므로 lib는 건드리지 않는다.

- [ ] **Step 1: 실패하는 테스트 작성** — `facility-rows-ssr.test.ts`. 픽스처는 타입에 맞추고 없는 필드는 `as unknown as`로 채운다. 긴 이름 `학교법인가톨릭학원가톨릭대학교서울성모병원`을 쓴다.
  ```ts
  const HOSP = { id: 1n, sigunguCode: '11650', name: '학교법인가톨릭학원가톨릭대학교서울성모병원', typeName: '상급종합', address: '서울특별시 서초구 반포대로 222, (반포동)', tel: '02-1588-1511', totalDoctors: 844, openedAt: '1980-03-01T00:00:00Z', detail: { erDayOpen: 'Y', erNightOpen: 'N', parkingCapacity: 2400 }, facility: { generalBedPremium: 18, generalBedNormal: 1000 }, _count: { depts: 29 } } as unknown as HospitalListRow;
  it('FacilityRow: a>article, 긴 이름 줄바꿈, 주소 truncate 없음, xl부터 300px 수치 열, 상세 →', () => {
    const h = r(createElement(HospitalCard, { hospital: HOSP }));
    expect(h).toMatch(/^<a [^>]*href="\/medical\/hospital\/11650\/1"[^>]*><article /);
    for (const c of ['min-w-0 break-words', 'xl:grid-cols-[minmax(0,1fr)_300px]', 'border-b border-fill', 'hover:bg-fill-subtle', 'tabular-nums', 'text-[13px] font-medium text-muted', 'text-sm text-ink-sub']) expect(h).toContain(c);
    for (const bad of ['truncate', 'var(--color-', 'rounded-card', '🏥', 'text-xs text-', 'grid h-12 w-12']) expect(h).not.toContain(bad);
    expect(h).toContain('상세 →');
  });
  it('병원: 태그 neutral + 응급실 brand(이름 뒤), 수치 문구 그대로', () => {
    const h = r(createElement(HospitalCard, { hospital: HOSP }));
    expect(h.indexOf('서울성모병원</h3>')).toBeLessThan(h.indexOf('상급종합'));
    expect(h).toMatch(/bg-fill text-ink-sub[^"]*">상급종합</); expect(h).toMatch(/bg-brand-soft text-brand-strong[^"]*">응급실 운영</);
    expect(h.replace(/<[^>]+>/g, '')).toMatch(/진료과 29개.*일반병상 1018개.*주차 2400면/);
    expect(h.replace(/<[^>]+>/g, '')).toContain('의사 844명 · 1980년 개원');
    expect(h).toContain('서울특별시 서초구 반포대로 222, (반포동) · 02-1588-1511');
  });
  it('병원: 응급실·수치가 없으면 해당 태그·항목 없음, 상세 →만', () => {
    const h = r(createElement(HospitalCard, { hospital: { ...HOSP, detail: null, facility: null, _count: { depts: 0 } } as unknown as HospitalListRow }));
    expect(h).not.toContain('응급실 운영'); expect(h).not.toContain('진료과'); expect(h).not.toContain('일반병상');
  });
  it.each([
    ['Pharmacy', () => createElement(PharmacyCard, { pharmacy: PHARM }), '/medical/pharmacy/', '개설 2015년'],
    ['Childcare', () => createElement(ChildcareCard, { item: CC }), '/childcare/11710/', '정원 40 · 75%'],
    ['School', () => createElement(SchoolCard, { school: SCH }), '/school/11710/', '공립'],
    ['Urban parking', () => createElement(UrbanCard, { item: PRK, def: parkingDef }), '/urban/parking/', '24시간 ⏰'],
    ['Park', () => createElement(UrbanCard, { item: PARK, def: parkDef }), '/urban/park/', '근린공원'],
  ])('%s: FacilityRow 구조·문구 그대로·이모지 타일 없음', (_n, el, href, text) => {
    const h = r(el());
    expect(h).toMatch(new RegExp(`^<a [^>]*href="${href}`)); expect(h).toContain('<article ');
    expect(h.replace(/<[^>]+>/g, '')).toContain(text);
    for (const bad of ['var(--color-', 'grid h-12 w-12', 'truncate']) expect(h).not.toContain(bad);
  });
  it('어린이집: 휴지 gray·재개 green 유지, 전화는 메타 줄', () => {
    const h = r(createElement(ChildcareCard, { item: { ...CC, status: '휴지' } }));
    expect(h).toMatch(/bg-fill text-ink-sub[^"]*">휴지</); expect(h).toContain(`${CC.address} · ${CC.tel}`);
  });
  it('주차장: 이름이 태그 앞, 무료 green·♿ orange', () => {
    const h = r(createElement(UrbanCard, { item: PRK, def: parkingDef }));
    expect(h.indexOf('</h3>')).toBeLessThan(h.indexOf('공영'));
    expect(h).toMatch(/bg-deal-jeonse-bg text-deal-jeonse[^"]*">무료</); expect(h).toMatch(/bg-deal-monthly-bg text-deal-monthly[^"]*">♿</);
  });
  ```
  `PHARM`·`CC`(capacity 40, currentCount 30, tel `02-400-0000`)·`SCH`(foundType `공립`)·`PRK`(raw: `prkplceSe: '공영'`, `chargeInfo: '무료'`, `pwdbsPpkZoneYn: true`, 평일 `0000`–`2400`)·`PARK`(raw `parkType: '근린공원'`)는 같은 파일에 둔다. `parkingDef`·`parkDef`는 `getUrbanCategoryDef('parking'|'park')!`이다. 주차장의 `summary`는 `def.inferRowSummary(item)` 결과를 그대로 기대한다. 문자열을 하드코딩하지 말고 테스트 안에서 같은 함수로 계산한다.
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/facility-rows-ssr.test.ts` → FAIL
- [ ] **Step 3: 구현** — Interfaces대로 `FacilityRow`를 만들고, 카드 7개를 매핑표대로 얇은 래퍼로 바꾼다. 카드의 export 이름과 props는 그대로 둔다(페이지 파일은 Task 4 전까지 지금 모양으로 렌더된다).
- [ ] **Step 4: 통과 확인** — Step 2 명령 + `pnpm exec dotenv -e .env.test -- vitest run tests/components/amenity-card-ssr.test.ts` → PASS. `pnpm lint` → 0 errors
- [ ] **Step 5: 커밋**
  ```bash
  git add 'app/(public)/_components/facility-row.tsx' \
    'app/(public)/medical/hospital/_components/hospital-card.tsx' 'app/(public)/medical/pharmacy/_components/pharmacy-card.tsx' \
    'app/(public)/childcare/_components/childcare-card.tsx' 'app/(public)/school/_components/school-card.tsx' \
    'app/(public)/urban/[category]/_components/urban-card.tsx' 'app/(public)/urban/[category]/_components/park-card.tsx' \
    'app/(public)/amenity/[category]/_components/amenity-card.tsx' tests/components/facility-rows-ssr.test.ts
  git commit -m "feat(facility-list): 시설 카드를 한 블록 안 행으로(xl 수치 열), 이모지 타일 제거

  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
  ```

### Task 4: 목록 페이지 8개를 셸로 + 병원·약국 페이지 번호 칩 + 390 e2e

**Files:**
- Create: `app/(public)/medical/_components/medical-page-links.tsx`
- Modify: `app/(public)/medical/hospital/page.tsx`, `app/(public)/medical/pharmacy/page.tsx`, `app/(public)/childcare/page.tsx`, `app/(public)/childcare/[sigunguCode]/page.tsx`, `app/(public)/school/page.tsx`, `app/(public)/school/[sigunguCode]/page.tsx`, `app/(public)/urban/[category]/page.tsx`, `app/(public)/amenity/[category]/page.tsx`
- Test: `tests/components/facility-list-pages-structure.test.ts`(신규, 소스 단언), `tests/components/medical-page-links-ssr.test.ts`(신규), `tests/e2e/facility-list.spec.ts`(신규)

**Interfaces:**
- Consumes: Task 1 `FacilityListLayout`·`ListBreadcrumb`·`PageHeader actions/tabs`, Task 2 시트·패널, Task 3 카드.
- Produces:
  ```ts
  // app/(public)/medical/_components/medical-page-links.tsx — 서버 컴포넌트
  export function MedicalPageLinks({ basePath, current, totalPages, query }: {
    basePath: '/medical/hospital' | '/medical/pharmacy';
    current: number; totalPages: number;
    query: Record<string, string | undefined>;  // 병원 { region, type }, 약국 { region } — 지금 페이지가 싣는 키만
  }): JSX.Element | null   // totalPages <= 1이면 null
  ```
  `pageNums`(current±2)는 페이지 파일에서 이 파일로 옮긴다. 링크 순서·href(`?region=…&type=…&page=N`, 값이 있는 키만)는 지금과 같다. **`q`는 지금처럼 싣지 않는다**(아래 "비문구 결정"). 마크업은 `<nav aria-label="페이지네이션" className="flex flex-wrap justify-center gap-1">`이다. 각 링크는 `inline-flex h-11 min-w-[44px] items-center justify-center rounded-chip px-2 text-sm font-bold tabular-nums`이다. 현재 페이지는 `aria-current="page"` + `bg-brand-soft text-brand-strong shadow-[inset_0_0_0_1px_#C3D3F7]`, 나머지는 `bg-fill text-ink-sub hover:text-ink`로, 공용 `Pagination` 번호와 같은 규칙이다.
- 페이지 공통 모양(병원 예시, 나머지는 매핑표의 값으로):
  ```tsx
  <FacilityListLayout
    header={<PageHeader
      breadcrumb={<ListBreadcrumb items={[{ label: '홈', href: '/' }, { label: '의료시설', href: '/medical/hospital' }, { label: '병원·의원' }]} />}
      eyebrow="의료시설 · 병원·의원" title="병원·의원"
      description={<>병원·의원 <b className="font-bold text-ink tabular-nums">{total.toLocaleString('ko-KR')}</b>곳의 진료 정보·위치를 찾고, 주변 아파트 실거래가까지 함께 확인하세요.</>}
      tabs={<SiblingTabs currentHref="/medical/hospital" />} />}
    mobileFilter={<Suspense><HospitalMobileFilterSheet regions={regions} typeCodes={typeCodes} /></Suspense>}
    filterPanel={<Suspense fallback={<div className="h-60 animate-pulse rounded-card bg-fill" />}><HospitalFilterPanel regions={regions} typeCodes={typeCodes} /></Suspense>}
    countLabel={<><span className="tabular-nums">{total.toLocaleString('ko-KR')}</span>개 병원·의원</>}
    isEmpty={rows.length === 0} emptyText="조건에 맞는 병원·의원이 없습니다."
    pagination={<MedicalPageLinks basePath="/medical/hospital" current={page} totalPages={totalPages} query={{ region: sigunguCode, type: typeCode }} />}
    source={<SourceCaption ids={['hira']} className="px-4 md:px-0" />}
    faq={<CategoryFaq category="hospital" variant="block" />}
  >{rows.map((h) => <HospitalCard key={String(h.id)} hospital={h} />)}</FacilityListLayout>
  ```
  - 어린이집·학교 전국 페이지: `actions={<Link href="/childcare/regions" className="inline-flex items-center gap-1 rounded-chip border border-line bg-surface px-3 py-2 text-sm font-semibold text-brand hover:bg-fill-subtle">📍 지역별 어린이집 찾기 →</Link>}`. 학교는 `/school/regions`·`📍 지역별 학교 찾기 →`. 지금 페이지에 `SourceCaption`이 없으므로 `source`를 넘기지 않는다.
  - 시군구 페이지: `tabs`·`faq` 없음. 설명은 `<>전체 <span className="tabular-nums">{typeCounts.total.toLocaleString('ko-KR')}</span>개 · <Link href="/childcare" className="font-semibold text-brand">전국에서 검색 →</Link></>`이다(학교는 `kindCounts`·`/school`). h1은 지금처럼 `{sigungu} 어린이집`/`{regionDisplay.sigungu} 학교`(모바일 25/데스크톱 32, PR3 크기), 빵부스러기 마지막은 `{fullName}`이다.
  - `pagination`: 공용 페이지 컴포넌트를 쓰는 페이지는 지금 조건 그대로 `totalPages > 1 ? <Suspense><XPagination …/></Suspense> : null`을 넘긴다.
  - 도시인프라: `faq={<CategoryFaq category={def.slug} variant="block" />}`. 상권: `faq` 없음.
  - 페이지 바깥 `<div className="mx-auto max-w-[1180px] px-6 py-8|py-10">`, 히어로 카드, 건수 카드, 인라인 페이지 링크, `pageNums`, 사이드바 주석은 모두 셸·`MedicalPageLinks`로 옮겨지므로 페이지에서 지운다. 안 쓰게 된 import(`Link` 등)도 지운다.

- [ ] **Step 1: 실패하는 테스트 작성**
  - `medical-page-links-ssr.test.ts`:
    ```ts
    it('현재 페이지 brand-soft + aria-current, ±2 범위, 쿼리 키 유지·q 없음', () => {
      const h = r(createElement(MedicalPageLinks, { basePath: '/medical/hospital', current: 5, totalPages: 20, query: { region: '11260', type: '21', q: undefined } }));
      expect(h.match(/<a /g)).toHaveLength(5);                       // 3..7
      expect(h).toMatch(/<a [^>]*href="\/medical\/hospital\?region=11260&amp;type=21&amp;page=5"[^>]*aria-current="page"[^>]*class="[^"]*bg-brand-soft text-brand-strong/);
      for (const c of ['rounded-chip', 'h-11', 'min-w-[44px]', 'tabular-nums', 'bg-fill text-ink-sub']) expect(h).toContain(c);
      for (const bad of ['text-white', 'bg-[var(--color-blue)]', 'rounded-lg']) expect(h).not.toContain(bad);
    });
    it('1페이지뿐이면 렌더하지 않음', () => {
      expect(r(createElement(MedicalPageLinks, { basePath: '/medical/pharmacy', current: 1, totalPages: 1, query: {} }))).toBe('');
    });
    ```
    `aria-current`와 `class`의 속성 순서는 구현에 맞춰 정규식을 조정해도 된다. 단언하는 값은 바꾸지 않는다.
  - `facility-list-pages-structure.test.ts`(소스 단언, PR4 `detail-page-structure`와 같은 방식):
    ```ts
    const PAGES = ['medical/hospital/page.tsx', 'medical/pharmacy/page.tsx', 'childcare/page.tsx', 'childcare/[sigunguCode]/page.tsx', 'school/page.tsx', 'school/[sigunguCode]/page.tsx', 'urban/[category]/page.tsx', 'amenity/[category]/page.tsx'];
    const WITH_TABS = ['medical/hospital/page.tsx', 'medical/pharmacy/page.tsx', 'childcare/page.tsx', 'school/page.tsx', 'urban/[category]/page.tsx', 'amenity/[category]/page.tsx'];
    const WITH_FAQ = ['medical/hospital/page.tsx', 'medical/pharmacy/page.tsx', 'childcare/page.tsx', 'school/page.tsx', 'urban/[category]/page.tsx'];
    it.each(PAGES)('%s: 셸 + PageHeader, 옛 카드 셸 없음', (p) => {
      const s = src(p);
      for (const m of ['<FacilityListLayout', '<PageHeader', '<ListBreadcrumb', 'isEmpty={rows.length === 0}']) expect(s).toContain(m);
      for (const bad of ['rounded-card border', 'var(--color-', 'w-[280px]', 'flex flex-col gap-3', 'max-w-[1180px] px-6']) expect(s).not.toContain(bad);
    });
    it.each(WITH_TABS)('%s: 형제 탭은 머리 띠 tabs 슬롯', (p) => expect(src(p)).toMatch(/tabs=\{<SiblingTabs currentHref=/));
    it.each(WITH_FAQ)('%s: FAQ는 block variant로 셸 faq 슬롯', (p) => expect(src(p)).toMatch(/faq=\{<CategoryFaq category=\{?[^}]+\}? variant="block" \/>\}/));
    it('시군구 페이지에는 탭·FAQ 없음, 출처 유지', () => {
      for (const p of ['childcare/[sigunguCode]/page.tsx', 'school/[sigunguCode]/page.tsx']) {
        const s = src(p); expect(s).not.toContain('SiblingTabs'); expect(s).not.toContain('CategoryFaq'); expect(s).toMatch(/source=\{<SourceCaption ids=\{\['(childcare|neis)'\]\}/);
      }
    });
    it('병원·약국은 MedicalPageLinks, 나머지는 기존 페이지 컴포넌트', () => {
      for (const p of PAGES.slice(0, 2)) { expect(src(p)).toContain('<MedicalPageLinks'); expect(src(p)).not.toContain('function pageNums'); }
      for (const [p, c] of [['childcare/page.tsx', '<ChildcarePagination'], ['school/page.tsx', '<SchoolPagination'], ['urban/[category]/page.tsx', '<UrbanPagination'], ['amenity/[category]/page.tsx', '<AmenityPagination']]) expect(src(p)).toContain(c);
    });
    ```
  - `tests/e2e/facility-list.spec.ts`(신규):
    ```ts
    const PATHS = ['/medical/hospital', '/medical/pharmacy', '/childcare/11710', '/school/11710', `/urban/parking?sido=${encodeURIComponent('서울')}`];
    for (const path of PATHS) {
      test(`모바일 390: ${path} 가로 넘침 없음`, async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto(path);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        expect(await page.evaluate(() => document.scrollingElement!.scrollWidth)).toBe(390);
      });
    }
    test('데스크톱: 형제 탭이 머리 띠 안, 결과 행은 a > article', async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto('/childcare/11710');
      await expect(page.locator('a:has(article)').first()).toBeVisible();
      await page.goto('/school');
      await expect(page.getByTestId('sibling-tabs').getByText('학교', { exact: true })).toHaveAttribute('aria-current', 'page');
    });
    ```
    e2e 시드에는 병원·약국 행이 없다. 그래서 두 경로는 빈 결과 블록 상태에서 머리 띠·탭·필터 줄의 넘침만 잰다.
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/facility-list-pages-structure.test.ts tests/components/medical-page-links-ssr.test.ts` → FAIL
- [ ] **Step 3: 구현** — Interfaces와 매핑표대로 8개 페이지를 바꾼다. `metadata`·`generateMetadata`·`revalidate`·`generateStaticParams`·`redirect`·`notFound`·`resolveRegionDisplay`·조회 코드와 그 `.catch` 폴백은 한 글자도 바꾸지 않는다.
- [ ] **Step 4: 통과 확인** — Step 2 명령 → PASS. `pnpm exec dotenv -e .env.test -- vitest run tests/components` → 전부 PASS(`hub-ssr`의 `CategoryFaq` 기본 variant 단언 포함). `pnpm lint` → 0 errors. `pnpm seed:e2e && pnpm exec dotenv -e .env.test -- playwright test tests/e2e/facility-list.spec.ts tests/e2e/childcare.spec.ts tests/e2e/sibling-tabs.spec.ts tests/e2e/urban-parking-list.spec.ts tests/e2e/urban-parking-mobile.spec.ts tests/e2e/life-menu.spec.ts --workers=1` → PASS(`sibling-tabs`의 상권 케이스는 원래 skip)
- [ ] **Step 5: 커밋**
  ```bash
  git add 'app/(public)/medical/_components/medical-page-links.tsx' \
    'app/(public)/medical/hospital/page.tsx' 'app/(public)/medical/pharmacy/page.tsx' \
    'app/(public)/childcare/page.tsx' 'app/(public)/childcare/[sigunguCode]/page.tsx' \
    'app/(public)/school/page.tsx' 'app/(public)/school/[sigunguCode]/page.tsx' \
    'app/(public)/urban/[category]/page.tsx' 'app/(public)/amenity/[category]/page.tsx' \
    tests/components/facility-list-pages-structure.test.ts tests/components/medical-page-links-ssr.test.ts tests/e2e/facility-list.spec.ts
  git commit -m "feat(facility-list): 시설 목록 8개 B안 셸(머리 띠 탭·필터 블록·행 블록·본문 FAQ), 병원·약국 페이지 칩

  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
  ```

### Task 5: 지역 인덱스 2개(`/childcare/regions`·`/school/regions`)

**Files:**
- Create: `app/(public)/_components/region-index.tsx`
- Modify: `app/(public)/childcare/regions/page.tsx`, `app/(public)/school/regions/page.tsx`
- Test: `tests/components/region-index-ssr.test.ts`(신규)

**Interfaces:**
- Produces:
  ```ts
  // app/(public)/_components/region-index.tsx — 서버 컴포넌트. 두 페이지의 같은 그룹·셀 마크업을 한 벌로
  export interface RegionIndexGroup { sido: string; items: { sigunguCode: string; sigungu: string; count: number }[] }
  export function RegionIndex({ groups, hrefBase, gridClassName }: {
    groups: RegionIndexGroup[];
    hrefBase: '/childcare' | '/school';
    gridClassName: string;   // 지금 페이지의 열 규칙 그대로: 어린이집 'sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5', 학교 'sm:grid-cols-3 md:grid-cols-5'
  }): JSX.Element
  ```
- 페이지는 데이터 조회와 `bySido` 묶기를 그대로 두고, `groups`로 바꿔 넘긴다. 머리는 `PageHeader`다. breadcrumb은 `ListBreadcrumb`(`홈 › 어린이집찾기 › 지역별` / `홈 › 학교찾기 › 지역별`), title은 지금 h1 문구다. 학교만 description `시·군·구를 선택하면 해당 지역의 학교 목록으로 이동합니다.`를 넘긴다. 본문은 `<div className="mx-auto max-w-[1180px] pb-16 md:px-6"><RegionIndex …/></div>`이다.
- `RegionIndex`: 그룹마다 `<Section titleId={`region-sido-${i}`} title={sido} className="md:mt-8"><Block className="md:p-5"><div className={cn('grid grid-cols-2 gap-2', gridClassName)}>…</div></Block></Section>`. 셀은 `<Link href={`${hrefBase}/${code}`} className="flex min-w-0 items-center justify-between gap-2 rounded-card border border-fill px-3.5 py-3 text-sm transition hover:border-brand">`이다. 안에 `<span className="min-w-0 break-keep font-semibold text-ink">{sigungu}</span>` + `<span className="shrink-0 text-[13px] text-muted tabular-nums">{count.toLocaleString('ko-KR')}</span>`을 둔다. 학교 셀은 지금 `ml-1` 인라인 배치이므로, 어린이집과 같은 양 끝 배치로 맞춘다(문구 동일).

- [ ] **Step 1: 실패하는 테스트 작성** — `region-index-ssr.test.ts`
  ```ts
  const G = [{ sido: '서울특별시', items: [{ sigunguCode: '11710', sigungu: '송파구', count: 1234 }, { sigunguCode: '11680', sigungu: '강남구', count: 0 }] }];
  it('시도별 Section + 블록 안 셀 그리드, 개수 13px muted', () => {
    const h = r(createElement(RegionIndex, { groups: G, hrefBase: '/childcare', gridClassName: 'sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5' }));
    expect(h).toContain('<h2 id="region-sido-0"'); expect(h).toContain('서울특별시');
    expect(h).toMatch(/href="\/childcare\/11710"[^>]*class="[^"]*rounded-card border border-fill/);
    for (const c of ['md:rounded-section', 'grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5', 'text-[13px] text-muted tabular-nums', 'md:mt-8']) expect(h).toContain(c);
    expect(h).toContain('>1,234<'); expect(h).toContain('>0<');
    for (const bad of ['rounded-xl', 'var(--color-', 'text-xs']) expect(h).not.toContain(bad);
  });
  it('그룹이 없으면 빈 목록(페이지는 머리 띠만)', () => {
    expect(r(createElement(RegionIndex, { groups: [], hrefBase: '/school', gridClassName: 'md:grid-cols-5' }))).not.toContain('<section');
  });
  ```
  같은 파일에서 두 페이지 소스를 읽어 `<PageHeader`·`<RegionIndex`·`hrefBase="/childcare"`/`"/school"`를 포함하는지, `var(--color-`·`rounded-xl`이 없는지, 그리고 지금 `gridClassName` 값이 각 페이지에 들어 있는지 단언한다.
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/region-index-ssr.test.ts` → FAIL
- [ ] **Step 3: 구현** — Interfaces대로 만든다. `metadata`·`revalidate`는 그대로 둔다(어린이집 21600, 학교 86400).
- [ ] **Step 4: 통과 확인** — Step 2 명령 → PASS. `pnpm lint` → 0 errors
- [ ] **Step 5: 커밋**
  ```bash
  git add 'app/(public)/_components/region-index.tsx' 'app/(public)/childcare/regions/page.tsx' 'app/(public)/school/regions/page.tsx' tests/components/region-index-ssr.test.ts
  git commit -m "feat(facility-list): 지역별 어린이집·학교 인덱스 머리 띠 + 시도 블록

  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
  ```

### Task 6: 전체 검증(스펙 §6)

**Files:** 코드 변경은 없다. 실패하면 원인 태스크로 돌아가 고친다.

- [ ] **Step 1: 정적 검사** — `pnpm lint && pnpm exec tsc --noEmit` → 0 errors. `grep -rn "var(--color-" 'app/(public)/_components/facility-'*.tsx 'app/(public)/_components/region-index.tsx' 'app/(public)/_components/sibling-tabs.tsx' 'app/(public)/_components/filter-select.tsx' 'app/(public)/medical' 'app/(public)/childcare' 'app/(public)/school' 'app/(public)/urban/[category]/page.tsx' 'app/(public)/urban/[category]/_components/'{urban-card,park-card,urban-filter-panel,urban-mobile-filter-sheet}.tsx` → 목록 파일에서 0건. 상세(`[id]`)·상세 전용 컴포넌트는 T5 몫이므로 대상이 아니다.
- [ ] **Step 2: 유닛·통합** — `pnpm test` → 전부 PASS. briefing 병렬 집계 flake(기존부터 남아 있음)는 단독으로 다시 돌려 구분한다.
- [ ] **Step 3: 빌드** — `pnpm build` → 성공(ci.yml에 build가 없어 여기서만 잡힌다. 클라이언트 시트가 import하는 `facility-filter.tsx`에 서버 전용 import가 없는지도 드러난다)
- [ ] **Step 4: e2e** — `pnpm seed:e2e && pnpm test:e2e:local` → 전부 PASS. `facility-list`(새 390 5개), `childcare`, `sibling-tabs`, `urban-parking-list`, `urban-parking-mobile`, `life-menu`, `school-detail`(목록 `article` 클릭 진입)를 특히 본다. 실패하면 셀렉터를 역할·텍스트 기준으로 고친다. 문구는 바꾸지 않는다.
- [ ] **Step 5: 실데이터 스크린샷** — 운영 DB 읽기 전용 터널로 로컬 dev를 띄운다. 절차는 메모리 `feedback_readonly_tunnel_qa`를 따른다. env 파일은 `.env.qa.local`이고, 시작 전에 UPDATE가 25006으로 막히는지 확인한다. Playwright MCP로 다음 5곳을 **1280·1024·768·390**에서 전체 페이지로 찍는다: `/medical/hospital`, `/medical/pharmacy`, `/childcare/11710`(송파구), `/school/11680`(강남구), `/urban/parking?sido=서울`. 병원·의원 두 장(1280·390)은 시안 두 파일과 나란히 비교한다. `/amenity/*`는 비공개(404)라 찍지 않는다.
  - 확인 항목:
    - (a) 390에서 다섯 곳 모두 `document.scrollingElement.scrollWidth === 390`이다. 긴 병원 이름과 긴 주소가 행 안에서 줄바꿈되고, 형제 탭이 띠 안에서 가로 스크롤된다.
    - (b) 768(본문 약 440px)과 1024(약 696px)에서 행이 세로 쌓기이고, 수치 줄이 이름 아래에서 줄바꿈된다. 1280에서만 오른쪽 300px 수치 열이 나오고 `상세 →`가 끝에 붙는다.
    - (c) 1280×800에서 주차장 필터 블록이 화면보다 길면 블록 안에서 스크롤된다. 끝까지 내려 FAQ가 본문 열 안에 있고 사이드바와 겹치지 않는지 본다.
    - (d) 형제 탭 밑줄이 띠 바닥선과 겹쳐 한 줄로 보이고, 활성 탭이 brand다.
    - (e) 필터를 바꾸면(병원 종류 셀렉트, 어린이집 국공립 칩, 주차장 24시간 체크) URL과 결과가 지금과 같게 바뀐다. 모바일 시트에서 초기화·조회도 같다.
    - (f) 병원 3페이지로 이동하면 활성 번호가 brand-soft이고 `region`·`type`이 유지된다. 어린이집 페이지 이동(공용 `Pagination`)도 지금과 같다.
    - (g) 다른 템플릿이 바뀌지 않았는지 본다. `/apt` 허브와 `/finance`의 FAQ 카드 모양, `/list` 머리 띠를 1280에서 한 장씩 확인한다.
  - 키보드: 형제 탭, 필터 칩, 셀렉트, 체크박스, 행 링크, 페이지 번호를 Tab으로 이동한다. 포커스 링이 보이고 칩의 `aria-pressed`가 접근성 트리에 나오는지 확인한다.
  - 끝나면 터널과 dev 서버를 끄고 `.env.qa.local`을 지운다.
- [ ] **Step 6: 대비** — Playwright `getComputedStyle`로 실제 색을 읽고 대비를 계산한다. 대상은 형제 탭 비활성(`muted`/`surface`)과 활성(`brand`/`surface`), 행 메타(`muted`/`surface`, 호버 `muted`/`fill-subtle`), 보조 줄·수치(`ink-sub`/`surface`), 태그 neutral(`ink-sub`/`fill`)·brand(`brand-strong`/`brand-soft`)·무료(`deal-jeonse`)·♿(`deal-monthly`), 활성 페이지 번호(`brand-strong`/`brand-soft`), 지역 셀 개수(`muted`/`surface`), 필터 개수 점(`brand-strong`/`brand-soft`)이다. 4.5 이상인지 PR 본문에 적는다. §2.1 표에 있는 쌍은 표 값을 인용한다.
- [ ] **Step 7: 결과 보고** — 스크린샷(시안 대조 포함)과 위 체크 결과를 사용자에게 보고하고 승인을 기다린다. PR은 base `feat/design-b-detail`로 연다. 머지는 곧 배포이므로 #385·#386 머지·rebase와 사용자 승인 전에는 머지하지 않는다.

---

## 시안과 다른 문구(운영 유지) — 컨트롤러 결정용

| # | 위치 | 시안 | 운영(유지) |
|---|---|---|---|
| 1 | 병원 이름 입력 placeholder | `병원 이름 검색` | `예) 세브란스`(약국·어린이집·학교·도시인프라도 각자 지금 placeholder) |
| 2 | 병원 종류 필터 | 칩 16개(`전체`·`병원`·…·`조산원`) | `FilterSelect` `전체` + DB의 `typeName` 목록(새 컨트롤 금지) |
| 3 | 행 수치 | `진료과 6` · `병상 43` · `주차 26면` | `진료과 6개` · `일반병상 43개` · `주차 26면`(숫자만 굵게) |
| 4 | 행 끝 표시 | `›` | `상세 →` |
| 5 | 모바일 주소 | `서울 중랑구 동일로 643`(축약) | 원본 주소 전체(`서울특별시 … (면목동)`) + ` · 전화` |
| 6 | 모바일 필터 | sticky 줄: `병원 이름 검색` 입력 + `시도 전체 ▾`·종류 칩 | 흰 줄의 `필터`(+개수) 버튼 → 바텀시트(초기화·조회) |
| 7 | 페이지 이동 | `1 2 3 ›` 칩, 출처와 한 줄 | 병원·약국: 현재±2 번호 링크(다음 화살표 없음). 그 밖: 공용 `Pagination`(`N건 중 a–b 표시중`, 이전·다음, 처음·±10·마지막). 출처는 그 아래 줄 |
| 8 | FAQ 질문 | `병원 정보는 어디서 가져오나요?` 외 2개 | `resolveFaq('hospital')` 운영 문항 전체 |
| 9 | 모바일 eyebrow | 없음 | `의료시설 · 병원·의원` 유지(`PageHeader` 공통) |
| 10 | 어린이집·학교 전국 목록 | (시안 없음) | 머리 띠 `📍 지역별 어린이집 찾기 →` / `📍 지역별 학교 찾기 →` 링크 유지(`actions`) |
| 11 | 시군구 목록 설명 | (시안 없음) | `전체 N개 · 전국에서 검색 →` 유지 |

표현만 바뀌고 문구는 그대로인 항목이 있다. `응급실 운영`은 수치 줄의 초록 글자에서 이름 옆 brand 태그로 옮긴다. 어린이집 `정원 N · P%`는 주소 옆 알약에서 수치 줄 첫 항목으로, 어린이집 전화는 수치 줄에서 주소 뒤로 옮긴다. 도시인프라·공원 태그는 이름 앞에서 뒤로 간다. 건수는 파란 숫자에서 ink 숫자로, 설명 속 건수는 굵은 ink로 바뀐다. 의사·개원, 개설, 주차 요약, 시장 유형 줄은 12px에서 14px로 커진다.

시안에서 들여오지 않거나 바꿔 들여오는 비문구 결정(컨트롤러 확인 권장, 구현은 진행):
- **FAQ 위치:** 지금은 사이드바·본문 아래 전폭이지만, 시안대로 본문 열 안(출처 아래)으로 옮긴다. 섹션 순서(목록 → 페이지 → 출처 → FAQ)는 같다.
- **출처 없는 목록:** `/childcare`·`/school` 전국 목록은 지금 `SourceCaption`이 없다. 시안과 "모든 수치에 출처" 원칙에는 맞지 않지만, 스펙 §1(데이터·섹션 추가 없음)에 따라 넣지 않는다. 넣는다면 `childcare`·`neis` 한 줄씩이다.
- **병원·약국 페이지 링크의 `q` 누락(기존 결함):** 지금 번호 링크가 `q`를 싣지 않는다. 그래서 이름으로 검색한 뒤 2페이지로 가면 검색어가 풀린다. 동작 변경이라 이 PR에서는 그대로 옮기고, 별도 수정 PR을 제안한다.
- **이모지 타일 삭제:** 행 왼쪽 48px 이모지 타일은 시안에 없는 레이아웃 장식이라 PR4의 🏢처럼 뺀다. 태그·라벨 안의 이모지는 PR11 몫이다.
- **2열 행은 xl부터:** 시안의 오른쪽 300px 수치 열은 사이드바 옆 본문이 852px인 1280에서만 쓴다. 768·1024에서는 이름이 140~400px로 줄어들어 세로 쌓기로 둔다.
- **크기 통일:** h1은 PR3 `PageHeader` 25/32다(시안 25/30). 사이드바는 260(지금 280), 필터 버튼 위치는 PR3 `/list`와 같다. 모바일 필터 줄은 sticky로 하지 않는다(PR3와 같음).
