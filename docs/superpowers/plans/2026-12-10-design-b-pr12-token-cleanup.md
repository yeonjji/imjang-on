# 디자인 B안 PR12 — 옛 토큰 별칭 정리·하드코딩 hex 토큰화 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 옛 색 별칭(`--color-card`·`soft`·`text`·`blue-dark`·`muted-on-soft`·`blue`·`sky`·`sky-soft`·`green`·`red`, `--shadow-soft`)의 사용처를 새 토큰 유틸리티로 바꾸고 `@theme`에서 별칭을 지운다. 토큰 값과 같은 하드코딩 hex를 토큰으로 바꾼다. `cn`(tailwind-merge v2)이 커스텀 radius·shadow 이름을 알게 한다. **렌더 결과의 시각 변화는 0이다.**

**Architecture:** 별칭은 모두 `var(--color-<새 토큰>)`를 가리키므로, `<접두>-[var(--color-<별칭>)]`을 `<접두>-<새 토큰>` 유틸리티로 바꾸면 Tailwind v4가 내는 선언이 `var(--color-<새 토큰>)`로 같아진다. 치환은 아래 매핑표 하나로만 한다(이름이 비슷해 보여도 표를 따른다). 시각 변화 0은 코드 변경 전에 찍은 기준 스크린샷과 변경 후 스크린샷의 픽셀 비교 + 요소별 계산 색 비교로 증명한다. 재유입은 소스를 훑는 가드 테스트로 막는다.

**Tech Stack:** Next.js 15 App Router, Tailwind v4 `@theme`(유틸리티는 `text-ink`·`bg-fill` 등으로 바로 생김), `cn` = clsx + tailwind-merge **v2**(`extendTailwindMerge`), vitest `renderToStaticMarkup` SSR 테스트 + 스냅샷, Playwright(`@playwright/test` 설치됨 — 기준/비교 스크린샷 스크립트도 이것으로), recharts(가격 차트).

**Spec:** `docs/superpowers/specs/2026-12-08-design-system-b-rollout.md` §2.1(색 토큰과 "옛 이름 별칭" 열), §2.2(`--shadow-soft` 별칭), §5 PR12("옛 토큰 별칭 사용처를 새 이름으로 바꾸고 별칭 삭제, 하드코딩 hex 36곳 토큰화 — 시각 변화 0이 목표"), §6 검증, §7(CLAUDE.md 그림자 문구).

