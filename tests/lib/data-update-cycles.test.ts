import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { UPDATE_CYCLES, HOME_UPDATE_ROWS, updateCycles } from '@/lib/data-update-cycles';

// 타이머를 바꾸면 이 테스트가 깨져 /about·홈 갱신 주기 문구를 같이 고치게 한다(2026-12-08 표가 실제와 어긋났던 문제).
const timers = readFileSync('deploy/systemd/install-timers.sh', 'utf8');

describe('데이터 갱신 주기', () => {
  it('타이머가 있는 항목은 install-timers.sh의 잡·시각과 정확히 같다', () => {
    for (const c of UPDATE_CYCLES) {
      if (c.job === null) continue;
      expect(timers, `${c.data}`).toContain(`${c.job}|${c.timer}`);
    }
  });
  it('홈 요약 행도 모두 실제 타이머를 가리킨다', () => {
    for (const r of HOME_UPDATE_ROWS) expect(timers, r.data).toContain(`${r.job}|${r.timer}`);
  });
  it('2026-12-08 누락됐던 항목이 있다', () => {
    const names = UPDATE_CYCLES.map((c) => c.data).join(' / ');
    for (const k of ['병원 진료시간', '약국 영업시간', '학교 공시', '아파트 관리비', '건축물대장']) expect(names).toContain(k);
  });
  it('상권·편의시설은 공개 상태일 때만 보인다', () => {
    expect(updateCycles(false).some((c) => c.data.includes('상권'))).toBe(false);
    expect(updateCycles(true).some((c) => c.data.includes('상권'))).toBe(true);
  });
});
