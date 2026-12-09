# 디자인 B안 PR7 — 청약(`/subscription`·`/subscription/[id]`, T6) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 청약 목록과 청약 상세를 B안 T6 시안의 레이아웃으로 바꾼다. 목록은 전폭 흰 머리 띠, 260px 필터 블록, 상태 색 범례, 건수 줄 오른쪽 정렬 칩, 한 블록 안의 공고 행(xl부터 접수기간·금액·공급 3열)이 된다. 상세는 `PageHeader` 띠(상태·유형 배지, 공고 배지, 핵심 수치 4칸) + "블록 밖 제목줄 + 흰 블록" 섹션 + 280px 사이드바 블록이 된다. 상태 배지 색은 스펙 §2.1 청약 상태 팔레트로 통일한다. 문구, 섹션, 섹션 순서, 필터 항목·URL 파라미터, 정렬·페이지 동작, 데이터 조회, 계산, 조건부 노출, 앵커 id, `metadata`/`revalidate`/JSON-LD/`notFound`는 그대로 둔다.

**Architecture:** 상태 → 배지 톤 매핑을 `lib/subscription.ts`의 `subscriptionStatusTone(st: DerivedStatus)` 하나로 모은다. 목록 카드·상세 히어로·아파트 상세 "이 지역 청약"이 이것을 쓰고, 홈 보드(`boardBadgeTone`, 입력이 `BoardTone`+문구라 별개)와 비공개 게시판(`board-detail-cta.tsx`의 `STATUS_TONE`)은 그대로 둔다. 목록은 PR3 `/list` 셸 패턴(사이드바 `showSort={false}` + 데스크톱 정렬 칩)을 따르되, 데이터 조회가 `SubscriptionList`(async 서버 컴포넌트) 안에 있으므로 PR5 `FacilityListLayout`은 쓰지 않고 같은 클래스 값으로 페이지에 직접 그린다. 상세는 PR4 셸(`DetailSection`, `PageHeader` `stats`, 공용 컴포넌트 `variant="section"`, `Faq variant="block"`)을 그대로 쓴다. 공용 `NearbyApartments`만 아직 `variant`가 없어 opt-in `variant="section"`을 더한다(T5 상세 7곳은 기본값 그대로).

**Tech Stack:** Next.js 15 App Router, React 19, Tailwind v4 `@theme` 유틸리티, `cn`(clsx + tailwind-merge **v2**), lucide-react, vitest `renderToStaticMarkup` SSR 테스트(node 환경, `globalThis.React` shim + `createElement`, testing-library 없음, 클라이언트 훅은 `vi.mock('next/navigation')`), Playwright e2e.

**Spec:** `docs/superpowers/specs/2026-12-08-design-system-b-rollout.md` (§1 범위, §2.1 청약 상태 팔레트·"색만으로 구분하지 않고 항상 라벨"·"목록 상단에 상태 색 범례", §3 `PageHeader`·`Section`·`Block`/`Row`·`Chip`·`Badge`·"진행 단계", §4 T6 행, §5 PR5–PR10, §6 검증)

**시안(레이아웃 기준):** `/private/tmp/claude-501/-Users-jiyeonjeong-project-imjang-on/81c23a34-d97f-409c-ba63-e6a7c718bf67/scratchpad/canvas/project/`의 `B-T6-Subscription-List-Desktop.dc.html`(1280)·`B-T6-Subscription-List-Mobile.dc.html`(390)·`B-T6-Subscription-Detail-Desktop.dc.html`·`B-T6-Subscription-Detail-Mobile.dc.html`(송도 대광로제비앙 모아엘가). 구현자는 태스크마다 해당 마크업을 열어 간격과 크기를 맞춘다. 시안 캡션색 `#6b7684`/`#646f7c`는 `text-muted`, 칩 글자 `#333d4b`는 PR1 `Chip` 그대로. **시안 문구가 운영과 다르면 운영 문구를 유지한다.** 차이는 문서 끝 표에 있다.

**Branch:** 구현 시점의 최신 스택 머리(지금은 `feat/design-b-facility-list`, PR5)에서 `feat/design-b-subscription`을 만든다. PR base는 그 스택 머리이고, 앞 PR이 머지되면 main으로 rebase한다.

## Global Constraints

