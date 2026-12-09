# 디자인 B안 PR6 — 시설 상세(T5) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 시설 상세 7개 라우트를 B안 T5 시안(늘찬병원 상세)의 레이아웃으로 바꾼다. 히어로는 빵부스러기가 들어간 전폭 흰 `PageHeader` 띠가 된다. 병원은 여기에 핵심 수치 5칸이 붙는다. 본문은 "블록 밖 제목줄 + 흰 블록" `DetailSection`이 된다(모바일은 좌우 꽉 찬 띠). 병원 탭 3개는 `SegmentedControl`로 바뀌고, 사이드바는 280px 흰 블록이 된다. 문구, 섹션과 섹션 순서, 데이터 조회, 계산, 조건부 렌더, 앵커 id, JSON-LD, `metadata`/`revalidate`/redirect/notFound는 그대로 둔다.

**Architecture:** 7개 상세 페이지는 지금 같은 셸을 각자 복사해 쓴다(인라인 빵부스러기 → 흰 카드 히어로 → `lg:grid-cols-[minmax(0,1fr)_320px]` → `Card`+`h2` 섹션 → 사이드바 `Card`). 그래서 셸·히어로·사이드바를 `app/(public)/_components/facility-detail-layout.tsx` 한 벌로 모은다. 블록 안 반복 모양(정보 행, 타일, 범위 막대, 주의 목록)은 `facility-detail-ui.ts`의 클래스 상수로 모은다. 레이아웃 값은 PR4 실거래 상세 셸과 같다. 시설별 히어로·사이드바 컴포넌트는 이 셸에 자기 데이터를 넘기는 얇은 래퍼가 된다. 공용 섹션은 PR4의 opt-in `variant="section"`(지하철·생활 인프라·관련 가이드·메인 출처)과 PR3의 `Faq variant="block"`을 켠다. T6 청약 상세도 쓰는 `NearbyApartments`에는 같은 방식으로 `variant="section"`을 더한다(기본 출력은 base에서 만든 스냅샷으로 고정). 시설 전용 컴포넌트는 T5 라우트에서만 쓰므로 직접 바꾼다.

**Tech Stack:** Next.js 15 App Router, React 19, Tailwind v4 `@theme` 유틸리티, `cn`(clsx + tailwind-merge **v2**), vitest `renderToStaticMarkup` SSR 테스트(node 환경, `globalThis.React` shim + `createElement`, testing-library 없음, 페이지 구조는 `readFileSync`로 소스 검사), Playwright e2e.

**Spec:** `docs/superpowers/specs/2026-12-08-design-system-b-rollout.md` (§1 범위, §2 토큰, §3 `PageHeader` 핵심 수치·`Section`·`Block`/`Row`·`SegmentedControl`·`Badge`, §4 T5 행, §5 PR5–PR10, §6 검증, §9 "같은 템플릿의 다른 라우트는 대표 화면 구조를 따른다")

