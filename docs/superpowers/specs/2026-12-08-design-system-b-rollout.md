# 디자인 시스템 B안(회색 열람대) 적용 스펙

- 작성일: 2026-12-08
- 상태: 승인(2026-12-08). T4~T9 시안 승인(2026-12-08). PR1 구현 중(feat/design-b-tokens)
- 시안: https://claude.ai/artifact/2a6iWJ8HgPHa96d5dvXCA8 (B행: 홈·목록·상세 × 데스크톱·모바일, 맨 위 토큰 비교 보드)

## 1. 목표와 범위

B안 시각 언어(무채색 회색 바탕 + 흰 블록 + 경계선 구분, 블루는 행동 하나에만)를 **공개 페이지 전체**에 적용한다.

| 결정 | 내용 |
|---|---|
| 범위 | 공개 라우트 40개 전부(게시판 2개 제외, 레이아웃 포함). admin은 토큰 변경만 따라감 |
| 배포 | 단계별 PR, PR마다 확인 후 main 머지 |
| 토큰 이름 | 의미 중심 새 이름 도입, 옛 이름은 별칭으로 유지 후 마지막 PR에서 정리 |
| 이모지 | 선형 아이콘(lucide-react)·텍스트로 교체, 별도 PR |
| 모바일 네비 | 현행 유지(햄버거 + 서랍). 하단 탭바 없음 |
| 데이터·기능 | 바꾸지 않음. 문구·섹션·필터·정렬·계산 로직은 그대로, 표현만 바꿈 |

제외: 기능 추가/삭제, 섹션 순서 변경, OG 이미지(`opengraph-image.tsx`) 색상, 게시판(/board, 비공개 상태).

## 2. 디자인 토큰

`app/globals.css`의 `@theme`에 정의한다. Tailwind v4라 `--color-ink`는 `text-ink`·`bg-ink` 유틸리티로, `--radius-card`는 `rounded-card`로 바로 쓸 수 있다. **새 코드는 `text-[var(--color-x)]` 대신 유틸리티를 쓴다.**

### 2.1 색

| 새 토큰 | 값 | 용도 | 옛 이름 별칭 |
|---|---|---|---|
| `--color-bg` | `#F4F5F7` | 페이지 바탕 | (body만 사용) |
| `--color-surface` | `#FFFFFF` | 블록·카드·입력 | `--color-card` |
| `--color-fill` | `#F2F4F6` | 칩·세그먼트·보조 버튼 면, 블록 안 구분선 | `--color-soft` |
| `--color-fill-subtle` | `#F9FAFB` | 출처 안내 같은 보조 블록 | — |
| `--color-line` | `#E5E8EB` | 블록 테두리·표 머리선 | (이름 유지, 값 변경) |
| `--color-ink` | `#191F28` | 본문·제목 (활성 표시에는 쓰지 않음) | `--color-text`, `--color-blue-dark` |
| `--color-ink-sub` | `#4E5968` | 설명·보조 본문 | `--color-muted-on-soft` |
| `--color-muted` | `#646F7C` | 캡션·출처·라벨 (모든 바탕에서 4.5:1 이상) | (이름 유지, 값 변경) |
| `--color-brand` | `#2B5BD7` | 1차 버튼·링크·검색 테두리·차트 강조 | `--color-blue`, `--color-sky` |
| `--color-brand-strong` | `#1D44AE` | 1차 버튼 hover·눌림 | — |
| `--color-brand-soft` | `#EBF1FF` | 정보 배지 바탕, 오늘 표시 | `--color-sky-soft` |
| `--color-up` | `#C2410C` | 가격 상승 수치(▲와 함께) | — |
| `--color-danger` | `#C9302C` | 오류·경고 | `--color-red` |

거래유형(색 + 라벨 병행, 색만으로 구분 금지):

| 토큰 쌍 | 글자 / 바탕 | 대비 |
|---|---|---|
| `--color-deal-sale` / `-bg` | `#1D44AE` / `#EBF1FF` | 7.45 |
| `--color-deal-jeonse` / `-bg` | `#0B6F68` / `#E3F6F4` | 5.38 |
| `--color-deal-monthly` / `-bg` | `#B23C0A` / `#FFF1E6` | 5.36 |

청약 상태(연한 바탕 + 진한 글자, 2026-12-08 피드백: 남은 기간을 색으로 구분하되 채도는 낮게):