- 범위는 레이아웃과 표현만이다(스펙 §1). 문구, 섹션, **섹션 순서**, 필터 항목·옵션·URL 파라미터(`category`·`sido`·`status`·`sort`·`page`)·`page` 삭제·`router.push` 경로, 시트의 초기화/조회 동작, `Pagination` 동작, 데이터 조회와 `.catch` 폴백, 계산식, 조건부 렌더(`return null` 가드), 앵커 id(`schedule`·`units`·`special-supply`·`results`·`map`·`apt`·`subway`·`poi`), JSON-LD, `metadata`/`generateMetadata`, `revalidate`(목록 300, 상세 21_600), `generateStaticParams`, `notFound`는 바꾸지 않는다. 기존 테스트의 문구 단언도 수정하지 않는다. 깨지면 구현이 틀린 것이다.
- **e2e가 기대는 구조는 지킨다.** 목록 h1 `청약 목록`(heading role, `subscription-nav.spec`). 상세 `#results` 안 heading `청약 결과`, h3 `/당첨 가점/`, 셀 `84.97㎡ A`·`생애최초`, 문구 `1,692.33대 1`·`/최종 결과는 청약홈에서 확인하세요/`, FAQ 질문 클릭 펼침(`subscription-results.spec`). 목록 행은 `<a><article>…</article></a>`.
- 새 컨트롤을 만들지 않는다. 시안 모바일의 sticky 상태 칩 줄, `마감임박순 ▾` 드롭다운, 상세 모바일 하단 고정 `공고문 원문 보기` 버튼, 상세 일정의 "· 오늘" 진행 표시는 넣지 않는다. 정렬 칩은 지금 필터 안에 있는 같은 두 옵션을 데스크톱에서 건수 줄로 옮기는 것이다(PR3 `/list`의 `ListSortChips` 선례, 모바일 시트에는 그대로 남음).
- 청약 상태 배지는 `subscriptionStatusTone(st)`로만 톤을 고른다: CLOSED→`sub-closed`, UPCOMING→`sub-upcoming`, OPEN dday 0→`sub-today`, dday 1→`sub-d1`, 그 밖→`sub-open`. 라벨(`STATUS_LABEL` + `ddayLabel`)은 지금처럼 항상 함께 쓴다. 검정·`bg-ink` 배지 금지. 유형(카테고리) 배지는 `neutral`(시안 회색 태그).
- 색은 PR1 유틸리티만 쓴다(`bg`·`surface`·`fill`·`fill-subtle`·`line`·`ink`·`ink-sub`·`muted`·`brand`·`brand-strong`·`brand-soft`·`sub-*`). 수정하는 줄에서는 `var(--color-*)`, `bg-white`, `rounded-xl`·`rounded-2xl`·`rounded-[14px]`를 유틸리티로 바꾼다. 하드코딩 hex 예외는 `#C3D3F7`(활성 칩 안쪽 테두리, PR1 `Chip` 내부) 하나다. 예외로 `subscription-results-section.tsx`의 미달 강조 `text-orange-800`은 유지한다(토큰 중 의미가 맞는 것이 없고 흰 바탕 7.3:1, PR12 하드코딩 정리 대상). 테스트가 `var()`를 걷어낼 필요가 없게, 바꾼 파일의 렌더 결과에 `var(--color-`가 없어야 한다(`MainSourceBlock`·`NearbySubway` 등 이미 section variant인 공용 컴포넌트 내부 값은 대상 아님).
- **twMerge v2 함정:** `cn`은 커스텀 radius 이름(`rounded-card`·`rounded-section`)을 병합하지 못한다. 호출자가 `bg-*`를 넘기면 톤이 있는 `Badge`/`Chip`의 bg가 지워진다. 그래서 `Badge`에는 `className`으로 bg·radius를 넘기지 않는다(지금 넘기는 `whitespace-nowrap`·`mb-1`은 괜찮다). 정렬 칩의 비활성 `bg-surface ring-1 ring-inset ring-line`은 PR3와 같이 **비활성일 때만** 넘긴다.
- 활성 표시는 검정 면을 쓰지 않는다. 칩 활성 = PR1 `Chip`(brand-soft + brand-strong + 안쪽 `#C3D3F7`). 표면(블록·행)에는 그림자 없이 1px `border-line`(바깥)과 `border-fill`(블록 안 구분선). 그림자는 `BottomSheet`의 `shadow-overlay`뿐이다.
- radius: 블록 `md:rounded-section`(20), 상자(공고 배지 묶음 아님, 안내 상자·TOP 단지 카드) `rounded-card`(14), 입력·셀렉트·버튼 `rounded-field`(10), 칩·필터 버튼 `rounded-chip`(8), 태그 `rounded-tag`(6, `Badge` 기본). 일정 점은 `rounded-full` 유지.
- 반응형: 목록 사이드바는 md(768)부터 260px, 행의 3열 수치는 **xl(1280)부터**다(768~1279는 본문 열이 440~696px이라 이름 아래 3칸 격자). 상세 사이드바는 PR4처럼 lg(1024)부터 280px. 일정의 가로 단계 표시도 **xl부터**, 그리고 세부 지역 날짜가 펼쳐지는 공고(APT 순위 `value === null`)에서는 쓰지 않는다. 모바일(md 미만)에서 블록은 좌우 꽉 찬 흰 띠(`border-y`), 블록 밖 글자(건수 줄·출처·페이지)는 `px-4`.
- 한글 본문은 14px 이상이다. 13px(`text-[13px]`)은 캡션·라벨·메타·출처·각주에만 쓴다. 수정하는 줄의 `text-xs`(12)·`text-[12.5px]`는 13px로 올린다. 12px은 `Badge`와 필터 개수 점에만 남긴다. 숫자 값·건수·날짜에는 `tabular-nums`.
- 긴 글자는 `min-w-0` + `break-words`(공고명은 `세종스마트시티 엘 수자인(L6블록, 꽃나루마을 16단지)`·`더샵 송도마리나베이(조합원 자격상실세대 3회차)`처럼 길다). 행 수치 값에는 `whitespace-nowrap`을 쓰지 않는다(390에서 `17.51억~47.86억`이 3칸 격자 한 칸 약 114px를 넘는다). 390에서 `document.scrollingElement.scrollWidth === 390`.
- 이모지 교체는 PR11 몫이다. `🏠 주변 아파트 실거래가` 제목, 출처 아이콘은 남긴다. 단, 상세 히어로의 📋 타일(aria-hidden 장식)은 PR4의 🏢처럼 뺀다.
- 테스트는 시각에 기대지 않는다. `deriveStatus`가 `new Date()`를 쓰므로 상태가 나오는 렌더 단언은 `vi.useFakeTimers()` + `vi.setSystemTime(new Date('2026-11-24T03:00:00Z'))`를 쓰고 `afterEach(vi.useRealTimers)`.
- 공용 컴포넌트를 바꿀 때(이 PR에서는 `components/ui/nearby-apartments.tsx` 하나) 변경은 opt-in `variant`이고, 기본 출력은 **base에서 생성한 스냅샷**으로 고정한다.
- 커밋은 태스크마다 한다. `git add`에는 파일 이름을 지정한다. 미추적 `.claude/agents/`, `.github/agents/`, `.github/hooks/`, `docs/adsense/audit-2026-10/`, `docs/superpowers/specs/2026-11-03-…`, `docs/superpowers/plans/*`(다른 플래너 파일)와 무시되는 `**/.omc/`가 섞이면 안 된다. 커밋마다 `git show --stat HEAD`로 범위를 확인한다. 커밋 메시지 끝에 빈 줄을 두고 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`를 붙인다.
- 유닛 실행 명령은 `pnpm exec dotenv -e .env.test -- vitest run <파일>`이다. 완료 전에 `pnpm lint`를 반드시 돌린다. `STATUS_TONE`·`Card`·`Badge` import가 남기 쉽다.

## Review Focus

1. **390px 가로 넘침:** 후보는 긴 공고명 h1(상세 25px)·h3(목록), 3칸 격자 안의 금액 `17.51억~47.86억`과 접수기간 `2026-12-08 ~ 2026-12-08`, 히어로 수치 2칸(약 170px에 20px 금액), 공고 배지 줄(민영주택·투기과열지구·…), 결과 표·신축 비교 표(`min-w-[480px]`)다. 표는 블록 안 `overflow-x-auto`에서만 스크롤돼야 한다. Task 3 테스트가 행의 `break-words`와 `whitespace-nowrap` 부재를, Task 4가 수치 칸 `min-w-0 break-words`를 고정하고, Task 3의 새 e2e가 목록·상세 두 경로에서 `scrollWidth === 390`을 잰다.
2. **상태 톤이 화면마다 어긋나는 경우:** 같은 공고가 홈 보드·목록·상세·아파트 상세 "이 지역 청약"에서 같은 날 다른 색이면 범례가 거짓이 된다. 목록·상세·주변 청약은 `subscriptionStatusTone` 하나를 쓰고, `detail-lower-sections-ssr`의 기존 `NearbySubscriptions` 톤 단언이 그대로 통과해야 한다. Task 1이 경계값(dday 0/1/2, UPCOMING, CLOSED, 접수일 null)을 단언한다.
3. **ISR 캐시와 "오늘":** 상세는 6시간(21_600) ISR이라 날짜 경계에서 상태 배지가 최대 6시간 늦을 수 있다(지금도 같음). 그래서 일정에 "오늘" 진행 표시를 새로 넣지 않는다. 히어로 수치는 날짜와 무관한 값만 쓴다(총 공급·금액·접수기간·당첨발표). Task 4 테스트가 히어로에 `오늘` 문자열이 새로 생기지 않는지(“오늘 마감” 배지 제외) 확인한다.
4. **조건부 섹션의 빈 껍데기와 간격:** `SpecialSupplyBreakdown`은 데스크톱 전용(`hidden sm:block`)이라 래퍼 div 안에서 `DetailSection`의 `md:first:mt-0`이 걸린다. 래퍼에 `md:mt-9`가 없으면 위 섹션에 붙는다. 데이터가 없으면 섹션·래퍼 모두 없어야 한다. `PriceComparison`·`SubscriptionResultsSection`·`UnitSupplyTable`·`NearbyApartments`는 가드 뒤에서 `DetailSection`을 그린다. Task 5·6 테스트가 빈 입력이면 `''`, 래퍼 클래스를 단언한다.
5. **다른 템플릿으로 번지는 변경:** `NearbyApartments` 기본 출력(T5 상세 7곳), `CategoryFaq` 기본 `'cards'`(finance·jeonse-guarantee), 공용 `Pagination`, `boardBadgeTone`, 게시판 `STATUS_TONE`은 그대로여야 한다. Task 6의 base 스냅샷, Task 1의 `boardBadgeTone` 기존 테스트, Task 8 1280 확인(`/finance` FAQ 카드, 병원 상세 주변 아파트)이 막는다.

---

## 매핑표 (시안 → 현재 파일 → 바꾸는 것)

페이지 경로 앞부분 `app/(public)/subscription/`은 생략했다.

| # | 시안 부분 | 현재 파일 | 변경(클래스·구조만) | Task |
|---|---|---|---|---|
| L0 | 상태 → 배지 톤 | `lib/subscription.ts` + 카드·히어로·`apt/[id]/_components/nearby-subscriptions.tsx` | `subscriptionStatusTone()` 추가, 세 곳이 사용 | 1 |
| L1 | 필터 블록(그룹 구분선·42px 셀렉트) | `_components/subscription-filter-panel.tsx` | `gap-6` → `FILTER_GROUP_CLASS` 구분선, 셀렉트 `FILTER_FIELD_CLASS`, `showSort` prop | 2 |
| L2 | 모바일 흰 필터 줄 | `_components/subscription-mobile-filter-sheet.tsx` | 파란 버튼 → `MOBILE_FILTER_BAR_CLASS` + `MobileFilterButton`(PR5) | 2 |
| L3 | 건수 줄 오른쪽 정렬 칩 | 신규 `_components/subscription-sort-chips.tsx` | `ListSortChips`와 같은 모양, md부터 | 2 |
| L4 | 머리 띠 | `page.tsx` | 흰 카드 히어로 → `PageHeader` + `ListBreadcrumb`(PR5) | 3 |
| L5 | 셸(260 사이드바·본문 열 FAQ) | `page.tsx` | `px-6 py-8`·280 → PR3/PR5 셸 값, FAQ `variant="block"` 본문 열로 | 3 |
| L6 | 상태 색 범례 | `page.tsx` | 본문 열 맨 위 한 줄(md부터) | 3 |
| L7 | 건수 줄 + 행 블록 + 페이지 | `_components/subscription-list.tsx` | 건수 카드 → 글자 줄 + 정렬 칩, 카드 더미 → 한 `Block` | 3 |
| L8 | 공고 행 | `_components/subscription-card.tsx` | 카드 + soft 상자 3개 → 행(배지·이름·메타 / 3칸 수치, xl 3열) | 3 |
| D1 | 히어로 띠·핵심 수치 4칸 | `[id]/_components/subscription-hero.tsx` | 카드 + 📋 → `PageHeader`(eyebrow 배지, description, actions 공고 배지, stats) | 4 |
| D2 | 셸 | `[id]/page.tsx` | `px-6 py-12`·320 → PR4 셸(히어로 전폭, `lg:grid-cols-[minmax(0,1fr)_280px]`) | 5 |
| D3 | 청약 일정 | `[id]/_components/schedule-timeline.tsx` | `Card` → `DetailSection`, 점 + 라벨 + 값 행, xl 가로 단계 | 5 |
| D4 | 주택형별 공급 | `[id]/_components/unit-supply-table.tsx` | `Card !p-0` → `DetailSection`, 표 머리 13 muted, 안내 상자·각주 토큰 | 5 |
| D5 | 특별공급 유형별 세대수 | `[id]/_components/special-supply-breakdown.tsx` | `DetailSection`(합계 → caption), 래퍼 `hidden sm:block md:mt-9` | 5 |
| D6 | 청약 결과 | `[id]/_components/subscription-results-section.tsx` | `Card` → `DetailSection`(유형 라벨 → caption), 표·요약 토큰 | 6 |
| D7 | 실거래 시세·같은 가격대 경쟁률 | `[id]/_components/price-comparison.tsx` | `section my-8` → `DetailSection`, 경쟁률 상자 → 블록 안 구분선 + 소제목, TOP 단지 `rounded-card border border-fill` | 6 |
| D8 | 위치 / 주변 아파트·지하철·인프라 / 관련 가이드 / FAQ / 메인 출처 | `[id]/page.tsx`, `components/ui/nearby-apartments.tsx` | 인라인 `section id="map"` → `DetailSection`, 공용 4개 `variant="section"`(주변 아파트는 신규 variant), `Faq variant="block"`, 좌표 없음 상자 → `Block standalone` | 6 |
| D9 | 사이드바 청약 정보·공고 바로가기 | `[id]/_components/subscription-sidebar.tsx` | `Card` 2개 → 흰 블록 2개(PR4 `SIDEBAR_BLOCK`), 공고문 = 1차 버튼, 홈페이지 = 2차 버튼 | 7 |
| — | 최신 소식(게시판) | `board-briefing-section.tsx` | 없음(`isBoardPublic()=false`라 null) | — |

---

### Task 1: 상태 톤 한 곳으로 — `subscriptionStatusTone`

**Files:**
- Modify: `lib/subscription.ts:46-51`(`STATUS_TONE` 아래에 추가. `STATUS_TONE`은 지우지 않는다 — 게시판 `board-detail-cta.tsx`가 쓰고, 게시판은 스펙 §1 제외라 PR12에서 정리)
- Modify: `app/(public)/subscription/_components/subscription-card.tsx`(톤만 교체, 레이아웃은 Task 3)
- Modify: `app/(public)/subscription/[id]/_components/subscription-hero.tsx`(톤만 교체, 레이아웃은 Task 4)
- Modify: `app/(public)/apt/[id]/_components/nearby-subscriptions.tsx`(로컬 `statusTone` 삭제 → lib 사용, 출력 동일)
- Modify: `DESIGN.md:180`("마감" 줄 아래 한 줄: `매핑: 목록·상세·주변 청약은 lib/subscription.ts subscriptionStatusTone(), 홈 주간 보드는 boardBadgeTone(). 목록 상단에 범례(오늘 마감·D-1·접수중 D-2 이상·예정·마감).`)
- Test: `tests/lib/subscription.test.ts`(describe 추가)

**Interfaces:**
- Produces:
  ```ts
  // lib/subscription.ts
  export type SubscriptionStatusTone = 'sub-today' | 'sub-d1' | 'sub-open' | 'sub-upcoming' | 'sub-closed';
  export function subscriptionStatusTone(st: DerivedStatus): SubscriptionStatusTone;
  ```
  `Badge`의 `tone` 유니온에 모두 들어 있어 그대로 넘길 수 있다. lib는 `components/ui`를 import하지 않는다(문자열 유니온만).
- 이 매핑을 바꾸면 화면이 바뀌는 호출자 전체: 청약 목록 행(`subscription-card.tsx`, 초록/파랑/회색 → sub 팔레트), 청약 상세 히어로(`subscription-hero.tsx`, 같음), 아파트 상세 이 지역 청약(`nearby-subscriptions.tsx`, **변화 없음** — 이미 같은 매핑). 바뀌지 않는 것: 홈 주간 보드 `boardBadgeTone`(입력이 `BoardTone`+문구, `접수시작`→`sub-start` 포함), 게시판 CTA `STATUS_TONE`(비공개, 제외). `sub-start`는 목록·상세의 `deriveStatus`가 만들지 않는 상태(보드 전용)라 이 함수에 없다.

- [ ] **Step 1: 실패하는 테스트 작성** — `tests/lib/subscription.test.ts`에 추가(import에 `subscriptionStatusTone` 추가)
  ```ts
  describe('subscriptionStatusTone', () => {
    it.each([
      [{ status: 'OPEN', dday: 0 }, 'sub-today'],
      [{ status: 'OPEN', dday: 1 }, 'sub-d1'],
      [{ status: 'OPEN', dday: 2 }, 'sub-open'],
      [{ status: 'OPEN', dday: 30 }, 'sub-open'],
      [{ status: 'UPCOMING', dday: 1 }, 'sub-upcoming'],
      [{ status: 'CLOSED', dday: null }, 'sub-closed'],
    ] as const)('%o → %s', (st, want) => expect(subscriptionStatusTone(st)).toBe(want));
    it('deriveStatus와 이어서: 접수일이 없으면 마감 톤', () => {
      expect(subscriptionStatusTone(deriveStatus(null, null, D('2026-11-24')))).toBe('sub-closed');
      expect(subscriptionStatusTone(deriveStatus(D('2026-11-23'), D('2026-11-24'), D('2026-11-24')))).toBe('sub-today');
      expect(subscriptionStatusTone(deriveStatus(null, D('2026-11-25'), D('2026-11-24')))).toBe('sub-d1');
    });
  });
  ```
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/lib/subscription.test.ts` → FAIL(`subscriptionStatusTone` is not a function)
- [ ] **Step 3: 구현** — Interfaces대로 함수를 추가하고, 세 컴포넌트에서 `STATUS_TONE[st.status]`/로컬 `statusTone(st)`를 `subscriptionStatusTone(st)`로 바꾼다. `nearby-subscriptions.tsx`에서 안 쓰게 된 `BadgeProps`·`DerivedStatus` import와 주석 한 줄을 지운다. 카드·히어로의 유형 배지 `tone="blue"`는 Task 3·4에서 바꾸므로 여기서는 두지 않는다(톤 교체만).
- [ ] **Step 4: 통과 확인** — Step 2 명령 + `pnpm exec dotenv -e .env.test -- vitest run tests/components/detail-lower-sections-ssr.test.ts tests/components/subscription-board-item-ssr.test.ts tests/components/subscription-apt-detail-ssr.test.ts` → 전부 PASS(기존 `NearbySubscriptions` sub 톤 단언과 `boardBadgeTone` 표가 그대로 통과). `grep -rn "STATUS_TONE" app lib` → `lib/subscription.ts` 정의와 `board/[id]/_components/board-detail-cta.tsx` 두 곳만.
- [ ] **Step 5: 커밋**
  ```bash
  git add lib/subscription.ts 'app/(public)/subscription/_components/subscription-card.tsx' 'app/(public)/subscription/[id]/_components/subscription-hero.tsx' 'app/(public)/apt/[id]/_components/nearby-subscriptions.tsx' DESIGN.md tests/lib/subscription.test.ts
  git commit -m "feat(subscription): 청약 상태 배지 톤을 subscriptionStatusTone 하나로(목록·상세·주변 청약)

  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
  ```

