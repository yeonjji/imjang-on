---
name: imjang-on
description: 공공데이터 부동산 정보를 신뢰할 수 있게 검색·탐색하는 통합 플랫폼
colors:
  bg: "#f4f5f7"
  surface: "#ffffff"
  fill: "#f2f4f6"
  fill-subtle: "#f9fafb"
  line: "#e5e8eb"
  ink: "#191f28"
  ink-sub: "#4e5968"
  muted: "#646f7c"
  brand: "#2b5bd7"
  brand-strong: "#1d44ae"
  brand-soft: "#ebf1ff"
  brand-line: "#c3d3f7"
  up: "#c2410c"
  danger: "#c9302c"
  deal-sale: "#1d44ae"
  deal-sale-bg: "#ebf1ff"
  deal-jeonse: "#0b6f68"
  deal-jeonse-bg: "#e3f6f4"
  deal-monthly: "#b23c0a"
  deal-monthly-bg: "#fff1e6"
  ptype-apt: "#1d44ae"
  ptype-apt-bg: "#ebf1ff"
  ptype-offi: "#5b3fc4"
  ptype-offi-bg: "#f1edfd"
  ptype-villa: "#0b6f68"
  ptype-villa-bg: "#e3f6f4"
  sub-today: "#b42318"
  sub-today-bg: "#fdecea"
  sub-d1: "#8a5300"
  sub-d1-bg: "#fff4d4"
  sub-open: "#1d44ae"
  sub-open-bg: "#ebf1ff"
  sub-start: "#18794e"
  sub-start-bg: "#e6f6ec"
  sub-upcoming: "#5b3fc4"
  sub-upcoming-bg: "#f1edfd"
  sub-closed: "#646f7c"
  sub-closed-bg: "#f2f4f6"
  loan-edu: "#a8174e"
  loan-edu-bg: "#fdeef4"
  loan-refi: "#3f5266"
  loan-refi-bg: "#eef2f6"
typography:
  display:
    fontFamily: "Pretendard, -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans KR', sans-serif"
    fontSize: "2.375rem"
    fontWeight: 800
    letterSpacing: "-0.035em"
  page-title:
    fontFamily: "Pretendard, sans-serif"
    fontSize: "2rem"
    fontWeight: 800
    letterSpacing: "-0.03em"
  section:
    fontFamily: "Pretendard, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
  title:
    fontFamily: "Pretendard, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 700
  body:
    fontFamily: "Pretendard, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.6
  body-sm:
    fontFamily: "Pretendard, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
  caption:
    fontFamily: "Pretendard, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 500
rounded:
  section: "20px"
  card: "14px"
  field: "10px"
  chip: "8px"
  tag: "6px"
spacing:
  card-padding: "24px"
  field-x: "16px"
  field-y: "10px"
components:
  button-primary:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.surface}"
    rounded: "{rounded.field}"
    padding: "10px 16px"
  button-primary-hover:
    backgroundColor: "{colors.brand-strong}"
    textColor: "{colors.surface}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    padding: "10px 16px"
  button-tertiary:
    backgroundColor: "{colors.fill}"
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    padding: "10px 16px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.muted}"
    rounded: "{rounded.field}"
    padding: "10px 16px"
  chip-active:
    backgroundColor: "{colors.brand-soft}"
    textColor: "{colors.brand-strong}"
    rounded: "{rounded.chip}"
    padding: "6px 12px"
  chip-inactive:
    backgroundColor: "{colors.fill}"
    textColor: "{colors.ink-sub}"
    rounded: "{rounded.chip}"
    padding: "6px 12px"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.card}"
    padding: "{spacing.card-padding}"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    padding: "10px 16px"
  badge-brand:
    backgroundColor: "{colors.brand-soft}"
    textColor: "{colors.brand-strong}"
    rounded: "{rounded.tag}"
    padding: "2px 8px"
---

# Design System: imjang-on

## 1. Overview

**Creative North Star: "공공기록의 열람실"**

