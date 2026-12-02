# 어린이집 상세 — 보육환경 비교 카드 설계

- 작성: 2026-12-02 · 로드맵: `2026-12-02-amenity-detail-analysis-roadmap.md` §2 순서 1
- 시안(승인 2026-12-02): https://claude.ai/artifact/U97LuCxqad2pRp5BNkBRzW (마포구 운영 데이터 3곳)

## 1. 화면

어린이집 상세 `app/(public)/childcare/[sigunguCode]/[id]/page.tsx`에 두 가지 변경.

**A. 신규 카드 `ChildcareCareEnv`** — 위치: `ChildcareFacility` 아래, `ChildcareAgeBreakdown` 위.
제목 "보육환경, {시군구} {유형} 어린이집과 비교", 부제 "{이름} · 같은 유형 {n}곳과 비교".

| 타일 | 자기 값 | 보조 표기 | 분모 0·결측 시 |
|---|---|---|---|
| 정원 충족률 | `currentCount / capacity × 100` (%) | 현원 a / 정원 b명 | 타일 숨김 |
| 교사 1명당 아동 | `childCntTot / emRoleTeacher` (명) | 아동 a / 보육교사 b명 | 타일 숨김 |
| 아동 1명당 보육실 면적 | `roomSize / currentCount` (㎡) | 보육실 a㎡ | 타일 숨김 |
| 정원 대비 대기 | `waitCntTot / capacity` (배) | 대기 a명 | `waitCntTot` 0·null이면 타일 숨김 |

각 타일 아래: 비교 문장 "{시군구} {유형} {n}곳 중앙값 X · 중앙값보다 높음/낮음/비슷(±3%)" + 범위 막대(최소~최대 트랙, 중앙값 눈금, 자기 값 점, 양 끝 값 표기). 값은 소수 1자리, 단 정원 대비 대기(배)는 소수 2자리(0.03배가 0.0배로 보이는 문제, 리뷰 I1).
범례 1줄, 안내 3줄(정원−현원≠입소 가능 / 교사당 아동≠보육 품질 / 대기 중복 신청 포함), 출처 캡션(어린이집정보공개포털, 기준일 `dataStdDate`, 비교 기준).
판단 문구(좋음·나쁨·우수 등) 금지.

**B. `ChildcareAgeBreakdown` 표에 "반당 아동" 열 추가.** 행별 `childCnt / classCnt`, 반 0이면 '-', 아동 0명 반은 0.0명 그대로. 합계 행은 공시 합계(`childCntTot / classCntTot`) — 연령별 합과 공시 합계가 다를 수 있음(운영 실측: 신석 21반 vs 24반).

**숨김 규칙**
- `status !== '정상'` → 카드 전체 숨김.
- 표시 가능한 타일 0개 → 카드 숨김.
- 스냅샷 없음, 또는 해당 지표의 비교 표본 n < 3 → 그 타일의 비교 문장·막대만 숨김(자기 값은 표시).

## 2. 데이터 — 사전 계산 스냅샷

- 키: `fac_cc_<Childcare.sigunguCode>` (DashboardSnapshot.key VarChar(40) 이내).
- 그룹: **Childcare.sigunguCode × crType**, `status='정상'`만. 상세 URL이 이미 이 코드를 쓰므로 일반구는 구 단위 그대로 비교(로드맵 §3의 apt 그룹 규칙은 Region 기준 데이터용이라 여기엔 불필요 — 로드맵에서 갱신).
- payload:
  ```ts
  type Dist = { n: number; min: number; median: number; max: number };
  type ChildcareEnvSnapshot = { label: string /* 시군구명 */; byType: Record<string /* crType */, { fill?: Dist; ratio?: Dist; room?: Dist; wait?: Dist }> };
  ```
  지표별로 분모 > 0인 행만 집계, n은 지표별. n < 3인 지표는 저장 생략.
- 계산: SQL 1회(`GROUP BY "sigunguCode","crType"` + `percentile_cont(0.5)`/min/max, 지표별 FILTER). 전국 2.4만 행.
- 쓰기: `writeChildcareEnvSnapshots()` — 계산 결과 키마다 upsert, 이번 결과에 없는 기존 `fac_cc_` 키는 삭제(폐원 등으로 사라진 시군구).
  결과 0건이면 아무것도 쓰지 않고 exit 1(apt-region과 같음).
- 읽기: `readChildcareEnvSnapshot(sigunguCode)` — React `cache`, PK 조회 1회. 렌더 경로에 집계 쿼리 없음.
- 실행: `scripts/childcare/refresh-env-snapshot.ts`, `deploy/run-etl.sh`의 **content-score-daily 잡 앞단**(매일 04:00 UTC)에 추가. 새 타이머 없음.

## 3. 목록 정렬 점수

`lib/content-score/childcare.ts` `ownChildcare`에 `careEnv: 1` — 카드가 보이는 조건(정상 + 타일 ≥1)을 자기 행만으로 판정(스냅샷 불필요). 판정 함수는 카드와 공유해 화면과 점수가 어긋나지 않게 한다.

## 4. 코드 구조

- `lib/childcare-env/tiles.ts`(순수): `careEnvTiles(item)` → 타일 값 목록, `compareWord(v, median)`, `rangePos(v, dist)`. 카드·점수가 공유.
- `lib/childcare-env/snapshot.ts`: compute / write / read.
- `app/(public)/childcare/[sigunguCode]/[id]/_components/childcare-care-env.tsx`: 서버 컴포넌트(상호작용 없음).
- 출처: `lib/data-sources.ts` 레지스트리의 기존 어린이집 항목 + `SourceCaption`.

## 5. 테스트·검증

- 유닛: `careEnvTiles` 분모 0·null·정상 외 상태, `compareWord` 경계(±3%), `rangePos` 클램프, 반당 아동 0명/반 0.
- 스냅샷: 로컬 DB에 시드 → compute 결과 n·중앙값 검증, n<3 생략, 사라진 키 삭제.
- 컴포넌트: `renderToStaticMarkup`로 숨김 규칙 3종.
- 실데이터 QA: 읽기 전용 터널로 마포 3곳(신석 1836·강변 1754·가온 1753)이 시안 값과 일치, 성능(상세 추가 쿼리 1회) 확인.
- 완료 전: `pnpm test`, `pnpm lint`, `pnpm build`, 문구 변경 시 e2e.