### Task 2: 목록 필터 — 그룹 구분선, 흰 모바일 필터 줄, 데스크톱 정렬 칩

**Files:**
- Modify: `app/(public)/subscription/_components/subscription-filter-panel.tsx`
- Modify: `app/(public)/subscription/_components/subscription-mobile-filter-sheet.tsx`
- Create: `app/(public)/subscription/_components/subscription-sort-chips.tsx`
- Test: `tests/components/subscription-list-ssr.test.ts`(신규, Task 3이 이어서 씀)

**Interfaces:**
- Consumes: `FILTER_FIELD_CLASS`·`FILTER_GROUP_CLASS`·`FILTER_TITLE_CLASS`·`MOBILE_FILTER_BAR_CLASS`·`MobileFilterButton({ activeCount, onClick })` from `app/(public)/_components/facility-filter.tsx`(PR5, 수정하지 않음). `Chip` from `components/ui/chip`.
- Produces:
  ```ts
  // subscription-filter-panel.tsx
  export const SUBSCRIPTION_SORT_OPTIONS: ReadonlyArray<{ value: 'recent' | 'notice'; label: string }>; // [{recent,'마감임박순'},{notice,'공고일순'}] — 지금 SORT_OPTIONS를 이름만 바꿔 export
  interface Props { sidoList: SidoItem[]; params?: URLSearchParams; onParamsChange?: (n: URLSearchParams) => void; showSort?: boolean /* 기본 true */ }
  // subscription-sort-chips.tsx ('use client')
  export function SubscriptionSortChips({ sort }: { sort: 'recent' | 'notice' }): JSX.Element
  ```
- 필터 패널: 바깥 `<div>`(gap 없음). 각 `<section className={FILTER_GROUP_CLASS}>` 안에 `<h3 className={FILTER_TITLE_CLASS}>`(문구 `지역`·`청약 유형`·`접수 상태`·`정렬` 그대로) + `mt-2`. 셀렉트는 `className={FILTER_FIELD_CLASS}`. 정렬 그룹은 `showSort`가 true일 때만. `필터 초기화` 버튼은 지금 조건(`hasActive && !onParamsChange`) 그대로, `<div className="pt-1 pb-1">`로 감싼다. `hasActive` 계산은 바꾸지 않는다(사이드바에서 정렬이 빠져도 정렬이 기본값이 아니면 초기화 버튼이 보이는 지금 동작 유지).
- 정렬 칩: `ListSortChips`와 같은 마크업 — `<div className="hidden flex-wrap justify-end gap-1 md:flex">`, 각 `Chip active={sort === o.value}`, 비활성일 때만 `className="bg-surface ring-1 ring-inset ring-line"`. 클릭 → `next = new URLSearchParams(searchParams)`, `next.set('sort', v)`, `next.delete('page')`, `router.push(`/subscription?${next}`)`(필터 패널 `update({ sort })`와 같은 결과 URL).
- 모바일 시트: 바깥 `<div className="mb-4 flex items-center gap-2 md:hidden">` → `<div className={MOBILE_FILTER_BAR_CLASS}>`. 버튼은 `<MobileFilterButton activeCount={activeCount} onClick={…지금 onClick…} />`. 시트 제목·footer(`필터 초기화`·`조회`)·`handleApply` 경로는 그대로. 시트 안 패널은 `showSort` 기본값(true)이라 정렬이 남는다.

