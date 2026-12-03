# 학교 상세 — 교육환경 비교 카드 + 학교알리미 수집 설계

- 작성: 2026-12-03 · 로드맵: `2026-12-02-amenity-detail-analysis-roadmap.md` §2 순서 4, §4
- 시안(승인 2026-12-03): https://claude.ai/artifact/6dZrrarRonT2iThumYDXGB (서울 강서구 실데이터 — 수명초·화곡중·공항고)
- 배포: AdSense 심사 결과 이후 PR #378과 함께

## 1. 화면 — `SchoolEduEnv` 카드

위치: `SchoolInfo` 아래. 제목 "교육환경, {시군구} {학교급}{와/과} 비교", 부제 "{학교명} · 같은 학교급 {n}곳 · {YYYY}년 공시(4월 1일 기준)".

| 블록 | 내용 | 표시 조건 |
|---|---|---|
| 학급당 학생 | 최신 공시 연도 값(학교알리미 계산값), 비교 "{시군구} {학교급} {n}곳 중앙값 X명 · 중앙값보다 많음/적음/비슷", 범위 막대 | 이 학교 값 + 그룹 n ≥ 3 (비교 없으면 자기 값만) |
| 수업교원 1명당 학생 | 같은 방식 | 같은 조건 |
| 학생 수 변화 | "+/−X%" (가장 이른 공시 연도 → 최신), 연도별 막대, 비교 "{시군구} {학교급} 학생 수 변화 중앙값 Y%" | 이 학교 공시 연도 ≥ 2. 비교는 그룹 n ≥ 3 |
| 학년별 학생 | 최신 연도 1~6학년(초) / 1~3학년(중·고) 가로 막대 | 학년 값이 하나 이상 > 0 |
| 배정 구역(학구도) 안 아파트 | "{k}개 단지 · 최근 12개월 실거래가 있는 단지", 비교 "학구도가 있는 {시군구} {학교급} {n}곳 중앙값 Z개 단지" | 초등학교이고 학구도 매칭(isPrimary) 있음 |

- 블록 0개면 카드 숨김. 공시가 없어도 학구도 블록만 있으면 카드는 보인다.
- 안내(`text-sm`, 해당 블록이 있을 때만): 공시는 매년 4월 1일 기준·학급당/교원당은 학교알리미 계산값·비교 중앙값은 학교별 값의 중앙값 / 학생 수 변화는 공시가 있는 연도로 계산(통폐합·신설은 연속 비교 어려움) / 학구도는 참고용, 실제 배정은 교육지원청 확인 / 이 수치들은 학교의 우열이나 교육의 질을 뜻하지 않음.
- 출처 캡션: 학교알리미(한국교육학술정보원) 공시 · (학구도 블록 있으면) 학교구역(학구도)·국토교통부 실거래가 · 비교 기준.
- 판단 문구 금지. 학생당 도서 수는 넣지 않음(API 미공시 — 2026-12-02 실호출 확인).

## 2. 수집 — 학교알리미 OpenAPI

- 엔드포인트 `https://www.schoolinfo.go.kr/openApi.do`, 인증키 `SCHOOLINFO_API_KEY`(박스 `.env.production`에만, 커밋 금지). 호출 제한 없음, 공공누리 1유형.
- **2026-01-01 이후 가입 키는 시도 전체·학교급 전체 호출 불가** → 시군구 × 학교급(02·03·04) 단위. 시군구 코드 목록은 학교알리미 `sido_sggCode.xlsx`를 `lib/schoolinfo/sgg-codes.json`(256개)으로 고정 포함.
- 호출:
  - `apiType=0`(학교기본정보, 연도 없음) — 매칭용: `SCHUL_CODE`, `SCHUL_NM`, `ATPT_OFCDC_ORG_NM`, `SCHUL_KND_SC_CODE`, `LTTUD`, `LGTUD`.
  - `apiType=09`(학년별·학급별 학생수) × `pbanYr` 최근 3개 연도 — `COL_S_SUM`(학생), `COL_C_SUM`(학급), `TEACH_CNT`(수업교원), `COL_SUM`(학급당 학생), `TEACH_CAL`(수업교원 1인당 학생), `COL_S1`~`COL_S6`(학년별 학생).
  - 실패 응답 처리: "최근 3년" 밖·"공시되지 않은 항목"·"FileInfo Empty"는 **건너뜀(정상)**, 그 외 실패·HTTP 오류는 재시도 1회 후 오류로 집계. 호출 간 0.3초.
  - 1회 실행 ≈ 256 × 3 × (1 + 3) ≈ 3,100호출.
