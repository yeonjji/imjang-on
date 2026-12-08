# 디자인 B안 PR1 — 토큰·공통 컴포넌트 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 레이아웃은 그대로 두고 전 공개 페이지의 색·모서리·깊이를 B안(회색 열람대)으로 바꾼다.

**Architecture:** `app/globals.css` `@theme`에 새 의미 토큰을 넣고, 옛 이름은 `var(--새이름)` 별칭으로 남긴다(PR12에서 정리). `components/ui`의 기존 컴포넌트 7개 클래스를 바꾸고, 사이트 전반의 카드 radius·표면 그림자를 기계적으로 치환한다. 새 컴포넌트(SegmentedControl·PageHeader·Section·Block/Row·AdSlot)는 **처음 쓰는 PR(PR2·PR4)에서 만든다** — PR1에서는 사용처가 없어 죽은 코드가 되므로(스펙 §5 PR1에서 의도적으로 뺀 부분).

**Tech Stack:** Next.js 15, Tailwind v4 `@theme`, vitest + `renderToStaticMarkup` SSR 테스트, Playwright e2e.

**Spec:** `docs/superpowers/specs/2026-12-08-design-system-b-rollout.md` (§2 토큰, §3 공통, §5 PR1, §6 검증, §7 문서)

**Branch:** `feat/design-b-tokens` (origin/main 35402b9에서 생성 완료)

## Global Constraints

- 색 값은 스펙 §2.1 표 그대로(대소문자 무관). 새 글자/바탕 쌍은 4.5:1 이상.
- 표면(블록·카드)에 그림자 금지. 그림자는 떠 있는 레이어(Modal·BottomSheet·Dropdown 패널·모바일 서랍)의 `--shadow-overlay` 하나.
- 활성/선택 표시에 ink(검정) 면 금지 — 칩 활성 = brand-soft 면 + brand-strong 글자 + `inset 0 0 0 1px #C3D3F7`.
- 문구·구조·데이터·기능 변경 금지(스펙 §1). 클래스만 바꾼다.
- 새 코드는 `text-[var(--color-x)]` 대신 유틸리티(`text-ink`, `bg-surface`, `rounded-card`)를 쓴다. 기존 코드의 `var()` 표기는 PR12 전까지 건드리지 않는다(치환 대상 제외).
- 원형(`rounded-full`)은 아바타·점·진행바·스피너·핸들이면 유지. 버튼·칩·태그만 바꾼다.
- 커밋은 태스크마다, 파일은 이름 지정 `git add`(broad add 금지 — 미추적 `.claude/agents/` 등 섞임 방지).

## Review Focus

