# 디자인 B안 PR3 — 실거래 목록(`/list`)·허브(`/apt`·`/officetel`·`/villa`) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `/list`와 실거래 허브 3개를 B안 T2 시안의 레이아웃으로 바꾼다. 목록은 흰 페이지 머리 띠 + 260px 필터 사이드바 블록 + 데스크톱 표 형태 행 목록(모바일은 꽉 찬 행) + 흰 모바일 필터 줄이 된다. 허브는 흰 머리 띠 + 데스크톱 3열 카드 / 모바일 한 블록 안 꽉 찬 행 + 블록형 FAQ가 된다. 문구·섹션·섹션 순서·필터·정렬 동작·데이터·무한 스크롤·광고 비표시는 그대로 둔다.

**Architecture:** 첫 사용처가 넷(목록 + 허브 3)인 `PageHeader`를 `components/ui`에 만든다. 목록 행은 `LIST_ROW_GRID` 상수 하나를 머리 행과 각 행이 같이 쓴다. 가격 셀 묶음은 md 미만에서 3열 그리드이고, md 이상에서는 `md:contents`로 풀려 행 그리드의 열이 된다. 이렇게 해서 DOM을 한 벌만 그린다. 정렬 칩은 데스크톱에서만 결과 머리줄로 옮긴다(`ListSortChips`). 모바일 시트에서는 기존 위치(필터 패널 안)를 유지한다. 허브는 PR2의 `Section`/`Block`을 재사용한다. FAQ는 `variant="block"`을 허브에서만 켜서, `CategoryFaq`/`Faq`를 쓰는 다른 20여 페이지는 바뀌지 않게 한다.

**Tech Stack:** Next.js 15 App Router, Tailwind v4 `@theme` 유틸리티, `cn`(clsx + tailwind-merge), lucide-react, vitest `renderToStaticMarkup` SSR 테스트(node 환경, `globalThis.React` shim + `createElement`, testing-library 없음), Playwright e2e.

**Spec:** `docs/superpowers/specs/2026-12-08-design-system-b-rollout.md` (§1 범위, §2 토큰, §3 공통 컴포넌트, §4 T2, §5 PR3 "필터 사이드바·행 목록·모바일 필터 시트", §6 검증)

