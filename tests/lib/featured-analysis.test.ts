import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { FEATURED_ANALYSIS, koreanCount } from '@/lib/home/featured-analysis';

// 홈 대표 분석 수치는 가이드 원문(content/guides)과 같아야 한다 — 원문을 고치면 이 테스트가 깨진다.
const md = readFileSync(`content/guides/${FEATURED_ANALYSIS.guideSlug}.md`, 'utf8');

describe('홈 대표 분석 = 가이드 원문', () => {
  it('유형별 등록 건물 수·비율이 원문 표와 같다', () => {
    for (const r of FEATURED_ANALYSIS.rows) {
      expect(md, r.label).toContain(`| ${r.label} | ${koreanCount(r.buildings)}곳 | ${r.pct.toFixed(1)}% |`);
    }
  });
  it('기간·제외·집계일·출처가 원문과 같다', () => {
    expect(md).toContain('2025년 10월부터 2026년 9월까지');
    expect(md).toContain('해제 거래 제외');
    expect(md).toContain(`${FEATURED_ANALYSIS.meta.asOf} 조회`);
    expect(md).toContain(`sourceName: ${FEATURED_ANALYSIS.meta.source}`);
  });
  it('koreanCount: 원문 표기와 같은 만 단위', () => {
    expect(koreanCount(45750)).toBe('4만 5,750');
    expect(koreanCount(189914)).toBe('18만 9,914');
    expect(koreanCount(17991)).toBe('1만 7,991');
  });
});
