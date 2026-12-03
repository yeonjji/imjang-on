# 병원 상세 — 진료시간·개설 연차·드문 장비 비교 카드 설계

- 작성: 2026-12-03 · 로드맵: `2026-12-02-amenity-detail-analysis-roadmap.md` §2 순서 3
- 시안(승인 2026-12-03): https://claude.ai/artifact/TmrWJ3sUVoRwPKKeKHnfMF (서울 강서구 운영 데이터 3곳)
- 배포: AdSense 심사 결과 이후 어린이집·공원과 함께(PR #378)

## 0. 기존 화면과의 관계

이미 있는 것 — 다시 넣지 않음: 요약 카드(의사 수·병상·응급실·주차·오늘 진료시간), 탭(진료과·전문의·장비 목록·병상·요일별 시간표·교통), "같은 진료과, 이 동네에서"(반경 1km 같은 진료과 수·토요일·평일 20시 넘어 진료 곳 수).
새 카드는 **이 기관의 값이 같은 그룹 안에서 어디쯤인지**만 더한다. 비급여 진료비는 보류(로드맵).

## 1. 화면 — `HospitalCareEnv` 카드

위치: `HospitalTabs` 아래, `HospitalSameDept` 위. 제목 "진료환경, {그룹 이름}과 비교"(조사 과/와 자동), 부제 "{기관명} · 같은 그룹 {n}곳".

그룹 이름: 의원이고 이름에 진료과가 있으면 "{시군구} {진료과} 의원", 의원이고 없으면 "이름에 진료과가 없는 {시군구} 의원", 그 외 "{시군구} {종별}"(예: "강서구 병원", "강서구 치과의원").

| 블록 | 내용 | 표시 조건 |
|---|---|---|
| 주간 진료시간 | "주 {h}시간"(소수 1자리), 비교 "{그룹} {n}곳 중앙값 X시간 · 중앙값보다 김/짧음/비슷(±3%)", **막대 4줄**(그룹 최저·이곳·그룹 중앙값·그룹 최고, 너비 = 값/그룹 최고), 칩 3개 "토요일 / 일요일 / 평일 20시 이후 {진료\|없음} · 시간 공개 {n}곳 중 {p}%" | 이 기관 진료시간 공개(유효 요일 ≥1) + 그룹 진료시간 공개 기관 n ≥ 3 |
| 개설 연차 | "{y}년차 · {YYYY}년 개설", 비교 "{그룹} {n}곳 중앙값 Z년차 · 중앙값보다 오래됨/최근/비슷", 범위 막대 | 개설일 있음 + 그룹 개설일 n ≥ 3 |
| 같은 그룹에서 드문 장비 | 칩 최대 3개 "{장비} {n}곳 중 {c}곳 보유", 보조 "심평원에 신고된 의료장비 기준" | 그룹 n ≥ 5 + 이 기관 장비 중 그룹 보유 비율 ≤ 0.2인 것 ≥1(비율 낮은 순) |

- 블록 0개면 카드 숨김.
- 안내(블록이 있을 때만, `text-sm`): 진료시간=공개된 요일별 시작·종료로 계산, **점심시간 포함**, "없음"은 공개 시간표에 없다는 뜻이니 방문 전 전화 확인 / 개설 연차=개설일 기준, 이전·대표자 변경 시 새로 잡힐 수 있음 / 진료시간·연차·장비는 **진료의 질을 뜻하지 않음**.
- 출처 캡션: 건강보험심사평가원 병원정보서비스 · 국립중앙의료원 병·의원 진료시간 · 비교 기준.
- 판단 문구 금지(좋음·우수·추천 등).

## 2. 계산 규칙

- **진료시간 출처:** `effectiveHours`/`effectiveHoursJoin`과 같은 규칙(심평원 14칸 중 하나라도 있으면 심평원, 아니면 국립중앙의료원). 한 요일은 0 ≤ 시각 ≤ 2400, 종료 > 시작일 때만 유효. 분 = (HH·60+MM) 차이. 주간 시간 = 유효 요일 합 / 60.
- **토요일/일요일:** 그 요일이 유효. **평일 20시 이후:** 월~금 중 종료 > 2000(기존 `getSameDeptNearby`의 night와 같은 정의).
- **그룹 비율 p:** 그룹에서 진료시간 공개 기관 중 해당 칩이 참인 비율.
- **개설 연차:** 표시 시점 연도 − 개설 연도 **+ 1**(N년차 = N번째 해, 약국과 같은 규칙 — 리뷰 #1). 미래 개설일은 분포·표시 모두 제외. 연도는 UTC 기준. 스냅샷에는 개설 **연도** 분포를 저장해 화면에서 연차로 바꾼다(해가 바뀌어도 자기 값과 비교값이 함께 움직임).
- **그룹 키:** `Hospital.sigunguCode`(심평원 코드) × `typeName` × (의원이면 `primaryDept(name, depts)` 결과, 없으면 빈 문자열; 그 외 종별은 빈 문자열). `primaryDept`는 기존 함수 재사용.

## 3. 데이터 — 사전 계산 스냅샷

- 키: `fac_hp_<Hospital.sigunguCode>`. 상세는 이미 읽은 `hospital.sigunguCode`로 PK 1회 조회. sigunguCode 없으면 카드 없음.
- payload:
  ```ts
  type Dist = { n: number; min: number; median: number; max: number };
  type HospitalGroupStats = {
    n: number;                        // 그룹 전체 기관 수
    hours?: Dist & { sat: number; sun: number; night: number };   // 공개 기관 n ≥ 3만, 비율은 0~1
    openedYear?: Dist;                // 개설일 있는 기관 n ≥ 3만
    equip?: Record<string, number>;   // n ≥ 5만, 장비명 → 보유 기관 수
  };
  type HospitalEnvSnapshot = { label: string; byGroup: Record<string /* `${typeName}|${dept}` */, HospitalGroupStats> };
  ```
  label = 그 코드의 `Hospital.sigungu` 대표값(MIN). 저장 정밀도 4자리.
- 계산: 전국 Hospital을 `effectiveHoursJoin` + 진료과 목록 + 장비 목록과 함께 읽어 TS에서 그룹화(약 8만 행). 전국 시간은 QA에서 측정.
- 실행: `scripts/hospital/refresh-env-snapshot.ts`, `deploy/run-etl.sh` **content-score-daily 잡 앞단**(어린이집 스냅샷 다음). 진료시간(국립중앙의료원)이 주 1회 갱신되므로 매일이면 충분. 실패 처리는 어린이집과 같다(점수 계산 계속, 잡 exit 1). 빈 결과 exit 1, 옛 키 삭제.

## 4. 목록 정렬 점수

`weeklyHospital`에 `careEnv: 1` — 카드에 블록이 하나라도 보이면. 판정은 카드와 같은 순수 함수(`hospitalEnvBlocks`). 주간 배치에서 스냅샷을 **시군구 코드별 1회**만 읽는다(공원 리뷰 I2 교훈).

## 5. 코드 구조

- `lib/hospital-env/blocks.ts`(순수): 타입, `weekStats(week)`(주간 시간·토·일·야간), `groupKey`, `groupLabel`, `hospitalEnvBlocks(hospital, snap, nowYear)`, 비교어, 포맷.
- `lib/hospital-env/snapshot.ts`: compute / write / read.
- `app/(public)/medical/hospital/[sigunguCode]/[id]/_components/hospital-care-env.tsx`.
- 조사 함수 `withGwa`는 `lib/park-catchment/blocks.ts`에서 가져온다(새로 만들지 않음).

## 6. 테스트·검증

- 유닛: 요일 유효성(종료 ≤ 시작, 2400 초과 제외), 주간 합, 심평원 우선/국립중앙의료원 대체, 야간 경계(20:00 정각은 아님), 그룹 키(의원 진료과 있음·없음, 병원), 블록 조건, 드문 장비 임계, 연차 변환, 손상 payload.
- 통합: 시드 병원(심평원 시간·국립중앙의료원 시간·장비·진료과)으로 그룹 분포·비율·장비 빈도, 옛 키 삭제.
- SSR: 강서 3곳 시안 값, 블록 없음 → 빈 출력.
- 실데이터 QA: 바른메디내과의원(24075)·서울원병원(34807)·아비쥬의원 강서점(43378)이 시안 값과 일치. 전국 계산 시간.
- 완료 전: test·lint·typecheck·build, 새 리뷰어 리뷰.