- [ ] **Step 1: 실패하는 테스트 작성** — `subscription-list-ssr.test.ts`. 상단에 `vi.mock('next/navigation', () => ({ useRouter: () => ({ push() {} }), useSearchParams: () => new URLSearchParams('sort=notice') }))`, `SIDO = [{ code: '11', sido: '서울', fullName: '서울특별시' }]`.
  ```ts
  describe('SubscriptionFilterPanel', () => {
    it('그룹 구분선·42px 셀렉트, 문구 그대로, 옛 클래스 없음', () => {
      const h = r(createElement(SubscriptionFilterPanel, { sidoList: SIDO }));
      for (const t of ['>지역</h3>', '>청약 유형</h3>', '>접수 상태</h3>', '>정렬</h3>', '>시도 전체<', '>LH 사전청약<', '>마감임박순<', '>공고일순<']) expect(h).toContain(t);
      expect(h.match(/border-t border-fill py-3 first:border-t-0/g)).toHaveLength(4);
      expect(h).toContain('h-11 w-full rounded-field');
      for (const bad of ['var(--color-', 'rounded-xl', 'gap-6']) expect(h).not.toContain(bad);
    });
    it('showSort=false면 정렬 그룹 없음(사이드바), 초기화 버튼은 정렬이 기본값이 아니면 보임', () => {
      const h = r(createElement(SubscriptionFilterPanel, { sidoList: SIDO, showSort: false }));
      expect(h).not.toContain('>정렬</h3>'); expect(h).not.toContain('>마감임박순<');
      expect(h).toContain('>필터 초기화<');
    });
  });
  describe('SubscriptionSortChips', () => {
    it('md부터, 활성 aria-pressed + brand-soft, 비활성 흰 면', () => {
      const h = r(createElement(SubscriptionSortChips, { sort: 'recent' }));
      expect(h).toMatch(/^<div class="hidden flex-wrap justify-end gap-1 md:flex">/);
      expect(h).toMatch(/aria-pressed="true"[^>]*>마감임박순</);
      expect(h).toMatch(/aria-pressed="false" class="[^"]*bg-surface ring-1 ring-inset ring-line[^"]*">공고일순</);
      expect(h).not.toMatch(/bg-ink|bg-black/);
    });
  });
  describe('SubscriptionMobileFilterSheet', () => {
    it('흰 필터 줄 + 필터 버튼(개수 1: sort=notice)', () => {
      const h = r(createElement(SubscriptionMobileFilterSheet, { sidoList: SIDO }));
      expect(h).toContain('border-b border-line bg-surface px-4 py-2.5 md:hidden');
      expect(h).toMatch(/>필터<span[^>]*tabular-nums">1</);
      for (const bad of ['bg-brand px-4', 'text-white', 'var(--color-']) expect(h).not.toContain(bad);
    });
  });
  ```
  (`Chip`은 `aria-pressed` 다음에 `class`를 쓴다. 시트의 `BottomSheet`가 닫힌 상태로 SSR에서 안전하게 렌더되지 않으면 이 케이스는 `vi.mock('@/components/ui/bottom-sheet', () => ({ BottomSheet: () => null }))`로 시트만 걷어낸다.)
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/subscription-list-ssr.test.ts` → FAIL(`subscription-sort-chips` 모듈 없음, `gap-6`)
- [ ] **Step 3: 구현** — Interfaces대로.
- [ ] **Step 4: 통과 확인** — Step 2 명령 → PASS. `pnpm lint` → 0 errors
- [ ] **Step 5: 커밋**
  ```bash
  git add 'app/(public)/subscription/_components/subscription-filter-panel.tsx' 'app/(public)/subscription/_components/subscription-mobile-filter-sheet.tsx' 'app/(public)/subscription/_components/subscription-sort-chips.tsx' tests/components/subscription-list-ssr.test.ts
  git commit -m "feat(subscription): 청약 필터 그룹 구분선·흰 모바일 필터 줄, 데스크톱 정렬 칩

  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
  ```

### Task 3: 목록 셸·범례·공고 행 + 레이아웃 e2e

**Files:**
- Modify: `app/(public)/subscription/page.tsx`
- Modify: `app/(public)/subscription/_components/subscription-list.tsx`
- Modify: `app/(public)/subscription/_components/subscription-card.tsx`
- Test: `tests/components/subscription-list-ssr.test.ts`(이어서), `tests/e2e/subscription-layout.spec.ts`(신규, Task 5·6이 상세 케이스를 더함)

**Interfaces:**
- Consumes: `subscriptionStatusTone`(Task 1), `SubscriptionSortChips`·`showSort`(Task 2), `PageHeader`, `ListBreadcrumb` from `app/(public)/_components/facility-list-layout.tsx`(PR5, 수정 없음), `Block`, `Badge`, `CategoryFaq variant="block"`.
- Produces:
  ```ts
  // subscription-card.tsx — 이름 유지(호출자 1곳)
  export function SubscriptionCard({ item }: { item: SubscriptionListItem }): JSX.Element
  // page.tsx 안 모듈 상수(내보내지 않음)
  const STATUS_LEGEND: { tone: SubscriptionStatusTone; label: string }[] = [
    { tone: 'sub-today', label: '오늘 마감' }, { tone: 'sub-d1', label: 'D-1' }, { tone: 'sub-open', label: '접수중 D-2 이상' },
    { tone: 'sub-upcoming', label: '예정' }, { tone: 'sub-closed', label: '마감' },
  ];
  ```
- 페이지 마크업(조회·`searchParams` 해석·`metadata`·`revalidate`는 그대로):
  ```tsx
  <>
    <PageHeader
      breadcrumb={<ListBreadcrumb items={[{ label: '홈', href: '/' }, { label: '청약 목록' }]} />}
      eyebrow="청약·분양 통합" title="청약 목록"
      description="아파트·오피스텔·공공/민간임대·사전청약 분양 공고를 접수 일정과 분양가로 한 번에 확인하세요." />
    <Suspense><SubscriptionMobileFilterSheet sidoList={sidoList} /></Suspense>
    <div className="mx-auto max-w-[1180px] pb-16 md:flex md:items-start md:gap-5 md:px-6 md:pt-6">
      <aside className="sticky top-[88px] hidden w-[260px] shrink-0 md:block">
        <div className="max-h-[calc(100vh-104px)] overflow-y-auto rounded-section border border-line bg-surface px-5 pb-3.5 pt-1.5">
          <Suspense fallback={<div className="h-96 animate-pulse rounded-card bg-fill" />}><SubscriptionFilterPanel sidoList={sidoList} showSort={false} /></Suspense>
        </div>
      </aside>
      <main className="min-w-0 flex-1">
        <div className="mb-3 hidden flex-wrap items-center gap-1.5 md:flex">
          <span className="mr-1 text-[13px] font-medium text-muted">상태 색</span>
          {STATUS_LEGEND.map((l) => <Badge key={l.tone} tone={l.tone}>{l.label}</Badge>)}
        </div>
        <SubscriptionList … />
        <SourceCaption ids={['applyhome', 'lh-presub']} className="px-4 md:px-0" />
        <CategoryFaq category="subscription" variant="block" />
      </main>
    </div>
  </>
  ```
- `SubscriptionList`(조회 인자·`perPage: 20` 그대로): 건수 줄 `<div className="flex items-center justify-between gap-3 px-4 pb-2 pt-3 md:px-0 md:pb-3 md:pt-0"><p className="text-sm font-bold text-ink md:text-base">청약 공고 <span className="tabular-nums">{total.toLocaleString('ko-KR')}</span>건</p><Suspense><SubscriptionSortChips sort={sort} /></Suspense></div>`. 빈 결과 `<Block className="border-y border-line bg-surface px-4 py-12 text-center text-muted">조건에 맞는 청약 공고가 없습니다.</Block>`, 아니면 `<Block className="border-y border-line bg-surface md:overflow-hidden">{rows.map(SubscriptionCard)}</Block>`. 페이지는 `totalPages > 1`일 때 `<div className="mt-4 px-4 md:mt-6 md:px-0"><Suspense><SubscriptionPagination …/></Suspense></div>`(`SubscriptionPagination` 변경 없음).
- 행(`SubscriptionCard`): 문구·값·계산(`period`, `supplyAmountLabel`, `총 공급`/`전용면적` 폴백)은 그대로.
  ```tsx
  <Link href={`/subscription/${item.id}`} className="block border-b border-fill transition last:border-b-0 hover:bg-fill-subtle">
    <article className="flex flex-col gap-1 px-4 py-4 md:px-[22px] xl:grid xl:grid-cols-[minmax(0,1fr)_auto] xl:items-center xl:gap-4">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone={subscriptionStatusTone(st)} className="whitespace-nowrap">{STATUS_LABEL[st.status]}{dday ? ` · ${dday}` : ''}</Badge>
          <Badge tone="neutral">{categoryLabel(item.category)}</Badge>
        </div>
        <h3 className="mt-1 min-w-0 break-words text-base font-bold text-ink md:text-[17px]">{item.name}</h3>
        <p className="text-[13px] font-medium text-muted">{item.regionName ?? '지역 미정'}{item.unitCount > 0 ? ` · 주택형 ${item.unitCount}개` : ''}</p>
      </div>
      <dl className="mt-1.5 grid grid-cols-3 gap-2 xl:mt-0 xl:grid-cols-[190px_130px_90px] xl:gap-4">
        {/* 칸: dt text-[13px] text-muted, dd min-w-0 break-words text-sm font-bold text-ink tabular-nums. 2·3번째 칸은 xl:text-right */}
      </dl>
    </article>
  </Link>
  ```
  배지 순서는 시안대로 상태 → 유형이다(지금은 유형 → 상태).

- [ ] **Step 1: 실패하는 테스트 작성** — `subscription-list-ssr.test.ts`에 이어서. `beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date('2026-11-24T03:00:00Z')); })`, `afterEach(() => vi.useRealTimers())`.
  ```ts
  const item = (o: Partial<SubscriptionListItem> = {}): SubscriptionListItem => ({ id: '42', name: '세종스마트시티 엘 수자인(L6블록, 꽃나루마을 16단지)', category: 'APT', regionName: '세종', receiptBegin: new Date('2026-11-23'), receiptEnd: new Date('2026-11-25'), totalSupply: 818, unitCount: 4, minPrice: 65400, maxPrice: 68000, minArea: 84, maxArea: 84, isRental: false, ...o });
  describe('SubscriptionCard 행', () => {
    it('a > article, 상태(sub-d1) → 유형(neutral) 배지, 문구·값 그대로', () => {
      const h = r(createElement(SubscriptionCard, { item: item() }));
      expect(h).toMatch(/^<a [^>]*href="\/subscription\/42"[^>]*><article/);
      expect(h).toMatch(/bg-sub-d1-bg text-sub-d1[^>]*>접수중 · D-1<\/span><span class="[^"]*bg-fill text-ink-sub[^"]*">아파트</);
      for (const t of ['>세종 · 주택형 4개<', '>접수기간<', '>2026-11-23 ~ 2026-11-25<', '>분양가<', '>6.54억~6.8억<', '>총 공급<', '>818세대<']) expect(h).toContain(t);
      for (const c of ['min-w-0 break-words', 'grid grid-cols-3 gap-2', 'xl:grid-cols-[190px_130px_90px]', 'xl:grid-cols-[minmax(0,1fr)_auto]', 'border-b border-fill', 'hover:bg-fill-subtle']) expect(h).toContain(c);
      for (const bad of ['whitespace-nowrap text-sm', 'rounded-card', 'rounded-[14px]', 'var(--color-', 'text-xs', 'bg-deal-jeonse-bg']) expect(h).not.toContain(bad);
    });
    it('임대·총 공급 없음·일정 없음 폴백 문구 그대로', () => {
      const h = r(createElement(SubscriptionCard, { item: item({ isRental: true, totalSupply: null, receiptBegin: null, receiptEnd: null, regionName: null, unitCount: 0 }) }));
      for (const t of ['>공급금액<', '>전용면적<', '>일정 미정<', '>지역 미정<', 'bg-sub-closed-bg']) expect(h).toContain(t);
      expect(h).not.toContain('주택형 0개');
    });
  });
  describe('청약 목록 페이지 구조(소스)', () => {
    const s = readFileSync(join(process.cwd(), 'app/(public)/subscription/page.tsx'), 'utf8');
    const l = readFileSync(join(process.cwd(), 'app/(public)/subscription/_components/subscription-list.tsx'), 'utf8');
    it('머리 띠·셸·범례·본문 열 FAQ', () => {
      for (const m of ['<PageHeader', '<ListBreadcrumb', 'eyebrow="청약·분양 통합"', 'title="청약 목록"', 'w-[260px]', 'showSort={false}', '상태 색', "'접수중 D-2 이상'", '<CategoryFaq category="subscription" variant="block" />', 'className="px-4 md:px-0"']) expect(s).toContain(m);
      expect(s.indexOf('<main')).toBeLessThan(s.indexOf('<CategoryFaq'));
      for (const bad of ['var(--color-', 'w-[280px]', 'max-w-[1180px] px-6', 'rounded-card border']) expect(s).not.toContain(bad);
      expect(s).toContain('export const revalidate = 300;');
    });
    it('건수 줄·빈 문구·정렬 칩·행 블록', () => {
      for (const m of ['청약 공고 <span className="tabular-nums">', '조건에 맞는 청약 공고가 없습니다.', '<SubscriptionSortChips sort={sort} />', 'md:overflow-hidden', 'totalPages > 1', 'perPage: 20']) expect(l).toContain(m);
      for (const bad of ['var(--color-', 'flex flex-col gap-3']) expect(l).not.toContain(bad);
    });
  });
  ```
  `tests/e2e/subscription-layout.spec.ts`(신규):
  ```ts
  test('모바일 390: /subscription 가로 넘침 없음, 행은 a > article', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/subscription');
    await expect(page.locator('a:has(article)').first()).toBeVisible();
    expect(await page.evaluate(() => document.scrollingElement!.scrollWidth)).toBe(390);
    await expect(page.getByText('상태 색')).toBeHidden();
  });
  test('데스크톱 1280: 범례와 정렬 칩, 정렬 칩 클릭 시 sort=notice', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/subscription');
    await expect(page.getByText('상태 색')).toBeVisible();
    await page.getByRole('button', { name: '공고일순', exact: true }).first().click();
    await expect(page).toHaveURL(/sort=notice/);
  });
  ```
  e2e 시드에는 마감된 공고 `E2E 센트럴자이`(id 990000001) 한 건이 있다.
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/subscription-list-ssr.test.ts` → FAIL
- [ ] **Step 3: 구현** — Interfaces대로. 페이지의 `Link` import, 카드의 `formatDate`·`formatAreaRange` 등 사용 여부를 확인해 안 쓰게 된 것만 지운다.
- [ ] **Step 4: 통과 확인** — Step 2 명령 → PASS. `pnpm exec dotenv -e .env.test -- vitest run tests/components` → 전부 PASS(`hub-ssr`의 `CategoryFaq` 기본 variant 단언 포함). `pnpm lint` → 0 errors. `pnpm seed:e2e && pnpm exec dotenv -e .env.test -- playwright test tests/e2e/subscription-layout.spec.ts tests/e2e/subscription-nav.spec.ts --workers=1` → PASS
- [ ] **Step 5: 커밋**
  ```bash
  git add 'app/(public)/subscription/page.tsx' 'app/(public)/subscription/_components/subscription-list.tsx' 'app/(public)/subscription/_components/subscription-card.tsx' tests/components/subscription-list-ssr.test.ts tests/e2e/subscription-layout.spec.ts
  git commit -m "feat(subscription): 청약 목록 B안 셸(머리 띠·260 필터·상태 색 범례·한 블록 행·본문 FAQ)

  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
  ```

### Task 4: 상세 히어로 — `PageHeader` + 핵심 수치 4칸

**Files:**
- Modify: `app/(public)/subscription/[id]/_components/subscription-hero.tsx`
- Test: `tests/components/subscription-detail-ssr.test.ts`(신규, Task 5–7이 이어서 씀)