1. **`--color-blue-dark` 배경 16곳·hover 15곳:** 별칭이 ink라 그대로 두면 검정 버튼/검정 hover가 된다 → Task 4에서 전부 brand/brand-strong으로 바꾸고 `rg 'bg-\[var\(--color-blue-dark\)\]'` 0건을 확인.
2. **그림자만 있고 테두리 없는 블록:** 치환 후 흰 블록이 흰 부모 위에 놓이면 경계가 사라진다 → Task 3 치환은 항상 `border border-line`을 붙이고, 1280/390 스크린샷에서 홈·목록·상세 확인.
3. **이미 border가 있는 요소에 border 중복:** `border border-line`이 기존 `border-2 border-x`와 충돌 → Task 3 스크립트가 같은 className에 `border` 토큰이 있으면 그림자만 지우도록 테스트로 고정.
4. **`--color-sky`(#38bdf8) → brand 별칭:** 차트·그라데이션에서 하늘색이 진한 파랑으로 바뀜 → Task 6 스크린샷 체크리스트에 홈 대표 분석 차트·실거래 차트 포함.
5. **e2e가 클래스/색에 의존:** Task 6에서 `pnpm test:e2e:local` 전체 실행, 실패 시 셀렉터를 역할·텍스트 기준으로 고친다(문구는 바꾸지 않음).

---

### Task 1: 토큰과 별칭

**Files:**
- Modify: `app/globals.css` (`@theme` 블록, body 배경)
- Test: `tests/components/design-tokens.test.ts` (신규)

**Interfaces:**
- Produces: CSS 변수/유틸리티 `bg`, `surface`, `fill`, `fill-subtle`, `line`, `ink`, `ink-sub`, `muted`, `brand`, `brand-strong`, `brand-soft`, `up`, `danger`, `deal-{sale,jeonse,monthly}`(+`-bg`), `sub-{today,d1,open,start,upcoming,closed}`(+`-bg`); radius `section 20px`·`card 14px`·`field 10px`·`chip 8px`·`tag 6px`; `--shadow-overlay`. 별칭: `card→surface`, `soft→fill`, `text→ink`, `blue-dark→ink`, `muted-on-soft→ink-sub`, `blue→brand`, `sky→brand`, `sky-soft→brand-soft`, `green→deal-jeonse`, `red→danger`, `--shadow-soft: none`.

- [ ] **Step 1: 실패하는 테스트** — `globals.css`를 `fs.readFileSync`로 읽어 `@theme` 블록을 파싱하고 단언:
  - `--color-bg: #f4f5f7`, `--color-ink: #191f28`, `--color-muted: #646f7c`, `--color-brand: #2b5bd7`, `--color-brand-strong: #1d44ae`, `--color-line: #e5e8eb`, `--radius-card: 14px`, `--shadow-soft: none`, `--shadow-overlay: 0 8px 24px rgba(25,31,40,.10)`(공백 무시 비교)
  - 별칭 10개가 각각 `var(--color-<새이름>)`
  - 스펙 §2.1의 sub-*/deal-* 12쌍 값
  - 대비: 테스트 안의 `contrast(fg,bg)` 헬퍼(WCAG 상대휘도)로 deal·sub 각 쌍 ≥ 4.5, `muted` vs `bg`/`surface`/`brand-soft` ≥ 4.5
- [ ] **Step 2:** `pnpm vitest run tests/components/design-tokens.test.ts` → FAIL
- [ ] **Step 3:** `@theme` 교체. body 배경이 `--color-bg`를 쓰는지 확인하고 아니면 `body { background: var(--color-bg); color: var(--color-ink); }`
- [ ] **Step 4:** 같은 명령 → PASS
- [ ] **Step 5:** `git add app/globals.css tests/components/design-tokens.test.ts && git commit -m "feat(design): B안 토큰 + 옛 이름 별칭"`

### Task 2: 공통 컴포넌트 7종

**Files:**
- Modify: `components/ui/{button,chip,badge,card,input,dropdown,pagination,modal,bottom-sheet}.tsx`
- Test: `tests/components/ui-b-design-ssr.test.ts` (신규, `copy-button-ssr.test.ts`의 React shim 패턴)

**Interfaces:**
- `Button` variant: `'primary' | 'secondary' | 'tertiary' | 'ghost'`(tertiary 신규, 기본값 primary 유지)
- `Badge` `tone`: 기존 `'blue'|'green'|'orange'|'red'|'gray'` 유지(28개 사용처 무수정) + 신규 `'deal-sale'|'deal-jeonse'|'deal-monthly'|'neutral'|'brand'|'sub-today'|'sub-d1'|'sub-open'|'sub-start'|'sub-upcoming'|'sub-closed'`. 옛 값 매핑: blue→brand, green→deal-jeonse, orange→deal-monthly, red→sub-today 색, gray→neutral(`fill`/`ink-sub`). `dealTypeTone()` 반환을 `'deal-sale'|'deal-jeonse'|'deal-monthly'`로.
- `Chip`, `Card`, `Input`, `Pagination`, `Modal`, `BottomSheet` props 무변경.

- [ ] **Step 1: 실패하는 테스트** (className 문자열 단언):
  - Button primary: `rounded-field`, `bg-brand`, `hover:bg-brand-strong` 포함, `rounded-full`·`blue-dark` 미포함; tertiary: `bg-fill`
  - Chip active: `aria-pressed="true"`, `bg-brand-soft`, `text-brand-strong`, `shadow-[inset_0_0_0_1px_#C3D3F7]`; `bg-ink` 미포함. inactive: `bg-fill`, `rounded-chip`
  - Badge: `rounded-tag`; `tone="sub-d1"` → `bg-sub-d1-bg text-sub-d1`; `tone="blue"` → `bg-brand-soft`; `dealTypeTone('JEONSE') === 'deal-jeonse'`
  - Card: `rounded-card border border-line`, `shadow` 미포함
  - Input: `rounded-field`, `focus:border-brand`, `focus:ring-brand-soft`
  - Modal/BottomSheet는 Radix/vaul 포털이라 SSR 출력이 비므로 테스트 대신 Step 3에서 `shadow-overlay` 적용 후 `rg 'shadow-\[var\(--shadow-soft\)\]' components/ui` 0건 확인
- [ ] **Step 2:** `pnpm vitest run tests/components/ui-b-design-ssr.test.ts` → FAIL
- [ ] **Step 3:** 클래스 교체(스펙 §3 표). Pagination 현재/비활성 버튼은 Chip 규칙과 동일하게. Dropdown 패널은 `shadow-overlay rounded-field border border-line`.
- [ ] **Step 4:** 같은 테스트 PASS + `pnpm test:unit` 전체 PASS(기존 SSR 테스트가 옛 클래스를 단언하면 새 클래스로 갱신, 문구 단언은 건드리지 않음)
- [ ] **Step 5:** 커밋 `feat(ui): 공통 컴포넌트 B안 — 버튼·칩·배지·카드·입력·페이지네이션·오버레이`

### Task 3: radius·그림자 일괄 치환

**Files:**
- Create: `scripts/codemod/design-b-surfaces.ts` (일회성, PR12에서 삭제)
- Test: `tests/ops/design-b-surfaces.test.ts`
- Modify: `app/**/*.tsx`, `components/**/*.tsx` (스크립트 결과; 현재 radius 75파일, 그림자 70파일·98곳)

**Interfaces:**
- Produces: `transformClassName(input: string): string` (export, 순수 함수) + CLI `pnpm tsx scripts/codemod/design-b-surfaces.ts [--dry]`가 대상 파일에 적용하고 파일·치환 수 출력.

규칙(이 순서):
1. `rounded-[22px]`, `rounded-[var(--radius-card)]` → `rounded-card`
2. `shadow-[var(--shadow-soft)]` → 같은 className 문자열에 `border`(단독 토큰 또는 `border-<n>`/`border-[x|y|t|b|l|r]`)가 이미 있으면 삭제만, 없으면 `border border-line`
3. `hover:shadow-[var(--shadow-soft)]` → `hover:border-brand`
4. `rounded-full`은 치환하지 않음(Step 6에서 수동)

- [ ] **Step 1: 실패하는 테스트** — `transformClassName` 단언:
  - `'rounded-[22px] bg-white p-6 shadow-[var(--shadow-soft)]'` → `'rounded-card bg-white p-6 border border-line'`
  - `'border border-slate-200 shadow-[var(--shadow-soft)]'` → `'border border-slate-200'`
  - `'border-t shadow-[var(--shadow-soft)]'` → `'border-t'`
  - `'hover:shadow-[var(--shadow-soft)] transition'` → `'hover:border-brand transition'`
  - `'rounded-full px-3'` → 그대로
  - 중복 공백 없음
- [ ] **Step 2:** `pnpm vitest run tests/ops/design-b-surfaces.test.ts` → FAIL
- [ ] **Step 3:** 구현. 파일 순회는 `className=`/`cn(`/템플릿 리터럴 안의 문자열에만 적용하지 말고 **파일 전체 문자열에 정규식 치환**(클래스 토큰이 고유해서 오탐 없음); 규칙 2의 "같은 className"은 해당 매치를 둘러싼 가장 가까운 따옴표/백틱 구간으로 판정.
- [ ] **Step 4:** 테스트 PASS → `--dry`로 수치 확인(대략 radius 75파일·그림자 98곳) → 적용 → `rg 'shadow-\[var\(--shadow-soft\)\]|rounded-\[22px\]' app components` 0건
- [ ] **Step 5:** `pnpm lint && pnpm test:unit` PASS(SSR 테스트의 옛 클래스 단언은 갱신)
- [ ] **Step 6:** `rounded-full` 97곳 수동 분류: 버튼·링크 버튼→`rounded-field`, 칩·필터·탭 알약→`rounded-chip`, 태그·배지→`rounded-tag`, 나머지 유지. 바꾼 곳 목록을 커밋 메시지 본문에 파일:줄로 남긴다.
- [ ] **Step 7:** 커밋 두 개 — `refactor(design): 카드 radius·표면 그림자 일괄 치환` (스크립트+결과), `refactor(design): 알약형 버튼·칩·태그 radius`

### Task 4: blue-dark 배경·hover 재지정과 헤더·푸터

**Files:**
- Modify: `bg-[var(--color-blue-dark)]` 16곳, `hover:bg-[var(--color-blue-dark)]` 4곳, `hover:text-[var(--color-blue-dark)]` 11곳, `border-[var(--color-blue-dark)]` 1곳이 있는 파일(`rg`로 목록화), `app/(public)/_components/{nav,mobile-drawer,footer,finance-dropdown,life-dropdown,hero-search,search-input}.tsx`

- [ ] **Step 1:** 재지정 — `bg-…blue-dark` → `bg-brand`(활성 표시였으면 Chip 활성 규칙), `hover:bg-…blue-dark` → `hover:bg-brand-strong`, `hover:text-…blue-dark` → `hover:text-brand`, `border-…blue-dark` → `border-brand`. `text-[var(--color-blue-dark)]` 480곳은 제목색이라 별칭(ink)에 맡기고 건드리지 않는다.
- [ ] **Step 2:** 헤더: 흰 바탕(`bg-white/85 backdrop-blur` → `bg-surface`), 하단 `border-line`, 현재 경로 링크 `text-brand`, 검색창 `bg-fill rounded-field`. 드롭다운·모바일 서랍 패널 `shadow-overlay`. 푸터: 이미 흰 바탕+line → 로고 글자만 확인.
- [ ] **Step 3:** `rg 'bg-\[var\(--color-blue-dark\)\]|hover:bg-\[var\(--color-blue-dark\)\]' app components` 0건, `pnpm lint && pnpm test:unit` PASS
- [ ] **Step 4:** 커밋 `fix(design): 진한 파랑 배경·hover를 brand로 — 검정 면 방지, 헤더·푸터 B안`

### Task 5: 문서 갱신

**Files:** `DESIGN.md`, `CLAUDE.md`(Design Context), 스펙 문서(커밋 대상에 포함), `docs/superpowers/plans/2026-12-08-design-b-pr1-tokens.md`

- [ ] **Step 1:** `DESIGN.md` 프런트매터 colors/rounded/components와 본문 2~5장을 스펙 §2·§3으로 교체. North Star 유지, 성격 문구에 "회색 열람대(무채색 바탕·경계선)" 추가.
- [ ] **Step 2:** `CLAUDE.md`: "그림자는 `--shadow-soft` 하나" → "표면 그림자 없음, 떠 있는 레이어만 `--shadow-overlay`".
- [ ] **Step 3:** 커밋 `docs(design): B안 디자인 시스템 — DESIGN.md·CLAUDE.md·스펙·플랜`
- (메모리 `feedback_html_mockups_source_of_truth` 갱신은 커밋 대상 아님 — 메인 세션에서 처리)

### Task 6: 전체 검증(스펙 §6)

- [ ] **Step 1:** `pnpm test` · `pnpm lint` · `pnpm build` PASS (build는 CI에 없으니 로컬 필수)
- [ ] **Step 2:** `seed-e2e.ts` 시딩 후 `pnpm test:e2e:local` PASS. 실패는 셀렉터만 고친다.
- [ ] **Step 3:** 읽기 전용 터널(`.env.*.local`)로 로컬 dev, 1280·390 스크린샷: 홈, `/list`, 아파트 상세 1곳, 청약 목록, 금융 목록, 병원 상세, 가이드 상세, FAQ. 확인 항목 — 블록 경계 보임(Review Focus 2), 검정 면 없음(1), 차트 색(4), 대비 의심 쌍은 계산.
- [ ] **Step 4:** 결과(명령 출력 요약 + 스크린샷)를 사용자에게 보고하고 PR 생성 승인 대기. 머지 = 배포이므로 머지는 사용자 승인 후.