| 토큰 쌍 | 상태 | 글자 / 바탕 | 대비 |
|---|---|---|---|
| `--color-sub-today` | 오늘 마감 · 마감일 | `#B42318` / `#FDECEA` | 5.75 |
| `--color-sub-d1` | D-1 | `#8A5300` / `#FFF4D4` | 5.77 |
| `--color-sub-open` | 접수중(D-2 이상) · 진행중 집계 | `#1D44AE` / `#EBF1FF` | 7.45 |
| `--color-sub-start` | 접수시작 | `#18794E` / `#E6F6EC` | 4.83 |
| `--color-sub-upcoming` | 예정 · n일 후 | `#5B3FC4` / `#F1EDFD` | 6.19 |
| `--color-sub-closed` | 마감 | `#646F7C` / `#F2F4F6` | 4.64 |

색만으로 구분하지 않고 항상 라벨(오늘 마감, D-1 …)을 함께 쓴다. 목록 상단에 상태 색 범례를 둔다.

금융 자금용도 태그(같은 연한 톤 체계): 주거 `#1D44AE/#EBF1FF`(7.45) · 생계 `#18794E/#E6F6EC`(4.83) · 운영·시설·운전 `#5B3FC4/#F1EDFD`(6.19) · 창업 `#8A5300/#FFF4D4`(5.77) · 학자금 `#A8174E/#FDEEF4`(6.46) · 저금리전환 `#3F5266/#EEF2F6`(7.15). 그 밖의 용도(의료비 등)는 중립 회색.

