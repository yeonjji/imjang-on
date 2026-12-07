import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

describe('학교 시군구 코드 채우기 배선', () => {
  it('매월 학교 적재 직후 빈 코드를 채운다', () => {
    const src = readFileSync('scripts/ingest/amenities/runner.ts', 'utf8');
    const arm = src.slice(src.indexOf("source === 'school'"), src.indexOf('} else if', src.indexOf("source === 'school'")));
    expect(arm.indexOf('ingestSchools()')).toBeGreaterThan(-1);
    expect(arm.indexOf('fillSchoolSigunguCodes()')).toBeGreaterThan(arm.indexOf('ingestSchools()'));
  });
});