imjang-on은 흩어진 정부 부동산 데이터(실거래가, 청약, 학군·생활 인프라)를 한 곳에 모아 보여주는 열람실이다. 조용하고 단단하다. 인터페이스는 자신을 내세우지 않고, 데이터와 그 출처를 또렷하게 비춘다. 회색 열람대(무채색 바탕·경계선) 위에 흰 블록이 놓이고, 구획은 그림자가 아니라 1px 경계선이 만든다. 모든 숫자 옆에는 어디서 온 값인지가 적혀 있다. 신뢰는 장식이 아니라 출처와 정확성에서 나온다.

이 시스템은 두 부류의 방문자를 같은 화면에서 맞는다. 이사·매수를 앞두고 단지를 깊게 파고드는 검토자에게는 상세와 출처를, 시세·동향을 둘러보는 탐색층에게는 빠른 검색과 한눈 요약을 동시에 내준다. 강조는 색을 켜거나 점멸시켜서가 아니라 위계와 여백, 굵기 대비로 만든다.

명시적으로 거부하는 것: 빨간 "급매!" 배너와 과장 카피로 사람을 부추기는 **자극적 부동산 광고**의 어휘, 그리고 보라/파랑 그라데이션·똑같은 카드 그리드·히어로-메트릭 템플릿으로 대표되는 **전형적 AI SaaS 룩**.

