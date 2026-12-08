import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PharmacyHours } from '@/app/(public)/medical/pharmacy/[sigunguCode]/[id]/_components/pharmacy-hours';

(globalThis as unknown as { React: typeof React }).React = React;

const D = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun', 'Hol'] as const;
const H = (cells: ([number, number] | null)[], note: string | null = null) => ({
  ...Object.fromEntries(D.flatMap((d, i) => [[`open${d}`, cells[i]?.[0] ?? null], [`close${d}`, cells[i]?.[1] ?? null]])),
  note,
}) as never;
const html = (hours: unknown, name = '햇살약국') =>
  renderToStaticMarkup(createElement(PharmacyHours, { name, address: '서울특별시 강서구 곰달래로 223, 화곡동상가 104호 (화곡동)', hours: hours as never }));

describe('PharmacyHours SSR', () => {
  it('햇살약국 — 묶음·24시간·약국 안내·출처', () => {
    const h = html(H([[0, 2400], [0, 2400], [0, 2400], [0, 2400], [0, 2400], [900, 1500], null, [0, 2400]], '24시간 영업 / 연중무휴'));
    expect(h).toContain('요일별 영업시간');
    expect(h).toContain('햇살약국 · 서울특별시 강서구 곰달래로 223');
    expect(h).toContain('월~금');
    expect(h).toContain('24시간');
    expect(h).toContain('09:00 – 15:00');
    expect(h).toContain('공개 시간 없음');
    expect(h).toContain('약국 안내');
    expect(h).toContain('24시간 영업 / 연중무휴');
    expect(h).toContain('국립중앙의료원');
    expect(h).toMatch(/<th scope="row"[^>]*>/);
  });
  it('온누리큰사랑약국 — 잘못된 목요일은 확인 필요 + 공개값', () => {
    const h = html(H([[900, 1900], [900, 1900], [900, 1900], [900, 2900], [900, 1900], [900, 1600], [900, 1600], null]), '온누리큰사랑약국');
    expect(h).toContain('확인 필요');
    expect(h).toContain('공개값 09:00–29:00');
    expect(h).toContain('토·일');
  });
  it('첫 렌더에 오늘 배지 없음, 안내 text-sm, 판단 문구 없음', () => {
    const h = html(H([[830, 1930], [830, 1930], [830, 1930], [830, 1930], [830, 1930], [830, 1400], null, null]), '초록문약국');
    expect(h).not.toContain('오늘');
    expect(h).toMatch(/<p class="[^"]*text-sm[^"]*">공개된 시간표 기준입니다/);
    for (const w of ['좋', '우수', '추천']) expect(h).not.toContain(w);
  });
  it('행이 없거나 8칸이 비면 빈 출력', () => {
    expect(html(null)).toBe('');
    expect(html(H([]))).toBe('');
  });
});

describe('리뷰: 대비', () => {
  it('표 안 흐린 글자는 강조 줄 배경에서도 AA인 muted-on-soft를 쓴다', () => {
    const h = html(H([[900, 1900], [900, 1900], [900, 1900], [900, 2900], null, null, null, null]), '온누리큰사랑약국');
    const table = h.slice(h.indexOf('<table'), h.indexOf('</table>'));
    expect(table).not.toContain('text-[var(--color-muted)]');
    expect(table).toContain('text-[var(--color-muted-on-soft)]');
  });
});
