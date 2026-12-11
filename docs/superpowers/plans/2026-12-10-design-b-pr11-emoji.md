# 디자인 B안 PR11 — 이모지 → 선형 아이콘·텍스트 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 공개 페이지 UI 크롬(app/, components/)에 남은 이모지를 없앤다. 시안이 아이콘을 그린 곳(시설 상세 히어로 메타의 주소·전화)과 이모지만 있던 자리(메인 출처 타일, 충전 상태)는 lucide 선형 아이콘이나 점으로 바꾼다. 글자 옆에 붙은 장식 이모지는 지운다. 남는 글자는 한 글자도 바꾸지 않는다.

**Architecture:** 대부분은 문자열에서 이모지 한 글자와 뒤 공백을 지우는 일이다. 시안(B-T5)은 히어로 메타를 15px 선형 아이콘(stroke 2, `#646f7c` = `text-muted`) + 글자로 그린다. 그래서 `facility-detail-layout.tsx`에 `MetaItem` 하나를 더해 7개 시설 히어로가 같이 쓴다. 시안의 섹션 제목·탭·타일 라벨·허브 행·핵심 요약 타일은 모두 아이콘이 없는 글자뿐이므로 이모지를 지운다. 이모지를 공급하던 코드 상수(`LIFE_ITEM_EMOJI`, `sourceCategoryIcon`/`CATEGORY_ICON`, `InfraCategory.icon`, `DealSummary`의 `icon`, `HUB_ITEMS.icon`, `STAT_ICON`)는 쓰는 곳이 사라지면 함께 지운다. 마지막에 app/·components/ 소스를 훑는 가드 테스트로 다시 들어오지 못하게 고정한다.

**Tech Stack:** Next.js 15 App Router, React 19, Tailwind v4 `@theme` 유틸리티, `cn`(clsx + tailwind-merge **v2**), lucide-react 0.460(렌더 결과 `<svg class="lucide lucide-map-pin …" aria-hidden="true">`), vitest `renderToStaticMarkup` SSR 테스트(node 환경, `globalThis.React` shim + `createElement`, testing-library 없음), Playwright e2e.

**Spec:** `docs/superpowers/specs/2026-12-08-design-system-b-rollout.md` §1(이모지: 선형 아이콘(lucide-react)·텍스트로 교체, 별도 PR / 제외: OG 이미지, 게시판), §5 PR11("36개 파일의 이모지를 lucide 아이콘·텍스트로"), §6 검증.

**시안(아이콘 기준):** `/private/tmp/claude-501/-Users-jiyeonjeong-project-imjang-on/81c23a34-d97f-409c-ba63-e6a7c718bf67/scratchpad/canvas/project/B-T5-Facility-Detail-Desktop.dc.html`(히어로 메타: `<svg width="15" height="15" stroke="#646f7c" stroke-width="2">` 핀·전화 + `gap:5px`), `B-Home-Desktop.dc.html`(브리핑 타일·허브 행 = 아이콘 없음), `B-Detail-Desktop.dc.html`(핵심 요약 타일·섹션 제목 = 아이콘 없음).

**Branch:** `feat/design-b-emoji`(origin/main `c4488ce`, PR1–PR10 머지 후). PR base는 `main`이다.

## Global Constraints