- **매칭(학구도와 같은 원칙, 유사 매칭 금지):** 학교명(공백 제거) + 시도교육청명 + 학교급이 정확히 같은 School 후보.
  - 후보 1곳 → 매칭.
  - 후보 여러 곳(운영 실측 57쌍) → 그 후보들 중 학교알리미 좌표에서 500m 안인 곳이 정확히 1곳일 때만 매칭.
  - 그 외 → 매칭 안 함(건수 집계·로그).
  - 실측(강서구): 학교알리미 82곳 중 우리 DB에 있는 초·중·고 전부 매칭, 우리 DB에 없는 2곳은 건너뜀. 좌표만으로 가장 가까운 학교를 고르는 방식은 3/3 오매칭이라 쓰지 않는다.
- 저장: 신규 `SchoolInfoStat` — `(schoolId, year)` PK, `schulCode`, `students`, `classes`, `teachers`, `perClass Float?`, `perTeacher Float?`, `grades Int[]`(학년 순서, **초 6칸·중·고 3칸 고정**, API 값이 없으면 0. 전부 0이면 학년 블록 숨김). `onDelete: Cascade`. **과거 연도는 지우지 않고 누적**(추이가 2028년 5년으로 자람).
- 실행: 새 잡 `schoolinfo` — `scripts/ingest/schoolinfo/runner.ts` 후 스냅샷 갱신. 타이머 매월 3일 03:00 UTC(공시 정정 반영, 호출 제한 없음). `install-timers.sh`의 타이머 목록과 **하드코딩 start 목록 둘 다** 추가. 매칭 실패율 > 10% 또는 저장 0행이면 exit 1.

## 3. 비교 스냅샷

- 키 `fac_sc_<School.sigunguCode>`(98% 채움). 없으면 비교만 없음(자기 값·추이·학년·학구도 숫자는 표시).
- payload: `{ label, byKind: { [schoolKind]: { n, perClass?: Dist, perTeacher?: Dist, change?: Dist, zone?: Dist } }, zoneById: Record<schoolId, number> }`. 그룹 값은 학교별 **최신 공시 연도** 값. change = (최신 − 가장 이른) / 가장 이른 × 100, 공시 2개 연도 이상인 학교만. 정밀도 4자리.
- 학구도 단지 수: `SchoolZoneSchool(isPrimary, schoolId)` → `SchoolZone.geom` `ST_Covers` `Property(APARTMENT, redirectToId IS NULL, txCount12m > 0, location)` — 공원 카드와 같은 단지 기준. 전국 계산 시간은 QA에서 측정(강서 35곳 4.4초).
- label: 시군구 이름 — `School.address`의 둘째 토큰이 아니라 `Region`(level 2, sigunguCode)에서. 없으면 비교 블록 숨김.

## 4. 목록 정렬 점수

`weeklySchool`에 `eduEnv: 1` — 카드에 블록이 보이면. 순수 함수 `schoolEduBlocks(school, stats, snap)` 공유, 스냅샷은 시군구 코드별 1회 조회.

## 5. 코드 구조

- `lib/schoolinfo/client.ts`(호출·재시도·실패 분류), `lib/schoolinfo/match.ts`(순수 매칭), `lib/schoolinfo/sgg-codes.json`.
- `scripts/ingest/schoolinfo/runner.ts`, `prisma/migrations/<ts>_school_info_stat/`.
- `lib/school-edu/blocks.ts`(순수), `lib/school-edu/snapshot.ts`.
- `app/(public)/school/[sigunguCode]/[id]/_components/school-edu-env.tsx`.

## 6. 테스트·검증

- 유닛: 응답 파싱·실패 분류(3종 정상 건너뜀), 매칭(유일·동명 좌표 결정·동명 미결정·학교급 불일치), 블록 조건, 추이 계산(1개 연도면 없음), 조사.
- 통합: 마이그레이션 적용 후 SchoolInfoStat upsert·누적, 스냅샷(그룹 분포·학구도 단지 수·옛 키 삭제).
- SSR: 강서 3곳 시안 값.
- 실데이터 QA: 운영 키로 강서구만 수집해 로컬 DB에 적재 → 화면 3곳 대조. 전국 수집·스냅샷 시간은 배포 후 첫 실행에서 측정(사용자 승인 후).
- 배포 전제: 박스 `.env.production`에 `SCHOOLINFO_API_KEY` 추가(사용자 승인), 마이그레이션은 배포 시 자동 적용.
