# 디자인 B안 PR4 — 실거래 상세(`/apt/[id]`·`/officetel/[id]`·`/villa/[id]`, T3) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 실거래 상세 3종을 B안 T3 시안의 레이아웃으로 바꾼다. 히어로는 전폭 흰 `PageHeader` 띠와 핵심 수치 4칸이 된다. 본문은 "블록 밖 제목줄 + 흰 블록" 섹션(모바일은 좌우 꽉 찬 띠)으로 바뀌고, 거래유형 전환 3곳은 새 `SegmentedControl`을 쓴다. 사이드바는 280px 흰 블록 두 개다. 문구, 섹션, 섹션 순서, 데이터, 계산, 조건부 노출, 앵커 id, 사이드바 sticky 동작은 그대로 둔다.

**Architecture:** `components/ui`에 세 가지를 더한다. 첫째, `SegmentedControl`(상태 없는 제어 컴포넌트, `role="group"` + `aria-pressed` 버튼)이다. 둘째, `DetailSection`(PR2 `Section` + `Block` 프리셋으로, 섹션 간격 36px, 블록 `md:p-6`)이다. 셋째, `PageHeader`의 `stats` 슬롯이다. `apt/[id]/_components/*`는 officetel·villa도 import한다. 그래서 컴포넌트마다 `Card`+`h2`를 `DetailSection`으로 바꾸면 세 라우트가 함께 바뀐다. 다른 템플릿(T5~T7 상세)도 쓰는 공용 컴포넌트(`NearbySubway`·`NearbyInfra`·`RelatedGuides`·`MainSourceBlock`)는 PR3의 `Faq variant="block"`처럼 opt-in `variant="section"`을 더한다. 기본값 마크업은 바이트 단위로 그대로 두어, 상세 3종만 바뀌게 한다.

**Tech Stack:** Next.js 15 App Router, React 19(함수 컴포넌트 `ref` prop), Tailwind v4 `@theme` 유틸리티, `cn`(clsx + tailwind-merge **v2**), recharts 2, vitest `renderToStaticMarkup` SSR 테스트(node 환경, `globalThis.React` shim + `createElement`, testing-library 없음), Playwright e2e.

**Spec:** `docs/superpowers/specs/2026-12-08-design-system-b-rollout.md` (§1 범위, §2 토큰, §3 `PageHeader` 핵심 수치 슬롯·`Section`·`Block`/`Row`·신규 `SegmentedControl`, §4 T3, §5 PR4 "PageHeader 핵심 수치, Section 구조, SegmentedControl, 사이드바", §6 검증)

