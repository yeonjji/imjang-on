import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Badge } from '@/components/ui/badge';
import { usageTagTone } from '@/lib/loan/usage-tone';

(globalThis as unknown as { React: typeof React }).React = React;

const css = readFileSync(join(process.cwd(), 'app/globals.css'), 'utf8');
const theme = /@theme\s*\{([\s\S]*?)\n\}/.exec(css)?.[1] ?? '';
const tokens = new Map<string, string>();
for (const m of theme.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
  tokens.set(m[1], m[2].replace(/\s+/g, '').toLowerCase());
}
const get = (name: string) => tokens.get(name);
const r = (el: React.ReactElement) => renderToStaticMarkup(el);

function luminance(hex: string): number {
  const n = parseInt(hex.replace('#', ''), 16);
  const [rr, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * rr + 0.7152 * g + 0.0722 * b;
}
function contrast(fg: string, bg: string): number {
  const [a, b] = [luminance(fg), luminance(bg)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
}

const TAG_PAIRS = {
  주거: ['sub-open', '#1d44ae', '#ebf1ff'],
  생계: ['sub-start', '#18794e', '#e6f6ec'],
  운영: ['sub-upcoming', '#5b3fc4', '#f1edfd'],
  창업: ['sub-d1', '#8a5300', '#fff4d4'],
  학자금: ['loan-edu', '#a8174e', '#fdeef4'],
  저금리전환: ['loan-refi', '#3f5266', '#eef2f6'],
} as const;

describe('금융 자금용도 태그 팔레트', () => {
  it.each(Object.entries(TAG_PAIRS))('%s: 토큰 값이 스펙 §2.1과 같고 대비 4.5 이상', (_k, [tone, fg, bg]) => {
    expect(get(`--color-${tone}`)).toBe(fg);
    expect(get(`--color-${tone}-bg`)).toBe(bg);
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });

  it.each([
    ['주거', 'sub-open'], ['전월세보증금', 'sub-open'], ['생계', 'sub-start'], ['생활안정', 'sub-start'], ['생활안정자금', 'sub-start'], ['재해복구비', 'neutral'], ['배우자장제비', 'neutral'], ['기타', 'neutral'],
    ['운영·시설', 'sub-upcoming'], ['운영ㆍ시설', 'sub-upcoming'], ['운전', 'sub-upcoming'],
    ['창업', 'sub-d1'], ['창업·운영', 'sub-d1'], ['학자금', 'loan-edu'],
    ['저금리전환', 'loan-refi'], ['대환', 'loan-refi'], ['의료비', 'neutral'], ['', 'neutral'],
  ])('usageTagTone(%s) = %s', (tag, tone) => expect(usageTagTone(tag)).toBe(tone));

  it('Badge 새 톤은 토큰 유틸리티, 기존 톤 출력 불변', () => {
    expect(r(createElement(Badge, { tone: 'loan-edu' }, '학자금'))).toBe(
      '<span class="inline-flex items-center gap-1 rounded-tag px-2 py-0.5 text-xs font-bold bg-loan-edu-bg text-loan-edu">학자금</span>',
    );
    expect(r(createElement(Badge, { tone: 'loan-refi' }, 'x'))).toContain('bg-loan-refi-bg text-loan-refi');
    expect(r(createElement(Badge, { tone: 'sub-upcoming' }, 'x'))).toContain('bg-sub-upcoming-bg text-sub-upcoming');
    expect(r(createElement(Badge, null, 'x'))).toContain('bg-fill text-ink-sub');
  });
});