`--color-green`(#0F9F6E, 흰 바탕 3.38 — AA 미달)은 `--color-deal-jeonse`로 별칭 처리한다.

**별칭 주의:** `--color-blue-dark`는 지금 제목색(대부분)과 버튼 hover를 겸한다. 별칭은 `--color-ink`로 걸고, hover 용도는 PR1에서 `Button`이 `--color-brand-strong`을 직접 쓰도록 바꾼다.

대비 검증(WCAG 2.1 AA, 2026-12-08 계산): ink/흰 16.56, ink-sub/회색 6.52, muted/흰 5.11, muted/bg 4.69, muted/brand-soft 4.52, brand/흰 5.87, 흰/brand 5.87, up/흰 5.18, danger/흰 5.33.

### 2.2 모양·깊이

| 토큰 | 값 | 용도 |
|---|---|---|
| `--radius-section` | `20px` | 섹션 블록 |
| `--radius-card` | `14px` | 카드·상자 (22px에서 변경) |
| `--radius-field` | `10px` | 입력·버튼·셀렉트 |
| `--radius-chip` | `8px` | 필터 칩·세그먼트 |
| `--radius-tag` | `6px` | 거래유형·상태 태그 |
| `--shadow-overlay` | `0 8px 24px rgba(25,31,40,.10)` | 드롭다운·모달·바텀시트·서랍에만 |

**원칙 변경:** 표면(블록·카드)에는 그림자를 쓰지 않는다. 깊이는 바탕(#F4F5F7)과 흰 블록의 대비 + 1px `--color-line`으로 만든다. 그림자는 화면 위에 뜨는 레이어의 `--shadow-overlay` 하나뿐이다. `--shadow-soft`는 별칭으로 남기되 값은 `none`으로 하고, PR1의 코드 치환에서 테두리로 바꾼다(테두리 없이 그림자만 빠지면 블록 경계가 사라지기 때문).

### 2.3 타이포 (Pretendard 단일, 굵기로 위계)

| 단계 | 크기/굵기/자간 | 쓰임 |
|---|---|---|
| display | 38/800, -0.035em (모바일 27) | 홈 히어로 |
| page-title | 30–34/800, -0.03em (모바일 24–27) | 페이지 h1 |
| section | 19–20/700 | 섹션 제목(블록 바깥) |
| title | 17/700 | 블록 안 소제목·카드 제목 |
| body | 15/400, lh 1.6 | 본문 |
| body-sm | 14/400–600 | 표·목록 행 |
| caption | 13/500 | 출처·라벨·메타 (읽어야 하는 문장에는 쓰지 않음) |

숫자는 `font-variant-numeric: tabular-nums`. 한글 본문 14px 하한 유지.

## 3. 공통 컴포넌트 (components/ui)

| 컴포넌트 | 현재 | B안 |
|---|---|---|
| `Button` | 알약형, hover blue-dark | `rounded-field`. primary=brand→hover brand-strong, secondary=surface+line, tertiary(신규)=fill 면, ghost 유지 |
| `Chip` | 알약형, 활성 blue | `rounded-chip`, 비활성 fill 면, **활성 brand-soft 면 + brand-strong 글자 + 1px `#C3D3F7` 안쪽 테두리**(2026-12-08 피드백: 검정 활성은 답답해 보임), `aria-pressed` 유지 |
| `Badge` | 알약형 sky-soft | `rounded-tag`. variant: `deal-sale`/`deal-jeonse`/`deal-monthly`/`neutral`/`brand` + 청약 상태(§2.1 청약 상태 색). 검정 상태 배지는 쓰지 않는다(마감처럼 읽힘) |
| `Card` | 22px + shadow-soft | `rounded-card` + `border-line`, 그림자 없음 |
| `Input`/`Dropdown` | rounded-xl | `rounded-field`, 포커스 시 brand 테두리 + brand-soft 링. 히어로 검색은 2px brand 테두리 + 붙은 버튼 |
| `Modal`/`BottomSheet` | shadow-soft | `--shadow-overlay`, 시트 상단 핸들 |
| `Pagination` | 알약형 | 칩 규칙과 동일 |
| `SourceCaption` | 유지 | 색만 muted로 |
| **신규 `SegmentedControl`** | — | fill 트랙 + 흰 선택 면. 상세의 평형·거래유형 전환 |
| **신규 `PageHeader`** | — | 전폭 흰 띠(하단 line). breadcrumb·라벨·h1·설명·메타 칩·핵심 수치 슬롯 |
| **신규 `Section`** | — | 블록 바깥 제목줄(제목·보조 캡션·우측 링크/세그먼트) + 흰 블록 본문 |
| **신규 `Block`/`Row`** | — | 섹션 블록(`rounded-section`) / 블록 안 행(상단 fill 구분선) |
| **신규 `AdSlot` 스타일** | 노란 SPONSORED | 회색 점선 + "광고" 라벨 (활성화 시점은 그대로 별도 결정) |

레이아웃 공통: 헤더 흰 바탕 + 하단 line, 네비 활성 brand, 탭 활성 = brand 글자 + 2px brand 밑줄, 사이드 목차 활성 = brand-soft 면 + brand-strong 글자, 진행 단계(지난 단계) = `#9DB4EC`, 검색창 fill 면. 푸터 흰 바탕. 모바일에서 섹션 블록은 좌우 꽉 채우고(테두리 위아래만) 블록 사이 10px 회색 간격.

## 4. 페이지 템플릿과 시안 상태

40개 라우트(+ not-found·error)를 9개 템플릿으로 묶는다. **시안이 없는 템플릿은 구현 전에 B안 시안을 먼저 그려 확인받는다.**

| # | 템플릿 | 라우트 | 시안 |
|---|---|---|---|
| T1 | 홈 | `/` | ✅ 있음 · 2026-12-14 승인 D안: 목적별 카드 4개를 본문 섹션('어떤 정보를 찾고 계세요?')에서 히어로 왼쪽 버튼 아래 2×2로 이동 |
| T2 | 실거래 목록 | `list`, `apt`, `officetel`, `villa` | ✅ `list` 있음 · 허브 3개는 확인 필요 |
| T3 | 실거래 상세 | `apt/[id]`, `officetel/[id]`, `villa/[id]` | ✅ apt 있음 · officetel·villa 차이 섹션 확인 필요 |
| T4 | 시설 목록·지역 | `amenity/[category]`, `childcare`(+`[sigunguCode]`, `regions`), `school`(+`[sigunguCode]`, `regions`), `medical/hospital`, `medical/pharmacy`, `urban/[category]` | ✅ 병원·의원 목록 (D/M) |
| T5 | 시설 상세 | `amenity/…/[id]`, `childcare/…/[id]`, `school/…/[id]`, `medical/hospital/…/[id]`, `medical/pharmacy/…/[id]`, `urban/[category]/[id]`, `urban/charger/[id]` | ✅ 늘찬병원 상세 (D/M) |
| T6 | 청약 | `subscription`, `subscription/[id]` | ✅ 청약 목록·상세 (D/M 각각) |
| T7 | 금융 | `finance`, `finance/[seq]`, `jeonse-guarantee`, `jeonse-guarantee/[grntDvcd]` | ✅ 대출상품 목록(D)·디딤돌대출 상세(D/M) |
| T8 | 가이드 | `guide`, `guide/[slug]` | ✅ 가이드 목록(D)·본문(D/M) |
| T9 | 정보·정적 | `about`, `contact`, `data-source`, `faq`, `privacy`, `terms`, `sitemap`, `not-found`, `error` | ✅ FAQ (D/M) — 나머지 정적 페이지는 같은 구조 |

## 5. 단계별 PR

각 PR은 `feat/design-b-*` 브랜치 → main. 머지 = 배포이므로 PR마다 §6 검증 후 사용자 승인.

| PR | 내용 | 선행 조건 | 화면 영향 |
|---|---|---|---|
| **PR1 토큰·공통** | §2 토큰 + 별칭, §3 공통 컴포넌트, 헤더·푸터, `DESIGN.md`·`CLAUDE.md` 원칙 갱신. 코드 치환: `rounded-[22px]`→`rounded-card`(62파일), `shadow-[var(--shadow-soft)]`→`border border-line`(70파일), 알약형 `rounded-full` 중 버튼·칩·태그만 해당 radius로(아바타·점·진행바 등 원형은 유지) | 이 스펙 승인 | 전 페이지 색·모서리·깊이 변경, 레이아웃은 그대로 |
| PR2 홈 | T1 시안대로 레이아웃 | PR1 | 홈 |
| PR3 실거래 목록 | T2. 필터 사이드바·행 목록·모바일 필터 시트 | PR1, 허브 3개 시안 확인 | 목록·허브 |
| PR4 실거래 상세 | T3. PageHeader 핵심 수치, Section 구조, SegmentedControl, 사이드바 | PR1, officetel·villa 확인 | 상세 3종 |
| PR5–PR10 | T4 → T5 → T6 → T7 → T8 → T9 순 | 각 템플릿 시안 승인 | 해당 템플릿 |
| PR11 이모지 | 36개 파일의 이모지를 lucide 아이콘·텍스트로 | — (PR4 이후 언제든) | 아이콘 |
| PR12 정리 | 옛 토큰 별칭 사용처를 새 이름으로 바꾸고 별칭 삭제, 하드코딩 hex 36곳 토큰화 | PR2–PR11 | 없음(시각 변화 0이 목표) |

PR1만으로도 전체 톤이 B로 바뀐다. PR2 이후 레이아웃이 바뀌기 전까지는 기존 레이아웃 + B 색 조합 기간이 생긴다(결정된 트레이드오프).

## 6. 검증 (PR마다)

1. `pnpm test` · `pnpm lint` · `pnpm build` 통과 (typecheck만으로는 미사용 변수 못 잡음)
2. e2e: 문구·구조가 바뀌므로 Playwright 반드시 실행. 로컬은 `seed-e2e.ts` 시딩 후
3. 실데이터 화면 확인: 운영 DB 읽기 전용 터널로 로컬 dev, 데스크톱 1280 / 모바일 390 스크린샷을 시안과 나란히 비교
4. 대비: 새로 쓰인 글자/바탕 쌍이 §2.1 표에 없으면 계산해 4.5:1(큰 글자 3:1) 확인
5. 키보드: 칩·세그먼트·시트 포커스 이동과 `aria-pressed`/`aria-selected`
6. `prefers-reduced-motion` 대응 유지

## 7. 문서 갱신 (PR1에 포함)

- `DESIGN.md`: 프런트매터 colors/rounded/components와 본문 2~5장을 §2·§3으로 교체. North Star "공공기록의 열람실" 유지, 성격 문구에 "회색 열람대(무채색 바탕·경계선)" 추가
- `CLAUDE.md` Design Context: "그림자는 `--shadow-soft` 하나" → "표면 그림자 없음, 떠 있는 레이어만 `--shadow-overlay`"
- 메모리 `feedback_html_mockups_source_of_truth`: 시안 위치를 이 캔버스로 갱신

## 8. 위험

| 위험 | 대응 |
|---|---|
| `--color-blue-dark`를 ink로 별칭하면 일부 강조 텍스트가 블루→검정으로 바뀜 | PR1에서 blue-dark 사용처 512곳을 제목/링크/hover로 분류해 링크·hover는 brand로 지정 |
| 그림자 제거 후 경계 없는 블록 | 치환 규칙을 "그림자 → 테두리"로 고정, 스크린샷 비교 |
| e2e가 옛 문구·클래스에 의존 | PR마다 e2e 실행, 셀렉터는 역할·텍스트 기준 |
| 중간 단계에서 화면 간 모양 혼재 | 순서를 트래픽 큰 화면(홈→목록→상세) 우선으로 |
| ISR 캐시로 배포 후 옛 화면이 섞여 보임 | 기존 warm 워크플로·CF 헤더 규칙 그대로. 배포 확인은 박스 git log |

## 9. 남은 결정

- ~~T4~T9 시안~~ → 2026-12-08 캔버스 B안 확장 줄에 추가 완료(승인 대기). 같은 템플릿의 다른 라우트(학교·어린이집·약국·도시인프라, 전세보증 등)는 대표 화면 구조를 따른다
- 광고 자리 활성화 시점(현재 코드는 비표시) — 이 스펙 범위 밖, 스타일만 정의
