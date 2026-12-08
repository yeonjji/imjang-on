#!/usr/bin/env bash
# 온박스 ETL 디스패처 — systemd 타이머가 잡 키로 호출. localhost DB(compose network)에 적재.
# 워크플로 커맨드 이식(2026-07-22 실측): transactions runner는 인자 없으면 api=all/mode=daily.
set -uo pipefail
cd /opt/imjang
DC="docker compose -f deploy/docker-compose.yml --env-file deploy/.env.production run --rm etl"

case "${1:?job key required}" in
  transactions-daily)
    $DC pnpm ingest:run
    $DC pnpm tsx scripts/dashboard/refresh-snapshot.ts
    $DC pnpm tsx scripts/guide/refresh-data-snapshot.ts
    $DC pnpm tsx scripts/subscription/refresh-median-snapshot.ts
    $DC pnpm tsx scripts/apt-region/refresh-snapshot.ts  # 아파트 상세 지역 비교(시군구×면적대 ㎡당 분포)
    ;;
  subscriptions)
    for s in apt urbty remndr pblpvt opt lh; do
      $DC pnpm tsx scripts/ingest/subscriptions/runner.ts --source="$s" || echo "WARN: subscriptions $s failed"
    done
    # 청약 결과(경쟁률·가점·특별공급): 공고 수집 뒤, 30분 예산
    $DC pnpm tsx scripts/ingest/subscription-results/runner.ts || echo "WARN: subscription-results failed"
    # 공고별 분양가 ÷ 주변 신축 시세(새 공고·공고 후 60일 이내만 계산)
    $DC pnpm tsx scripts/subscription/refresh-newbuild-snapshot.ts || echo "WARN: subscription-newbuild failed"
    # 같은 시도·비슷한 ㎡당 분양가 공고의 1순위 해당지역 경쟁률(청약 결과 수집 뒤, 전체 재계산)
    $DC pnpm tsx scripts/subscription/refresh-peer-competition-snapshot.ts || echo "WARN: subscription-peer-competition failed"
    ;;
  amenities)
    # school=NEIS_API_KEY / childcare=CHILDCARE_API_KEY 필요(미설정 시 해당 소스만 실패, 나머지 정상)
    for s in ev-charger traditional-market store park school childcare parking; do
      $DC pnpm tsx scripts/ingest/amenities/runner.ts --source="$s" || echo "WARN: amenities $s failed"
    done
    ;;
  loan)             $DC pnpm tsx scripts/ingest/loan/runner.ts ;;
  jeonse-guarantee) $DC pnpm tsx scripts/ingest/jeonse-guarantee/runner.ts ;;
  board-posts)      $DC pnpm tsx scripts/ingest/posts/runner.ts ;;
  seed-regions)     $DC pnpm tsx scripts/ingest/regions/seed-from-api.ts ;;
  subway)           $DC pnpm ingest:subway ;;  # 레일포털에서 자동 다운로드→적재
  apt-maintenance-cost) $DC pnpm tsx scripts/ingest/apt-maintenance-cost/runner.ts ;;  # 일일 한도까지 진행, 다음 날 이어 받음
  building-register) $DC pnpm tsx scripts/ingest/building-register/runner.ts ;;  # 100분 예산, 다음 날 이어 받음
  hospital-nemc)     $DC pnpm tsx scripts/ingest/hospital-nemc/runner.ts ;;  # 주 1회 전국 진료시간
  pharmacy-nemc)     $DC pnpm tsx scripts/ingest/pharmacy-nemc/runner.ts ;;  # 주 1회 전국 약국 영업시간
  property-aggregates) $DC pnpm tsx scripts/ingest/property-aggregates/runner.ts --mode=daily ;;  # 12개월 경계 + 재집계 대기열 비우기(S2)
  property-aggregate-check) $DC pnpm tsx scripts/ingest/property-aggregates/runner.ts --mode=check ;;  # 주간 차이 점검(dry-run, S5 전까지 대기열에 안 넣음)
  schoolinfo)
    # 학교알리미 공시(학생·학급·교원) 수집 → 학교 상세 교육환경 비교 스냅샷. SCHOOLINFO_API_KEY 필요
    $DC pnpm tsx scripts/ingest/schoolinfo/runner.ts || exit $?
    $DC pnpm tsx scripts/school/refresh-edu-snapshot.ts ;;
  content-score-daily)
    # 어린이집 상세 보육환경 비교(시군구×유형 분포) — 실패해도 점수 갱신은 계속하되(전날 스냅샷 유지), 잡은 실패로 끝내 알린다
    snap_fail=0
    $DC pnpm tsx scripts/childcare/refresh-env-snapshot.ts || { echo "WARN: childcare-env snapshot failed"; snap_fail=1; }
    $DC pnpm tsx scripts/hospital/refresh-env-snapshot.ts || { echo "WARN: hospital-env snapshot failed"; snap_fail=1; }  # 병원 상세 진료환경 비교
    $DC pnpm tsx scripts/ingest/content-score/runner.ts --mode=daily || exit $?   # 목록 정렬 점수(자체 정보)
    [ "$snap_fail" = 0 ] || exit 1 ;;
  content-score-weekly)
    # 공원 상세 생활권·면적·시설 비교(점수가 이 스냅샷을 읽으므로 먼저). 실패해도 점수는 계속하되 잡은 실패로 끝내 알린다
    snap_fail=0
    $DC pnpm tsx scripts/park/refresh-catchment-snapshot.ts || { echo "WARN: park-catchment snapshot failed"; snap_fail=1; }
    $DC pnpm tsx scripts/ingest/content-score/runner.ts --mode=weekly || exit $?  # 주변·비교 정보(실제 주기는 월 1회 — 잡 키만 weekly), 청크 사이 쉬기
    [ "$snap_fail" = 0 ] || exit 1 ;;
  *) echo "unknown job: $1" >&2; exit 2 ;;
esac
