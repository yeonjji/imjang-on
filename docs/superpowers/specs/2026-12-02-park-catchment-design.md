# 공원 상세 — 생활권·면적·시설 비교 카드 설계

- 작성: 2026-12-02 · 로드맵: `2026-12-02-amenity-detail-analysis-roadmap.md` §2 순서 2
- 시안(승인 2026-12-02): https://claude.ai/artifact/GN2G9GtMM5Wz4gmJC3pFvN (서울 강서구 운영 데이터 3곳)
- 배포: AdSense 심사 결과 이후 어린이집(PR #378)과 함께(사용자 결정 2026-12-02)

## 0. 기존 화면과의 관계

이미 있는 것 — 다시 넣지 않음: 상단 요약의 면적·축구장 환산·지정 연도(`buildParkHeroLine`), 기본정보 표의 면적 순위(`getParkAreaRank`, 같은 접두어·같은 유형), 시설 4묶음 목록(`ParkFacilities`).
새 카드는 **생활권(법정 유치거리 안 아파트)**, **같은 유형 대비 면적 분포**, **같은 유형에서 드문 시설**만 더한다.

## 1. 화면 — `ParkCatchment` 카드

위치: `ParkInfo` 아래, `ParkFacilities` 위. 제목 "생활권과 시설, {시군구} {유형}과 비교", 부제 "{이름} · 같은 유형 {n}곳".

| 블록 | 내용 | 표시 조건 |
|---|---|---|
| 법정 유치거리 안 아파트 | "{k}개 단지 · 반경 {d}m", 비교 "{시군구} {유형} {n}곳 중앙값 {m}개 단지", 근거 "{어린이공원 | 근린생활권 근린공원} 기준 유치거리 {d}m 이하(도시공원법 시행규칙)" — 근린공원 500m는 근린생활권형 기준(리뷰 M1) | 유형이 어린이공원(250m)·근린공원(500m)이고 좌표 있음. 0개도 표시(정의상 사실) |
| 면적 | "{면적}㎡", 비교 "{시군구} {유형} {n}곳 중앙값 X㎡ · 중앙값보다 넓음/좁음/비슷(±3%)", **로그 눈금** 범위 막대(최소~최대) | 같은 그룹 면적 표본 n ≥ 3 |
| 시설 구성 | "{s}종", 보조 "시설이 기재된 {시군구} {유형} {w}곳 중앙값 {m}종", 드문 시설 칩 최대 3개 "{시설} {w}곳 중 {c}곳" | 이 공원에 시설 기재 있음 + 그룹의 시설 기재 공원 w ≥ 5. 드문 시설 = 그룹 내 보유 비율 ≤ 20%, 비율 낮은 순 |

- 블록이 하나도 없으면 카드 숨김.
- 안내(블록이 있을 때만, 14px): 유치거리=공원 좌표 기준 직선거리라 실제 출입구 도보 거리와 다를 수 있음 / 면적 막대는 로그 눈금 / 시설은 공공데이터에 **기재된 항목 기준이며 미기재가 시설 없음은 아님**.
- 출처 캡션: 전국도시공원정보표준데이터, 아파트 위치는 국토교통부 실거래가 공개 단지, 비교 기준.
- 단지 수의 정의: `Property(propertyType='APARTMENT', redirectToId IS NULL, location 있음, txCount12m > 0)` — 같은 페이지 '주변 아파트' 목록과 같은 기준(사용자 결정 2026-12-02, 리뷰 M4) 중 공원 좌표에서 직선거리 d 이내. **세대수는 넣지 않음**(Property·AptComplex 세대수 연결률 ≈30%, 실측 2026-12-02).
- 판단 문구 금지. 비교어는 "넓음/좁음/비슷"(면적)만.

## 2. 데이터 — 사전 계산 스냅샷

- 키: `fac_pk_<sigunguCode>` — 상세 페이지가 주소에서 푼 시군구 코드(현재 `resolveAddrPrefix` 입력과 같은 값). PK 조회 1회.
- 그룹: Region level 2(폐지 제외)의 각 sigunguCode → 접두어 `"{sido} {sigungu}"` → `Park.address LIKE '{접두어} %'` × `parkType`. 같은 접두어를 쓰는 코드(세종 등)는 같은 payload를 키마다 펼쳐 쓴다(apt-region 방식). 페이지는 기존 `areaRankEligible`처럼 공원 주소가 접두어로 시작할 때만 비교를 그린다.
- payload:
  ```ts
  type Dist = { n: number; min: number; median: number; max: number };
  type ParkGroupStats = {
    area?: Dist;                 // n ≥ 3만
    catchment?: Dist;            // 유치거리 유형만, n ≥ 3만
    facility?: { withFac: number; medianKinds: number; freq: Record<string, number> }; // withFac ≥ 5만
  };
  type ParkCatchSnapshot = { label: string; byType: Record<string, ParkGroupStats>; catchById: Record<string, number> };
  ```
- 시설 정규화(`normalizeFacility`): `splitFacilities` 결과에서 괄호 내용·끝의 수량("10", "2개소" 등)·공백 제거. 공원당 종류 = 정규화 후 고유 이름 수(4개 필드 합).
- 생활권 단지 수: SQL `CROSS JOIN LATERAL (SELECT count(*) … ST_DWithin(a.location, p.location, d))`, d는 유형별 250/500. GIST 인덱스 사용.
- 실행: `scripts/park/refresh-catchment-snapshot.ts`, `deploy/run-etl.sh`의 **content-score-weekly 잡 앞단**(매월 2일 04:30 UTC — 공원 원천은 매월 1일 수집). 실패는 어린이집과 같은 방식으로 점수 계산 뒤 잡 exit 1. 전국 공간 집계는 운영 실측 후 시간 기록(마포 90곳 0.12초 → 전국 1.7만 곳 추정 수십 초).
- 쓰기·삭제·빈 결과 exit 1: 어린이집 스냅샷과 같다. 저장 정밀도 4자리(이중 반올림 방지).

## 3. 목록 정렬 점수

`weeklyPark`에 `catchment: 1` — 카드에 블록이 하나라도 보이면 1. 판정은 카드와 같은 순수 함수(`parkCatchmentBlocks(park, snapshot)`)를 쓰므로 주간 배치가 같은 스냅샷을 읽는다(스냅샷 갱신이 점수 계산보다 먼저).

## 4. 코드 구조

- `lib/park-catchment/blocks.ts`(순수): 타입, `normalizeFacility`, `parkCatchmentBlocks`, `logPos`, `areaWord`, `rareFacilities`.
- `lib/park-catchment/snapshot.ts`: compute / write / read.
- `app/(public)/urban/[category]/_components/park-catchment.tsx`: 서버 컴포넌트.
- `app/(public)/urban/[category]/[id]/page.tsx`: 공원일 때 스냅샷 읽기 + 카드 배치.

## 5. 테스트·검증

- 유닛: 정규화(괄호·수량·중복), 유형별 유치거리(소공원 없음), 블록 표시 조건 3종, 드문 시설 임계(20%)·정렬·최대 3, 로그 위치(최소=최대 → 50).
- 통합: 시드 공원·아파트로 단지 수(250/500m 경계), 그룹 분포, 접두어 펼침, 옛 키 삭제.
- SSR: 강서 3곳 시안 값, 블록 없음 → 빈 출력, 시설 미기재 지역.
- 실데이터 QA: 강서구 발산(6711)·꽃동네(6564)·마곡(1403)이 시안 값과 일치. 전국 계산 시간.
- 완료 전: test·lint·typecheck·build, 새 리뷰어 리뷰.