**시안(레이아웃 기준):** `/private/tmp/claude-501/-Users-jiyeonjeong-project-imjang-on/81c23a34-d97f-409c-ba63-e6a7c718bf67/scratchpad/canvas/project/` 아래 `B-List-Desktop.dc.html`(1280), `B-List-Mobile.dc.html`(390, 아래쪽에 필터 시트), `B-T2-Hub-Desktop.dc.html`, `B-T2-Hub-Mobile.dc.html`. 구현자는 태스크마다 해당 마크업을 열어 간격과 크기를 맞춘다. 목록 시안의 캡션색 `#6b7684`는 승인 토큰 `text-muted`(#646F7C)로 바꿔 쓴다. **시안 문구가 운영과 다르면 운영 문구를 유지한다.** 차이 목록은 문서 끝 "시안과 다른 문구(운영 유지)"에 있다.

**Branch:** `feat/design-b-list` (이미 체크아웃됨, main = edf208e, PR2 머지 완료)

## Global Constraints

- 범위는 레이아웃과 표현만이다(스펙 §1). 문구, 섹션, 섹션 순서, 데이터, 필터 항목과 동작, 정렬 항목과 동작(URL 파라미터·`page` 삭제·`router.push` 경로), 무한 스크롤(`AUTO_MAX=3`·`AD_INTERVAL=8`·`/api/list`), 링크 href는 그대로 둔다. 기존 테스트의 문구 단언은 수정하지 않는다. 깨지면 구현이 틀린 것이다.
- 광고는 계속 렌더하지 않는다. `infinite-property-list.tsx`의 `entry.type === 'ad' ? null`과 주석 처리된 `AdSlot` import는 그대로 둔다. `ad-slot.tsx`는 스타일만 §3 규칙(회색 점선 + "광고" 라벨)으로 바꾼다. 사이드바 아래의 주석 처리된 광고 블록은 건드리지 않는다.
- 색은 PR1 유틸리티만 쓴다(`bg`, `surface`, `fill`, `fill-subtle`, `line`, `ink`, `ink-sub`, `muted`, `brand`, `brand-strong`, `brand-soft`, `deal-*`). 수정하는 줄에서는 `var(--color-*)` 표기와 하드코딩 hex(`#eff6ff`, `#fbbf24` 등)를 유틸리티로 바꾼다. 손대지 않는 줄은 그대로 둔다(PR12 몫). 예외는 PR1 `Chip`의 `#C3D3F7` 하나다.
- 활성 칩과 정렬은 PR1 `Chip`(brand-soft 면 + brand-strong 글자 + 안쪽 `#C3D3F7`)을 쓴다. 검정 면으로 활성을 표시하지 않는다. 비활성 정렬 칩(데스크톱 결과 머리줄)은 흰 면 + `ring-1 ring-inset ring-line`이다.
- radius: 섹션 블록 `rounded-section`(20), 허브 카드·상자 `rounded-card`(14), 입력·셀렉트·버튼 `rounded-field`(10), 칩 `rounded-chip`(8), 태그 `rounded-tag`(6). 슬라이더 트랙·핸들·개수 점처럼 원형인 것은 `rounded-full`을 유지한다.
- 표면에는 그림자를 쓰지 않는다(슬라이더 핸들의 `shadow-md`도 뺀다). 그림자는 역 검색 드롭다운의 `shadow-overlay` 하나뿐이다. 블록 안 구분선은 `border-fill`이다.
- 모바일(md 미만): 블록은 좌우를 꽉 채우고(`border-y`), 블록 사이는 10px 회색(`mt-2.5`)이다. 출처 캡션처럼 블록 밖 글자는 `px-4`로 들인다.
- 한글 본문은 14px 이상이다. 13px(`text-[13px]`)은 캡션·라벨·메타(주소 줄, 가격 라벨, 거래 건수 줄, 출처, 가격 기준 문구)에만 쓴다. 12px(`text-xs`)은 `Badge` 태그와 숫자 개수 점에만 쓴다.
- 숫자 열과 건수에는 `tabular-nums`를 붙인다.
- 이모지 교체는 PR11 몫이다. 필터 패널의 🚇와 ✕는 지우지 않는다. 시안이 모바일 "필터" 버튼에 아이콘을 넣었으므로 lucide `SlidersHorizontal`(aria-hidden)을 더한다. 버튼 이름은 "필터"(+개수) 그대로다.
- 허브 개수 배지는 운영 형식 `{txCount12m}건`(예: "3103건", 천 단위 구분 없음)을 유지한다.
- WCAG 2.1 AA: 이 PR에서 새로 생기는 쌍은 `muted`/`fill-subtle`(목록 머리 행), `brand-strong`/`brand-soft`(7.45), `deal-*`/`deal-*-bg`(§2.1), `ink-sub`/`fill`이다. 표에 없는 쌍은 Task 5에서 계산해 PR 본문에 적는다.
- 커밋은 태스크마다 한다. `git add`에는 파일 이름을 지정한다(미추적 `.claude/agents/`, `.github/agents/`, `.github/hooks/`, `docs/adsense/audit-2026-10/`, 기존 plans/specs 파일이 섞이지 않게). 커밋 메시지 끝에 빈 줄을 두고 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`를 붙인다.
- 유닛 실행 명령은 `pnpm exec dotenv -e .env.test -- vitest run <파일>`이다. 완료 전에 `pnpm lint`를 반드시 돌린다. typecheck는 미사용 import(`Card`, 옛 `TYPE_LABEL` 사용 방식 등)를 잡지 못한다.

## Review Focus

1. **390px 가로 넘침(PR1 이월 결함):** 지금 `/list` 390px에서 카드 안 한 줄이 넘쳐 `scrollWidth`가 400이다. 원인 후보는 오른쪽 요약 상자(`flex-row … whitespace-nowrap`로 "12개월 거래 N건"과 "매매 N건 전세 N건 월세 N건"을 한 줄에 둠)와 `min-w-[8rem]` 가격 상자다. 새 행은 `grid-cols-3`·`min-w-0`·`flex-wrap`이고 월세 값은 기존 `<wbr>` 분리를 유지한다. Task 3 테스트가 클래스를 고정하고, 새 e2e(390, `document.scrollingElement.scrollWidth === 390`)와 Task 5 실데이터 실측이 결과를 확인한다.
2. **정렬이 두 번 보이거나 사라지는 경우:** 데스크톱은 결과 머리줄에만 정렬 칩이 있어야 한다(사이드바 패널은 `showSort={false}`). 모바일은 시트 안 패널에만 있어야 한다(`ListSortChips`는 `hidden md:flex`). e2e `가격 높은순 .first()`(1280)는 머리줄 칩을 누르게 된다. Task 1·2 테스트가 `data-show-sort`와 `hidden md:flex`를 단언한다.
3. **머리 행과 행의 열 어긋남:** 머리 행과 각 행은 같은 `LIST_ROW_GRID` 문자열을 써야 한다. 가격 셀 래퍼의 `md:contents`가 빠지면 가격 3칸이 한 열에 몰린다. Task 3 테스트가 두 곳 모두 `LIST_ROW_GRID`를 포함하는지와 `md:contents`를 단언한다.
4. **거래유형 필터 흐림과 빈 셀:** `deal=sale`이면 전세·월세 셀은 `opacity-40`이다(기존 동작). 거래가 0건인 유형은 지금은 상자를 숨기지만, 표에서는 열을 비울 수 없어 `-`(aria-hidden)를 둔다. Task 3 테스트가 두 경우를 단언한다.
5. **허브 빈 목록(DB 일시 장애 → `[]`):** 페이지가 죽지 않고 "TOP 0" 제목과 빈 블록만 나와야 한다(기존 폴백). FAQ `variant` 기본값은 `'cards'`이므로 허브 밖 `CategoryFaq`(childcare·school·hospital·pharmacy·urban·finance·subscription·jeonse-guarantee)와 상세 `Faq`는 바뀌지 않아야 한다. Task 4 테스트가 `[]` 렌더와 기본 variant 마크업을 단언한다.

---

## 섹션 매핑표 (시안 → 현재 파일 → 바꾸는 것)

| # | 시안 부분 | 현재 파일 | 변경(클래스·구조만) | Task |
|---|---|---|---|---|
| L1 | 목록 머리 띠(breadcrumb·eyebrow·h1·설명) | `list/page.tsx` | 흰 카드(`rounded-card p-7`) → 전폭 흰 띠 `PageHeader`. breadcrumb 13px muted. eyebrow 13px bold brand. h1 25/32 800 | 1 |
| L2 | 모바일 필터 줄 | `list/_components/mobile-filter-sheet.tsx`, `list/page.tsx` | 컨테이너 밖 전폭 흰 줄(`border-b`). 버튼 brand 면 → 흰 칩 + 테두리 + `SlidersHorizontal`. 개수 점 brand-soft/brand-strong | 1 |
| L3 | 필터 사이드바 블록 | `list/page.tsx` | 280px 카드 → 260px `rounded-section` 블록, `px-5 pt-1.5 pb-3.5`. sticky·max-h 스크롤 유지 | 1 |
| L4 | 필터 그룹(주거·거래·지역·역·가격·면적) | `list/_components/list-filter-panel.tsx`, `price-range-slider.tsx` | `gap-6` → 그룹마다 `border-t border-fill py-3 md:py-4`(첫 그룹 무선). 셀렉트·입력 `rounded-field h-11 md:h-[42px]` + brand 포커스. 가격 기준 13px muted. 슬라이더 fill 트랙 + brand 구간 + 흰 핸들 brand 링 | 2 |
| L5 | 결과 머리줄(검색 결과 N건 + 정렬 칩) | `list/_components/property-list.tsx`, 신규 `list-sort-chips.tsx` | 흰 카드 → 바탕 위 글자줄. 건수 파랑 → ink `tabular-nums`. 데스크톱 오른쪽에 `ListSortChips`, 사이드바 패널에서 정렬 그룹 숨김 | 2 |
| L6 | 행 목록 블록 + 머리 행 | `list/_components/infinite-property-list.tsx`, `property-list-card.tsx` | 카드 사이 `gap-3` → 한 `Block` 안 행(`border-b border-fill`). 데스크톱 머리 행(`bg-fill-subtle`, aria-hidden) + 5열 그리드. 모바일 꽉 찬 행: 이름 + 오른쪽 유형 태그, 주소 캡션, 가격 3열, 거래 건수 캡션 줄 | 3 |
| L7 | 유형 태그 | `property-list-card.tsx` | `Badge tone="blue"` → `tone="neutral"` | 3 |
| L8 | 인피드 광고 자리 | `list/_components/ad-slot.tsx` | 노란 SPONSORED → 행 사이 회색 점선 상자 + "광고". **계속 렌더하지 않음** | 3 |
| L9 | 더보기·다시 시도·종료 문구 | `infinite-property-list.tsx` | 버튼 `rounded-field border-line bg-surface text-brand`. 모바일 `px-4` | 3 |
| L10 | 빈 결과·스켈레톤 | `property-list.tsx`, `list-skeleton.tsx` | 카드 → `Block` 한 덩어리(모바일 꽉 참) | 3 |
| L11 | 출처 캡션 | `list/page.tsx`, 허브 3개 | `SourceCaption className="px-4 md:px-0"` | 1·4 |
| L12 | 모바일 필터 시트 | `mobile-filter-sheet.tsx`(+ L4) | 시트 본체(`BottomSheet`, PR1)는 그대로. 안의 그룹 구분선·필드는 L4가 처리. 푸터 "필터 초기화"·"조회" 유지 | 1·2 |
| H1 | 허브 머리 띠 | `apt/page.tsx`, `officetel/page.tsx`, `villa/page.tsx` | `py-16` 섹션 안 h1 → `PageHeader`(breadcrumb·eyebrow 없음) | 4 |
| H2 | 거래 많은 단지 TOP N | 허브 3개, `_components/property-card.tsx` | h2 + `grid gap-4 md:grid-cols-3` → `Section`(데스크톱 `md:mt-8`, 모바일 띠 `pb-0`) + `-mx-4 md:mx-0 md:grid md:grid-cols-3 md:gap-3`. 카드: md 이상 `rounded-card border-line p-5 min-h-[186px]`, md 미만 꽉 찬 행 `border-t border-fill px-4 py-4`. 거래유형 라벨 → deal 태그. 건수 배지 `tone="brand"` | 4 |
| H3 | 자주 묻는 질문 | `_components/faq.tsx` | 허브만 `variant="block"`: `Section` + `Block md:px-6 md:py-1` 안 행(`border-t border-fill`). 기본 `'cards'`는 그대로 | 4 |
| — | 헤더·푸터·`BottomSheet` | — | 없음(PR1) | — |

**행 목록 판단(시안 표 vs 데이터):** 시안 5열(단지 / 매매 / 전세 / 월세 / 12개월 거래)은 모두 `PropertyListItem`에 이미 있다(`saleLastPrice ?? saleAvgPrice12m`, `jeonseLastDeposit ?? jeonseAvgDeposit12m`, `wolseLastDeposit`·`wolseLastRent`, `txCount12m`, 유형별 `*Count12m`). 새 데이터 없이 시안 표를 따른다. 셀 값은 지금 카드의 계산식을 그대로 쓴다.

**`PropertyCard`·`PropertyListCard` 사용처:** `PropertyCard`는 `/apt`·`/officetel`·`/villa` 허브에서만 쓰인다(금융 상세는 별도 `DiscoveryPropertyCard`). `PropertyListCard`·`ListFilterPanel`·`MobileFilterSheet`는 `/list`에서만 쓰인다(다른 목록의 필터 시트는 각자 컴포넌트). 그래서 바뀌는 화면은 이 네 라우트뿐이다.

---

### Task 1: `PageHeader` + 목록 페이지 뼈대(머리 띠·사이드바 블록·모바일 필터 줄)

**Files:**
- Create: `components/ui/page-header.tsx`
- Modify: `app/(public)/list/page.tsx`
- Modify: `app/(public)/list/_components/mobile-filter-sheet.tsx`(루트 div와 트리거 버튼만)
- Modify: `DESIGN.md:266-267`("예정 컴포넌트" 단락: `Section`·`Block`/`Row`·`PageHeader`·`AdSlot` 스타일은 구현됨으로 옮기고 `SegmentedControl`만 PR4 예정으로 남긴다)
- Test: `tests/components/list-page-ssr.test.ts`(신규)

**Interfaces:**
- Produces:
  ```ts
  // components/ui/page-header.tsx (서버 컴포넌트)
  export interface PageHeaderProps {
    breadcrumb?: React.ReactNode;   // 호출자가 <nav> 통째로 넘김
    eyebrow?: React.ReactNode;      // 13px bold brand
    title: React.ReactNode;         // h1
    description?: React.ReactNode;  // 14/15px ink-sub
    className?: string;
  }
  export function PageHeader(props: PageHeaderProps): JSX.Element
  ```
  클래스 계약: 루트 `<div>`(두 번째 banner 랜드마크가 생기지 않게 `<header>`를 쓰지 않음) `border-b border-line bg-surface` + `className`. 안쪽 `mx-auto max-w-[1180px] px-4 pb-5 pt-1.5 md:px-6 md:pb-7 md:pt-6`. eyebrow `<p>` `mt-2 text-[13px] font-bold text-brand first:mt-0`. h1 `mt-0.5 text-[25px] font-extrabold leading-tight tracking-[-0.03em] text-ink md:text-[32px]`(목록 시안 30과 허브 시안 32를 32로, 모바일 24·25를 25로 통일. 스펙 page-title 범위 안). description `<p>` `mt-1 text-sm text-ink-sub md:text-[15px]`.
- 목록 페이지 구조: `<>` → `<PageHeader breadcrumb eyebrow="부동산 통합 검색" title="실거래가 목록" description={기존 q 삼항식}/>` → `<Suspense><MobileFilterSheet/></Suspense>`(컨테이너 밖, 전폭) → `<div className="mx-auto max-w-[1180px] pb-16 md:flex md:items-start md:gap-5 md:px-6 md:pt-6">` → `aside`(`hidden md:block w-[260px] shrink-0 sticky top-[88px]`) 안 `max-h-[calc(100vh-104px)] overflow-y-auto rounded-section border border-line bg-surface px-5 pb-3.5 pt-1.5` → 기존 `<main className="min-w-0 flex-1">`(그대로) → `SourceCaption className="px-4 md:px-0"`. breadcrumb `<nav>`는 `flex items-center gap-1.5 text-[13px] text-muted`이고, 마지막 항목의 semibold·blue-dark를 뺀다(글자는 그대로).
- `MobileFilterSheet` 루트: `flex items-center gap-1.5 border-b border-line bg-surface px-4 py-2.5 md:hidden`. 버튼: `flex items-center gap-1 rounded-chip border border-line bg-surface px-3 py-2 text-sm font-semibold text-ink` + `<SlidersHorizontal size={14} aria-hidden />` + "필터". 개수: `rounded-tag bg-brand-soft px-1.5 py-0.5 text-xs font-bold leading-none text-brand-strong tabular-nums`.

- [ ] **Step 1: 실패하는 테스트 작성** — `list-page-ssr.test.ts`. mock 목록: `next/navigation`(`useRouter: () => ({ push() {} })`, `useSearchParams: () => new URLSearchParams()`), `@/lib/region`(`getSidoList: async () => []`), `@/app/(public)/list/_components/property-list`(`PropertyList: () => createElement('div', { 'data-stub': 'list' })`), `@/app/(public)/list/_components/list-filter-panel`(`ListFilterPanel: (p) => createElement('div', { 'data-show-sort': String(p.showSort ?? true) })`), `@/components/ui/bottom-sheet`(`BottomSheet: () => null`).
  ```ts
  describe('PageHeader', () => {
    it('전폭 흰 띠 + 제목 위계, header 요소 아님', () => {
      const h = r(createElement(PageHeader, { breadcrumb: createElement('nav', null, 'BC'), eyebrow: 'EB', title: 'T', description: 'D' }));
      expect(h.startsWith('<div class="border-b border-line bg-surface')).toBe(true);
      expect(h).not.toContain('<header');
      for (const c of ['max-w-[1180px]', 'md:text-[32px]', 'text-[25px]', 'font-extrabold', 'text-ink-sub']) expect(h).toContain(c);
      expect(h).toMatch(/<p class="[^"]*text-brand[^"]*">EB<\/p>/);
      expect(h).toContain('<h1');
    });
    it('선택 슬롯이 없으면 그리지 않음', () => {
      const h = r(createElement(PageHeader, { title: 'T' }));
      expect(h).not.toContain('<nav'); expect(h).not.toContain('text-brand'); expect(h).not.toContain('<p');
    });
  });
  describe('ListPage 뼈대', () => {
    it('머리 띠·260 사이드바 블록·모바일 필터 줄', async () => {
      const out = r(await ListPage({ searchParams: Promise.resolve({}) }));
      expect(out).toContain('실거래가 목록'); expect(out).toContain('부동산 통합 검색');
      expect(out).toContain('아파트, 오피스텔, 다세대의 매매·전세·월세 실거래가를 한 번에 확인하세요.');
      expect(out).toContain('w-[260px]'); expect(out).not.toContain('w-[280px]');
      expect(out).toMatch(/rounded-section border border-line bg-surface px-5/);
      expect(out).not.toContain('px-6 py-8'); expect(out).not.toContain('rounded-card border');
      expect(out).toMatch(/border-b border-line bg-surface px-4 py-2\.5 md:hidden/);
      expect(out).toMatch(/rounded-chip border border-line bg-surface[^"]*"[^>]*>.*필터/s);
      expect(out).not.toContain('bg-brand px-4');
      expect(out).toContain('<svg');                       // SlidersHorizontal
      expect(out).not.toContain('var(--color-');           // 이 페이지·시트 트리거는 전부 유틸리티
    });
    it('검색어가 있으면 설명이 검색 결과 문구', async () => {
      const out = r(await ListPage({ searchParams: Promise.resolve({ q: '래미안' }) }));
      expect(out).toContain('“래미안” 검색 결과');
    });
  });
  ```
  (`SourceCaption`에 `hover:text-[var(--color-text)]`가 남아 있다. 마지막 `var(--color-` 단언이 그것 때문에 실패하면, 이 단언을 출처 캡션 앞까지 자른 문자열에 대해 한다. `SourceCaption`은 이 PR에서 건드리지 않는다.)
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/list-page-ssr.test.ts` → FAIL(`page-header` 모듈 없음)
- [ ] **Step 3: 구현** — Interfaces대로 `page-header.tsx`를 만들고, `list/page.tsx` 구조와 `mobile-filter-sheet.tsx` 루트·버튼 클래스를 바꾼다. `cn`은 `@/lib/cn`에서 가져온다. `DESIGN.md`의 "예정 컴포넌트 (PR2·PR4)" 단락을 두 문장으로 고친다. 하나는 "`Section`·`Block`/`Row`(PR2), `PageHeader`·`AdSlot` 스타일(PR3)은 `components/ui`·`list/_components/ad-slot.tsx`에 있다"이고, 다른 하나는 "`SegmentedControl`은 PR4에서 추가된다"이다.
- [ ] **Step 4: 통과 확인** — Step 2 명령 → PASS
- [ ] **Step 5: 커밋**
  ```bash
  git add components/ui/page-header.tsx 'app/(public)/list/page.tsx' 'app/(public)/list/_components/mobile-filter-sheet.tsx' DESIGN.md tests/components/list-page-ssr.test.ts
  git commit -m "feat(list): B안 PageHeader 띠·260 사이드바 블록·모바일 필터 줄

  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
  ```

### Task 2: 필터 패널 그룹·필드 + 결과 머리줄 정렬 칩

**Files:**
- Create: `app/(public)/list/_components/list-sort-chips.tsx`
- Modify: `app/(public)/list/_components/list-filter-panel.tsx`
- Modify: `app/(public)/list/_components/price-range-slider.tsx`(클래스만)
- Modify: `app/(public)/list/_components/property-list.tsx`(결과 머리줄만. 빈 결과는 Task 3)
- Modify: `app/(public)/list/page.tsx`(사이드바 `ListFilterPanel`에 `showSort={false}`)
- Test: `tests/components/list-filter-ssr.test.ts`(신규), `tests/components/list-page-ssr.test.ts`(`it` 추가)

**Interfaces:**
- Consumes: PR1 `Chip`(`active` → `aria-pressed`), `SortOption`(`@/lib/property`)
- Produces:
  ```ts
  // list-sort-chips.tsx ('use client')
  export const SORT_OPTIONS: ReadonlyArray<{ key: SortOption; label: string }>;
  //   = recent 최신거래순 / volume 거래많은순 / price_desc 가격 높은순 / price_asc 가격 낮은순 (운영 문구·순서 그대로)
  export function ListSortChips({ sort }: { sort: SortOption }): JSX.Element
  //   루트 'hidden flex-wrap justify-end gap-1 md:flex'. 클릭하면 useSearchParams 복사 → set('sort', key) → delete('page') → router.push(`/list?${next}`)
  //   (패널 updateParams({ sort })와 같은 결과 URL). 비활성 Chip className 'bg-surface ring-1 ring-inset ring-line'
  // list-filter-panel.tsx
  interface Props { sidoList: SidoItem[]; params?: URLSearchParams; onParamsChange?: (next: URLSearchParams) => void; showSort?: boolean /* 기본 true */ }
  //   정렬 그룹은 SORT_OPTIONS.map으로 그린다(라벨 한 곳에서 관리). showSort=false면 정렬 그룹을 그리지 않는다. hasActiveFilters 계산은 그대로(sort 포함)
  ```
- 패널 클래스 계약: 루트 `flex flex-col`. 그룹 `<section>` `border-t border-fill py-3 first:border-t-0 md:py-4`. h3 `text-sm font-bold text-ink`. 칩 줄 `mt-2 flex flex-wrap gap-1.5`. 셀렉트·역 입력 공통 상수 `FIELD_CLASS = 'h-11 w-full rounded-field border border-line bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-soft md:h-[42px]'`. 셀렉트는 여기에 `font-semibold`를 더하고, 입력은 `placeholder:text-muted`를 더한다. 선택된 역 상자 `rounded-field border border-line bg-fill px-3 py-2`, "800m 이내" `text-[13px] text-muted`, ✕ `text-[13px] font-bold text-brand`. 역 드롭다운 `rounded-field border border-line bg-surface p-1 shadow-overlay`, 항목 `rounded-chip hover:bg-fill`, 노선 `text-[13px] text-muted`. 가격 기준 `ml-1 text-[13px] font-medium text-muted`.
- 슬라이더: 눈금 글자 `text-[13px] text-muted tabular-nums`, 가운데 `font-semibold text-ink`, 트랙 `bg-fill`, 구간 `bg-brand`, 핸들 `h-[18px] w-[18px] bg-surface ring-2 ring-brand`(`shadow-md` 삭제).
- 결과 머리줄(`property-list.tsx`): `<div className="flex items-center justify-between gap-3 px-4 pb-2 pt-3 md:px-0 md:pb-3 md:pt-0">` + `<p className="text-sm font-bold text-ink md:text-base">검색 결과 <span className="tabular-nums">…</span>건</p>` + `<ListSortChips sort={sort} />`.

- [ ] **Step 1: 실패하는 테스트 작성**
  - `list-filter-ssr.test.ts`(mock: `next/navigation`의 `useRouter`·`useSearchParams`, `@/lib/property`는 실제 모듈을 펼치고 `getPropertyList`만 `vi.fn()`으로 바꿈):
    ```ts
    const SIDO = [{ code: '11', sido: '서울', fullName: '서울특별시' }];
    const panel = (qs: string, extra = {}) => r(createElement(ListFilterPanel, { sidoList: SIDO, params: new URLSearchParams(qs), onParamsChange: () => {}, ...extra }));
    it('그룹은 fill 구분선, 필드는 rounded-field + brand 포커스', () => {
      const h = panel('deal=jeonse&sort=price_desc');
      for (const c of ['border-t border-fill', 'first:border-t-0', 'rounded-field', 'md:h-[42px]', 'focus:ring-brand-soft', 'ring-brand']) expect(h).toContain(c);
      for (const bad of ['rounded-xl', 'var(--color-', 'shadow-md', 'gap-6']) expect(h).not.toContain(bad);
      expect(h).toMatch(/text-\[13px\][^"]*">전세 보증금 기준/);
    });
    it('정렬 그룹: 기본 표시, showSort=false면 없음', () => {
      const on = panel('sort=price_desc');
      for (const l of ['최신거래순', '거래많은순', '가격 높은순', '가격 낮은순']) expect(on).toContain(l);
      expect(on).toMatch(/aria-pressed="true"[^>]*>가격 높은순/);
      const off = panel('sort=price_desc', { showSort: false });
      expect(off).not.toContain('가격 높은순'); expect(off).not.toContain('>정렬<');
    });
    it('ListSortChips: 데스크톱 전용, 활성 하나, 비활성 흰 면+line 링', () => {
      const h = r(createElement(ListSortChips, { sort: 'volume' }));
      expect(h).toMatch(/^<div class="hidden[^"]*md:flex/);
      expect(h.match(/aria-pressed="true"/g)).toHaveLength(1);
      expect(h).toMatch(/aria-pressed="true"[^>]*>거래많은순/);
      expect(h).toContain('ring-line'); expect(h).toContain('bg-surface');
    });
    it('결과 머리줄: ink 건수 tabular-nums + 정렬 칩', async () => {
      vi.mocked(getPropertyList).mockResolvedValueOnce({ rows: [], total: 1234, totalCapped: false, totalPages: 1 } as never);
      const h = r(await PropertyList({ types: [], deal: 'all', sort: 'recent', query: '' }));
      expect(h).toContain('검색 결과'); expect(h).toContain('1,234'); expect(h).toContain('tabular-nums');
      expect(h).not.toContain('text-[var(--color-blue)]'); expect(h).toContain('최신거래순');
    });
    ```
  - `list-page-ssr.test.ts`에 추가: `it('데스크톱 사이드바 패널은 정렬을 숨기고, 모바일 시트 패널은 유지')` → `ListPage` 출력의 첫 `data-show-sort`가 `"false"`(사이드바)다. 시트는 `BottomSheet` 스텁이 null이라 그려지지 않는다. 그래서 `mobile-filter-sheet.tsx`가 `showSort`를 넘기지 않는지를 소스 문자열로 확인한다: `expect(readFileSync('app/(public)/list/_components/mobile-filter-sheet.tsx','utf8')).not.toContain('showSort')`.
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/list-filter-ssr.test.ts tests/components/list-page-ssr.test.ts` → 새 `it` FAIL(`list-sort-chips` 모듈 없음)
- [ ] **Step 3: 구현** — Interfaces대로 만든다. 패널의 칩 문구·`updateParams` 인자는 한 글자도 바꾸지 않는다. 바꾸는 것은 클래스와 정렬 그룹의 `SORT_OPTIONS.map`뿐이다. 모바일 가격 칩(`md:hidden`)은 그대로 둔다. 사이드바 Suspense fallback은 `h-96 animate-pulse rounded-card bg-fill`이다.
- [ ] **Step 4: 통과 확인** — Step 2 명령 → PASS. 이어서 `pnpm exec dotenv -e .env.test -- vitest run tests/lib/list-params.test.ts` → PASS
- [ ] **Step 5: 커밋**
  ```bash
  git add 'app/(public)/list/_components/list-sort-chips.tsx' 'app/(public)/list/_components/list-filter-panel.tsx' 'app/(public)/list/_components/price-range-slider.tsx' 'app/(public)/list/_components/property-list.tsx' 'app/(public)/list/page.tsx' tests/components/list-filter-ssr.test.ts tests/components/list-page-ssr.test.ts
  git commit -m "feat(list): B안 필터 그룹 구분선·필드, 데스크톱 결과 머리줄 정렬 칩

  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
  ```

### Task 3: 행 목록(데스크톱 표 / 모바일 꽉 찬 행) + 390 넘침 수정

**Files:**
- Modify: `app/(public)/list/_components/property-list-card.tsx`(마크업 전체 재구성, props 불변)
- Modify: `app/(public)/list/_components/infinite-property-list.tsx`(래퍼·머리 행·버튼 클래스. 로직·광고 null 불변)
- Modify: `app/(public)/list/_components/property-list.tsx`(빈 결과만)
- Modify: `app/(public)/list/_components/list-skeleton.tsx`
- Modify: `app/(public)/list/_components/ad-slot.tsx`
- Test: `tests/components/list-rows-ssr.test.ts`(신규), `tests/e2e/list.spec.ts`(테스트 1개 추가)

**Interfaces:**
- Consumes: `Block`(`components/ui/block.tsx`), `Badge tone="neutral"`, 기존 `formatBillion`·`formatAreaTypes`·`typeToSlug`
- Produces:
  ```ts
  // property-list-card.tsx
  export const LIST_ROW_GRID =
    'md:grid md:grid-cols-[minmax(0,1fr)_96px_96px_132px_140px] md:items-center md:gap-3.5';
  //   마지막 열은 시안 120 → 140("12개월 거래 173건"과 건수 줄 폭)
  export function PropertyListCard({ property, deal }: Props): JSX.Element   // 시그니처 불변
  ```
- 행 마크업 계약(`PropertyListCard`):
  - `<Link prefetch={false} href className="block border-b border-fill transition last:border-b-0 hover:bg-fill-subtle">` → `<article className={cn('flex flex-col gap-0.5 px-4 py-4 md:px-[22px]', LIST_ROW_GRID)}>`(e2e가 `article`을 찾으므로 유지)
  - 단지 셀 `min-w-0`: 첫 줄 `flex items-start justify-between gap-2 md:items-center md:justify-start md:gap-1.5`. 그 안에 `<Badge tone="neutral" className="order-last shrink-0 md:order-first">{TYPE_LABEL}</Badge>`와 `<h3 className="min-w-0 text-base font-bold text-ink">`. 주소 줄 `<p className="text-[13px] font-medium text-muted tabular-nums">`(지금 문자열 조립 그대로)
  - 가격 래퍼 `mt-2 grid grid-cols-3 gap-1 md:mt-0 md:contents`. 셀 3개(매매·전세·월세 순)는 파일 내부 함수 `PriceCell({ label, count, dim, children })`이 그린다. 루트 `cn('flex min-w-0 flex-col', dim && 'opacity-40')`, 라벨 `<span className="text-[13px] font-bold text-muted md:sr-only">`. `count > 0`이면 `<strong className="break-keep text-sm font-bold leading-tight text-ink tabular-nums md:text-[15px]">`(값 식은 지금과 같고 월세의 `whitespace-nowrap` span + `<wbr>` 유지), 아니면 `<span aria-hidden className="text-[13px] text-muted">-</span>`. `dim = !isHighlighted(type)`(기존 함수)
  - 건수 셀 `mt-1.5 text-[13px] text-muted tabular-nums md:mt-0 md:text-right`: `<p className="font-semibold text-ink-sub md:text-[15px] md:font-bold md:text-ink"><span className="md:sr-only">12개월 거래 </span>{p.txCount12m}건</p>`와 `<p className="flex flex-wrap gap-x-2 md:justify-end">`(`매매 {n}건` 등 기존 조건부 span. `whitespace-nowrap` 없음)
- 목록 래퍼(`InfinitePropertyList`): `<Block className="border-y border-line bg-surface md:overflow-hidden">`의 첫 자식은 머리 행 `<div aria-hidden="true" className={cn('hidden bg-fill-subtle px-[22px] py-[11px] text-[13px] font-semibold text-muted', LIST_ROW_GRID)}>`(`단지`·`매매`·`전세`·`월세`·`<span className="text-right">12개월 거래</span>`)이고, 그 뒤가 행들이다. 버튼 영역 `mt-6 flex flex-col items-center gap-3 px-4 md:px-0`. 다시 시도 `h-11 rounded-field border border-line bg-surface px-5 text-sm font-bold text-brand`. 30개 더보기 `h-12 w-full max-w-sm rounded-field border border-line bg-surface text-sm font-bold text-brand hover:bg-fill-subtle`. 불러오는 중·종료 문구 `text-sm text-muted`
- 빈 결과: `<Block className="border-y border-line bg-surface px-4 py-12 text-center text-muted">조건에 맞는 매물이 없습니다.</Block>`
- 스켈레톤: `<Block className="border-y border-line bg-surface">` 안에 5행 `animate-pulse border-b border-fill px-4 py-4 last:border-b-0 md:px-[22px]`, 막대 `rounded-tag bg-fill`, 가격 자리 `mt-2 grid grid-cols-3 gap-1`(`rounded-[14px]` 없음)
- `AdSlot`: `<div className="border-b border-fill px-4 py-3.5 md:px-[22px]"><div className="rounded-card border border-dashed border-line bg-fill-subtle p-5 text-center"><p className="text-[13px] font-bold text-muted">광고</p><p className="mt-1 text-sm text-muted">광고 영역 (인피드)</p></div></div>`

- [ ] **Step 1: 실패하는 테스트 작성** — `list-rows-ssr.test.ts`(mock: `next/navigation`, `@/lib/property`는 실제를 펼치고 `getPropertyList`만 `vi.fn()`). `text = (h) => h.replace(/<!-- -->/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')`.
  ```ts
  const ITEM: PropertyListItem = { id: '1', propertyType: 'APARTMENT', name: '금빛타운', builtYear: 1995, households: 518, areaTypes: [84.9],
    txCount12m: 17, saleCount12m: 13, saleLastPrice: 22900, saleAvgPrice12m: 22000, jeonseCount12m: 2, jeonseLastDeposit: 22000, jeonseAvgDeposit12m: 21000,
    wolseCount12m: 2, wolseLastDeposit: 1000, wolseLastRent: 75, region: { fullName: '대구광역시 북구' } };
  it('행: 표 그리드·md:contents·sr-only 라벨·중립 유형 태그', () => {
    const h = r(createElement(PropertyListCard, { property: ITEM }));
    expect(h).toContain('<article'); expect(h).toContain(LIST_ROW_GRID); expect(h).toContain('md:contents');
    expect(h.match(/md:sr-only/g)!.length).toBeGreaterThanOrEqual(4);   // 매매·전세·월세·12개월 거래
    expect(h).toMatch(/bg-fill text-ink-sub[^"]*"[^>]*>아파트/);
    for (const bad of ['bg-[#eff6ff]', 'rounded-[14px]', 'min-w-[8rem]', 'var(--color-', 'rounded-card']) expect(h).not.toContain(bad);
    const t = text(h);
    for (const s of ['12개월 거래 17건', '매매 13건', '전세 2건', '월세 2건', '대구광역시 북구 · 1995년']) expect(t).toContain(s);
  });
  it('건수 줄은 줄바꿈 가능(390 넘침 방지)', () => {
    const h = r(createElement(PropertyListCard, { property: ITEM }));
    expect(h).toMatch(/flex flex-wrap gap-x-2 md:justify-end/);
    expect(h).toContain('grid grid-cols-3'); expect(h).toContain('min-w-0');
    expect(h).not.toMatch(/whitespace-nowrap">(12개월|매매|전세|월세)/);
  });
  it('0건 유형은 - 셀, deal 필터 밖 유형은 흐림', () => {
    const h = r(createElement(PropertyListCard, { property: { ...ITEM, jeonseCount12m: 0 }, deal: 'sale' }));
    expect(h).toMatch(/aria-hidden="true"[^>]*>-</);
    expect(h.match(/opacity-40/g)).toHaveLength(2);   // 전세·월세 셀
  });
  it('목록 블록: 머리 행이 같은 그리드, 광고는 렌더 안 함', () => {
    const items = Array.from({ length: 9 }, (_, i) => ({ ...ITEM, id: String(i + 1) }));
    const h = r(createElement(InfinitePropertyList, { initialItems: items, totalPages: 1, deal: 'all', query: '' }));
    expect(h).toMatch(/aria-hidden="true" class="hidden[^"]*bg-fill-subtle/);
    expect(h.split(LIST_ROW_GRID).length - 1).toBe(10);   // 머리 1 + 행 9
    for (const c of ['md:rounded-section', 'border-y', 'md:overflow-hidden']) expect(h).toContain(c);
    expect(h).not.toContain('광고'); expect(h).not.toContain('flex flex-col gap-3');
    expect(h).toContain('모든 결과를 불러왔습니다');
  });
  it('빈 결과·스켈레톤·AdSlot', async () => {
    vi.mocked(getPropertyList).mockResolvedValueOnce({ rows: [], total: 0, totalCapped: false, totalPages: 0 } as never);
    const empty = r(await PropertyList({ types: [], deal: 'all', sort: 'recent', query: '' }));
    expect(empty).toMatch(/md:rounded-section[^"]*"[^>]*>조건에 맞는 매물이 없습니다\./);
    const sk = r(createElement(ListSkeleton));
    expect(sk).toContain('md:rounded-section'); expect(sk).not.toContain('rounded-[14px]');
    const ad = r(createElement(AdSlot));
    expect(ad).toContain('border-dashed'); expect(ad).toContain('bg-fill-subtle'); expect(ad).toContain('>광고<');
    expect(ad).toContain('광고 영역 (인피드)');
    for (const bad of ['SPONSORED', '#fbbf24', '#fffbeb']) expect(ad).not.toContain(bad);
  });
  ```
  `tests/e2e/list.spec.ts`에 추가(기존 테스트는 손대지 않음):
  ```ts
  test('모바일 390: 페이지 가로 넘침 없음', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/list?type=apt');
    await expect(page.getByText(/검색 결과/)).toBeVisible();
    expect(await page.evaluate(() => document.scrollingElement!.scrollWidth)).toBe(390);
  });
  ```
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/list-rows-ssr.test.ts` → FAIL(`LIST_ROW_GRID` export 없음)
- [ ] **Step 3: 구현** — Interfaces대로 고친다. `PropertyListCard`의 가격 상자 주석(flex-wrap 근거)은 새 구조에 맞게 한 줄로 바꾼다: "md 미만 3열(min-w-0)·md 이상 표 열(md:contents). 월세는 `<wbr>`에서만 줄바꿈". `withAdSlots`·`AD_INTERVAL`·`AUTO_MAX`·sentinel·fetch 로직은 그대로 둔다.
- [ ] **Step 4: 통과 확인** — Step 2 명령 → PASS. `pnpm exec dotenv -e .env.test -- vitest run tests/lib/list-feed.test.ts tests/components/list-filter-ssr.test.ts` → PASS
- [ ] **Step 5: 커밋**
  ```bash
  git add 'app/(public)/list/_components/property-list-card.tsx' 'app/(public)/list/_components/infinite-property-list.tsx' 'app/(public)/list/_components/property-list.tsx' 'app/(public)/list/_components/list-skeleton.tsx' 'app/(public)/list/_components/ad-slot.tsx' tests/components/list-rows-ssr.test.ts tests/e2e/list.spec.ts
  git commit -m "feat(list): B안 행 목록 — 데스크톱 표 열·모바일 꽉 찬 행, 390 가로 넘침 수정

  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
  ```

### Task 4: 허브 3개 + `PropertyCard` + 블록형 FAQ

**Files:**
- Modify: `app/(public)/_components/property-card.tsx`
- Modify: `app/(public)/apt/page.tsx`, `app/(public)/officetel/page.tsx`, `app/(public)/villa/page.tsx`(JSX만. 데이터 호출·폴백·metadata·revalidate 불변)
- Modify: `app/(public)/_components/faq.tsx`(`variant` 추가, `'cards'` 경로는 손대지 않음)
- Test: `tests/components/hub-ssr.test.ts`(신규), `tests/components/faq-ssr.test.ts`(`it` 추가)

**Interfaces:**
- Consumes: `PageHeader`(Task 1), `Section`, `Block`, `Badge`(`deal-sale`·`deal-jeonse`·`deal-monthly`·`brand`)
- Produces:
  ```ts
  // faq.tsx
  export type FaqVariant = 'cards' | 'block';
  export function FaqList(p: { items: FaqItem[]; title?: string; variant?: FaqVariant }): JSX.Element | null   // 기본 'cards'
  export function Faq(p: { items: FaqItem[]; title?: string; showAllLink?: boolean; variant?: FaqVariant }): JSX.Element | null
  export async function CategoryFaq(p: { category: FaqCategory; title?: string; variant?: FaqVariant }): Promise<JSX.Element | null>
  ```
  `'block'`: `<Section titleId="faq-h" title={title}><Block className="md:px-6 md:py-1">` 안에 `<details className="border-t border-fill py-[15px] first:border-t-0">`를 둔다. summary는 기존 구조에 `text-[15px] font-semibold text-ink`, ▾는 `text-muted`, 답은 `mt-3 text-sm leading-relaxed text-ink`, 출처는 `mt-2 text-[13px] text-muted`이다. 문구는 같다.
- `PropertyCard` 계약(props 불변): `<Link prefetch={false} href className="block md:h-full">` → `<div className="flex flex-col gap-3.5 border-t border-fill px-4 py-4 transition md:h-full md:min-h-[186px] md:rounded-card md:border md:border-line md:bg-surface md:p-5 md:hover:border-brand">`(`Card` import 삭제, min-h 주석은 "md 이상만"으로 고침). 머리: `flex items-start justify-between gap-2.5` / `min-w-0` 안 이름 `text-base font-bold text-ink`, 메타 `mt-0.5 text-[13px] text-muted tabular-nums`(문자열 그대로) / `<Badge tone="brand" className="shrink-0 tabular-nums">{p.txCount12m}건</Badge>`. 거래 줄 래퍼 `space-y-1.5 text-sm text-ink`. 줄마다 `<p className={cn('flex items-baseline gap-2.5', !isHighlighted(x) && 'opacity-40')}>` + `<Badge tone="deal-…" className="shrink-0">매매|전세|월세</Badge>` + `<span>` 기존 본문(평균 <b>…</b> + `ml-2 text-[13px] text-muted` 최근 …)
- 허브 JSX(세 파일 공통, 제목·소제목·category만 다름):
  ```tsx
  <>
    <PageHeader title="전국 아파트 실거래가" description="공공데이터 기반 · 매일 갱신 · 매매/전세/월세 통합" />
    <div className="mx-auto max-w-[1180px] pb-16 md:px-6">
      <Section titleId="hub-top-h" title={<>거래 많은 단지 TOP {popular.length}</>} className="pb-0 md:mt-8">
        <div className="-mx-4 md:mx-0 md:grid md:grid-cols-3 md:gap-3">{popular.map(… <PropertyCard …/>)}</div>
      </Section>
      <SourceCaption ids={['molit-rtms']} className="px-4 md:px-0" />
      <CategoryFaq category="apt" variant="block" />
    </div>
  </>
  ```

- [ ] **Step 1: 실패하는 테스트 작성**
  - `hub-ssr.test.ts`. mock: `@/lib/property`(실제를 펼치고 `getTopPropertiesByVolume: vi.fn(async () => [FIX])`), `@/app/(public)/_components/faq`(`CategoryFaq: (p) => createElement('div', { 'data-faq': p.category, 'data-variant': p.variant })`). `text`는 Task 3 테스트와 같은 헬퍼다. `FIX`는 `{ id: 1n, propertyType: 'APARTMENT', name: '더샵부평센트럴시티', builtYear: 2022, households: 5678, areaTypes: [59.9, 84.9], txCount12m: 3103, saleCount12m: 10, saleAvgPrice12m: 51900, saleLastPrice: 57700, saleLastAt: new Date('2026-11-28'), jeonseCount12m: 5, jeonseAvgDeposit12m: 32400, jeonseLastDeposit: 28300, jeonseLastAt: new Date('2026-11-17'), wolseCount12m: 3, wolseAvgDeposit12m: 12600, wolseAvgRent12m: 51, region: { fullName: '인천광역시 부평구' } } as unknown as Property & { region: Region }`
    ```ts
    it('PropertyCard: md 카드 / 모바일 행, deal 태그, 건수 운영 형식', () => {
      const h = r(createElement(PropertyCard, { property: FIX }));
      for (const c of ['border-t border-fill', 'md:rounded-card', 'md:border-line', 'md:min-h-[186px]', 'md:p-5', 'bg-deal-sale-bg', 'bg-deal-jeonse-bg', 'bg-deal-monthly-bg', 'bg-brand-soft']) expect(h).toContain(c);
      for (const bad of ['var(--color-', 'w-12', 'p-6']) expect(h).not.toContain(bad);
      const t = text(h);
      expect(t).toContain('3103건'); expect(t).not.toContain('3,103건');
      expect(t).toContain('인천광역시 부평구 · 2022년 준공');
    });
    it('PropertyCard: deal=jeonse면 매매·월세 줄 흐림', () => {
      expect(r(createElement(PropertyCard, { property: FIX, deal: 'jeonse' })).match(/opacity-40/g)).toHaveLength(2);
    });
    it.each([
      [AptHubPage, '전국 아파트 실거래가', '거래 많은 단지 TOP 1', 'apt'],
      [OffiHubPage, '전국 오피스텔 실거래가', '거래 많은 오피스텔 TOP 1', 'officetel'],
      [VillaHubPage, '전국 연립·다세대 실거래가', '거래 많은 단지/건물 TOP 1', 'villa'],
    ])('%#: 머리 띠·Section·3열/꽉 찬 행·블록 FAQ', async (Page, h1, h2, cat) => {
      const h = r(await Page());
      expect(h.startsWith('<div class="border-b border-line bg-surface')).toBe(true);
      const t = text(h); expect(t).toContain(h1); expect(t).toContain(h2); expect(t).toContain('공공데이터 기반 · 매일 갱신 · 매매/전세/월세 통합');
      for (const c of ['aria-labelledby="hub-top-h"', '-mx-4', 'md:grid-cols-3', 'md:gap-3', 'md:mt-8']) expect(h).toContain(c);
      expect(h).not.toContain('py-16');
      expect(h).toContain(`data-faq="${cat}"`); expect(h).toContain('data-variant="block"');
    });
    it('빈 목록(DB 장애 폴백)에도 렌더', async () => {
      vi.mocked(getTopPropertiesByVolume).mockResolvedValueOnce([]);
      expect(text(r(await AptHubPage()))).toContain('거래 많은 단지 TOP 0');
    });
    ```
  - `faq-ssr.test.ts`에 추가:
    ```ts
    it('variant=block: Section + 블록 안 행', () => {
      const h = renderToStaticMarkup(createElement(Faq, { items: [{ q: '질문1?', a: '답' }, { q: '질문2?', a: '답' }], showAllLink: false, variant: 'block' }));
      expect(h).toMatch(/<section[^>]*aria-labelledby="faq-h"/);
      for (const c of ['md:rounded-section', 'border-t border-fill', 'first:border-t-0', 'md:px-6']) expect(h).toContain(c);
      expect(h).toContain('질문1?'); expect(h).not.toContain('space-y-3');
    });
    it('기본 variant는 기존 카드형 그대로', () => {
      const h = renderToStaticMarkup(createElement(Faq, { items: [{ q: '질문?', a: '답' }] }));
      expect(h).toContain('space-y-3'); expect(h).toContain('rounded-card border'); expect(h).not.toContain('faq-h');
    });
    ```
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/hub-ssr.test.ts tests/components/faq-ssr.test.ts` → 새 `it` FAIL
- [ ] **Step 3: 구현** — Interfaces대로 고친다. 허브 페이지의 `getTopPropertiesByVolume(...).catch(...)`, `metadata`, `revalidate`, 주석은 그대로 둔다. `faq.tsx`의 `'cards'` JSX 줄은 손대지 않고, `variant === 'block'` 분기만 앞에 더한다(JSON-LD는 `Faq`에서 그대로 출력).
- [ ] **Step 4: 통과 확인** — Step 2 명령 → PASS
- [ ] **Step 5: 커밋**
  ```bash
  git add 'app/(public)/_components/property-card.tsx' 'app/(public)/apt/page.tsx' 'app/(public)/officetel/page.tsx' 'app/(public)/villa/page.tsx' 'app/(public)/_components/faq.tsx' tests/components/hub-ssr.test.ts tests/components/faq-ssr.test.ts
  git commit -m "feat(hub): B안 실거래 허브 — 머리 띠, 3열 카드/모바일 꽉 찬 행, deal 태그, 블록형 FAQ

  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
  ```

### Task 5: 전체 검증(스펙 §6)

**Files:** 코드 변경은 없다. 실패하면 원인 태스크로 돌아가 고친다.

- [ ] **Step 1: 정적 검사** — `pnpm lint && pnpm typecheck` → 0 errors(미사용 `Card` import와 `var` 없음)
- [ ] **Step 2: 유닛·통합** — `pnpm test` → 전부 PASS. briefing 병렬 집계 flake(기존부터 남아 있음)는 단독으로 다시 돌려 구분한다.
- [ ] **Step 3: 빌드** — `pnpm build` → 성공(ci.yml에 build가 없어 여기서만 잡힌다)
- [ ] **Step 4: e2e** — `pnpm seed:e2e && pnpm test:e2e:local` → 전부 PASS. `list`(새 390 포함), `subway`(사이드바 `aside` 안 역 검색), `faq-page`(`/apt` FAQ 문구), `search`·`mobile-nav`(`/list` 도착)를 특히 본다. 실패하면 셀렉터를 역할·텍스트 기준으로 고친다. 문구는 바꾸지 않는다.
- [ ] **Step 5: 실데이터 스크린샷** — 운영 DB 읽기 전용 터널로 로컬 dev를 띄운다(메모리 `feedback_readonly_tunnel_qa`의 절차. env 파일은 `.env.qa.local`, 시작 전 UPDATE가 25006으로 막히는지 확인). Playwright MCP로 아래를 찍고, 시안 네 파일을 같은 폭으로 열어 나란히 비교한다.
  - `/list` 1280(전체), `/list` 390(전체), `/list` 390에서 필터 시트를 연 상태, `/list?deal=sale&sort=price_desc` 1280
  - `/apt`·`/officetel`·`/villa` 각각 1280·390(전체)
  - 확인 항목: (a) 390에서 `document.scrollingElement.scrollWidth === 390`. `/list`, `/list?type=villa`, 허브 3개 모두 재고, 월세 값이 긴 행이 셀 안에서 두 줄로 접히는지 본다. (b) 데스크톱 머리 행과 행 열이 맞는다. (c) 정렬 칩이 데스크톱은 결과 머리줄에만, 모바일은 시트 안에만 있다. (d) `deal=sale`이면 전세·월세 열이 흐리다. (e) 허브 카드 3열 높이가 같고(`md:h-full`) 모바일은 블록 안 꽉 찬 행이다. 거래유형 태그는 매매 파랑, 전세 청록, 월세 주황이다. (f) `/childcare`나 `/school` 하나를 열어 FAQ가 기존 카드형 그대로인지 본다.
  - 키보드: 사이드바 칩과 정렬 칩을 Tab으로 이동하고 Space로 토글한다(`aria-pressed`). 모바일 시트를 열면 포커스가 시트 안에 갇히고, Esc로 닫힌다.
  - 끝나면 터널과 dev 서버를 끄고 `.env.qa.local`을 지운다.
- [ ] **Step 6: 대비** — `muted`(#646F7C)/`fill-subtle`(#F9FAFB, 머리 행)와 `ink-sub`/`fill`(비활성 칩)을 계산해 4.5 이상인지 PR 본문에 적는다. `deal-*`, `brand-strong`/`brand-soft`는 §2.1 표 값을 인용한다. `opacity-40` 흐림은 기존 동작이므로 대비 대상에서 빼고, 그 이유를 적는다.
- [ ] **Step 7: 결과 보고** — 스크린샷(시안 대조 포함)과 위 체크 결과를 사용자에게 보고하고 승인을 기다린다. 머지는 곧 배포이므로 승인 전에는 PR을 머지하지 않는다.

---

## 시안과 다른 문구(운영 유지) — 컨트롤러 결정용

| # | 위치 | 시안 | 운영(유지) |
|---|---|---|---|
| 1 | 모바일 필터 줄 | sticky 줄에 `필터` + 빠른 필터 칩 `전체 유형 ▾`·`거래유형 ▾`·`지역 ▾`·`면적 ▾` | `필터`(+개수) 버튼 하나. sticky 아님. 빠른 필터 칩은 새 기능이라 넣지 않음 |
| 2 | 모바일 결과 머리줄 | `최신거래순 ▾` 정렬 드롭다운 | 정렬은 필터 시트 안 칩(최신거래순·거래많은순·가격 높은순·가격 낮은순) |
| 3 | 필터 시트 머리·바닥 | 제목 옆 `초기화`, 바닥 `결과 보기` | 바닥 `필터 초기화` + `조회` |
| 4 | 필터 시트 구성 | `지역 · 지하철역` 한 줄, 가격대·정렬 없음 | `지역`·`지하철역` 그룹을 따로 두고, `가격대`(모바일 칩)·`정렬` 그룹 유지 |
| 5 | 지하철역 캡션 | 항상 `선택한 역 800m 이내` | 역을 고른 뒤에만 `800m 이내` |
| 6 | 목록 끝 안내 | `아래로 스크롤하면 더 불러옵니다` | `불러오는 중…` / `30개 더보기 ↓` / `다시 시도` / `모든 결과를 불러왔습니다` |
| 7 | 행 거래 건수 줄 | `매매13 · 전세2 · 월세2`(데스크톱), `12개월 거래 17건 · 매매 13 · 전세 2 · 월세 2`(모바일) | `12개월 거래 17건` + `매매 13건` `전세 2건` `월세 2건`(간격으로 구분, `·` 없음). 데스크톱은 머리 행이 "12개월 거래"를 보여 주므로 셀의 같은 글자는 `md:sr-only`로 시각만 숨김(텍스트는 그대로) |
| 8 | 모바일 월세 값 | `1,000만/75만` | `1,000만원/75만`(`formatBillion` 그대로) |
| 9 | 인피드 광고 자리 | `광고` / `인피드 광고 영역 · 8개마다 1개` | 라벨은 스펙 §3에 따라 `SPONSORED` → `광고`, 본문 `광고 영역 (인피드)` 유지. **여전히 렌더하지 않음** |
| 10 | 사이드바 하단 | 없음 | 필터가 걸려 있으면 `필터 초기화` 버튼 유지 |

표현만 바뀌고 문구는 그대로인 항목: 결과 건수 파랑 → ink, breadcrumb 마지막 항목 강조 제거, 가격 라벨(`매매`·`전세`·`월세`)이 데스크톱에서 머리 행으로 올라감(셀 라벨은 `md:sr-only`로 남김), 허브 거래유형 라벨이 회색 글자 → deal 태그.

시안에서 들여오는 비문구 결정(컨트롤러 확인 권장, 구현은 진행):
- **목록 머리 행 `단지`:** 운영에 없는 낱말이다. 표 열 이름이라 시안대로 넣되 `aria-hidden`이다(스크린리더는 셀의 `md:sr-only` 라벨을 읽음). 거부되면 첫 칸을 빈 `<span />`으로 바꾸고 테스트의 `단지` 단언 없이 끝난다.
- **0건 유형 셀 `-`:** 운영은 해당 상자를 숨겼지만, 표는 열을 비울 수 없어 `-`(aria-hidden)를 둔다. 모바일 3열도 같은 자리를 지킨다.
- **사이드바에서 정렬을 뺌(데스크톱):** 시안대로 결과 머리줄로 옮긴다. 정렬 항목·URL 동작은 같다.
- **모바일 필터 버튼 모양:** brand 면 → 흰 칩 + 테두리 + `SlidersHorizontal` 아이콘(시안). 이름은 `필터`.
- **크기 통일:** 페이지 h1은 목록·허브 모두 25/32(시안은 목록 24/30, 허브 25/32). 마지막 열 폭은 시안 120 대신 140(운영 문구 "12개월 거래 173건"이 들어가게). 광고 점선은 시안 `#c9ced4` 대신 `border-line`(토큰 우선).