**시안(레이아웃 기준):** `/private/tmp/claude-501/-Users-jiyeonjeong-project-imjang-on/81c23a34-d97f-409c-ba63-e6a7c718bf67/scratchpad/canvas/project/B-T5-Facility-Detail-Desktop.dc.html`(1280)과 `B-T5-Facility-Detail-Mobile.dc.html`(390)이다. 둘 다 늘찬병원 상세다. 구현자는 태스크마다 해당 마크업을 열어 간격과 크기를 맞춘다. 시안 캡션색 `#6b7684`·`#646f7c`는 `text-muted`(#646F7C)로 쓴다. **시안 문구가 운영과 다르면 운영 문구를 유지한다.** 차이는 문서 끝 표에 있다. 약국·어린이집·학교·주차장·공원·충전소·상권 상세는 시안이 없으므로 같은 구조를 따른다.

**Branch:** 최신 스택 머리(`feat/design-b-facility-list`, PR5) 위에 `feat/design-b-facility-detail`을 만든다. PR base는 `feat/design-b-facility-list`이고, 앞 PR이 머지되면 main으로 rebase한다.

## Global Constraints

- 범위는 레이아웃과 표현만이다(스펙 §1). 문구, 섹션, **섹션 순서**, 데이터 조회, 계산식, 조건부 렌더(`if (!r) return null`, `{coord && …}`), 앵커 id(`info`·`facility`·`care-env`·`age-breakdown`·`wait-list`·`staff`·`nearby-childcare`·`same-dept`·`hours`·`neighborhood`·`fee`·`fee-compare`·`extras`·`catchment`·`facilities`·`status`·`guide`·`market-overview`·`market-products`·`map`·`apt`·`subway`·`poi`), JSON-LD, `metadata`, `revalidate`, `generateStaticParams`, `permanentRedirect`, `notFound`는 바꾸지 않는다. 기존 테스트의 **문구** 단언은 수정하지 않는다. 깨지면 구현이 틀린 것이다. 예외는 Task 3의 클래스 단언 1건(같은 색의 새 이름으로 교체)뿐이다.
- 새 컨트롤을 만들지 않는다. `SegmentedControl`은 지금 전환이 있는 병원 탭 한 곳에만 쓴다. 시안의 생활 인프라 카테고리 세그먼트, "N곳 더 보기", 주변 아파트 매매/전세 태그, 진료시간 범위 막대, 요일 표, FAQ "전체 보기"는 넣지 않는다.
- **e2e가 기대는 구조와 문구를 지킨다:** h2 이름 `'학교 정보'`·`'공원 기본정보'`·`'공원 시설'`·`'운영시간'`·`'요금'`(exact)·`'부대정보'`·`'위치'`·`/근처 어린이집/`, h1 `/24시간 유료주차장/`·`/E2E 천사어린이집/`, 히어로 문구 `'면적 58,462 ㎡ · 축구장 약 8개 크기 · 2016년 지정'`(exact)·`/개교 \d+년/`·`'일반고'`(exact), 표 행 `/합계/`, `'원장'`, `'♿ 장애인전용 구획'`, `'30분 500원'`이 그대로 보여야 한다. 공용 `#subway` 안 `'🚇 근처 지하철역'`도 유지한다.
- 색은 PR1 유틸리티만 쓴다(`bg`·`surface`·`fill`·`fill-subtle`·`line`·`ink`·`ink-sub`·`muted`·`brand`·`brand-strong`·`brand-soft`·`danger`·`deal-*`). 수정하는 줄에서는 `var(--color-*)` 표기와 `bg-white`·`rounded-xl`·`rounded-2xl`·`rounded-lg`·`text-green-600`·`text-red-500`·`font-mono`를 유틸리티로 바꾼다(`font-mono` → `tabular-nums`). 하드코딩 hex는 쓰지 않는다. 테스트가 `var()`를 걷어낼 필요가 없게, 바꾼 컴포넌트와 페이지의 렌더 결과에는 `var(--color-`가 없어야 한다.
- **twMerge v2 함정:** `cn`은 커스텀 radius 이름(`rounded-card`·`rounded-section`)을 병합하지 못해 둘 다 남긴다. 또 호출자가 `bg-*`를 넘기면 톤이 있는 `Badge`의 bg가 지워진다. 그래서 `Badge`에는 `className`으로 bg나 radius를 넘기지 않는다(여백·정렬만). 색은 `tone`으로만 고른다. 기존 `blue`/`green`/`gray`/`orange` 톤은 PR1에서 B 색으로 매핑돼 있으니 그대로 둔다.
- 활성 표시는 검정 면을 쓰지 않는다. 세그먼트 선택 = 흰 면 + `text-ink` + 1px 선(PR4 `SegmentedControl` 그대로)이다. 약국 "오늘" 배지는 `brand` 톤(`bg-brand-soft text-brand-strong`)이다. 표면(블록·타일·사이드바)에는 그림자 없이 1px `border-line`(바깥)이나 `border-fill`(블록 안 구분선·타일 테두리)을 쓴다.
- radius: 섹션 블록·사이드바 블록 `md:rounded-section`(20), 타일 `rounded-card`(14), 버튼 `rounded-field`(10), 바로가기 링크 `rounded-chip`(8), 태그 `rounded-tag`(6). 점·막대 끝은 `rounded-full`/`rounded`을 유지한다.
- 레이아웃은 PR4 상세 셸과 같다. 히어로는 전폭이다. 그 아래 `max-w-[1180px] pb-16 md:px-6 md:pt-7`가 있고, **lg(1024)부터** `grid-cols-[minmax(0,1fr)_280px] gap-5`이다. `items-start`는 넣지 않는다(sticky가 grid stretch에 기대기 때문). 768~1023은 사이드바가 본문 아래로 가는 한 열이고, 섹션은 데스크톱 모양(둥근 블록)이다. md 미만은 섹션이 꽉 찬 띠(`border-y`, `px-4 py-5`, 띠 사이 10px)다. 블록 밖 글자(본문 사이 `SourceCaption`)는 `px-4 md:px-1`로 들인다.
- 한글 본문은 14px 이상이다. 13px(`text-[13px]`)은 캡션·라벨·메타·출처에만 쓴다. 수정하는 줄의 `text-xs`(12) 캡션·출처·보조 줄은 13px로 올린다. 12px은 `Badge`/태그에만 남긴다. 주의 문구 목록("진료시간은 공개된…", "정원과 현원…")은 읽는 문장이므로 14px(`text-sm`)을 유지한다. 기존 테스트가 이 `text-sm`을 단언한다.
- 숫자 값과 건수에는 `tabular-nums`를 붙인다. 긴 글자는 `min-w-0` + `break-words`로 감싼다. 정보 행 값의 `truncate`는 풀어서 줄바꿈한다. 390에서 `document.scrollingElement.scrollWidth === 390`이어야 한다.
- PR1에서 고친 차트 표현은 유지한다. 범위 막대의 중앙값 눈금은 `bg-ink`이고, 현재 값 막대·점은 `bg-brand`, 비교 막대는 `bg-muted`, 트랙은 `bg-line`이다.
- 이모지 교체는 PR11 몫이다. `📍`·`📞`·`🌐`·`🔗` 메타, 탭 라벨 `🩺`·`🏥`·`🕐`, `⚡ 충전기 현황`, `🏠 주변 아파트 실거래가`, `♿`·`⏰` 배지, 충전 상태 아이콘은 남긴다. 단, 레이아웃 장식은 PR4·PR5처럼 뺀다. 대상은 히어로의 64px 이모지 타일(🏥 💊 👶 🏫 `def.emoji` ⚡), 병원 핵심 수치 카드 위 아이콘(👨‍⚕️ 🛏 🚑 🚗 🕐), 근처 어린이집 행의 👶 타일, 사이드바 목록의 `· ` 글머리다.
- 광고는 계속 렌더하지 않는다. 사이드바 4곳에 있는 주석 처리된 광고 블록은 `FacilitySidebar` 안에 한 벌로 옮겨 남긴다.
- 상권·편의(`/amenity/**`)는 비공개다. `isAmenityPublic()`가 `false`이고, middleware가 404로 rewrite한다. 코드는 함께 옮기지만 검증은 유닛 테스트와 빌드까지만 한다. 스크린샷과 e2e는 하지 않는다.
- 테스트는 시각에 기대지 않는다. `HospitalSummaryCards`의 "오늘 진료"처럼 요일이 필요한 단언은 `vi.useFakeTimers()` + `vi.setSystemTime(new Date('2026-12-07T03:00:00Z'))`(월요일)을 쓰고 `afterEach(vi.useRealTimers)`로 되돌린다.
- 커밋은 태스크마다 한다. `git add`에는 파일 이름을 지정한다. 미추적 `.claude/agents/`, `.github/agents/`, `.github/hooks/`, `docs/adsense/audit-2026-10/`, `docs/superpowers/specs/2026-11-03-…`, 다른 PR 계획 파일, 무시되는 `app/(public)/urban/**/.omc/`가 섞이면 안 된다. 커밋 메시지 끝에 빈 줄을 두고 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`를 붙인다.
- 유닛 실행 명령은 `pnpm exec dotenv -e .env.test -- vitest run <파일>`이다. 완료 전에 `pnpm lint`를 반드시 돌린다. 이 PR은 `Card`·`Link` import와 이모지 상수를 많이 지우므로 미사용 import가 남기 쉽다. typecheck는 이것을 잡지 못한다.

## Review Focus

1. **390px 가로 넘침:** 넘침 후보는 다음과 같다. 공백 없는 긴 병원명 h1(`PageHeader`가 `break-words`), 히어로 메타의 긴 도로명 주소, 병원 핵심 수치 `09:00 ~ 18:00`, 이모지가 붙은 3칸 세그먼트(칸당 약 117px), 정보 행 값(지금 `truncate`), 어린이집 연령별 표, 약국 요일 표, 사이드바의 긴 이름. Task 1 테스트가 메타·행·사이드바의 `min-w-0 break-words`를 고정하고, Task 2 테스트가 수치 칸 `min-w-0 break-keep`과 세그먼트 `w-full`을 고정한다. Task 5의 새 e2e가 시드가 있는 5개 상세(학교·어린이집·공원·주차장·충전소)에서 `scrollWidth === 390`을 잰다. 병원·약국은 e2e 시드가 없어 Task 7 실데이터 실측으로 확인한다.
2. **빈 껍데기:** 데이터가 없으면 띠·섹션이 통째로 없어야 한다. 병원 핵심 수치가 하나도 없으면 히어로에 `border-fill` 수치 띠가 없어야 한다(`stats`에 null을 그리는 요소를 넘기면 빈 띠가 생긴다). 어린이집 정원이 없거나 공원·시장 요약 줄이 없을 때도 마찬가지다. 사이드바에 `others`도 앵커도 없으면 아무것도 그리지 않는다. 각 섹션 컴포넌트는 `return null` 가드 **뒤**에서 `DetailSection`을 그린다. Task 1·2·4·5 테스트가 빈 입력이면 `''` 또는 수치 띠 부재를 단언한다.
3. **사이드바 sticky와 바로가기:** sticky는 grid의 기본 stretch로 동작한다. `items-start`나 조상 `overflow-hidden`이 들어가면 조용히 깨진다. 바로가기는 섹션 id로 이동하므로 id가 하나라도 빠지면 링크가 죽는다(`#apt`는 `NearbyApartments`, `#poi`는 `NearbyInfra`, `#map`은 페이지의 위치 섹션). Task 1 테스트가 셸에 `items-start`가 없고 사이드바에 `sticky top-24`가 있음을 단언한다. 각 태스크 테스트가 섹션 id를 단언하고, Task 5 e2e가 1280에서 주차장 바로가기 `#hours` 클릭 후 URL 해시를 확인한다.
4. **클라이언트 동작 회귀:** 병원 탭은 세 패널이 모두 SSR되고 `hidden`으로만 바뀌어야 한다(기존 `hospital-tabs-ssr` 유지). 이제 버튼에는 `aria-pressed`가 붙는다. 어린이집 `DetailsCard`는 모바일 접힘·데스크톱 강제 펼침(`useEffect` + `matchMedia`)을 유지한다. 약국 "오늘" 배지는 `data-today`로 행 강조를 건다. 충전소 "현재 충전 상태 보기" 버튼과 주차장 특기사항 "더보기"도 그대로 동작해야 한다. Task 2 테스트가 `aria-pressed` 1개와 세 패널 SSR을, Task 3 테스트가 `data-today`를, Task 4 테스트가 `<details>`/`<summary>` 구조와 데스크톱 블록 클래스를 단언한다.
5. **다른 템플릿으로 번지는 변경:** `NearbyApartments`는 청약 상세(T6)도 쓴다. `DetailsCard`는 어린이집 3곳만 쓴다. `PageHeader`·`Section`·`DetailSection`·`SegmentedControl`·`ListBreadcrumb`·`Badge`와 PR4 공용 4개 컴포넌트는 수정하지 않는다. Task 1 테스트가 `NearbyApartments` 기본 출력을 base에서 만든 스냅샷으로 고정한다. Task 4 Step 3은 `grep`으로 `DetailsCard` 사용처가 어린이집뿐인지 확인한다. Task 7은 청약 상세 한 장을 열어 주변 아파트 카드가 그대로인지 본다.

---

## 라우트·섹션 매핑표 (시안 → 현재 파일 → 바꾸는 것)

페이지 파일 경로의 앞부분 `app/(public)/`은 생략했다.

| 라우트 | 페이지 파일 | 히어로(`FacilityDetailHero`) | 본문 섹션(순서 그대로) | 사이드바 | Task |
|---|---|---|---|---|---|
| `/medical/hospital/[sgg]/[id]` | `medical/hospital/[sigunguCode]/[id]/page.tsx` | 빵 `홈›의료시설›병원·의원›{시군구}›{이름}`, eyebrow `{종별} · {YYYY}년 개원`, 메타 📍·📞·🌐, `stats` 핵심 수치 5칸 | 탭(세그먼트) → 출처 → 진료환경 → 같은 진료과 → 위치 → 주변 아파트 → 지하철 → 인프라 → 가이드 → FAQ → 메인 출처 | 같은 지역 병원(종별 태그) | 2 |
| `/medical/pharmacy/[sgg]/[id]` | `medical/pharmacy/[sigunguCode]/[id]/page.tsx` | 빵 `홈›의료시설›약국›{시군구}›{이름}`, eyebrow `약국 · {YYYY}년 개설`, 메타 📍·📞 | 기본 정보 → 출처 → 요일별 영업시간 → 동네 속 이 약국 → 위치 → … → 메인 출처 | 같은 지역 약국(주소 보조 줄) | 3 |
| `/childcare/[sgg]/[id]` | `childcare/[sigunguCode]/[id]/page.tsx` | 빵 `홈›어린이집찾기›{지역}›{이름}`, 배지(유형·휴지·재개), 메타 📍·📞·🔗, `stats` 정원 대비 현원 막대 | 기본 정보 → 시설 → 보육환경 → 연령별 → 입소대기 → 교직원 → 출처 → 위치 → 주변 아파트 → 근처 어린이집 → … | 바로가기 + 같은 지역 다른 어린이집 | 4 |
| `/school/[sgg]/[id]` | `school/[sigunguCode]/[id]/page.tsx` | 빵 `홈›학교찾기›{지역}›{이름}`, 배지(학교급·설립·공학·고교유형), 메타 📍·개교 N년·📞·🔗 | 학교 정보 → 교육환경 → 출처 → 위치 → 주변 아파트 → 근처 어린이집 → … | 바로가기 + 같은 지역 다른 학교 | 4 |
| `/urban/[category]/[id]` (주차장·공원) | `urban/[category]/[id]/page.tsx` | 빵 `홈›도시인프라›{분류}›{지역}›{이름}`, 배지, 메타 📍·구획·단속, `stats` 공원 요약 줄 | 공원: 기본정보 → 생활권 비교 → 공원 시설 / 주차장: 기본정보 → 운영시간 → 요금 → 요금 비교 → 부대정보 → 출처 → 위치(없으면 안내 블록) → … | 바로가기 + 같은 지역 다른 {분류} | 5 |
| `/urban/charger/[id]` | `urban/charger/[id]/page.tsx` | 빵 `홈›도시인프라›전기차충전소›{지역}›{이름}`, 배지(속도·N기·이용 제한), 메타 📍·운영기관 | 이용 제한 안내(본문 첫 줄) → 충전기 현황 → 이용 안내 → 기본정보 → 출처 → 위치 → … | 바로가기 + 같은 지역 다른 충전소 | 5 |
| `/amenity/[category]/[id]` (비공개) | `amenity/[category]/[id]/page.tsx` | 빵 `홈›상권·편의›{분류}›{지역}›{이름}`, 배지, 메타 📍, `stats` 시장 요약 줄 | 시장 한눈에 → 정보 → 출처 → 취급 품목 → 위치 → … (FAQ 없음 유지) | 바로가기 + 같은 지역 다른 {분류} | 6 |

| 시안 부분 | 컴포넌트 | 변경 | Task |
|---|---|---|---|
| 흰 머리 띠(빵·eyebrow·h1·주소 줄·핵심 수치) | 신규 `FacilityDetailHero`(`PageHeader` + PR5 `ListBreadcrumb`), 히어로 7종 | 카드 + 이모지 타일 → 띠. 배지는 `actions` 줄, 요약 줄·정원 막대·병원 수치는 `stats` | 1, 2–6 |
| 본문 열 + 280px 사이드바 | 신규 `FacilityDetailLayout` | PR4 셸과 같은 값 | 1 |
| 사이드바 블록(바로가기·같은 지역) | 신규 `FacilitySidebar`, 사이드바 6종 | `Card` → 흰 블록(모바일 띠). 바로가기 `rounded-chip` 링크, 목록 행 `border-fill`, 더보기 brand | 1, 2–6 |
| 블록 안 행·타일·범위 막대·주의 목록 | 신규 `facility-detail-ui.ts` 클래스 상수 | soft 타일 → `rounded-card border-fill` 타일, `border-line` 행 → `border-fill` 행 | 1 |
| 병원 정보 세그먼트 | `hospital-tabs.tsx` | 밑줄 탭 → `SegmentedControl`(블록 맨 위) | 2 |
| 주변 아파트 실거래가 | `components/ui/nearby-apartments.tsx` | opt-in `variant="section"`(기본 불변) | 1 |
| 근처 지하철역·생활 인프라·관련 가이드·메인 출처·FAQ | PR4·PR3 variant | 페이지에서 `variant="section"`/`"block"` 켜기(코드 변경 없음) | 2–6 |

---

### Task 1: 공용 셸 — `FacilityDetailLayout`·`FacilityDetailHero`·`FacilitySidebar`, 블록 안 클래스 상수, `NearbyApartments` section variant

**Files:**
- Create: `app/(public)/_components/facility-detail-ui.ts`
- Create: `app/(public)/_components/facility-detail-layout.tsx`
- Modify: `components/ui/nearby-apartments.tsx`
- Modify: `DESIGN.md:272-274`(“시설 목록(PR5)” 단락 뒤에 “시설 상세(PR6):” 두 줄: `FacilityDetailLayout`/`FacilityDetailHero`/`FacilitySidebar`, `facility-detail-ui.ts` 상수)
- Test: `tests/components/facility-detail-shell-ssr.test.ts`(신규), `tests/components/__snapshots__/facility-detail-shell-ssr.test.ts.snap`(생성)

**Interfaces:**
- Consumes: `PageHeader`(`breadcrumb`·`eyebrow`·`title`·`description`·`actions`·`stats`), `ListBreadcrumb`·`BreadcrumbItem`(`@/app/(public)/_components/facility-list-layout`, PR5), `DetailSection`, `Badge`, `SourceCaption`.
- Produces:
  ```ts
  // app/(public)/_components/facility-detail-ui.ts — JSX 없음, 서버·클라이언트 공용
  export const INFO_GRID = 'grid grid-cols-1 sm:grid-cols-2 sm:gap-x-8';
  export const INFO_ROW = 'flex min-w-0 items-baseline justify-between gap-3 border-t border-fill py-3 text-sm first:border-t-0 sm:[&:nth-child(2)]:border-t-0';
  export const INFO_LABEL = 'shrink-0 text-ink-sub';
  export const INFO_VALUE = 'min-w-0 break-words text-right font-semibold text-ink';
  export const TILE = 'flex min-w-0 flex-col gap-1.5 rounded-card border border-fill p-4';
  export const TILE_LABEL = 'text-[13px] font-bold text-ink-sub';
  export const TILE_VALUE = 'break-keep text-xl font-extrabold tabular-nums text-ink';
  export const TILE_TEXT = 'text-sm tabular-nums text-ink-sub';
  export const TAG = 'rounded-tag bg-fill px-2.5 py-1 text-sm font-semibold text-ink-sub';
  export const NOTE_LIST = 'mt-4 flex flex-col gap-1 border-t border-fill pt-3 text-sm text-ink-sub';
  export const FOOT_NOTE = 'mt-3 text-[13px] text-muted';
  export const RANGE_TRACK = 'absolute inset-x-0 top-[9px] h-1 rounded bg-line';
  export const RANGE_MEDIAN = 'absolute top-1 h-3.5 w-0.5 -translate-x-px bg-ink';
  export const RANGE_DOT = 'absolute top-1 h-3.5 w-3.5 -translate-x-[7px] rounded-full border-2 border-surface bg-brand';
  export const BAR_TRACK = 'overflow-hidden rounded bg-line';
  export const SIDE_BLOCK = 'border-y border-line bg-surface md:rounded-section md:border';

  // app/(public)/_components/facility-detail-layout.tsx — 훅 없음(서버 컴포넌트)
  export interface FacilityDetailHeroProps {
    breadcrumb: BreadcrumbItem[];
    eyebrow?: React.ReactNode;
    title: React.ReactNode;
    meta: React.ReactNode[];      // falsy 항목은 건너뜀
    badges?: React.ReactNode;     // PageHeader actions 슬롯(설명 아래 태그 줄)
    stats?: React.ReactNode;      // PageHeader stats 슬롯. 그릴 내용이 없으면 호출자가 undefined를 넘긴다
  }
  export function FacilityDetailHero(p: FacilityDetailHeroProps): JSX.Element
  export function FacilityDetailLayout(p: { hero: React.ReactNode; sidebar: React.ReactNode; children: React.ReactNode }): JSX.Element
  export interface SideLinkItem { key: string; href: string; label: React.ReactNode; sub?: React.ReactNode; tag?: React.ReactNode; prefetch?: false }
  export interface FacilitySidebarProps {
    anchors?: ReadonlyArray<{ href: string; label: string }>;
    list?: { title: React.ReactNode; items: SideLinkItem[]; more: { href: string; label: React.ReactNode } };
  }
  export function FacilitySidebar(p: FacilitySidebarProps): JSX.Element | null
  // components/ui/nearby-apartments.tsx
  export function NearbyApartments(p: { items: NearbyApartment[]; variant?: 'card' | 'section' }): JSX.Element | null
  ```
- `FacilityDetailHero` 결정 사항:
  - `PageHeader`에 다음을 넘긴다. `breadcrumb={breadcrumb.length ? <ListBreadcrumb items={breadcrumb} /> : undefined}`, `eyebrow`, `title`, `actions={badges}`, `stats`. 빈 배열이면 빵부스러기를 그리지 않는다(기존 히어로 단독 테스트가 `breadcrumb` 없이 렌더한다).
  - `description`은 `<span className="flex min-w-0 flex-wrap gap-x-4 gap-y-1">`이고, 메타 하나마다 `<span className="min-w-0 break-words">`로 감싼다.
  - 전화·홈페이지 링크는 호출자가 `font-semibold text-brand hover:underline`로 넘긴다.
- `FacilityDetailLayout` 마크업:
  - 순서는 `{hero}` 다음에 `<div className="mx-auto max-w-[1180px] pb-16 md:px-6 md:pt-7 lg:grid lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-5">`이다.
  - 그 안에 `<main className="flex min-w-0 flex-col">{children}</main>`과 `<aside className="mt-2.5 md:mt-9 lg:mt-0">{sidebar}</aside>`를 둔다.
  - 이 값은 PR4 `apt/[id]/page.tsx` 셸과 같다.
- `FacilitySidebar` 결정 사항:
  - 바깥은 `sticky top-24 flex flex-col gap-2.5 lg:max-h-[calc(100vh-7rem)] lg:gap-3 lg:overflow-y-auto`다.
  - 바로가기 블록은 `${SIDE_BLOCK} p-2.5`이고, 안에 h3 `바로가기`(`px-3 py-1.5 text-[15px] font-bold text-ink`)를 둔다. 링크는 `block rounded-chip px-3 py-[7px] text-sm text-ink-sub transition-colors hover:bg-fill hover:text-ink`이고, PR4 `DetailSidebar`와 같다.
  - 목록 블록은 `${SIDE_BLOCK} px-4 py-4 md:p-[18px]`이고, h3 `text-[15px] font-bold text-ink`를 둔다.
  - 목록 행은 `<li className="border-t border-fill first:border-t-0">` 안의 `<Link prefetch={it.prefetch} className="flex min-w-0 items-center justify-between gap-3 py-3 text-sm hover:text-brand">`이다. 이름은 `block break-words font-semibold text-ink`, `sub`는 `block break-words text-[13px] text-muted`, `tag`는 `<Badge tone="neutral" className="shrink-0">`이다.
  - 목록 끝에는 더보기 `<Link className="mt-2 block text-sm font-bold text-brand hover:underline">`를 둔다.
  - `list`는 `items.length > 0`일 때만 그린다. 그릴 블록이 하나도 없으면 `null`을 반환한다. 광고 주석은 마지막에 한 벌 둔다.
- `NearbyApartments variant="section"` 결정 사항:
  - `<DetailSection id="apt" titleId="apt-h" title="🏠 주변 아파트 실거래가" caption="반경 1km" bodyClassName="md:px-6 md:pt-1 md:pb-4">`를 쓴다.
  - 행은 `<li className="border-t border-fill first:border-t-0">` 안의 `<Link prefetch={false} … className="flex items-center justify-between gap-3 py-3 hover:text-brand">`이다.
  - 왼쪽 `min-w-0`에는 이름(`break-words text-[15px] font-semibold text-ink`)과 그 뒤 거리 `ml-2 text-[13px] font-medium text-muted tabular-nums`를 둔다. 아래 줄은 지역·연도·세대 `mt-0.5 text-[13px] text-muted`이다.
  - 오른쪽은 `shrink-0 text-right tabular-nums`이다. 매매가는 `text-[15px] font-bold text-ink`, `전세 …`는 `text-[13px] text-muted`이다.
  - 블록 안 끝에 `SourceCaption ids={['molit-rtms']}`을 둔다.
  - 기본 `'card'` 분기는 한 글자도 바꾸지 않는다.

- [ ] **Step 1: base 스냅샷 먼저 만들기** — 코드를 바꾸기 전에 `facility-detail-shell-ssr.test.ts`에 `NearbyApartments` 기본 출력 스냅샷 테스트만 쓴다. 대상은 `items` 2개이고, 그중 하나는 `jeonseLastDeposit: null`·`households: null`이다. `pnpm exec dotenv -e .env.test -- vitest run tests/components/facility-detail-shell-ssr.test.ts -u`로 `.snap`을 만든다. 스냅샷에 `var(--color-`가 들어 있어야 한다(base 마크업).
- [ ] **Step 2: 실패하는 테스트 추가** — 같은 파일. `r = renderToStaticMarkup`.
  ```ts
  describe('FacilityDetailLayout', () => {
    it('PR4 셸 값, items-start 없음, 히어로 → 본문 → 사이드바', () => {
      const h = r(createElement(FacilityDetailLayout, { hero: createElement('header', null, 'H'), sidebar: createElement('div', null, 'S'), children: createElement('section', null, 'M') }));
      for (const c of ['max-w-[1180px] pb-16 md:px-6 md:pt-7', 'lg:grid-cols-[minmax(0,1fr)_280px]', 'lg:gap-5', '<main class="flex min-w-0 flex-col">', '<aside class="mt-2.5 md:mt-9 lg:mt-0">']) expect(h).toContain(c);
      expect(h).not.toContain('items-start'); expect(h).not.toContain('_320px');
      expect(h.indexOf('H')).toBeLessThan(h.indexOf('<main')); expect(h.indexOf('M')).toBeLessThan(h.indexOf('<aside'));
    });
  });
  describe('FacilityDetailHero', () => {
    const base = { breadcrumb: [{ label: '홈', href: '/' }, { label: '늘찬병원' }], title: '늘찬병원', meta: ['📍 서울특별시 중랑구 동일로 643, 화성빌딩 지하1, 2~8층 (면목동)', null, createElement('a', { href: 'tel:02-1644-0710' }, '📞 02-1644-0710')] };
    it('띠 안에 빵·eyebrow·h1·메타, 이모지 타일 없음', () => {
      const h = r(createElement(FacilityDetailHero, { ...base, eyebrow: '병원 · 2016년 개원' }));
      expect(h).toMatch(/^<div class="border-b border-line bg-surface">/);
      expect(h).toContain('<nav class="flex flex-wrap items-center gap-1.5 text-[13px] text-muted">');
      expect(h).toMatch(/text-brand[^"]*">병원 · 2016년 개원</); expect(h).toMatch(/<h1[^>]*>늘찬병원<\/h1>/);
      expect(h).toContain('<span class="min-w-0 break-words">📍 서울특별시 중랑구');
      expect(h.match(/class="min-w-0 break-words"/g)).toHaveLength(2);   // null 메타는 건너뜀
      for (const bad of ['var(--color-', 'rounded-card', '🏥', 'h-16 w-16']) expect(h).not.toContain(bad);
    });
    it('stats·badges가 없으면 수치 띠·태그 줄 없음, 빈 breadcrumb면 nav 없음', () => {
      const h = r(createElement(FacilityDetailHero, base));
      expect(h).not.toContain('border-t border-fill'); expect(h).not.toContain('mt-3 flex flex-wrap gap-2');
      expect(r(createElement(FacilityDetailHero, { ...base, breadcrumb: [] }))).not.toContain('<nav');
    });
  });
  describe('FacilitySidebar', () => {
    it('바로가기 + 목록(태그·보조 줄) + 더보기, sticky, 블록 모양', () => {
      const h = r(createElement(FacilitySidebar, { anchors: [{ href: '#info', label: '기본 정보' }], list: { title: '같은 지역 병원', items: [{ key: '1', href: '/medical/hospital/11260/1', label: '서울특별시서울의료원', tag: '종합병원', prefetch: false }, { key: '2', href: '/x/2', label: '팔팔약국', sub: '서울특별시 중랑구 …' }], more: { href: '/medical/hospital?region=11260', label: '이 지역 병원 더보기 →' } } }));
      for (const c of ['sticky top-24', 'md:rounded-section md:border', '>바로가기</h3>', 'href="#info"', 'rounded-chip', 'border-t border-fill first:border-t-0', 'bg-fill text-ink-sub', '>종합병원<', 'text-[13px] text-muted', '>이 지역 병원 더보기 →</a>', 'break-words']) expect(h).toContain(c);
      expect(h).not.toContain('· 서울특별시서울의료원'); expect(h).not.toContain('var(--color-'); expect(h).not.toContain('shadow');
    });
    it('목록이 비고 앵커도 없으면 렌더하지 않음', () => {
      expect(r(createElement(FacilitySidebar, { list: { title: 'T', items: [], more: { href: '/', label: 'M' } } }))).toBe('');
    });
  });
  describe('NearbyApartments', () => {
    it('section: DetailSection id="apt", 캡션 반경 1km, 행 border-fill, 출처', () => {
      const h = r(createElement(NearbyApartments, { items: APTS, variant: 'section' }));
      expect(h).toMatch(/<section[^>]*id="apt"/); expect(h).toContain('<h2 id="apt-h"'); expect(h).toContain('🏠 주변 아파트 실거래가');
      expect(h).toMatch(/text-muted">반경 1km</); expect(h).toContain('전세 ');
      for (const c of ['md:rounded-section', 'border-t border-fill first:border-t-0', 'tabular-nums', 'break-words', '출처:']) expect(h).toContain(c);
      expect(h).not.toContain('var(--color-');
    });
    it('빈 목록이면 두 variant 모두 렌더하지 않음', () => {
      expect(r(createElement(NearbyApartments, { items: [], variant: 'section' }))).toBe(''); expect(r(createElement(NearbyApartments, { items: [] }))).toBe('');
    });
  });
  ```
  `APTS`는 Step 1의 픽스처다. `NearbyApartment` 필드는 `lib/amenity/nearby.ts` 타입을 본다.
- [ ] **Step 3: 실패 확인** — Step 1 명령(`-u` 없이) → FAIL(모듈 없음). 스냅샷 테스트만 PASS다.
- [ ] **Step 4: 구현** — Interfaces대로 만든다. `NearbyApartments`는 `if (variant === 'section') return …`를 기본 분기 **앞**에 두고, 기본 분기는 건드리지 않는다. `DESIGN.md`에는 두 줄을 적는다. 첫 줄은 "`FacilityDetailLayout`/`FacilityDetailHero`/`FacilitySidebar`: PR4 상세 셸을 시설 상세 7종이 공유. `app/(public)/_components/facility-detail-layout.tsx`"이다. 둘째 줄은 "`facility-detail-ui.ts`: 블록 안 정보 행·타일·범위 막대(중앙값 눈금 Ink)·주의 목록 클래스"이다.
- [ ] **Step 5: 통과 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/facility-detail-shell-ssr.test.ts tests/components/detail-shared-variants-ssr.test.ts tests/components/facility-list-shell-ssr.test.ts tests/components/subscription-apt-detail-ssr.test.ts` → 전부 PASS(스냅샷 불일치 0)
- [ ] **Step 6: 커밋**
  ```bash
  git add 'app/(public)/_components/facility-detail-ui.ts' 'app/(public)/_components/facility-detail-layout.tsx' components/ui/nearby-apartments.tsx DESIGN.md tests/components/facility-detail-shell-ssr.test.ts tests/components/__snapshots__/facility-detail-shell-ssr.test.ts.snap
  git commit -m "feat(facility-detail): 시설 상세 셸·히어로·사이드바, 주변 아파트 section variant

  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
  ```

### Task 2: 병원 상세(대표 시안) — 히어로 핵심 수치, 세그먼트 탭, 진료환경·같은 진료과, 사이드바, 페이지

**Files:**
- Create: `app/(public)/medical/hospital/[sigunguCode]/[id]/_components/hospital-summary.ts`
- Modify: 같은 폴더 `hospital-hero.tsx`, `hospital-summary-cards.tsx`, `hospital-tabs.tsx`, `hospital-tab-diagnosis.tsx`, `hospital-tab-facility.tsx`, `hospital-tab-operation.tsx`, `hospital-care-env.tsx`, `hospital-same-dept.tsx`, `hospital-sidebar.tsx`, `page.tsx`
- Test: `tests/components/facility-detail-hospital-ssr.test.ts`(신규), `tests/components/facility-detail-pages-structure.test.ts`(신규)

**Interfaces:**
- Consumes: Task 1의 `FacilityDetailHero`·`FacilityDetailLayout`·`FacilitySidebar`·상수, `NearbyApartments variant`, `SegmentedControl`, `DetailSection`, `Block`.
- Produces:
  ```ts
  // hospital-summary.ts — 'use client' 없음(서버 페이지와 클라이언트 카드가 함께 쓴다)
  export interface SummaryCard { label: string; value: string; sub?: string }
  export function hospitalSummaryCards(p: { totalDoctors: number | null; facility: HospitalFacility | null; detail: HospitalDetail | null }, todayHours: string | null): SummaryCard[]
  // hospital-hero.tsx
  export function HospitalHero(p: { hospital: HospitalWithRelations; breadcrumb: BreadcrumbItem[]; stats?: React.ReactNode }): JSX.Element
  // hospital-summary-cards.tsx('use client', props 불변) — <dl> 또는 null
  ```
- `hospitalSummaryCards`는 지금 `HospitalSummaryCards` 안의 카드 조립을 그대로 옮긴다. 라벨·값·sub 문구, 순서, 조건이 모두 같고 `icon` 필드만 없다. 오늘 진료 카드는 `todayHours`가 있을 때만 붙는다. `'use client'` 모듈의 함수는 서버에서 호출할 수 없으므로 별도 파일로 둔다.
- 페이지의 수치 띠 조건은 `const hasStats = hospitalSummaryCards(hospital, null).length > 0 || (weekHours?.some(Boolean) ?? false)`이다. `stats={hasStats ? <HospitalSummaryCards …/> : undefined}`로 넘긴다. 남는 경계 하나는 정적 카드가 0개이고 시간표만 있으며 오늘이 휴진인 경우다. 이때는 빈 띠가 생긴다. 진료시간을 공개하면서 의사 수도 없는 병원은 사실상 없어 받아들인다. PR 본문에 적는다.
- `HospitalSummaryCards` 마크업:
  - `<dl className="grid grid-cols-2 gap-x-2.5 gap-y-3.5 md:flex md:gap-0">`를 쓴다.
  - 칸은 `min-w-0 md:flex-1 md:border-l md:border-fill md:pl-5 md:first:border-l-0 md:first:pl-0 max-md:[&:last-child:nth-child(odd)]:col-span-2`이다(시안 모바일: 다섯째 칸 전폭).
  - `dt`는 `text-[13px] font-medium text-muted`다. 값 `dd`는 `break-keep text-xl font-extrabold leading-tight tracking-[-0.02em] text-ink tabular-nums lg:text-2xl`, sub `dd`는 `text-[13px] text-muted`다.
- `HospitalHero` 결정 사항:
  - eyebrow는 지금 문구 그대로다(`{typeName}` + `` ` · ${연}년 개원` ``).
  - 메타는 `📍 {address}`, 전화 `<a href="tel:…">📞 {tel}</a>`, 홈페이지 `<a target="_blank" rel="noopener noreferrer">🌐 홈페이지</a>`이다.
  - 🏥 타일은 뺀다.
- `HospitalTabs` 결정 사항:
  - `Card`를 `<Block standalone className="md:mt-9 md:first:mt-0 md:p-6">`로 바꾼다.
  - 맨 위에 `<SegmentedControl ariaLabel="병원 정보" options={TABS} value={active} onChange={setActive} className="mb-4" />`를 둔다. `TABS` 라벨 `🩺 진료정보`·`🏥 시설·장비`·`🕐 운영·교통`은 그대로다.
  - 세 패널의 `hidden` 토글은 그대로 둔다.
  - 블록 밖 제목(시안 "병원 정보")은 운영에 없는 문구라 넣지 않는다.
- 탭 내용:
  - h3는 `mb-2 text-[15px] font-bold text-ink`다.
  - 라벨/값 줄은 `flex items-center justify-between gap-3 border-t border-fill py-2.5 text-sm first:border-t-0`이다. 라벨은 `text-ink-sub`, 값은 `font-semibold text-ink`다.
  - 병상 현황·진료시간 표의 `rounded-xl border` 상자를 뺀다. 이 표들과 간호등급·식대가산·교통편은 위 줄로 쓴다.
  - 진료과목은 `grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3`이다. 타일은 `flex min-w-0 items-center justify-between gap-2 rounded-card border border-fill px-3.5 py-2.5 text-sm`이고, `전문의 N명`은 `text-[13px] text-muted tabular-nums`다(sky-soft 알약 → 캡션).
  - 의료장비 타일도 같은 모양이다.
  - 의료진 구성 칩은 `TAG`, 특수클리닉·특수치료는 `<Badge tone="neutral">`이다.
  - 응급실 운영은 `font-semibold text-deal-jeonse`, 미운영은 `text-danger`다(green-600/red-500 → 토큰).
  - 점심·휴진·주차 메모 `text-xs`는 `text-[13px] text-muted`로 바꾼다.
  - 빈 상태 문구는 `text-muted`다.
- `HospitalCareEnv`:
  - `<DetailSection id="care-env" titleId="care-env-h" title={지금 제목} caption={`${hospital.name} · 같은 그룹 ${n}곳`}>`을 쓴다.
  - 블록은 `grid grid-cols-1 gap-3 sm:grid-cols-2`이고, 타일은 `TILE`(시간 타일 `sm:col-span-2` 유지)이다. 라벨은 `TILE_LABEL`, 값은 `TILE_VALUE`, 비교 문장은 `TILE_TEXT`다.
  - 시간 막대 4줄은 유지한다. 트랙은 `BAR_TRACK`, 이곳은 `bg-brand`, 나머지는 `bg-muted`, 이곳 라벨은 `font-bold text-ink`다.
  - 토·일·야간 칩은 `rounded-tag bg-fill px-2.5 py-1 text-sm`이다. `on`이면 `font-semibold text-ink`, 아니면 `text-ink-sub`이고, 분모 span은 `text-ink-sub`다.
  - 연차 범위 막대는 `RANGE_TRACK`/`RANGE_MEDIAN`/`RANGE_DOT`이다. 범위 끝 라벨은 `text-[13px] tabular-nums text-muted`다.
  - 드문 장비 칩은 `TAG`다.
  - 주의 목록은 `NOTE_LIST`, 출처 줄은 `FOOT_NOTE`다.
- `HospitalSameDept`: `DetailSection id="same-dept"`(제목 그대로), 타일 `TILE`, 각주 `FOOT_NOTE`.
- `HospitalSidebar`는 `FacilitySidebar`에 다음을 넘긴다. `list: { title: '같은 지역 병원', items: hospitals.map(h => ({ key, href, label: h.name, tag: h.typeName, prefetch: false })), more: { href: '/medical/hospital?region=…', label: '이 지역 병원 더보기 →' } }`. 빈 목록이면 `null`이다(지금과 같음).
- `page.tsx` 결정 사항:
  - 형태는 `<FacilityDetailLayout hero={<HospitalHero …/>} sidebar={<HospitalSidebar …/>}>…본문…</FacilityDetailLayout>`이다(구조 테스트가 `sidebar={<…Sidebar`를 찾는다. 나머지 페이지도 같다).
  - 인라인 `<nav>` 빵부스러기를 `HospitalHero`의 `breadcrumb` 배열로 옮긴다. 시군구 항목은 `hospital.sigunguCode`가 있을 때만 넣는다.
  - `<JsonLd>`를 `<FacilityDetailLayout>` 앞에 두고, 둘을 `<>…</>`로 감싼다.
  - `<SourceCaption … className="px-4 md:px-1" />`를 쓴다.
  - 위치 섹션은 `<DetailSection id="map" titleId="map-h" title="위치"><LocationViewer …/></DetailSection>`이다.
  - 공용 섹션은 `NearbyApartments items={apts} variant="section"`, `NearbySubway data={subway} variant="section"`, `NearbyInfra categories={infra} variant="section"`, `RelatedGuides pageKey="medical/hospital" variant="section"`, `Faq items={hospitalFaq} variant="block"`, `MainSourceBlock id="hira" variant="section"`이다.
  - 쓰지 않게 된 `Link`·`Card` import는 지운다.

- [ ] **Step 1: 실패하는 테스트 작성** — `facility-detail-hospital-ssr.test.ts`. 픽스처는 `hospital-tabs-ssr.test.ts`의 `mockHospital`과 `hospital-care-env-ssr.test.ts`의 입력을 복사한다. 모두 `as unknown as`로 캐스팅한다.
  ```ts
  describe('hospitalSummaryCards / HospitalSummaryCards', () => {
    afterEach(() => vi.useRealTimers());
    const P = { totalDoctors: 8, facility: { generalBedNormal: 43 } as HospitalFacility, detail: { erDayOpen: 'N', erNightOpen: 'N', parkingCapacity: 26, parkingFee: 'N' } as HospitalDetail };
    it('카드 문구·순서 그대로, 아이콘 없음', () => {
      expect(hospitalSummaryCards(P, null)).toEqual([
        { label: '의료진', value: '의사 8명' }, { label: '병상', value: '43개', sub: '일반병상 기준' },
        { label: '응급실', value: '미운영', sub: undefined }, { label: '주차', value: '26대', sub: '무료' }]);
      expect(hospitalSummaryCards({ totalDoctors: null, facility: null, detail: null }, null)).toEqual([]);
    });
    it('dl 수치 칸: fill 구분선, 13px 라벨, 오늘 진료(월요일 고정)', () => {
      vi.useFakeTimers(); vi.setSystemTime(new Date('2026-12-07T03:00:00Z'));
      const week = [null, '09:00 ~ 18:00', null, null, null, null, null];
      const h = r(createElement(HospitalSummaryCards, { ...P, weekHours: week }));
      expect(h).toMatch(/^<dl class="grid grid-cols-2/);
      for (const c of ['md:border-l md:border-fill', 'min-w-0', 'break-keep', 'tabular-nums', 'lg:text-2xl', 'max-md:[&amp;:last-child:nth-child(odd)]:col-span-2', '>오늘 진료<', '>09:00 ~ 18:00<', '>일반병상 기준<']) expect(h).toContain(c);
      for (const bad of ['👨‍⚕️', '🛏', '🚑', '🚗', '🕐', 'var(--color-', 'rounded-card']) expect(h).not.toContain(bad);
    });
  });
  describe('HospitalHero', () => {
    it('eyebrow·메타·stats, 타일 없음 / stats 없으면 수치 띠 없음', () => {
      const H = { name: '늘찬병원', typeName: '병원', openedAt: new Date('2016-06-01T00:00:00Z'), address: '서울특별시 중랑구 동일로 643', tel: '02-1644-0710', homepage: 'www.example.com' } as unknown as HospitalWithRelations;
      const bc = [{ label: '홈', href: '/' }, { label: '늘찬병원' }];
      const h = r(createElement(HospitalHero, { hospital: H, breadcrumb: bc, stats: createElement('dl', { 'data-s': '1' }) }));
      expect(h).toContain('병원 · 2016년 개원'); expect(h).toContain('📍 서울특별시 중랑구 동일로 643');
      expect(h).toMatch(/href="tel:02-1644-0710"[^>]*text-brand/); expect(h).toContain('🌐 홈페이지');
      expect(h).toMatch(/border-t border-fill[^"]*"><dl data-s="1"/); expect(h).not.toContain('🏥');
      expect(r(createElement(HospitalHero, { hospital: H, breadcrumb: bc }))).not.toContain('border-t border-fill');
    });
  });
  describe('HospitalTabs', () => {
    it('세그먼트 3칸(aria-pressed 1) + 세 패널 SSR, standalone 블록', () => {
      const h = r(createElement(HospitalTabs, { hospital: mockHospital, hours: effectiveHours(mockHospital.detail, null) }));
      expect(h).toMatch(/role="group" aria-label="병원 정보"/); expect(h.match(/aria-pressed="true"/g)).toHaveLength(1);
      for (const s of ['🩺 진료정보', '🏥 시설·장비', '🕐 운영·교통', '병상 현황', '진료시간']) expect(h).toContain(s);
      for (const c of ['md:rounded-section', 'md:p-6', 'w-full', 'border-t border-fill']) expect(h).toContain(c);
      for (const bad of ['var(--color-', 'rounded-xl', 'border-b-2']) expect(h).not.toContain(bad);
    });
    it('응급실 표시는 토큰 색', () => { /* detail: { erDayOpen: 'Y', erNightOpen: 'N' } → text-deal-jeonse 와 text-danger 포함, text-green-600·text-red-500 없음 */ });
  });
  describe('HospitalCareEnv / SameDept / Sidebar', () => {
    it('care-env: DetailSection + 캡션, 타일 border-fill, 중앙값 눈금 ink, 주의 목록 text-sm', () => {
      const h = r(createElement(HospitalCareEnv, CARE_ENV_PROPS));   // hospital-care-env-ssr.test.ts의 입력
      expect(h).toMatch(/<section[^>]*id="care-env"/); expect(h).toMatch(/text-muted">[^<]+ · 같은 그룹 \d+곳</);
      for (const c of ['rounded-card border border-fill', 'bg-ink', 'bg-brand', 'border-surface', 'md:rounded-section']) expect(h).toContain(c);
      expect(h).toMatch(/<ul class="[^"]*text-sm[^"]*"><li>진료시간은/);
      for (const bad of ['var(--color-', 'rounded-2xl', 'text-xs']) expect(h).not.toContain(bad);
    });
    it('sidebar: 종별 태그·더보기, 빈 목록이면 null', () => { /* '같은 지역 병원', '>병원<' Badge, '이 지역 병원 더보기 →', hospitals: [] → '' */ });
  });
  ```
  `facility-detail-pages-structure.test.ts`(신규):
  ```ts
  const PAGE = { hospital: 'medical/hospital/[sigunguCode]/[id]', pharmacy: 'medical/pharmacy/[sigunguCode]/[id]', childcare: 'childcare/[sigunguCode]/[id]', school: 'school/[sigunguCode]/[id]', urban: 'urban/[category]/[id]', charger: 'urban/charger/[id]', amenity: 'amenity/[category]/[id]' } as const;
  const TAIL = ['id="map"', '<NearbyApartments', '<NearbySubway', '<NearbyInfra', '<BoardBriefingSection', '<RelatedGuides'];
  const ORDER: Record<keyof typeof PAGE, string[]> = {
    hospital: ['<HospitalHero', '<HospitalSummaryCards', '<HospitalTabs', '<SourceCaption', '<HospitalCareEnv', '<HospitalSameDept', ...TAIL, '<Faq', '<MainSourceBlock'],
    pharmacy: ['<PharmacyHero', '<PharmacyInfo', '<SourceCaption', '<PharmacyHours', '<PharmacyNeighborhood', ...TAIL, '<Faq', '<MainSourceBlock'],
    childcare: ['<ChildcareHero', '<ChildcareInfo', '<ChildcareFacility', '<ChildcareCareEnv', '<ChildcareAgeBreakdown', '<ChildcareWaitList', '<ChildcareStaff', '<SourceCaption', 'id="map"', '<NearbyApartments', '<NearbyChildcare', '<NearbySubway', '<NearbyInfra', '<BoardBriefingSection', '<RelatedGuides', '<Faq', '<MainSourceBlock'],
    school: ['<SchoolHero', '<SchoolInfo', '<SchoolEduEnv', '<SourceCaption', 'id="map"', '<NearbyApartments', '<NearbyChildcare', '<NearbySubway', '<NearbyInfra', '<BoardBriefingSection', '<RelatedGuides', '<Faq', '<MainSourceBlock'],
    urban: ['<UrbanHero', '<ParkInfo', '<ParkCatchment', '<ParkFacilities', '<UrbanInfo', '<ParkingHoursTable', '<ParkingFeeGrid', '<ParkingFeeCompare', '<ParkingExtras', '<SourceCaption', ...TAIL, '<Faq', '<MainSourceBlock'],
    charger: ['<ChargerHero', '<ChargerAccessNotice', '<ChargerStatusTable', '<ChargerGuide', '<UrbanInfo', '<SourceCaption', ...TAIL, '<Faq', '<MainSourceBlock'],
    amenity: ['<AmenityHero', '<MarketOverview', '<AmenityInfo', '<SourceCaption', '<MarketProducts', ...TAIL, '<MainSourceBlock'],
  };
  // 사이드바는 FacilityDetailLayout의 sidebar prop이라 소스에서 본문보다 앞에 온다 → 순서 대신 존재만 본다
  const SIDEBAR = { hospital: '<HospitalSidebar', pharmacy: '<PharmacySidebar', childcare: '<ChildcareDetailSidebar', school: '<SchoolDetailSidebar', urban: '<UrbanDetailSidebar', charger: '<UrbanDetailSidebar', amenity: '<AmenityDetailSidebar' } as const;
  const DONE: (keyof typeof PAGE)[] = ['hospital'];   // 각 태스크가 자기 키를 더한다
  it.each(DONE)('%s: 섹션 순서 불변 + B 셸 + 공용 variant', (k) => {
    const s = readFileSync(join(process.cwd(), 'app/(public)', PAGE[k], 'page.tsx'), 'utf8');
    const idx = ORDER[k].map((m) => s.indexOf(m)); expect(idx.every((v) => v >= 0)).toBe(true); expect(idx).toEqual([...idx].sort((a, b) => a - b));
    expect(s).toMatch(new RegExp(`sidebar=\\{${SIDEBAR[k]}`));
    for (const m of ['<FacilityDetailLayout', 'variant="section" />', '<DetailSection id="map" titleId="map-h" title="위치">', 'className="px-4 md:px-1"']) expect(s).toContain(m);
    expect(s).toMatch(/<NearbyApartments items=\{apts\} variant="section" \/>/); expect(s).toContain('<NearbySubway data={subway} variant="section" />'); expect(s).toContain('<NearbyInfra categories={infra} variant="section" />');
    expect(s).toMatch(/<RelatedGuides pageKey="[\w/]+" variant="section" \/>/); expect(s).toMatch(/<MainSourceBlock id=[^>]+variant="section" \/>/);
    if (k !== 'amenity') expect(s).toMatch(/<Faq items=\{\w+\} variant="block" \/>/);
    for (const bad of ['px-6 py-10', '_320px]', 'var(--color-', '<Card', 'items-start']) expect(s).not.toContain(bad);
  });
  ```
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/facility-detail-hospital-ssr.test.ts tests/components/facility-detail-pages-structure.test.ts` → FAIL
- [ ] **Step 3: 구현** — Interfaces대로 바꾼다. `hospital-summary-cards.tsx`는 `hospitalSummaryCards(props, weekHours?.[new Date().getDay()] ?? null)`를 호출하고, 결과가 비면 `null`이다.
- [ ] **Step 4: 통과 확인** — Step 2 명령 + `pnpm exec dotenv -e .env.test -- vitest run tests/components/hospital-tabs-ssr.test.ts tests/components/hospital-care-env-ssr.test.ts tests/components/hospital-hours-ssr.test.ts` → 전부 PASS
- [ ] **Step 5: 커밋**
  ```bash
  git add 'app/(public)/medical/hospital/[sigunguCode]/[id]' tests/components/facility-detail-hospital-ssr.test.ts tests/components/facility-detail-pages-structure.test.ts
  git commit -m "feat(facility-detail): 병원 상세 B안 셸·핵심 수치·세그먼트 탭

  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
  ```

### Task 3: 약국 상세 — 히어로·기본 정보·요일별 영업시간·동네 속 이 약국·사이드바, 페이지

**Files:**
- Modify: `app/(public)/medical/pharmacy/[sigunguCode]/[id]/_components/` 안 `pharmacy-hero.tsx`, `pharmacy-info.tsx`, `pharmacy-hours.tsx`, `today-badge.tsx`, `pharmacy-neighborhood.tsx`, `pharmacy-sidebar.tsx`, 그리고 `page.tsx`
- Modify: `tests/components/pharmacy-hours-ssr.test.ts:49-55`(클래스 단언 1건, 아래)
- Test: `tests/components/facility-detail-pharmacy-ssr.test.ts`(신규), `tests/components/facility-detail-pages-structure.test.ts`(`DONE`에 `'pharmacy'`)

**Interfaces:**
- Consumes: Task 1 셸·상수. Task 2 페이지 패턴(`breadcrumb` 배열, `JsonLd` + 레이아웃 fragment, 공용 variant).
- Produces: `PharmacyHero(p: { pharmacy: PharmacyRecord; breadcrumb: BreadcrumbItem[] })`. 나머지 props는 바꾸지 않는다.
- `PharmacyHero`: eyebrow는 `약국` + `` ` · ${getUTCFullYear}년 개설` ``(지금 그대로)이다. 메타는 `📍 주소`와 전화 링크(`text-brand`)이고, 💊 타일은 뺀다.
- `PharmacyInfo`는 `DetailSection id="info" titleId="info-h" title="기본 정보"`로 바꾼다. 지금 `id`가 없으니 새로 `id="info"`를 단다. 바로가기가 없어서 쓰이지는 않고, 다른 페이지와 맞추려는 것이다. 마크업은 `dl.INFO_GRID` > `div.INFO_ROW` > `dt.INFO_LABEL` + `dd.INFO_VALUE`이고, `truncate`는 지운다.
- `PharmacyHours` 결정 사항:
  - `DetailSection id="hours" titleId="hours-h" title="요일별 영업시간" caption={`${name} · ${addr}`}`을 쓴다.
  - 행은 `border-b border-fill [&:has([data-today])]:bg-fill`이고, `th`는 `text-ink`다.
  - 값 글자색: `none`은 `text-ink-sub`, `bad`는 `font-semibold text-ink` + 점 `bg-danger`, 그 밖은 `font-semibold text-ink`다.
  - `공개값`은 `block text-[13px] text-ink-sub`다.
  - 약국 안내는 `mt-3 rounded-card bg-fill-subtle px-4 py-2.5 text-sm text-ink`, 면책 문장은 `mt-3 text-sm text-ink-sub`다(soft 상자 → 블록 안 문장).
- `TodayBadge`: `<Badge data-today tone="brand" className="ml-2 align-[1px]">오늘</Badge>`. 판정 로직은 그대로다. brand 면 + 흰 글자를 brand-soft로 바꾸는 것이다(스펙 §2.1 "오늘 표시").
- `PharmacyNeighborhood`: `DetailSection id="neighborhood"`, 타일 `TILE`, 각주 `FOOT_NOTE`.
- `PharmacySidebar`는 `FacilitySidebar`에 다음을 넘긴다. `list: { title: '같은 지역 약국', items: (label 이름, sub 주소, prefetch false), more: '이 지역 약국 더보기 →' }`.
- **기존 테스트 수정(클래스만):** `pharmacy-hours-ssr.test.ts` "리뷰: 대비" 블록의 두 단언이 대상이다. `not.toContain('text-[var(--color-muted)]')`는 `not.toContain('text-muted')`로, `toContain('text-[var(--color-muted-on-soft)]')`는 `toContain('text-ink-sub')`로 바꾼다. `--color-muted-on-soft`는 PR1에서 `ink-sub`의 별칭이 되었다. 테스트 이름과 의도(강조 줄 배경에서도 AA)는 그대로다. ink-sub/fill 대비는 6.52다.

- [ ] **Step 1: 실패하는 테스트 작성** — `facility-detail-pharmacy-ssr.test.ts`. 픽스처는 `pharmacy-hours-ssr.test.ts`의 `H` 헬퍼를 복사한다.
  ```ts
  it('hours: DetailSection id·캡션, 행 border-fill, 오늘 행 강조는 fill, 안내 문장 text-sm', () => {
    const h = r(createElement(PharmacyHours, { name: '초록문약국', address: '서울특별시 송파구 중대로 1, 1층', hours: H(…) }));
    expect(h).toMatch(/<section[^>]*id="hours"/); expect(h).toMatch(/text-muted">초록문약국 · 서울특별시 송파구 중대로 1</);
    for (const c of ['border-b border-fill', '[&amp;:has([data-today])]:bg-fill', 'md:rounded-section', 'tabular-nums']) expect(h).toContain(c);
    expect(h).toMatch(/<p class="[^"]*text-sm[^"]*">공개된 시간표 기준입니다/);
    for (const bad of ['var(--color-', 'rounded-xl']) expect(h).not.toContain(bad);
  });
  it('info: 정보 행, truncate 없음 / 빈 행이면 null', …);
  it('neighborhood: 타일 border-fill, 각주 13px / 타일 0개면 null', …);
  it('hero: eyebrow 약국 · 2015년 개설, 💊 없음', …);
  it('TodayBadge 소스: Badge brand 톤 + data-today', () => {
    const s = readFileSync(join(process.cwd(), 'app/(public)/medical/pharmacy/[sigunguCode]/[id]/_components/today-badge.tsx'), 'utf8');
    expect(s).toContain('tone="brand"'); expect(s).toContain('data-today'); expect(s).not.toContain('var(--color-');
  });
  ```
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/facility-detail-pharmacy-ssr.test.ts tests/components/facility-detail-pages-structure.test.ts` → FAIL
- [ ] **Step 3: 구현** — Interfaces대로 바꾼다. `pharmacy-hours-ssr.test.ts`의 단언 2줄을 위와 같이 바꾼다.
- [ ] **Step 4: 통과 확인** — Step 2 명령 + `pnpm exec dotenv -e .env.test -- vitest run tests/components/pharmacy-hours-ssr.test.ts` → PASS
- [ ] **Step 5: 커밋**
  ```bash
  git add 'app/(public)/medical/pharmacy/[sigunguCode]/[id]' tests/components/facility-detail-pharmacy-ssr.test.ts tests/components/facility-detail-pages-structure.test.ts tests/components/pharmacy-hours-ssr.test.ts
  git commit -m "feat(facility-detail): 약국 상세 B안 셸, 오늘 배지 brand-soft

  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
  ```

### Task 4: 어린이집·학교 상세 — 히어로(정원 막대)·정보·시설·보육/교육환경·접이식 섹션·근처 어린이집·사이드바, 페이지 2개

**Files:**
- Modify: `components/ui/details-card.tsx`
- Modify: `app/(public)/childcare/[sigunguCode]/[id]/_components/` 9개 — `childcare-hero.tsx`, `childcare-info.tsx`, `childcare-facility.tsx`, `childcare-care-env.tsx`, `childcare-age-breakdown.tsx`, `childcare-wait-list.tsx`, `childcare-staff.tsx`, `nearby-childcare.tsx`, `childcare-detail-sidebar.tsx`, 그리고 `page.tsx`
- Modify: `app/(public)/school/[sigunguCode]/[id]/_components/` 4개 — `school-hero.tsx`, `school-info.tsx`, `school-edu-env.tsx`, `school-detail-sidebar.tsx`, 그리고 `page.tsx`
- Test: `tests/components/facility-detail-childcare-school-ssr.test.ts`(신규), 구조 테스트 `DONE`에 `'childcare'`·`'school'`

**Interfaces:**
- Consumes: Task 1 셸·상수.
- Produces: `ChildcareHero(p: { item: Childcare; breadcrumb: BreadcrumbItem[] })`, `SchoolHero(p: { school: School; breadcrumb: BreadcrumbItem[]; nowYear?: number })`. 기존 `school-detail-ssr`는 `breadcrumb` 없이 `SchoolHero`를 부르므로 `breadcrumb`는 선택(`= []`)으로 둔다. 빈 배열이면 빵부스러기를 그리지 않는다(Task 1 동작).
- `DetailsCard`(동작 불변: `useRef`·`useEffect`·`matchMedia`·`open` 초기값) 결정 사항:
  - `<details>`는 `scroll-mt-24 mt-2.5 border-y border-line bg-surface px-4 py-5 md:mt-9 md:border-0 md:bg-transparent md:p-0`이다(`Section`과 같은 바깥 모양).
  - `<summary>`는 `flex cursor-pointer list-none items-center justify-between gap-3 md:mb-3.5 md:cursor-default md:pointer-events-none`다. 그 안의 h2는 `text-[19px] font-bold tracking-[-0.01em] text-ink md:text-xl`, 요약은 `min-w-0 truncate text-[13px] text-muted md:hidden`, ▾는 `text-muted`다.
  - 본문은 `<div className="mt-3 md:mt-0 md:rounded-section md:border md:border-line md:bg-surface md:p-6">`다.
- `ChildcareHero` 결정 사항:
  - 배지 줄(`badges`)에 `Badge tone="blue"`(유형)·`gray`(휴지)·`green`(재개)을 둔다. 톤은 그대로다.
  - 메타는 📍·📞·🔗 홈페이지 링크다. `line-clamp-2`와 👶 타일은 뺀다.
  - `stats`는 `capacity != null`일 때만 넘긴다. 내용은 `<div>` 하나다. 위 줄은 `flex items-baseline justify-between gap-3 text-sm`이고, 왼쪽에 `font-bold text-ink` "정원 대비 현원", 오른쪽에 `tabular-nums text-ink-sub` 값(문구 그대로)을 둔다. 아래 막대는 `mt-1.5 h-2.5 overflow-hidden rounded-full bg-fill` 안에 `h-full rounded-full bg-brand transition-[width]`(style width 그대로)다.
- `SchoolHero`: 배지 4종의 톤은 그대로다. 메타는 📍 주소, `개교 N년`/`올해 개교`(`font-semibold text-ink`, brand 아님: 링크가 아니다), 📞, 🔗 홈페이지 링크(`text-brand`)다. 🏫 타일은 뺀다.
- `ChildcareInfo`·`SchoolInfo`: `DetailSection id="info"`(제목 `기본 정보`/`학교 정보` 그대로), `INFO_GRID`/`INFO_ROW`/`INFO_LABEL`/`INFO_VALUE`. 어린이집 값의 `truncate`·`title`은 지운다.
- `ChildcareFacility`: `DetailSection id="facility" title="시설"`, `grid grid-cols-2 gap-3 sm:grid-cols-4`, 타일 `TILE text-center`, 라벨 `TILE_LABEL`, 값 `text-base font-bold text-ink`.
- `ChildcareCareEnv`·`SchoolEduEnv`: `DetailSection id="care-env"`/`id="edu-env"`(제목 그대로). 부제 `p`는 `caption`으로 옮긴다. 조건부 부제가 없을 때 쓰던 `mt-3` 분기는 지운다. 블록은 `grid grid-cols-1 gap-3 sm:grid-cols-2`이다. 타일과 범위 막대는 상수를 쓴다(중앙값 `bg-ink` 유지). 학생 수 막대는 마지막 해 `bg-brand`, 나머지 `bg-muted`, 학년 막대 트랙은 `BAR_TRACK`이다. 주의 목록은 `NOTE_LIST`, 출처는 `FOOT_NOTE`다. 어린이집 `SourceCaption`의 `className="mt-1"`은 유지한다. `SchoolEduEnv`에 지금 `id`가 없으면 `edu-env`를 새로 단다.
- `ChildcareAgeBreakdown`:
  - 빈 상태 블록은 `DetailSection titleId="age-breakdown-h" title="연령별 현황"`(id 없음 유지)이고, 안의 문장은 `text-sm text-muted`다.
  - 표 결정 사항:
    - 바깥 테두리 상자는 뺀다.
    - `thead`는 배경 없이 `th`를 `border-b border-line px-3 py-2 text-[13px] font-semibold text-muted`로 둔다.
    - 행은 `border-t border-fill`, 숫자 칸은 `tabular-nums`(`font-mono` 대체)다.
    - 합계 행은 `bg-fill-subtle font-bold`이고, `<tr>`·`합계` 셀 구조는 그대로 둔다.
    - 표는 `overflow-x-auto`로 감싼다.
- `ChildcareWaitList`·`ChildcareStaff`: `DetailsCard` 그대로 쓴다. 항목 `li`는 `flex min-w-0 items-center justify-between gap-2 rounded-card border border-fill px-3 py-2`이다. 라벨은 `text-ink-sub`, 값은 `font-bold text-ink tabular-nums`이고, h3는 `text-[15px] font-bold text-ink`다.
- `NearbyChildcare`는 `DetailSection id="nearby-childcare" title="근처 어린이집 (1km)"`로 바꾼다. 행은 `border-t border-fill first:border-t-0`이고, 👶 타일은 뺀다. 이름 링크는 `font-semibold text-ink hover:text-brand break-words`다. 거리는 sky-soft 알약에서 `ml-2 text-[13px] text-muted tabular-nums` 캡션으로 바꾼다. 보조 줄은 `text-[13px] text-muted`이고 `truncate`는 지운다. `SourceCaption`은 블록 안에 둔다.
- 사이드바 2종은 `FacilitySidebar`에 다음을 넘긴다. `anchors`는 지금 `ANCHORS` 그대로이고, `list: { title: '같은 지역 다른 어린이집'|'같은 지역 다른 학교', items: label 이름(글머리 `· ` 없이), more: { href: basePath, label: '지역 어린이집 전체 보기 →'|'지역 학교 전체 보기 →' } }`다.
- 페이지 2개는 Task 2와 같은 패턴이다. 빵부스러기는 `홈 › 어린이집찾기|학교찾기 › {regionDisplay.fullName}(basePath) › {이름}`이다.

- [ ] **Step 1: 실패하는 테스트 작성** — `facility-detail-childcare-school-ssr.test.ts`. 픽스처는 `childcare-care-env-ssr`·`childcare-age-breakdown-ssr`·`childcare-staff-ssr`·`school-detail-ssr`·`school-edu-env-ssr`에서 복사한다.
  ```ts
  it('DetailsCard: details 바깥은 Section 모양, 본문 div가 md 블록, 요약 13px', () => {
    const h = r(createElement(DetailsCard, { id: 'staff', title: '교직원', summary: '총 7명', children: 'B' }));
    expect(h).toMatch(/^<details id="staff" class="scroll-mt-24 mt-2.5 border-y border-line bg-surface px-4 py-5 md:mt-9 md:border-0 md:bg-transparent md:p-0">/);
    expect(h).toMatch(/<summary class="[^"]*md:pointer-events-none[^"]*"><h2 class="text-\[19px\][^"]*text-ink md:text-xl">교직원<\/h2>/);
    expect(h).toContain('text-[13px] text-muted md:hidden">총 7명<');
    expect(h).toContain('<div class="mt-3 md:mt-0 md:rounded-section md:border md:border-line md:bg-surface md:p-6">B</div>');
    expect(h).not.toContain('var(--color-');
  });
  it('ChildcareHero: 배지 줄·정원 막대 stats / 정원 없으면 수치 띠 없음, 👶 없음', …);   // '정원 대비 현원', 'bg-brand', 'bg-fill', 'rounded-full'; capacity: null → 'border-t border-fill' 없음
  it('SchoolHero: 개교 N년 ink, 일반고 배지, breadcrumb 없으면 nav 없음', …);   // nowYear 고정, '>일반고<', /font-semibold text-ink">개교 \d+년</, '<nav' 없음
  it('Info 2종: id="info", 정보 행 border-fill, truncate 없음, 제목 그대로', …);   // '>기본 정보</h2>', '>학교 정보</h2>'
  it('CareEnv·EduEnv: 캡션, 타일 border-fill, 중앙값 bg-ink, 주의 목록 text-sm', …);   // 기존 정규식 /<ul class="[^"]*text-sm[^"]*"><li>정원과 현원/ 재사용
  it('AgeBreakdown: 합계 행 유지, th 13px muted, tabular-nums, font-mono 없음', …);
  it('NearbyChildcare: id·제목 그대로, 타일·truncate 없음 / 빈 목록 null', …);
  it('사이드바 2종: 바로가기 앵커 그대로 + 목록 글머리 없음 + 전체 보기', …);   // href="#age-breakdown", '지역 어린이집 전체 보기 →', not '>· '
  ```
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/facility-detail-childcare-school-ssr.test.ts tests/components/facility-detail-pages-structure.test.ts` → FAIL
- [ ] **Step 3: 구현** — Interfaces대로 바꾼다. 먼저 `grep -rn "DetailsCard" app components` 결과가 어린이집 3개 파일뿐인지 확인한다. 다른 사용처가 있으면 멈추고 보고한다.
- [ ] **Step 4: 통과 확인** — Step 2 명령 + `pnpm exec dotenv -e .env.test -- vitest run tests/components/childcare-care-env-ssr.test.ts tests/components/childcare-age-breakdown-ssr.test.ts tests/components/childcare-staff-ssr.test.ts tests/components/school-detail-ssr.test.ts tests/components/school-edu-env-ssr.test.ts tests/components/facility-detail-shell-ssr.test.ts` → 전부 PASS
- [ ] **Step 5: 커밋**
  ```bash
  git add components/ui/details-card.tsx 'app/(public)/childcare/[sigunguCode]/[id]' 'app/(public)/school/[sigunguCode]/[id]' tests/components/facility-detail-childcare-school-ssr.test.ts tests/components/facility-detail-pages-structure.test.ts
  git commit -m "feat(facility-detail): 어린이집·학교 상세 B안 셸, 접이식 섹션 블록화

  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
  ```

### Task 5: 도시인프라(주차장·공원)·충전소 상세 + 시설 상세 390 e2e

**Files:**
- Modify: `app/(public)/urban/[category]/_components/` 안 `urban-hero.tsx`, `urban-info.tsx`, `park-info.tsx`, `park-catchment.tsx`, `park-facilities.tsx`, `parking-hours-table.tsx`, `parking-fee-grid.tsx`, `parking-fee-compare.tsx`, `parking-extras.tsx`, `urban-detail-sidebar.tsx`(목록용 `urban-card`·`park-card`·`urban-filter-panel`·`urban-mobile-filter-sheet`·`urban-pagination`은 건드리지 않는다)
- Modify: `app/(public)/urban/[category]/[id]/page.tsx`
- Modify: `app/(public)/urban/charger/[id]/_components/` 4개 — `charger-hero.tsx`, `charger-access-notice.tsx`, `charger-status-table.tsx`, `charger-guide.tsx`, 그리고 `app/(public)/urban/charger/[id]/page.tsx`
- Create: `tests/e2e/facility-detail.spec.ts`
- Test: `tests/components/facility-detail-urban-ssr.test.ts`(신규), 구조 테스트 `DONE`에 `'urban'`·`'charger'`

**Interfaces:**
- Consumes: Task 1 셸·상수.
- Produces: `UrbanHero(p: { item; def; summaryLine?; breadcrumb?: BreadcrumbItem[] })`, `ChargerHero(p: { item; breadcrumb?: BreadcrumbItem[] })`. `breadcrumb`가 선택인 이유는 기존 `park-detail-ssr`가 넘기지 않기 때문이다.
- `UrbanHero` 결정 사항:
  - 배지 줄의 톤과 문구는 그대로다(`⏰ 24시간`·`♿장애인전용`·`운영시간 미상`).
  - 메타는 📍 주소, `구획 N면`, `단속 X`다.
  - `summaryLine`이 있으면 `stats={<p className="text-[15px] font-bold text-ink">{summaryLine}</p>}`이고, 없으면 `undefined`다.
  - `def.emoji` 타일은 뺀다.
- `ChargerHero`: 배지(`급속`/완속 톤·`N기`·`이용 제한`)와 메타(📍·운영기관)는 그대로이고, ⚡ 타일은 뺀다.
- `ChargerAccessNotice`(`return null` 조건 불변): `role="note"`이고, 클래스는 `mt-2.5 border-y-2 border-danger bg-surface px-4 py-4 md:mt-0 md:rounded-card md:border-2 md:px-5`다. 제목은 `text-base font-bold text-ink`, 본문은 `text-sm text-ink`다. 페이지에서는 레이아웃 `<main>`의 **첫 자식**으로 옮긴다. 지금처럼 "카드보다 먼저"이고, 사이드바 열 위가 아니라 본문 열 위다.
- 섹션 7종을 `DetailSection`으로 바꾼다. 제목·id는 그대로다.
  - `UrbanInfo`(`id="info"`, `{def.label} 기본정보`)와 `ParkInfo`(`공원 기본정보`, 주소 행 `sm:col-span-2`)는 정보 행 상수를 쓴다.
  - `ParkingHoursTable`(`id="hours"`):
    - 운영 요일 줄은 `<Badge tone="brand" className="mb-3">운영 요일: …</Badge>`다.
    - 표 행은 `border-b border-fill last:border-b-0`, `th`는 `text-ink-sub`, `td`는 `font-semibold text-ink`다.
  - `ParkingFeeGrid`(`id="fee"`, 세 분기 모두):
    - 무료 상자는 `rounded-card bg-brand-soft p-6 text-center`, `무료`는 `text-3xl font-black text-brand-strong`다.
    - 안내 문장은 `mt-1 text-sm text-ink-sub`다(12px → 14px, 읽는 문장).
    - 점선 빈 상자는 `rounded-card border border-dashed border-line`이다.
    - 요금 타일은 `TILE`이고 값은 `text-lg font-bold text-ink`다.
    - `결제수단` 줄은 `FOOT_NOTE`다.
  - `ParkingFeeCompare`(`id="fee-compare"`)와 `ChargerGuide`(`id="guide"`)는 타일 `TILE`·각주 `FOOT_NOTE`·`dl` 정보 행을 쓴다.
  - `ParkingExtras`(`id="extras"`, `'use client'`, 접기 동작 불변):
    - 특기사항 상자는 `rounded-card bg-fill-subtle p-4 text-sm text-ink`이고, 라벨은 `text-[13px] font-bold text-muted`다.
    - "더보기" 버튼은 `mt-2 text-sm font-semibold text-brand`다.
  - `ParkCatchment`(`id="catchment"`, 부제 → `caption`)는 타일·범위 막대 상수(중앙값 `bg-ink`)와 `NOTE_LIST`·`FOOT_NOTE`를 쓴다.
  - `ParkFacilities`(`id="facilities"`)의 그룹 타일은 `TILE`이다. 그룹 h3는 `text-sm font-bold text-ink`, 시설 칩은 `TAG`다.
- `ChargerStatusTable`(`'use client'`, 조회 상태 기계 불변) 결정 사항:
  - `DetailSection id="status" titleId="status-h" title="⚡ 충전기 현황" caption={loaded && lastUpdated ? `업데이트: ${lastUpdated}` : undefined}`를 쓴다.
  - 행은 `border-t border-fill first:border-t-0`, 형식·kW는 `text-[13px] text-muted`다.
  - 버튼은 `rounded-field bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-strong disabled:opacity-60`이다.
  - 오류·빈 문장은 `text-sm text-ink`이고, 빈 상자는 `rounded-card bg-fill-subtle px-4 py-3`이다.
- `UrbanDetailSidebar`는 `FacilitySidebar`에 다음을 넘긴다. `anchors`(기본값·`PARK_ANCHORS`·`CHARGER_ANCHORS` 그대로)와 `list: { title: `같은 지역 다른 ${def.label}`, items: (prefetch false, 글머리 없음), more: { href: regionListHref, label: `지역 ${def.label} 전체 →` } }`이다.
- 두 페이지는 Task 2 패턴을 따른다. 좌표가 없을 때의 안내 `Card`는 `<Block standalone className="md:mt-9 md:p-6"><p className="py-6 text-center text-sm text-muted">{같은 문구}</p></Block>`이다. 공원 JSON-LD 조건(`isPark &&`)은 그대로 둔다. 빵부스러기는 지금 인라인 `nav` 항목 그대로이고, 지역 항목은 `region`이 있을 때만 넣는다.
- e2e `tests/e2e/facility-detail.spec.ts` 결정 사항:
  - 공통 설정은 `test.setTimeout(60_000)`이다. 대상마다 `page.setViewportSize({ width: 390, height: 844 })`로 이동한 뒤 h1이 보이는지와 `scrollWidth === 390`을 확인한다.
  - 대상 다섯 곳:
    - 학교: `/school/11710`에서 `a:has(article):has-text("E2E 해솔고등학교")`를 클릭한다.
    - 어린이집: `/childcare/11710?q=E2E`에서 첫 `article`을 클릭한다.
    - 공원: `/urban/park?sido=서울&q=e2e 시설공원`에서 첫 `a:has(article)`을 클릭한다.
    - 주차장: `prisma.parking.findFirst({ where: { sourceId: 'E2E-PRK-1' } })`로 찾은 상세다.
    - 충전소: `prisma.evCharger.findFirst({ where: { sourceId: 'UT-E2E-CHG' } })`로 찾은 상세다.
  - 데스크톱 1건: 1280×800에서 주차장 상세의 `aside` 안 `바로가기`가 보이고, `a[href="#hours"]` 클릭 후 URL이 `/#hours$/`인지 확인한다.

- [ ] **Step 1: 실패하는 테스트 작성** — `facility-detail-urban-ssr.test.ts`. 픽스처는 `park-detail-ssr`·`park-catchment-ssr`·`charger-detail-ssr`·`charger-status-ssr`(fetch `vi.mock` 그대로)에서 복사한다.
  ```ts
  it('UrbanHero: 요약 줄은 stats 띠(ink), 이모지 타일 없음 / 요약 없으면 띠 없음', …);   // '면적 58,462 ㎡ · 축구장 약 8개 크기 · 2016년 지정', /border-t border-fill[^"]*"><p class="text-\[15px\] font-bold text-ink">/
  it.each([['ParkingHoursTable','hours','운영시간'],['ParkingFeeGrid','fee','요금'],['ParkingExtras','extras','부대정보'],['ParkInfo','info','공원 기본정보'],['ParkFacilities','facilities','공원 시설'],['ParkCatchment','catchment', /생활권과 시설/],['UrbanInfo','info','주차장 기본정보']])('%s: DetailSection id·제목 그대로, var() 없음', …);
  it('ParkingFeeGrid 무료: brand-soft 상자 + 안내 14px', …);   // 'bg-brand-soft', 'text-brand-strong', /text-sm text-ink-sub">무료 주차 — /
  it('ChargerStatusTable: id="status", 버튼 bg-brand, 행 border-fill', …);   // '현재 충전 상태 보기', '01번'
  it('ChargerAccessNotice: role=note, border-danger / 제한 없으면 ""', …);
  it('UrbanDetailSidebar: 앵커(#hours·#fee·#extras) + 같은 지역 다른 주차장 + 지역 주차장 전체 →', …);
  ```
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/facility-detail-urban-ssr.test.ts tests/components/facility-detail-pages-structure.test.ts` → FAIL
- [ ] **Step 3: 구현** — Interfaces대로 바꾼다. `grep -rn "UrbanHero\|UrbanInfo\|UrbanDetailSidebar" app`으로 사용처가 두 상세 페이지뿐인지 확인한다.
- [ ] **Step 4: 통과 확인** — Step 2 명령 + `pnpm exec dotenv -e .env.test -- vitest run tests/components/park-detail-ssr.test.ts tests/components/park-catchment-ssr.test.ts tests/components/charger-detail-ssr.test.ts tests/components/charger-status-ssr.test.ts` → PASS. 이어서 `pnpm seed:e2e && pnpm exec dotenv -e .env.test -- playwright test tests/e2e/facility-detail.spec.ts tests/e2e/urban-parking-detail.spec.ts tests/e2e/urban-park-detail.spec.ts tests/e2e/school-detail.spec.ts tests/e2e/childcare.spec.ts --workers=1` → PASS
- [ ] **Step 5: 커밋**
  ```bash
  git add 'app/(public)/urban/[category]/[id]/page.tsx' 'app/(public)/urban/[category]/_components/'{urban-hero,urban-info,park-info,park-catchment,park-facilities,parking-hours-table,parking-fee-grid,parking-fee-compare,parking-extras,urban-detail-sidebar}.tsx 'app/(public)/urban/charger/[id]' tests/components/facility-detail-urban-ssr.test.ts tests/components/facility-detail-pages-structure.test.ts tests/e2e/facility-detail.spec.ts
  git commit -m "feat(facility-detail): 주차장·공원·충전소 상세 B안 셸, 시설 상세 390 e2e

  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
  ```

### Task 6: 상권·편의 상세(비공개) — 히어로·시장 한눈에·정보·취급 품목·사이드바, 페이지

**Files:**
- Modify: `app/(public)/amenity/[category]/_components/` 안 `amenity-hero.tsx`, `amenity-info.tsx`, `market-overview.tsx`, `market-products.tsx`, `amenity-detail-sidebar.tsx`(목록용 `amenity-card`·`-filter-panel`·`-mobile-filter-sheet`·`-pagination`은 건드리지 않는다)
- Modify: `app/(public)/amenity/[category]/[id]/page.tsx`
- Test: `tests/components/facility-detail-amenity-ssr.test.ts`(신규), 구조 테스트 `DONE`에 `'amenity'`

**Interfaces:**
- Consumes: Task 1 셸·상수, Task 5의 히어로 `summaryLine` → `stats` 규칙.
- Produces: `AmenityHero(p: { item; def; summaryLine?; breadcrumb?: BreadcrumbItem[] })`.
- `AmenityHero`: 제목은 `displayAmenityName(item, def)` 그대로다. 배지는 `def.label`(blue)과 요약(gray)이고, 메타는 📍 주소다. `summaryLine`은 `stats`(Task 5와 같은 `<p>`)로 넣고, 타일은 뺀다.
- `AmenityInfo`: `DetailSection id="info" title={`${def.label} 정보`}`, 정보 행 상수. 링크 값은 `text-brand hover:underline break-words`(`truncate` 삭제).
- `MarketOverview`(`id="market-overview"`, `시장 한눈에`)는 `grid grid-cols-2 gap-3 sm:grid-cols-4`, 타일 `TILE`, 각주 `FOOT_NOTE`를 쓴다. `MarketProducts`(`id="market-products"`, `취급 품목`)의 칩은 `TAG`다.
- `AmenityDetailSidebar`는 `FacilitySidebar`에 `anchors`(그대로)와 `list: { title: `같은 지역 다른 ${def.label}`, items: label displayAmenityName(it, def), prefetch false, more: `지역 ${def.label} 전체 →` }`를 넘긴다.
- 페이지는 Task 5 패턴(좌표 없음 안내 `Block standalone`)을 따른다. FAQ는 지금처럼 없다.

- [ ] **Step 1: 실패하는 테스트 작성** — `facility-detail-amenity-ssr.test.ts`. 픽스처는 `amenity-hero-ssr`·`amenity-detail-sidebar-ssr`·`market-overview-ssr`에서 복사한다. 확인할 것은 다음과 같다. 히어로가 `'미니스톱 서울역점'`을 h1에 담고 타일이 없다. 사이드바가 `'미니스톱 서울역점'`을 글머리 없이 보여 주고 `'지역 편의점 전체 →'`가 있다. `MarketOverview`·`MarketProducts`·`AmenityInfo`의 id·제목이 그대로이고, `var(--color-`·`rounded-2xl`이 없다.
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/facility-detail-amenity-ssr.test.ts tests/components/facility-detail-pages-structure.test.ts` → FAIL
- [ ] **Step 3: 구현** — Interfaces대로 바꾼다.
- [ ] **Step 4: 통과 확인** — Step 2 명령 + `pnpm exec dotenv -e .env.test -- vitest run tests/components/amenity-hero-ssr.test.ts tests/components/amenity-detail-sidebar-ssr.test.ts tests/components/market-overview-ssr.test.ts` → PASS
- [ ] **Step 5: 커밋**
  ```bash
  git add 'app/(public)/amenity/[category]/[id]/page.tsx' 'app/(public)/amenity/[category]/_components/'{amenity-hero,amenity-info,market-overview,market-products,amenity-detail-sidebar}.tsx tests/components/facility-detail-amenity-ssr.test.ts tests/components/facility-detail-pages-structure.test.ts
  git commit -m "feat(facility-detail): 상권·편의 상세 B안 셸(비공개 라우트)

  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
  ```

### Task 7: 전체 검증(스펙 §6)

**Files:** 코드 변경은 없다. 실패하면 원인 태스크로 돌아가 고친다.

- [ ] **Step 1: 정적 검사** — `pnpm lint && pnpm exec tsc --noEmit` → 0 errors. 이어서 `grep -rn "var(--color-\|rounded-2xl\|bg-white\|text-green-600\|text-red-500\|font-mono" 'app/(public)/medical/hospital/[sigunguCode]/[id]' 'app/(public)/medical/pharmacy/[sigunguCode]/[id]' 'app/(public)/childcare/[sigunguCode]/[id]' 'app/(public)/school/[sigunguCode]/[id]' 'app/(public)/urban/charger/[id]' 'app/(public)/urban/[category]/[id]' 'app/(public)/amenity/[category]/[id]' components/ui/details-card.tsx 'app/(public)/_components/facility-detail-'*`를 돌린다. 결과는 0건이어야 한다. `urban/[category]/_components`·`amenity/[category]/_components`는 Task 5·6에서 바꾼 파일만 본다.
- [ ] **Step 2: 유닛·통합** — `pnpm test` → 전부 PASS. briefing 병렬 집계 flake(기존부터 남아 있음)는 단독으로 다시 돌려 구분한다.
- [ ] **Step 3: 빌드** — `pnpm build` → 성공해야 한다. ci.yml에 build가 없어 빌드 오류는 여기서만 잡힌다. 클라이언트 컴포넌트(`hospital-summary-cards`·`hospital-tabs`·`details-card`·`charger-status-table`·`parking-extras`·`today-badge`)가 서버 전용 모듈을 끌어오지 않는지도 여기서 드러난다.
- [ ] **Step 4: e2e** — `pnpm seed:e2e && pnpm test:e2e:local` → 전부 PASS. `facility-detail`(새 390 5개 + 바로가기), `school-detail`, `childcare`, `urban-park-detail`, `urban-parking-detail`, `subway`, `subscription-*`(주변 아파트 기본 variant)를 특히 본다. 실패하면 셀렉터를 역할·텍스트 기준으로 고친다. 문구는 바꾸지 않는다.
- [ ] **Step 5: 실데이터 스크린샷** — 운영 DB 읽기 전용 터널로 로컬 dev를 띄운다. 절차는 메모리 `feedback_readonly_tunnel_qa`를 따른다. env 파일은 `.env.qa.local`이고, 시작 전에 UPDATE가 25006으로 막히는지 확인한다. Playwright MCP로 다음 7곳을 **1280·1024·768·390**에서 전체 페이지로 찍는다. 늘찬병원 상세(`/medical/hospital?q=늘찬병원`에서 진입), 약국 상세 1곳, `/childcare/11710`의 어린이집 1곳(대기·교직원 있는 곳), `/school/11680`의 고등학교 1곳, 서울 공원 1곳(요약 줄 있는 곳), 서울 주차장 1곳, 충전소 1곳(이용 제한 있는 곳)이다. 늘찬병원 두 장(1280·390)은 시안 두 파일과 나란히 비교한다. `/amenity/*`는 비공개(404)라 찍지 않는다.
  - 확인 항목:
    - (a) 390에서 7곳 모두 `document.scrollingElement.scrollWidth === 390`이다. 긴 주소·긴 이름이 줄바꿈되고, 병원 세그먼트 3칸이 한 줄에 들어간다. 넘치면 Task 2로 돌아가 탭 라벨 처리를 사용자에게 묻는다(문구 결정이다).
    - (b) 병원 핵심 수치는 1280·1024에서 5칸 한 줄이고, 768에서 `09:00 ~ 18:00`이 칸 안에서 줄바꿈된다. 390에서는 2열이고 다섯째 칸이 전폭이다.
    - (c) 1024부터 사이드바가 오른쪽 280px에 붙어 따라 내려온다(sticky). 768에서는 본문 아래 한 열이다. 1280×800에서 어린이집 바로가기 7개 + 같은 지역 목록이 화면보다 길면 사이드바 안에서 스크롤된다.
    - (d) 바로가기 링크가 모두 해당 섹션으로 이동한다(어린이집 `#age-breakdown`·`#wait-list`·`#staff`, 주차장 `#hours`·`#fee`·`#extras`, 충전소 `#status`, 공통 `#map`·`#apt`·`#poi`).
    - (e) 병원 세그먼트 전환, 어린이집 접이식 섹션(390 접힘/1280 펼침), 약국 오늘 행 강조, 충전소 "현재 충전 상태 보기", 주차장 특기사항 더보기가 지금과 같게 동작한다.
    - (f) 다른 템플릿이 바뀌지 않았는지 본다. 청약 상세 1곳의 "주변 아파트 실거래가" 카드, `/apt/{id}` 상세, `/medical/hospital` 목록을 1280에서 한 장씩 확인한다.
  - 키보드: 빵부스러기, 전화 링크, 세그먼트(`aria-pressed`), 바로가기, 같은 지역 목록, 접이식 `summary`를 Tab으로 이동한다. 포커스 링이 보이는지 확인한다.
  - 끝나면 터널과 dev 서버를 끄고 `.env.qa.local`을 지운다.
- [ ] **Step 6: 대비** — Playwright `getComputedStyle`로 실제 색을 읽고 대비를 계산한다. 대상 쌍은 다음과 같다.
  - eyebrow `brand`/`surface`(5.87)
  - 수치 라벨·캡션 `muted`/`surface`(5.11)
  - 정보 행 라벨·주의 목록 `ink-sub`/`surface`
  - 세그먼트 비선택 `ink-sub`/`fill`(6.52)
  - 태그·칩 `ink-sub`/`fill`(6.52)
  - 오늘 배지·운영 요일 `brand-strong`/`brand-soft`(7.45)
  - 응급실 운영 `deal-jeonse`/`surface`, 미운영 `danger`/`surface`(5.33)
  - 약국 표 흐린 글자 `ink-sub`/`fill`(오늘 행)
  - 무료 `brand-strong`/`brand-soft`
  - 충전 버튼 흰 글자/`brand`(5.87)
  - 메인 출처 `muted`/`fill-subtle`

  4.5 이상인지 PR 본문에 적는다. §2.1 표에 있는 쌍은 표 값을 인용하고, 없는 쌍(`deal-jeonse`/`surface`, `muted`/`fill-subtle`, `ink-sub`/`surface`)은 계산값을 적는다.
- [ ] **Step 7: 결과 보고** — 스크린샷(시안 대조 포함)과 위 체크 결과를 사용자에게 보고하고 승인을 기다린다. PR은 base `feat/design-b-facility-list`로 연다. 머지는 곧 배포이므로 앞 PR(#385·#386·PR5) 머지·rebase와 사용자 승인 전에는 머지하지 않는다.

---

## 시안과 다른 문구(운영 유지) — 컨트롤러 결정용

| # | 위치 | 시안 | 운영(유지) |
|---|---|---|---|
| 1 | 모바일 빵부스러기 | `의료시설 › 병원·의원 › 중랑구`(홈·이름 없음) | `홈 › 의료시설 › 병원·의원 › 중랑구 › 늘찬병원`(데스크톱과 같음) |
| 2 | 히어로 메타 아이콘 | 선형 SVG(위치·전화) | `📍 주소` · `📞 전화` · `🌐 홈페이지`(PR11에서 교체) |
| 3 | 핵심 수치 라벨(모바일) | `병상 · 일반병상`, `주차 · 무료`(라벨에 합침) | 라벨 `병상`/`주차` + 값 아래 보조 줄 `일반병상 기준`/`무료`(데스크톱과 같음). 응급실 둘 다 운영이면 `24시간` 보조 줄 |
| 4 | 병원 탭 | 블록 밖 제목 `병원 정보` + 세그먼트 `진료정보`·`시설·장비`·`운영·교통` | 제목 없음(세그먼트 접근 이름만 `병원 정보`), 라벨 `🩺 진료정보`·`🏥 시설·장비`·`🕐 운영·교통` |
| 5 | 진료정보 탭 | `의사 인력 (자격별)` 한 줄, `진료과목 6개`, `의료진 구성 · 물리치료사 6명` 행, `건강보험 7등급 · 의료급여 7등급` 한 줄 | `의사 인력 (자격별)` 소제목 + 자격별 행, `진료과목 (6개)`, 의료진 구성 칩, 간호등급 유형별 행(`N등급`) |
| 6 | 진료환경 | 진료시간 범위 막대 + 요일 표(`요일·시간대 / 이곳 / 시간 공개 13곳 중`), 하단 출처 줄 축약 | 막대 4줄(`그룹 최저`·`이곳`·`그룹 중앙값`·`그룹 최고`) + 칩 `토요일 진료 시간 공개 13곳 중 92%`, 출처 줄 전체(`…같은 종별(의원은 이름에 든 진료과까지)`) |
| 7 | 주변 아파트 실거래가 | 제목 이모지 없음, `매매`/`전세` 태그 + 값, `… 외 5곳`/`6곳 더 보기` | `🏠 주변 아파트 실거래가` + 캡션 `반경 1km`(운영은 제목 안 `· 반경 1km`), 매매가 + `전세 X`, 더보기 없음 |
| 8 | 근처 지하철역 | 제목 `근처 지하철역`, 캡션 `반경 800m · 가까운 순 · 1개 역 · 최단 697m` | PR4 section variant 그대로(`🚇 근처 지하철역`, 캡션 `반경 800m · 가까운 순`, 요약 칩) |
| 9 | 주변 생활 인프라 | 카테고리 세그먼트(`병원 12+ · 115m` …) + 한 목록 + `7곳 더보기` | PR4 section variant 그대로(카테고리 상자 2열, 상자별 더보기·모달) |
| 10 | 관련 가이드·FAQ 액션 | `전체 보기 ›`(둘 다) | 가이드 `전체 보기 →`(PR4), FAQ 액션 없음(PR3 block). 질문은 운영 문항(`늘찬병원은 어떤 진료과가 있나요?` 등, 모바일 축약 없음) |
| 11 | 사이드바 더보기 | `이 지역 병원 더보기 ›` | `이 지역 병원 더보기 →` / `지역 어린이집 전체 보기 →` 등 지금 문구 |
| 12 | 메인 데이터 출처 | 데스크톱 사이드바 두 번째 블록, `전체 병원·약국 정보` | 본문 끝 자리(PR4 결정과 같음), 레지스트리 데이터셋 문구 |
| 13 | 모바일 끝 순서 | FAQ → 같은 지역 병원 → 메인 출처 | FAQ → 메인 출처 → 같은 지역 병원(사이드바가 본문 뒤, PR4 apt와 같음) |
| 14 | 출처 캡션 위치 | 병원 정보 블록 안 `출처: 건강보험심사평가원 · 자세히 보기` | 블록 아래 독립 줄(`px-4 md:px-1`). 앞 컴포넌트가 null이어도 출처가 남게 지금 위치 유지 |

표현만 바뀌고 문구는 그대로인 항목이 있다.
- 병원 종별·개원 줄은 히어로 위 회색 글자에서 brand eyebrow로 바뀐다. 약국 `약국 · N년 개설`도 같다.
- 시설 배지(어린이집 유형, 학교급·설립·공학·고교유형, 주차장 구분·요금·형태, 충전 속도·N기)는 h1 옆에서 설명 아래 태그 줄로 옮긴다.
- 공원·시장 요약 줄은 brand 굵은 글자에서 수치 띠의 ink 굵은 글자로 바뀐다.
- 어린이집 정원 막대는 soft 상자에서 수치 띠로, 학교 `개교 N년`은 brand에서 ink로 바뀐다.
- 진료과 전문의 수는 sky-soft 알약에서 13px 캡션으로, 근처 어린이집·주변 아파트 거리는 알약에서 13px 캡션으로 바뀐다.
- 응급실 초록/빨강은 `deal-jeonse`/`danger` 토큰으로 바뀐다.
- 약국 "오늘" 배지는 brand 면 흰 글자에서 brand-soft 면으로 바뀐다.
- 출처·각주·점심/휴진 메모 등 12px 줄은 13px로 커진다.

시안에서 들여오지 않거나 바꿔 들여오는 비문구 결정(컨트롤러 확인 권장, 구현은 진행):
- **이모지 장식 삭제:** 히어로 64px 타일 7종, 병원 수치 카드 아이콘 5개, 근처 어린이집 행 👶 타일, 사이드바 `· ` 글머리는 시안에 없는 레이아웃 장식이라 뺀다(PR4·PR5와 같은 기준). 문구 안 이모지는 PR11 몫이다.
- **충전소 이용 제한 안내 위치:** 지금은 히어로와 2열 그리드 사이에 전폭으로 있다. 앞으로는 본문 열 첫 줄로 들어간다. "카드보다 먼저 알린다"는 의도는 유지되고, 데스크톱에서 사이드바 위 폭만 줄어든다.
- **병원 수치 띠 경계:** 의사 수·병상·응급실·주차 정보가 모두 없고, 시간표만 있으며, 오늘이 휴진인 병원에서는 빈 수치 띠가 남는다(ISR 캐시 때문에 오늘 요일은 클라이언트에서 정한다). 사실상 없는 조합이라 받아들인다.
- **약국 기본 정보 `id="info"` 추가:** 화면 변화는 없고 다른 상세와 앵커를 맞추는 것이다. 바로가기는 추가하지 않는다.
- **`NearbyApartments` section variant:** 청약 상세(T6, PR7)도 같은 컴포넌트를 쓴다. PR7은 새 variant를 만들지 말고 이 `variant="section"`을 켜면 된다.
