# 디자인 B안 PR8 — 금융(T7) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** T7 금융 라우트 4개(`/finance`, `/finance/[seq]`, `/jeonse-guarantee`, `/jeonse-guarantee/[grntDvcd]`)를 B안 시안(대출상품 목록 D, 디딤돌대출 상세 D/M)의 레이아웃으로 바꾼다. 목록은 형제 탭이 붙은 전폭 흰 머리 띠, 260px 필터 블록, 한 블록 안의 행 목록, 본문 열 안 FAQ가 된다. 상세는 `PageHeader` + 핵심 수치, 블록 밖 제목줄 + 흰 블록 섹션, 280px 사이드바, 모바일 하단 고정 바로가기가 된다. 자금용도 태그는 승인된 6색 팔레트로 칠한다. 문구, 필터 항목·동작·URL, 정렬, 페이지 이동, 계산(이자 계산기·전세 한도 상한·매칭), 데이터 조회, JSON-LD, `metadata`·`revalidate`·`notFound`·`generateStaticParams`는 그대로 둔다.

**Architecture:** 두 목록은 필터 상태를 클라이언트 컴포넌트(`LoanExplorer`, `JeonseFinder`)가 쥐고 있어, PR5 `FacilityListLayout`(서버 셸, 필터와 목록을 따로 받음)을 그대로 쓸 수 없다. 그래서 같은 클래스 값을 쓰는 작은 셸 `FinanceListShell`(사이드바 + 본문 열)을 T7 폴더에 두고, 두 클라이언트 컴포넌트가 그 안에 필터와 결과를 함께 그린다. 출처·FAQ는 서버 페이지가 `children`으로 넘긴다. 모바일 필터는 PR5의 `MOBILE_FILTER_BAR_CLASS`·`MobileFilterButton`(import만)과 `BottomSheet`를 쓰되, 필터가 지금처럼 즉시 적용되므로 시트의 `조회`는 닫기만 한다. 상세 두 개는 PR4 셸(`PageHeader stats` + `DetailSection` + `lg` 280 사이드바)을 따르고, 공용 부품(`KeyFigures`·`KeyValueList`·`MobileStickyCta`)을 `finance/_components`에 둔다. 자금용도 색은 값이 같은 `sub-*` Badge 톤을 재사용하고, 학자금·저금리전환 두 쌍만 새 토큰 `loan-edu`·`loan-refi`로 더한다. 원본 태그 → 톤 매핑은 `lib/loan/usage-tone.ts` 한 곳이다.

**Tech Stack:** Next.js 15 App Router, React 19, Tailwind v4 `@theme` 유틸리티, `cn`(clsx + tailwind-merge **v2**), vaul `BottomSheet`, lucide-react, vitest `renderToStaticMarkup` SSR 테스트(node 환경, `globalThis.React` shim + `createElement`, testing-library 없음), Playwright e2e(chromium-desktop·chromium-mobile).

**Spec:** `docs/superpowers/specs/2026-12-08-design-system-b-rollout.md` (§1 범위, §2.1 금융 자금용도 태그 팔레트, §2.2·2.3, §3 `PageHeader`·`Section`·`Block`·`Chip`·`Badge`·`BottomSheet`, §4 T7 행, §5 PR5–PR10, §6 검증, §9 "같은 템플릿의 다른 라우트는 대표 화면 구조를 따른다")

**시안(레이아웃 기준):** `/private/tmp/claude-501/-Users-jiyeonjeong-project-imjang-on/81c23a34-d97f-409c-ba63-e6a7c718bf67/scratchpad/canvas/project/`의 `B-T7-Finance-List-Desktop.dc.html`(1280), `B-T7-Finance-Detail-Desktop.dc.html`(1280), `B-T7-Finance-Detail-Mobile.dc.html`(390, 디딤돌대출). 목록 모바일 시안은 없으므로 PR3/PR5 모바일 패턴(흰 필터 줄 + `필터` 버튼 + 시트, 꽉 찬 행 띠)을 따른다. 전세보증 두 페이지는 시안이 없으므로 같은 구조를 따른다. 구현자는 태스크마다 해당 마크업을 열어 간격과 크기를 맞춘다. 시안 캡션색 `#6b7684`/`#646f7c`는 `text-muted`로 쓴다. **시안 문구가 운영과 다르면 운영 문구를 유지한다.** 차이는 문서 끝 표에 있다.

**Branch:** 컨트롤러가 정하는 최신 스택 머리에서 `feat/design-b-finance`를 만든다. 이 계획은 `feat/design-b-facility-list`(PR5) 코드 기준이다. PR5의 `facility-filter.tsx`(`MOBILE_FILTER_BAR_CLASS`·`MobileFilterButton`·`FILTER_FIELD_CLASS`·`FILTER_GROUP_CLASS`·`FILTER_TITLE_CLASS`)와 `facility-list-layout.tsx`(`ListBreadcrumb`)를 import만 한다. PR4의 `DetailSection`·`PageHeader stats`·`RelatedGuides variant="section"`, PR3의 `Faq`/`CategoryFaq variant="block"`도 그대로 쓴다.

## Global Constraints

