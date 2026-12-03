import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const etl = readFileSync('deploy/run-etl.sh', 'utf8');
const timers = readFileSync('deploy/systemd/install-timers.sh', 'utf8');

describe('content-score ETL 배선', () => {
  it('run-etl.sh에 daily·weekly 잡이 있다', () => {
    expect(etl).toMatch(/content-score-daily\)[\s\S]*?\$DC pnpm tsx scripts\/ingest\/content-score\/runner\.ts --mode=daily[\s\S]*?;;/);
    expect(etl).toMatch(/content-score-weekly\)[\s\S]*?\$DC pnpm tsx scripts\/ingest\/content-score\/runner\.ts --mode=weekly/);
  });
  it('daily 잡이 점수 계산 전에 어린이집 보육환경 스냅샷을 갱신하고, 실패해도 점수는 계속한다', () => {
    const arm = etl.slice(etl.indexOf('content-score-daily)'), etl.indexOf('content-score-weekly)'));
    const snap = arm.indexOf('scripts/childcare/refresh-env-snapshot.ts ||');
    const score = arm.indexOf('scripts/ingest/content-score/runner.ts --mode=daily');
    expect(snap).toBeGreaterThan(-1);
    expect(snap).toBeLessThan(score);
  });
  it('스냅샷 실패는 점수 계산 뒤 잡 실패로 남는다 — WARN만 찍고 삼키지 않는다(리뷰 I3)', () => {
    const arm = etl.slice(etl.indexOf('content-score-daily)'), etl.indexOf('content-score-weekly)'));
    expect(arm).toMatch(/refresh-env-snapshot\.ts \|\| \{[^}]*snap_fail=1/);
    const score = arm.indexOf('runner.ts --mode=daily');
    const fail = arm.indexOf('exit 1');
    expect(fail).toBeGreaterThan(score);
  });
  it('타이머: daily 매일 04:00, 주변·비교(weekly 잡)는 월 1회 — 시설 수집(매월 1일) 다음 날 2일 04:30 UTC', () => {
    expect(timers).toContain('content-score-daily|*-*-* 04:00:00');
    expect(timers).toContain('content-score-weekly|*-*-02 04:30:00');
    expect(timers).not.toContain('content-score-weekly|Sun');
  });
  it('설치 직후 start 목록에도 들어 있다(하드코딩 목록)', () => {
    const start = timers.split('\n').find((l) => l.startsWith('sudo systemctl start'))!;
    expect(start).toContain('imjang-etl@content-score-daily.timer');
    expect(start).toContain('imjang-etl@content-score-weekly.timer');
  });
  it('weekly 잡이 점수 계산 전에 공원 생활권 스냅샷을 갱신하고, 실패는 잡 실패로 남긴다', () => {
    const start = etl.indexOf('content-score-weekly)');
    const arm = etl.slice(start, etl.indexOf(';;', etl.indexOf('[ "$snap_fail" = 0 ]', start)));
    const snap = arm.indexOf('scripts/park/refresh-catchment-snapshot.ts ||');
    const score = arm.indexOf('runner.ts --mode=weekly');
    expect(snap).toBeGreaterThan(-1);
    expect(snap).toBeLessThan(score);
    expect(arm).toMatch(/refresh-catchment-snapshot\.ts \|\| \{[^}]*snap_fail=1/);
    expect(arm.indexOf('exit 1')).toBeGreaterThan(score);
  });
  it('daily 잡이 점수 계산 전에 병원 진료환경 스냅샷도 갱신하고, 실패는 잡 실패로 남긴다', () => {
    const arm = etl.slice(etl.indexOf('content-score-daily)'), etl.indexOf('content-score-weekly)'));
    const snap = arm.indexOf('scripts/hospital/refresh-env-snapshot.ts ||');
    expect(snap).toBeGreaterThan(-1);
    expect(snap).toBeLessThan(arm.indexOf('runner.ts --mode=daily'));
    expect(arm).toMatch(/hospital\/refresh-env-snapshot\.ts \|\| \{[^}]*snap_fail=1/);
  });
});