**Interfaces:**
- Consumes: `PageHeader`(`eyebrow`·`description`·`actions`·`stats`), `subscriptionStatusTone`, `formatPriceRange`, `formatReceiptPeriodShort`·`formatDate` from `lib/format`, `isRentalNotice`·`supplyAmountLabel` from `lib/subscription/rental`, `aptNoticeBadges`.
- Produces: `export function SubscriptionHero({ notice }: { notice: SubscriptionDetail }): JSX.Element` — 시그니처 그대로.
- `PageHeader` 인자:
  - `eyebrow`: `<span className="flex flex-wrap gap-1.5">` + 상태 `Badge`(Task 1 톤, 문구 그대로) + 유형 `Badge tone="neutral"`(`categoryLabel`). 순서 상태 → 유형.
  - `title={notice.name}`(h1 `break-words`는 `PageHeader`에 이미 있음).
  - `description`: `{notice.regionName ?? '지역 미정'}{notice.developer ? ` · 시행 ${notice.developer}` : ''}` 그대로.
  - `actions`: `facts.length > 0`일 때만 `facts.map(f => <Badge tone="neutral">)` + `<span className="self-center text-[13px] text-muted">청약홈 공고 기준</span>`.
  - `stats`: PR4 `PropertyDetailHero`와 같은 `dl grid grid-cols-2 gap-x-2.5 gap-y-3.5 md:flex md:gap-0`, 칸 `min-w-0 md:flex-1 md:border-l md:border-fill md:pl-[22px] md:first:border-l-0 md:first:pl-0`, dt `text-[13px] font-medium text-muted`, dd `break-words text-[20px] font-extrabold leading-tight tracking-[-0.02em] text-ink tabular-nums md:text-2xl`. 네 칸(값은 모두 이 페이지에 이미 나오는 값):
    1. `총 공급` — `notice.totalSupply ? `${totalSupply.toLocaleString('ko-KR')}세대` : '-'`(사이드바와 같은 식)
    2. `supplyAmountLabel(isRentalNotice(notice.category, notice.rawJson))` — `formatPriceRange(min, max)`, min/max는 `notice.units`의 `topAmount` 중 null이 아닌 값(목록 SQL `MIN/MAX("topAmount")`와 같은 값, 없으면 `'-'`)
    3. `접수기간` — `formatReceiptPeriodShort(receiptBegin, receiptEnd)`(아파트 상세 "이 지역 청약"이 쓰는 운영 포맷, 둘 다 없으면 `일정 미정`)
    4. `당첨발표` — `formatDate(notice.winnerDate)`(사이드바 라벨·포맷)
  - 📋 타일은 뺀다.

- [ ] **Step 1: 실패하는 테스트 작성** — `subscription-detail-ssr.test.ts`. 픽스처는 `tests/components/subscription-apt-detail-ssr.test.ts`의 `unit`/`notice()` 모양을 복사하고 `totalSupply: 592, winnerDate: new Date('2026-12-15'), developer: '주식회사 대광'`을 더한다. 가짜 시각 `2026-11-24T03:00:00Z`.
  ```ts
  describe('SubscriptionHero', () => {
    it('PageHeader 띠: 상태(sub-d1) → 유형 배지, h1, 설명, 공고 배지, 수치 4칸', () => {
      const h = r(createElement(SubscriptionHero, { notice: notice('APT', apt) }));
      expect(h).toContain('border-b border-line bg-surface');
      expect(h).toMatch(/bg-sub-d1-bg text-sub-d1[^>]*>접수중 · D-1<\/span><span class="[^"]*bg-fill text-ink-sub[^"]*">아파트</);
      expect(h).toMatch(/<h1 [^>]*>테스트<\/h1>/);
      expect(h).toContain('경기 · 시행 주식회사 대광');
      for (const t of ['민영주택', '투기과열지구', '청약홈 공고 기준']) expect(h).toContain(t);
      const dts = [...h.matchAll(/<dt[^>]*>([^<]+)<\/dt><dd[^>]*>([^<]+)<\/dd>/g)].map((m) => [m[1], m[2]]);
      expect(dts).toEqual([['총 공급', '592세대'], ['분양가', '6.13억'], ['접수기간', '11.23~11.25'], ['당첨발표', '2026-12-15']]);
      for (const c of ['md:border-l md:border-fill', 'min-w-0', 'break-words', 'tabular-nums']) expect(h).toContain(c);
      for (const bad of ['📋', 'rounded-card', 'var(--color-', 'tone="blue"', 'bg-brand-soft text-brand-strong">아파트']) expect(h).not.toContain(bad);
    });
    it('임대·값 없음: 공급금액 라벨, -, 일정 미정, 공고 배지 줄 없음', () => {
      const n = { ...notice('PUB_PRIV_RENT', {}), totalSupply: null, winnerDate: null, receiptBegin: null, receiptEnd: null, units: [] } as unknown as SubscriptionDetail;
      const h = r(createElement(SubscriptionHero, { notice: n }));
      const dts = [...h.matchAll(/<dt[^>]*>([^<]+)<\/dt><dd[^>]*>([^<]+)<\/dd>/g)].map((m) => [m[1], m[2]]);
      expect(dts).toEqual([['총 공급', '-'], ['공급금액', '-'], ['접수기간', '일정 미정'], ['당첨발표', '-']]);
      expect(h).not.toContain('청약홈 공고 기준');
      expect(h).toContain('bg-sub-closed-bg');
    });
    it('히어로에 "오늘" 진행 표시를 새로 만들지 않는다(상태 배지 문구 외)', () => {
      const h = r(createElement(SubscriptionHero, { notice: notice('APT', apt) }));
      expect(h.replace('오늘 마감', '')).not.toContain('오늘');
    });
  });
  ```
  기존 `subscription-apt-detail-ssr`의 `Hero 배지: Y 항목만` 단언은 그대로 통과해야 한다.
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/subscription-detail-ssr.test.ts` → FAIL
- [ ] **Step 3: 구현** — Interfaces대로.
- [ ] **Step 4: 통과 확인** — Step 2 명령 + `pnpm exec dotenv -e .env.test -- vitest run tests/components/subscription-apt-detail-ssr.test.ts` → PASS
- [ ] **Step 5: 커밋**
  ```bash
  git add 'app/(public)/subscription/[id]/_components/subscription-hero.tsx' tests/components/subscription-detail-ssr.test.ts
  git commit -m "feat(subscription): 청약 상세 히어로를 PageHeader 띠 + 핵심 수치 4칸으로

  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
  ```

### Task 5: 상세 셸 + 일정·주택형별 공급·특별공급

**Files:**
- Modify: `app/(public)/subscription/[id]/page.tsx`(셸만. 섹션 컴포넌트 교체는 Task 6)
- Modify: `app/(public)/subscription/[id]/_components/schedule-timeline.tsx`
- Modify: `app/(public)/subscription/[id]/_components/unit-supply-table.tsx`
- Modify: `app/(public)/subscription/[id]/_components/special-supply-breakdown.tsx`
- Test: `tests/components/subscription-detail-ssr.test.ts`(이어서), `tests/e2e/subscription-layout.spec.ts`(상세 390 케이스 추가)

**Interfaces:**
- Consumes: `DetailSection({ id, titleId, title, caption, action, bodyClassName, children })`(PR4).
- 셸: `<div className="mx-auto max-w-[1180px] px-6 py-12">` → 프래그먼트 `<>` 안에 `JsonLd`(그대로) → `<SubscriptionHero />`(전폭) → `<div className="mx-auto max-w-[1180px] pb-16 md:px-6 md:pt-7 lg:grid lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-5">` → `<main className="flex min-w-0 flex-col">`(gap 없음) + `<aside className="min-w-0">`(그대로). `items-start`를 넣지 않는다(사이드바 sticky가 aside 늘어남에 기댄다). 본문 안 섹션 순서는 바꾸지 않는다. 페이지 직속 `<SourceCaption ids={['applyhome', 'lh-presub']} />`에는 `className="px-4 md:px-1"`.
- 일정: `<DetailSection id="schedule" titleId="schedule-h" title="청약 일정">`. `steps` 계산 그대로. `const horizontal = steps.every((s) => !(s.rank && s.rank.value === null));`
  - `ol`: `cn('relative', horizontal && 'xl:flex')`를 `<div className="relative">`로 감싼다. `horizontal`이면 그 div 안 `ol` 앞에 연결선 `<span aria-hidden className="absolute left-4 right-4 top-[5px] hidden h-0.5 bg-line xl:block" />`를 둔다(연결선을 `ol` 직속 `li`로 넣지 않는다 — 단계 수가 늘어난 목록으로 읽힌다).
  - 단계 `li`: `cn('grid grid-cols-[12px_minmax(0,1fr)_auto] items-center gap-x-2.5 border-t border-fill py-2.5 first:border-t-0', horizontal && 'xl:relative xl:flex xl:flex-1 xl:flex-col xl:items-start xl:gap-1 xl:border-t-0 xl:px-2.5 xl:py-0')`. 안에: 점 `<span aria-hidden className="h-3 w-3 rounded-full border-2 border-line bg-surface" />`, 라벨 `<span className="text-sm font-semibold text-ink-sub xl:text-[13px] xl:font-medium xl:text-muted">`(가로일 때만 13 캡션), 값 `s.value &&` `<span className="break-keep text-right text-sm font-bold text-ink tabular-nums xl:text-left">`.
  - 세부 지역(`s.rank && s.rank.value === null`): `<ul className="col-span-3 mt-2 flex flex-col gap-1.5 rounded-card bg-fill px-4 py-2.5">`, 행 `flex items-center justify-between gap-3 text-sm`, 라벨 `text-ink`, 값 `break-keep text-right font-semibold text-ink tabular-nums`.
- 주택형별 공급: `<DetailSection id="units" titleId="units-h" title="주택형별 공급">`(`Card !p-0` 제거). 표는 `hidden w-full text-sm sm:table`, 머리 `tr` `border-b border-line text-left text-[13px] text-muted`, `th` `px-2 py-2.5 font-semibold first:pl-0 last:pr-0`, 행 `border-b border-fill last:border-0`, `td` `whitespace-nowrap px-2 py-3 tabular-nums first:pl-0 last:pr-0`, 주택형·금액 `font-semibold text-ink`/`font-bold text-ink`. 헤더 문구(`주택형`·`면적`·`일반공급`·`특별공급`·`공급금액(최고)`/`분양가`·`3.3㎡당`)와 열 조건 그대로. 모바일 `ul className="sm:hidden"`, `li` `border-t border-fill py-3 first:border-t-0`, 메타 줄 `text-[13px] text-muted tabular-nums`, `details` summary `text-[13px] font-bold text-brand`, 접힘 `dl` `rounded-card bg-fill`. 임대·보정 안내 상자 `mt-4 rounded-card bg-fill px-4 py-2.5 text-sm text-ink`. 각주 `mt-3 text-[13px] text-muted`(두 문장 그대로). 끝의 `<div className="h-2" />` 삭제.
- 특별공급: 가드 뒤 `<div className="hidden sm:block md:mt-9"><DetailSection id="special-supply" titleId="special-supply-h" title="특별공급 유형별 세대수" caption={`특별공급 합계 ${data.total.toLocaleString('ko-KR')}세대`}>`. 표 `overflow-x-auto` 안, 머리 13 muted `border-b border-line`, 행 `border-b border-fill`, 합계 행 `bg-fill-subtle font-bold text-ink`, 숫자 `tabular-nums`. 안내 문장 `mt-3 text-[13px] text-muted`, `SourceCaption`은 블록 안 그대로.

- [ ] **Step 1: 실패하는 테스트 작성** — `subscription-detail-ssr.test.ts`에 이어서(픽스처는 Task 4 것 + `subscription-apt-detail-ssr`의 `apt` rawJson).
  ```ts
  describe('ScheduleTimeline', () => {
    it('지역 날짜가 다르면(APT 펼침) 세로만: xl:flex 없음, 펼침 상자 rounded-card bg-fill', () => {
      const h = r(createElement(ScheduleTimeline, { notice: notice('APT', apt) }));
      expect(h).toContain('id="schedule"'); expect(h).toContain('aria-labelledby="schedule-h"');
      for (const t of ['특별공급 접수', '일반공급 1순위', '해당지역', '기타지역', '당첨자 발표', '입주 예정']) expect(h).toContain(t);
      expect(h).not.toContain('xl:flex'); expect(h).toContain('rounded-card bg-fill');
    });
    it('비APT: 가로 단계(xl) + 연결선, 점은 장식', () => {
      const h = r(createElement(ScheduleTimeline, { notice: notice('REMNANT', {}) }));
      for (const t of ['모집공고', '접수 시작', '접수 마감', '2026-11-12']) expect(h).toContain(t);
      expect(h).toContain('xl:flex'); expect(h).toMatch(/<span aria-hidden="true" class="absolute left-4 right-4 top-\[5px\] hidden h-0\.5 bg-line xl:block"><\/span>/);
      for (const bad of ['var(--color-', 'rounded-xl', 'rounded-card border border-line', '오늘']) expect(h).not.toContain(bad);
    });
  });
  describe('UnitSupplyTable / SpecialSupplyBreakdown', () => {
    it('DetailSection + 표 토큰, 문구 그대로', () => {
      const h = r(createElement(UnitSupplyTable, { units: [unit], perPyeong: { '7': 2501 }, special: specialSupplyBreakdown([unit]) }));
      expect(h).toContain('id="units"'); expect(h).toContain('>주택형별 공급</h2>');
      for (const c of ['border-b border-line text-left text-[13px] text-muted', 'border-b border-fill', 'tabular-nums', 'text-[13px] font-bold text-brand']) expect(h).toContain(c);
      for (const bad of ['!p-0', 'var(--color-', 'rounded-xl', 'text-xs', 'h-2"']) expect(h).not.toContain(bad);
    });
    it('특별공급: 데스크톱 래퍼에 md:mt-9, 합계 caption, 없으면 빈 문자열', () => {
      const h = r(createElement(SpecialSupplyBreakdown, { data: specialSupplyBreakdown([unit]) }));
      expect(h).toMatch(/^<div class="hidden sm:block md:mt-9"><section id="special-supply"/);
      expect(h).toContain('특별공급 합계 205세대'); expect(h).toContain('bg-fill-subtle font-bold text-ink');
      expect(r(createElement(SpecialSupplyBreakdown, { data: null }))).toBe('');
    });
  });
  describe('상세 페이지 셸(소스)', () => {
    const s = readFileSync(join(process.cwd(), 'app/(public)/subscription/[id]/page.tsx'), 'utf8');
    it('PR4 셸, items-start 없음, 섹션 순서 그대로', () => {
      expect(s).toContain('lg:grid lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-5');
      expect(s).toContain('<main className="flex min-w-0 flex-col">');
      expect(s).not.toMatch(/items-start|max-w-\[1180px\] px-6 py-12|_320px/);
      const order = ['<ScheduleTimeline', '<UnitSupplyTable', '<SpecialSupplyBreakdown', '<SubscriptionResultsSection', '<PriceComparison', '<SourceCaption', 'id="map"', '<NearbyApartments', '<NearbySubway', '<NearbyInfra', '<BoardBriefingSection', '<RelatedGuides', '<Faq', '<MainSourceBlock', '<SubscriptionSidebar'].map((m) => s.indexOf(m));
      expect(order.every((v) => v >= 0)).toBe(true); expect(order).toEqual([...order].sort((a, b) => a - b));
      for (const m of ['export const revalidate = 21_600;', 'generateStaticParams', 'notFound()', 'subscriptionPageSchema', "{ name: '청약·분양', url: `${SITE_URL}/subscription` }"]) expect(s).toContain(m);
    });
  });
  ```
  `subscription-layout.spec.ts`에 추가:
  ```ts
  test('모바일 390: 청약 상세 가로 넘침 없음', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/subscription/990000001');
    await expect(page.getByRole('heading', { level: 1, name: 'E2E 센트럴자이' })).toBeVisible();
    expect(await page.evaluate(() => document.scrollingElement!.scrollWidth)).toBe(390);
  });
  ```
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/subscription-detail-ssr.test.ts` → FAIL
- [ ] **Step 3: 구현** — Interfaces대로. `Card` import를 지운다.
- [ ] **Step 4: 통과 확인** — Step 2 명령 + `pnpm exec dotenv -e .env.test -- vitest run tests/components/subscription-apt-detail-ssr.test.ts tests/components/unit-supply-table-ssr.test.ts` → PASS. `pnpm lint` → 0 errors
- [ ] **Step 5: 커밋**
  ```bash
  git add 'app/(public)/subscription/[id]/page.tsx' 'app/(public)/subscription/[id]/_components/schedule-timeline.tsx' 'app/(public)/subscription/[id]/_components/unit-supply-table.tsx' 'app/(public)/subscription/[id]/_components/special-supply-breakdown.tsx' tests/components/subscription-detail-ssr.test.ts tests/e2e/subscription-layout.spec.ts
  git commit -m "feat(subscription): 청약 상세 셸, 일정(xl 가로 단계)·주택형별 공급·특별공급 섹션

  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
  ```