- 범위는 표현만이다(스펙 §1). **이모지 글리프(와 그 바로 뒤 공백) 말고는 문구를 바꾸지 않는다.** 섹션, 섹션 순서, 데이터 조회, 계산, 조건부 렌더, 앵커 id, `metadata`, JSON-LD, `revalidate`는 그대로다. 유일한 예외는 이모지만 있던 배지 하나다: 주차장 목록 카드의 `<Badge tone="orange">♿</Badge>`는 의미가 있으므로 같은 상세 히어로 배지 글자인 `장애인전용`으로 바꾼다.
- 대상: app/·components/의 공개 페이지 코드와, 그 화면에 이모지를 공급하는 코드 상수. **제외:** `app/admin/**`, `/board` 전용 코드(단 `/guide`도 쓰는 `board/[id]/_components/board-detail-cta.tsx`는 포함), `opengraph-image.tsx`, DB·생성 본문(가이드·게시글 마크다운) 안의 이모지, 주석, 렌더되지 않는 상수(`UrbanCategoryDef.emoji`·`AmenityCategoryDef.emoji`·`PARK_TYPE_EMOJI` — PR6 이후 화면에서 안 씀, 후속 정리 항목).
- 이모지가 아닌 글자 기호는 남긴다: `©`, `→`, `›`, `↗`(외부 링크 표시), `✕`(닫기 버튼), `↔`(주석), `·`.
- 결정 규칙: (1) 시안이 아이콘을 그린 곳(시설 상세 히어로 메타 `📍`·`📞`·`🌐`/`🔗`)은 lucide `MapPin`·`Phone`·`Globe`. (2) 이모지만으로 자리를 채우던 곳(메인 출처 36px 타일, 충전 상태)은 lucide 아이콘/색 점. (3) 글자 옆 장식 이모지(섹션 제목, 탭 라벨, 타일 라벨, 칩, 버튼, 체크박스 라벨, 배지, 모달 제목, 허브·요약·CTA 행 머리)는 지운다 — 시안의 같은 자리에 아이콘이 없다.
- 아이콘 규칙: lucide 컴포넌트만 쓴다(인라인 svg·이미지 금지). 모두 `aria-hidden`(lucide 기본값 `aria-hidden="true"`가 렌더되는지 테스트로 고정). 크기는 히어로 메타 15(시안), 그 밖 인라인 16, 메인 출처 타일 18. `strokeWidth`는 기본 2. 색은 `text-muted`(또는 `text-ink-sub`). **아이콘을 brand로 채우거나 brand 면 위에 올리지 않는다.** 아이콘에는 `shrink-0`을 붙여 긴 글자 옆에서 찌그러지지 않게 한다.
- 접근성: 아이콘이 의미를 혼자 지지 않는다 — 옆 글자가 같은 뜻을 이미 말한다(주소·전화번호·`홈페이지`·충전 상태 라벨). 색 점은 `aria-hidden` 장식이고 상태 글자(`statLabel`)가 그대로 남는다. 링크의 접근 이름은 바뀐 뒤 이모지가 빠진 글자다.
- **twMerge v2 함정:** `cn`은 커스텀 radius 이름(`rounded-card`·`rounded-section`)을 병합하지 못해 둘 다 남기고, 호출자가 `bg-*`를 넘기면 톤 있는 `Badge`의 bg를 지운다. 이 PR은 `Badge`에 `className`을 넘기지 않는다. 배지 색은 `tone`으로만 정한다(기존 tone 유지).
- 활성 표시는 검정 면을 쓰지 않는다. 이 PR은 활성 표시를 새로 만들지 않는다. 충전 상태 점 색은 `bg-deal-jeonse`(충전대기 `2`), `bg-brand`(충전중 `3`), `bg-danger`(통신이상 `1`·운영중지 `4`·점검중 `5`), 그 밖 `bg-muted`이다. 하드코딩 hex·`var(--color-*)` 표기를 새로 쓰지 않는다.
- 한글 본문 14px 이상 규칙과 기존 크기 클래스는 건드리지 않는다. 이모지만 지운 줄의 다른 클래스는 그대로 둔다(“Surgical”). 이모지를 감싸던 빈 `<span>`은 지운다.
- 390에서 `document.scrollingElement.scrollWidth === 390`이어야 한다. 히어로 메타는 아이콘 + 긴 주소가 한 줄에 들어가므로 글자 쪽이 `min-w-0 break-words`로 줄바꿈해야 한다.
- **테스트는 문자열을 고정한다.** 이모지를 단언하던 기존 테스트·e2e는 새 글자(이모지 뺀 같은 문구)와 새 아이콘(`lucide-map-pin` 등 클래스, `aria-hidden="true"`)을 단언하도록 고친다. 고친 단언에는 이모지가 **없음**도 함께 단언한다. 그 밖의 문구 단언은 수정하지 않는다. 깨지면 구현이 틀린 것이다. e2e 선택자는 role/text 기반을 유지한다.
- 이모지 공급 상수를 지우면 그 상수만 단언하던 테스트 케이스도 지운다(`tests/lib/life-menu.test.ts`의 `LIFE_ITEM_EMOJI` 케이스, `tests/lib/data-sources.test.ts`의 `sourceCategoryIcon` describe). 자기 변경으로 생긴 미사용 import·상수·필드는 지운다.
- 커밋은 태스크마다 한다. `git add`에는 파일 이름을 지정한다(`-A`/`.` 금지). 미추적 `.claude/agents/`, `.github/agents/`, `.github/hooks/`, `docs/adsense/audit-2026-10/`, `docs/superpowers/specs/2026-11-03-…`, 이 계획 파일이 섞이면 안 된다. 커밋 메시지 끝에 빈 줄을 두고 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`를 붙인다. main을 건드리지 않고 push하지 않는다.
- 유닛 실행 명령은 `pnpm exec dotenv -e .env.test -- vitest run <파일>`이다. 커밋 전에 `pnpm test:unit`, `pnpm lint`, `pnpm exec tsc --noEmit`을 돌린다. 이 PR은 아이콘 필드·상수를 지우므로 미사용 import가 남기 쉽고, typecheck는 이것을 잡지 못한다.

## Review Focus

1. **390 가로 넘침:** 히어로 메타에서 아이콘(15px, `shrink-0`) 옆 긴 도로명 주소가 줄바꿈하지 않으면 넘친다. Task 1 테스트가 `MetaItem`의 글자 span `min-w-0 break-words`와 아이콘 `shrink-0`을 고정하고, Task 5가 시설 상세 실데이터에서 `scrollWidth === 390`을 잰다.
2. **사라진 의미:** 이모지만 있던 곳에서 글자가 없어지면 정보가 사라진다 — 주차장 카드 `♿` 배지(→ `장애인전용`), 충전 상태(→ 점 + 기존 `statLabel`). Task 1·2·3 테스트가 각각 글자/라벨이 남는지 단언한다.
3. **문구 회귀:** 이모지를 지우다 뒤 공백만 남거나(`" 근처 지하철역"`), 공백까지 지우며 앞 글자를 붙이는 실수(`'24시간'`의 앞 `' · '` 결합)가 생기기 쉽다. 각 태스크 테스트가 바뀐 글자를 정확 일치(앞뒤 공백 포함)로 단언하고, e2e heading `name`은 exact로 맞춘다.
4. **재유입:** 다른 PR이나 나중 작업이 이모지를 다시 넣을 수 있다. Task 4 가드 테스트가 app/·components/(제외 경로 빼고)의 소스에서 이모지 문자를 찾으면 실패한다.
5. **공용 컴포넌트가 다른 템플릿으로 번짐:** `NearbySubway`·`NearbyApartments`·`NearbyInfra`·`MainSourceBlock`·`BoardDetailCta`는 여러 템플릿(실거래 상세·시설 상세·청약 상세·가이드)이 쓴다. 바뀌는 것은 이모지 글자와 출처 타일 아이콘뿐이어야 한다. Task 2·3 테스트가 `card`/`section` 두 variant와 `stack`/기본 variant를 모두 렌더해 이모지 부재와 나머지 문구를 단언한다.

---

## 이모지 목록 (스크립트 인벤토리, base `c4488ce`)

스크립트: `\p{Extended_Pictographic}` 정규식으로 app/·components/·lib/ 전체를 훑었다. 경로 앞부분 `app/(public)/`은 생략했다. "처리"의 지움 = 글리프와 뒤 공백 삭제.

| 파일 | 이모지 | 처리 | Task |
|---|---|---|---|
| `_components/facility-detail-layout.tsx` | — | `MetaItem` 추가 | 1 |
| `medical/hospital/…/hospital-hero.tsx` | 📍 📞 🌐 | `MetaItem` MapPin·Phone·Globe | 1 |
| `medical/hospital/…/hospital-tabs.tsx` | 🩺 🏥 🕐 탭 라벨 | 지움(`진료정보`·`시설·장비`·`운영·교통`) | 1 |
| `medical/pharmacy/…/pharmacy-hero.tsx` | 📍 📞 | MapPin·Phone | 1 |
| `childcare/…/childcare-hero.tsx` | 📍 📞 🔗 | MapPin·Phone·Globe | 1 |
| `school/…/school-hero.tsx` | 📍 📞 🔗 | MapPin·Phone·Globe | 1 |
| `urban/[category]/_components/urban-hero.tsx` | 📍 / 배지 `♿장애인전용` `⏰ 24시간` | MapPin / 배지 `장애인전용` `24시간` | 1 |
| `urban/charger/…/charger-hero.tsx` | 📍 | MapPin | 1 |
| `amenity/[category]/_components/amenity-hero.tsx`(비공개) | 📍 | MapPin | 1 |
| `components/ui/nearby-subway.tsx` | 🚇 제목 ×2, 칩 | 지움(`근처 지하철역`, `{n}개 역`) | 2 |
| `components/ui/nearby-apartments.tsx` | 🏠 제목 ×2 | 지움(`주변 아파트 실거래가`) | 2 |
| `components/ui/nearby-infra.tsx` + `lib/amenity/infra.ts` | 카테고리 `icon`(칩·블록 제목·모달 제목) | 지움, `InfraCategory.icon` 필드 삭제 | 2 |
| `components/ui/main-source-block.tsx` + `lib/data-sources.ts` | 카테고리 타일 이모지 | 컴포넌트 안 lucide 맵(18px muted), `sourceCategoryIcon`·`CATEGORY_ICON` 삭제 | 2 |
| `urban/charger/…/charger-status-table.tsx` | `STAT_ICON` 원 7종, 🔧, 제목 ⚡ | 색 점(`size-2 rounded-full`), 제목 지움(`충전기 현황`) | 2 |
| `apt/[id]/_components/deal-summary-section.tsx` | 📌 🔁 🏠 💬 | 지움, `ITEMS.icon` 삭제 | 2 |
| `_components/market-briefing.tsx` | 📈 제목, 🧾 🔥 📉 🚀 💡 타일, 📍 급증 행 | 지움 | 3 |
| `_components/home-news.tsx` | 📰 제목 | 지움(`임장ON 브리핑`) | 3 |
| `_components/type-hub.tsx` | 🏢 🏬 🏘️ | 지움, `HUB_ITEMS.icon`·빈 span 삭제 | 3 |
| `_components/soon-modal.tsx` | 🚧 모달 제목 | 지움 | 3 |
| `_components/life-menu.ts` + `guide/[slug]/_components/guide-cta.tsx` | `LIFE_ITEM_EMOJI` 12종 | 지움, 상수·`emoji` prop 삭제 | 3 |
| `board/[id]/_components/board-detail-cta.tsx`(가이드 공용) | 📊 🏠 💳 ×2 | 지움 | 3 |
| `jeonse-guarantee/…/jeonse-discovery-section.tsx` | 🧾 🔥 🚀 | 지움 | 3 |
| `list/_components/list-filter-panel.tsx` | 🚇 ×2 | 지움 | 3 |
| `urban/[category]/_components/urban-card.tsx` | `♿` 단독 배지, `24시간 ⏰` | `장애인전용`, `24시간` | 3 |
| `urban/[category]/_components/urban-filter-panel.tsx` | ♿ ⏰ 체크박스 라벨 | 지움 | 3 |
| `urban/[category]/_components/parking-extras.tsx` | `♿ 장애인전용 구획` | `장애인전용 구획` | 3 |
| `childcare/page.tsx`, `school/page.tsx` | `📍 지역별 … 찾기 →` | 지움 | 3 |
| (가드) `tests/lib/no-emoji-ui.test.ts` | — | 새 테스트 | 4 |

남김(이모지 아님/범위 밖): `footer.tsx` `©`, `main-source-block.tsx`·`jeonse-*` `↗`, `loan-explorer.tsx` 주석 `↔`, `list-filter-panel.tsx` `✕`, `app/admin/**`, `lib/urban|amenity/adapters/*` `emoji` 필드, `PARK_TYPE_EMOJI`, `lib/env.ts` 콘솔 `❌`.

---

### Task 1: 시설 상세 히어로 메타 아이콘(`MetaItem`) + 병원 탭 라벨 + 주차장 히어로 배지

**Files:**
- Modify: `app/(public)/_components/facility-detail-layout.tsx` (export `MetaItem`)
- Modify: `app/(public)/medical/hospital/[sigunguCode]/[id]/_components/hospital-hero.tsx`, `hospital-tabs.tsx`
- Modify: `app/(public)/medical/pharmacy/[sigunguCode]/[id]/_components/pharmacy-hero.tsx`
- Modify: `app/(public)/childcare/[sigunguCode]/[id]/_components/childcare-hero.tsx`
- Modify: `app/(public)/school/[sigunguCode]/[id]/_components/school-hero.tsx`
- Modify: `app/(public)/urban/[category]/_components/urban-hero.tsx`
- Modify: `app/(public)/urban/charger/[id]/_components/charger-hero.tsx`
- Modify: `app/(public)/amenity/[category]/_components/amenity-hero.tsx`
- Test: `tests/components/facility-detail-shell-ssr.test.ts`, `facility-detail-hospital-ssr.test.ts`, `facility-detail-pharmacy-ssr.test.ts`, `facility-detail-childcare-school-ssr.test.ts`, `facility-detail-urban-ssr.test.ts` (+ amenity 히어로를 렌더하는 기존 테스트가 있으면 그 파일)

**Interfaces:**
- Produces: `export function MetaItem({ icon: Icon, children }: { icon: LucideIcon; children: React.ReactNode }): JSX.Element` in `facility-detail-layout.tsx`. 렌더: `<span className="inline-flex min-w-0 items-start gap-[5px]"><Icon aria-hidden size={15} className="mt-[3px] shrink-0 text-muted" /><span className="min-w-0 break-words">{children}</span></span>`. `FacilityDetailHero`의 `meta: React.ReactNode[]`와 그 바깥 `<span className="min-w-0 break-words">`는 바꾸지 않는다(기존 셸 테스트가 문자열 메타로 고정).
- 링크 메타는 `<a …className="font-semibold text-brand hover:underline">`를 `MetaItem`의 children으로 넣지 말고 반대로 감싼다: `<a key=… href=… className="font-semibold text-brand hover:underline"><MetaItem icon={Phone}>{tel}</MetaItem></a>`. 아이콘 색은 `text-muted`로 남는다(brand로 채우지 않음).

- [ ] **Step 1: 실패 테스트 작성** — `facility-detail-shell-ssr.test.ts`에 `MetaItem` 케이스 추가: `renderToStaticMarkup(createElement(MetaItem, { icon: MapPin }, '서울특별시 중랑구 동일로 643'))`가 `class="lucide lucide-map-pin`과 `aria-hidden="true"`와 `shrink-0 text-muted`와 `width="15"`를 포함하고 `<span class="min-w-0 break-words">서울특별시 중랑구 동일로 643</span>`을 포함한다. 히어로별 테스트의 기존 이모지 단언을 바꾼다:
  - 병원: `'📍 서울특별시 중랑구 동일로 643'` → `lucide-map-pin`과 `>서울특별시 중랑구 동일로 643<` 포함; `'🌐 홈페이지'` → `lucide-globe`와 `>홈페이지<`; `href="tel:02-1644-0710"[^>]*text-brand` 유지 + `lucide-phone`. 탭: `['진료정보', '시설·장비', '운영·교통']` 각각 버튼 글자가 정확히 그 문구(`>진료정보<`)이고 출력에 `🩺`·`🏥`·`🕐`·`📍`·`📞`·`🌐`가 없다.
  - 약국·어린이집·학교·충전소·주차장·공원: 주소 메타가 `lucide-map-pin` + 주소 글자, 전화가 있으면 `lucide-phone`, 홈페이지가 있으면 `lucide-globe` + `>홈페이지<`. 출력에 `📍`·`📞`·`🔗`이 없다.
  - 주차장 히어로 배지: `'⏰ 24시간'` → `>24시간<`, `'♿장애인전용'` → `>장애인전용<`, 출력에 `⏰`·`♿` 없음.
- [ ] **Step 2: RED 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/facility-detail-shell-ssr.test.ts tests/components/facility-detail-hospital-ssr.test.ts tests/components/facility-detail-pharmacy-ssr.test.ts tests/components/facility-detail-childcare-school-ssr.test.ts tests/components/facility-detail-urban-ssr.test.ts` → 새 단언 FAIL(`MetaItem` 없음, 이모지 존재).
- [ ] **Step 3: 구현** — `MetaItem`을 추가하고 7개 히어로의 메타를 `MetaItem`으로 바꾼다(📍→`MapPin`, 📞→`Phone`, 🌐/🔗→`Globe`). 병원 탭 라벨에서 이모지를 지운다. 주차장 히어로 배지 두 개의 글리프를 지운다. 문자열 메타였던 전화(어린이집·학교)는 링크가 아니었으므로 링크로 만들지 않는다.
- [ ] **Step 4: GREEN 확인** — Step 2 명령 PASS, 이어서 `pnpm test:unit`·`pnpm lint`·`pnpm exec tsc --noEmit` PASS.
- [ ] **Step 5: 커밋** — 위 파일 이름만 add. 메시지 `feat(icons): 시설 상세 히어로 메타를 lucide 아이콘으로, 탭·배지 이모지 제거`.

### Task 2: 공용 상세 섹션 — 지하철·주변 아파트·생활 인프라·메인 출처·충전 상태·핵심 요약

**Files:**
- Modify: `components/ui/nearby-subway.tsx`, `components/ui/nearby-apartments.tsx`, `components/ui/nearby-infra.tsx`, `components/ui/main-source-block.tsx`
- Modify: `lib/amenity/infra.ts` (`InfraCategory.icon` 필드와 10개 값 삭제), `lib/data-sources.ts` (`CATEGORY_ICON`·`sourceCategoryIcon` 삭제)
- Modify: `app/(public)/urban/charger/[id]/_components/charger-status-table.tsx`, `app/(public)/apt/[id]/_components/deal-summary-section.tsx`
- Test: `tests/components/detail-shared-variants-ssr.test.ts`, `tests/components/facility-detail-shell-ssr.test.ts`(🏠 단언), `tests/components/facility-detail-urban-ssr.test.ts`(⚡ 제목), `tests/components/charger-status-ssr.test.ts`, `tests/lib/data-sources.test.ts`, 핵심 요약을 렌더하는 기존 테스트(`grep -l DealSummarySection tests`)
- Test: `tests/e2e/subway.spec.ts`

**Interfaces:**
- Consumes: 없음(Task 1과 독립).
- Produces: `InfraCategory`에 `icon`이 없다. `lib/data-sources.ts`는 `sourceCategoryIcon`을 export하지 않는다. `main-source-block.tsx` 안 `const CATEGORY_ICON: Record<DataSourceCategory, LucideIcon> = { '부동산 거래': Landmark, 청약: ClipboardList, 의료: Hospital, '교육·보육': School, 생활편의: Store, 교통: TrainFront, 주거금융: Wallet, 공통: FolderOpen }`(모든 카테고리 키 필수 — `Record`로 타입이 강제).

- [ ] **Step 1: 실패 테스트 작성**
  - `NearbySubway`(card·section 둘 다): h2 글자가 정확히 `근처 지하철역`(`>근처 지하철역<`), 칩이 `{n}개 역`으로 시작(`>3개 역 <` 형태, 기존 fixture 개수 사용), 출력에 `🚇` 없음. `detail-shared-variants-ssr.test.ts`의 기대 제목 `'🚇 근처 지하철역'` → `'근처 지하철역'`.
  - `NearbyApartments`(card·section): `>주변 아파트 실거래가` 포함, `🏠` 없음(셸 테스트 78행 단언 교체).
  - `NearbyInfra`: fixture에서 `icon` 필드를 지운다. 칩·블록 제목에 카테고리 라벨(`병원`)이 남고 출력에 이모지가 없다.
  - `MainSourceBlock`(card·section): `lucide-` 클래스 svg가 `aria-hidden="true"`로 1개 있고 `width="18"`이며 `text-muted`, 이모지 없음. `molit-rtms`(부동산 거래)이면 `lucide-landmark`.
  - `tests/lib/data-sources.test.ts`: `sourceCategoryIcon` import와 describe를 지운다.
  - `ChargerStatusTable`: 제목 `>충전기 현황<`, `⚡` 없음(urban 테스트 126행 교체). SSR은 클릭 전 상태만 그리므로, 같은 파일에서 `export function statDotClass(stat: string): string`을 내보내 단언한다: `statDotClass('2') === 'bg-deal-jeonse'`, `'3' → 'bg-brand'`, `'1'|'4'|'5' → 'bg-danger'`, `'0'|'9'|'x' → 'bg-muted'`. 파일 소스에 `⚪`·`🔴`·`🟢`·`🔵`·`🟡`·`🔧`·`🟣`가 없다(`readFileSync`).
  - `DealSummarySection`: `최근 매매가`·`거래 분위기`·`전세 흐름`·`월세 현황`이 남고 `📌`·`🔁`·`🏠`·`💬`가 없다.
  - e2e `tests/e2e/subway.spec.ts`: `getByRole('heading', { name: '근처 지하철역', exact: true })`.
- [ ] **Step 2: RED 확인** — 위 유닛 파일들을 vitest로 실행 → 새 단언 FAIL.
- [ ] **Step 3: 구현** — 제목·칩·모달 제목·블록 제목의 이모지와 빈 `<span>`을 지운다. `InfraCategory.icon`과 값, `CATEGORY_ICON`/`sourceCategoryIcon`을 지운다. 메인 출처 타일 두 variant 모두 기존 36px 타일 span 안에 `<Icon aria-hidden size={18} className="text-muted" />`를 넣는다(타일의 `text-lg`는 지운다). 충전 상태는 `<span className="inline-flex items-center gap-1.5"><span aria-hidden className={cn('size-2 shrink-0 rounded-full', statDotClass(r.stat))} />{r.statLabel}</span>`. 핵심 요약 `ITEMS`의 `icon`과 그 span을 지운다.
- [ ] **Step 4: GREEN 확인** — 유닛 PASS, `pnpm test:unit`·`pnpm lint`·`pnpm exec tsc --noEmit` PASS. e2e는 Task 5에서 한 번에 돈다.
- [ ] **Step 5: 커밋** — 파일 이름만 add. `feat(icons): 공용 상세 섹션 이모지 제거, 출처 타일은 lucide·충전 상태는 색 점`.

### Task 3: 홈·허브·목록·가이드 CTA·필터의 이모지

**Files:**
- Modify: `app/(public)/_components/market-briefing.tsx`, `home-news.tsx`, `type-hub.tsx`, `soon-modal.tsx`, `life-menu.ts`
- Modify: `app/(public)/guide/[slug]/_components/guide-cta.tsx`, `app/(public)/board/[id]/_components/board-detail-cta.tsx`
- Modify: `app/(public)/jeonse-guarantee/[grntDvcd]/_components/jeonse-discovery-section.tsx`
- Modify: `app/(public)/list/_components/list-filter-panel.tsx`
- Modify: `app/(public)/urban/[category]/_components/urban-card.tsx`, `urban-filter-panel.tsx`, `parking-extras.tsx`
- Modify: `app/(public)/childcare/page.tsx`, `app/(public)/school/page.tsx`
- Test: `tests/components/home-hubs-briefing-ssr.test.ts`(📈 단언), `tests/components/board-detail-cta-ssr.test.ts`(💳), `tests/components/facility-filter-ssr.test.ts`(⏰ ♿), `tests/components/facility-rows-ssr.test.ts`(`24시간 ⏰`, `♿` 배지), `tests/components/facility-detail-urban-ssr.test.ts`(parking-extras를 렌더하면), `tests/lib/life-menu.test.ts`, 가이드 CTA·전세 발견 섹션·홈 뉴스·허브 행을 렌더하는 기존 테스트(`grep -l` 로 찾음, 없으면 `home-hubs-briefing-ssr.test.ts`에 추가)
- Test: `tests/e2e/urban-parking-detail.spec.ts`

**Interfaces:**
- Consumes: 없음.
- Produces: `life-menu.ts`는 `LIFE_ITEM_EMOJI`를 export하지 않는다. `guide-cta.tsx`의 `LinkRows` links 타입은 `{ href: string; label: string }[]`.

- [ ] **Step 1: 실패 테스트 작성**
  - 브리핑: 제목 `>오늘의 부동산 한입 브리핑<`, 타일 라벨 `>오늘 등록된 실거래<`·`>최고가 거래<`·`>최저가 거래<`·`>가장 많이 거래된 지역<`·`>최다 거래 평형<`, 급증 행 링크가 지역 라벨로 시작; `📈`·`🧾`·`🔥`·`📉`·`🚀`·`💡`·`📍` 없음(`home-hubs-briefing-ssr.test.ts` 52행 `toContain('📈')` 교체).
  - 홈 뉴스: `>임장ON 브리핑<`, `📰` 없음. 허브: 세 행 라벨이 남고 `🏢`·`🏬`·`🏘️` 없음. 준비중 모달: 제목 `{topic} 정보는 곧 만나요`, `🚧` 없음(모달이 SSR에서 닫혀 있으면 `readFileSync` 소스에 `🚧` 없음으로 단언).
  - 가이드 CTA(MEDICAL·SCHOOL): 행 라벨 `병원·의원`·`약국` 등이 남고 이모지가 없다. `life-menu.test.ts`의 `LIFE_ITEM_EMOJI` 케이스를 지운다.
  - `BoardDetailCta`(기본·`stack`): `>오늘의 실거래가<`, `>가장 가까운 청약<`, `금융정보도 둘러보세요`(교체), `📊`·`🏠`·`💳` 없음.
  - 전세 발견 섹션: 타일 라벨 세 개가 이모지 없이 남는다.
  - 목록 필터: 소스(`readFileSync`)에 `🚇` 없음 + 선택된 역 렌더가 가능하면 `>강남 <` 형태 글자.
  - 주차장: 카드 배지 `>장애인전용<`(tone orange 클래스 유지: `bg-deal-monthly-bg text-deal-monthly[^"]*">장애인전용<`), 카드 sub가 `24시간`으로 끝나고 `⏰` 없음(`facility-rows-ssr.test.ts` 53·69행 교체), 필터 라벨 `24시간 운영 (평일 기준)`·`장애인전용 구획 있음`(`facility-filter-ssr.test.ts` 51행 교체), 부대정보 배지 `>장애인전용 구획<`.
  - 어린이집·학교 목록: 소스에 `📍 지역별` 없음, `지역별 어린이집 찾기 →`·`지역별 학교 찾기 →` 유지.
  - e2e `tests/e2e/urban-parking-detail.spec.ts`: `getByText('장애인전용 구획', { exact: true })`.
- [ ] **Step 2: RED 확인** — 위 유닛 파일 vitest → 새 단언 FAIL.
- [ ] **Step 3: 구현** — 글리프와 뒤 공백을 지운다. `24시간 ⏰`는 `'24시간'`(앞 공백 포함 삭제). `type-hub`의 `icon` 필드와 `<span className="text-xl" aria-hidden>` 삭제. `LIFE_ITEM_EMOJI` 상수와 주석, `guide-cta`의 `emoji` prop·import 삭제.
- [ ] **Step 4: GREEN 확인** — 유닛 PASS, `pnpm test:unit`·`pnpm lint`·`pnpm exec tsc --noEmit` PASS.
- [ ] **Step 5: 커밋** — 파일 이름만 add. `feat(icons): 홈·목록·가이드 CTA·필터의 장식 이모지 제거`.

### Task 4: 재유입 가드 테스트

**Files:**
- Create: `tests/lib/no-emoji-ui.test.ts`

**Interfaces:**
- Consumes: Task 1–3이 끝난 소스.

- [ ] **Step 1: 테스트 작성** — `app/`·`components/` 아래 `.ts`/`.tsx`를 재귀로 읽는다(`node:fs`). 제외: 경로에 `app/admin/` 포함, `app/(public)/board/` 중 `board/[id]/_components/board-detail-cta.tsx`가 아닌 파일, 파일명 `opengraph-image.tsx`, `node_modules`·`.next`·`.omc`. 각 줄에서 `//`·`*`·`/*`로 시작하는 주석 줄은 건너뛴다. 정규식 `/\p{Extended_Pictographic}/u`로 찾되 허용 문자 `©`·`®`·`™`·`↔`·`↗`를 먼저 지운다. 걸린 `파일:줄: 글자` 목록이 `[]`와 같아야 한다(`expect(hits).toEqual([])` — 실패 메시지에 위치가 보이게). 같은 파일에 sanity 케이스 하나: 탐지 함수에 `'🚇 근처'`를 넣으면 걸리고 `'원본 ↗'`·`'© 2026'`은 안 걸린다.
- [ ] **Step 2: 실행** — `pnpm exec dotenv -e .env.test -- vitest run tests/lib/no-emoji-ui.test.ts` → PASS(Task 1–3 이후). 가드가 실제로 잡는지: 임시로 아무 파일에 `🚇`를 넣고 FAIL을 본 뒤 되돌린다(RED 증거를 리포트에 남김, 그 변경은 커밋하지 않음).
- [ ] **Step 3: 게이트** — `pnpm test:unit`·`pnpm lint`·`pnpm exec tsc --noEmit` PASS.
- [ ] **Step 4: 커밋** — `test(icons): app·components 이모지 재유입 가드`.

### Task 5: 전체 검증(스펙 §6)

- [ ] **Step 1: 게이트** — `pnpm test:unit`, `pnpm test:integration`(로컬 docker 5433, `.env.test`), `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build` 모두 PASS. 숫자 기록.
- [ ] **Step 2: e2e** — `pnpm seed:e2e && pnpm test:e2e:local` PASS(특히 `subway.spec.ts`, `urban-parking-detail.spec.ts`). 숫자 기록.
- [ ] **Step 3: 실데이터 QA** — 운영 DB 읽기 전용 터널(로컬 5434) + `.env.qa.local` + `next dev -p 3000`. 쓰기 거부 확인. 홈, `/list`, 아파트 상세 1, 병원 목록 + 상세 1, 어린이집 상세 1, 학교 상세 1, 청약(목록 + 상세 1), 금융(`/finance` + 상세 1), 가이드 상세 1(의료 카테고리 CTA가 보이는 글), `/faq`를 1280·390에서 연다. 각 화면에서 (a) `document.body.innerText`의 `\p{Extended_Pictographic}`(허용 `©↗↔` 제외) 목록 — 가이드·게시글 본문(`article`/마크다운 영역), 공고명·시설명 같은 DB 값 줄은 출처로 분류해 제외, UI 크롬 0개여야 함; (b) 390 `document.scrollingElement.scrollWidth === 390`; (c) 시설 상세 히어로 메타 아이콘이 `text-muted` 색(계산값 `rgb(100, 111, 124)`)인지. 스크린샷을 `.playwright-mcp/`에 남긴다. 정리: 터널·dev 서버 종료, `.env.qa.local` 삭제.
- [ ] **Step 4: 리포트** — 게이트 숫자, 화면별 이모지 개수(크롬/데이터), scrollWidth 표.