**시안(레이아웃 기준):** `/private/tmp/claude-501/-Users-jiyeonjeong-project-imjang-on/81c23a34-d97f-409c-ba63-e6a7c718bf67/scratchpad/canvas/project/B-Detail-Desktop.dc.html`(1280)과 `B-Detail-Mobile.dc.html`(390)이다. 구현자는 태스크마다 해당 섹션 마크업을 열어 간격과 크기를 맞춘다. 시안 캡션색 `#6b7684`는 토큰 `text-muted`(#646F7C)로 바꿔 쓴다. **시안 문구가 운영과 다르면 운영 문구를 유지한다.** 차이는 문서 끝 표에 있다. officetel·villa 전용 시안은 없다. 공통 섹션은 apt 시안을 따르고, `InsightSection`은 시안의 "한눈에 보기" 블록 모양을 따른다.

**Branch:** `feat/design-b-detail`(체크아웃됨)이다. 이 브랜치는 `feat/design-b-list`(PR #385, 미머지, `PageHeader` 포함) 위에 쌓여 있다. PR base는 #385가 머지되기 전까지 `feat/design-b-list`이고, 머지 후 main으로 rebase한다.

## Global Constraints

- 범위는 레이아웃과 표현만이다(스펙 §1). 문구, 섹션, **섹션 순서**, 데이터 조회, 계산식, 조건부 렌더(`if (!view) return null` 등), 앵커 id(`summary`·`map`·`transactions`·`chart`·`dong`·`area`·`complex`·`maintenance-cost`·`building-register`·`same-floor`·`floor-premium`·`data-notes`·`nearby`·`subscriptions-nearby`·`school-zone`·`subway`·`poi`), JSON-LD, `metadata`, `revalidate`는 바꾸지 않는다. 기존 테스트의 문구 단언도 수정하지 않는다. 깨지면 구현이 틀린 것이다.
- 새 컨트롤을 만들지 않는다. `SegmentedControl`은 **지금 전환이 있는 곳에만** 쓴다(최근 실거래 내역 거래유형, 가격 흐름 그래프 거래유형, 주변 단지 비교 거래유형). 지금 평형 전환은 없으므로 만들지 않는다. 시안의 모바일 sticky 탭 내비, 사이드바 활성 항목(스크롤 스파이), 생활 인프라 카테고리 탭, "N곳 더 보기"는 넣지 않는다.
- 색은 PR1 유틸리티만 쓴다(`bg`·`surface`·`fill`·`fill-subtle`·`line`·`ink`·`ink-sub`·`muted`·`brand`·`brand-strong`·`brand-soft`·`up`·`danger`·`deal-*`·`sub-*`). 수정하는 줄에서는 `var(--color-*)` 표기와 하드코딩 hex·`slate-*`를 유틸리티로 바꾼다. 하드코딩 hex 예외는 `#C3D3F7` 하나다(Chip 안쪽 테두리, 분포 막대 IQR, 관리비 추이 막대). recharts 색 인자는 CSS 변수를 받지 않으므로 토큰 값을 hex 상수로 둔다(Task 3).
- **twMerge v2 함정:** `cn`은 커스텀 radius 이름(`rounded-card`·`rounded-section`)을 병합하지 못해 둘 다 남긴다. 또 호출자가 `bg-*`를 넘기면 톤이 있는 `Badge`/`Chip`의 bg가 지워진다. 그래서 radius나 bg를 바꿀 때 className 덮어쓰기에 기대지 않는다. variant prop을 쓰거나 반응형 접두사로 분리한다. `Badge`에는 bg 클래스를 넘기지 않는다.
- 활성 표시는 검정 면을 쓰지 않는다. 세그먼트 선택 = 흰 면 + `text-ink` + `shadow-[0_1px_0_var(--color-line)]`(1px 선, 깊이 그림자 아님)이고, 칩·토글 활성 = `bg-brand-soft text-brand-strong` + 안쪽 `#C3D3F7`이다. 표면(블록·카드·타일)에는 그림자 없이 1px `border-line`(바깥)이나 `border-fill`(블록 안 구분선·타일 테두리)을 쓴다.
- radius는 섹션 블록 `md:rounded-section`(20), 타일·상자 `rounded-card`(14), 입력·세그먼트 트랙 `rounded-field`(10), 세그먼트 면·칩·바로가기 링크 `rounded-chip`(8), 태그 `rounded-tag`(6)이다. 점·막대 끝 같은 원형은 `rounded-full`을 유지한다.
- 모바일(md 미만): 섹션은 `Section` 기본대로 좌우 꽉 찬 흰 띠(`border-y`, `px-4 py-5`)이고, 띠 사이는 10px(`mt-2.5`)다. 블록 밖 글자(관련 분석 링크)는 `px-4`로 들인다. 768~1023은 사이드바 없이 한 열이고, 섹션은 데스크톱 모양(둥근 블록)이다. 사이드바는 lg(1024)부터 오른쪽 280px이다.
- 한글 본문은 14px 이상이다. 13px(`text-[13px]`)은 캡션·라벨·메타·출처에만 쓴다. 수정하는 줄의 `text-xs`(12)·`text-[11px]` 캡션은 13px로 올린다. 12px은 `Badge`/태그와 노선 원형 배지에만 남긴다. 읽어야 하는 문장(한눈에 보기 문장, 요약 문단, 동일 조건 비교 문장)은 캡션으로 내리지 않는다(스펙 §2.3).
- 숫자 값과 건수에는 `tabular-nums`를 붙인다. 긴 글자는 `min-w-0` + `break-keep`(공백이 없는 긴 단지명은 `break-words`)로 감싸고, 390에서 `document.scrollingElement.scrollWidth === 390`이어야 한다.
- PR1에서 고친 것은 유지한다. 면적 분포 중간값 눈금 `bg-ink`, 관리비 항목 막대의 두 톤(`ItemBars`의 `color` 인자), 가격 그래프 변동률 배지 `sub-today`/`sub-start` 톤, 실거래 표 deal 토큰(`DEAL_COLOR`)이 그 대상이다.
- 이모지 교체는 PR11 몫이다. 핵심 요약 아이콘 📌🔁🏠💬, `🚇 근처 지하철역` 제목, 생활 인프라 카테고리 아이콘, 출처 아이콘은 지우지 않는다. 단, 히어로의 🏢 아이콘 타일은 시안에 없는 레이아웃 장식(aria-hidden)이므로 뺀다.
- 공용 컴포넌트(`components/ui/nearby-subway.tsx`·`nearby-infra.tsx`·`main-source-block.tsx`, `_components/related-guides.tsx`)는 기본 variant 출력이 지금과 같아야 한다(T5~T7 상세 11곳이 쓴다). 새 모양은 `variant="section"`에서만 나온다.
- WCAG 2.1 AA: 이 PR에서 새로 생기는 쌍은 `ink-sub`/`fill`(세그먼트 비선택, 6.52), `ink`/`surface`, `muted`/`surface`(5.11), `up`/`surface`(5.18), `brand`/`surface`(5.87), `brand-strong`/`brand-soft`(7.45), `muted`·`ink-sub`/`fill-subtle`(메인 출처)이다. 표에 없는 쌍은 Task 7에서 계산해 PR 본문에 적는다.
- 커밋은 태스크마다 한다. `git add`에는 파일 이름을 지정한다(미추적 `.claude/agents/`, `.github/agents/`, `.github/hooks/`, `docs/adsense/audit-2026-10/`, `docs/superpowers/specs/2026-11-03-…`이 섞이지 않게). 커밋 메시지 끝에 빈 줄을 두고 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`를 붙인다.
- 유닛 실행 명령은 `pnpm exec dotenv -e .env.test -- vitest run <파일>`이다. 완료 전에 `pnpm lint`를 반드시 돌린다. 이 PR은 `Card` import를 많이 지우므로 미사용 import가 남기 쉽다.

## Review Focus

1. **390px 가로 넘침:** 히어로 월세 값(`21.75억 / 1,250만`)은 2열 칸(약 170px) 안에서 22px로 그려진다. 여기에 공백 없는 긴 단지명 h1, 4칸 세그먼트, 전월세 비교 표, 관리비 겨울·여름 표가 넘침 후보다. 동네 거래 표는 지금처럼 `overflow-x-auto` 안에서만 스크롤된다. Task 1(h1 `break-words`)·Task 2(수치 칸 `min-w-0 break-keep`) 테스트가 클래스를 고정한다. Task 2의 새 e2e(apt·officetel·villa 각각 390에서 `scrollWidth === 390`)와 Task 7 실데이터 실측이 결과를 확인한다.
2. **사이드바 sticky가 풀리는 경우:** 지금 sticky는 grid의 기본 stretch로 `aside`가 본문 높이만큼 늘어나서 동작한다. 컨테이너에 `lg:items-start`를 넣거나 `aside`/조상에 `overflow-hidden`을 걸면 조용히 깨진다. 메인 출처를 사이드바로 옮기지 않는 이유 중 하나도 이것이다. 바로가기 11개에 출처 블록이 더해지면 1280×768에서 sticky 상자가 뷰포트보다 길어진다. Task 2 구조 테스트가 `items-start` 부재와 `sticky top-24`를 단언하고, Task 7이 1280×800에서 스크롤하며 확인한다.
3. **조건부 섹션의 빈 껍데기:** 데이터가 없으면 섹션이 통째로 없어야 한다. 그러려면 `DetailSection`은 각 컴포넌트의 `return null` 가드 **뒤**에서 그려야 하고, 페이지가 감싸면 안 된다. officetel·villa에는 apt 전용 섹션 4개가 없고, 사이드바 앵커는 `show*` 플래그로 걸러진다. Task 3~6 테스트가 컴포넌트마다 `null`/빈 입력이면 `''`를 단언한다.
4. **세그먼트 전환이 e2e·대기 상태와 어긋나는 경우:** `#chart` 안에서 `getByRole('button', { name: '전세', exact: true })`는 정확히 하나로 해석돼야 한다. 세그먼트 버튼은 이름이 "전세"이고, 비교 스트립 버튼은 이름에 값이 붙어 exact로 걸리지 않는다. 실거래 표는 `useTransition` 대기 중 모든 세그먼트가 `disabled`여야 한다(지금 동작). Task 1 테스트가 `disabled` 전파를 단언하고, Task 3 테스트가 `#chart`의 exact "전세" 버튼 수 1을 단언한다.
5. **다른 템플릿 상세로 번지는 변경:** `Section`에 `ref`·`actionClassName`을 더해도 홈·허브·FAQ 출력은 그대로여야 한다. 공용 4개 컴포넌트의 기본 variant도 지금 클래스 그대로여야 한다. Task 1 테스트(기존 `Section` 출력 불변)와 Task 6 테스트(기본 variant 클래스 단언, 기존 `related-guides-ssr`의 `bg-[var(--color-soft)]` 단언 유지)가 막는다. Task 7은 병원 상세 하나를 열어 눈으로 확인한다.

---

## 섹션 매핑표 (시안 → 현재 파일 → 바꾸는 것)

공유 열: **3** = apt·officetel·villa 공통(officetel·villa가 `../../apt/[id]/_components/*`를 import), **A** = apt 전용, **OV** = officetel·villa 전용.

| # | 시안 부분 | 현재 파일 | 변경(클래스·구조만) | 공유 | Task |
|---|---|---|---|---|---|
| D1 | 히어로(eyebrow·h1·주소 줄·핵심 수치 4칸) | `_components/property-detail-hero.tsx` | 카드 + 🏢 타일 + 2×2/4칸 상자 → `PageHeader`(eyebrow "실거래가 상세", description 주소 줄) + `stats`. 수치: 모바일 2×2, md부터 4열 + `border-l border-fill` 구분선. 값 22/28 800 | 3 | 2 |
| D2 | 페이지 셸 | `apt/[id]/page.tsx`, `officetel/[id]/page.tsx`, `villa/[id]/page.tsx` | `px-6 py-12` 컨테이너 → 히어로 전폭 + `max-w-[1180px] pb-16 md:px-6 md:pt-7 lg:grid lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-5`. 한눈에 보기를 `<main>` 첫 자식으로. `<main className="flex min-w-0 flex-col">`(gap 없음, 섹션이 자기 간격) | 3 | 2 |
| D3 | 한눈에 보기(타일 3·행) | `_components/insight-dashboard.tsx` | soft 카드 → `DetailSection`. 첫 문장 15px 본문, 배지 → fill 칩(span), 타일 `md:flex-row` 균등, chips/card/alert → `border-t border-fill` 행. 상승 `text-up`, 하락 `text-brand` | A | 2 |
| D3' | 한눈에 보기(문장 목록) | `components/ui/insight-section.tsx` | soft 카드 → `DetailSection`(같은 블록 모양). 상승 `text-up`, 하락 `text-brand`, 수치 굵게 유지 | OV | 2 |
| D4 | 사이드바: 실거래 요약·바로가기 | `_components/detail-sidebar.tsx` | `Card` 2개 → 흰 블록 2개(모바일 꽉 찬 띠, md 둥근). 요약은 라벨 muted/값 bold 행. 바로가기는 `rounded-chip text-ink-sub hover:bg-fill` 링크(활성 표시 없음). `sticky top-24` 유지 | 3 | 2 |
| D5 | 실거래가 핵심 요약 + 전월세 비교 | `_components/deal-summary-section.tsx` | `Card` → `DetailSection`. 타일 `rounded-card border border-fill`. 라벨 13 muted, 값 15 bold. 전월세 비교는 테두리 상자 → 블록 안 소제목 + 표(머리 `border-line`, 행 `border-fill`) | 3(전월세·거래량 줄은 A) | 3 |
| D6 | 위치 · 로드뷰 | 페이지 3개의 인라인 `Card id="map"` | `DetailSection id="map"`. `AddressLine`·`LocationViewer`는 그대로 | 3 | 3 |
| D7 | 최근 실거래 내역 | `_components/unified-transaction-table.tsx` | 건수 괄호 문구를 h2 밖 캡션으로. 탭 → `SegmentedControl`(액션 자리, 모바일 전폭). 표 머리 13 muted, 행 `border-fill`, 해제 배지·취소선 토큰화. 출처를 블록 안으로 | 3 | 3 |
| D8 | 가격 흐름 그래프 | `_components/price-charts.tsx` + 페이지의 `<section id="chart">` | 섹션 래퍼를 컴포넌트 안으로(`id` prop). 유형 칩 → `SegmentedControl`. 헤드 수치 26px, 통계 4열 13/14. 차트 색 토큰 hex. 비교 스트립: deal 태그 + 활성 brand-soft | 3 | 3 |
| D9 | ○○동 최근 거래 | `_components/dong-transaction-section.tsx` | `DetailSection`(설명 문장 → caption). 표 머리 13 muted·`border-line`, 행 `border-fill`, 거래유형 → `Badge tone="deal-*"`. `overflow-x-auto` + `min-w-[560px]` 유지 | 3 | 4 |
| D10 | 면적별 실거래 비교 | `_components/area-comparison.tsx` | 2열 soft 카드 → 블록(`md:p-0`) 안 평형 행(`border-t border-fill`, md `grid-cols-[120px_minmax(0,1fr)]`). 평형 라벨 상자 → 18/20 bold 글자. 분포 막대: 축 `bg-line`, IQR `bg-[#C3D3F7]`, 중간값 `bg-ink`(유지), 점 `bg-brand` | 3(지역 분포는 A) | 4 |
| D11 | 단지 정보 | `_components/complex-info-section.tsx` | `DetailSection`. 타일 `rounded-card border border-fill`, md 4열 | 3 | 4 |
| D12 | 관리비 | `_components/maintenance-cost-section.tsx` | `DetailSection`(부과월 문구 → caption). 타일·소제목·막대 트랙 `bg-fill`, 추이 막대 마지막 `bg-brand`/나머지 `bg-[#C3D3F7]`, 표 토큰. 하단 출처·계산식 문단 13 muted | A | 4 |
| D13 | 건축물 정보 | `_components/building-register-section.tsx` | `DetailSection`. 타일·`dl` 토큰 | 3 | 4 |
| D14 | 관련 분석 링크(관리비·건축물·청약·학교·지하철 아래) | `_components/section-guide-link.tsx` | `-mt-5` soft 알약 → 블록 바로 아래 글자 링크 `mt-2 px-4 text-sm font-bold text-brand md:px-1` | A | 4 |
| D15 | 동일 조건 직전 거래 / 층별 프리미엄 / 거래 데이터 특이사항 | `same-floor-observation.tsx`, `floor-premium.tsx`, `transaction-flags.tsx` | 각각 `DetailSection`. 시안의 2열 배치는 쓰지 않음(사이에 층별 프리미엄이 있고, 한쪽이 null이면 반칸이 빈다) | 3 | 5 |
| D16 | 주변 단지 실거래가 비교 | `_components/nearby-price-comparison.tsx` | `DetailSection` + `SegmentedControl`. 기준 비교 상자 → 블록 안 캡션 + 평형 수치 줄. 목록 행 `border-t border-fill` | 3(기준 비교는 A) | 5 |
| D17 | 이 지역 청약 | `_components/nearby-subscriptions.tsx` | `DetailSection`(`scopeLabel` 배지 → caption). 행 `border-t border-fill`. "{sido} 청약 더보기 →"는 하단 유지 | A | 5 |
| D18 | 배정 초등학교 | `_components/school-zone-section.tsx` | `DetailSection`(기준일 → caption). 종류 배지 → `Badge tone="brand"`, 링크 `text-brand` | A | 5 |
| D19 | 근처 지하철역 | `components/ui/nearby-subway.tsx` | `variant="section"`: `DetailSection id="subway"`(오른쪽 문구 → caption). 요약 칩 fill. 기본 variant 불변 | 3 + T5~T7 | 6 |
| D20 | 주변 생활 인프라 | `components/ui/nearby-infra.tsx` | `variant="section"`: `DetailSection id="poi"`. 요약 칩 fill, 카테고리 상자 `rounded-card border border-fill bg-surface`. 2열 그리드·모달·더보기 동작 불변 | 3 + T5~T7 | 6 |
| D21 | 관련 가이드 | `app/(public)/_components/related-guides.tsx` | `variant="section"`: `DetailSection` + 액션 "전체 보기 →" + 블록 안 행(`border-t border-fill`). 기본 variant 불변 | 3 + T5~T7 | 6 |
| D22 | 자주 묻는 질문 | `app/(public)/_components/faq.tsx` | 코드 변경 없음. 페이지에서 `variant="block"`(PR3) | 3 | 6 |
| D23 | 메인 데이터 출처 | `components/ui/main-source-block.tsx` | `variant="section"`: `fill-subtle` 블록(모바일 꽉 참, md `rounded-section`). **본문 끝 자리 유지**(시안 데스크톱은 사이드바. 아래 "비문구 결정" 참조) | 3 + T5~T7 | 6 |
| — | 최신 소식(게시판) | `board-briefing-section.tsx` | 없음(`isBoardPublic()=false`라 null) | — | — |

---

### Task 1: 프리미티브 — `SegmentedControl`·`DetailSection`, `PageHeader` 핵심 수치 슬롯, `Section` ref·actionClassName

**Files:**
- Create: `components/ui/segmented-control.tsx`
- Create: `components/ui/detail-section.tsx`
- Modify: `components/ui/page-header.tsx`(`stats` 슬롯, h1 `break-keep break-words`)
- Modify: `components/ui/section.tsx`(`ref`·`actionClassName`. 기존 출력 불변)
- Modify: `DESIGN.md:266-267`("예정 컴포넌트 (PR4)" 단락 → "상세 컴포넌트" 단락으로 바꾸고 `SegmentedControl`·`DetailSection`·`PageHeader stats` 설명 3줄)
- Test: `tests/components/detail-primitives-ssr.test.ts`(신규)

**Interfaces:**
- Produces:
  ```ts
  // components/ui/segmented-control.tsx — 'use client' 없음(훅 없음, 호출자가 전부 클라이언트)
  export interface SegmentedOption<K extends string> { key: K; label: React.ReactNode }
  export interface SegmentedControlProps<K extends string> {
    options: ReadonlyArray<SegmentedOption<K>>;
    value: K;
    onChange: (key: K) => void;
    ariaLabel: string;      // 그룹 이름(예: '거래유형')
    disabled?: boolean;     // 모든 버튼에 전파(실거래 표 useTransition 대기)
    className?: string;
  }
  export function SegmentedControl<K extends string>(p: SegmentedControlProps<K>): JSX.Element
  // components/ui/detail-section.tsx — 훅 없음(클라이언트 컴포넌트에서 import 가능)
  export interface DetailSectionProps {
    id?: string; titleId: string; title: React.ReactNode; caption?: React.ReactNode; action?: React.ReactNode;
    bodyClassName?: string; ref?: React.Ref<HTMLElement>; children: React.ReactNode;
  }
  export function DetailSection(p: DetailSectionProps): JSX.Element
  // components/ui/page-header.tsx — 기존 props + stats?: React.ReactNode
  // components/ui/section.tsx — SectionProps + ref?: React.Ref<HTMLElement>; actionClassName?: string
  ```
- 접근성 결정: 지금 세 전환은 모두 Tab으로 하나씩 도는 독립 `<button>`이고 화살표 키 동작이 없다. 이 동작을 그대로 유지하려고 `role="radiogroup"`(로빙 tabindex·화살표 필요)이 아닌 `<div role="group" aria-label>` + `<button type="button" aria-pressed>`를 쓴다. Enter/Space는 네이티브 버튼이 처리한다. 스펙 §6-5의 `aria-pressed`와 PR1 `Chip`과도 같은 규칙이다.
- `SegmentedControl` 클래스 계약: 트랙 `cn('flex w-full rounded-field bg-fill p-[3px] md:inline-flex md:w-auto', className)`. 버튼 공통 `flex-1 whitespace-nowrap rounded-chip px-3.5 py-[7px] text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand disabled:cursor-not-allowed md:flex-none md:py-[5px]`. 선택 `bg-surface text-ink shadow-[0_1px_0_var(--color-line)]`, 비선택 `text-ink-sub hover:text-ink`. `onClick={() => onChange(o.key)}`(같은 키 무시는 호출자 몫. 지금 `changeTab`이 이미 그렇게 한다).
- `DetailSection` = `<Section ref id titleId title caption action actionClassName="max-md:ml-0 max-md:w-full" className="md:mt-9 md:first:mt-0"><Block className={cn('md:p-6', bodyClassName)}>{children}</Block></Section>`. 섹션 간격 36은 시안 `gap:36px`에서 왔다. twMerge가 `Section`의 `md:mt-12`를 `md:mt-9`로, `Block`의 `md:p-6`을 `bodyClassName`의 `md:p-*`로 대체한다(접두사가 같은 표준 유틸리티라 병합된다).
- `PageHeader`: description 뒤에 `{stats ? <div className="mt-4 border-t border-fill pt-4 md:mt-[22px] md:pt-[18px]">{stats}</div> : null}`. h1 클래스 끝에 `break-keep break-words`.
- `Section`: `<section ref={ref} …>`. 액션 래퍼 `cn('ml-auto flex items-center gap-1.5', actionClassName)`. 이 둘 말고는 바꾸지 않는다.

- [ ] **Step 1: 실패하는 테스트 작성** — `detail-primitives-ssr.test.ts`. `r = renderToStaticMarkup`.
  ```ts
  const OPTS = [{ key: 'ALL', label: '전체' }, { key: 'SALE', label: '매매' }, { key: 'JEONSE', label: '전세' }] as const;
  describe('SegmentedControl', () => {
    it('group + aria-pressed 하나, fill 트랙·흰 선택 면, 검정·brand 면 없음', () => {
      const h = r(createElement(SegmentedControl, { options: OPTS, value: 'SALE', onChange: () => {}, ariaLabel: '거래유형' }));
      expect(h).toMatch(/^<div role="group" aria-label="거래유형" class="[^"]*bg-fill/);
      expect(h.match(/type="button"/g)).toHaveLength(3);
      expect(h.match(/aria-pressed="true"/g)).toHaveLength(1);
      expect(h).toMatch(/aria-pressed="true"[^>]*class="[^"]*bg-surface text-ink[^"]*">매매</);
      for (const c of ['rounded-field', 'p-[3px]', 'rounded-chip', 'text-ink-sub', 'flex-1', 'w-full', 'md:inline-flex', 'md:w-auto', 'focus-visible:outline-brand']) expect(h).toContain(c);
      expect(h).not.toMatch(/bg-ink\b|bg-brand(?![-\w])|text-white|var\(--color-(?!line)/);
    });
    it('disabled는 모든 버튼에', () => {
      const h = r(createElement(SegmentedControl, { options: OPTS, value: 'ALL', onChange: () => {}, ariaLabel: 'x', disabled: true }));
      expect(h.match(/disabled=""/g)).toHaveLength(3);
    });
    it('클릭 → onChange(key)', () => {
      const onChange = vi.fn();
      const el = SegmentedControl({ options: OPTS, value: 'ALL', onChange, ariaLabel: 'x' });
      const btns = React.Children.toArray(el.props.children) as React.ReactElement<{ onClick: () => void }>[];
      btns[2].props.onClick(); expect(onChange).toHaveBeenCalledWith('JEONSE');
    });
  });
  describe('PageHeader stats', () => {
    it('fill 구분선 아래 핵심 수치, 없으면 그리지 않음, 긴 h1 줄바꿈', () => {
      const h = r(createElement(PageHeader, { title: 'T', stats: createElement('div', { 'data-s': '1' }) }));
      expect(h).toMatch(/border-t border-fill[^"]*"><div data-s="1"/);
      expect(h).toMatch(/<h1 class="[^"]*break-keep break-words/);
      expect(r(createElement(PageHeader, { title: 'T' }))).not.toContain('border-fill');
    });
  });
  describe('Section 확장 / DetailSection', () => {
    it('actionClassName이 없으면 기존 Section 마크업 그대로', () => {
      const before = '<div class="ml-auto flex items-center gap-1.5"><a href="/x">전체 →</a></div>';
      expect(r(createElement(Section, { titleId: 't', title: 'T', action: createElement('a', { href: '/x' }, '전체 →'), children: 'B' }))).toContain(before);
    });
    it('DetailSection: 36px 간격·첫 섹션 0·블록 md:p-6·모바일 전폭 액션', () => {
      const h = r(createElement(DetailSection, { id: 'summary', titleId: 'summary-h', title: '실거래가 핵심 요약', caption: 'C', action: createElement('button', null, 'A'), children: 'BODY' }));
      expect(h).toMatch(/<section[^>]*id="summary"/); expect(h).toContain('aria-labelledby="summary-h"');
      for (const c of ['md:mt-9', 'md:first:mt-0', 'md:rounded-section', 'md:p-6', 'max-md:ml-0', 'max-md:w-full', 'mt-2.5', 'border-y']) expect(h).toContain(c);
      expect(h).not.toContain('md:mt-12');
      const z = r(createElement(DetailSection, { titleId: 'a', title: 'T', bodyClassName: 'md:p-0', children: 'B' }));
      expect(z).toContain('md:p-0'); expect(z).not.toContain('md:p-6');
    });
  });
  ```
  기존 `tests/components/ui-section-block-ssr.test.ts`·`list-page-ssr.test.ts`·`hub-ssr.test.ts`는 손대지 않고 그대로 통과해야 한다.
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/detail-primitives-ssr.test.ts` → FAIL(`segmented-control` 모듈 없음)
- [ ] **Step 3: 구현** — Interfaces대로 만든다. `cn`은 `@/lib/cn`에서 가져온다. `DESIGN.md` 단락에는 "`SegmentedControl`(fill 트랙 + 흰 선택 면, `role="group"` + `aria-pressed`)·`DetailSection`(Section+Block 상세 프리셋)·`PageHeader stats`(핵심 수치 슬롯)는 PR4에서 `components/ui`에 추가됐다"를 적는다.
- [ ] **Step 4: 통과 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/detail-primitives-ssr.test.ts tests/components/ui-section-block-ssr.test.ts tests/components/list-page-ssr.test.ts tests/components/hub-ssr.test.ts tests/components/faq-ssr.test.ts` → PASS
- [ ] **Step 5: 커밋**
  ```bash
  git add components/ui/segmented-control.tsx components/ui/detail-section.tsx components/ui/page-header.tsx components/ui/section.tsx DESIGN.md tests/components/detail-primitives-ssr.test.ts
  git commit -m "feat(ui): B안 SegmentedControl·DetailSection, PageHeader 핵심 수치 슬롯

  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
  ```

### Task 2: 페이지 셸 — 히어로·한눈에 보기·사이드바·레이아웃(3종)

**Files:**
- Modify: `app/(public)/apt/[id]/_components/property-detail-hero.tsx`(props 불변)
- Modify: `app/(public)/apt/[id]/_components/insight-dashboard.tsx`
- Modify: `components/ui/insight-section.tsx`
- Modify: `app/(public)/apt/[id]/_components/detail-sidebar.tsx`(props 불변)
- Modify: `app/(public)/apt/[id]/page.tsx`, `app/(public)/officetel/[id]/page.tsx`, `app/(public)/villa/[id]/page.tsx`(return JSX의 바깥 구조만)
- Test: `tests/components/property-detail-hero-ssr.test.ts`(`it` 추가), `tests/components/insight-dashboard.test.tsx`(`it` 추가), `tests/components/insight-section-ssr.test.ts`(신규), `tests/components/detail-sidebar-ssr.test.ts`(신규), `tests/components/detail-page-structure.test.ts`(신규), `tests/e2e/apt-detail.spec.ts`·`tests/e2e/officetel-villa-infra.spec.ts`(390 넘침 테스트 추가)

**Interfaces:**
- Consumes: Task 1 `PageHeader`(`stats`), `DetailSection`
- 히어로: `<PageHeader eyebrow="실거래가 상세" title={property.name} description={`${display}${준공}${세대}`(지금 조립식 그대로)} stats={<dl className="grid grid-cols-2 gap-x-2.5 gap-y-3.5 md:flex md:gap-0">…</dl>} />`. 칸마다 `<div className="min-w-0 md:flex-1 md:border-l md:border-fill md:pl-[22px] md:first:border-l-0 md:first:pl-0">`, `<dt className="text-[13px] font-medium text-muted">{label}</dt>`, `<dd className="break-keep text-[22px] font-extrabold leading-tight tracking-[-0.02em] text-ink tabular-nums md:text-[28px]">{value}</dd>`. `boxes` 배열·`trend` 계산은 그대로다. 🏢 타일과 `rounded-card` 래퍼는 지운다.
- `InsightDashboard`: `<DetailSection titleId="insight-h" title="한눈에 보기">`(`aria-label` → `aria-labelledby`). 순서는 지금과 같다(문장 → 배지 → 타일 → chips/card → alert). 문장 `break-keep text-[15px] leading-relaxed text-ink`. 배지 `<ul className="mt-3 flex flex-wrap gap-1.5">` + `<li className="rounded-chip bg-fill px-[11px] py-[5px] text-sm font-semibold text-ink-sub">`. 타일 줄 `mt-4 flex flex-col gap-2 md:flex-row md:gap-2.5`, 타일 `min-w-0 flex-1 rounded-card border border-fill px-4 py-3.5`, 라벨 13 muted, 값 `mt-0.5 text-[19px] font-extrabold tabular-nums md:text-[22px]` + 톤(`up` → `text-up`, `down` → `text-brand`, 그 외 `text-ink`), sub `mt-0.5 break-keep text-[13px] text-muted`. chips/card/alert는 `<div className="mt-3">` 안 행 `flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-t border-fill py-3`. 라벨 `<p className="text-sm font-bold text-ink">`. chips는 오른쪽 `flex flex-wrap gap-1.5` + 배지와 같은 칩. card는 오른쪽 `text-[15px] font-bold text-ink` 값 + 13 muted sub. alert는 오른쪽 `text-sm text-ink` 값 + 13 muted sub.
- `InsightSection`: `<DetailSection titleId="insight-h" title="한눈에 보기">` + `<div className="flex flex-col gap-2">` 문장 `break-keep text-[15px] leading-relaxed text-ink`. `renderSentence`의 상승 `font-semibold text-up`, 하락 `font-semibold text-brand`, 수치 `<strong className="font-semibold">`. 머리 주석의 "빨강/파랑"은 "up(주황 계열 빨강)/brand"로 고친다.
- `DetailSidebar`: 루트 `sticky top-24 flex flex-col gap-2.5 lg:gap-3`(sticky 유지). 블록 공통 `SIDEBAR_BLOCK = 'border-y border-line bg-surface mt-2.5 first:mt-0 md:rounded-section md:border lg:mt-0'`. 요약 블록 `px-4 py-4 md:p-[18px]` + `<h3 className="text-[15px] font-bold text-ink">실거래 요약</h3>` + `<ul className="mt-1">` 행 `flex items-center justify-between gap-3 border-t border-fill py-3 text-sm first:border-t-0`, 내용 `<span className="text-[13px] text-muted">매매 최근</span>{' '}<b className="font-bold text-ink tabular-nums">{값}</b>`(세 줄 문구는 공백 하나로 이어 지금과 같게). 바로가기 블록 `p-2.5` + h3 `px-3 py-1.5 text-[15px] font-bold text-ink` + 링크 `block rounded-chip px-3 py-[7px] text-sm text-ink-sub transition-colors hover:bg-fill hover:text-ink`(`ANCHORS`·필터 불변)
- 페이지 3개 return 구조(apt 기준, officetel·villa는 `InsightSection`):
  ```tsx
  <>
    <JsonLd … />                                  {/* 불변 */}
    <PropertyDetailHero … />                      {/* 전폭 */}
    <div className="mx-auto max-w-[1180px] pb-16 md:px-6 md:pt-7 lg:grid lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-5">
      <main className="flex min-w-0 flex-col">
        {narrative && <InsightDashboard narrative={narrative} />}
        …기존 순서 그대로…
      </main>
      <aside className="mt-2.5 md:mt-9 lg:mt-0"><DetailSidebar … /></aside>
    </div>
  </>
  ```
  `lg:items-start`는 넣지 않는다(Review Focus 2).

- [ ] **Step 1: 실패하는 테스트 작성**
  - `property-detail-hero-ssr.test.ts`에 추가:
    ```ts
    it('B안: PageHeader 띠 + eyebrow + 핵심 수치 4칸', () => {
      const p = { ...makeProperty('가락동 913'), saleLastPrice: 218000, jeonseLastDeposit: 105000, wolseLastDeposit: 30000, wolseLastRent: 237 } as unknown as Property;
      const h = renderToStaticMarkup(createElement(PropertyDetailHero, { property: p, region, confirmed: true }));
      expect(h.startsWith('<div class="border-b border-line bg-surface')).toBe(true);
      expect(h).toMatch(/text-brand[^"]*">실거래가 상세<\/p>/);
      expect(h).toMatch(/<h1[^>]*>헬리오시티<\/h1>/);
      for (const s of ['최근 매매 실거래', '21.8억', '최근 전세 실거래', '10.5억', '최근 월세 실거래', '3억 / 237만', '최근 거래 흐름', '거래 활발', '서울특별시 송파구 가락동 913 · 2018년 준공 · 9,510세대']) expect(h).toContain(s);
      for (const c of ['grid-cols-2', 'md:flex', 'md:border-l', 'md:first:border-l-0', 'text-[22px]', 'md:text-[28px]', 'tabular-nums', 'min-w-0', 'break-keep']) expect(h).toContain(c);
      for (const bad of ['🏢', 'var(--color-', 'rounded-card', 'divide-x']) expect(h).not.toContain(bad);
    });
    ```
  - `insight-dashboard.test.tsx`에 추가:
    ```ts
    it('B안: Section 제목 + 흰 블록, 타일 균등 줄, 행 구분선, 상승 up 토큰', () => {
      const out = html(FULL);
      expect(out).toMatch(/<section[^>]*aria-labelledby="insight-h"/); expect(out).toContain('<h2 id="insight-h"');
      for (const c of ['md:rounded-section', 'md:flex-row', 'flex-1', 'border-t border-fill', 'text-up', 'rounded-chip bg-fill', 'text-[15px]']) expect(out).toContain(c);
      for (const bad of ['var(--color-', 'text-xs', 'text-[var(--color-red)]']) expect(out).not.toContain(bad);
    });
    ```
  - `insight-section-ssr.test.ts`(신규):
    ```ts
    it('B안 블록, 상승 up·하락 brand·수치 굵게', () => {
      const h = r(createElement(InsightSection, { sentences: ['매매가는 3.67억으로 23% 상승했습니다.', '전세는 하락했습니다.'] }));
      expect(h).toContain('aria-labelledby="insight-h"'); expect(h).toContain('md:rounded-section');
      expect(h).toContain('<span class="font-semibold text-up">상승</span>');
      expect(h).toContain('<span class="font-semibold text-brand">하락</span>');
      expect(h).toContain('<strong class="font-semibold">3.67억</strong>');
      expect(h).not.toContain('var(--color-');
    });
    it('문장이 없으면 렌더하지 않음', () => expect(r(createElement(InsightSection, { sentences: [] }))).toBe(''));
    ```
  - `detail-sidebar-ssr.test.ts`(신규). `P`는 `property-detail-hero-ssr`의 `makeProperty`와 같은 모양에 `saleLastPrice: 218000, jeonseLastDeposit: 105000, txCount12m: 12`를 넣는다. `text = (h) => h.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ')`.
    ```ts
    it('sticky 유지, 블록 2개, 요약 문구 그대로, 바로가기 활성 표시 없음', () => {
      const h = r(createElement(DetailSidebar, { property: P, showComplex: true }));
      expect(h).toMatch(/^<div class="sticky top-24/);
      expect(h.match(/md:rounded-section/g)).toHaveLength(2);
      for (const s of ['매매 최근 21.8억', '전세 최근 10.5억', '12개월 거래 12건']) expect(text(h)).toContain(s);
      for (const c of ['border-fill', 'rounded-chip', 'hover:bg-fill', 'text-ink-sub', 'tabular-nums']) expect(h).toContain(c);
      for (const bad of ['var(--color-', 'rounded-xl', 'bg-brand-soft', 'aria-current']) expect(h).not.toContain(bad);
      expect(h).toContain('href="#complex"'); expect(h).not.toContain('href="#maintenance-cost"');
    });
    ```
  - `detail-page-structure.test.ts`(신규, 소스 문자열 검사. 페이지는 DB 조회가 많아 SSR 대신 순서·셸을 고정한다):
    ```ts
    const src = (k: string) => readFileSync(join(process.cwd(), 'app/(public)', k, '[id]/page.tsx'), 'utf8');
    const APT = ['<PropertyDetailHero', '<InsightDashboard', '<DealSummarySection', 'id="map"', '<UnifiedTransactionTable', '<PriceCharts', '<DongTransactionSection', '<AreaComparison', '<ComplexInfoSection', '<MaintenanceCostSection', '<BuildingRegisterSection', '<SameFloorObservation', '<FloorPremiumView', '<TransactionFlagsView', '<NearbyPriceComparison', '<NearbySubscriptions', '<SchoolZoneSection', '<NearbySubway', '<NearbyInfra', '<BoardBriefingSection', '<RelatedGuides', '<Faq', '<MainSourceBlock', '<DetailSidebar'];
    const OV = APT.filter((m) => !['<InsightDashboard', '<MaintenanceCostSection', '<NearbySubscriptions', '<SchoolZoneSection'].includes(m)).toSpliced(1, 0, '<InsightSection');
    it.each([['apt', APT, '<InsightDashboard'], ['officetel', OV, '<InsightSection'], ['villa', OV, '<InsightSection']])('%s: 섹션 순서 불변 + B 셸', (k, order, insight) => {
      const s = src(k); const idx = order.map((m) => s.indexOf(m));
      expect(idx.every((v) => v >= 0)).toBe(true);
      expect(idx).toEqual([...idx].sort((a, b) => a - b));
      expect(s).toContain('lg:grid-cols-[minmax(0,1fr)_280px]');
      expect(s).toContain('<main className="flex min-w-0 flex-col">');
      expect(s.indexOf('<main')).toBeLessThan(s.indexOf(insight));
      expect(s.indexOf('<PropertyDetailHero')).toBeLessThan(s.indexOf('max-w-[1180px]'));
      expect(s).not.toContain('px-6 py-12'); expect(s).not.toContain('items-start');
    });
    ```
  - e2e: `apt-detail.spec.ts`에 `test('apt detail: 390 폭 가로 넘침 없음(B안 셸)')`를 추가한다. `setViewportSize({ width: 390, height: 844 })` → goto → `#summary` 보임 → `page.evaluate(() => document.scrollingElement!.scrollWidth)`가 `390`. `officetel-villa-infra.spec.ts`에도 같은 테스트를 officetel·villa 각각 추가한다(파일의 기존 id 조회 방식을 쓴다).
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/property-detail-hero-ssr.test.ts tests/components/insight-dashboard.test.tsx tests/components/insight-section-ssr.test.ts tests/components/detail-sidebar-ssr.test.ts tests/components/detail-page-structure.test.ts` → 새 `it` FAIL
- [ ] **Step 3: 구현** — Interfaces대로 고친다. 페이지에서 쓰이지 않게 된 import(`Card`는 Task 3에서 지도 섹션까지 바꾼 뒤 지운다)는 이 태스크 끝의 `pnpm lint`로 확인한다. 쓰는 동안은 남겨 둔다.
- [ ] **Step 4: 통과 확인** — Step 2 명령 → PASS. `pnpm lint` → 0 errors
- [ ] **Step 5: 커밋**
  ```bash
  git add 'app/(public)/apt/[id]/_components/property-detail-hero.tsx' 'app/(public)/apt/[id]/_components/insight-dashboard.tsx' components/ui/insight-section.tsx 'app/(public)/apt/[id]/_components/detail-sidebar.tsx' 'app/(public)/apt/[id]/page.tsx' 'app/(public)/officetel/[id]/page.tsx' 'app/(public)/villa/[id]/page.tsx' tests/components/property-detail-hero-ssr.test.ts tests/components/insight-dashboard.test.tsx tests/components/insight-section-ssr.test.ts tests/components/detail-sidebar-ssr.test.ts tests/components/detail-page-structure.test.ts tests/e2e/apt-detail.spec.ts tests/e2e/officetel-villa-infra.spec.ts
  git commit -m "feat(detail): B안 상세 셸 — PageHeader 핵심 수치, 한눈에 보기 블록, 280 사이드바

  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
  ```

### Task 3: 위쪽 섹션 — 핵심 요약·위치·최근 실거래(세그먼트)·가격 그래프(세그먼트)

**Files:**
- Modify: `app/(public)/apt/[id]/_components/deal-summary-section.tsx`
- Modify: `app/(public)/apt/[id]/_components/unified-transaction-table.tsx`(마크업만. 상태·`fetchUnifiedTxPage` 호출·`PER_PAGE` 불변)
- Modify: `app/(public)/apt/[id]/_components/price-charts.tsx`(`id?: string` prop 추가, 섹션 래퍼를 안으로)
- Modify: 페이지 3개(지도 `Card` → `DetailSection`, `<section id="chart">…</section>` → `<PriceCharts id="chart" …/>`, 미사용 `Card` import 삭제)
- Test: `tests/components/deal-summary-section-ssr.test.ts`(신규), `tests/components/unified-transaction-table.test.tsx`(`it` 추가), `tests/components/price-charts-ssr.test.ts`(신규)

**Interfaces:**
- Consumes: `DetailSection`(+`ref`), `SegmentedControl`, `Badge`(`deal-*`)
- Produces: `PriceCharts(props: { data; latest; areaSummary; id?: string })`. 다른 prop은 그대로다.
- `DealSummarySection`: `<DetailSection id={id} titleId="summary-h" title="실거래가 핵심 요약">`. 타일 그리드 `grid gap-2.5 sm:grid-cols-2`, 타일 `flex gap-3 rounded-card border border-fill p-4`(이모지 span 유지). 제목 `<p className="text-[13px] font-medium text-muted">`, 값 `<p className="mt-0.5 text-[15px] font-bold text-ink tabular-nums">`, 거래량 줄 `mt-1 text-sm text-ink-sub tabular-nums`(지역 괄호는 `text-muted`). 전월세 비교는 테두리 상자를 없애고 `<div className="mt-[22px]">`로 감싼다. 그 안에 h3 `text-[15px] font-bold text-ink` + 13 muted 건수, 표 머리 `border-b border-line text-[13px] font-semibold text-muted`, 행 `border-t border-fill`(첫 행은 머리 선과 겹치지 않게 `first:border-t-0`), 이 단지 값 `font-bold text-ink tabular-nums` + `(N건)` 13 muted, 요약 문단 `text-sm leading-relaxed text-ink-sub`, 관련 분석 링크 `mt-2 block text-sm font-bold text-brand hover:underline`, 출처 `mt-3 text-[13px] text-muted`
- 지도: `<DetailSection id="map" titleId="map-h" title="위치 · 로드뷰">{addr.street && <AddressLine …/>}<LocationViewer …/></DetailSection>`(주석 유지)
- `UnifiedTransactionTable`: `ref`는 `useRef<HTMLElement>`를 `DetailSection ref`로 넘긴다(`scrollIntoView` 그대로). `<DetailSection id={id} titleId="transactions-h" title="최근 실거래 내역" caption={<span className="tabular-nums">({activeLabel} {totalCount}건{…})</span>} action={<SegmentedControl options={TABS} value={tab} onChange={changeTab} ariaLabel="거래유형" disabled={pending} />}>`. 괄호 문구는 지금 식 그대로다. 본문 순서는 0건 문장 | 표(`sm:table`) + 모바일 목록(`sm:hidden`) + 해제 범례 + 페이지네이션, 그리고 마지막에 `SourceCaption`(블록 안)이다. 표: `w-full text-sm tabular-nums`, th `border-b border-line px-1.5 py-[9px] text-left text-[13px] font-semibold text-muted`(uppercase·soft 머리 삭제), td `border-b border-fill px-1.5 py-2.5`, 거래가 `text-right font-bold text-ink`. 모바일 목록은 지금 3줄 구조 그대로이고 `divide-fill`, 날짜·평형 줄 13 muted. `CANCELLED_BADGE`는 `border border-line bg-fill text-ink-sub`, 취소선 `text-muted`. 범례 `border-t border-fill pt-2.5 text-sm text-muted`. 페이지네이션 래퍼 `mt-1 border-t border-fill`
- `PriceCharts` 색 상수: `DEALS`의 color를 SALE `'#2B5BD7'`(brand), JEONSE `'#0B6F68'`(deal-jeonse), WOLSE `'#B23C0A'`(deal-monthly)로 바꾸고, 주석으로 토큰 이름을 적는다. `CartesianGrid stroke="#F2F4F6"`, 축 tick `{ fontSize: 12, fill: '#646F7C' }`. 래퍼: `<DetailSection id={id} titleId="chart-h" title="가격 흐름 그래프" action={hasData ? <SegmentedControl options={DEALS} value={deal} onChange={setDeal} ariaLabel="거래유형" /> : undefined}>`. `DEALS`는 `{ key, label, color }`라서 그대로 넘긴다. `hasData`는 기존 every 조건의 부정이다. 위쪽 유형 칩 줄은 삭제한다. 헤드: `flex flex-wrap items-end gap-x-7 gap-y-3`. 최근 실거래는 13 muted 라벨 + `text-[26px] font-extrabold tracking-[-0.02em] text-ink tabular-nums` + 13 muted 메타다. 변동은 13 muted 라벨 + **기존 배지 그대로** + 13 muted 표본 문구다. 통계는 `grid grid-cols-4 gap-x-[22px] gap-y-0.5 md:ml-auto`이고, `Stat`은 `<span className="block text-[13px] text-muted">` + `<span className="text-sm font-bold text-ink tabular-nums">`이다(상자 삭제). 설명 캡션 11 → 13 muted. 비교 스트립 `mt-4 grid grid-cols-3 gap-2 border-t border-fill pt-3`, 버튼 `aria-pressed={on}` + `rounded-card p-2.5 text-left` + on `bg-brand-soft shadow-[inset_0_0_0_1px_#C3D3F7]` / off `bg-fill`, 라벨 `<Badge tone={DEAL_TONE[d.key]}>`(`deal-sale`·`deal-jeonse`·`deal-monthly`, className에 bg 없음), 값 `text-sm font-bold text-ink tabular-nums`, 평형 13 muted. 데이터가 없을 때의 문장 두 개는 블록 안 `text-sm text-muted`로 그대로 둔다.

- [ ] **Step 1: 실패하는 테스트 작성**
  - `deal-summary-section-ssr.test.ts`(신규). 픽스처: `property`는 `property-detail-hero-ssr`의 모양 + `saleLastPrice: 218000, saleAvgPrice12m: 191700, txCount12m: 238, jeonseLastDeposit: 105000, jeonseAvgDeposit12m: 89500, wolseLastDeposit: 30000, wolseLastRent: 237`, `volume = { n12: 53, nPrev: 124, changePct: -57.3, region: { label: '수원시', changePct: 33.5 } }`, `rent = { label: '수원시', rent: 185, rows: [{ label: '월세 비중', own: '35.1%', ownN: 65, region: '47.4%' }], summary: '이 단지는 수원시보다 월세 비중이 낮습니다.' }`, `rentGuide = [{ slug: 'g', title: '전세 갱신하면' }]`.
    ```ts
    it('DetailSection + 테두리 타일 + 블록 안 전월세 표, 문구 그대로', () => {
      const h = r(createElement(DealSummarySection, { id: 'summary', property: P, volume, rent, rentGuide }));
      expect(h).toMatch(/<section[^>]*id="summary"[^>]*aria-labelledby="summary-h"|aria-labelledby="summary-h"[^>]*id="summary"/);
      for (const c of ['rounded-card border border-fill', 'text-[13px]', 'tabular-nums', 'border-b border-line', 'text-brand']) expect(h).toContain(c);
      for (const bad of ['var(--color-', 'rounded-2xl', 'text-xs']) expect(h).not.toContain(bad);
      for (const s of ['실거래가 핵심 요약', '최근 12개월 238건 거래 발생', '전월세 계약, 수원시와 비교', '최근 12개월 전월세 185건', '관련 분석 · 전세 갱신하면 →', '출처: 국토교통부 실거래가 공개시스템 · 계약구분·갱신요구권은 신고 항목 기준']) expect(h).toContain(s);
    });
    it('officetel·villa처럼 volume·rent 없으면 표 없음', () => {
      expect(r(createElement(DealSummarySection, { property: P }))).not.toContain('<table');
    });
    ```
  - `unified-transaction-table.test.tsx`에 추가:
    ```ts
    it('B안: 건수 괄호 문구는 h2 밖 캡션, 거래유형 세그먼트, 토큰 표', () => {
      const html = render([row('1')], { SALE: 2, JEONSE: 0, WOLSE: 0 });
      expect(html).toMatch(/<h2 id="transactions-h"[^>]*>최근 실거래 내역<\/h2>/);
      expect(html).toContain('(전체 5건 · 정상 3건 · 해제 2건)');
      expect(html).toMatch(/role="group" aria-label="거래유형"/);
      expect(html).toMatch(/aria-pressed="true"[^>]*>전체</);
      for (const c of ['text-[13px]', 'border-fill', 'md:rounded-section']) expect(html).toContain(c);
      for (const bad of ['slate-', 'var(--color-', 'uppercase', 'shadow-sm']) expect(html).not.toContain(bad);
    });
    ```
  - `price-charts-ssr.test.ts`(신규). recharts mock: `vi.mock('recharts', () => { const Box = ({ children }: { children?: React.ReactNode }) => createElement('div', { 'data-chart': '' }, children); const Nil = () => null; return { ComposedChart: Box, ResponsiveContainer: Box, Area: Nil, XAxis: Nil, YAxis: Nil, CartesianGrid: Nil, Tooltip: Nil }; })`. 데이터: `pt = (m: string, v: number) => ({ month: m, avg: v, min: v - 5000, max: v + 5000, count: 3 })`. `DATA = { SALE: [pt('2026-10', 200000), pt('2026-11', 218000)], JEONSE: [pt('2026-11', 105000)], WOLSE: [] }`, `LATEST = { SALE: { amountManwon: 218000, pyeong: 26, floor: 7, contractDate: '2026-12-03' }, JEONSE: { amountManwon: 105000, pyeong: 25, floor: 9, contractDate: '2026-12-04' } }`, `AREA = [{ area: 26, changePct12m: 18.2, count12m: 45 } as AreaSummaryItem]`.
    ```ts
    it('섹션 래퍼 + 세그먼트(전세 exact 하나) + 비교 스트립 aria-pressed', () => {
      const h = r(createElement(PriceCharts, { id: 'chart', data: DATA, latest: LATEST, areaSummary: AREA }));
      expect(h).toMatch(/id="chart"/); expect(h).toContain('<h2 id="chart-h"');
      expect(h).toMatch(/role="group" aria-label="거래유형"/);
      expect(h.match(/>전세<\/button>/g)).toHaveLength(1);          // e2e exact 이름 '전세'
      expect(h.match(/aria-pressed="true"/g)).toHaveLength(2);       // 세그먼트 매매 + 스트립 매매
      for (const c of ['text-[26px]', 'grid-cols-4', 'bg-deal-sale-bg', 'bg-deal-jeonse-bg', 'bg-sub-today-bg', 'border-fill']) expect(h).toContain(c);
      for (const bad of ['bg-[#2563eb]', 'text-[11px]', 'var(--color-', 'rounded-xl']) expect(h).not.toContain(bad);
    });
    it('데이터가 전혀 없으면 세그먼트 없이 안내 문장', () => {
      const h = r(createElement(PriceCharts, { id: 'chart', data: { SALE: [], JEONSE: [], WOLSE: [] }, latest: {}, areaSummary: [] }));
      expect(h).toContain('실거래 데이터가 없습니다.'); expect(h).not.toContain('role="group"');
    });
    ```
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/deal-summary-section-ssr.test.ts tests/components/unified-transaction-table.test.tsx tests/components/price-charts-ssr.test.ts` → 새 `it` FAIL
- [ ] **Step 3: 구현** — Interfaces대로 고친다. `Card` import가 남지 않게 한다(세 컴포넌트와 페이지 3개). 데이터가 있어 `#chart`가 SSR될 때 `ResponsiveContainer`가 경고를 내더라도 지금과 같은 동작이므로 손대지 않는다.
- [ ] **Step 4: 통과 확인** — Step 2 명령 + `tests/components/detail-page-structure.test.ts` → PASS. `pnpm lint` → 0 errors
- [ ] **Step 5: 커밋**
  ```bash
  git add 'app/(public)/apt/[id]/_components/deal-summary-section.tsx' 'app/(public)/apt/[id]/_components/unified-transaction-table.tsx' 'app/(public)/apt/[id]/_components/price-charts.tsx' 'app/(public)/apt/[id]/page.tsx' 'app/(public)/officetel/[id]/page.tsx' 'app/(public)/villa/[id]/page.tsx' tests/components/deal-summary-section-ssr.test.ts tests/components/unified-transaction-table.test.tsx tests/components/price-charts-ssr.test.ts
  git commit -m "feat(detail): B안 핵심 요약·위치·최근 실거래·가격 그래프 — 거래유형 SegmentedControl

  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
  ```

### Task 4: 가운데 섹션 — 동네 거래·면적별 비교·단지 정보·관리비·건축물·관련 분석 링크

**Files:**
- Modify: `app/(public)/apt/[id]/_components/dong-transaction-section.tsx`
- Modify: `app/(public)/apt/[id]/_components/area-comparison.tsx`
- Modify: `app/(public)/apt/[id]/_components/complex-info-section.tsx`
- Modify: `app/(public)/apt/[id]/_components/maintenance-cost-section.tsx`
- Modify: `app/(public)/apt/[id]/_components/building-register-section.tsx`
- Modify: `app/(public)/apt/[id]/_components/section-guide-link.tsx`
- Test: `tests/components/dong-transaction-section.test.tsx`, `area-comparison.test.tsx`, `complex-info-section.test.tsx`, `maintenance-cost-section-ssr.test.ts`, `building-register-section-ssr.test.ts`(각 `it` 추가), `tests/components/section-guide-link-ssr.test.ts`(신규)

**Interfaces:**
- Consumes: `DetailSection`, `Badge`
- 공통 규칙: `<Card id={id}>` + h2 → `return null` 가드 뒤에 `<DetailSection id={id} titleId="<id>-h" title=… caption=…>`. 오른쪽 메타 span이나 바로 아래 설명 p는 `caption`으로 옮기고 문자열은 그대로 둔다. 타일 공통은 `rounded-card border border-fill px-4 py-3.5`, 라벨 13 muted, 값 `font-bold text-ink tabular-nums`, sub 13 muted다. 블록 안 소제목 h3는 `text-[15px] font-bold text-ink`이고, 블록 안 구분선은 `border-fill`이다. 하단 출처·계산식 문단은 `border-t border-fill pt-3 text-[13px] leading-relaxed text-muted`다.
- titleId: `dong-h`, `area-h`, `complex-h`, `maintenance-cost-h`, `building-register-h`(호출자 `id`와 상관없이 고정)
- `DongTransactionSection`: caption `같은 동네 {unitWord}의 계약일순 내역입니다`. `overflow-x-auto` + `min-w-[560px]`는 유지한다. 머리 `border-b border-line text-[13px] font-semibold text-muted`, 행 `border-b border-fill last:border-0`, 거래유형 칸 `<Badge tone={DEAL_TONE[t.dealType]}>{DEAL_LABEL[…]}</Badge>`, 건물명 링크 `font-semibold text-ink hover:underline`, 거래가 `font-bold text-ink tabular-nums`, 날짜·면적·층 `text-ink-sub tabular-nums`
- `AreaComparison`: `bodyClassName="md:p-0"`. 목록 `<div>`, 항목 `border-t border-fill py-4 first:border-t-0 first:pt-0 md:grid md:grid-cols-[120px_minmax(0,1fr)] md:gap-4 md:px-6 md:py-[22px] md:first:pt-[22px]`. 왼쪽 `<p className="text-lg font-bold text-ink tabular-nums md:text-xl">{item.area}평</p>`(sky 상자 삭제). 오른쪽 `min-w-0`의 줄 순서와 문자열은 지금과 같고, 13px 캡션·`text-ink`를 쓴다. 변동 줄의 ▲/▼ 수치는 `text-up`/`text-brand` 대신 **지금처럼 `text-ink`**(이 줄은 PR1에서 색 지정이 없었다. 새 색 의미를 만들지 않는다). `RegionPosition`: 상자 배경 삭제(`mt-2`). 축 `bg-line`, IQR `rounded bg-[#C3D3F7]`, 중간값 `bg-ink`(유지), 점 `border-2 border-surface bg-brand`, 양끝 값 13 muted. 각주 `px-0 pt-3 text-[13px] text-muted md:px-6 md:pb-5`
- `ComplexInfoSection`: 타일 그리드 `grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4`. 면적 구성 상자와 그 안 문장도 같은 토큰을 쓴다. `SourceCaption`과 뒤 문단은 그대로 둔다.
- `MaintenanceCostSection`: caption은 지금 오른쪽 span 문자열이다. `Tile`은 공통 타일. `ItemBars`: 제목 `text-sm font-bold text-ink`, 트랙 `bg-fill`, `color` 인자는 그대로. `Trend`: 마지막 막대 `bg-brand`, 나머지 `bg-[#C3D3F7]`, 값 13(마지막 `font-bold text-ink`, 나머지 `text-muted`), 축 `border-line`. 겨울·여름 표는 실거래 표와 같은 머리·행 규칙이고, 금액 칸은 `whitespace-nowrap tabular-nums`. 장기수선 타일과 설명 문장은 13 muted 캡션.
- `BuildingRegisterSection`: 타일 공통. `dl` 구분선 `border-t border-fill`, `dt` 13 muted, `dd` `text-sm text-ink`.
- `SectionGuideLink`: 루트 `cn('mt-2 flex flex-col gap-1 px-4 md:px-1', className)`(`-mt-5` 삭제), 링크 `text-sm font-bold text-brand hover:underline`(문구 `관련 분석 · {title} →` 그대로)

- [ ] **Step 1: 실패하는 테스트 작성** — 기존 파일마다 이미 있는 픽스처로 `it('B안: …')`를 하나씩 더한다. 단언 틀(파일별로 아래 값을 넣는다):
  ```ts
  const h = /* 기존 렌더 헬퍼(FULL 픽스처) */;
  expect(h).toContain(`aria-labelledby="${TID}"`); expect(h).toContain('md:rounded-section');
  for (const c of [...EXTRA, 'text-[13px]']) expect(h).toContain(c);
  for (const bad of ['var(--color-', 'rounded-2xl', 'rounded-xl', 'text-[11px]', '<div class="rounded-card border border-line bg-surface p-6']) expect(h).not.toContain(bad);
  ```
  | 파일 | `TID` | `EXTRA` | 추가 단언 |
  |---|---|---|---|
  | `dong-transaction-section.test.tsx` | `dong-h` | `'min-w-[560px]'`, `'overflow-x-auto'`, `'bg-deal-sale-bg'` | caption에 `같은 동네 다른 단지의 계약일순 내역입니다` |
  | `area-comparison.test.tsx` | `area-h` | `'md:grid-cols-[120px_minmax(0,1fr)]'`, `'bg-[#C3D3F7]'`, `'bg-ink'`, `'md:p-0'` | `bg-[var(--color-sky-soft)]` 없음. 빈 `areas`면 `''` |
  | `complex-info-section.test.tsx` | `complex-h` | `'rounded-card border border-fill'`, `'lg:grid-cols-4'` | 렌더 조건 미달 픽스처면 `''`(기존 테스트가 이미 있으면 그대로) |
  | `maintenance-cost-section-ssr.test.ts` | `maintenance-cost-h` | `'bg-fill'`, `'bg-[#C3D3F7]'`, `'bg-brand'`, `'border-fill'` | `view: null`이면 `''`. caption에 `부과분` |
  | `building-register-section-ssr.test.ts` | `building-register-h` | `'rounded-card border border-fill'`, `'border-t border-fill'` | `view: null`이면 `''` |
  - `section-guide-link-ssr.test.ts`(신규): `items` 2개 → `mt-2`·`px-4`·`md:px-1`·`text-brand` 포함, `-mt-5`·`var(--color-` 없음, `관련 분석 · {title} →` 문구 두 개. `items: []`와 `undefined` → `''`.
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/dong-transaction-section.test.tsx tests/components/area-comparison.test.tsx tests/components/complex-info-section.test.tsx tests/components/maintenance-cost-section-ssr.test.ts tests/components/building-register-section-ssr.test.ts tests/components/section-guide-link-ssr.test.ts` → 새 `it` FAIL
- [ ] **Step 3: 구현** — Interfaces대로 고친다. 수치 계산 함수(`manwonPerSqm`·`won`·`signedPct`·`formatDong*`)와 문자열 조립은 건드리지 않는다.
- [ ] **Step 4: 통과 확인** — Step 2 명령 → PASS. `pnpm lint` → 0 errors
- [ ] **Step 5: 커밋**
  ```bash
  git add 'app/(public)/apt/[id]/_components/dong-transaction-section.tsx' 'app/(public)/apt/[id]/_components/area-comparison.tsx' 'app/(public)/apt/[id]/_components/complex-info-section.tsx' 'app/(public)/apt/[id]/_components/maintenance-cost-section.tsx' 'app/(public)/apt/[id]/_components/building-register-section.tsx' 'app/(public)/apt/[id]/_components/section-guide-link.tsx' tests/components/dong-transaction-section.test.tsx tests/components/area-comparison.test.tsx tests/components/complex-info-section.test.tsx tests/components/maintenance-cost-section-ssr.test.ts tests/components/building-register-section-ssr.test.ts tests/components/section-guide-link-ssr.test.ts
  git commit -m "feat(detail): B안 동네 거래·면적 비교·단지·관리비·건축물 섹션

  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
  ```

### Task 5: 아래 섹션 — 동일 조건·층별 프리미엄·특이사항·주변 단지 비교(세그먼트)·이 지역 청약·배정 초등학교

**Files:**
- Modify: `app/(public)/apt/[id]/_components/same-floor-observation.tsx`, `floor-premium.tsx`, `transaction-flags.tsx`
- Modify: `app/(public)/apt/[id]/_components/nearby-price-comparison.tsx`(마크업만. `tab` 상태·`formatNearby*` 불변)
- Modify: `app/(public)/apt/[id]/_components/nearby-subscriptions.tsx`
- Modify: `app/(public)/apt/[id]/_components/school-zone-section.tsx`
- Test: `tests/components/detail-lower-sections-ssr.test.ts`(신규), `tests/components/school-zone-section-ssr.test.ts`(`it` 추가)

**Interfaces:**
- Consumes: `DetailSection`, `SegmentedControl`, `Badge`
- titleId: `same-floor-h`, `floor-premium-h`, `data-notes-h`, `nearby-h`, `subscriptions-nearby-h`, `school-zone-h`
- 세 관찰 섹션: `DetailSection`으로 바꾸고 본문 문장은 `text-sm leading-relaxed text-ink md:text-[15px]`, 수치 `<b>`는 `tabular-nums`. 상승·하락 표기는 지금 클래스 그대로 두고 `var()`만 유틸리티로 바꾼다. 아래 설명 `mt-2 text-[13px] text-muted`. 세 섹션은 각각 독립 섹션으로 둔다(2열 묶음 없음).
- `NearbyPriceComparison`: `items.length === 0` 가드 뒤 `<DetailSection id={id} titleId="nearby-h" title="주변 단지 실거래가 비교" action={<SegmentedControl options={TABS} value={tab} onChange={setTab} ariaLabel="거래유형" />}>`. `baseline` 상자 → `<div className="mb-2">` + 캡션 `text-[13px] text-muted`(문장 그대로) + `<ul className="mt-1 flex flex-wrap gap-x-7 gap-y-1">` 항목 `<b className="text-[17px] font-bold text-ink tabular-nums md:text-lg">{n}평 {±%}</b> <span className="text-[13px] text-muted">…</span>`. 목록 `<ul>` 행 `border-t border-fill first:border-t-0`, 링크 `flex items-center justify-between gap-3 py-3`, 이름 `truncate text-[15px] font-bold text-ink`, 지역 13 muted tabular-nums, 가격 `text-sm font-semibold text-ink tabular-nums`(모바일 세로 분리 구조 유지, 라벨 13 muted)
- `NearbySubscriptions`: `caption={scopeLabel}`(배지 삭제, 글자 같음). 행 `border-t border-fill first:border-t-0`, 상태 `Badge`(톤·`whitespace-nowrap` 그대로, bg className 없음), 이름 `font-bold text-ink`, 메타 `text-[13px] text-muted tabular-nums`. "{sido} 청약 더보기 →" `mt-3 block text-right text-sm font-bold text-brand hover:underline`. 출처 그대로.
- `SchoolZoneSection`: caption `학구도 기준일 {v.baseDateLabel}`. 종류 배지 → `<Badge tone="brand" className="mr-1.5">`. `PrimaryCard`·`SchoolList`는 상자를 `rounded-card border border-fill`로, 학교명 `text-[17px] font-bold text-ink md:text-lg`, "학교 정보 →"·"→" `text-brand`, 안내 문단 13 muted.

- [ ] **Step 1: 실패하는 테스트 작성**
  - `detail-lower-sections-ssr.test.ts`(신규). 픽스처는 각 컴포넌트 props 타입에서 렌더에 필요한 필드만 채우고 `as never`로 넘긴다. 예: `SameFloorObservation`의 `pair`, `FloorPremiumView`/`TransactionFlagsView`의 `data`(기존 `lib/insights` 타입), `NearbyProperty[]` 2건(`{ id: '7', name: '자연앤자이2단지', region: '경기도 수원시 영통구', distKm: 0.24, … }`), 청약 `items` 1건 + `scopeLabel: '수원시'` + `sido: '경기'`.
    ```ts
    it.each([
      ['SameFloorObservation', SameFloorObservation, { id: 'same-floor', pair: PAIR }, 'same-floor-h'],
      ['FloorPremiumView', FloorPremiumView, { id: 'floor-premium', data: FP }, 'floor-premium-h'],
      ['TransactionFlagsView', TransactionFlagsView, { id: 'data-notes', data: FLAGS }, 'data-notes-h'],
    ])('%s: DetailSection, 토큰만', (_n, C, props, tid) => {
      const h = r(createElement(C as never, props));
      expect(h).toContain(`aria-labelledby="${tid}"`); expect(h).toContain('md:rounded-section'); expect(h).toContain('text-[13px]');
      expect(h).not.toContain('var(--color-'); expect(h).not.toContain('text-xs');
    });
    it.each([[SameFloorObservation, { pair: null }], [FloorPremiumView, { data: null }], [TransactionFlagsView, { data: null }], [NearbyPriceComparison, { items: [], slug: 'apt' }], [NearbySubscriptions, { items: [], scopeLabel: 'x', sido: '경기' }]])('데이터 없으면 빈 문자열 %#', (C, p) => {
      expect(r(createElement(C as never, p))).toBe('');
    });
    it('NearbyPriceComparison: 세그먼트 + 행 구분선, 링크·문구 그대로', () => {
      const h = r(createElement(NearbyPriceComparison, { id: 'nearby', items: NEAR, slug: 'apt' }));
      expect(h).toContain('aria-labelledby="nearby-h"'); expect(h).toMatch(/role="group" aria-label="거래유형"/);
      expect(h).toMatch(/aria-pressed="true"[^>]*>전체</); expect(h).toContain('href="/apt/7"');
      expect(h).toContain('border-t border-fill'); expect(h).not.toContain('shadow-sm'); expect(h).not.toContain('var(--color-');
    });
    it('NearbySubscriptions: 지역 라벨은 caption, 더보기 링크 문구 그대로', () => {
      const h = r(createElement(NearbySubscriptions, { id: 'subscriptions-nearby', items: SUBS, scopeLabel: '수원시', sido: '경기' }));
      expect(h).toMatch(/<h2 id="subscriptions-nearby-h"[^>]*>이 지역 청약<\/h2><p class="text-sm text-muted">수원시<\/p>/);
      expect(h).toContain('경기 청약 더보기 →'); expect(h).toContain('text-brand');
    });
    ```
  - `school-zone-section-ssr.test.ts`에 추가: 기존 단일 학교 픽스처 → `aria-labelledby="school-zone-h"`, caption `학구도 기준일`, `rounded-card border border-fill`, `text-brand`, `var(--color-` 없음. 여러 학교 픽스처 → `bg-brand-soft text-brand-strong`(종류 배지).
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/detail-lower-sections-ssr.test.ts tests/components/school-zone-section-ssr.test.ts` → 새 `it` FAIL
- [ ] **Step 3: 구현** — Interfaces대로 고친다. `Card` import는 지운다.
- [ ] **Step 4: 통과 확인** — Step 2 명령 → PASS. `pnpm lint` → 0 errors
- [ ] **Step 5: 커밋**
  ```bash
  git add 'app/(public)/apt/[id]/_components/same-floor-observation.tsx' 'app/(public)/apt/[id]/_components/floor-premium.tsx' 'app/(public)/apt/[id]/_components/transaction-flags.tsx' 'app/(public)/apt/[id]/_components/nearby-price-comparison.tsx' 'app/(public)/apt/[id]/_components/nearby-subscriptions.tsx' 'app/(public)/apt/[id]/_components/school-zone-section.tsx' tests/components/detail-lower-sections-ssr.test.ts tests/components/school-zone-section-ssr.test.ts
  git commit -m "feat(detail): B안 관찰·주변 단지 비교(SegmentedControl)·청약·학구도 섹션

  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
  ```

### Task 6: 공용 섹션 opt-in — 지하철·생활 인프라·관련 가이드·메인 출처 `variant="section"`, FAQ 블록

**Files:**
- Modify: `components/ui/nearby-subway.tsx`, `components/ui/nearby-infra.tsx`, `components/ui/main-source-block.tsx`
- Modify: `app/(public)/_components/related-guides.tsx`(`RelatedGuidesView`·`RelatedGuides`에 `variant` 전달)
- Modify: 페이지 3개(네 컴포넌트에 `variant="section"`, `<Faq … variant="block" />`)
- Test: `tests/components/detail-shared-variants-ssr.test.ts`(신규), `tests/components/related-guides-ssr.test.ts`(`it` 추가), `tests/components/detail-page-structure.test.ts`(`it` 추가)

**Interfaces:**
- Produces(모두 기본값 `'card'`. 기본 출력은 지금과 바이트 단위로 같다):
  ```ts
  export function NearbySubway({ data, variant }: { data: NearbySubwayResult; variant?: 'card' | 'section' })
  export function NearbyInfra({ categories, variant }: { categories: InfraCategory[]; variant?: 'card' | 'section' })
  export function MainSourceBlock({ id, className, variant }: MainSourceBlockProps & { variant?: 'card' | 'section' })
  export function RelatedGuidesView({ items, className, variant }: { …; variant?: 'card' | 'section' })
  export async function RelatedGuides({ pageKey, className, limit, variant }: { …; variant?: 'card' | 'section' })
  ```
- 구현 방식: 각 컴포넌트는 `variant === 'section'`일 때만 바깥 래퍼와 제목줄을 `DetailSection`으로 바꾼다. 안쪽 클래스는 아래에 적은 곳만 분기한다. 나머지 안쪽 마크업(행, 모달, 더보기, 노선 배지, 출처 캡션)은 두 variant가 공유한다.
  - `NearbySubway` section: `<DetailSection id="subway" titleId="subway-h" title="🚇 근처 지하철역" caption={fallback ? '가장 가까운 역' : '반경 800m · 가까운 순'}>`. 요약 칩 줄의 칩 클래스만 `rounded-chip bg-fill px-[11px] py-[5px] text-sm font-semibold text-ink-sub`(강조 span `text-brand`)로 분기한다.
  - `NearbyInfra` section: `<DetailSection id="poi" titleId="poi-h" title="주변 생활 인프라" caption="반경 500m~1km · 가까운 순">`. 요약 칩은 위와 같은 클래스이고, `InfraBlock` 상자 클래스만 `rounded-card border border-fill bg-surface p-3.5`로 분기한다(`variant`를 `InfraBlock`에 넘긴다). `Modal`은 래퍼 밖 형제로 그대로 둔다.
  - `RelatedGuidesView` section: `<DetailSection titleId="guides-h" title="관련 가이드" caption="실제 절차·개념을 정리한 안내 글" action={<Link href="/guide" className="text-sm font-bold text-brand hover:underline">전체 보기 →</Link>} bodyClassName="md:px-6 md:py-1">`. 항목은 `<Link className="flex items-center border-t border-fill py-3 first:border-t-0 hover:text-brand">` 안 `<h3 className="line-clamp-2 text-[15px] font-semibold leading-snug text-ink">`. 이 variant에서는 `className`을 쓰지 않는다.
  - `MainSourceBlock` section: 루트 `<section className="mt-2.5 flex items-start gap-3 border-y border-line bg-fill-subtle px-4 py-5 md:mt-9 md:rounded-section md:border md:p-5">`. "메인 데이터 출처" `text-[13px] font-bold text-muted`, "공공데이터" → `<Badge tone="brand">`, 제공기관 `text-[15px] font-bold text-ink`, 데이터셋 `text-sm text-ink-sub`, 링크 `text-sm font-semibold text-brand hover:underline`. 아이콘 칸은 `bg-surface`(이모지 유지). card 분기는 지금 JSX 그대로다.
- 페이지 3개: `<NearbySubway data={subway} variant="section" />`, `<NearbyInfra categories={infra} variant="section" />`, `<RelatedGuides pageKey=… variant="section" />`, `{xxxFaq && <Faq items={xxxFaq} variant="block" />}`, `<MainSourceBlock id="molit-rtms" variant="section" />`. 순서·조건은 그대로다.

- [ ] **Step 1: 실패하는 테스트 작성**
  - `detail-shared-variants-ssr.test.ts`(신규). 픽스처는 `SUBWAY = { stations: [{ id: 's1', name: '광교중앙(아주대)', lines: ['신분당선'], isTransfer: false, distanceMeters: 106 }], fallback: false }`와 `INFRA = [{ key: 'hospital', label: '병원', icon: '🏥', capped: true, radiusLabel: '반경 500m', items: [{ id: 'h1', name: '광교밴스의원', sub: '의원', distanceMeters: 177, href: '/medical/hospital/41117/1' }] }]`이다(필드는 `InfraCategory`·`NearbySubwayStation` 타입에 맞춘다).
    ```ts
    it.each([
      ['NearbySubway', () => createElement(NearbySubway, { data: SUBWAY, variant: 'section' }), 'subway', 'subway-h', '🚇 근처 지하철역'],
      ['NearbyInfra', () => createElement(NearbyInfra, { categories: INFRA, variant: 'section' }), 'poi', 'poi-h', '주변 생활 인프라'],
    ])('%s section: DetailSection·id 유지·fill 칩', (_n, el, id, tid, title) => {
      const h = r(el());
      expect(h).toMatch(new RegExp(`id="${id}"`)); expect(h).toContain(`<h2 id="${tid}"`); expect(h).toContain(title);
      for (const c of ['md:rounded-section', 'rounded-chip bg-fill']) expect(h).toContain(c);
    });
    it.each([
      ['NearbySubway', () => createElement(NearbySubway, { data: SUBWAY })],
      ['NearbyInfra', () => createElement(NearbyInfra, { categories: INFRA })],
      ['MainSourceBlock', () => createElement(MainSourceBlock, { id: 'molit-rtms' })],
    ])('%s 기본 variant는 지금 마크업(다른 템플릿 보호)', (_n, el) => {
      const h = r(el());
      expect(h).not.toContain('md:rounded-section'); expect(h).toContain('var(--color-');   // 기본 분기는 손대지 않음
    });
    it('MainSourceBlock section: fill-subtle 블록, 모바일 꽉 참, 문구 그대로', () => {
      const h = r(createElement(MainSourceBlock, { id: 'molit-rtms', variant: 'section' }));
      for (const c of ['bg-fill-subtle', 'border-y', 'md:rounded-section', 'md:mt-9', 'bg-brand-soft text-brand-strong']) expect(h).toContain(c);
      for (const s of ['메인 데이터 출처', '공공데이터', '국토교통부', '전체 출처 →']) expect(h).toContain(s);
      expect(h).not.toContain('var(--color-');
    });
    it('빈 데이터면 두 variant 모두 렌더하지 않음', () => {
      expect(r(createElement(NearbySubway, { data: { stations: [], fallback: false }, variant: 'section' }))).toBe('');
      expect(r(createElement(NearbyInfra, { categories: [], variant: 'section' }))).toBe('');
    });
    ```
  - `related-guides-ssr.test.ts`에 추가: `variant: 'section'` → `aria-labelledby="guides-h"`, `전체 보기 →`, `border-t border-fill`, `md:rounded-section`, `bg-[var(--color-soft)]` 없음. 빈 `items`면 `''`. 기존 기본 variant 단언(`bg-[var(--color-soft)]` 포함)은 그대로 통과해야 한다.
  - `detail-page-structure.test.ts`에 추가: 세 페이지 모두 `'<NearbySubway data={subway} variant="section" />'`, `'<NearbyInfra categories={infra} variant="section" />'`, `variant="block"`(Faq), `'<MainSourceBlock id="molit-rtms" variant="section" />'`, `/<RelatedGuides pageKey="\w+" variant="section" \/>/`를 포함한다.
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/detail-shared-variants-ssr.test.ts tests/components/related-guides-ssr.test.ts tests/components/detail-page-structure.test.ts` → 새 `it` FAIL
- [ ] **Step 3: 구현** — Interfaces대로 고친다. `components/ui`가 `components/ui/detail-section`을 import하는 것은 같은 계층이라 괜찮다. app 라우트 폴더를 import하지 않는다.
- [ ] **Step 4: 통과 확인** — Step 2 명령 + `pnpm exec dotenv -e .env.test -- vitest run tests/components` → 전부 PASS(T5~T7 상세가 쓰는 `amenity-detail-sidebar-ssr` 등 포함). `pnpm lint` → 0 errors
- [ ] **Step 5: 커밋**
  ```bash
  git add components/ui/nearby-subway.tsx components/ui/nearby-infra.tsx components/ui/main-source-block.tsx 'app/(public)/_components/related-guides.tsx' 'app/(public)/apt/[id]/page.tsx' 'app/(public)/officetel/[id]/page.tsx' 'app/(public)/villa/[id]/page.tsx' tests/components/detail-shared-variants-ssr.test.ts tests/components/related-guides-ssr.test.ts tests/components/detail-page-structure.test.ts
  git commit -m "feat(detail): 지하철·생활 인프라·관련 가이드·메인 출처 section variant, 상세 FAQ 블록

  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
  ```

### Task 7: 전체 검증(스펙 §6)

**Files:** 코드 변경은 없다. 실패하면 원인 태스크로 돌아가 고친다.

- [ ] **Step 1: 정적 검사** — `pnpm lint && pnpm typecheck` → 0 errors(미사용 `Card` import·`var()` 잔재 없음). `grep -rn "var(--color-" 'app/(public)/apt/[id]/_components' components/ui/insight-section.tsx components/ui/segmented-control.tsx components/ui/detail-section.tsx` → 0건(공용 4개 컴포넌트의 card 분기는 대상 밖)
- [ ] **Step 2: 유닛·통합** — `pnpm test` → 전부 PASS. briefing 병렬 집계 flake(기존부터 남아 있음)는 단독으로 다시 돌려 구분한다.
- [ ] **Step 3: 빌드** — `pnpm build` → 성공(ci.yml에 build가 없어 여기서만 잡힌다. 클라이언트 컴포넌트가 import하는 `DetailSection`·`SegmentedControl`에 서버 전용 import가 없는지가 여기서 드러난다)
- [ ] **Step 4: e2e** — `pnpm seed:e2e && pnpm test:e2e:local` → 전부 PASS. `apt-detail`(새 390 포함, `#chart` 전세 exact, 페이지 2, 사이드바 링크 `관리비`·`배정 초등학교`·`건축물 정보`, FAQ 링크), `officetel-villa-infra`(새 390 포함), `subway`(`🚇 근처 지하철역` 제목)를 특히 본다. 실패하면 셀렉터를 역할·텍스트 기준으로 고친다. 문구는 바꾸지 않는다.
- [ ] **Step 5: 실데이터 스크린샷** — 운영 DB 읽기 전용 터널로 로컬 dev를 띄운다(메모리 `feedback_readonly_tunnel_qa`의 절차. env 파일은 `.env.qa.local`, 시작 전 UPDATE가 25006으로 막히는지 확인). Playwright MCP로 **아파트 1곳**(관리비·학구도·청약·건축물·단지정보가 모두 있는 곳, 예: 시안의 자연앤힐스테이트)과 **오피스텔 1곳**, **빌라 1곳**을 1280·1024·768·390에서 전체 페이지로 찍는다. 시안 두 파일과 같은 폭으로 나란히 비교한다.
  - 확인 항목: (a) 390에서 `document.scrollingElement.scrollWidth === 390`. 세 곳 모두 재고, 월세 히어로 값·긴 단지명이 칸 안에서 줄바꿈되는지 본다. (b) 1024에서 본문 676px 안의 표(최근 실거래·동네 거래·전월세 비교·관리비 겨울·여름)가 잘리지 않고, 세그먼트가 제목줄 오른쪽에 들어가거나 깔끔하게 다음 줄로 내려간다. (c) 768에서 사이드바가 본문 아래 둥근 블록으로 오고, 섹션은 둥근 블록이다. (d) 1280×800에서 끝까지 스크롤할 때 사이드바가 `top-24`에 붙어 따라오고 아래가 잘리지 않는다. (e) 데이터가 없는 섹션은 흔적(빈 제목·빈 블록)이 없다. (f) 세그먼트 전환(실거래 표 매매 → 페이지 2, 그래프 전세, 주변 비교 월세)이 지금과 같게 동작하고, 대기 중 세그먼트가 비활성이다. (g) 병원 상세 하나(`/medical/hospital/…/[id]`)를 열어 지하철·인프라·관련 가이드·메인 출처가 기존 카드 모양 그대로인지 본다.
  - 키보드: 세그먼트를 Tab으로 하나씩 이동하고 Enter/Space로 바꾼다. 포커스 링(brand outline)이 보이고, 스크린리더 이름이 "거래유형 그룹, 매매 토글 버튼, 눌림"으로 읽히는지 접근성 트리에서 확인한다.
  - 끝나면 터널과 dev 서버를 끄고 `.env.qa.local`을 지운다.
- [ ] **Step 6: 대비** — Playwright `getComputedStyle`로 세그먼트 비선택 글자/트랙(`ink-sub`/`fill`), 히어로 라벨(`muted`/`surface`), 메인 출처 데이터셋·라벨(`ink-sub`/`fill-subtle`, `muted`/`fill-subtle`), 그래프 축 글자(`#646F7C`/흰), 비교 스트립 활성(`brand-strong`/`brand-soft`)의 실제 색을 읽는다. 대비를 계산해 4.5 이상인지 PR 본문에 적는다. §2.1 표에 있는 쌍은 표 값을 인용한다.
- [ ] **Step 7: 결과 보고** — 스크린샷(시안 대조 포함)과 위 체크 결과를 사용자에게 보고하고 승인을 기다린다. PR은 base `feat/design-b-list`로 연다. 머지는 곧 배포이므로 #385 머지·rebase와 사용자 승인 전에는 머지하지 않는다.

---

## 시안과 다른 문구(운영 유지) — 컨트롤러 결정용

| # | 위치 | 시안 | 운영(유지) |
|---|---|---|---|
| 1 | 최근 실거래 내역 건수 | `전체 1201건 · 정상 1199건 · 해제 2건` | `(전체 1201건 · 정상 1199건 · 해제 2건)`. 괄호까지 그대로 두고 h2 밖 캡션으로만 옮긴다 |
| 2 | 한눈에 보기 첫 문장 | 제목 옆 13px 캡션 | 블록 안 15px 본문(읽는 문장은 캡션으로 내리지 않음, §2.3) |
| 3 | 모바일 실거래 행 | `12-04 · 25평 · 9층` 한 줄 + 오른쪽 가격 | `2026-12-04`(계약일 전체) / `25평 · 9층` / 가격, 3줄 그대로 |
| 4 | 모바일 실거래 페이지 이동 | `1,201건 중 1–15 · 다음 페이지` 한 버튼 | `Pagination`(번호·이전·다음, `N건 중 a–b`) 그대로 |
| 5 | 가격 그래프 변동 수치 | `▲ 18.2%` 26px 주황 글자 | 기존 `sub-today`/`sub-start` 배지(PR1)와 `{n}평 12개월 변동` 라벨, `표본 N건 · 직전 12개월 평균 대비` 그대로 |
| 6 | 가격 그래프 모바일 통계 | `최고 / 최저`, `거래건수 · 최근 거래` 두 행 | `최고가`·`최저가`·`거래건수`·`최근 거래` 4칸(e2e가 각 라벨을 찾음) |
| 7 | 주변 단지 비교 | 하단 `5곳 더 보기` | 없음(지금처럼 전부 표시) |
| 8 | 이 지역 청약 | 머리 `경기 청약 더보기 ›` | 하단 `{sido} 청약 더보기 →` |
| 9 | 배정 초등학교 링크 | `학교 정보 ›` | `학교 정보 →` |
| 10 | 지하철 제목 | `근처 지하철역` | `🚇 근처 지하철역`(PR11에서 교체, e2e가 이 이름을 찾음) |
| 11 | 생활 인프라 | 카테고리 세그먼트 탭 + 한 목록 + `9곳 더보기` | 요약 칩 + 카테고리별 상자 2열 + `+N곳 더보기 →`(탭은 새 컨트롤이라 만들지 않음) |
| 12 | 관련 가이드 · FAQ 머리 링크 | `전체 보기 ›` | 관련 가이드 `전체 보기 →`(머리), FAQ는 하단 `자주 묻는 질문 전체 보기 →` |
| 13 | 관련 분석 링크 | 블록 안 `관련 분석 · … ›` | 블록 바로 아래 `관련 분석 · … →`(전월세 비교 링크만 원래처럼 블록 안) |
| 14 | 위치 섹션 머리 | 주소 캡션 + `주소 복사` 칩 | `AddressLine`(주소·대표 지번 배지·`주소 복사` 버튼)을 블록 안에 그대로 |
| 15 | 단지 정보·건축물(모바일) | 라벨/값 행 목록, 시공사 줄 | 타일 2열 그대로(필드·문구 같음) |

표현만 바뀌고 문구는 그대로인 항목: 히어로 "실거래가 상세"가 배지에서 eyebrow로 바뀐다. 이 지역 청약 지역 라벨은 배지에서 캡션으로, 동네 거래·학구도·관리비·지하철·인프라의 보조 문구는 제목 옆 캡션으로 옮긴다. 거래유형 글자는 deal 태그가 되고, 그래프 유형 칩·실거래·주변 비교 탭은 세그먼트가 된다.

시안에서 들여오지 않거나 바꿔 들여오는 비문구 결정(컨트롤러 확인 권장, 구현은 진행):
- **메인 데이터 출처 위치:** 시안 데스크톱은 사이드바 세 번째 블록이지만 본문 끝(지금 자리)을 유지한다. 근거는 세 가지다. (1) 스펙 §1 섹션 순서 불변, (2) 바로가기 11개 + 출처 블록이면 sticky 사이드바가 768~800px 높이 뷰포트를 넘어 아래가 잘린다, (3) 모바일 시안도 본문 끝이다. 옮기라고 하면 `aside`에 `hidden lg:block` 사본을 두지 않고, 본문 것을 `lg:hidden`으로 숨긴 뒤 사이드바에 한 벌을 더 그리는 방식(텍스트 중복 SSR)이 필요하다. 그래서 별도 결정이 필요하다.
- **히어로 메타 칩(역세권·중소형 중심·대단지):** 시안은 히어로에 두지만, 이 값은 한눈에 보기 데이터(`narrative.badges`)라서 그 블록 안에 둔다. 섹션 사이로 내용을 옮기지 않는다.
- **모바일 sticky 탭 내비·사이드바 활성 항목:** 새 컨트롤·스크롤 스파이라 넣지 않는다. 모바일은 지금처럼 본문 아래에 사이드바 블록(요약·바로가기)이 온다.
- **2열 배치(동일 조건 + 특이사항, 학교 + 지하철):** 한 열로 둔다. 사이에 층별 프리미엄과 관련 분석 링크가 있고, 한쪽이 null이면 반칸이 빈다.
- **크기 통일:** h1은 PR3 `PageHeader` 25/32(시안 27/34). 사이드바 280(지금 320). 섹션 간격 36(`DetailSection`, PR2 기본 48과 다름). 시안 IQR 막대 `#C9D7F6`·관리비 추이 `#DBE5FB`는 허용 hex `#C3D3F7` 하나로 통일한다.
- **🏢 히어로 타일 삭제:** 시안에 없는 aria-hidden 장식이라 PR11을 기다리지 않고 레이아웃과 함께 뺀다. 다른 이모지는 PR11 몫이다.