### Task 6: 청약 결과·시세 비교·위치·주변·FAQ·출처 섹션 (+ 공용 `NearbyApartments` section variant)

**Files:**
- Modify: `app/(public)/subscription/[id]/_components/subscription-results-section.tsx`
- Modify: `app/(public)/subscription/[id]/_components/price-comparison.tsx`
- Modify: `components/ui/nearby-apartments.tsx`(**공용, T5 상세 7곳이 씀**)
- Modify: `app/(public)/subscription/[id]/page.tsx`(위치·주변·가이드·FAQ·출처 호출부)
- Test: `tests/components/nearby-apartments-ssr.test.ts`(신규) + `tests/components/__snapshots__/nearby-apartments-ssr.test.ts.snap`(base에서 생성), `tests/components/subscription-detail-ssr.test.ts`(이어서)

**Interfaces:**
- Produces:
  ```ts
  // components/ui/nearby-apartments.tsx
  export function NearbyApartments({ items, variant = 'card' }: { items: NearbyApartment[]; variant?: 'card' | 'section' }): JSX.Element | null
  ```
  `variant="section"`: 가드 뒤 `<DetailSection id="apt" titleId="apt-h" title="🏠 주변 아파트 실거래가" caption="반경 1km">`. 목록 `ul`(divide 없음), `li` `border-t border-fill first:border-t-0`, 링크 `flex items-center justify-between gap-3 py-3`(`prefetch={false}` 유지), 이름 `min-w-0 break-keep text-sm font-semibold text-ink` + 거리 `Badge tone="brand"`(`{n}m`, 이름 뒤 `ml-2`는 Badge에 넘기지 말고 감싸는 span에), 메타 `mt-0.5 text-[13px] text-muted`, 매매 `text-sm font-bold text-ink tabular-nums`, 전세 `text-[13px] text-muted tabular-nums`. `SourceCaption ids={['molit-rtms']}` 블록 안. `'card'` 분기는 지금 JSX를 한 글자도 바꾸지 않는다.
- 결과 섹션: 가드 뒤 `<DetailSection id="results" titleId="results-h" title="청약 결과" caption={apt ? '일반공급 기준' : (SIMPLE_LABEL[category] ?? '')}>`. `th` 상수 → `whitespace-nowrap border-b border-line px-1.5 py-2 text-right text-[13px] font-medium text-muted first:text-left`, `td` → `whitespace-nowrap border-b border-fill px-1.5 py-2.5 text-right tabular-nums first:text-left`, `—` 셀 `text-muted`, 미달 `text-orange-800`(유지). 요약 상자 `rounded-card bg-fill px-[18px] py-4 text-[15px] leading-relaxed`, 큰 수치 `text-xl text-ink`, 계산 설명 `text-[13px] text-muted`. h3 상수 `mb-2 mt-5 text-[15px] font-bold text-ink`, note 상수 `mt-1.5 text-[13px] text-muted`. 하단 출처 묶음 `mt-4 border-t border-fill pt-3 text-[13px] leading-relaxed text-muted`(세 문장 그대로).
- 시세 비교(`PriceComparisonView`): `<section className="my-8 …">` → `<DetailSection titleId="price-compare-h" title={…지금 제목식…}>`(id 없음, 지금도 없음). 문장 `text-sm text-ink`, 배율 강조 `text-lg text-ink`, 신축 표 래퍼 `overflow-x-auto`(테두리 상자 → 없음), 표 `w-full min-w-[480px] text-sm`, 머리 `border-b border-line text-left text-[13px] text-muted`, 행 `border-t border-fill`, 숫자 `tabular-nums`. "비교에 많이 쓰인 주변 신축 단지" 소제목 `text-[15px] font-bold text-ink`, 카드 `rounded-card border border-fill px-3 py-2 text-sm`, 메타 `text-[13px] text-muted`. 중위가 줄 구분선 `border-fill`. 각주 3종 `text-[13px] text-muted`. `PeerCompetition`: `rounded-2xl bg-soft p-4` 상자 → `<div className="mt-5 border-t border-fill pt-5">`, h3 `text-[15px] font-bold text-ink`, 범위 캡션 `text-[13px] text-muted`, 수치 `text-[22px] font-extrabold text-ink tabular-nums md:text-2xl`, 라벨 `text-[13px] text-muted`, "분양가가 가까운 공고" `text-[13px] font-semibold text-muted`, 목록 테두리 상자 → `li` `border-t border-fill first:border-t-0 py-2.5`, 링크 `break-keep font-semibold text-brand hover:underline`, 경쟁률 `font-bold text-ink tabular-nums`. 관련 분석 링크 `text-brand`. 문구·조건·`won33`/`ratio`/`cmpRate` 그대로.
- 페이지 호출부(순서 그대로):
  - 좌표 있음: `<DetailSection id="map" titleId="map-h" title="위치"><LocationViewer …그대로 /></DetailSection>`, `<NearbyApartments items={nearbyApts} variant="section" />`, `<NearbySubway data={subway} variant="section" />`, `<NearbyInfra categories={infra} variant="section" />`.
  - 좌표 없음: `<Block standalone className="py-8 text-center text-sm text-muted md:mt-9">위치 정보가 없어 주변 실거래가·편의시설 정보를 제공하지 않습니다.</Block>`.
  - `<RelatedGuides pageKey="subscription" variant="section" />`, `{subscriptionFaq && <Faq items={subscriptionFaq} variant="block" />}`, `<MainSourceBlock id={subscriptionSource(notice.category)} variant="section" />`(본문 끝 자리 유지, PR4와 같음).