**Branch:** `feat/design-b-token-cleanup`, `feat/design-b-emoji`(PR #393, head `f3ea73a`) 위에 쌓음. PR base는 `feat/design-b-emoji`.

## Global Constraints

- **시각 변화 0.** 바꾼 클래스가 내는 CSS 값은 바꾸기 전과 같아야 한다. 레이아웃·간격·크기·문구·구조·조건부 렌더·데이터 조회는 건드리지 않는다. 치환한 줄의 다른 클래스도 그대로 둔다(Surgical).
- **별칭 매핑표(스펙 §2.1, 이것만 따른다):**

  | 옛 별칭 | 새 토큰 | 유틸리티 예 |
  |---|---|---|
  | `--color-card` | `--color-surface` | `bg-surface` |
  | `--color-soft` | `--color-fill` | `bg-fill`, `hover:bg-fill` |
  | `--color-text` | `--color-ink` | `text-ink` |
  | `--color-blue-dark` | `--color-ink` (블루 아님) | `text-ink` |
  | `--color-muted-on-soft` | `--color-ink-sub` | `text-ink-sub` |
  | `--color-blue` | `--color-brand` | `text-brand`, `bg-brand`, `border-brand`, `hover:border-brand` |
  | `--color-sky` | `--color-brand` (sky-soft 아님) | `bg-brand` |
  | `--color-sky-soft` | `--color-brand-soft` | `bg-brand-soft`, `hover:bg-brand-soft` |
  | `--color-green` | `--color-deal-jeonse` | `text-deal-jeonse` |
  | `--color-red` | `--color-danger` | `text-danger` |
  | `--shadow-soft` (값 `none`) | 없음 — 사용처 0, 선언만 삭제 | — |

- 치환 형식: 클래스 `<변형:>*<접두>-[var(--color-<별칭>)]` → `<변형:>*<접두>-<새 토큰>`(접두·변형은 그대로: `hover:bg-[var(--color-soft)]` → `hover:bg-fill`). CSS·인라인 style의 `var(--color-<별칭>)` → `var(--color-<새 토큰>)`. 치환 결과 같은 요소에 같은 유틸리티가 두 번 생기면(`text-ink … text-ink`) 하나를 지운다.
- **같은 속성 충돌 주의:** 치환 후 한 요소의 변형 없는 클래스 두 개가 같은 속성을 다투면(예 `text-ink`와 `text-brand`가 같은 className에 동시에) Tailwind v4의 CSS 출력 순서가 바뀌어 이기는 쪽이 달라질 수 있다. 각 태스크는 치환한 className마다 이런 충돌이 있는지 확인하고, 있으면 **바꾸기 전 실제로 이기던 색**이 그대로 이기게 하고 리포트에 적는다.
- **범위:** 별칭을 쓰는 app/·components/·lib/의 모든 파일 — 공개 페이지, `app/admin/**`, `/board` 코드, `app/global-error.tsx`, `app/globals.css`의 `.board-prose` 규칙 포함(별칭을 지우면 이것들이 깨진다). **제외:** `opengraph-image.tsx`·`lib/seo/og.tsx`(OG는 인라인 hex가 필요), `docs/**`의 지난 계획·스펙 글, `.impeccable/**`(도구 데이터).
- **별칭이 아닌 arbitrary 표기**(`text-[var(--color-muted)]`·`border-[var(--color-line)]` 등, 이름이 유지된 토큰)는 이 PR에서 바꾸지 않는다. 후속 항목으로 개수만 기록한다.
- **hex 규칙:** 값이 토큰과 같은 hex만 토큰으로 바꾼다. 어느 토큰과도 같지 않은 hex는 그대로 두고 목록으로 남긴다(색을 옮기지 않는다). 인벤토리는 아래 "hex 목록".
- 테스트: 별칭 클래스를 **긍정 단언**(`toContain('bg-[var(--color-soft)]')`)하던 테스트와 스냅샷은 새 유틸리티로 고친다. 옛 이름을 **부정 단언**(`not.toContain('bg-[var(--color-sky)]')`)하던 줄은 그대로 둔다(뜻이 "옛 표기를 쓰지 않는다"라 계속 참). 스냅샷 갱신은 `-u`로 하되, 갱신된 `.snap` diff가 매핑표 치환 말고 다른 변화를 담고 있으면 구현이 틀린 것이다.
- 커밋은 태스크마다 한다. `git add`에는 파일 이름을 지정한다(`-A`/`.` 금지). 미추적 `.claude/agents/`, `.github/agents/`, `.github/hooks/`, `docs/adsense/audit-2026-10/`, `docs/superpowers/specs/2026-11-03-…`, 이 계획 파일이 섞이면 안 된다. 커밋 메시지 끝에 빈 줄 + `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. main을 건드리지 않고 push하지 않는다. 브랜치를 바꾸지 않는다.
- 유닛 실행 명령: `pnpm exec dotenv -e .env.test -- vitest run <파일>`. 커밋 전에 `pnpm test:unit`, `pnpm lint`, `pnpm exec tsc --noEmit`.
- **기준 스크린샷을 찍은 뒤에는 `pnpm seed:e2e`를 다시 돌리지 않는다**(자동 id가 바뀌어 URL이 달라진다). e2e(시드 포함)는 Task 6에서 비교 캡처를 끝낸 뒤에만 돈다.

## Review Focus

1. **이름이 주는 착시로 색이 바뀜:** `blue-dark`는 블루가 아니라 `ink`, `sky`는 `brand-soft`가 아니라 `brand`, `green`은 `deal-jeonse`, `red`는 `danger`다. 잘못 고르면 화면 색이 바뀐다. Task 3 가드 테스트가 globals.css에 별칭이 없음을 고정하고, Task 6 픽셀·계산 색 비교가 화면 전체를 잡는다.
2. **hover·focus 상태:** 스크린샷은 hover를 찍지 못한다(`hover:bg-[var(--color-soft)]` 25곳, `hover:border-[var(--color-blue)]` 7곳, `hover:bg-[var(--color-sky-soft)]` 3곳). 각 태스크 리뷰는 hover/focus 변형 치환을 매핑표와 한 줄씩 대조하고, Task 6은 홈 생활 드롭다운·FAQ 등 hover 대상 몇 개에 실제 hover를 걸어 계산 색을 비교한다.
3. **같은 속성 클래스 충돌로 CSS 순서가 바뀜:** Global Constraints의 충돌 규칙. Task 6 계산 색 비교가 마지막 그물이다.
4. **tailwind-merge 설정이 지금 화면을 바꿈:** `rounded-card`를 radius로 인식시키면 `cn('rounded-xl', …, 'rounded-card')`처럼 지금 둘 다 남던 호출이 하나로 합쳐진다. Task 5는 모든 `cn(` 호출과 `className` 전달 경로를 훑어 합쳐지는 곳이 생기는지 보고, 생기면 그 결과가 지금 브라우저에서 이기던 클래스와 같은지 확인한다(다르면 설정을 그 그룹에서 빼고 리포트).
5. **recharts SVG 속성의 `var()`:** 가격 차트 색을 `var(--color-…)` 문자열로 바꾸면 SVG 표시 속성(`stroke`·`fill`·`stopColor`)에 들어간다. 브라우저에서 해석되는지 Task 4 테스트(SSR 출력)와 Task 6 아파트 상세 픽셀 비교로 확인한다.

---

## hex 목록 (인벤토리, base `f3ea73a`)

app/·components/·lib/의 `.ts`/`.tsx`/`.css`에서 `#rgb`/`#rrggbb`를 훑었다(OG·globals.css 토큰 선언 제외).

| 위치 | hex | 처리 |
|---|---|---|
| `app/(public)/apt/[id]/_components/price-charts.tsx` | `#2B5BD7`(brand) `#0B6F68`(deal-jeonse) `#B23C0A`(deal-monthly) `#F2F4F6`(fill) `#646F7C`×2(muted) `#fff`(surface) | `var(--color-…)`로 토큰화 — Task 4 |
| `shadow-[inset_0_0_0_1px_#C3D3F7]`·`bg-[#C3D3F7]` (chip·pagination·interest-calculator·guide-list-parts·medical-page-links·price-charts·area-comparison·maintenance-cost-section, 8곳) | `#C3D3F7` | 남김 — 맞는 토큰 없음(스펙 §3 칩 활성 테두리 값) |
| `list/page.tsx`, `_components/facility-list-layout.tsx` | `#93c5fd` | 남김 — 광고 자리 점선, 토큰 없음 |
| `components/ui/nearby-subway.tsx` | `#fde7f0` `#E6186C` | 남김 — 신분당선 노선색(데이터 색) |
| `lib/subway/line-colors.ts` | 노선색 20개 | 남김 — 노선 고유색 |
| `app/manifest.ts` | `#2563eb` `#f7fbff` | 남김 — PWA 매니페스트는 CSS 변수를 못 씀 |
| `lib/seo/og.tsx`, `opengraph-image.tsx` | — | 제외(OG) |
| `urban/[category]/_components/urban-detail-sidebar.tsx` `'#fee'` | — | 색 아님(앵커 href) |

스펙의 "36곳"은 스펙 작성 시점 숫자다. PR1–PR11에서 대부분 사라져 토큰과 같은 값은 위 7곳만 남았다.

---

### Task 1: 시각 기준선 캡처(코드 변경 전, 커밋 없음)

**Files:**
- Create (git-ignored): `.superpowers/visual/capture.mjs`, `.superpowers/visual/diff.mjs`, 출력 `.playwright-mcp/pr12/baseline/`

**Interfaces:**
- Produces: `node .superpowers/visual/capture.mjs <outDir>` — 같은 URL 목록·뷰포트로 다시 찍을 수 있다. `<outDir>`에 `<slug>-<width>.png`(full page)와 `<slug>-<width>.json`(요소별 계산 색)과 `urls.json`(실제로 연 URL 목록)을 쓴다. `node .superpowers/visual/diff.mjs <baselineDir> <afterDir>` — 페이지별 다른 픽셀 수와 계산 색이 달라진 요소 목록을 출력하고 `<afterDir>/diff/`에 차이 이미지를 쓴다. Task 6이 이 두 스크립트를 그대로 쓴다.

- [ ] **Step 1: DB·서버 준비** — `pnpm seed:e2e`(로컬 docker 5433, `.env.test`) 한 번. `pnpm exec dotenv -e .env.test -- next dev -p 3000`을 백그라운드로 띄운다.
- [ ] **Step 2: 캡처 스크립트** — `@playwright/test`의 `chromium`으로 헤드리스 브라우저를 직접 띄운다(Playwright MCP 아님). 컨텍스트 옵션 `reducedMotion: 'reduce'`, `deviceScaleFactor: 1`, 뷰포트 1280×900 / 390×844. 각 페이지: `goto` → `networkidle` → `document.fonts.ready` → 500ms 대기 → 애니메이션·캐럿 끄는 스타일 주입(`*{transition:none!important;animation:none!important;caret-color:transparent!important}`) → full-page 스크린샷. 외부 지도(iframe·`canvas`·네이버 지도 컨테이너)는 캡처 때 `mask`로 가린다. 계산 색 덤프: 보이는 모든 요소에 대해 DOM 경로(태그+nth-of-type 체인) → `color`, `background-color`, `border-top/right/bottom/left-color`, `outline-color`, `box-shadow`, `fill`, `stroke`, `text-decoration-color`.
  - URL(시드 id는 자동이므로 목록 페이지에서 첫 링크를 찾아 쓴다): `/`, `/list`, 아파트 상세 1(`/list` 또는 `/apt`에서 첫 `/apt/<id>` 링크, 가격 차트가 보이는 매물), `/medical/hospital` + 병원 상세 1, `/subscription` + 청약 상세 1, `/finance` + 금융 상세 1, `/guide` + 가이드 상세 1, `/faq`, `/about`. 각 1280·390.
  - 상태 캡처 추가(1280): 헤더 생활 드롭다운을 연 상태(hover 또는 클릭), 금융 드롭다운 연 상태; (390): 모바일 서랍 연 상태. 그리고 hover 계산 색 3개: 홈 생활 드롭다운 첫 항목 hover, `/faq` 첫 질문 hover, 아파트 상세 관련 가이드 카드 hover(있으면) — 각 요소의 hover 상태 `background-color`·`border-color`·`color`를 json에 기록.
- [ ] **Step 3: 안정성 확인** — 같은 스크립트로 `baseline2`를 한 번 더 찍고 `diff.mjs baseline baseline2`를 돌린다. 여기서 나오는 차이(시각·랜덤 정렬·지도 등)는 **잡음 목록**으로 리포트에 적는다 — Task 6은 이 잡음을 빼고 판단한다. 잡음이 큰 페이지는 원인(예: 현재 시각 표시)을 적는다.
- [ ] **Step 4: 정리** — dev 서버를 끈다. 커밋하지 않는다(스크립트·이미지는 git-ignored). 리포트에 찍은 URL 목록, 파일 수, 잡음 목록을 쓴다.

### Task 2: 공개 페이지·공용 컴포넌트의 별칭 사용처 치환

**Files:**
- Modify: `components/ui/nearby-infra.tsx`, `location-viewer.tsx`, `copy-button.tsx`, `address-line.tsx`, `auto-generated-notice.tsx`, `post-source.tsx`, `nearby-apartments.tsx`, `main-source-block.tsx`, `nearby-subway.tsx`
- Modify: `app/(public)/_components/nav.tsx`, `article-summary.tsx`, `search-input.tsx`, `board-briefing-section.tsx`, `life-group-cards.tsx`, `related-guides.tsx`, `mobile-drawer.tsx`, `finance-dropdown.tsx`, `footer.tsx`, `hero-search.tsx`, `life-dropdown.tsx`, `soon-modal.tsx`, `home-news.tsx`, `faq.tsx`
- Modify: `app/(public)/board/[id]/_components/board-detail-cta.tsx`(가이드 공용)
- Test: `tests/components/related-guides-ssr.test.ts`(40·48행), `tests/components/board-briefing-ssr.test.ts`(50·61행), 스냅샷 `tests/components/__snapshots__/detail-shared-variants-ssr.test.ts.snap`, `facility-detail-shell-ssr.test.ts.snap`, `board-detail-cta-ssr.test.ts.snap`, 그 밖에 이 파일들을 렌더하며 별칭 클래스를 긍정 단언하는 테스트(`grep -rn -- '--color-\(card\|soft\|text\|blue-dark\|muted-on-soft\|blue\|sky\|sky-soft\|green\|red\))' tests`)

**Interfaces:**
- Consumes: 매핑표(Global Constraints).
- Produces: 위 파일에 별칭 표기가 없다. Task 3의 가드 테스트가 이 상태를 전제로 한다.

- [ ] **Step 1: 테스트 고치기(RED)** — 긍정 단언을 새 유틸리티로 바꾼다: `related-guides-ssr.test.ts`의 `toContain('bg-[var(--color-soft)]')` → `toContain('bg-fill')`(48행의 `not.toContain` 짝도 `bg-fill`로 — 같은 테스트 안 대조라 짝을 맞춘다), `board-briefing-ssr.test.ts`의 `bg-[var(--color-soft)]` → `bg-fill`, `text-[var(--color-muted-on-soft)]` → `text-ink-sub`. 그 밖에 찾은 긍정 단언도 같은 규칙.
- [ ] **Step 2: RED 확인** — 고친 테스트 파일들 vitest → 새 단언 FAIL.
- [ ] **Step 3: 구현** — 위 파일에서 매핑표대로 치환한다. 각 className에서 같은 속성 충돌이 생기는지 확인한다(Global Constraints). `soon-modal.tsx`의 `text-[var(--color-red)]` → `text-danger`, `auto-generated-notice.tsx`·`board-briefing-section.tsx`의 `text-[var(--color-muted-on-soft)]` → `text-ink-sub`.
- [ ] **Step 4: GREEN + 스냅샷** — 고친 테스트 PASS. 스냅샷 3개는 `vitest run <파일> -u`로 갱신하고, `git diff tests/components/__snapshots__`가 매핑표 치환만 담는지 확인해 리포트에 "스냅샷 diff = 치환 N건, 그 밖 0건"으로 적는다. `grep -rnE -- '--color-(card|soft|text|blue-dark|muted-on-soft|blue|sky|sky-soft|green|red)([^-a-z]|$)' components "app/(public)/_components" "app/(public)/board/[id]/_components/board-detail-cta.tsx"` → 0줄.
- [ ] **Step 5: 게이트·커밋** — `pnpm test:unit`·`pnpm lint`·`pnpm exec tsc --noEmit` PASS. 파일 이름만 add. `refactor(tokens): 공개 화면 공용 컴포넌트의 옛 색 별칭을 새 토큰 유틸리티로`.

### Task 3: admin·board·global-error·globals.css 치환 + 별칭 삭제 + 재유입 가드 + 문서

**Files:**
- Create: `tests/lib/no-legacy-color-alias.test.ts`
- Modify: `app/admin/posts/page.tsx`, `app/admin/posts/new-post-form.tsx`, `app/admin/posts/[id]/page.tsx`, `app/admin/posts/[id]/post-editor.tsx`, `app/admin/guides/page.tsx`, `app/admin/guides/[id]/page.tsx`, `app/admin/guides/[id]/guide-editor.tsx`
- Modify: `app/(public)/board/page.tsx`, `app/(public)/board/_components/board-pagination.tsx`, `app/(public)/board/[id]/page.tsx`, `app/global-error.tsx`
- Modify: `app/globals.css`(`.board-prose` 규칙 4곳 + `@theme`의 별칭 10줄·`/* 옛 이름 별칭 */` 주석·`--shadow-soft: none;` 삭제)
- Modify: `DESIGN.md`(“옛 이름 별칭” 소절 삭제, §4의 `--shadow-soft` 줄 삭제), `CLAUDE.md`(Design Context 핵심 원칙의 "그림자는 `--shadow-soft` 하나" → "표면 그림자 없음, 떠 있는 레이어만 `--shadow-overlay`", 스펙 §7 문구)
- Test: `tests/components/guide-body-ssr.test.ts`(42–44행: globals.css 문자열 단언)

**Interfaces:**
- Consumes: Task 2가 끝난 공개 화면.
- Produces: `app/globals.css`에 별칭 선언이 없다. `export function findLegacyAliasUses(source: string): string[]`(가드 테스트 파일 안, 별칭 표기 문자열 목록 반환).

- [ ] **Step 1: 가드 테스트 작성** — `tests/lib/no-legacy-color-alias.test.ts`: (a) `app/`·`components/`·`lib/` 아래 `.ts`/`.tsx`/`.css`를 재귀로 읽고(제외: 파일명 `opengraph-image.tsx`, `lib/seo/og.tsx`, `node_modules`·`.next`) 정규식 `/--color-(card|soft|text|blue-dark|muted-on-soft|blue|sky|sky-soft|green|red)(?![-a-z])/g`와 `/--shadow-soft\b/g`로 찾아 `파일:줄: 표기` 목록이 `[]`(`expect(hits).toEqual([])`). (b) sanity: `findLegacyAliasUses('text-[var(--color-blue-dark)] bg-[var(--color-soft)]')`는 2건, `findLegacyAliasUses('text-[var(--color-blue-strong)] bg-fill text-ink var(--color-sky-softer)')`는 0건(다른 토큰 접두어를 오탐하지 않음 — `--color-brand-soft`·`--color-deal-jeonse-bg`도 0건).
- [ ] **Step 2: RED 확인** — 가드 테스트 실행 → (a) FAIL(admin·board·global-error·globals.css 위치가 목록에 보임). `guide-body-ssr.test.ts` 42–44행 단언을 새 이름(`color: var(--color-ink);`, `background: var(--color-fill);`, `color: var(--color-brand);`)으로 바꾸고 실행 → FAIL.
- [ ] **Step 3: 구현** — 위 파일들을 매핑표대로 치환하고(충돌 규칙 확인), globals.css `.board-prose` 4곳을 새 변수로 바꾼 뒤 `@theme`의 별칭 블록과 `--shadow-soft`를 지운다. DESIGN.md·CLAUDE.md를 고친다(그 밖 문장은 건드리지 않는다).
- [ ] **Step 4: GREEN** — 가드 테스트·`guide-body-ssr.test.ts` PASS. `pnpm test:unit`·`pnpm lint`·`pnpm exec tsc --noEmit` PASS. 가드가 실제로 잡는지: 임시로 아무 파일에 `text-[var(--color-blue)]`를 넣고 FAIL을 본 뒤 되돌린다(리포트에 남김, 커밋하지 않음).
- [ ] **Step 5: 커밋** — 파일 이름만 add. `refactor(tokens): admin·board 별칭 치환 후 옛 색 별칭·shadow-soft 삭제, 재유입 가드`.

### Task 4: 가격 차트 하드코딩 hex 토큰화

**Files:**
- Modify: `app/(public)/apt/[id]/_components/price-charts.tsx`
- Test: `tests/components/price-charts-ssr.test.ts`

**Interfaces:**
- Consumes: 없음.
- Produces: `DEALS[].color`는 `'var(--color-brand)'`·`'var(--color-deal-jeonse)'`·`'var(--color-deal-monthly)'`. 격자 `stroke="var(--color-fill)"`, 눈금 `fill: 'var(--color-muted)'`, 끝점 `stroke="var(--color-surface)"`.

- [ ] **Step 1: 실패 테스트** — `price-charts-ssr.test.ts`에 추가: 파일 소스(`readFileSync`)에 `#2B5BD7`·`#0B6F68`·`#B23C0A`·`#F2F4F6`·`#646F7C`·`"#fff"`가 없고(대소문자 무시) `var(--color-brand)`·`var(--color-deal-jeonse)`·`var(--color-deal-monthly)`가 있다. SSR 출력에 색이 나타나는 부분(범례 칩 등)이 있으면 그 출력에 `var(--color-` 값이 들어 있는지도 단언한다. `#C3D3F7`(194행)은 남는다 — 단언하지 않는다.
- [ ] **Step 2: RED 확인** — 테스트 FAIL.
- [ ] **Step 3: 구현** — 위 Produces 값으로 바꾼다. `color`가 문자열 연결(`${color}33` 같은 알파 합성)이나 JS 색 계산에 쓰이는 곳이 있으면 바꾸지 말고 BLOCKED로 보고한다(그 경우 var()가 깨진다).
- [ ] **Step 4: GREEN·게이트** — 테스트 PASS, `pnpm test:unit`·`pnpm lint`·`pnpm exec tsc --noEmit` PASS.
- [ ] **Step 5: 커밋** — `refactor(tokens): 가격 차트 색을 토큰 변수로`.

### Task 5: tailwind-merge가 커스텀 토큰 클래스를 알게 하기

**Files:**
- Modify: `lib/cn.ts`
- Create: `tests/lib/cn.test.ts`

**Interfaces:**
- Produces: `cn(...inputs: ClassValue[]): string` 시그니처 그대로, 내부만 `extendTailwindMerge`(tailwind-merge v2 API)로 만든 병합기 사용. radius 이름 `section`·`card`·`field`·`chip`·`tag`(모든 `rounded-*`·`rounded-t-*` 등 radius 그룹), shadow 이름 `overlay`.

- [ ] **Step 1: 실패 테스트** — `tests/lib/cn.test.ts`:
  - `cn('rounded-xl', 'rounded-card')` → `'rounded-card'`; `cn('rounded-card', 'rounded-field')` → `'rounded-field'`; `cn('rounded-t-lg', 'rounded-t-section')` → `'rounded-t-section'`.
  - `cn('shadow-sm', 'shadow-overlay')` → `'shadow-overlay'`.
  - 고정(이미 맞는 동작, 회귀 방지): `cn('text-sm', 'text-ink')` → `'text-sm text-ink'`; `cn('text-[13px]', 'text-muted')` → `'text-[13px] text-muted'`; `cn('text-ink', 'text-muted')` → `'text-muted'`; `cn('text-ink-sub', 'text-brand')` → `'text-brand'`; `cn('bg-fill', 'bg-brand-soft')` → `'bg-brand-soft'`; `cn('bg-fill-subtle', 'bg-surface')` → `'bg-surface'`; `cn('border', 'border-line')` → `'border border-line'`; `cn('rounded-card', 'border-line')` → `'rounded-card border-line'`.
- [ ] **Step 2: RED 확인** — radius·shadow 케이스 FAIL(지금은 둘 다 남음), 고정 케이스 PASS.
- [ ] **Step 3: 지금 화면이 바뀌는지 감사** — 설정을 넣기 전에, `cn(`을 쓰는 모든 파일(app/·components/)에서 한 호출 안에 radius 클래스 둘(표준 + 커스텀, 또는 커스텀 둘) 또는 shadow 둘이 동시에 들어갈 수 있는 경로(조건부 인자, `className` prop으로 들어오는 값 포함 — 호출하는 쪽에서 넘기는 실제 값을 확인)를 찾는다. 찾은 곳마다 "지금 브라우저에서 이기는 클래스"(Tailwind v4 CSS 출력 순서 기준 — `.next` 빌드 CSS나 dev 서버 CSS에서 두 규칙의 순서를 확인)와 "설정 후 cn이 남기는 클래스"가 같은지 표로 리포트한다. 다르면 그 그룹(radius 또는 shadow)은 설정에서 빼고 테스트도 그에 맞춰 바꾼 뒤 리포트에 이유를 적는다.
- [ ] **Step 4: 구현** — `extendTailwindMerge({ extend: { theme: { borderRadius: ['section','card','field','chip','tag'] }, classGroups: { shadow: [{ shadow: ['overlay'] }] } } })`(Step 3 결과에 따라 일부 제외).
- [ ] **Step 5: GREEN·게이트** — `tests/lib/cn.test.ts` PASS, `pnpm test:unit`(cn을 거치는 컴포넌트 스냅샷 포함)·`pnpm lint`·`pnpm exec tsc --noEmit` PASS. 스냅샷이 바뀌면 그 diff가 Step 3 표에서 "같다"로 판정한 곳뿐인지 확인한다.
- [ ] **Step 6: 커밋** — `fix(cn): tailwind-merge에 커스텀 radius·shadow 토큰 등록`.

### Task 6: 전체 검증(시각 변화 0 + 스펙 §6)

- [ ] **Step 1: 비교 캡처** — Task 1과 같은 DB(다시 시드하지 않음)·같은 모드로 dev 서버(`-p 3000`)를 띄우고 `node .superpowers/visual/capture.mjs .playwright-mcp/pr12/after` → `node .superpowers/visual/diff.mjs .playwright-mcp/pr12/baseline .playwright-mcp/pr12/after`. 판정: 페이지마다 다른 픽셀 수와 계산 색이 바뀐 요소 수가 0이거나, 남은 차이가 전부 Task 1 잡음 목록으로 설명된다. hover 계산 색 3건 동일. 차이가 있으면 원인 요소·클래스를 찾아 리포트한다(고치지 않는다 — 컨트롤러가 판단). 390 화면마다 `document.scrollingElement.scrollWidth === 390`.
- [ ] **Step 2: 게이트** — `pnpm test:unit`, `pnpm test:integration`(로컬 docker 5433), `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build` 모두 PASS. 숫자 기록. 별칭 grep 게이트: `grep -rnE -- '--color-(card|soft|text|blue-dark|muted-on-soft|blue|sky|sky-soft|green|red)([^-a-z]|$)|--shadow-soft' app components lib | grep -v opengraph-image` → 0줄. 빌드 CSS(`.next/static/css/*.css`)에 `--color-blue-dark`·`--color-sky-soft`·`--color-soft:` 등 별칭 정의가 없음을 확인.
- [ ] **Step 3: e2e** — `pnpm seed:e2e && pnpm test:e2e:local` PASS. 숫자 기록.
- [ ] **Step 4: 실데이터 QA** — 운영 DB 읽기 전용 터널(로컬 5434) + `.env.qa.local` + `next dev -p 3000`(feedback_readonly_tunnel_qa 절차: 쓰기 거부 확인, 비밀번호 출력 금지, localhost만, 페이지 로드 간격). 홈, `/list`, 아파트 상세 1(차트 보이는 매물), 병원 상세 1, 청약 상세 1, 가이드 상세 1을 1280·390으로 열어 스크린샷, 390 `scrollWidth === 390`, 그리고 가격 차트 SVG의 `path`/`stop`/`text`의 계산 `stroke`·`fill`·`stop-color`가 `rgb(43, 91, 215)`(매매)·`rgb(100, 111, 124)`(눈금) 등 토큰 값으로 해석되는지 확인한다. 정리: 터널·dev 서버 종료, `.env.qa.local` 삭제.
- [ ] **Step 5: 리포트** — 게이트 숫자, 페이지별 픽셀/요소 차이 표(잡음 제외 후), hover 비교, scrollWidth 표, 후속 항목(별칭 아닌 arbitrary 표기 개수: `text-[var(--color-muted)]` 104 · `border-[var(--color-line)]` 74 등, 남긴 hex 목록).
