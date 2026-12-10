# 디자인 B안 PR2 — 홈 레이아웃 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 홈(`/`)을 B안 T1 시안의 레이아웃으로 바꾼다. 데스크톱은 흰 히어로 띠와 회색 바탕 위 흰 블록, 모바일은 꽉 찬 블록과 10px 회색 간격으로 구성한다. 문구·섹션·섹션 순서·데이터·계산은 그대로 둔다.

**Architecture:** 처음 쓰이는 공통 컴포넌트 `Section`(블록 바깥 제목줄 + 본문)과 `Block`/`Row`(흰 블록 / 블록 안 행)를 `components/ui`에 만든다. 각 홈 섹션 컴포넌트는 자기 껍데기(`rounded-card border … p-5`)를 이 두 컴포넌트로 바꾼다. 모바일 꽉 찬 블록은 CSS만으로 처리한다. `Section`은 md 미만에서 흰 띠(위아래 테두리)이고 md 이상에서 투명하며, 그 안의 `Block`은 md 이상에서만 둥근 흰 블록이 된다. 이렇게 하면 같은 DOM을 두 번 그리지 않는다. 히어로 행은 xl부터 흰 띠 안에서 2열이 되고, xl 미만에서는 히어로가 흰 띠, 동네 거래 패널은 그 아래 독립 블록이 된다.

**Tech Stack:** Next.js 15 App Router, Tailwind v4 `@theme` 유틸리티(`bg-surface`, `text-ink`, `rounded-section` …), `cn`(clsx + tailwind-merge), vitest `renderToStaticMarkup` SSR 테스트(node 환경, testing-library 없음), Playwright e2e.

**Spec:** `docs/superpowers/specs/2026-12-08-design-system-b-rollout.md` (§1 범위, §2 토큰, §3 공통 컴포넌트, §4 T1, §5 PR2, §6 검증)

**시안(레이아웃 기준):** `/private/tmp/claude-501/-Users-jiyeonjeong-project-imjang-on/81c23a34-d97f-409c-ba63-e6a7c718bf67/scratchpad/canvas/project/B-Home-Desktop.dc.html`(1280), `…/B-Home-Mobile.dc.html`(390). 구현자는 태스크마다 해당 섹션 마크업을 열어 간격과 크기를 맞춘다. **시안 문구가 운영과 다르면 운영 문구를 유지한다.** 차이 목록은 문서 끝 "시안과 다른 문구(운영 유지)"에 있다.

**Branch:** `feat/design-b-home` — `git fetch origin && git switch -c feat/design-b-home origin/main` (origin/main = 90b8b6b, PR1 머지 완료)

## Global Constraints