- [ ] **Step 1: base 스냅샷 먼저** — `nearby-apartments-ssr.test.ts`를 **구현 전에** 작성한다.
  ```ts
  const A = [{ id: 7n, name: '래미안 아주긴단지이름퍼스티지', distanceMeters: 320, region: '서울 강남구', builtYear: 2009, households: 1234, saleLastPrice: 250000, jeonseLastDeposit: 120000 }, { id: 8n, name: 'B', distanceMeters: 900, region: '서울', builtYear: null, households: null, saleLastPrice: null, jeonseLastDeposit: null }] as unknown as NearbyApartment[];
  it('기본(card) 출력은 base와 같다(T5 상세 보호)', () => expect(r(createElement(NearbyApartments, { items: A }))).toMatchSnapshot());
  it('빈 목록은 두 variant 모두 null', () => { expect(r(createElement(NearbyApartments, { items: [] }))).toBe(''); expect(r(createElement(NearbyApartments, { items: [], variant: 'section' }))).toBe(''); });
  ```
  `pnpm exec dotenv -e .env.test -- vitest run tests/components/nearby-apartments-ssr.test.ts` → PASS(스냅샷 파일 생성). 스냅샷 파일을 지금 상태로 커밋 대상에 넣는다(수정 금지).
- [ ] **Step 2: 실패하는 테스트 작성** — 같은 파일에 section 케이스, `subscription-detail-ssr.test.ts`에 결과·시세·페이지 케이스.
  ```ts
  it('section: DetailSection id="apt" + 반경 caption + 행 구분선 + brand 거리 배지', () => {
    const h = r(createElement(NearbyApartments, { items: A, variant: 'section' }));
    expect(h).toContain('<section id="apt" aria-labelledby="apt-h"'); expect(h).toContain('🏠 주변 아파트 실거래가</h2>'); expect(h).toContain('>반경 1km</p>');
    for (const c of ['border-t border-fill first:border-t-0', 'bg-brand-soft text-brand-strong', 'text-[13px] text-muted', 'tabular-nums']) expect(h).toContain(c);
    expect(h).toContain('href="/apt/7"'); expect(h).toContain('서울 강남구 · 2009년 · 1,234세대');
    for (const bad of ['var(--color-', 'text-xs', 'divide-y']) expect(h).not.toContain(bad);
  });
  ```
  ```ts
  describe('결과·시세 섹션', () => {
    it('SubscriptionResultsSection: DetailSection #results, caption, 토큰 표, 문구 그대로', () => {
      const h = r(createElement(SubscriptionResultsSection, { data: RESULTS_APT, category: 'APT' }));   // subscription-results-section-ssr의 buildResultsView 픽스처 재사용
      expect(h).toContain('<section id="results" aria-labelledby="results-h"'); expect(h).toContain('>일반공급 기준</p>');
      for (const c of ['text-[13px] font-medium text-muted', 'border-b border-fill', 'rounded-card bg-fill']) expect(h).toContain(c);
      for (const bad of ['var(--color-', 'text-[12.5px]', 'text-xs', 'rounded-2xl']) expect(h).not.toContain(bad);
    });
    it('PriceComparisonView: DetailSection 제목, 경쟁률은 블록 안 구분선 + h3, 상자 없음', () => {
      const h = r(createElement(PriceComparisonView, { local: { median: 61100, count: 5338, label: '연수구' }, peers: PEERS, guide: { slug: 'g', title: '분양가는 주변 시세보다 정말 쌀까' } }));  // PEERS: price-comparison-ssr 픽스처
      expect(h).toContain('aria-labelledby="price-compare-h"'); expect(h).toContain('>같은 연수구 실거래 시세</h2>');
      expect(h).toMatch(/mt-5 border-t border-fill pt-5"><h3[^>]*>같은 가격대 공고 경쟁률</);
      for (const bad of ['rounded-2xl', 'my-8', 'var(--color-', 'text-xs']) expect(h).not.toContain(bad);
    });
    it('빈 결과는 렌더하지 않음', () => expect(r(createElement(SubscriptionResultsSection, { data: null, category: 'APT' }))).toBe(''));
  });
  it('페이지: 공용 섹션은 section variant, FAQ block, 좌표 없음 Block standalone', () => {
    for (const m of ['<NearbyApartments items={nearbyApts} variant="section" />', '<NearbySubway data={subway} variant="section" />', '<NearbyInfra categories={infra} variant="section" />', '<RelatedGuides pageKey="subscription" variant="section" />', '<Faq items={subscriptionFaq} variant="block" />', 'variant="section" />', 'id="map" titleId="map-h" title="위치"', '<Block standalone', '위치 정보가 없어 주변 실거래가·편의시설 정보를 제공하지 않습니다.']) expect(s).toContain(m);
    expect(s).not.toContain('var(--color-');
  });
  ```
