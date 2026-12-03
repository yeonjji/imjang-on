import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const etl = readFileSync('deploy/run-etl.sh', 'utf8');
const timers = readFileSync('deploy/systemd/install-timers.sh', 'utf8');
const envEx = readFileSync('deploy/.env.production.example', 'utf8');

describe('schoolinfo ETL 배선', () => {
  it('수집 후 스냅샷, 수집 실패면 스냅샷 안 함', () => {
    const arm = etl.slice(etl.indexOf('schoolinfo)'), etl.indexOf(';;', etl.indexOf('schoolinfo)')));
    expect(arm).toMatch(/scripts\/ingest\/schoolinfo\/runner\.ts \|\| exit \$\?/);
    expect(arm.indexOf('runner.ts')).toBeLessThan(arm.indexOf('scripts/school/refresh-edu-snapshot.ts'));
  });
  it('타이머 매월 3일 03:00 UTC, 설치 직후 start 목록에도', () => {
    expect(timers).toContain('schoolinfo|*-*-03 03:00:00');
    expect(timers.split('\n').find((l) => l.startsWith('sudo systemctl start'))!).toContain('imjang-etl@schoolinfo.timer');
  });
  it('env 예시에 키 이름만', () => expect(envEx).toMatch(/^SCHOOLINFO_API_KEY=$/m));
});