- 범위는 레이아웃과 표현만이다(스펙 §1). 문구, 섹션, **섹션 순서**, 데이터, 필터, 정렬, 계산 로직, 링크 href는 그대로 둔다. 기존 SSR 테스트의 문구 단언은 수정하지 않는다. 깨지면 구현이 틀린 것이다.
- 색은 PR1 유틸리티만 쓴다(`bg`, `surface`, `fill`, `fill-subtle`, `line`, `ink`, `ink-sub`, `muted`, `brand`, `brand-strong`, `brand-soft`, `deal-*`, `sub-*`). 수정하는 줄에서는 하드코딩 hex(`#fee2e2`, `#93b4ee` 등)와 `var(--color-*)` 표기를 유틸리티로 바꾼다. 손대지 않는 줄은 그대로 둔다(PR12 몫).
- radius 토큰: 섹션 블록 `rounded-section`(20), 상자 `rounded-card`(14), 입력·버튼 `rounded-field`(10), 칩 `rounded-chip`(8), 태그 `rounded-tag`(6).
- 표면에는 그림자를 쓰지 않는다. 깊이는 `bg`(#F4F5F7)와 흰 블록의 대비, 1px `border-line`으로 만든다. 블록 안 구분선은 `border-fill`/`divide-fill`이다.
- 검정 면으로 활성을 표시하지 않는다. 칩 활성은 PR1 `Chip`(brand-soft + brand-strong + 안쪽 테두리)을 쓴다.
- 모바일(md 미만): 섹션 블록은 좌우를 꽉 채우고(`border-y`만), 블록 사이는 10px(`mt-2.5`) 회색 간격이다. 데스크톱 섹션 간격은 48px(`md:mt-12`)이다.
- 한글 본문은 14px 이상이다. 13px(`text-[13px]`)은 캡션·라벨·메타(출처, 날짜, 면적·층)에만 쓴다. `home-redesign-ssr`·`housing-cost-calculator-ssr`의 "text-xs·text-[13px] 없음" 단언 대상 컴포넌트(대표 분석, 출처 안내, 추천 가이드, 계산기)는 14px 이상만 쓴다.
- 이모지 교체는 PR11 몫이다. 이모지 문자는 지우지 않는다(브리핑 📈🧾🔥📉🚀💡📍, 실거래 허브 🏢🏬🏘️). 예외는 히어로 검색의 🔍 하나다. 스펙 §3이 "붙은 버튼" 검색을 정하고 시안이 돋보기를 버튼 안으로 옮겼으므로 lucide `Search`로 바꾼다.
- 광고 자리: 시안에도 현재 코드에도 홈 광고가 없다. `AdSlot`은 만들지 않는다.
- WCAG 2.1 AA: 이 PR에서 새로 생기는 글자/바탕 쌍은 §2.1 표 안에 있다(muted/surface 5.11, muted/fill-subtle, muted/brand-soft 4.52, brand-strong/brand-soft 7.45). 표에 없는 쌍을 쓰면 Task 6에서 계산해 기록한다.
- 커밋은 태스크마다 한다. `git add`에는 파일 이름을 지정한다(미추적 `.claude/agents/`, `.github/agents/`, `docs/adsense/audit-2026-10/` 등이 섞이지 않게). 커밋 메시지 끝에 빈 줄을 두고 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`를 붙인다.
- 완료 전에는 `pnpm lint`를 반드시 돌린다. typecheck는 미사용 import를 잡지 못한다. 이 PR에서 지우는 `DEAL_BADGE`/`DEAL_LABEL`, `heroRowClass` 사용 방식 등을 확인한다.

## Review Focus

1. **xl 미만(768–1279px)에서 히어로/패널 배치:** 2열은 xl부터다(`heroRowClass` 실측 근거 유지). 그 아래에서는 히어로가 흰 띠, 패널이 회색 간격 뒤 독립 블록이어야 한다. 패널이 흰 띠 안에 같이 들어가면 회색 간격이 사라진다. Task 2 테스트가 띠 클래스가 `xl:`에만 있는지 고정하고, Task 6에서 1024px 스크린샷도 찍는다.
2. **동네 패널 셀렉트 폭:** 시안처럼 두 칸을 같은 폭(`flex-1 min-w-0`)으로 두면 xl 패널 콘텐츠 약 297px에서 칸 폭이 약 145px이다. 가장 긴 시도명("전남광주통합특별시", 약 155px)은 잘린다. 잘려도 선택은 동작하지만 Task 6에서 해당 시도를 골라 스크린샷으로 확인한다. 읽기 어려우면 시도 칸만 `flex-[1.3]`으로 바꾼다.
3. **청약 보드 모바일 가로 스크롤:** 7일 카드가 가로로 스크롤되면서 페이지가 가로로 넘치면 안 된다(390px에서 `document.scrollingElement.scrollWidth === 390`). `-mr-4 pr-4` 오버행은 `overflow-x-auto` 컨테이너 안에서만 허용한다. Task 4 테스트는 클래스를, Task 6은 실측을 맡는다.
4. **`SubscriptionBoardItem`은 홈 밖에서도 쓰인다**(`finance/[seq]` loan-discovery, `jeonse-guarantee/[grntDvcd]` discovery). 상태 배지 색 매핑(sub-* 톤)은 세 곳에 함께 적용된다(스펙 §2.1과 일치하는 의도된 변화). 카드 모양 변경은 홈에서만 `className`으로 덮어쓴다. Task 6에서 두 페이지 스크린샷을 함께 확인한다.
5. **앵커 스크롤:** 목적별 카드의 `#housing-cost`·`#life` 링크는 각 `Section`의 `id`와 `scroll-mt-24`로 이어져야 한다. 기존에는 page.tsx의 래퍼 div에 있었다. Task 4·5 테스트가 `id="housing-cost"`·`id="life"`와 `scroll-mt-24`를 단언한다.

---

## 섹션 매핑표 (시안 → 현재 파일 → 바꾸는 것)

| # | 시안 섹션 | 현재 파일 | 변경(클래스·래퍼만) | Task |
|---|---|---|---|---|
| 0 | 헤더 | `app/(public)/_components/nav.tsx` 등 | 없음. PR1에서 흰 바탕 + 하단 line 완료 | — |
| 1 | 히어로(흰 띠, 좌) | `hero-section.tsx`, `hero-search.tsx`, `home-layout.ts`, `page.tsx` | 카드 껍데기 → 흰 띠(xl은 바깥 띠, xl 미만은 히어로 자신). eyebrow 알약 → 13px brand 글자. h1 display 38/800(모바일 27), 강조 span 색 제거. 검색 2px brand 테두리 + 붙은 버튼(lucide Search). 인기 지역 fill 칩. CTA 모바일 2열 그리드 | 2 |
| 2 | 동네별 최근 실거래가(우측 aside / 모바일 독립 블록) | `dong-transaction-panel.tsx` | xl: `fill-subtle` 상자 `rounded-card`. 그 아래: 꽉 찬 흰 블록. 셀렉트 `rounded-field h-10`. 거래유형 탭은 세그먼트 → `Chip`. **전세 분홍 → `Badge` + `dealTypeTone`(deal-sale/jeonse/monthly)**. 행 구분 `divide-line`, 13px 메타 | 2 |
| 3 | 어떤 정보를 찾고 계세요? | `home-purpose-cards.tsx` | 카드 4장 → 한 블록 안 4칸(데스크톱 `divide-x`) / 모바일 행(`divide-y`, 아이콘 숨김) | 3 |
| 4 | 데이터로 읽는 부동산 | `home-featured-analysis.tsx` | `Section`(caption·action) + `Block md:p-7`. eyebrow → `Badge tone="brand"`. 메타 dl의 fill 상자 → 상단 fill 선. 막대 `bg-fill` 트랙 + `bg-brand`(hex 제거) | 3 |
| 5 | 청약 일정을 한눈에 | `weekly-subscription-board.tsx`, `weekly-board.tsx`, `subscription-board-item.tsx` | 요약 emerald/sky/slate → `Badge` sub-open/sub-upcoming/sub-closed. 데스크톱 한 블록 안 7열(`divide` 대신 `border-l border-fill`), 오늘 열 `bg-brand-soft/50`. 모바일 150px 카드 가로 스크롤, 오늘 `border-2 border-brand`. 항목 상자 `bg-fill-subtle` 무테. 상태 배지 sub-* 톤 | 4 |
| 6 | 월 주거비 계산기 | `page.tsx`(섹션 제목), `housing-cost-calculator.tsx` | page의 `<section id="housing-cost">` → `Section`(caption "만기일시상환 기준"은 계산기 안 eyebrow에서 옮김). 결과 영역 fill 상자 → 좌측 `md:border-l border-fill` 구분. 입력 `rounded-field h-12` + brand 포커스 링 | 4 |
| 7 | 계약하기 전에 읽어 볼 가이드 | `home-recommended-guides.tsx` | 카드 4장 그리드 → 한 블록 안 행(`Row`). 데스크톱: 태그 \| 제목+요약 \| 읽어 보기. 모바일: 세로 | 3 |
| 8 | 실거래가 보러가기 + 생활권까지 함께 보기(데스크톱 나란히) | `type-hub.tsx`, `amenity-hub.tsx`, `page.tsx` | page에 `md:grid md:grid-cols-2 md:gap-4` 래퍼. 각각 `Section` + `Block` 행 목록. 실거래 허브의 색 원 tint 제거(이모지는 유지). 생활권 그룹 = 행(라벨 좌, fill 칩 + 더보기 우) | 5 |
| 9 | 오늘의 부동산 한입 브리핑 | `market-briefing.tsx` | `Section`. 해시태그 흰 칩 + line 테두리. 타일 5칸 = 한 블록 안 `border-l border-fill`(모바일 2열 그리드). 인기 동네·발견 = 두 블록 나란히. 순위 사각형 → 굵은 숫자. 점선 → 없음. 급증 % → `text-deal-jeonse` 글자만 | 5 |
| 10 | 데이터는 어디서 오나요? | `home-data-sources.tsx` | `Block standalone tone="subtle" as="section"`. 표 머리 muted, 본문 행 `border-fill` | 3 |
| — | 임장ON 브리핑(`HomeNews`) | `home-news.tsx` | **변경 없음.** `isBoardPublic()=false`라 렌더되지 않는다. 재공개 때 별도 처리 | — |
| 11 | 푸터 | `footer.tsx` | 없음(PR1) | — |

---

### Task 1: 공통 `Section` · `Block` · `Row`

**Files:**
- Create: `components/ui/section.tsx`
- Create: `components/ui/block.tsx`
- Test: `tests/components/ui-section-block-ssr.test.ts`(신규. `home-redesign-ssr.test.ts`의 `globalThis.React` shim + `createElement` 패턴)

**Interfaces:**
- Produces:
  ```ts
  // components/ui/section.tsx
  export interface SectionProps {
    titleId: string;            // h2 id, section aria-labelledby
    title: React.ReactNode;
    caption?: React.ReactNode;  // 제목 옆 보조 문장(14px muted)
    action?: React.ReactNode;   // 오른쪽 링크·배지 묶음(ml-auto)
    id?: string;                // 앵커(#housing-cost, #life)
    className?: string;
    children: React.ReactNode;
  }
  export function Section(props: SectionProps): JSX.Element
  // components/ui/block.tsx
  export interface BlockProps extends React.HTMLAttributes<HTMLElement> {
    as?: 'div' | 'section';         // 기본 'div'
    standalone?: boolean;           // Section 밖에서 혼자 쓰일 때 모바일 띠 + 간격을 스스로 가짐
    tone?: 'surface' | 'subtle';    // 기본 'surface'; subtle = bg-fill-subtle(모든 폭)
  }
  export function Block(props: BlockProps): JSX.Element
  export const rowClass: string;    // 'flex items-center justify-between gap-2.5 border-t border-fill py-3 first:border-t-0'
  export function Row(props: React.HTMLAttributes<HTMLDivElement>): JSX.Element  // <div className={cn(rowClass, className)}>
  ```
- 클래스 계약(테스트가 고정):
  - `Section` 루트 `<section>`: `scroll-mt-24 mt-2.5 border-y border-line bg-surface px-4 py-5 md:mt-12 md:border-0 md:bg-transparent md:p-0` + `className`. 제목줄 `<div>`: `mb-3 flex flex-wrap items-baseline gap-x-2.5 gap-y-1 md:mb-3.5`. h2: `text-[19px] font-bold tracking-[-0.01em] text-ink md:text-xl`. caption `<p>`: `text-sm text-muted`. action 래퍼: `ml-auto flex items-center gap-1.5`.
  - `Block`: `md:rounded-section md:border md:border-line` + tone(`surface` → `md:bg-surface`, `subtle` → `bg-fill-subtle`) + standalone(`mt-2.5 border-y border-line px-4 py-5 md:mt-12`, tone이 surface면 `bg-surface` 추가) + `className`. 반드시 `cn()`으로 합쳐 호출자의 `md:p-7` 등이 이기게 한다.

- [ ] **Step 1: 실패하는 테스트 작성** — `describe('Section')`·`describe('Block/Row')`:
  ```ts
  const s = r(createElement(Section, { titleId: 't-h', title: '제목', caption: '보조', action: createElement('a', { href: '/x' }, '전체 →'), id: 'anchor' }, 'BODY'));
  expect(s).toMatch(/^<section[^>]*id="anchor"[^>]*aria-labelledby="t-h"|^<section[^>]*aria-labelledby="t-h"[^>]*id="anchor"/);
  expect(s).toContain('<h2 id="t-h"');
  for (const c of ['border-y', 'bg-surface', 'md:bg-transparent', 'md:border-0', 'md:mt-12', 'mt-2.5', 'scroll-mt-24']) expect(s).toContain(c);
  expect(s).toContain('ml-auto'); expect(s).toContain('href="/x"'); expect(s).toContain('BODY');
  // caption 없으면 <p> 없음
  expect(r(createElement(Section, { titleId: 'a', title: 'T' }, 'B'))).not.toContain('<p');
  // 표면 그림자 금지
  expect(s).not.toMatch(/shadow/);

  const b = r(createElement(Block, { className: 'md:p-7' }, 'X'));
  for (const c of ['md:rounded-section', 'md:border', 'md:border-line', 'md:bg-surface', 'md:p-7']) expect(b).toContain(c);
  expect(b).not.toContain('border-y');           // Section 안에서는 모바일 크롬 없음
  const sa = r(createElement(Block, { standalone: true, tone: 'subtle', as: 'section', 'aria-labelledby': 'h' }, 'X'));
  expect(sa.startsWith('<section')).toBe(true);
  for (const c of ['bg-fill-subtle', 'border-y', 'mt-2.5', 'md:mt-12']) expect(sa).toContain(c);
  expect(sa).not.toContain('bg-surface');
  expect(r(createElement(Row, null, 'R'))).toContain('border-fill');
  expect(rowClass).toContain('first:border-t-0');
  ```
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/ui-section-block-ssr.test.ts` → FAIL(모듈 없음)
- [ ] **Step 3: 구현** — 위 Interfaces 그대로 두 파일을 만든다. `cn`은 `@/lib/cn`에서 가져온다. 서버 컴포넌트다(`'use client'` 없음). `Block`의 `as`는 `const Tag = as ?? 'div'`로 처리하고 나머지 props는 펼쳐 전달한다.
- [ ] **Step 4: 통과 확인** — 같은 명령 → PASS
- [ ] **Step 5: 커밋**
  ```bash
  git add components/ui/section.tsx components/ui/block.tsx tests/components/ui-section-block-ssr.test.ts
  git commit -m "feat(ui): B안 Section·Block·Row 공통 컴포넌트

  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
  ```

### Task 2: 히어로 띠 + 동네 거래 패널

**Files:**
- Modify: `app/(public)/_components/home-layout.ts`(상수 3개 추가, `heroRowClass` 값 유지)
- Modify: `app/(public)/page.tsx`(최상위 래퍼만. 섹션 순서 불변)
- Modify: `app/(public)/_components/hero-section.tsx`
- Modify: `app/(public)/_components/hero-search.tsx`
- Modify: `app/(public)/_components/dong-transaction-panel.tsx`(render 부분 클래스, `DEAL_BADGE`/`DEAL_LABEL` 제거)
- Test: `tests/components/home-layout.test.ts`, `tests/components/hero-section.test.tsx`, `tests/components/dong-transaction-panel.test.tsx`(모두 기존 파일에 `it` 추가)

**Interfaces:**
- Consumes: PR1 `Badge`, `dealTypeTone(dealType)`, `dealTypeLabel(dealType)` (`components/ui/badge.tsx`), `Chip` (`components/ui/chip.tsx`, `active` → `aria-pressed`)
- Produces (`home-layout.ts`):
  ```ts
  export const HERO_BAND_CLASS = 'xl:border-b xl:border-line xl:bg-surface';
  export const HERO_CONTAINER_CLASS = 'mx-auto max-w-[1180px] xl:px-6 xl:pt-12 xl:pb-11';
  export const HOME_BODY_CLASS = 'mx-auto max-w-[1180px] pb-16 md:px-6';
  export function heroRowClass(hasPanel: boolean): string  // 기존 그대로
  ```
  page.tsx 구조: `<>` → `<div className={HERO_BAND_CLASS}><div className={cn(HERO_CONTAINER_CLASS, heroRowClass(panel !== null))}><HeroSection/>{panel}</div></div>` → `<div className={HOME_BODY_CLASS}>…기존 순서 그대로…</div>`. 기존 `<section className="mx-auto max-w-[1180px] px-6 py-12">` 래퍼는 없앤다.

- [ ] **Step 1: 실패하는 테스트 추가**
  - `home-layout.test.ts`:
    ```ts
    it('히어로 띠는 xl부터만 흰 바탕 — 그 아래는 히어로·패널이 각자 블록', () => {
      expect(HERO_BAND_CLASS.split(' ').every((c) => c.startsWith('xl:'))).toBe(true);
      expect(HERO_BAND_CLASS).toContain('xl:bg-surface');
    });
    it('본문 컨테이너는 모바일 좌우 패딩이 없다(블록이 꽉 차게)', () => {
      expect(HOME_BODY_CLASS).toContain('md:px-6');
      expect(HOME_BODY_CLASS).not.toMatch(/(^| )px-/);
    });
    ```
  - `hero-section.test.tsx`(`describe('B안 히어로')`):
    ```ts
    const out = html();
    expect(out).not.toContain('rounded-card');                    // 카드 껍데기 없음
    for (const c of ['bg-surface', 'border-b', 'xl:bg-transparent', 'xl:border-0', 'md:text-[38px]', 'text-[27px]']) expect(out).toContain(c);
    expect(out).toContain('border-2'); expect(out).toContain('border-brand');   // 검색 2px brand
    expect(out).not.toContain('🔍');
    expect(out).not.toContain('var(--color-');                     // 이 두 파일은 전부 유틸리티로
    const withRegions = renderToStaticMarkup(<HeroSection popularRegions={[{ sido: '서울', sigungu: '송파구', sigunguCode: '11710' } as PopularRegion]} />);
    expect(withRegions).toContain('# 송파구');                     // 운영 문구 유지
    expect(withRegions).toMatch(/rounded-chip[^"]*bg-fill|bg-fill[^"]*rounded-chip/);
    ```
    (`PopularRegion`의 실제 필드는 `lib/region.ts`에서 확인하고 필수 필드만 채운다.)
  - `dong-transaction-panel.test.tsx`(`describe('B안 표시')`):
    ```ts
    const out = html(ITEMS);   // JEONSE 1건 + WOLSE 1건
    expect(out).toContain('bg-deal-jeonse-bg'); expect(out).toContain('text-deal-jeonse');
    expect(out).toContain('bg-deal-monthly-bg'); expect(out).toContain('text-deal-monthly');
    for (const hex of ['#fee2e2', '#b91c1c', '#fef3c7', '#b45309']) expect(out).not.toContain(hex);
    expect(out).toContain('xl:bg-fill-subtle'); expect(out).toContain('border-y');
    expect(out).toContain('aria-pressed="true"');                   // 전체 칩 활성
    expect(out).toMatch(/aria-pressed="true"[^>]*bg-brand-soft|bg-brand-soft[^>]*aria-pressed="true"/);
    expect(out).not.toContain('bg-[var(--color-sky)]');
    expect(out).toContain('rounded-field');                          // 셀렉트
    ```
    `SALE` 행 단언을 위해 fixture에 매매 1건을 더한 지역 배열을 이 `describe` 안에서만 쓰고 `bg-deal-sale-bg`를 단언한다. 기존 `ITEMS`는 바꾸지 않는다.
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/home-layout.test.ts tests/components/hero-section.test.tsx tests/components/dong-transaction-panel.test.tsx` → 새 `it`만 FAIL
- [ ] **Step 3: 구현**
  - `home-layout.ts`: 위 상수 3개를 추가하고 각각에 xl 기준 한 줄 주석을 단다. page.tsx 래퍼를 Interfaces대로 바꾼다.
  - `hero-section.tsx` 루트 `<section>`: `flex flex-col gap-3.5 border-b border-line bg-surface px-4 pb-6 pt-[18px] md:gap-[18px] md:px-6 md:pb-11 md:pt-12 xl:border-0 xl:bg-transparent xl:p-0`. eyebrow는 알약을 빼고 `text-[13px] font-bold text-brand`. h1은 `text-[27px] font-extrabold leading-[1.28] tracking-[-0.035em] text-ink md:text-[38px] md:leading-[1.24]`로 하고 강조 `<span>` 래퍼를 지운다(글자는 같음). 설명은 `text-[15px] text-ink-sub`. CTA 래퍼는 `grid grid-cols-2 gap-2 md:flex`. 1차 버튼은 `rounded-field bg-brand px-[22px] py-3 font-bold text-white hover:bg-brand-strong text-center`, 2차 버튼은 `rounded-field border border-line bg-surface px-4 py-[11px] font-bold text-ink hover:bg-fill text-center`. 개별 `mt-*`는 부모 gap으로 대체한다.
  - `hero-search.tsx`: 루트 `relative`(mt-6 제거). 검색 바는 `flex h-[52px] overflow-hidden rounded-field border-2 border-brand bg-surface focus-within:ring-2 focus-within:ring-brand-soft md:h-14`이다. 🔍 span을 지운다. input은 `min-w-0 flex-1 bg-transparent px-3 text-base text-ink outline-none placeholder:text-muted md:px-4`. 버튼은 `flex shrink-0 items-center gap-1.5 bg-brand px-4 font-bold text-white hover:bg-brand-strong md:px-6`이고 `<Search size={18} aria-hidden />` 뒤에 "검색"을 둔다(모바일도 글자 유지). 결과 패널은 `rounded-card border-line bg-surface shadow-overlay`. 인기 지역 줄은 `mt-3.5 flex flex-wrap items-center gap-1.5 md:mt-[18px]`, 라벨은 `w-full text-[13px] font-medium text-muted md:mr-1.5 md:w-auto`, 칩 Link는 `rounded-chip bg-fill px-[11px] py-1.5 text-sm font-semibold text-ink-sub hover:text-ink`("# " 유지).
  - `dong-transaction-panel.tsx` 루트 `<section>`: `mt-2.5 border-y border-line bg-surface px-4 py-5 md:mx-6 md:mt-6 md:rounded-section md:border xl:mx-0 xl:mt-0 xl:rounded-card xl:bg-fill-subtle xl:p-5`. h2는 `text-lg font-bold text-ink xl:text-[17px]`, 부제는 `text-[13px] text-muted`. 셀렉트 4개는 `h-[42px] min-w-0 flex-1 rounded-field border border-line bg-surface px-2.5 text-sm font-semibold xl:h-10`(줄 래퍼 `flex gap-1.5`). 거래유형 세그먼트 대신 `<div className="mt-2.5 flex gap-1">{DEAL_TABS.map(t => <Chip key active={deal === t.key} onClick={() => setDeal(t.key)} className={deal === t.key ? undefined : 'xl:bg-surface'}>{t.label}</Chip>)}</div>`를 쓴다. 목록 래퍼는 `mt-1.5 border-t border-line`, `divide-line`, li `py-[11px]`. 단지명은 `text-[15px] font-bold text-ink hover:underline`, 메타는 `text-[13px] text-muted tabular-nums`. 배지는 `<Badge tone={dealTypeTone(t.dealType)}>{dealTypeLabel(t.dealType)}</Badge>`, 가격은 `text-[15px] font-extrabold text-ink tabular-nums`. `DEAL_BADGE`·`DEAL_LABEL`은 지운다. 더보기 버튼은 `mt-2 w-full rounded-field bg-fill py-2.5 text-sm font-semibold text-ink xl:border xl:border-line xl:bg-surface hover:bg-fill`, 다시 시도 버튼은 `rounded-field border border-line px-3 py-1.5 text-sm font-semibold text-ink`. 스켈레톤·트랙은 `bg-fill`, thumb은 `bg-brand`다. 높이 상수 주석(VISIBLE_COUNT, 285px)은 건드리지 않는다. 행 높이가 바뀌면 Task 6 실측 후 285를 갱신한다.
- [ ] **Step 4: 통과 확인** — Step 2 명령 → 전부 PASS(기존 `it` 포함)
- [ ] **Step 5: 커밋**
  ```bash
  git add 'app/(public)'/_components/home-layout.ts 'app/(public)'/page.tsx 'app/(public)'/_components/hero-section.tsx 'app/(public)'/_components/hero-search.tsx 'app/(public)'/_components/dong-transaction-panel.tsx tests/components/home-layout.test.ts tests/components/hero-section.test.tsx tests/components/dong-transaction-panel.test.tsx
  git commit -m "feat(home): B안 히어로 띠·동네 거래 패널 — 거래유형 deal 토큰, 칩 탭, 모바일 독립 블록

  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
  ```

### Task 3: 목적별 카드 · 대표 분석 · 추천 가이드 · 출처 안내

**Files:**
- Modify: `app/(public)/_components/home-purpose-cards.tsx`
- Modify: `app/(public)/_components/home-featured-analysis.tsx`
- Modify: `app/(public)/_components/home-recommended-guides.tsx`
- Modify: `app/(public)/_components/home-data-sources.tsx`
- Test: `tests/components/home-redesign-ssr.test.ts`(`describe('B안 레이아웃')` 추가)

**Interfaces:**
- Consumes: Task 1 `Section`, `Block`, `rowClass`. PR1 `Badge`(`tone="brand"`, `className`으로 `text-sm` 덮어쓰기. `cn`이라 `text-xs`가 결과에 남지 않는다)

- [ ] **Step 1: 실패하는 테스트 추가**
  ```ts
  describe('B안 레이아웃', () => {
    const purpose = r(createElement(HomePurposeCards));
    it('목적별: 한 블록 안 4칸(데스크톱 세로 구분선, 모바일 가로 구분선)', () => {
      for (const c of ['md:rounded-section', 'md:grid-cols-4', 'md:divide-x', 'divide-y', 'divide-fill']) expect(purpose).toContain(c);
      expect(purpose).not.toContain('rounded-card');
      expect(purpose).toContain('aria-labelledby="home-purpose-h"');
    });
    const fa = r(createElement(HomeFeaturedAnalysis));
    it('대표 분석: Section + 블록, 막대는 토큰색', () => {
      expect(fa).toContain('md:rounded-section'); expect(fa).toContain('md:p-7');
      expect(fa).toContain('bg-brand-soft');            // eyebrow 배지
      expect(fa).toContain('bg-fill');                  // 막대 트랙
      for (const hex of ['#e2ebf8', '#93b4ee']) expect(fa).not.toContain(hex);
      expect(fa).toContain('href="/guide"');            // action 링크 유지
    });
    it('추천 가이드: 카드 그리드 → 블록 안 행', () => {
      const g = r(createElement(HomeRecommendedGuides, { guides: [{ slug: 'a', title: 't', summary: 's', label: '실거래' }, { slug: 'b', title: 't2', summary: 's2', label: '청약' }] }));
      expect(g).toContain('md:rounded-section'); expect(g).toContain('first:border-t-0');
      expect(g).not.toContain('lg:grid-cols-4'); expect(g).not.toContain('rounded-card');
    });
    it('출처 안내: 혼자 서는 subtle 블록', () => {
      const d = r(createElement(HomeDataSources));
      expect(d.startsWith('<section')).toBe(true);
      for (const c of ['bg-fill-subtle', 'border-y', 'md:rounded-section', 'aria-labelledby="home-sources-h"']) expect(d).toContain(c);
    });
    it('네 섹션 모두 표면 그림자·var() 표기 없음', () => {
      const all = [purpose, fa, r(createElement(HomeDataSources))].join('');
      expect(all).not.toMatch(/shadow-/); expect(all).not.toContain('var(--color-');
    });
  });
  ```
  기존 `M-2`(text-xs·text-[13px] 없음)와 `M-8`, 문구 단언은 그대로 통과해야 한다.
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/home-redesign-ssr.test.ts` → 새 `it` FAIL
- [ ] **Step 3: 구현**
  - 목적별: `<Section titleId="home-purpose-h" title="어떤 정보를 찾고 계세요?">`와 `<Block className="divide-y divide-fill md:grid md:grid-cols-4 md:divide-x md:divide-y-0">`. 각 Link는 `flex flex-col gap-0.5 py-3 first:pt-0 last:pb-0 md:gap-1.5 md:p-[22px] md:first:pt-[22px] md:last:pb-[22px] hover:bg-fill-subtle`. 아이콘은 타일 없이 `hidden text-brand md:block`(22px). 제목은 `text-base font-bold text-ink md:text-[17px]`, 설명은 `text-sm text-ink-sub`, CTA는 `text-sm font-bold text-brand`(모바일도 표시, `mt-auto` 유지).
  - 대표 분석: `<Section titleId="home-analysis-h" title="데이터로 읽는 부동산" caption="임장ON이 공공 원자료를 직접 집계한 결과입니다." action={<Link href="/guide" className="text-sm font-semibold text-ink-sub hover:text-ink">분석 가이드 전체 →</Link>}>`와 `<Block className="flex flex-col gap-6 md:flex-row md:flex-wrap md:gap-9 md:p-7">`. 좌우 열은 각각 `md:min-w-0 md:flex-[1_1_420px]`/`md:flex-[1_1_380px]`. eyebrow는 `<Badge tone="brand" className="self-start text-sm">`, 제목 h3는 `text-lg font-extrabold leading-[1.35] tracking-[-0.02em] text-ink md:text-[21px]`, 본문은 `text-sm text-ink-sub`. dl은 fill 상자 대신 `grid grid-cols-[72px_1fr] gap-x-3 gap-y-1 border-t border-fill pt-3 text-sm`(dt `text-muted font-medium`, dd `text-ink`). 원문 링크는 `text-sm font-bold text-brand hover:underline`. 막대 트랙은 `h-2 rounded-[4px] bg-fill`, 채움은 전부 `bg-brand`(강조 행은 라벨만 `font-bold text-ink`). 표는 th `border-b border-line py-2 text-sm font-semibold text-muted`, td `border-b border-fill py-2.5`(좌우 px 0).
  - 추천 가이드: `<Section titleId="home-guides-h" … caption="운영 데이터로 직접 세어 본 분석입니다." action={가이드 전체 → 링크}>`와 `<Block className="md:px-7 md:py-1.5">`. 각 Link는 `cn(rowClass, 'flex-col items-start gap-1 md:flex-row md:items-center md:gap-3 md:py-4 hover:bg-fill-subtle')`. 배지는 `<Badge tone="brand" className="shrink-0 text-sm md:w-[52px] md:justify-center">`, 가운데는 `<span className="min-w-0 flex-1">` 안에 제목 `block text-base font-bold text-ink`와 요약 `line-clamp-2 text-sm text-ink-sub`. "읽어 보기 →"는 `shrink-0 text-sm font-medium text-muted`.
  - 출처 안내: 루트를 `<Block as="section" standalone tone="subtle" aria-labelledby="home-sources-h" className="flex flex-col gap-6 md:flex-row md:flex-wrap md:gap-8 md:p-7">`로 바꾼다. 좌는 `md:flex-[1_1_320px]`, 우는 `md:flex-[1.4_1_460px] overflow-x-auto`. h2는 `text-[17px] font-bold text-ink md:text-lg`, 설명은 `text-sm text-ink-sub`, 링크는 `text-sm font-bold text-brand`. 표는 대표 분석 표와 같은 규칙이고 갱신 열은 `font-bold text-ink`.
- [ ] **Step 4: 통과 확인** — Step 2 명령 → PASS(기존 포함)
- [ ] **Step 5: 커밋**
  ```bash
  git add 'app/(public)'/_components/home-purpose-cards.tsx 'app/(public)'/_components/home-featured-analysis.tsx 'app/(public)'/_components/home-recommended-guides.tsx 'app/(public)'/_components/home-data-sources.tsx tests/components/home-redesign-ssr.test.ts
  git commit -m "feat(home): B안 목적별 카드·대표 분석·추천 가이드·출처 안내 블록화

  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
  ```

### Task 4: 청약 보드 · 월 주거비 계산기

**Files:**
- Modify: `app/(public)/_components/weekly-subscription-board.tsx`
- Modify: `app/(public)/_components/weekly-board.tsx`
- Modify: `app/(public)/_components/subscription-board-item.tsx`(`className` prop + 상태 톤 매핑)
- Modify: `app/(public)/_components/housing-cost-calculator.tsx`
- Modify: `app/(public)/page.tsx`(계산기 `<section>` → `Section`)
- Test: `tests/components/weekly-board-ssr.test.ts`(추가), `tests/components/housing-cost-calculator-ssr.test.ts`(추가), `tests/components/subscription-board-item-ssr.test.ts`(신규)

**Interfaces:**
- Consumes: Task 1 `Section`, `Block`. PR1 `Badge`, `BadgeProps`
- Produces (`subscription-board-item.tsx`):
  ```ts
  export function boardBadgeTone(item: Pick<WeeklyBoardItem, 'tone' | 'badge'>): NonNullable<BadgeProps['tone']>
  // gray → 'sub-closed' · blue → 'sub-upcoming'
  // orange & badge 'D-1' → 'sub-d1' · orange 그 외('오늘 마감'·'마감일'·D-day 라벨) → 'sub-today'
  // green & badge '접수시작' → 'sub-start' · green 그 외(D-n·진행중) → 'sub-open'
  export function SubscriptionBoardItem(props: { item: WeeklyBoardItem; className?: string }): JSX.Element
  ```
  (`lib/subscription.ts`의 `BoardTone`/`boardTone`은 바꾸지 않는다. 데이터 계층 불변)

- [ ] **Step 1: 실패하는 테스트**
  - `subscription-board-item-ssr.test.ts`: 위 매핑 6경우를 표로 단언한다(`{tone:'orange',badge:'D-1'}→'sub-d1'`, `{tone:'orange',badge:'마감일'}→'sub-today'`, `{tone:'orange',badge:'오늘 마감'}→'sub-today'`, `{tone:'green',badge:'접수시작'}→'sub-start'`, `{tone:'green',badge:'D-5'}→'sub-open'`, `{tone:'blue',badge:'예정'}→'sub-upcoming'`, `{tone:'gray',badge:'마감'}→'sub-closed'`). 렌더 결과는 `className="bg-fill-subtle"`을 넘기면 출력에 `bg-fill-subtle`이 있고 `bg-white`가 없어야 한다(twMerge 덮어쓰기). 배지는 `bg-sub-d1-bg`를 포함해야 한다.
  - `weekly-board-ssr.test.ts`(`describe('B안')`):
    ```ts
    const days = Array.from({ length: 7 }, (_, i) => day({ md: `12.0${i + 3}`, isToday: i === 3, items: [item(String(i))] }));
    const h = renderToStaticMarkup(createElement(WeeklyBoard, { days }));
    for (const c of ['overflow-x-auto', 'snap-x', 'md:grid-cols-7', 'md:overflow-visible', 'basis-[150px]', 'md:border-l', 'md:border-fill']) expect(h).toContain(c);
    expect(h).toContain('border-brand');            // 오늘 카드(모바일)
    expect(h).toContain('md:bg-brand-soft/50');     // 오늘 열(데스크톱)
    expect(h).toContain('bg-fill-subtle');          // 항목 상자
    expect(h).not.toContain('text-[10px]');
    expect(h).toContain('TODAY');                   // 운영 문구 유지
    ```
  - `housing-cost-calculator-ssr.test.ts`:
    ```ts
    it('B안: 블록 하나, 결과는 좌측 구분선(회색 상자 없음)', () => {
      for (const c of ['md:rounded-section', 'md:border-l', 'border-fill', 'rounded-field', 'focus-within:border-brand']) expect(h).toContain(c);
      expect(h).not.toContain('rounded-[18px]'); expect(h).not.toContain('#b91c1c'); expect(h).not.toContain('var(--color-');
    });
    ```
    `#b91c1c`는 오류 문구 클래스(`text-danger`로 교체)다. 기본값에서는 렌더되지 않으므로 소스 문자열 단언을 하나 더 둔다: `fs.readFileSync('app/(public)/_components/housing-cost-calculator.tsx','utf8')`에 `#b91c1c` 없음, `text-danger` 있음.
  - `weekly-subscription-board`는 기존 테스트가 없다. 같은 `weekly-board-ssr.test.ts`에 `WeeklySubscriptionBoard`를 `{summary:{open:12,upcoming:5,closed:4},total:0,days:[]}`로 렌더해 단언한다: `bg-sub-open-bg`, `bg-sub-upcoming-bg`, `bg-sub-closed-bg`, `aria-labelledby="home-subscription-h"`, emerald/sky/slate 문자열 없음, `표시할 청약 일정이 없습니다.` 유지.
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/weekly-board-ssr.test.ts tests/components/housing-cost-calculator-ssr.test.ts tests/components/subscription-board-item-ssr.test.ts` → 새 단언 FAIL
- [ ] **Step 3: 구현**
  - `weekly-subscription-board.tsx`: `<Section titleId="home-subscription-h" title="청약 일정을 한눈에" caption="오늘 기준 전후 3일 · 진행중·예정·마감 일정" action={<>{요약 Badge 3개}<Link href="/subscription" className="ml-2 text-sm font-semibold text-ink-sub hover:text-ink">전체 보기 →</Link></>}>`. 요약은 `<Badge tone="sub-open|sub-upcoming|sub-closed"><strong className="tabular-nums">{n}</strong>{label}</Badge>`(숫자→라벨 순서 유지, 점 제거)다. 본문은 `<Block className="md:overflow-hidden">`에 `WeeklyBoard`, 0건이면 같은 Block에 `md:px-5 md:py-8 text-center`. `SourceCaption`은 Block 뒤에 그대로 둔다.
  - `weekly-board.tsx`: 그리드는 `-mr-4 flex snap-x gap-2 overflow-x-auto pr-4 md:mr-0 md:grid md:grid-cols-7 md:gap-0 md:overflow-visible md:pr-0`. DayCell은 `flex shrink-0 basis-[150px] snap-start flex-col gap-2 rounded-[12px] border border-line p-2.5 md:min-w-0 md:basis-auto md:rounded-none md:border-0 md:border-l md:border-fill md:px-2.5 md:py-3 md:first:border-l-0`이고, 오늘은 `border-2 border-brand md:border-0 md:border-l md:bg-brand-soft/50`을 더한다. 헤더는 한 줄 `<strong className="text-sm font-bold tabular-nums text-ink">{weekday} {md}</strong>`(오늘이면 `text-brand`) 옆에 TODAY 태그 `rounded-tag bg-brand-soft px-1.5 py-0.5 text-xs font-bold text-brand-strong`. 빈 날은 `text-sm text-muted`, 더보기 버튼은 `text-left text-sm font-bold text-muted hover:text-ink`. 항목에는 `className={day.isToday ? 'rounded-chip border-transparent bg-surface p-2' : 'rounded-chip border-transparent bg-fill-subtle p-2'}`를 넘긴다. `perDay` 기본값 4는 유지한다.
  - `subscription-board-item.tsx`: `cn(기존 클래스, className)`과 `<Badge tone={boardBadgeTone(item)}>`. 이름은 `text-sm font-bold text-ink`, 지역은 `text-[13px] text-muted`.
  - `housing-cost-calculator.tsx`: 루트를 `<Block className="flex flex-col gap-3.5 md:flex-row md:flex-wrap md:gap-8 md:p-7">`로 바꾸고, 첫 `<p>만기일시상환 기준</p>`을 지운다(→ page의 Section caption). 좌는 `md:min-w-0 md:flex-[1_1_460px]`, 제목 h3는 `text-[19px] font-extrabold text-ink`. 입력 상자는 `flex h-[46px] items-center rounded-field border border-line bg-surface px-3 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand-soft md:h-12 md:px-3.5`, 오류는 `text-danger`. 우측은 `flex flex-col gap-2.5 border-t border-fill pt-3.5 md:min-w-0 md:flex-[1_1_320px] md:border-l md:border-t-0 md:pl-8 md:pt-0`. 라벨 "예상 월 주거비"는 `text-sm font-medium text-muted`, 합계는 `text-[30px] font-extrabold leading-[1.1] tracking-[-0.02em] text-ink md:text-[34px]`(aria-live 유지). dl은 `flex flex-col gap-1.5 border-t border-fill pt-3 text-[15px] tabular-nums`(행 border 제거, dt `text-ink-sub`, dd `font-bold text-ink`). 안내문은 `text-sm text-muted`.
  - `page.tsx`: `<Section id="housing-cost" titleId="home-housing-h" title="월 주거비 계산기" caption="만기일시상환 기준"><HousingCostCalculator /></Section>`.
- [ ] **Step 4: 통과 확인** — Step 2 명령 → PASS. 기존 `housing-cost` 단언(`만기일시상환`은 안내문에 남음, M-1~M-3)도 통과해야 한다.
- [ ] **Step 5: 커밋**
  ```bash
  git add 'app/(public)'/_components/weekly-subscription-board.tsx 'app/(public)'/_components/weekly-board.tsx 'app/(public)'/_components/subscription-board-item.tsx 'app/(public)'/_components/housing-cost-calculator.tsx 'app/(public)'/page.tsx tests/components/weekly-board-ssr.test.ts tests/components/housing-cost-calculator-ssr.test.ts tests/components/subscription-board-item-ssr.test.ts
  git commit -m "feat(home): B안 청약 보드(모바일 가로 스크롤·청약 상태 톤)·주거비 계산기 블록

  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
  ```

### Task 5: 실거래 허브 · 생활권 허브 · 한입 브리핑

**Files:**
- Modify: `app/(public)/_components/type-hub.tsx`
- Modify: `app/(public)/_components/amenity-hub.tsx`(`GROUP_ICONS`·`ITEM_ICONS` export 유지)
- Modify: `app/(public)/_components/market-briefing.tsx`
- Modify: `app/(public)/page.tsx`(`<div className="mt-12"><TypeHub/></div>`와 `<div id="life">` 래퍼 → 2열 래퍼 하나)
- Test: `tests/components/home-hubs-briefing-ssr.test.ts`(신규)

**Interfaces:**
- Consumes: Task 1 `Section`, `Block`, `rowClass`
- page.tsx: `<div className="md:mt-12 md:grid md:grid-cols-2 md:items-start md:gap-4"><TypeHub /><AmenityHub /></div>`. 두 허브의 `Section`은 `className="md:mt-0"`, AmenityHub는 `id="life"`.

- [ ] **Step 1: 실패하는 테스트** — fixture `MarketBriefing`(`refDate:'2026-12-08'`, `isFallback:false`, summary 5종 모두 채움, popularRegions 5개, surgeRegions 2개, hashtags 3개):
  ```ts
  const t = r(createElement(TypeHub));
  it('실거래 허브: Section + 블록 행, 색 원 tint 없음', () => {
    expect(t).toContain('aria-labelledby="home-typehub-h"'); expect(t).toContain('md:rounded-section'); expect(t).toContain('first:border-t-0');
    for (const s of ['#ede9fe', '#dcfce7', 'rounded-full']) expect(t).not.toContain(s);
    for (const href of ['/list?type=apt', '/list?type=officetel', '/list?type=villa']) expect(t).toContain(`href="${href}"`);
  });
  const a = r(createElement(AmenityHub));
  it('생활권 허브: id=life 앵커, 그룹=행, 항목=fill 칩', () => {
    expect(a).toContain('id="life"'); expect(a).toContain('scroll-mt-24'); expect(a).toContain('md:mt-0');
    expect(a).toMatch(/rounded-chip[^"]*bg-fill/); expect(a).toContain('전체 보기"');   // 그룹 링크 aria-label 유지
  });
  const b = r(createElement(MarketBriefing, { briefing: FIXTURE }));
  it('브리핑: 타일 5칸 한 블록, 인기·발견 두 블록, 토큰색', () => {
    expect(b).toContain('aria-labelledby="home-briefing-h"');
    expect((b.match(/md:rounded-section/g) ?? []).length).toBe(3);
    for (const c of ['md:border-l', 'border-fill', 'grid-cols-2', 'text-deal-jeonse', 'bg-brand']) expect(b).toContain(c);
    for (const s of ['border-dashed', '#e8f8f1', 'bg-[var(--color-sky-soft)]']) expect(b).not.toContain(s);
    expect(b).toContain('📈');                      // 이모지는 PR11까지 유지
    expect(r(createElement(MarketBriefing, { briefing: null }))).toBe('');
  });
  it('세 컴포넌트 모두 표면 그림자 없음', () => { expect([t, a, b].join('')).not.toMatch(/shadow-/); });
  ```
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/home-hubs-briefing-ssr.test.ts tests/lib/amenity-hub-icons.test.ts` → 새 파일 FAIL, 아이콘 테스트 PASS 유지
- [ ] **Step 3: 구현**
  - `type-hub.tsx`: `<Section titleId="home-typehub-h" title="실거래가 보러가기" className="md:mt-0"><Block className="md:px-6 md:py-1.5">`. 각 Link는 `cn(rowClass, 'py-3.5 hover:bg-fill-subtle')`이다. 이모지 span은 tint와 원을 빼고 `text-xl` aria-hidden으로 둔다. 라벨은 `block text-base font-bold text-ink`, 설명은 `block text-sm text-muted`, 화살표 "→"는 `ml-auto text-muted`. `HUB_ITEMS`의 `tint` 필드가 쓰이지 않게 되면 지운다.
  - `amenity-hub.tsx`: `<Section id="life" titleId="home-life-h" title="생활권까지 함께 보기" caption={기존 삼항 문구 그대로} className="md:mt-0"><Block className="md:px-6 md:py-1.5">`. 그룹마다 `<div className={cn(rowClass, 'flex-wrap py-3.5')}>`를 둔다. 왼쪽은 `<strong className="flex items-center gap-1.5 text-base font-bold text-ink"><GroupIcon size={18} className="text-muted" aria-hidden />{label}</strong>`, 오른쪽은 `<div className="flex flex-wrap items-center gap-1.5">`에 항목 칩 Link `inline-flex items-center gap-1.5 rounded-chip bg-fill px-[11px] py-1.5 text-sm font-semibold text-ink-sub hover:text-ink`(ItemIcon 15px 유지)와 그룹 Link(`aria-label={`${label} 전체 보기`}`, `ml-1.5 text-sm font-semibold text-ink-sub hover:text-ink`, 글자 "더보기 →").
  - `market-briefing.tsx`: `<Section titleId="home-briefing-h" title="📈 오늘의 부동산 한입 브리핑" caption={`${Number(mm)}월 ${Number(dd)}일${isFallback ? ' 최근' : ''} 수집 기준 · 매매`}>`. 해시태그 줄은 `mb-3 flex flex-wrap gap-1.5`, 칩은 `rounded-chip border border-line bg-surface px-[11px] py-1.5 text-sm font-semibold text-ink-sub`. 타일 블록은 `<Block className="md:px-2 md:py-[22px]">`, h3는 `text-base font-bold text-ink md:px-5`(강조 span 제거, 글자 같음). 타일 래퍼는 `mt-3 grid grid-cols-2 gap-3.5 md:flex md:flex-wrap md:gap-0`, Tile은 `md:min-w-0 md:flex-[1_1_170px] md:border-l md:border-fill md:px-5 md:py-1 md:first:border-l-0`. k는 `text-[13px] text-muted`, v는 `text-[21px] font-extrabold tabular-nums text-ink md:text-2xl`(링크면 `hover:underline`, 색은 ink), sub는 `truncate text-[13px] text-muted`. 인기·발견 래퍼는 `mt-4 flex flex-col gap-4 md:flex-row`, 각각 `<Block className="md:flex-1 md:p-[22px]">`(모바일은 Section 띠 안에서 이어짐). 순위는 `w-4 text-sm font-bold text-ink`(사각형 제거), 막대는 `h-2 flex-1 overflow-hidden rounded-[4px] bg-fill` 안에 `bg-brand`, 건수는 `w-9 text-right text-sm tabular-nums text-ink`, li 점선 제거(`flex flex-col gap-2.5`). 발견 행은 `rowClass`이고 %는 `font-bold tabular-nums text-deal-jeonse`(배경 제거). `SourceCaption`은 Section 끝에 그대로 둔다.
- [ ] **Step 4: 통과 확인** — Step 2 명령 → PASS
- [ ] **Step 5: 커밋**
  ```bash
  git add 'app/(public)'/_components/type-hub.tsx 'app/(public)'/_components/amenity-hub.tsx 'app/(public)'/_components/market-briefing.tsx 'app/(public)'/page.tsx tests/components/home-hubs-briefing-ssr.test.ts
  git commit -m "feat(home): B안 실거래·생활권 허브 나란히, 한입 브리핑 블록화

  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
  ```

### Task 6: 전체 검증(스펙 §6)

**Files:** 코드 변경 없음. 실패하면 원인 태스크로 돌아가 고친다. 그때만 `dong-transaction-panel.tsx`의 285px 실측 상수를 갱신할 수 있다.

- [ ] **Step 1: 정적 검사** — `pnpm lint && pnpm typecheck` → 0 errors(미사용 `DEAL_BADGE`·`DEAL_LABEL`·`tint`·import 없음)
- [ ] **Step 2: 유닛·통합** — `pnpm test` → 전부 PASS. briefing 병렬 집계 flake(기존 잔존, 메모리 `feedback_briefing_test_parallel_db_flake`)는 단독 재실행으로 구분한다.
- [ ] **Step 3: 빌드** — `pnpm build` → 성공(ci.yml에 build가 없어 여기서만 잡힌다)
- [ ] **Step 4: e2e** — `pnpm seed:e2e && pnpm test:e2e:local` → 전부 PASS. 홈을 여는 spec(`search`, `subscription-nav`, `life-menu`, `amenity-hidden`, `mobile-nav`)을 특히 본다. 실패하면 셀렉터를 역할·텍스트 기준으로 고친다. 문구는 바꾸지 않는다.
- [ ] **Step 5: 실데이터 스크린샷** — 운영 DB 읽기 전용 터널로 로컬 dev를 띄운다(메모리 `feedback_readonly_tunnel_qa`의 절차. env 파일은 `.env.qa.local`, 시작 전 UPDATE가 25006으로 막히는지 확인). Playwright MCP로 `/`를 1280×(전체), 390×(전체), 1024×(전체) 세 장 찍는다. 시안 두 파일을 같은 폭으로 열어 나란히 비교하고 섹션별로 확인한다.
  - 섹션 순서가 매핑표 1→10과 같다(HomeNews는 미표시).
  - 390: 블록이 꽉 차고 사이가 10px 회색이다. `document.scrollingElement.scrollWidth === 390`. 청약 보드만 가로 스크롤된다.
  - 1024: 히어로 흰 띠 아래에 패널이 회색 간격을 두고 독립 블록으로 있다.
  - 동네 패널: 전세 = 청록, 월세 = 주황, 매매 = 파랑 태그(분홍이 없어야 함). 시도 "전남광주통합특별시"를 골라 셀렉트 잘림 정도를 기록한다. 더보기를 펼쳐 스크롤 높이가 접힘 높이와 같은지 실측한다(다르면 285 갱신).
  - `#housing-cost`·`#life` 카드를 클릭하면 제목이 헤더에 가리지 않는다.
  - 홈 밖 영향: `/finance/<아무 seq>`와 `/jeonse-guarantee/<아무 코드>`의 청약 카드 배지가 sub-* 색이고 카드 모양은 그대로다.
  - 키보드: 동네 패널 칩을 Tab으로 이동하고 Space로 토글한다(`aria-pressed`). 청약 보드 가로 스크롤 영역은 Tab 이동으로 항목 링크가 보이는 위치까지 스크롤된다.
  - 끝나면 터널과 dev 서버를 끄고 `.env.qa.local`을 지운다.
- [ ] **Step 6: 대비** — 이 PR에서 새로 쓴 쌍(`muted`/`fill-subtle`, `brand-strong`/`brand-soft`, `deal-*`/`deal-*-bg`, `sub-*`/`sub-*-bg`, `text-brand`/`bg-brand-soft/50`)이 §2.1 표에 있는지 확인한다. `brand`/`brand-soft 50%`(오늘 날짜 글자)는 표에 없다. 계산해서 4.5 이상인지 PR 본문에 적는다.
- [ ] **Step 7: 결과 보고** — 스크린샷 3장(+ 시안 대조)과 위 체크 결과를 사용자에게 보고하고 승인을 기다린다. 머지는 곧 배포이므로 승인 전에는 PR을 머지하지 않는다.

---

## 시안과 다른 문구(운영 유지) — 컨트롤러 결정용

| # | 위치 | 시안 | 운영(유지) |
|---|---|---|---|
| 1 | 히어로 인기 지역 칩 | `송파구` | `# 송파구` |
| 2 | 모든 "더 보기" 류 링크·CTA 화살표 | `›` | `→` (실거래가 보기 →, 분석 가이드 전체 →, 전체 보기 →, 읽어 보기 →, 가이드 전체 →, 더보기 →, 서비스 소개 →, 데이터 출처 전체 →) |
| 3 | 청약 보드 오늘 표시 | `화 12.08 · 오늘` | 날짜 + `TODAY` 태그 |
| 4 | 청약 요약 배지 | `진행중 12` | `12 진행중`(숫자→라벨 순서) |
| 5 | 모바일 히어로 검색 버튼 | 아이콘만 | 아이콘 + `검색` |
| 6 | 생활권 허브 캡션 | `학교·병원·도시인프라` | `학교·병원·도시인프라 — 우리 동네 편의시설을 카테고리별로 둘러보세요.` |
| 7 | 이모지 | 없음 | 브리핑 📈🧾🔥📉🚀💡📍, 실거래 허브 🏢🏬🏘️ 유지(PR11). 히어로 🔍만 lucide로 교체 |
| 8 | 모바일 목적별 카드 | 설명 `같은 면적의 …`(최근 계약과 생략), CTA 대신 `›` | 데스크톱과 같은 설명 + CTA 글자 |
| 9 | 모바일 대표 분석 | 본문 축약, 메타를 캡션 한 줄로, 표 숨김, action `전체 ›` | 본문 전체, 메타 dl, 표, `분석 가이드 전체 →` |
| 10 | 모바일 계산기 | 제목·설명 숨김, 안내문 `이자만 계산했습니다. 실제 금융상품의 견적이 아닙니다.` | 제목·설명·안내문 전체 |
| 11 | 모바일 추천 가이드 | 요약 숨김, 캡션·전체 링크 숨김 | 요약(2줄 말줄임), 캡션, `가이드 전체 →` |
| 12 | 모바일 실거래 허브 | 칩 `아파트/오피스텔/다세대` | 행 `아파트 실거래가` 등 + 설명 |
| 13 | 모바일 브리핑 | 해시태그·최다 거래 평형 타일 숨김, 인기 동네 3개, 발견 1개(`오늘의 발견 · 서구`) | 전부 표시(인기 5, 발견 전체) |
| 14 | 모바일 출처 안내 | 짧은 라벨 행 4개(`병원·약국 시간`, `학교 공시` …), 링크 숨김 | 표 5행(`HOME_UPDATE_ROWS`), 링크 2개 |
| 15 | 모바일 섹션 캡션 | 대부분 숨김 | 표시 |
| 16 | 데스크톱 청약 셀당 노출 | 3건 | 4건(`perDay` 기본값) |
| 17 | 모바일 청약 시작 위치 | 오늘부터 보임 | 7일 첫날부터(가로 스크롤). 오늘로 자동 스크롤하려면 `useEffect`가 필요해 기능 추가로 보고 보류 |

표현만 바뀌고 문구는 그대로인 항목: h1과 브리핑 h3의 브랜드색 강조 span 제거, "만기일시상환 기준"이 계산기 안 eyebrow에서 섹션 캡션으로 이동.

시안과 다른 비문구 결정: 생활권 허브의 lucide 아이콘(그룹·항목)을 유지한다(`tests/lib/amenity-hub-icons.test.ts`가 고정. 시안에는 없음). 섹션 캡션은 시안 13px 대신 14px이다(기존 M-2 단언 + 읽는 문장이므로). 히어로 검색 radius는 시안 12px 대신 `rounded-field` 10px, 동네 패널 radius는 시안 16px 대신 `rounded-card` 14px이다(토큰 우선).