- 범위는 레이아웃과 표현만이다(스펙 §1). 문구, 섹션 순서, 필터 항목·옵션, URL 파라미터(`usage`·`inst`·`target`·`region`·`q`·`sort`·`page`), `history.replaceState` 동작, 필터 변경 시 1페이지 리셋, 페이지 이동 시 목록 위로 스크롤·포커스, 전세 매칭·정렬·한도 계산, 이자 계산기 로직, 데이터 조회, JSON-LD, `metadata`·`revalidate`·`notFound`·`generateStaticParams`는 바꾸지 않는다. 기존 테스트의 **문구** 단언은 수정하지 않는다. 깨지면 구현이 틀린 것이다. 예외는 `loan-card-ssr.test.ts`의 그리드 카드 구조 단언 두 개(`block h-full`, `mt-auto`)뿐이다. 카드가 행으로 바뀌므로 Task 3에서 행 구조 단언으로 바꾼다.
- 새 컨트롤을 만들지 않는다. 지역은 지금의 `<select aria-label="지역">`이고, 정렬도 지금의 `<select aria-label="정렬">`(`정렬`·`한도 높은순`·`한도 낮은순`)이다. 시안의 지역 칩(`+ 13개 지역`)과 정렬 칩 두 개는 만들지 않는다. 시안 모바일의 항목 합치기(`연령 · 신용`, 은행명 축약)도 하지 않는다.
- **e2e가 기대는 구조는 지킨다.** 목록 결과는 `<a href="/finance/{seq}">` 하나당 상품 하나다(`a[href^="/finance/9000"]` 20개 → 다음 페이지 5개). 페이지 이동은 공용 `Pagination`(`aria-label="페이지네이션"`, `다음 페이지` 버튼)이다. 정렬은 `getByLabel('정렬')`로 잡히는 `select` 하나다. h1 `서민금융 대출상품`. 형제 탭은 `data-testid="finance-tabs"`를 바깥 요소에 유지하고, 활성 탭은 `aria-current="page"`인 `<span>`이다.
- 색은 PR1 유틸리티와 이 PR의 `loan-edu`·`loan-refi`만 쓴다(`bg`·`surface`·`fill`·`fill-subtle`·`line`·`ink`·`ink-sub`·`muted`·`brand`·`brand-strong`·`brand-soft`·`deal-*`·`sub-*`). 수정하는 파일에서는 `var(--color-*)` 표기, `bg-white`, `rounded-xl`, `rounded-[14px]`/`[12px]`/`[16px]`, `green-*`·`amber-*`를 유틸리티로 바꾼다. 하드코딩 hex 예외는 `#C3D3F7` 하나다(활성 칩 안쪽 테두리). 바꾼 컴포넌트의 렌더 결과에는 `var(--color-`가 없어야 한다. 단, 이 PR에서 바꾸지 않는 공용 `LifeGroupCards`·`SubscriptionBoardItem`·`BoardBriefingSection`이 끼어드는 렌더는 예외다.
- **twMerge v2 함정:** `cn`은 커스텀 radius 이름(`rounded-card`·`rounded-section`)을 병합하지 못한다. 또 호출자가 `bg-*`를 넘기면 톤이 있는 `Badge`/`Chip`의 bg가 지워진다. 그래서 `Badge`에는 `className`으로 bg·radius·글자색을 넘기지 않는다(`ml-auto` 같은 배치만 허용). 색은 `tone`으로만 고른다.
- 활성 표시는 검정 면이나 채운 블루 면을 쓰지 않는다. 칩(필터 칩, 전세 `대상`, 계산기 금액·금리 칩) 활성 = `bg-brand-soft text-brand-strong shadow-[inset_0_0_0_1px_#C3D3F7]`, 비활성 = `bg-fill text-ink-sub`이다. 형제 탭 활성 = `text-brand` + 2px `border-brand` 밑줄이다. 채운 brand 면은 1차 행동 버튼(바로가기·HF 신청 링크·시트 `조회`)에만 쓴다. 표면(블록·행·카드)에는 그림자 없이 1px `border-line`(바깥)과 `border-fill`(블록 안 구분선)을 쓴다. 그림자는 `BottomSheet`의 `shadow-overlay`뿐이다.
- radius: 블록 `md:rounded-section`(20), 카드·타일 `rounded-card`(14), 입력·셀렉트·버튼·안내 상자 `rounded-field`(10), 칩·필터 버튼 `rounded-chip`(8), 태그 `rounded-tag`(6, `Badge` 기본값).
- 레이아웃 폭: 목록은 md(768)부터 260px 필터 사이드바 + 본문 열이다(PR3/PR5와 같은 값, 시안 280과 다름). 상세는 lg(1024)부터 오른쪽 280px 사이드바이고, 768~1023은 한 열(사이드바가 본문 아래)이다. 목록 행의 오른쪽 한도 칸은 `auto` 폭 2열 그리드라 390에서도 유지된다.
- 모바일(md 미만): 행 블록·섹션은 좌우 꽉 찬 흰 띠(`border-y`)이고 띠 사이는 10px이다. 블록 밖 글자(건수 줄·출처·안내 상자)는 `px-4`로 들인다.
- 한글 본문은 14px 이상이다. 13px(`text-[13px]`)은 라벨·메타·출처·면책 안내(기준일 + "실제와 다를 수 있습니다" 문단)에만 쓴다. 지금 `text-xs`(12)·`text-[12px]`·`text-[11px]`인 줄은 13px로 올린다. 읽는 줄(목록 행의 `대상 …`·`운영기간 · …`, 계산기 설명 문장, 신청 대상 항목)은 14px 이상이다. 12px은 `Badge`에만 남긴다.
- 긴 글자는 `min-w-0` + `break-words`로 감싼다. 공백 없는 상품명(`다자녀주거안정지원대출금`, `전세자금보증_일반`), 긴 금리 원문(`최초 5년간 1.35 이후 2.3`), 긴 자격요건·기타참고 문단이 대상이다. `truncate`는 풀어서 줄바꿈한다. 390에서 `document.scrollingElement.scrollWidth === 390`이어야 한다. 숫자 값·건수에는 `tabular-nums`를 붙인다.
- 이모지 교체는 PR11 몫이다. 전세 디스커버리 타일 라벨의 🧾🔥🚀는 남긴다. 단, 대출 상세 히어로의 🏦 타일은 시안에 없는 레이아웃 장식(aria-hidden)이므로 PR4의 🏢처럼 뺀다.
- 광고는 계속 렌더하지 않는다. `BoardBriefingSection`은 `isBoardPublic()=false`라 `null`이고, 이 PR에서 손대지 않는다.
- 공용 컴포넌트는 기본 출력이 바뀌면 안 된다. `Badge`는 톤을 **더하기만** 한다. `SubscriptionBoardItem`(홈 주간 청약판 공용)·`LifeGroupCards`(가이드 CTA 공용)·`PageHeader`·`facility-filter.tsx`·`facility-list-layout.tsx`·`Pagination`·`BottomSheet`·`DetailSection`·`RelatedGuides`·`Faq`는 수정하지 않는다. `InterestCalculator`·`FinanceTabs`·`RelatedLoanCard`는 T7 라우트에서만 쓰이므로 직접 바꾼다(각 Task Step 3에서 `grep`으로 사용처를 확인한다).
- 테스트는 시각에 기대지 않는다. 기준일은 고정 `Date`(`new Date('2026-12-02T00:00:00Z')`)로 넣는다. `Date.now()`가 필요한 단언이 생기면 `vi.useFakeTimers()` + `vi.setSystemTime`을 쓴다.
- 커밋은 태스크마다 한다. `git add`에는 파일 이름을 지정한다. 미추적 `.claude/agents/`, `.github/agents/`, `.github/hooks/`, `docs/adsense/audit-2026-10/`, `docs/superpowers/specs/2026-11-03-…`, `docs/superpowers/plans/…`(다른 PR 계획)이 섞이면 안 된다. 커밋 메시지 끝에 빈 줄을 두고 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`를 붙인다.
- 유닛 실행 명령은 `pnpm exec dotenv -e .env.test -- vitest run <파일>`이다. 완료 전에 `pnpm lint`를 반드시 돌린다. typecheck는 미사용 import(`Card`, `Link`, `Fragment`, 지운 로컬 `Badge`/`Metric` 함수)를 잡지 못한다.

## Review Focus

1. **390px 가로 넘침:** 넘침 후보는 공백 없는 상품명 h1·행 제목 + 태그 4개, 머리 핵심 수치 2열 칸(약 170px)의 긴 금리 원문, 자격요건 `dd`의 긴 문단, 전세 결과 행의 상태 배지(`ml-auto`), 형제 탭, 모바일 하단 바로가기다. Task 3(행 `min-w-0 break-words`, `truncate` 부재), Task 5(`KeyFigures`·`KeyValueList`의 `min-w-0 break-words`) 테스트가 클래스를 고정한다. Task 7의 새 e2e가 `/finance`, `/finance/900001`, `/jeonse-guarantee`에서 `scrollWidth === 390`을 재고, Task 8 실데이터 실측이 긴 상품으로 확인한다.
2. **원본 자금용도 태그 표기 변형:** 원천 태그는 `운영·시설`/`운영ㆍ시설`처럼 표기가 흔들리고(`lib/loan/categories.ts` 주석), `창업·운영`처럼 두 용도를 겸한 값도 있다. 매핑이 정확 일치면 변형이 회색으로 빠지고, 순서가 틀리면 `창업·운영`이 보라가 된다. Task 1 테스트가 변형·겸용·미지 값(`의료비`→neutral)을 표로 고정한다. Task 8 Step 5에서 운영 DB의 실제 고유 태그 목록을 읽어 회색으로 빠지는 값을 PR 본문에 적는다.
3. **핵심 수치를 머리로 옮긴 뒤의 빈 섹션과 계산기 조건:** `한눈에` 7필드 중 앞 4개(`lnlmt`·`irt`·`irtCtg`·`maxtotlntrm`)가 머리로 가면, 나머지 3개가 없는 상품은 `한눈에` 블록이 빈 껍데기가 된다. 지금 계산기는 `한눈에`에 보이는 필드가 하나라도 있을 때만 그 바로 아래 렌더된다. 나머지가 비면 블록은 숨기되 계산기는 같은 자리에 남아야 하고, 7필드가 모두 비면 지금처럼 계산기도 없어야 한다. Task 5 테스트가 `splitGlance` 결과와 페이지 조건을 단언한다.
4. **모바일 시트 안에서 바꾼 필터와 페이지 상태:** 시트의 칩·검색은 데스크톱 패널과 같은 `onChange`(=`updateCriteria`)를 타야 1페이지 리셋과 URL 기록이 지금과 같다. 시트가 별도 상태(pending)를 가지면 `조회` 전까지 결과가 안 바뀌어 동작이 달라진다. Task 3 테스트가 시트 패널이 같은 `criteria`/`onChange`를 받는지(활성 칩 `aria-pressed="true"`)를 단언하고, Task 7 e2e가 모바일 `?page=2`에서 시트 검색 → `조회` 후 `page` 파라미터 제거와 결과 1건을 확인한다.
5. **사이드바 필터가 뷰포트보다 긴 경우와 다른 템플릿으로 번지는 변경:** 대출 필터는 칩 그룹 3개(최대 6칩씩) + 검색 + 지역이라 1280×800에서 sticky 블록이 화면보다 길다. `max-h-[calc(100vh-104px)] overflow-y-auto`가 있어야 아래 그룹에 닿는다. 또 `Badge` 톤 추가와 `InterestCalculator` 변경이 홈·청약·가이드에 번지면 안 된다. Task 2 테스트가 셸 클래스를, Task 1 테스트가 기존 톤 출력 불변을, Task 6 Step 3의 `grep`이 계산기·`RelatedLoanCard` 사용처가 T7뿐인지를 확인한다.

---

## 라우트 매핑표 (시안 → 현재 파일 → 바꾸는 것)

| 라우트 | 페이지 파일 | 머리 띠(`PageHeader`) | 본문 | Task |
|---|---|---|---|---|
| `/finance` | `finance/page.tsx` | 빵 `홈 › 대출상품`, eyebrow `주거금융`, h1, 설명 + 13px `데이터 기준일 …`, `tabs` = `FinanceTabs` | `LoanExplorer` → `FinanceListShell`(필터 사이드바·시트 + 건수/정렬 줄 + 행 블록 + `Pagination`) + 출처 + `CategoryFaq variant="block"` | 2·3 |
| `/jeonse-guarantee` | `jeonse-guarantee/page.tsx` | 빵 `홈 › 맞춤 전세보증 찾기`, eyebrow `주거금융`, h1, 설명 + 13px 면책 줄, `tabs` | `JeonseFinder` → 같은 셸(입력 사이드바·시트 + 건수 줄 + 행 블록 + 안내 상자) + 출처 + FAQ block | 4 |
| `/finance/[seq]` | `finance/[seq]/page.tsx` | eyebrow `주거금융 · 대출상품`, h1, 설명 `기관 · 기관구분` + 자금용도 태그, `stats` = `한눈에` 앞 4필드 | `한눈에`(나머지 필드) → 계산기 → 자격요건·비용·우대·신청(`KeyValueList`) → 출처·면책 → 함께 비교 → 더 살펴보기 → (브리핑) → 관련 가이드 → FAQ. 사이드바 핵심 정보·바로가기, 모바일 하단 바로가기 | 5·6 |
| `/jeonse-guarantee/[grntDvcd]` | `jeonse-guarantee/[grntDvcd]/page.tsx` | 빵 `홈 › 맞춤 전세보증 찾기 › {상품명}`, h1, 설명 = 종류·대상 태그, `stats` = 한눈에 3칸 | 신청 대상 → 우대·이자지원 → 계산기 → 지역별 최대 임차보증금 → 출처. 사이드바 취급·문의. 아래 열: 더 살펴보기 → (브리핑) → 관련 가이드 → FAQ. 모바일 하단 HF 링크 | 6·7 |

페이지 파일 경로의 앞부분 `app/(public)/`은 생략했다. 시안 부분과 컴포넌트의 대응은 다음과 같다.

| 시안 부분 | 컴포넌트 | 변경 | Task |
|---|---|---|---|
| 자금용도 태그 6색 | `app/globals.css`, `components/ui/badge.tsx`, 신규 `lib/loan/usage-tone.ts` | 토큰 2쌍·톤 2개 추가, 원본 태그 → 톤 매핑 | 1 |
| 흰 머리 띠 + 밑줄 탭 | `app/(public)/_components/finance-tabs.tsx`, `PageHeader`(변경 없음) | 카드 탭 → 띠 바닥 밑줄 탭(PR5 `SiblingTabs`와 같은 값) | 2 |
| 260 필터 블록 + 본문 열 | 신규 `finance/_components/finance-list-shell.tsx`, `loan-explorer.tsx` | 셸, 건수·정렬 줄, 행 블록, 빈 결과 블록, `children` 슬롯 | 2 |
| 필터 그룹(fill 구분선)·칩 개수 | `loan-filter-bar.tsx`, 신규 `loan-mobile-filter.tsx` | 가로 표 → 세로 그룹 + `h3`, 모바일 흰 줄 + 시트 | 3 |
| 상품 행(이름·메타·대상·태그 / 한도 칸) | `loan-card.tsx` | 카드 → 행 | 3 |
| 전세 입력·결과 행 | `jeonse-finder.tsx` | 입력 4개 → 사이드바 그룹, `대상` → `Chip`, 결과 카드 → 행, 상태 배지 토큰화 | 4 |
| 핵심 수치·키-값 행·하단 바로가기 | 신규 `finance/_components/detail-parts.tsx`·`mobile-sticky-cta.tsx`, `lib/loan/detail.ts` | `KeyFigures`·`KeyValueList`·`MobileStickyCta`, `visibleSectionFields`·`splitGlance` | 5 |
| 상세 머리·섹션·사이드바 | `finance/[seq]/page.tsx`, `loan-hero.tsx`, `loan-sidebar.tsx` | 카드 히어로 → `PageHeader`, `Card` → `DetailSection`, 사이드바 흰 블록 | 5 |
| 이자 계산기 | `components/ui/interest-calculator.tsx` | `Card` → `DetailSection`, 칩·필드·결과 상자 B안 | 6 |
| 함께 비교·더 살펴보기 | `related-loans.tsx`·`related-loan-card.tsx`·`loan-discovery-section.tsx`·`discovery-property-card.tsx`·`jeonse-discovery-section.tsx` | soft 상자 → `DetailSection`, 단지 카드 → 행, 추천 카드 B안 | 6 |
| 전세 상세 머리·섹션·사이드바 | `jeonse-guarantee/[grntDvcd]/page.tsx`, 신규 `_components/jeonse-hero.tsx`·`jeonse-sidebar.tsx` | 위와 같은 구조 | 7 |

---

### Task 1: 자금용도 태그 팔레트 — 토큰 2쌍, `Badge` 톤, 매핑 함수

**Files:**
- Modify: `app/globals.css`(청약 상태 블록 아래에 `/* 금융 자금용도 (글자 / 바탕) — 나머지 4색은 sub-* 재사용 */` 4줄)
- Modify: `components/ui/badge.tsx`
- Create: `lib/loan/usage-tone.ts`
- Modify: `DESIGN.md`(프런트매터 colors에 4줄, 본문 `### 금융 자금용도 태그` 단락)
- Test: `tests/components/finance-purpose-tags.test.ts`(신규)

**Interfaces:**
- Produces:
  ```ts
  // app/globals.css @theme
  --color-loan-edu: #a8174e;  --color-loan-edu-bg: #fdeef4;   // 학자금 6.46
  --color-loan-refi: #3f5266; --color-loan-refi-bg: #eef2f6;  // 저금리전환 7.15
  // components/ui/badge.tsx — Tone에 'loan-edu' | 'loan-refi' 추가하고 export
  export type BadgeTone = /* 기존 Tone 전부 */ | 'loan-edu' | 'loan-refi';
  // 'loan-edu': 'bg-loan-edu-bg text-loan-edu', 'loan-refi': 'bg-loan-refi-bg text-loan-refi'
  // lib/loan/usage-tone.ts
  export type UsageTone = Extract<BadgeTone, 'sub-open' | 'sub-start' | 'sub-upcoming' | 'sub-d1' | 'loan-edu' | 'loan-refi' | 'neutral'>;
  export function usageTagTone(tag: string): UsageTone;
  ```
