import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const etl = readFileSync('deploy/run-etl.sh', 'utf8');
const timers = readFileSync('deploy/systemd/install-timers.sh', 'utf8');
const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as { scripts: Record<string, string> };

describe('pharmacy-nemc ETL 배선', () => {
  it('잡이 수집기를 부른다', () => expect(etl).toMatch(/pharmacy-nemc\)\s+\$DC pnpm tsx scripts\/ingest\/pharmacy-nemc\/runner\.ts/));
  it('타이머 토 23:00 UTC, 설치 직후 start 목록에도', () => {
    expect(timers).toContain('pharmacy-nemc|Sat *-*-* 23:00:00'); // building-register(매일 21:00, 100분)와 안 겹치게
    expect(timers.split('\n').find((l) => l.startsWith('sudo systemctl start'))!).toContain('imjang-etl@pharmacy-nemc.timer');
  });
  it('수동 실행 스크립트', () => expect(pkg.scripts['ingest:pharmacy-nemc']).toContain('scripts/ingest/pharmacy-nemc/runner.ts'));
});