**Key Characteristics:**
- 회색 바탕(#f4f5f7) 위에 흰 블록, 1px 경계선(표면 그림자 없음)
- 단일 패밀리(Pretendard)를 굵기 대비로 운용하는 타이포
- 버튼·입력 10px, 칩 8px, 태그 6px, 카드 14px, 섹션 블록 20px
- 색은 정보 전달용(거래유형·상태)이며 분위기 연출용이 아니다
- 모든 핵심 수치에 출처 캡션이 따라붙는다

## 2. Colors

무채색 회색 바탕과 흰 블록, 경계선으로 구획하고, 블루는 행동 하나에만 쓰는 절제된 팔레트. 정보 구분용 시맨틱 색(거래유형·청약 상태)은 연한 바탕 + 진한 글자로 채도를 낮춘다.

### Primary
- **Brand** (#2b5bd7): 1차 버튼·링크·검색 테두리·차트 강조. 화면에서 가장 의지가 실린 색.
- **Brand Strong** (#1d44ae): 1차 버튼 hover·눌림, 활성 칩 글자.
- **Brand Soft** (#ebf1ff): 정보 배지 바탕, 활성 칩 면, 오늘 표시.
- **Brand Line** (#c3d3f7): 활성 칩·페이지 버튼의 1px 안쪽 테두리, 보조 막대 색 (`--color-brand-line`).

### Neutral
- **Ink** (#191f28): 본문·제목. 활성 표시에는 쓰지 않는다(검정 면은 답답하거나 마감처럼 읽힌다).
- **Ink Sub** (#4e5968): 설명·보조 본문.
- **Muted** (#646f7c): 캡션·출처·라벨. 모든 바탕(흰·회색·brand-soft)에서 4.5:1 이상.
- **Bg** (#f4f5f7): 페이지 바탕(무채색 회색).
- **Surface** (#ffffff): 블록·카드·입력.
- **Fill** (#f2f4f6): 칩·세그먼트·보조 버튼 면, 블록 안 구분선.
- **Fill Subtle** (#f9fafb): 출처 안내 같은 보조 블록.
- **Line** (#e5e8eb): 블록 테두리·표 머리선. 깊이는 이 1px 선으로 만든다.

### Signal
- **Up** (#c2410c): 가격 상승 수치(▲와 함께). **Danger** (#c9302c): 오류·경고. 정보 구분 목적에 한정.

### 거래유형 (글자 / 바탕, 라벨 병행 필수)
- 매매 `deal-sale` #1d44ae / #ebf1ff
- 전세 `deal-jeonse` #0b6f68 / #e3f6f4
- 월세 `deal-monthly` #b23c0a / #fff1e6

### 주거유형 태그 (글자 / 바탕, 라벨 병행 필수)
- 아파트 `ptype-apt` #1d44ae / #ebf1ff
- 오피스텔 `ptype-offi` #5b3fc4 / #f1edfd
- 연립·다세대 `ptype-villa` #0b6f68 / #e3f6f4
그 밖의 유형은 중립 회색. 구현: `propertyTypeTone()`(`components/ui/badge.tsx`), 목록 행·금융 상세 단지 행에서 사용. 값은 deal-sale·sub-upcoming·deal-jeonse와 같다.

### 청약 상태 (글자 / 바탕, 라벨 병행 필수)
- 오늘 마감 `sub-today` #b42318 / #fdecea
- D-1 `sub-d1` #8a5300 / #fff4d4
- 접수중 `sub-open` #1d44ae / #ebf1ff
- 접수시작 `sub-start` #18794e / #e6f6ec
- 예정 `sub-upcoming` #5b3fc4 / #f1edfd
- 마감 `sub-closed` #646f7c / #f2f4f6
매핑: 목록·상세·주변 청약은 lib/subscription.ts subscriptionStatusTone(), 홈 주간 보드는 boardBadgeTone(). 목록 상단에 범례(오늘 마감·D-1·접수중 D-2 이상·예정·마감).

### 금융 자금용도 태그
글자 / 바탕: 주거 #1d44ae / #ebf1ff · 생계 #18794e / #e6f6ec · 운영·시설·운전 #5b3fc4 / #f1edfd · 창업 #8a5300 / #fff4d4 · 학자금 #a8174e / #fdeef4 · 저금리전환 #3f5266 / #eef2f6. 그 밖의 용도(의료비 등)는 중립 회색.

구현: `usageTagTone()`(`lib/loan/usage-tone.ts`). 주거·생계·운영·창업은 `sub-open`·`sub-start`·`sub-upcoming`·`sub-d1` 톤을 재사용, 학자금·저금리전환은 `loan-edu`·`loan-refi`.

### Named Rules
**The Sourced-Number Rule.** 화면에 노출되는 모든 핵심 수치에는 출처(`lib/data-sources.ts` 레지스트리 + SourceCaption)가 인라인으로 붙는다. 출처 없는 숫자는 두지 않는다.

**The Quiet-Surface Rule.** 바탕은 자극하지 않는다. 빨강·주황은 거래유형/경고 같은 정보 신호에만 쓰고, 프로모션·어그로 목적의 강조색으로는 절대 쓰지 않는다.

**The No-Black-Active Rule.** 칩·탭·상태 배지의 활성 표시를 검정 면으로 칠하지 않는다. 활성 = brand-soft 면 + brand-strong 글자.

## 3. Typography

**Font:** Pretendard 단일 패밀리 (fallback: -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans KR", sans-serif)

**Character:** 한글 최적화 산세리프 하나를 굵기 대비로만 운용한다. 별도의 디스플레이 서체를 더하지 않는다. 위계는 폰트 교체가 아니라 크기·굵기 단계로 만든다.

### Hierarchy
- **Display** (38px/800, -0.035em, 모바일 27px): 홈 히어로.
- **Page-title** (30–34px/800, -0.03em, 모바일 24–27px): 페이지 h1.
- **Section** (19–20px/700): 섹션 제목(블록 바깥).
- **Title** (17px/700): 블록 안 소제목·카드 제목.
- **Body** (15px/400, lh 1.6): 본문. 긴 산문은 65–75ch로 제한.
- **Body-sm** (14px/400–600): 표·목록 행.
- **Caption** (13px/500): 출처·라벨·메타. 읽어야 하는 문장에는 쓰지 않는다. 한글이므로 ALL CAPS 금지.

숫자는 `font-variant-numeric: tabular-nums`.

### Named Rules
**The 14px Floor Rule.** 한글 본문 텍스트는 14px 미만으로 두지 않는다. Caption(13px)은 출처·라벨·메타에 한정하고, 읽어야 하는 문장에는 쓰지 않는다.

**The Weight-Not-Family Rule.** 위계와 강조는 두 번째 서체가 아니라 굵기·크기로만 만든다. 폰트 패밀리는 하나다.

## 4. Elevation

평평하다. 표면(블록·카드)에는 그림자를 쓰지 않는다. 깊이는 회색 바탕(#f4f5f7)과 흰 블록의 대비, 그리고 1px Line 테두리로 만든다.

### Shadow Vocabulary
- **Overlay** (`box-shadow: 0 8px 24px rgba(25, 31, 40, 0.10)`): 드롭다운·모달·바텀시트·서랍처럼 화면 위에 뜨는 레이어에만(`--shadow-overlay`).

### Named Rules
**The Overlay-Only Shadow Rule.** 그림자는 떠 있는 레이어의 `--shadow-overlay` 하나뿐이다. 표면에는 그림자 대신 `border border-line`을 쓴다.

## 5. Components

radius 토큰: section 20px(섹션 블록) / card 14px(카드·상자) / field 10px(입력·버튼·셀렉트) / chip 8px(필터 칩·세그먼트) / tag 6px(거래유형·상태 태그). 알약형(`rounded-full`)은 아바타·점·진행바 같은 원형에만 남긴다.

### Buttons
- **Shape:** `rounded-field`(10px).
- **Primary:** Brand 배경 + 흰 텍스트, `px-4 py-2.5`(md), `font-bold`. hover 시 Brand Strong.
- **Secondary:** 흰 배경 + Ink 텍스트 + Line 테두리.
- **Tertiary:** Fill 면 + Ink 텍스트.
- **Ghost:** 투명 배경 + Muted 텍스트, hover 시 Ink.
- **Disabled:** `opacity-50` + `cursor-not-allowed`. **Sizes:** sm(`px-3 py-1.5`) / md(`px-4 py-2.5`) / lg(`px-5 py-3`).

### Chips
- **Style:** `rounded-chip`, `text-sm font-semibold`, `px-3 py-1.5`. 필터 토글용.
- **State:** 비활성 = Fill 면 + Ink Sub 글자; 활성 = Brand Soft 면 + Brand Strong 글자 + 1px Brand Line(`#c3d3f7`) 안쪽 테두리. `aria-pressed`로 상태 노출. Pagination도 같은 규칙.

### Badges
- `rounded-tag`. variant: 거래유형 3종(sale·jeonse·monthly), neutral, brand, 청약 상태 색. 항상 라벨을 함께 쓴다.

### Cards / Containers
- **Corner Style:** 14px(`rounded-card`), 섹션 블록은 20px(`rounded-section`).
- **Background / Border:** Surface + 1px Line. 그림자 없음. 중첩 카드 금지.
- **Internal Padding:** 24px(`p-6`)가 기본 리듬.

### Inputs / Fields
- **Style:** 흰 배경 + Line 보더 + `rounded-field`, `px-4 py-2.5 text-sm`.
- **Focus:** Brand 보더 + Brand Soft 링. 글로우 없음. 히어로 검색은 2px Brand 테두리 + 붙은 버튼.
- **Placeholder:** Muted. 대비 4.5:1 유지.

### Overlays
- Modal·BottomSheet·Dropdown·서랍은 `--shadow-overlay`. 시트 상단에 핸들.

### Navigation
- 헤더·푸터는 흰 바탕 + Line 구분. 네비 활성은 Brand, 탭 활성은 Brand 글자 + 2px Brand 밑줄, 사이드 목차 활성은 Brand Soft 면 + Brand Strong 글자. 모바일은 햄버거 + 서랍(하단 탭바 없음). 진행 단계의 지난 단계는 `#9db4ec`, 검색창은 Fill 면.

### Mobile
섹션 블록은 좌우를 꽉 채우고(테두리는 위아래만), 블록 사이에 10px 회색(Bg) 간격을 둔다.

### 상세 컴포넌트
`Section`·`Block`/`Row`(PR2), `PageHeader`·`AdSlot` 스타일(PR3)은 `components/ui`·`list/_components/ad-slot.tsx`에 있다. 명세는 `docs/superpowers/specs/2026-12-08-design-system-b-rollout.md` §3. 아래 셋은 PR4에서 `components/ui`에 추가됐다.
- `SegmentedControl`: Fill 트랙 + 흰 선택 면, `role="group"` + `aria-pressed`. 지금 전환이 있는 곳에만 쓴다.
- `DetailSection`: Section+Block 상세 프리셋. 데스크톱 섹션 간격 36px, 모바일은 꽉 찬 띠.
- `PageHeader stats`: 제목·설명 아래 Fill 구분선으로 나누는 핵심 수치 슬롯.

시설 목록(PR5):
- `PageHeader actions/tabs`: `actions`는 설명 아래 링크 줄, `tabs`는 띠 바닥 탭 슬롯(있으면 바닥 여백 0). 형제 탭은 Brand 글자 + 2px Brand 밑줄이며 띠 바닥선에 겹친다.
- `FacilityListLayout`/`FacilityRow`: 260px 필터 사이드바 + 건수 줄 + 행 블록(`<a><article>`) 공용 셸. `app/(public)/_components/facility-list-layout.tsx`.

시설 상세(PR6):
- `FacilityDetailLayout`/`FacilityDetailHero`/`FacilitySidebar`: PR4 상세 셸을 시설 상세 7종이 공유. `app/(public)/_components/facility-detail-layout.tsx`. `NearbyApartments variant="section"`: 상세 셸용 DetailSection 모양, 기본 card 불변 — PR7 청약 상세도 이것을 켠다.
- `facility-detail-ui.ts`: 블록 안 정보 행·타일·범위 막대(중앙값 눈금 Ink)·주의 목록 클래스.

가이드(PR9):
- `.guide-prose`: `.board-prose` 위에 얹는 가이드 본문 전용 수식 클래스(globals.css). 게시판·admin 미리보기는 `.board-prose`만 써서 불변.
- `RelatedGuidesView inline`·`BoardDetailCta stack`: 가이드 상세 전용 variant, 기본 출력 불변.

### Signature: SourceCaption
출처 표기 인라인 캡션. 수치·표·카드 하단에 데이터 출처를 Label 크기·Muted 색으로 붙인다. `lib/data-sources.ts` 레지스트리가 단일 진실원(SSOT)이며, 새 소스는 레지스트리에 한 줄 추가하면 캡션이 따라온다.

## 6. Do's and Don'ts

### Do:
- **Do** 모든 핵심 수치에 출처 캡션(SourceCaption)을 붙인다. The Sourced-Number Rule.
- **Do** 강조는 위계·여백·굵기로 만든다. 색 강조는 Brand 하나로 절제한다.
- **Do** 표면은 그림자 없이 1px Line 테두리로 구획하고, 떠 있는 레이어만 `--shadow-overlay`를 쓴다.
- **Do** 한글 본문은 14px 이상. `text-xs`는 라벨·캡션·배지에만.
- **Do** 거래유형·상태는 색 + 라벨/아이콘을 함께 써서 색에만 의존하지 않는다(매매=deal-sale, 전세=deal-jeonse, 월세=deal-monthly).
- **Do** radius는 토큰으로 통일한다(버튼·입력 field, 칩 chip, 태그 tag, 카드 card).

### Don't:
- **Don't** 빨간 "급매!" 배너, 과장 카피, 깜빡이는 프로모션 같은 **자극적 부동산 광고** 어휘를 쓰지 않는다.
- **Don't** 보라/파랑 그라데이션, 똑같은 크기의 카드 그리드 반복, 히어로-메트릭 템플릿, 섹션마다 붙는 대문자 eyebrow 같은 **전형적 AI SaaS 룩**을 쓰지 않는다.
- **Don't** `background-clip: text` 그라데이션 텍스트를 쓰지 않는다. 강조는 단색 + 굵기.
- **Don't** 1px을 넘는 색 띠 사이드 보더(`border-left`/`border-right` 스트라이프)를 쓰지 않는다. 전체 보더나 배경 틴트로 대체.
- **Don't** 표면(블록·카드)에 그림자를 얹지 않는다. 검정 면 활성 표시도 쓰지 않는다.
- **Don't** 빨강·주황을 프로모션 강조색으로 전용하지 않는다. 정보 신호 전용. The Quiet-Surface Rule.