- 매핑 규칙(부분일치, **위에서부터 첫 매칭**): `학자금`→`loan-edu` · `저금리`|`전환`|`대환`→`loan-refi` · `창업`→`sub-d1`(#8A5300/#FFF4D4) · `운영`|`시설`|`운전`→`sub-upcoming`(#5B3FC4/#F1EDFD) · `주거`|`전월세`|`전세`|`월세`→`sub-open`(#1D44AE/#EBF1FF) · `생계`→`sub-start`(#18794E/#E6F6EC) · 그 밖→`neutral`. `창업`이 `운영`보다 먼저라서 `창업·운영`은 창업색이다. 이 순서와 이유를 파일 머리 주석에 적는다. 쓰는 쪽이 의미를 읽을 수 있게, `sub-*` 재사용은 "값이 스펙 §2.1 금융 태그와 같아서"라고 주석에 남긴다.
- `DESIGN.md`: 단락 제목에서 `, 아직 토큰 아님`을 빼고, 본문 끝에 "구현: `usageTagTone()`(`lib/loan/usage-tone.ts`). 주거·생계·운영·창업은 `sub-open`·`sub-start`·`sub-upcoming`·`sub-d1` 톤을 재사용, 학자금·저금리전환은 `loan-edu`·`loan-refi`." 한 줄을 붙인다. 프런트매터 colors에 `loan-edu`·`loan-edu-bg`·`loan-refi`·`loan-refi-bg`를 넣는다.

- [ ] **Step 1: 실패하는 테스트 작성** — `finance-purpose-tags.test.ts`. `globals.css`의 `@theme`를 `design-tokens.test.ts`와 같은 정규식으로 읽고, `luminance`/`contrast` 함수를 이 파일에 둔다(공용 테스트 파일은 건드리지 않는다).
  ```ts
  const TAG_PAIRS = { 주거: ['sub-open', '#1d44ae', '#ebf1ff'], 생계: ['sub-start', '#18794e', '#e6f6ec'], 운영: ['sub-upcoming', '#5b3fc4', '#f1edfd'], 창업: ['sub-d1', '#8a5300', '#fff4d4'], 학자금: ['loan-edu', '#a8174e', '#fdeef4'], 저금리전환: ['loan-refi', '#3f5266', '#eef2f6'] } as const;
  it.each(Object.entries(TAG_PAIRS))('%s: 토큰 값이 스펙 §2.1과 같고 대비 4.5 이상', (_k, [tone, fg, bg]) => {
    expect(get(`--color-${tone}`)).toBe(fg); expect(get(`--color-${tone}-bg`)).toBe(bg);
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });
  it.each([
    ['주거', 'sub-open'], ['전월세보증금', 'sub-open'], ['생계', 'sub-start'], ['운영·시설', 'sub-upcoming'], ['운영ㆍ시설', 'sub-upcoming'],
    ['운전', 'sub-upcoming'], ['창업', 'sub-d1'], ['창업·운영', 'sub-d1'], ['학자금', 'loan-edu'], ['저금리전환', 'loan-refi'], ['대환', 'loan-refi'],
    ['의료비', 'neutral'], ['', 'neutral'],
  ])('usageTagTone(%s) = %s', (tag, tone) => expect(usageTagTone(tag)).toBe(tone));
  it('Badge 새 톤은 토큰 유틸리티, 기존 톤 출력 불변', () => {
    expect(r(createElement(Badge, { tone: 'loan-edu' }, '학자금'))).toBe('<span class="inline-flex items-center gap-1 rounded-tag px-2 py-0.5 text-xs font-bold bg-loan-edu-bg text-loan-edu">학자금</span>');
    expect(r(createElement(Badge, { tone: 'loan-refi' }, 'x'))).toContain('bg-loan-refi-bg text-loan-refi');
    expect(r(createElement(Badge, { tone: 'sub-upcoming' }, 'x'))).toContain('bg-sub-upcoming-bg text-sub-upcoming');
    expect(r(createElement(Badge, null, 'x'))).toContain('bg-fill text-ink-sub');
  });
  ```
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/finance-purpose-tags.test.ts` → FAIL(`usage-tone` 모듈 없음, 토큰 없음)
- [ ] **Step 3: 구현** — Interfaces대로. `badge.tsx`의 기존 `Tone` 이름은 `BadgeTone`으로 바꿔 export하고, `BadgeProps['tone']`·`dealTypeTone` 반환형이 그대로 컴파일되는지 `pnpm exec tsc --noEmit`으로 확인한다.
- [ ] **Step 4: 통과 확인** — Step 2 명령 + `pnpm exec dotenv -e .env.test -- vitest run tests/components/design-tokens.test.ts tests/components/ui-b-design-ssr.test.ts tests/components/subscription-board-item-ssr.test.ts` → 전부 PASS
- [ ] **Step 5: 커밋**
  ```bash
  git add app/globals.css components/ui/badge.tsx lib/loan/usage-tone.ts DESIGN.md tests/components/finance-purpose-tags.test.ts
  git commit -m "feat(finance): 자금용도 태그 팔레트 — loan-edu·loan-refi 토큰, Badge 톤, usageTagTone

  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
  ```

### Task 2: 목록 셸 — 밑줄 형제 탭, `FinanceListShell`, `LoanExplorer` 구조, `/finance` 머리 띠

**Files:**
- Modify: `app/(public)/_components/finance-tabs.tsx`
- Create: `app/(public)/finance/_components/finance-list-shell.tsx`
- Modify: `app/(public)/finance/_components/loan-explorer.tsx`
- Modify: `app/(public)/finance/page.tsx`
- Test: `tests/components/finance-list-ssr.test.ts`(신규), 기존 `tests/components/loan-explorer-ssr.test.ts`는 그대로 통과

**Interfaces:**
- Consumes: `PageHeader`(breadcrumb·eyebrow·title·description·tabs), `ListBreadcrumb`(`@/app/(public)/_components/facility-list-layout`), `Block`, `CategoryFaq variant="block"`.
- Produces:
  ```ts
  // finance/_components/finance-list-shell.tsx — 훅 없음(클라이언트 컴포넌트가 import)
  export function FinanceListShell(p: { mobileFilter: React.ReactNode; filterPanel: React.ReactNode; children: React.ReactNode }): JSX.Element
  // loan-explorer.tsx
  export function LoanExplorer(p: { rows: LoanSummary[]; facets: LoanFacets; children?: React.ReactNode }): JSX.Element
  ```
- `FinanceListShell` 마크업(PR5 `FacilityListLayout`과 같은 값):
  ```tsx
  <>
    {mobileFilter}
    <div className="mx-auto max-w-[1180px] pb-16 md:flex md:items-start md:gap-5 md:px-6 md:pt-6">
      <aside className="sticky top-[88px] hidden w-[260px] shrink-0 md:block">
        <div className="max-h-[calc(100vh-104px)] overflow-y-auto rounded-section border border-line bg-surface px-5 pb-3.5 pt-1.5">{filterPanel}</div>
      </aside>
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  </>
  ```
- `LoanExplorer` 렌더(상태·effect·`readFromUrl`/`writeToUrl`·`updateCriteria`·`handlePageChange`는 한 줄도 바꾸지 않는다): `<FinanceListShell mobileFilter={<LoanMobileFilter …/>} filterPanel={<LoanFilterBar facets criteria onChange={updateCriteria} />}>` 안에 `listTopRef` div(`scroll-mt-4 outline-none`, `tabIndex={-1}`) → 툴바 `<div className="flex items-center justify-between gap-3 px-4 pb-2 pt-3 md:px-0 md:pb-3 md:pt-0">` = `<p className="text-sm font-bold text-ink md:text-base"><span className="tabular-nums">{total}</span>개 상품</p>` + 정렬 `select`(`aria-label="정렬"`, 옵션 그대로, 클래스 `h-10 rounded-field border border-line bg-surface px-3 text-sm font-semibold text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-soft`) → `total === 0`이면 `<Block className="border-y border-line bg-surface px-4 py-12 text-center text-sm text-muted">조건에 맞는 상품이 없습니다.</Block>`, 아니면 `<Block className="border-y border-line bg-surface md:overflow-hidden">{pageItems.map(LoanCard)}</Block>` → `<div className="mt-4 px-4 md:mt-6 md:px-0"><Pagination …그대로 /></div>` → listTopRef 닫고 `{children}`. `LoanMobileFilter`는 Task 3에서 만든다. 이 태스크에서는 `mobileFilter={null}`로 두고 Task 3이 채운다.
- `FinanceTabs`(PR5 `SiblingTabs`와 같은 값): 바깥 `<div data-testid="finance-tabs" className="-mb-px">`, `nav aria-label="금융정보 카테고리"` `flex gap-5 overflow-x-auto overflow-y-hidden md:gap-6`, 항목 공통 `whitespace-nowrap border-b-2 pb-2.5 text-[15px] font-bold md:pb-3 md:text-base`, 활성 `<span aria-current="page">` + `border-brand text-brand`, 비활성 `<Link>` + `border-transparent text-muted hover:text-ink`. 카드 클래스·`mb-4`·`var()`는 뺀다.
- `finance/page.tsx`: 바깥 `px-6 py-8` 컨테이너, 빵부스러기 `nav`, 흰 카드 히어로를 지우고 다음으로 바꾼다. `metadata`·`revalidate`·조회는 그대로다.
  ```tsx
  <>
    <PageHeader
      breadcrumb={<ListBreadcrumb items={[{ label: '홈', href: '/' }, { label: '대출상품' }]} />}
      eyebrow="주거금융" title="서민금융 대출상품"
      description={<>서민금융진흥원이 모은 …(지금 문구 그대로)… 취급기관에 확인하세요.{dataAsOf && <span className="mt-1.5 block text-[13px] font-medium text-muted tabular-nums">데이터 기준일 {formatAsOf(dataAsOf)}</span>}</>}
      tabs={<FinanceTabs currentHref="/finance" />}
    />
    <LoanExplorer rows={rows} facets={facets}>
      <div className="mt-4 px-4 md:mt-6 md:px-0"><SourceCaption ids={['kinfa-loan']} /></div>
      <CategoryFaq category="finance" variant="block" />
    </LoanExplorer>
  </>
  ```

- [ ] **Step 1: 실패하는 테스트 작성** — `finance-list-ssr.test.ts`. React shim, `r = renderToStaticMarkup`. `LoanExplorer` 테스트용 행은 `loan-explorer-ssr.test.ts`와 같은 25건 팩토리를 쓴다.
  ```ts
  describe('FinanceTabs 밑줄 탭', () => {
    it('testid는 바깥, 활성은 aria-current span + brand 밑줄, 카드 없음', () => {
      const h = r(createElement(FinanceTabs, { currentHref: '/jeonse-guarantee' }));
      expect(h).toMatch(/^<div data-testid="finance-tabs" class="-mb-px">/);
      expect(h).toMatch(/<span aria-current="page" class="[^"]*border-brand[^"]*text-brand[^"]*">전세보증<\/span>/);
      expect(h).toMatch(/<a [^>]*href="\/finance"[^>]*class="[^"]*border-transparent[^"]*text-muted[^"]*">서민금융<\/a>/);
      for (const c of ['overflow-x-auto', 'border-b-2', 'text-[15px]', 'md:text-base', 'aria-label="금융정보 카테고리"']) expect(h).toContain(c);
      for (const bad of ['rounded-card', 'var(--color-', 'bg-white']) expect(h).not.toContain(bad);
    });
  });
  describe('FinanceListShell', () => {
    it('260 sticky 사이드바(max-h 스크롤)·본문 열 순서', () => {
      const h = r(createElement(FinanceListShell, { mobileFilter: createElement('div', { 'data-m': '1' }), filterPanel: createElement('div', { 'data-f': '1' }), children: createElement('p', null, 'BODY') }));
      for (const c of ['w-[260px]', 'sticky top-[88px]', 'hidden', 'md:block', 'max-h-[calc(100vh-104px)] overflow-y-auto', 'rounded-section border border-line bg-surface', 'md:items-start']) expect(h).toContain(c);
      expect(h.indexOf('data-m')).toBeLessThan(h.indexOf('data-f')); expect(h.indexOf('data-f')).toBeLessThan(h.indexOf('BODY'));
      expect(h.indexOf('<main')).toBeLessThan(h.indexOf('BODY'));
    });
  });
  describe('LoanExplorer 구조', () => {
    const html = r(createElement(LoanExplorer, { rows, facets, children: createElement('section', null, 'FAQ-SLOT') }));
    it('건수(tabular-nums)·정렬 select 한 줄, 행 블록, 페이지, children 순서', () => {
      expect(html).toContain('<span class="tabular-nums">25</span>개 상품');
      expect(html).toMatch(/<select aria-label="정렬"[^>]*class="[^"]*rounded-field[^"]*focus:ring-brand-soft/);
      expect(html).toContain('<option value="limitDesc">한도 높은순</option>');
      const order = ['개 상품', 'E2E상품-01', '페이지네이션', 'FAQ-SLOT'].map((s) => html.indexOf(s));
      expect(order).toEqual([...order].sort((a, b) => a - b)); expect(order[0]).toBeGreaterThan(-1);
      expect((html.match(/href="\/finance\/\d+"/g) ?? []).length).toBe(20);
      for (const bad of ['var(--color-', 'rounded-xl', 'grid-cols-2']) expect(html).not.toContain(bad);
    });
    it('0건: 빈 블록 문구만, 페이지 없음', () => {
      const h = r(createElement(LoanExplorer, { rows: [], facets }));
      expect(h).toMatch(/py-12 text-center text-sm text-muted">조건에 맞는 상품이 없습니다\.</); expect(h).not.toContain('페이지네이션');
    });
  });
  ```
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/finance-list-ssr.test.ts` → FAIL(`finance-list-shell` 모듈 없음, 탭 카드 클래스)
- [ ] **Step 3: 구현** — Interfaces대로. `grep -rn "FinanceTabs" app components`로 사용처가 `finance/page.tsx`·`jeonse-guarantee/page.tsx` 둘뿐인지 확인한다. `jeonse-guarantee/page.tsx`는 Task 4 전까지 옛 히어로 아래에 새 탭이 붙은 상태로 남는다(중간 상태 허용, Task 4가 고친다).
- [ ] **Step 4: 통과 확인** — Step 2 명령 + `pnpm exec dotenv -e .env.test -- vitest run tests/components/loan-explorer-ssr.test.ts tests/components/faq-ssr.test.ts` → PASS
- [ ] **Step 5: 커밋**
  ```bash
  git add 'app/(public)/_components/finance-tabs.tsx' 'app/(public)/finance/_components/finance-list-shell.tsx' 'app/(public)/finance/_components/loan-explorer.tsx' 'app/(public)/finance/page.tsx' tests/components/finance-list-ssr.test.ts
  git commit -m "feat(finance): 금융 목록 셸 — 밑줄 형제 탭, 260 필터 사이드바, 행 블록, 머리 띠

  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
  ```

### Task 3: 대출 필터 그룹·모바일 시트·상품 행

**Files:**
- Modify: `app/(public)/finance/_components/loan-filter-bar.tsx`
- Create: `app/(public)/finance/_components/loan-mobile-filter.tsx`
- Modify: `app/(public)/finance/_components/loan-explorer.tsx`(`mobileFilter` 연결만)
- Modify: `app/(public)/finance/_components/loan-card.tsx`
- Test: `tests/components/finance-list-ssr.test.ts`(추가), `tests/components/loan-card-ssr.test.ts`(구조 단언 2개 교체)

**Interfaces:**
- Consumes: `FILTER_FIELD_CLASS`·`FILTER_GROUP_CLASS`·`FILTER_TITLE_CLASS`·`MOBILE_FILTER_BAR_CLASS`·`MobileFilterButton`(`@/app/(public)/_components/facility-filter`), `BottomSheet`, `Button`, `Chip`, `Badge`, `usageTagTone`(Task 1).
- Produces:
  ```ts
  // loan-filter-bar.tsx — props 그대로(facets, criteria, onChange). 바깥 카드 없음(사이드바·시트가 틀)
  export function LoanFilterBar(p: Props): JSX.Element
  // loan-mobile-filter.tsx — 'use client'
  export function loanActiveCount(c: LoanFilterCriteria): number   // usage·inst·target·region 중 값 있는 수 + (query !== '' ? 1 : 0). sort 제외
  export function LoanMobileFilter(p: { facets: LoanFacets; criteria: LoanFilterCriteria; onChange: (next: LoanFilterCriteria) => void }): JSX.Element
  ```
- `LoanFilterBar` 구조: 그룹마다 `<div className={FILTER_GROUP_CLASS}>`. 첫 그룹은 검색 `<input type="search" placeholder="상품명 검색">`(클래스 `FILTER_FIELD_CLASS + ' placeholder:text-muted'`)과, `hasActive`일 때 그 아래 `<Button variant="ghost" size="sm" className="mt-2">초기화</Button>`(동작 그대로). 그다음 `DIMENSIONS` 3개 그룹은 `<h3 className={FILTER_TITLE_CLASS}>{dim.label}</h3>` + `<div className="mt-2 flex flex-wrap gap-1.5">` 칩이다. 칩 안 개수는 `<span className={cn('ml-1 font-medium tabular-nums', !active && 'text-muted')}>`로 바꾼다(`opacity-70` 제거. 비활성 muted/fill 4.64, 활성은 brand-strong 상속). 마지막 그룹은 `<h3>지역</h3>` + `select aria-label="지역"`(`FILTER_FIELD_CLASS + ' mt-2 font-semibold'`, 옵션 `{value} ({count})` 그대로)다. `Chip`에는 className으로 bg를 넘기지 않는다.
- `LoanMobileFilter`: `useState(open)`. `<div className={MOBILE_FILTER_BAR_CLASS}><MobileFilterButton activeCount={loanActiveCount(criteria)} onClick={() => setOpen(true)} /><BottomSheet open onOpenChange={setOpen} title="필터" footer={<Button onClick={() => setOpen(false)} className="w-full">조회</Button>}><LoanFilterBar facets criteria onChange /></BottomSheet></div>`. 필터는 지금처럼 즉시 적용되므로 pending 상태를 두지 않는다. `조회`는 닫기만 한다. `LoanExplorer`는 `mobileFilter={<LoanMobileFilter facets={facets} criteria={criteria} onChange={updateCriteria} />}`를 넘긴다.
- `LoanCard` 행(문구·조건부는 지금 그대로, 배치만):
  ```tsx
  <Link href={`/finance/${item.seq}`} className="block border-t border-fill first:border-t-0 hover:bg-fill-subtle">
    <article className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 py-4 md:gap-5 md:px-6 md:py-[18px]">
      <div className="min-w-0">
        <h3 className="break-keep break-words text-base font-bold text-ink md:text-[17px]">{item.finprdnm}</h3>
        <p className="mt-0.5 break-words text-[13px] font-medium text-muted">{기관 · 기관구분 · 금리 …(지금 식 그대로)}</p>
        {hasSub && <p className="mt-0.5 text-sm text-ink-sub">…지금 마크업(대상 굵게 포함) 그대로…</p>}
        {item.operPeriod && <p className="text-sm text-ink-sub"><span className="font-semibold">운영기간</span> · {item.operPeriod}</p>}
        {item.usageTags.length > 0 && <div className="mt-1.5 flex flex-wrap gap-1">{item.usageTags.map((t) => <Badge key={t} tone={usageTagTone(t)}>{t}</Badge>)}</div>}
      </div>
      {item.lnlmt != null && (
        <p className="text-right"><span className="block text-[13px] font-medium text-muted">한도</span>
          <b className="whitespace-nowrap text-base font-bold tabular-nums text-ink md:text-lg">{item.lnlmt.toLocaleString()}만원</b></p>
      )}
    </article>
  </Link>
  ```

- [ ] **Step 1: 실패하는 테스트 작성**
  - `finance-list-ssr.test.ts`에 추가:
  ```ts
  const FACETS: LoanFacets = { usage: [{ slug: 'house', label: '주거·전월세', count: 45 }], inst: [], target: [], region: [{ value: '서울', count: 19 }] };
  const C = { usage: 'house', inst: null, target: null, region: null, query: '', sort: null } as const;
  describe('LoanFilterBar 사이드바 그룹', () => {
    const h = r(createElement(LoanFilterBar, { facets: FACETS, criteria: C, onChange: () => {} }));
    it('fill 구분선 그룹·h3 제목·42px 필드, 카드 틀 없음', () => {
      for (const t of ['자금용도', '기관', '대상', '지역']) expect(h).toMatch(new RegExp(`<h3 class="text-sm font-bold text-ink">${t}</h3>`));
      for (const c of ['border-t border-fill', 'first:border-t-0', 'md:h-[42px]', 'placeholder="상품명 검색"', 'aria-label="지역"', '<option value="서울">서울 (19)</option>']) expect(h).toContain(c);
      for (const bad of ['rounded-card', 'var(--color-', 'rounded-xl', 'opacity-70', 'sm:w-20']) expect(h).not.toContain(bad);
    });
    it('활성 칩은 brand-soft + aria-pressed, 비활성 개수는 muted', () => {
      expect(h).toMatch(/aria-pressed="true" class="[^"]*bg-brand-soft[^"]*">주거·전월세<span class="ml-1 font-medium tabular-nums">45<\/span>/);
      expect(h).toContain('초기화');
    });
  });
  describe('LoanMobileFilter', () => {
    it('흰 필터 줄 + 필터 버튼, 개수에 sort 제외', () => {
      const h = r(createElement(LoanMobileFilter, { facets: FACETS, criteria: { ...C, sort: 'limitDesc', query: '햇살' }, onChange: () => {} }));
      expect(h).toContain('md:hidden'); expect(h).toMatch(/필터<span[^>]*>2<\/span>/);
      expect(loanActiveCount({ usage: null, inst: null, target: null, region: null, query: '', sort: 'limitAsc' })).toBe(0);
    });
  });
  ```
  - `loan-card-ssr.test.ts`: 첫 두 `it`(그리드 `h-full`, `mt-auto`)을 아래로 교체하고, 나머지 두 `it`(배지 없음, 기본 정보)은 **그대로 둔다**. 세 번째 `it`의 `not.toContain('mt-auto')`는 새 마크업에도 `mt-auto`가 없으므로 그대로 통과한다.
  ```ts
  it('행: a > article 2열 그리드(오른쪽 한도 칸), 구분선 fill', () => {
    const html = r(createElement(LoanCard, { item: base }));
    expect(html).toMatch(/^<a [^>]*href="\/finance\/1"[^>]*class="block border-t border-fill first:border-t-0 hover:bg-fill-subtle"><article class="grid grid-cols-\[minmax\(0,1fr\)_auto\]/);
    expect(html).toMatch(/<div class="min-w-0"><h3 class="[^"]*break-words[^"]*">햇살론유스<\/h3>/);
    expect(html).toMatch(/>한도<\/span><b [^>]*tabular-nums[^>]*>1,200만원<\/b>/);
    for (const bad of ['truncate', 'var(--color-', 'text-xs', 'rounded-card']) expect(html).not.toContain(bad);
  });
  it('자금용도 태그는 usageTagTone 색, 한도 없으면 오른쪽 칸 없음', () => {
    const html = r(createElement(LoanCard, { item: { ...base, usageTags: ['생계', '학자금', '의료비'], lnlmt: null } }));
    expect(html).toContain('bg-sub-start-bg text-sub-start">생계'); expect(html).toContain('bg-loan-edu-bg text-loan-edu">학자금');
    expect(html).toContain('bg-fill text-ink-sub">의료비'); expect(html).not.toContain('>한도<');
  });
  ```
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/finance-list-ssr.test.ts tests/components/loan-card-ssr.test.ts` → FAIL
- [ ] **Step 3: 구현** — Interfaces대로. `grep -rn "LoanCard\b\|LoanFilterBar" app`으로 사용처가 `loan-explorer.tsx`뿐인지 확인한다.
- [ ] **Step 4: 통과 확인** — Step 2 명령 + `tests/components/loan-explorer-ssr.test.ts` → PASS
- [ ] **Step 5: 커밋**
  ```bash
  git add 'app/(public)/finance/_components/loan-filter-bar.tsx' 'app/(public)/finance/_components/loan-mobile-filter.tsx' 'app/(public)/finance/_components/loan-explorer.tsx' 'app/(public)/finance/_components/loan-card.tsx' tests/components/finance-list-ssr.test.ts tests/components/loan-card-ssr.test.ts
  git commit -m "feat(finance): 대출 필터 그룹·모바일 필터 시트·상품 행(자금용도 색)

  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
  ```

### Task 4: 전세보증 찾기 목록(`/jeonse-guarantee`)

**Files:**
- Modify: `app/(public)/jeonse-guarantee/page.tsx`
- Modify: `app/(public)/jeonse-guarantee/_components/jeonse-finder.tsx`
- Test: `tests/components/jeonse-finder-ssr.test.ts`(신규)

**Interfaces:**
- Consumes: `FinanceListShell`(Task 2), `FinanceTabs`, `PageHeader`, `ListBreadcrumb`, `facility-filter.tsx` 상수·`MobileFilterButton`, `BottomSheet`, `Button`, `Chip`, `Badge`, `Block`.
- Produces:
  ```ts
  export function JeonseFinder(p: { products; regions; sidoList; sigungus; children?: React.ReactNode }): JSX.Element   // 기존 props + children
  ```
- 상태·`useMemo` 계산·정렬·`eligibleCount`는 그대로 둔다. 입력 4개 + 검색을 파일 안 함수 `JeonseFilterFields`(상태 값과 setter를 props로 받음)로 묶어 사이드바와 시트에서 같은 상태로 두 번 쓴다. 그룹은 `FILTER_GROUP_CLASS`. 각 그룹의 `<label>`은 지금처럼 컨트롤을 감싼다. 라벨 글자는 `<span className={FILTER_TITLE_CLASS}>지역(시도)</span>`(14 bold ink, 지금 12 muted)이고, 컨트롤은 `FILTER_FIELD_CLASS`(+ 시군구 `disabled:opacity-50`)로 `mt-2` 아래 둔다. 원 환산 힌트(`text-[11px]`)는 `text-[13px] text-muted tabular-nums`다. `대상` 버튼 3개는 `Chip active={target === t.value}`(`aria-pressed`가 새로 붙는다)이고, `<div role="group" aria-label="대상">` 안에 둔다. 그룹 제목은 `<h3 className={FILTER_TITLE_CLASS}>대상</h3>`이다.
- 모바일: `<div className={MOBILE_FILTER_BAR_CLASS}><MobileFilterButton activeCount={[sidoCode, sigunguCode, depositMan, query.trim()].filter(Boolean).length + (target !== 'all' ? 1 : 0)} …/>` + `BottomSheet title="필터"`, footer는 닫기만 하는 `조회`(Task 3과 같다).
- 본문 열: 건수 줄 `<p className="px-4 pb-2 pt-3 text-sm text-ink-sub md:px-0 md:pb-3 md:pt-0 md:text-base">`. 안의 `strong`은 `font-bold text-ink tabular-nums`이고 문구는 그대로다. 0건이면 `<Block className="border-y border-line bg-surface px-4 py-12 text-center text-sm text-muted">조건에 맞는 보증상품이 없습니다. 지역·대상 조건을 넓혀 보세요.</Block>`, 아니면 `<Block className="border-y border-line bg-surface md:overflow-hidden">` 안에 `ResultRow`들이다. 그 뒤 안내 상자는 `<p className="mx-4 mt-3 rounded-field bg-fill-subtle px-4 py-3 text-[13px] leading-relaxed text-muted md:mx-0">`(문구·`strong` 그대로), 마지막이 `{children}`이다.
- `ResultRow`(지금 `ResultCard`. 문구·계산 그대로): `<Link href className="block border-t border-fill px-4 py-4 first:border-t-0 hover:bg-fill-subtle md:px-6 md:py-[18px]">` → 첫 줄 `flex flex-wrap items-center gap-1.5`: `<h3 className="min-w-0 break-words text-base font-bold text-ink md:text-[17px]">`, `Badge tone="neutral"` 종류·대상, `within === true` → `<Badge tone="sub-start" className="ml-auto">신청 가능</Badge>`, `false` → `<Badge tone="sub-d1" className="ml-auto">지역 한도 초과</Badge>`. 둘째 줄 `<dl className="mt-2 flex flex-wrap gap-x-6 gap-y-1.5">`에 지표마다 `<div><dt className="text-[13px] font-medium text-muted">{label}</dt><dd className="break-keep text-[15px] font-bold text-ink tabular-nums">{value}</dd></div>`. 파일 안 로컬 `Badge`·`Metric` 함수는 지운다.
- `jeonse-guarantee/page.tsx`: `/finance`와 같은 모양이다. `PageHeader` breadcrumb `[{홈,/},{맞춤 전세보증 찾기}]`, eyebrow `주거금융`, title `맞춤 전세보증 찾기`, description = 지금 설명 문단 + `<span className="mt-1.5 block text-[13px] font-medium text-muted">`(지금 12px 면책 줄의 문구·`strong`·기준일 조건 그대로), `tabs={<FinanceTabs currentHref="/jeonse-guarantee" />}`. 그 아래 `<JeonseFinder …>{출처 div(px-4 md:px-0 mt-4 md:mt-6)}{<CategoryFaq category="jeonse-guarantee" variant="block" />}</JeonseFinder>`.

- [ ] **Step 1: 실패하는 테스트 작성** — `jeonse-finder-ssr.test.ts`. 상품 2개(`rcmdProdNm`: `청년전용 버팀목전세자금보증`, `일반전세자금보증_무주택`)와 빈 `regions`, 시도 1개로 렌더한다(초기 상태라 `within`은 null).
  ```ts
  it('사이드바 그룹·h3·Chip 대상(aria-pressed)·42px 필드', () => {
    for (const t of ['지역(시도)', '시군구(선택)', '전세보증금(만원)']) expect(h).toContain(`<span class="text-sm font-bold text-ink">${t}</span>`);
    expect(h).toMatch(/<h3 class="text-sm font-bold text-ink">대상<\/h3>/); expect(h).toContain('role="group" aria-label="대상"');
    expect(h).toMatch(/aria-pressed="true" class="[^"]*bg-brand-soft[^"]*">전체</);
    for (const c of ['md:h-[42px]', 'placeholder="상품명 검색 (예: 청년, 신혼)"', 'w-[260px]', 'md:hidden']) expect(h).toContain(c);
  });
  it('결과는 한 블록 안 행, 건수 문구 그대로, 안내 상자 13px', () => {
    expect(h).toMatch(/전체 <strong class="[^"]*tabular-nums[^"]*">2<\/strong>개 상품/);
    expect((h.match(/href="\/jeonse-guarantee\//g) ?? []).length).toBe(2);
    expect(h).toContain('border-t border-fill'); expect(h).toContain('rounded-field bg-fill-subtle');
    expect(h).toContain('상품 기준 최대치');
    for (const bad of ['var(--color-', 'rounded-xl', 'text-[11px]', 'text-[12px]', 'green-', 'amber-', 'bg-[var']) expect(h).not.toContain(bad);
  });
  it('0건이면 빈 블록 문구', () => {
    const e = r(createElement(JeonseFinder, { ...props, products: [] }));
    expect(e).toContain('조건에 맞는 보증상품이 없습니다. 지역·대상 조건을 넓혀 보세요.');
  });
  ```
  상태 배지(`신청 가능`/`지역 한도 초과`)는 초기 SSR에서 보이지 않는다. 그래서 `ResultRow`를 파일 밖으로 export하지 않고, 톤은 Task 8 Step 5 화면 확인과 Task 8 Step 6 대비로 검증한다.
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/jeonse-finder-ssr.test.ts` → FAIL
- [ ] **Step 3: 구현** — Interfaces대로.
- [ ] **Step 4: 통과 확인** — Step 2 명령 + `tests/components/finance-list-ssr.test.ts` → PASS
- [ ] **Step 5: 커밋**
  ```bash
  git add 'app/(public)/jeonse-guarantee/page.tsx' 'app/(public)/jeonse-guarantee/_components/jeonse-finder.tsx' tests/components/jeonse-finder-ssr.test.ts
  git commit -m "feat(jeonse-guarantee): 전세보증 찾기 목록 — 머리 띠, 입력 사이드바·시트, 결과 행

  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
  ```

### Task 5: 상세 공용 부품 + 대출 상세(`/finance/[seq]`) 머리·섹션·사이드바

**Files:**
- Modify: `lib/loan/detail.ts`(함수 2개 추가, 기존 export 불변)
- Create: `app/(public)/finance/_components/detail-parts.tsx`
- Create: `app/(public)/finance/_components/mobile-sticky-cta.tsx`
- Modify: `app/(public)/finance/[seq]/_components/loan-hero.tsx`
- Modify: `app/(public)/finance/[seq]/_components/loan-sidebar.tsx`
- Modify: `app/(public)/finance/[seq]/page.tsx`
- Test: `tests/lib/loan-detail-glance.test.ts`(신규), `tests/components/finance-detail-ssr.test.ts`(신규)

**Interfaces:**
- Produces:
  ```ts
  // lib/loan/detail.ts
  export const GLANCE_HEADLINE_KEYS = ['lnlmt', 'irt', 'irtCtg', 'maxtotlntrm'] as const;
  export interface VisibleField { key: string; label: string; value: string }
  export function visibleSectionFields(raw: Record<string, unknown>, section: LoanSection): VisibleField[]
    // 지금 page의 필터 그대로: isDisplayable && isPlausibleValue(raw[key], unit), value = formatLoanValue(raw[key], unit)
  export function splitGlance(fields: VisibleField[]): { headline: VisibleField[]; rest: VisibleField[] }
    // headline = GLANCE_HEADLINE_KEYS 순서대로 있는 것만, rest = 나머지(원래 순서)
  // finance/_components/detail-parts.tsx — 훅 없음
  export function KeyFigures(p: { items: { label: string; value: string }[] }): JSX.Element
  export function KeyValueList(p: { items: { label: React.ReactNode; value: React.ReactNode }[] }): JSX.Element
  // finance/_components/mobile-sticky-cta.tsx — 훅 없음
  export function MobileStickyCta(p: { href: string; children: React.ReactNode }): JSX.Element
  // loan-hero.tsx
  export function LoanHero(p: { product: LoanProduct; headline: VisibleField[] }): JSX.Element
  // loan-sidebar.tsx — 기존 LoanSidebar props 그대로 + 아래 export
  export function loanCtaHref(rltsite: string | null): string | null   // isLinkableUrl이면 externalHref(rltsite), 아니면 null
  ```
- `KeyFigures`(PR4 히어로 수치와 같은 틀, 시안 값 20/24): `<dl className="grid grid-cols-2 gap-x-2.5 gap-y-3.5 md:flex md:gap-0">`, 칸 `min-w-0 md:flex-1 md:border-l md:border-fill md:pl-5 md:first:border-l-0 md:first:pl-0`, `dt` `text-[13px] font-medium text-muted`, `dd` `break-keep break-words text-xl font-extrabold leading-tight tracking-[-0.02em] text-ink tabular-nums md:text-2xl`.
- `KeyValueList`: `<dl>` 항목마다 `<div className="border-t border-fill py-3 first:border-t-0 md:grid md:grid-cols-[180px_minmax(0,1fr)] md:gap-4">`, `dt` `text-[13px] font-medium text-muted md:text-sm`, `dd` `mt-0.5 min-w-0 break-words text-sm text-ink md:mt-0 md:text-[15px]`. 이 목록은 `DetailSection bodyClassName="md:px-6 md:py-1"` 안에 둔다.
- `MobileStickyCta`: `<div className="sticky bottom-0 z-10 mt-2.5 border-t border-line bg-surface px-4 pb-3.5 pt-2.5 lg:hidden"><a href target="_blank" rel="noopener noreferrer" className="block rounded-field bg-brand px-4 py-3.5 text-center text-[15px] font-bold text-white hover:bg-brand-strong">{children}</a></div>`. 페이지 루트 `div`의 **마지막 자식**으로 둔다. 그래야 본문 내내 화면 아래에 붙고 푸터 위에서 멈춘다.
- `LoanHero` → `PageHeader`: eyebrow `주거금융 · 대출상품`, title `decodeEntities(finprdnm)`, description `<>{기관 ?? '—'}{기관구분 ? ` · ${…}` : ''}{usageTags.length > 0 && <span className="ml-1.5 inline-flex flex-wrap gap-1 align-middle">{usageTags.map((t) => <Badge key={t} tone={usageTagTone(t)}>{t}</Badge>)}</span>}</>`, `stats={headline.length > 0 ? <KeyFigures items={headline} /> : undefined}`. 🏦 타일은 지운다. 빵부스러기는 넣지 않는다(지금 화면에 없음. 문서 끝 표 #8).
- `LoanSidebar`: `sticky top-24 flex flex-col gap-3`은 유지하고, `Card` 대신 `<Block standalone className="md:mt-0 md:p-5">`를 쓴다. 제목 `h3`는 `text-[15px] font-bold text-ink`다. 핵심 정보 행은 `flex items-start justify-between gap-3 border-t border-fill py-2.5 first:border-t-0`, 라벨 `shrink-0 text-[13px] text-muted`, 값 `min-w-0 break-words text-right text-sm font-bold text-ink`다. 바로가기 블록은 `hidden lg:block` 래퍼 안에 두고, 링크는 `mt-2.5 block rounded-field bg-brand px-4 py-3 text-center text-sm font-bold text-white hover:bg-brand-strong`(문구 `관련 사이트에서 보기 →` 그대로)이다. 링크가 아닌 `rltsite` 블록(`관련 사이트`)은 모든 폭에서 보인다.
- `finance/[seq]/page.tsx`(조회·`generateMetadata`·JSON-LD·FAQ 조립 그대로):
  ```tsx
  const glance = visibleSectionFields(raw, LOAN_SECTIONS[0]);          // LOAN_SECTIONS[0].title === '한눈에'
  const { headline, rest } = splitGlance(glance);
  const ctaHref = loanCtaHref(rltsite);
  return (
    <div>
      <JsonLd …그대로 />
      <LoanHero product={product} headline={headline} />
      <div className="mx-auto max-w-[1180px] pb-16 md:px-6 md:pt-7 lg:grid lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-5">
        <main className="flex min-w-0 flex-col">
          {LOAN_SECTIONS.map((section, i) => {
            const visible = visibleSectionFields(raw, section);
            if (visible.length === 0) return null;
            if (section.title === '한눈에') return (
              <Fragment key={section.title}>
                {rest.length > 0 && <DetailSection titleId="loan-sec-0-h" title="한눈에" bodyClassName="md:px-6 md:py-1"><KeyValueList items={rest} /></DetailSection>}
                {calculator && <InterestCalculator variant="loan" {...calculator} />}
              </Fragment>);
            return <DetailSection key={section.title} titleId={`loan-sec-${i}-h`} title={section.title} bodyClassName="md:px-6 md:py-1"><KeyValueList items={visible} /></DetailSection>;
          })}
          <div className="mt-2.5 px-4 md:mt-4 md:px-0">
            <SourceCaption ids={['kinfa-loan']} />
            <p className="mt-2 rounded-field bg-fill-subtle px-3.5 py-3 text-[13px] leading-relaxed text-muted">…지금 문구·strong 그대로…</p>
          </div>
          <RelatedLoans items={related} /><LoanDiscoverySection discovery={discovery} />
          <BoardBriefingSection /><RelatedGuides pageKey="finance" variant="section" />
          {loanFaq && <Faq items={loanFaq} variant="block" />}
        </main>
        <aside className="min-w-0 lg:pt-0"><LoanSidebar product={product} rltsite={rltsite} /></aside>
      </div>
      {ctaHref && <MobileStickyCta href={ctaHref}>관련 사이트에서 보기 →</MobileStickyCta>}
    </div>
  );
  ```
  `Card`·`formatLoanValue`·`isDisplayable`·`isPlausibleValue` import 중 안 쓰게 된 것은 지운다(`isDisplayable`은 `rltsite`에서 계속 쓴다).

- [ ] **Step 1: 실패하는 테스트 작성**
  - `tests/lib/loan-detail-glance.test.ts`:
  ```ts
  const glance = LOAN_SECTIONS[0];
  it('보이는 필드만, 단위·50년 초과 필터는 지금과 같게', () => {
    const v = visibleSectionFields({ lnlmt: '40000', irt: '2.15~3.0', irtCtg: '-', maxtotlntrm: '360', maxdfrmtrm: '0, 1', rdptmthd: '원금균등' }, glance);
    expect(v.map((f) => f.key)).toEqual(['lnlmt', 'irt', 'maxdfrmtrm', 'rdptmthd']);   // irtCtg '-' 제외, 360년 implausible 제외
    expect(v.find((f) => f.key === 'irt')!.value).toBe('2.15~3.0%');
  });
  it('splitGlance: 머리 4키 순서, 나머지 원래 순서', () => {
    const f = (key: string) => ({ key, label: key, value: key });
    const { headline, rest } = splitGlance([f('maxdfrmtrm'), f('irt'), f('lnlmt'), f('rdptmthd')]);
    expect(headline.map((x) => x.key)).toEqual(['lnlmt', 'irt']); expect(rest.map((x) => x.key)).toEqual(['maxdfrmtrm', 'rdptmthd']);
  });
  it('머리 키만 있으면 rest는 빈 배열(한눈에 블록 숨김, 계산기는 glance.length>0이라 남음)', () => {
    const { headline, rest } = splitGlance(visibleSectionFields({ lnlmt: '1200', irt: '3.5' }, glance));
    expect(headline).toHaveLength(2); expect(rest).toEqual([]);
  });
  ```
  - `tests/components/finance-detail-ssr.test.ts`. `product`는 필요한 필드만 채운 객체를 `as unknown as LoanProduct`로 넘긴다.
  ```ts
  it('LoanHero: PageHeader 띠 + eyebrow + 기관 줄 + 자금용도 태그 + 핵심 수치, 🏦 없음', () => {
    const h = r(createElement(LoanHero, { product: { finprdnm: '디딤돌대출', ofrinstnm: '한국주택금융공사', instCtg: '공공기관', usageTags: ['주거'] }, headline: [{ key: 'lnlmt', label: '대출한도(만원)', value: '40000' }, { key: 'irt', label: '금리', value: '최초 5년간 1.35 이후 2.3' }] }));
    expect(h).toContain('border-b border-line bg-surface'); expect(h).toContain('주거금융 · 대출상품');
    expect(h).toContain('한국주택금융공사 · 공공기관'); expect(h).toContain('bg-sub-open-bg text-sub-open">주거');
    expect(h).toMatch(/<dt class="text-\[13px\] font-medium text-muted">대출한도\(만원\)<\/dt><dd class="[^"]*break-words[^"]*tabular-nums[^"]*">40000<\/dd>/);
    expect(h).toContain('min-w-0'); expect(h).not.toContain('🏦');
  });
  it('LoanHero: 머리 수치가 없으면 stats 구분선 없음', () => {
    expect(r(createElement(LoanHero, { product: { finprdnm: 'X', ofrinstnm: null, instCtg: null, usageTags: [] }, headline: [] }))).not.toContain('border-t border-fill pt-4');
  });
  it('KeyValueList: 180 라벨 열, dd break-words, 첫 줄 구분선 없음', () => {
    const h = r(createElement(KeyValueList, { items: [{ label: '소득', value: '부부합산 연소득 6천만원 이하' }, { label: '신용', value: 'CB점수 350점 이상' }] }));
    for (const c of ['md:grid-cols-[180px_minmax(0,1fr)]', 'first:border-t-0', 'border-t border-fill', 'min-w-0 break-words']) expect(h).toContain(c);
  });
  it('LoanSidebar: 흰 블록, 바로가기는 lg에서만, 링크 아닌 rltsite는 문구', () => {
    const p = { ofrinstnm: '한국주택금융공사', instCtg: '공공기관', targetTags: ['금융취약계층'] };
    const a = r(createElement(LoanSidebar, { product: p, rltsite: 'https://hf.go.kr' }));
    expect(a).toMatch(/<div class="hidden lg:block">[\s\S]*관련 사이트에서 보기 →/); expect(a).toContain('bg-brand');
    const b = r(createElement(LoanSidebar, { product: p, rltsite: '취급은행 홈페이지' }));
    expect(b).toContain('관련 사이트'); expect(b).toContain('취급은행 홈페이지'); expect(b).not.toContain('<a ');
    for (const bad of ['var(--color-', 'rounded-xl', 'shadow']) expect(a).not.toContain(bad);
    expect(loanCtaHref('취급은행 홈페이지')).toBeNull(); expect(loanCtaHref('www.hf.go.kr')).toBe('https://www.hf.go.kr');
  });
  it('MobileStickyCta: lg 미만 하단 고정, brand 1차 버튼', () => {
    const h = r(createElement(MobileStickyCta, { href: 'https://x.kr' }, '관련 사이트에서 보기 →'));
    for (const c of ['sticky bottom-0', 'lg:hidden', 'bg-brand', 'target="_blank"', 'rel="noopener noreferrer"']) expect(h).toContain(c);
  });
  ```
  `loanCtaHref('www.hf.go.kr')`의 기대값은 `externalHref`의 실제 정규화 결과로 맞춘다. 먼저 `tests/lib/external-href.test.ts`에서 확인한다.
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/lib/loan-detail-glance.test.ts tests/components/finance-detail-ssr.test.ts` → FAIL
- [ ] **Step 3: 구현** — Interfaces대로. `grep -rn "LoanHero\|LoanSidebar" app`으로 사용처가 상세 페이지뿐인지 확인한다.
- [ ] **Step 4: 통과 확인** — Step 2 명령 + `tests/lib/external-href.test.ts tests/lib/seo/json-ld.test.ts` → PASS. `pnpm exec tsc --noEmit` → 0 errors
- [ ] **Step 5: 커밋**
  ```bash
  git add lib/loan/detail.ts 'app/(public)/finance/_components/detail-parts.tsx' 'app/(public)/finance/_components/mobile-sticky-cta.tsx' 'app/(public)/finance/[seq]/_components/loan-hero.tsx' 'app/(public)/finance/[seq]/_components/loan-sidebar.tsx' 'app/(public)/finance/[seq]/page.tsx' tests/lib/loan-detail-glance.test.ts tests/components/finance-detail-ssr.test.ts
  git commit -m "feat(finance): 대출 상세 — 머리 핵심 수치, 키-값 섹션, 280 사이드바, 모바일 하단 바로가기

  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
  ```

### Task 6: 이자 계산기 + 함께 비교·더 살펴보기(대출·전세 공용 부분)

**Files:**
- Modify: `components/ui/interest-calculator.tsx`
- Modify: `app/(public)/finance/[seq]/_components/related-loans.tsx`, `related-loan-card.tsx`, `loan-discovery-section.tsx`, `discovery-property-card.tsx`
- Modify: `app/(public)/jeonse-guarantee/[grntDvcd]/_components/jeonse-discovery-section.tsx`
- Test: `tests/components/interest-calculator-ssr.test.ts`(기존, 문구 단언 그대로 + 클래스 단언 추가), `tests/components/finance-discovery-ssr.test.ts`(신규)

**Interfaces:**
- Consumes: `DetailSection`, `Section`, `Badge`, `SubscriptionBoardItem`·`LifeGroupCards`(변경 없이 그대로 배치).
- `InterestCalculator`(계산·상태·문구·`id="interest-calculator"`·`aria-*` 그대로): 바깥 `Card` → `<DetailSection id="interest-calculator" titleId={`${id}-title`} title={title}>`. 설명 문단은 블록 안 첫 줄 `break-keep text-sm text-ink-sub`다. 클래스 상수는 이렇게 바꾼다. `chipBase` = `min-h-[36px] rounded-chip px-3 py-1.5 text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-not-allowed disabled:opacity-40`, `chipOn` = `bg-brand-soft font-semibold text-brand-strong shadow-[inset_0_0_0_1px_#C3D3F7]`, `chipOff` = `bg-fill text-ink-sub hover:text-ink`, `fieldBox` = `flex min-h-[46px] items-center rounded-field border border-line bg-surface px-4 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand-soft`, `inputCls`는 `text-ink placeholder:text-muted`. 기간 `select`는 `rounded-field border-line bg-surface … focus:border-brand focus:ring-brand-soft`. 결과 상자 `rounded-2xl bg-[var(--color-soft)]` → `rounded-card bg-fill`. 라벨은 `text-ink`, 경고 줄은 `border-danger`, 표 구분선은 `border-line`. `text-xs`(표 머리·보조 줄·`sourceLine`)는 `text-[13px]`, `muted-on-soft`는 `text-ink-sub`로 바꾼다. 나머지 `var(--color-*)`도 같은 이름의 유틸리티로 바꾼다.
- `RelatedLoans` → `<Section titleId="related-loans-h" title="함께 비교할 만한 상품" caption="추천 순서는 임장ON이 공개 태그(목적·대상·지역)로 산정했습니다." className="md:mt-9">`. 본문은 `grid grid-cols-1 gap-2.5 sm:grid-cols-2` 카드 + `<div className="mt-3"><SourceCaption ids={['kinfa-loan']} /></div>`다. 안내 문장은 아래 `p`에서 제목줄 캡션으로 옮기고 문구는 그대로다.
- `RelatedLoanCard`: `<Link className="block h-full"><article className="flex h-full flex-col gap-1 rounded-card border border-line bg-surface p-4 transition hover:border-brand">`. 그 안에 `h3` `min-w-0 break-words text-[15px] font-bold text-ink md:text-base`, `한도 N만원`(있을 때) `text-sm font-semibold tabular-nums text-ink`, `summaryLine` `text-[13px] text-muted`, `금리 …` `text-sm text-ink-sub`, 이유 `Badge tone="neutral"`(시안 회색 태그. 지금 `blue`) `mt-1.5 flex flex-wrap gap-1`. 문구는 그대로다.
- `LoanDiscoverySection` → `<DetailSection titleId="loan-discovery-h" title="임장ON에서 더 살펴보기">`. 그룹 머리는 `mb-2 flex items-center justify-between gap-3`이고, `h3`는 `text-[15px] font-bold text-ink`, 더보기 링크는 `shrink-0 text-sm font-bold text-brand`(문구 `실거래가 더 보기 →`·`전체 청약 →` 그대로)다. 구분선은 `my-5 border-t border-fill`, 빈 청약 문구는 `text-sm text-muted`다. 단지는 `<div>` 안 `DiscoveryPropertyCard` 행들이고, 청약은 지금 그리드 + `SubscriptionBoardItem`, 생활편의는 `LifeGroupCards`, 출처는 `mt-5`다.
- `DiscoveryPropertyCard` 행(`prefetch={false}`·href·조건 그대로): `<Link className="flex flex-col gap-1 border-t border-fill py-3 first:border-t-0 hover:text-brand sm:flex-row sm:items-center sm:justify-between sm:gap-3">`. 왼쪽 `<span className="min-w-0">`에는 `Badge tone="neutral"` 유형 + `<b className="break-words text-[15px] font-bold text-ink">{name}</b>`, 아래 `<span className="block text-[13px] text-muted">{region.fullName} · 거래 {txCount12m}건</span>`이 온다. 오른쪽 `<span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm tabular-nums">`에는 매매·전세·월세마다 `<Badge tone="deal-sale|deal-jeonse|deal-monthly">매매|전세|월세</Badge><b className="text-ink">{값}</b>`이 온다. `truncate`는 뺀다.
- `JeonseDiscoverySection` → `<DetailSection titleId="jeonse-discovery-h" title="임장ON에서 더 살펴보기">`. 그룹 머리·구분선은 위와 같다. `TxTile`은 `h-full rounded-card border border-fill bg-surface px-3.5 py-3`, 라벨 `text-[13px] text-muted`(이모지 유지), 값 `text-base font-extrabold`(+href면 `text-brand`, 아니면 `text-ink`), 보조 `break-words text-[13px] text-muted`(`truncate` 제거)다. `RelatedLoanCard` 그리드는 `gap-2.5`다. `SubscriptionBoardItem`·`LifeGroupCards`는 그대로 둔다.

- [ ] **Step 1: 실패하는 테스트 작성**
  - `interest-calculator-ssr.test.ts`에 `it` 추가(기존 `it`은 손대지 않는다):
  ```ts
  it('B안 표현: DetailSection, 활성 칩 brand-soft(채운 블루 없음), var() 없음', () => {
    const html = render({ variant: 'loan', rate: { kind: 'range', min: 2.1, max: 2.9 }, rateText: '2.1~2.9' });
    expect(html).toMatch(/<section id="interest-calculator" aria-labelledby="[^"]+-title"/);
    expect(html).toMatch(/aria-pressed="true" class="[^"]*bg-brand-soft[^"]*text-brand-strong/);
    for (const bad of ['var(--color-', 'bg-white', 'rounded-xl', 'rounded-2xl', 'text-white', 'text-xs']) expect(html).not.toContain(bad);
    expect(html).toContain('rounded-field border border-line');
  });
  ```
  여기서 `render`는 그 파일의 기존 헬퍼 이름에 맞춘다. 기존 헬퍼가 없으면 기존 `it`들이 쓰는 렌더 호출을 따른다.
  - `finance-discovery-ssr.test.ts`:
  ```ts
  it('RelatedLoans: 제목줄 캡션으로 안내 문장, 카드 rounded-card·neutral 이유 태그, 비면 null', () => {
    const items = [{ seq: 7, finprdnm: '보금자리론', lnlmt: 42000, irt: '3.95~4.25', summaryLine: '주거·전월세 · 금융취약·채무조정 대상', reasons: [{ label: '같은 목적' }] }];
    const h = r(createElement(RelatedLoans, { items }));
    expect(h).toMatch(/<h2 id="related-loans-h"[^>]*>함께 비교할 만한 상품<\/h2><p class="text-sm text-muted">추천 순서는 임장ON이/);
    expect(h).toContain('rounded-card border border-line bg-surface'); expect(h).toContain('bg-fill text-ink-sub">같은 목적');
    expect(h).toContain('한도 42,000만원'); expect(h).toContain('href="/finance/7"');
    expect(r(createElement(RelatedLoans, { items: [] }))).toBe('');
  });
  it('DiscoveryPropertyCard: 행, deal 태그, 이름 줄바꿈', () => {
    const h = r(createElement(DiscoveryPropertyCard, { property: { id: 1n, propertyType: 'APARTMENT', name: '더샵부평센트럴시티', region: { fullName: '인천광역시 부평구' }, txCount12m: 3103, saleCount12m: 1, saleAvgPrice12m: 51900, jeonseCount12m: 1, jeonseAvgDeposit12m: 32400, wolseCount12m: 0, wolseAvgDeposit12m: null, wolseAvgRent12m: null } }));
    expect(h).toContain('border-t border-fill'); expect(h).toContain('인천광역시 부평구 · 거래 3103건');
    expect(h).toContain('bg-deal-sale-bg text-deal-sale">매매'); expect(h).toContain('bg-deal-jeonse-bg text-deal-jeonse">전세');
    expect(h).not.toContain('>월세<'); for (const bad of ['truncate', 'var(--color-', 'rounded-xl']) expect(h).not.toContain(bad);
  });
  it('JeonseDiscoverySection: DetailSection, 타일 rounded-card, 생활편의·출처는 항상', () => {
    const h = r(createElement(JeonseDiscoverySection, { briefing: null, weeklySubscriptions: [], relatedLoans: [] }));
    expect(h).toContain('id="jeonse-discovery-h"'); expect(h).toContain('생활편의 둘러보기');
    expect(h).not.toContain('rounded-card bg-[var(--color-soft)]');
  });
  ```
  `DiscoveryProperty` 필드 이름은 `lib/loan/discovery.ts`의 타입에 맞춘다. 타입이 더 많은 필드를 요구하면 `as unknown as DiscoveryProperty`로 넘긴다.
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/interest-calculator-ssr.test.ts tests/components/finance-discovery-ssr.test.ts` → FAIL
- [ ] **Step 3: 구현** — Interfaces대로. 먼저 `grep -rn "InterestCalculator\|RelatedLoanCard\|DiscoveryPropertyCard" app components`로 사용처가 T7 상세 두 개뿐인지 확인한다. 다른 곳이 나오면 멈추고 컨트롤러에게 알린다.
- [ ] **Step 4: 통과 확인** — Step 2 명령 + `tests/components/finance-detail-ssr.test.ts tests/components/subscription-board-item-ssr.test.ts` → PASS
- [ ] **Step 5: 커밋**
  ```bash
  git add components/ui/interest-calculator.tsx 'app/(public)/finance/[seq]/_components/related-loans.tsx' 'app/(public)/finance/[seq]/_components/related-loan-card.tsx' 'app/(public)/finance/[seq]/_components/loan-discovery-section.tsx' 'app/(public)/finance/[seq]/_components/discovery-property-card.tsx' 'app/(public)/jeonse-guarantee/[grntDvcd]/_components/jeonse-discovery-section.tsx' tests/components/interest-calculator-ssr.test.ts tests/components/finance-discovery-ssr.test.ts
  git commit -m "feat(finance): 이자 계산기·함께 비교·더 살펴보기 B안(계산 불변)

  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
  ```

### Task 7: 전세보증 상세(`/jeonse-guarantee/[grntDvcd]`) + 금융 e2e

**Files:**
- Create: `app/(public)/jeonse-guarantee/[grntDvcd]/_components/jeonse-hero.tsx`
- Create: `app/(public)/jeonse-guarantee/[grntDvcd]/_components/jeonse-sidebar.tsx`
- Modify: `app/(public)/jeonse-guarantee/[grntDvcd]/page.tsx`
- Test: `tests/components/jeonse-detail-ssr.test.ts`(신규), `tests/e2e/finance-layout.spec.ts`(신규)

**Interfaces:**
- Consumes: `PageHeader`, `ListBreadcrumb`, `KeyFigures`·`KeyValueList`·`MobileStickyCta`(Task 5), `DetailSection`, `Block`, `Badge`, `prodKindLabel`·`reqTargetLabel`·`formatWon`·`formatAsOf`(`lib/jeonse/labels`).
- Produces:
  ```ts
  export function JeonseHero(p: { product: JeonseGuaranteeProduct }): JSX.Element
  export function JeonseSidebar(p: { banks: string[]; contact: string | null; guidUrl: string | null; updatedAt: Date }): JSX.Element
  ```
- `JeonseHero` → `PageHeader`: breadcrumb `ListBreadcrumb [{홈,/},{맞춤 전세보증 찾기,/jeonse-guarantee},{rcmdProdNm}]`, title `rcmdProdNm`, description = 종류·대상 태그(`Badge tone="neutral"`, 조건은 지금 그대로: `kind &&`, `target && target !== '전체'`). 둘 다 없으면 description은 `undefined`다. stats는 `<KeyFigures items={[{ label: '상품 최대한도', value: … }, { label: '임차보증금 대비 한도비율', value: … }, { label: '예상 보증료율', value: … }]} />`이고, 값 식과 `'—'` 폴백은 지금 `Metric` 3개 그대로다. 그래서 본문의 `한눈에` 카드는 없어진다(문서 끝 결정 목록).
- `JeonseSidebar`: `<Block standalone className="md:mt-0 md:p-5">` 하나에 `h2` `취급 · 문의`(`text-[15px] font-bold text-ink`)를 둔다. `취급 은행` 라벨은 `text-[13px] font-semibold text-muted`이고, 은행은 `Badge tone="neutral"`, 문의처는 `text-sm text-ink`(라벨 `font-semibold text-muted`)다. HF 링크는 `hidden lg:block mt-4 rounded-field bg-brand px-4 py-3 text-center text-sm font-bold text-white hover:bg-brand-strong`(문구 `HF에서 신청·자세히 보기 ↗`)이고, 면책은 `mt-3 rounded-field bg-fill-subtle px-3.5 py-3 text-[13px] leading-relaxed text-muted`(문구·`strong`·`formatAsOf` 그대로)다. 감싸는 `aside` 안에서 `lg:sticky lg:top-24`를 붙이지 **않는다**(지금도 sticky 아님).
- 페이지(조회·`generateMetadata`·JSON-LD·FAQ 조립·`relatedLoans`·`weeklySubscriptions` 그대로):
  ```tsx
  <div>
    <JsonLd …그대로 />
    <JeonseHero product={product} />
    <div className="mx-auto max-w-[1180px] pb-16 md:px-6 md:pt-7">
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-5">
        <main className="flex min-w-0 flex-col">
          {targets.length > 0 && <DetailSection titleId="jg-targets-h" title="신청 대상" bodyClassName="md:px-6 md:py-1"><ul>{li: flex gap-2 border-t border-fill py-3 text-[15px] text-ink first:border-t-0, • 는 aria-hidden text-brand 그대로}</ul></DetailSection>}
          {(grntPrmeCont || intSprtCont) && <DetailSection titleId="jg-pref-h" title="우대 · 이자지원" bodyClassName="md:px-6 md:py-1"><KeyValueList items={[…'우대 내용'·'이자 지원' 조건대로]} /></DetailSection>}
          <InterestCalculator variant="jeonse" rate={{ kind: 'manual' }} />
          {regions.length > 0 && <DetailSection titleId="jg-regions-h" title="지역별 최대 임차보증금" bodyClassName="md:px-6 md:py-1"><ul className="grid grid-cols-1 gap-x-10 lg:grid-cols-2">{li: flex items-center justify-between border-t border-fill py-3 text-sm first:border-t-0 lg:[&:nth-child(2)]:border-t-0; 값 font-bold text-ink tabular-nums}</ul></DetailSection>}
          <div className="mt-2.5 px-4 md:mt-4 md:px-0"><SourceCaption ids={['hf-jeonse-guarantee']} /></div>
        </main>
        <aside className="min-w-0"><JeonseSidebar banks={banks} contact={[qscNm, qscTlno].filter(Boolean).join(' · ') || null} guidUrl={product.guidUrl} updatedAt={product.updatedAt} /></aside>
      </div>
      <div className="lg:w-[calc(100%_-_300px)]">
        <JeonseDiscoverySection … /><BoardBriefingSection heading="임장ON 브리핑" className="mt-10" />
        <RelatedGuides pageKey="jeonse-guarantee" variant="section" />{jeonseFaq && <Faq items={jeonseFaq} variant="block" />}
      </div>
    </div>
    {product.guidUrl && <MobileStickyCta href={product.guidUrl}>HF에서 신청·자세히 보기 ↗</MobileStickyCta>}
  </div>
  ```
  안 쓰게 된 `Card`·`Link`·로컬 `Badge`/`Metric`·`formatWon`(hero로 이동)·`reqTargetLabel`/`prodKindLabel` import는 지운다. 지금 섹션 순서(신청 대상 → 우대 → 계산기 → 지역별 → 출처, 사이드바, 아래 열)는 그대로다.
- e2e `tests/e2e/finance-layout.spec.ts`(PR5 `facility-list.spec.ts` 패턴. 시드는 `seed:e2e`의 대출 25건(`seq` 900001~, `rawJson {}`)이고 전세 상품은 0건이다):
  ```ts
  for (const path of ['/finance', '/finance/900001', '/jeonse-guarantee']) {
    test(`모바일 390: ${path} 가로 넘침 없음`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 }); await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      expect(await page.evaluate(() => document.scrollingElement!.scrollWidth)).toBe(390);
    });
  }
  test('데스크톱: 금융 형제 탭 활성, 사이드바 필터 h3', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 }); await page.goto('/jeonse-guarantee');
    await expect(page.getByTestId('finance-tabs').getByText('전세보증', { exact: true })).toHaveAttribute('aria-current', 'page');
    await page.goto('/finance'); await expect(page.getByRole('heading', { level: 3, name: '자금용도' })).toBeVisible();
  });
  test('모바일: 시트 검색은 즉시 적용 + page 리셋, 조회는 닫기', async ({ page }) => {
    test.slow(); await page.setViewportSize({ width: 390, height: 844 }); await page.goto('/finance?page=2');
    const cards = page.locator('a[href^="/finance/9000"]'); await expect(cards).toHaveCount(5);
    await page.getByRole('button', { name: /필터/ }).click();
    await page.getByRole('dialog').getByPlaceholder('상품명 검색').fill('상품 01');
    await page.getByRole('button', { name: '조회' }).click();
    await expect(page.getByRole('dialog')).toBeHidden(); await expect(page).not.toHaveURL(/[?&]page=/);
    await expect(cards).toHaveCount(1);
  });
  ```
  하이드레이션 지연으로 `?page=2` 복원이 늦을 수 있다. 그래서 `toHaveCount(5)`는 기본 타임아웃 안에서 재시도로 기다린다(`finance-pagination.spec.ts`와 같은 이유).

- [ ] **Step 1: 실패하는 테스트 작성** — `jeonse-detail-ssr.test.ts`:
  ```ts
  const P = { grntDvcd: 'A1', rcmdProdNm: '청년전용 버팀목전세자금보증', rcmdGrntProdDvcd: …, grntReqTrgtDvcd: …, maxLoanLmtAmt: 200_000_000, rentGrntMaxLoanLmtRate: 80, exptGrfeRateCont: '연 0.02~0.04%' } as unknown as JeonseGuaranteeProduct;
  it('JeonseHero: 빵부스러기 3단·h1·neutral 태그·핵심 수치 3칸(— 폴백)', () => {
    const h = r(createElement(JeonseHero, { product: P }));
    expect(h).toContain('<a href="/jeonse-guarantee">맞춤 전세보증 찾기</a>'); expect(h).toContain('청년전용 버팀목전세자금보증</h1>');
    for (const l of ['상품 최대한도', '임차보증금 대비 한도비율', '예상 보증료율']) expect(h).toContain(`>${l}</dt>`);
    expect(h).toContain('>80%</dd>');
    expect(r(createElement(JeonseHero, { product: { ...P, exptGrfeRateCont: null } }))).toContain('>—</dd>');
  });
  it('JeonseSidebar: 흰 블록, 은행 neutral, HF 링크 lg만, 면책 13px fill-subtle', () => {
    const h = r(createElement(JeonseSidebar, { banks: ['우리은행', '국민은행'], contact: 'HF 1688-8114', guidUrl: 'https://hf.go.kr/x', updatedAt: new Date('2026-12-02T00:00:00Z') }));
    expect(h).toContain('bg-fill text-ink-sub">우리은행'); expect(h).toMatch(/class="hidden lg:block[^"]*bg-brand[^"]*"[^>]*>HF에서 신청·자세히 보기 ↗/);
    expect(h).toContain('rounded-field bg-fill-subtle'); expect(h).toContain('실제와 다를 수 있습니다'); expect(h).toContain('2026.12.02');
    for (const bad of ['var(--color-', 'text-[12px]', 'rounded-xl']) expect(h).not.toContain(bad);
    expect(r(createElement(JeonseSidebar, { banks: [], contact: null, guidUrl: null, updatedAt: new Date('2026-12-02T00:00:00Z') }))).not.toContain('<a ');
  });
  ```
  `rcmdGrntProdDvcd`·`grntReqTrgtDvcd`에는 `lib/jeonse/labels.ts`에서 라벨이 나오는 실제 코드값을 넣고, 그 라벨 두 개가 `bg-fill text-ink-sub`로 렌더되는지 단언을 하나 더한다. 기준일 문자열은 `formatAsOf`의 실제 형식에 맞춘다.
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/jeonse-detail-ssr.test.ts` → FAIL
- [ ] **Step 3: 구현** — Interfaces대로 hero·sidebar·page를 만들고, e2e 파일을 추가한다.
- [ ] **Step 4: 통과 확인** — Step 2 명령 → PASS. `pnpm seed:e2e && pnpm exec playwright test tests/e2e/finance-layout.spec.ts tests/e2e/finance-pagination.spec.ts` → 두 프로젝트 모두 PASS
- [ ] **Step 5: 커밋**
  ```bash
  git add 'app/(public)/jeonse-guarantee/[grntDvcd]/_components/jeonse-hero.tsx' 'app/(public)/jeonse-guarantee/[grntDvcd]/_components/jeonse-sidebar.tsx' 'app/(public)/jeonse-guarantee/[grntDvcd]/page.tsx' tests/components/jeonse-detail-ssr.test.ts tests/e2e/finance-layout.spec.ts
  git commit -m "feat(jeonse-guarantee): 전세보증 상세 B안 + 금융 390·시트 e2e

  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
  ```

### Task 8: 전체 검증(스펙 §6)

**Files:** 코드 변경은 없다. 실패하면 원인 태스크로 돌아가 고친다.

- [ ] **Step 1: 정적 검사** — `pnpm lint && pnpm exec tsc --noEmit` → 0 errors. `grep -rn "var(--color-\|rounded-xl\|bg-white\|text-\[1[12]px\]" 'app/(public)/finance' 'app/(public)/jeonse-guarantee' 'app/(public)/_components/finance-tabs.tsx' components/ui/interest-calculator.tsx` → 0건.
- [ ] **Step 2: 유닛·통합** — `pnpm test` → 전부 PASS. briefing 병렬 집계 flake(기존부터 남아 있음)는 단독으로 다시 돌려 구분한다.
- [ ] **Step 3: 빌드** — `pnpm build` → 성공. ci.yml에 build가 없어 여기서만 잡힌다. 클라이언트 `LoanExplorer`·`JeonseFinder`가 서버 전용 모듈을 끌어오지 않는지, 서버 `CategoryFaq`를 `children`으로 넘기는 경계가 통과하는지가 여기서 드러난다.
- [ ] **Step 4: e2e** — `pnpm seed:e2e && pnpm test:e2e:local` → 전부 PASS. `finance-pagination`, `finance-layout`, `mobile-nav`·`life-menu`(금융 메뉴 링크)를 특히 본다. 실패하면 셀렉터를 역할·텍스트 기준으로 고친다. 문구는 바꾸지 않는다.
- [ ] **Step 5: 실데이터 스크린샷** — 운영 DB 읽기 전용 터널로 로컬 dev를 띄운다. 절차는 메모리 `feedback_readonly_tunnel_qa`를 따른다. env 파일은 `.env.qa.local`이고, 시작 전에 UPDATE가 25006으로 막히는지 확인한다. 이어서 다음 순서로 진행한다.
  - 먼저 읽기 전용 세션에서 `SELECT DISTINCT unnest("usageTags") AS t, count(*) FROM "LoanProduct" GROUP BY 1 ORDER BY 2 DESC;`를 돌린다(테이블·컬럼 이름은 `prisma/schema.prisma`의 `LoanProduct` 매핑을 확인해 맞춘다). 각 값의 `usageTagTone` 결과를 PR 본문 표로 적고, `neutral`로 빠지는 값을 따로 표시한다. 주거·생계·운영·창업·학자금·저금리전환 계열인데 회색이 되는 값이 있으면 Task 1 매핑 표와 테스트에 그 값을 추가한다.
  - Playwright MCP로 다음을 **1280·1024·768·390**에서 전체 페이지로 찍는다: `/finance`, `/finance/{디딤돌대출 seq}`(운영 DB에서 `finprdnm = '디딤돌대출'`로 조회), 만기일시상환 상품 하나(계산기가 보이는 상품, `loanCalculatorConfig`가 null이 아닌 것), 이름이 가장 긴 상품 하나, `/jeonse-guarantee`, `/jeonse-guarantee/{grntDvcd 하나}`. `/finance` 1280과 디딤돌대출 1280·390은 시안 세 파일과 나란히 비교한다.
  - 확인 항목:
    - (a) 390에서 모든 페이지가 `document.scrollingElement.scrollWidth === 390`이다. 긴 상품명·금리 원문·자격요건 문단이 줄바꿈되고, 형제 탭이 띠 안에 있다.
    - (b) 768·1024에서 목록 행의 한도 칸이 오른쪽에 붙고 이름이 줄바꿈된다. 상세는 1024부터 280 사이드바, 768은 한 열이며 사이드바가 본문 아래다.
    - (c) 1280×800에서 대출 필터 블록이 화면보다 길면 블록 안에서 스크롤된다. FAQ까지 내려도 사이드바가 겹치지 않는다.
    - (d) 자금용도 태그가 6색 + 회색으로 칠해지고, 같은 상품의 목록 행 태그와 상세 머리 태그 색이 같다.
    - (e) 칩(자금용도·기관·대상)·지역·검색·정렬을 바꾸면 URL과 결과가 지금과 같게 바뀌고 1페이지로 돌아간다. 2페이지 이동 시 목록 위로 스크롤·포커스된다. 모바일 시트에서도 같으며 `조회`는 닫기만 한다.
    - (f) 전세: 시도·시군구·보증금·대상을 넣으면 `신청 가능 N개 · 보증금 한도 초과 M개`와 행 상태 배지(초록 `신청 가능`, 황색 `지역 한도 초과`)가 나오고, 정렬이 지금과 같다.
    - (g) 상세 머리 핵심 수치가 `한눈에` 블록에서 빠지고, 나머지 필드만 블록에 남는다. 계산기는 그 아래 그대로 동작한다(금액 1억, 최고금리 → 월 이자가 배포본과 같은 값).
    - (h) 390 상세 하단 바로가기 바가 스크롤 내내 보이고, 푸터 위에서 멈추며, FAQ 마지막 항목을 가리지 않는다. 1024 이상에서는 바가 없고 사이드바 버튼만 있다.
    - (i) 다른 템플릿이 바뀌지 않았는지 본다. 홈 주간 청약판(`SubscriptionBoardItem`), 가이드 상세 CTA(`LifeGroupCards`), `/medical/hospital` 형제 탭을 1280에서 한 장씩 확인한다.
  - 키보드: 형제 탭, 필터 칩(`aria-pressed`), 전세 `대상` 칩, 셀렉트, 행 링크, 페이지 번호, 계산기 칩, 하단 바로가기를 Tab으로 이동한다. 포커스 링이 보이는지 확인한다.
  - 끝나면 터널과 dev 서버를 끄고 `.env.qa.local`을 지운다.
- [ ] **Step 6: 대비** — Playwright `getComputedStyle`로 실제 색을 읽고 대비를 계산한다. 대상은 형제 탭 비활성(`muted`/`surface`)과 활성(`brand`/`surface`), 칩 비활성(`ink-sub`/`fill`)·개수(`muted`/`fill`)·활성(`brand-strong`/`brand-soft`), 행 메타(`muted`/`surface`, 호버 `muted`/`fill-subtle`), 자금용도 6쌍 + neutral(`ink-sub`/`fill`), deal 3쌍, 전세 상태(`sub-start`·`sub-d1`), 핵심 수치 라벨(`muted`/`surface`), 1차 버튼(`white`/`brand`), 면책 상자(`muted`/`fill-subtle`), 계산기 결과 상자(`ink-sub`/`fill`)다. 4.5 이상인지 PR 본문에 적는다. §2.1 표에 있는 쌍은 표 값을 인용한다.
- [ ] **Step 7: 결과 보고** — 스크린샷(시안 대조 포함), 태그 매핑 표, 위 체크 결과를 사용자에게 보고하고 승인을 기다린다. PR base는 컨트롤러가 정한 스택 머리다. 머지는 곧 배포이므로 앞 PR 머지·rebase와 사용자 승인 전에는 머지하지 않는다.

---

## 시안과 다른 문구(운영 유지) — 컨트롤러 결정용

| # | 위치 | 시안 | 운영(유지) |
|---|---|---|---|
| 1 | 목록 정렬 | 칩 `한도 높은순`·`한도 낮은순` | `select aria-label="정렬"`: `정렬`·`한도 높은순`·`한도 낮은순` |
| 2 | 목록 지역 필터 | 칩 `전체`·`전국 125`·…·`+ 13개 지역` | `select aria-label="지역"`: `전체`·`서울 (19)` … |
| 3 | 목록 행 한도 | 캡션 `한도` + `700만원`, 없으면 `—` | 같은 단어(`한도`·`N만원`)를 두 줄로 나눠 씀. 한도 없으면 칸 없음 |
| 4 | 목록 행 대상·운영기간 | 한 줄 `대상 … · 운영기간 상시` | 두 줄 `대상 …`(대상 굵게, 2개 + ` 외`) / `운영기간 · 상시` |
| 5 | 목록 페이지 줄 | `318건 중 1–20 표시중 · 출처: 서민금융진흥원` + `이전 1 2 3 다음 마지막 16` 한 줄 | 공용 `Pagination`(위치 캡션·처음·±10·이전·다음) + 그 아래 줄 `SourceCaption` |
| 6 | 목록 FAQ | 질문 3개(시안 문구) | `resolveFaq('finance')`·`('jeonse-guarantee')` 운영 문항 |
| 7 | 상세 핵심 수치 라벨·값 | `대출한도` `40,000만원` | `대출한도(만원)` + 원천 값 그대로(`formatLoanValue`, 예 `40000`) |
| 8 | 상세 빵부스러기 | 데스크톱 `홈 › 대출상품 › 디딤돌대출` | 대출 상세는 지금 화면 빵부스러기가 없음 → 넣지 않음(JSON-LD만). 전세 상세는 지금 있는 3단 유지 |
| 9 | 상세 모바일 항목 | `연령 · 신용`, `거주지역 · 가구수`, `기타참고 · 취급은행`(은행명 축약), 중도상환수수료 축약 | 필드별 한 줄, 원천 문장 그대로 |
| 10 | 출처·면책 위치·문장 | `신청` 블록 안, 모바일은 면책 축약 | `신청` 다음 별도 줄(SourceCaption + 전체 면책 문장) |
| 11 | 함께 비교 카드 | `한도 … · 금리 …` 한 줄, 캡션 `주거·전월세 · … 대상` | `한도 N만원` / `summaryLine` / `금리 …` / 이유 태그. 모바일도 카드(시안은 행) |
| 12 | 더 살펴보기 | `전국 실거래가`, `실거래가 더 보기 ›`, 생활편의 태그 `교육시설 ›` | `{regionScope.label} 실거래가`, `실거래가 더 보기 →`, `LifeGroupCards` 카드 4개(공용이라 미변경) |
| 13 | 더 살펴보기 청약 | 행(`D-1 경북도청 …` + 지역 오른쪽) | 공용 `SubscriptionBoardItem` 카드 2열(홈과 공용이라 미변경) |
| 14 | 링크 화살표 | `›` | `→`(`전체 보기 →`, `관련 사이트에서 보기 →`) |
| 15 | 상세 FAQ(모바일) | 상품명 뺀 짧은 질문 | `buildLoanFaq` 운영 문항 |

표현만 바뀌고 문구는 그대로인 항목: 건수는 파란 숫자에서 굵은 ink 숫자로 바뀐다. 데이터 기준일·면책 줄은 12px에서 13px로 올라 fill-subtle 상자에 담긴다. 칩 개수는 `opacity-70`에서 muted로 바뀐다(대비 보정). 추천 안내 문장은 카드 아래에서 제목줄 캡션으로 옮긴다. 이유 태그는 blue에서 neutral로, 전세 상태 배지는 `green-50/700`·`amber-50/700`에서 `sub-start`·`sub-d1`로 바뀐다. 계산기 활성 칩은 채운 블루에서 brand-soft로 바뀐다. 단지 카드는 행으로 바뀌며 `거래 N건`이 지역 뒤로 간다. 전세 결과 지표 3칸은 회색 타일에서 라벨/값 줄로 바뀐다.

시안에서 들여오지 않거나 바꿔 들여오는 비문구 결정(컨트롤러 확인 권장, 구현은 진행):
- **핵심 수치를 머리로 이동:** 대출 상세는 `한눈에` 앞 4필드를 머리 `stats`로 옮기고 블록에는 나머지만 남긴다(시안대로). 나머지가 없으면 블록을 숨기되 계산기는 남긴다. 전세 상세는 `한눈에` 3칸이 전부 머리로 가서 본문 `한눈에` 카드가 없어진다. 숫자는 같지만 "한눈에" 제목이 사라지므로 확인이 필요하다. 대안은 머리 수치 없이 `한눈에`를 키-값 블록으로 남기는 것이다.
- **모바일 필터 = 즉시 적용 시트:** 목록 모바일은 PR3/PR5처럼 `필터` 버튼 + 시트다. 다만 금융 필터는 지금 즉시 적용이라 pending/`조회` 적용 방식으로 바꾸지 않고, 시트 `조회`는 닫기만 한다. 대안은 시트 없이 필터 블록을 결과 위 꽉 찬 띠로 두는 것이다(지금 동작에 더 가깝지만 결과가 화면 아래로 밀린다).
- **모바일 하단 고정 바로가기:** 시안 모바일대로 `관련 사이트에서 보기 →`·`HF에서 신청·자세히 보기 ↗`를 lg 미만에서 하단 고정 바로 옮기고, 사이드바 버튼은 lg부터만 보인다. 같은 링크의 위치 이동이라 새 기능은 아니지만 화면 아래를 약 70px 가린다.
- **폭:** 목록 사이드바 260(시안 280, PR3/PR5와 통일), 상세 사이드바 280(시안·PR4와 같음), h1은 `PageHeader` 25/32(시안 30/34).
- **전세 `대상` 버튼 → `Chip`:** 모양을 칩 규칙에 맞추면서 `aria-pressed`가 새로 붙는다(접근성 개선, 동작 같음).
- **🏦 타일 삭제:** 시안에 없는 aria-hidden 장식이라 뺀다. 전세 디스커버리 타일 라벨 이모지는 PR11 몫이다.
- **출처 없는 수치 없음 확인:** 머리로 옮긴 핵심 수치의 출처는 본문 `SourceCaption ids={['kinfa-loan']}`·`['hf-jeonse-guarantee']`가 계속 담당한다(위치 그대로).