- [ ] **Step 3: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/nearby-apartments-ssr.test.ts tests/components/subscription-detail-ssr.test.ts` → FAIL(section 케이스들), 스냅샷 케이스는 PASS
- [ ] **Step 4: 구현** — Interfaces대로. `Card` import 정리.
- [ ] **Step 5: 통과 확인** — Step 3 명령 → 전부 PASS(**스냅샷 갱신 플래그 `-u` 금지**). `pnpm exec dotenv -e .env.test -- vitest run tests/components/subscription-results-section-ssr.test.ts tests/components/price-comparison-ssr.test.ts` → PASS. `pnpm lint` → 0 errors. `pnpm seed:e2e && pnpm exec dotenv -e .env.test -- playwright test tests/e2e/subscription-results.spec.ts tests/e2e/subscription-layout.spec.ts --workers=1` → PASS
- [ ] **Step 6: 커밋**
  ```bash
  git add 'app/(public)/subscription/[id]/_components/subscription-results-section.tsx' 'app/(public)/subscription/[id]/_components/price-comparison.tsx' components/ui/nearby-apartments.tsx 'app/(public)/subscription/[id]/page.tsx' tests/components/nearby-apartments-ssr.test.ts tests/components/__snapshots__/nearby-apartments-ssr.test.ts.snap tests/components/subscription-detail-ssr.test.ts
  git commit -m "feat(subscription): 청약 결과·시세 비교·위치·주변·FAQ·출처 섹션, NearbyApartments section variant

  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
  ```

### Task 7: 상세 사이드바 — 청약 정보·공고 바로가기 블록

**Files:**
- Modify: `app/(public)/subscription/[id]/_components/subscription-sidebar.tsx`
- Test: `tests/components/subscription-detail-ssr.test.ts`(이어서)

**Interfaces:**
- Produces: `export function SubscriptionSidebar({ notice }: { notice: SubscriptionDetail }): JSX.Element` — 시그니처·`info` 행(총 공급·접수기간·당첨발표·입주예정 + 있으면 문의)·조건 그대로.
- 마크업: 바깥 `sticky top-24 flex flex-col gap-2.5 lg:gap-3`. 블록 공통 `border-y border-line bg-surface md:rounded-section md:border`(PR4 `SIDEBAR_BLOCK`과 같은 값, 이 파일 안 상수) + `px-4 py-4 md:p-[18px]`. 모바일에서 첫 블록 위 `mt-2.5`(본문 마지막 블록과 10px 간격, lg부터 `lg:mt-0`).
  - 청약 정보: 머리 `flex items-center justify-between` + `h3 text-[15px] font-bold text-ink` + `Badge tone="neutral"`(`LH`/`청약홈` 그대로). 행 `flex items-start justify-between gap-3 border-t border-fill py-3 text-sm first:border-t-0`, 라벨 `shrink-0 text-[13px] text-muted`, 값 `break-keep text-right font-bold text-ink tabular-nums`.
  - 공고 바로가기(지금 조건): `h3` 같은 클래스, 링크는 `mt-2.5 flex flex-col gap-2`. `공고문 원문 보기` = `block rounded-field bg-brand px-4 py-3 text-center text-sm font-bold text-white transition-colors hover:bg-brand-strong`, `분양 홈페이지` = `block rounded-field border border-line bg-surface px-4 py-3 text-center text-sm font-bold text-ink transition-colors hover:bg-fill`. `externalHref`·`target`·`rel` 그대로.

- [ ] **Step 1: 실패하는 테스트 작성**
  ```ts
  describe('SubscriptionSidebar', () => {
    const n = { ...notice('APT', {}), source: 'APPLYHOME', totalSupply: 592, tel: '15513300', moveInYm: '203001', noticeUrl: 'https://www.applyhome.co.kr/x', homepage: 'example.com' } as unknown as SubscriptionDetail;
    it('흰 블록 2개, 행 문구·값 그대로, 1차/2차 버튼', () => {
      const h = r(createElement(SubscriptionSidebar, { notice: n }));
      expect(h).toContain('sticky top-24'); expect(h.match(/md:rounded-section md:border/g)).toHaveLength(2);
      for (const t of ['>청약 정보</h3>', '>청약홈<', '>총 공급<', '>592세대<', '>접수기간<', '>2026-11-23 ~ 2026-11-25<', '>당첨발표<', '>입주예정<', '>2030.01<', '>문의<', '>15513300<', '>공고 바로가기</h3>']) expect(h).toContain(t);
      expect(h).toMatch(/class="[^"]*bg-brand[^"]*text-white[^"]*hover:bg-brand-strong[^"]*"[^>]*>공고문 원문 보기</);
      expect(h).toMatch(/href="https:\/\/example\.com"[^>]*class="[^"]*border border-line bg-surface[^"]*"[^>]*>분양 홈페이지</);
      for (const bad of ['var(--color-', 'rounded-xl', 'rounded-card']) expect(h).not.toContain(bad);
    });
    it('링크가 없으면 바로가기 블록 없음', () => {
      const h = r(createElement(SubscriptionSidebar, { notice: { ...n, noticeUrl: null, homepage: null } as SubscriptionDetail }));
      expect(h).not.toContain('공고 바로가기'); expect(h.match(/md:rounded-section md:border/g)).toHaveLength(1);
    });
  });
  ```
  (`externalHref('example.com')` 결과가 `https://example.com`인지 `lib/external-href.ts`로 확인하고 기대값을 맞춘다. 속성 순서는 렌더 결과에 맞춰 정규식 한 형태만 남긴다.)
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/subscription-detail-ssr.test.ts` → FAIL
- [ ] **Step 3: 구현** — Interfaces대로. `Card` import 삭제.
- [ ] **Step 4: 통과 확인** — Step 2 명령 → PASS. `pnpm lint` → 0 errors
- [ ] **Step 5: 커밋**
  ```bash
  git add 'app/(public)/subscription/[id]/_components/subscription-sidebar.tsx' tests/components/subscription-detail-ssr.test.ts
  git commit -m "feat(subscription): 청약 상세 사이드바 흰 블록, 공고문 1차 버튼

  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
  ```

### Task 8: 전체 검증(스펙 §6)

**Files:** 코드 변경은 없다. 실패하면 원인 태스크로 돌아가 고친다.

- [ ] **Step 1: 정적 검사** — `pnpm lint && pnpm exec tsc --noEmit` → 0 errors. `grep -rn "var(--color-\|rounded-xl\|rounded-2xl" 'app/(public)/subscription' --include='*.tsx' | grep -v opengraph-image` → 0건(OG 이미지는 스펙 §1 제외). `grep -rn "STATUS_TONE" app lib` → 정의 + 게시판 1곳.
- [ ] **Step 2: 유닛·통합** — `pnpm test` → 전부 PASS. briefing 병렬 집계 flake(기존부터 잔존)는 단독 재실행으로 구분한다.
- [ ] **Step 3: 빌드** — `pnpm build` → 성공(ci.yml에 build가 없어 여기서만 잡힌다. 클라이언트 `subscription-sort-chips.tsx`·필터 패널이 서버 전용 `lib/subscription.ts`(prisma import)를 끌어오지 않는지 — 지금 패널은 `SUBSCRIPTION_CATEGORIES`를 import하므로 기존과 같은 경계인지 확인).
- [ ] **Step 4: e2e** — `pnpm seed:e2e && pnpm test:e2e:local` → 전부 PASS. `subscription-layout`(새 4개), `subscription-nav`, `subscription-results`, `apt-detail`(이 지역 청약), `mobile-nav`를 특히 본다. 실패하면 셀렉터를 역할·텍스트 기준으로 고친다. 문구는 바꾸지 않는다.
- [ ] **Step 5: 실데이터 스크린샷** — 운영 DB 읽기 전용 터널로 로컬 dev(메모리 `feedback_readonly_tunnel_qa`: env 파일 `.env.qa.local`, 시작 전 UPDATE가 25006으로 막히는지 확인). Playwright MCP로 **1280·1024·768·390** 전체 페이지: `/subscription`, `/subscription?status=open`, 접수중 APT 상세 1건(가능하면 송도 대광로제비앙 모아엘가 — 목록에서 이름으로 찾아 id 확보), 임대 공고 상세 1건(`category=pblpvt`), 좌표 없는 공고 상세 1건, 청약 결과가 있는 마감 APT 상세 1건. 목록·상세 1280·390 네 장은 시안 네 파일과 나란히 비교한다.
  - 확인 항목:
    - (a) 390에서 모든 경로 `document.scrollingElement.scrollWidth === 390`. 긴 공고명, 3칸 금액, 히어로 금액, 공고 배지 줄이 줄바꿈된다. 표(결과·신축 비교·특별공급)는 블록 안에서만 가로 스크롤된다.
    - (b) 목록 768·1024에서 행은 이름 아래 3칸 격자, 1280에서만 오른쪽 3열(190/130/90). 범례는 md부터, 정렬 칩은 md부터 건수 줄 오른쪽, 모바일 시트에는 정렬이 남아 있다.
    - (c) 같은 날 같은 공고의 상태 색이 홈 주간 보드·목록·상세·아파트 상세 "이 지역 청약"에서 같다(오늘 마감 빨강, D-1 노랑, D-2+ 파랑, 예정 보라, 마감 회색). 홈 보드의 `접수시작`(초록)은 보드에만 나온다.
    - (d) 상세 1280: 일정이 가로 단계(세부 지역 펼침 공고는 세로), 사이드바 sticky가 스크롤 끝까지 붙어 있고 FAQ·메인 출처와 겹치지 않는다. 1024: 사이드바 280. 768: 한 열, 사이드바가 본문 아래.
    - (e) 필터(시도 셀렉트, 유형 칩, 접수 상태 칩)·정렬 칩·페이지 이동·모바일 시트 초기화/조회가 지금과 같은 URL을 만든다.
    - (f) 다른 템플릿 불변: `/finance` FAQ 카드 모양, 병원 상세 하나의 "주변 아파트 실거래가" 카드 모양, 홈 주간 보드를 1280에서 한 장씩.
  - 키보드: 필터 칩·셀렉트·정렬 칩·행 링크·페이지 번호·사이드바 버튼을 Tab으로 이동해 포커스 링과 칩 `aria-pressed`를 확인한다.
  - 끝나면 터널과 dev 서버를 끄고 `.env.qa.local`을 지운다.
- [ ] **Step 6: 대비** — Playwright `getComputedStyle`로 실제 색을 읽어 계산한다. §2.1 표에 있는 쌍(`sub-*` 6쌍, `muted`/`surface` 5.11, `brand`/`surface`, 흰/`brand` 5.87, `brand-strong`/`brand-soft` 7.45, `ink-sub`/`fill`)은 표 값을 인용하고, 새 쌍 — 범례 캡션 `muted`/`bg`(4.69), 일정 라벨 `ink-sub`/`surface`, 요약 상자 `ink`·`muted`/`fill`, 특별공급 합계 행 `ink`/`fill-subtle`, 미달 `orange-800`/`surface`, 행 호버 `muted`/`fill-subtle` — 은 계산해 4.5 이상인지 PR 본문에 적는다.
- [ ] **Step 7: 결과 보고** — 스크린샷(시안 대조 포함)과 위 체크 결과를 보고하고 승인을 기다린다. PR base는 그때의 스택 머리. 머지는 곧 배포이므로 앞 PR 머지·rebase와 사용자 승인 전에는 머지하지 않는다.

---

## 시안과 다른 문구(운영 유지) — 컨트롤러 결정용

| # | 위치 | 시안 | 운영(유지) |
|---|---|---|---|
| 1 | 목록 행 데스크톱 | 표 머리 줄 `공고 · 접수기간 · 분양가 · 총 공급`, 셀엔 값만 | 머리 줄 없음, 칸마다 운영 라벨(`접수기간` · `분양가`/`공급금액` · `총 공급`/`전용면적`). 행마다 라벨이 달라 고정 머리 줄은 임대·면적 폴백 행에서 거짓이 된다 |
| 2 | 목록 모바일 접수기간·금액 | `12.08~12.08` · `17.51억~`(축약) | `2026-12-08 ~ 2026-12-08` · `17.51억~47.86억`(줄바꿈 허용) |
| 3 | 목록 모바일 필터 | sticky 줄 `필터` + `전체 상태`·`접수중`·`예정`·`마감` 칩, `마감임박순 ▾` | 흰 줄 `필터`(+개수) 버튼 → 바텀시트(정렬 포함, `필터 초기화`·`조회`). 정렬 칩은 md부터 |
| 4 | 범례 | `오늘 마감`·`D-1`·`접수중 D-2 이상`·`접수시작`·`예정`·`마감`, 모바일엔 없음 | `접수시작` 뺀 5개(목록·상세의 `deriveStatus`는 접수시작을 만들지 않아 범례에 없는 색이 됨), md부터. 범례 문구 자체는 운영에 없던 새 문구(스펙 §2.1 지시) |
| 5 | 페이지 이동 | `이전 1 2 3 다음 마지막 312` 칩, 건수·출처와 한 줄 | 공용 `Pagination`(`N건 중 a–b 표시중` 포함) 그대로, 출처는 그 아래 줄 |
| 6 | FAQ 질문 | `청약 공고는 어디서 가져오나요?` 외 3개 | 목록 `resolveFaq('subscription')`, 상세 `composeDetailFaq(...)` 운영 문항 |
| 7 | 상세 빵부스러기 | `홈 › 청약 목록 › 송도 대광로제비앙 모아엘가` | 없음(지금도 화면엔 없음, JSON-LD만 `청약·분양`). PR4 상세도 넣지 않았다 |
| 8 | 히어로 수치 | `접수기간 12.07 ~ 12.09` · `당첨 발표 12.15` | `11.23~11.25`(`formatReceiptPeriodShort`, 운영 포맷) · 라벨 `당첨발표` · `2026-12-15`(`formatDate`) |
| 9 | 일정 현재 단계 | `일반공급 1순위 · 오늘` + brand 점, 지난 단계 `#9DB4EC` | 진행 표시 없음(새 날짜 계산 + 6시간 ISR로 "오늘"이 틀릴 수 있음). 점은 모두 중립 |
| 10 | 일정 계약 값 | `12-28 ~ 12-30` | `2026-12-28 ~ 2026-12-30`(`formatDate`) |
| 11 | 주택형 모바일 메타 | `공급 33평 · 일반 63 · 특별 129`, 3.3㎡당은 금액 아래 | `공급 33평` · `일반 63세대` · `특별 129세대` · `3.3㎡당 2,666만원` 한 줄(문구 그대로) |
| 12 | 특별공급 모바일 | 가로 스크롤 표(`신혼`·`기관`·`노부모` 축약 머리) + `← 옆으로 밀어 보기` | 데스크톱 전용 섹션 + 모바일은 주택형 카드 안 `특별공급 유형별 보기` 접힘(운영 그대로), 머리 문구 원문 |
| 13 | 시세 모바일 | `12개월 아파트 매매 중위가`, `비교 공고 1순위 해당지역 중간값`, 각주 축약 | 운영 문장 전체(`최근 12개월 …`, `… 경쟁률 중간값`, 각주 두 문장) |
| 14 | 위치 모바일 | `위치 · 근처 지하철역` 한 섹션 | `위치` / `🚇 근처 지하철역` 두 섹션(섹션 합치지 않음) |
| 15 | 주변 아파트 제목 | (시안에 없음) | `🏠 주변 아파트 실거래가` + caption `반경 1km`(지금 h2 안 `· 반경 1km`를 caption으로 옮기며 가운뎃점만 뺌 — PR4 D7과 같은 처리) |
| 16 | 사이드바 모바일 | `청약 정보`에 입주예정·문의만, `공고문 원문 보기`는 하단 고정 버튼 | 모든 행 유지, 공고 바로가기 블록 그대로(본문 아래) |

표현만 바뀌고 문구는 그대로인 항목: 상태 배지가 초록/파랑/회색에서 §2.1 팔레트로, 배지 순서가 유형→상태에서 상태→유형으로, 유형 배지가 파랑에서 중립 회색으로 바뀐다. 건수 숫자는 파랑에서 ink로, 사이드바 `공고문 원문 보기`는 회색 면에서 1차(brand) 버튼으로, `분양 홈페이지`는 2차(흰 면 + 선) 버튼으로 바뀐다. 12px 캡션·각주는 13px로 커진다.

시안에서 들여오지 않거나 바꿔 들여오는 비문구 결정(컨트롤러 확인 권장, 구현은 진행):
- **상태 톤 중앙화 범위:** lib `subscriptionStatusTone`을 목록·상세·주변 청약이 쓴다. 홈 `boardBadgeTone`은 입력(`BoardTone`+`접수시작` 문구)이 달라 그대로 두고, 게시판 `STATUS_TONE`은 비공개·스펙 제외라 PR12까지 둔다.
- **`FacilityListLayout` 미사용:** 청약 목록은 조회가 `SubscriptionList` 안에 있고 범례·정렬 칩 자리가 필요해, PR5 셸을 고치지 않고 같은 클래스 값으로 페이지에 직접 그린다.
- **히어로 핵심 수치:** 시안대로 4칸을 넣는다. 값은 모두 이 페이지(사이드바·주택형 표)나 목록 행에 이미 있는 값이라 데이터 추가가 아니다. 사이드바 행은 그대로 둬서 데스크톱에서 일부 값이 두 번 보인다(시안 데스크톱도 같음).
- **메인 데이터 출처 위치:** 시안 데스크톱은 사이드바, 운영은 본문 끝. PR4와 같은 이유(sticky 상자가 길어짐, 섹션 순서)로 본문 끝에 둔다.
- **일정 가로 단계는 xl부터:** 1024에서 본문 약 676px ÷ 7단계 ≈ 96px라 날짜 범위가 3줄로 깨진다. 세부 지역 날짜 펼침이 있는 공고는 항상 세로.
