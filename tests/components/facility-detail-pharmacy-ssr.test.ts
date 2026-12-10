import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';

(globalThis as unknown as { React: typeof React }).React = React;

import type { PharmacyRecord } from '@/lib/pharmacy';
import { PharmacyHours } from '@/app/(public)/medical/pharmacy/[sigunguCode]/[id]/_components/pharmacy-hours';
import { PharmacyInfo } from '@/app/(public)/medical/pharmacy/[sigunguCode]/[id]/_components/pharmacy-info';
import { PharmacyNeighborhood } from '@/app/(public)/medical/pharmacy/[sigunguCode]/[id]/_components/pharmacy-neighborhood';
import { PharmacyHero } from '@/app/(public)/medical/pharmacy/[sigunguCode]/[id]/_components/pharmacy-hero';
import { PharmacySidebar } from '@/app/(public)/medical/pharmacy/[sigunguCode]/[id]/_components/pharmacy-sidebar';

const r = renderToStaticMarkup;
const D = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun', 'Hol'] as const;
const H = (cells: ([number, number] | null)[], note: string | null = null) => ({
  ...Object.fromEntries(D.flatMap((d, i) => [[`open${d}`, cells[i]?.[0] ?? null], [`close${d}`, cells[i]?.[1] ?? null]])),
  note,
}) as never;

const pharmacy = {
  id: BigInt(7), name: '초록문약국', address: '서울특별시 송파구 중대로 1, 1층', tel: '02-123-4567',
  openedAt: new Date('2015-03-01T00:00:00Z'), sigunguCode: '11710',
} as unknown as PharmacyRecord;
const crumbs = [{ label: '홈', href: '/' }, { label: '초록문약국' }];

describe('약국 상세 B안', () => {
  it('hours: DetailSection id·캡션, 행 border-fill, 오늘 행 강조는 fill, 안내 문장 text-sm', () => {
    const h = r(createElement(PharmacyHours, {
      name: '초록문약국', address: '서울특별시 송파구 중대로 1, 1층',
      hours: H([[830, 1930], [830, 1930], [830, 1930], [830, 1930], [830, 1930], [830, 1400], null, null], '연중무휴'),
    }));
    expect(h).toMatch(/<section[^>]*id="hours"/);
    expect(h).toMatch(/text-muted">초록문약국 · 서울특별시 송파구 중대로 1</);
    for (const c of ['border-b border-fill', '[&amp;:has([data-today])]:bg-fill', 'md:rounded-section', 'tabular-nums']) expect(h).toContain(c);
    expect(h).toMatch(/<p class="[^"]*text-sm[^"]*">공개된 시간표 기준입니다/);
    for (const bad of ['var(--color-', 'rounded-xl']) expect(h).not.toContain(bad);
  });
  it('info: 정보 행, truncate 없음 / 빈 행이면 null', () => {
    const h = r(createElement(PharmacyInfo, { pharmacy }));
    expect(h).toMatch(/<section[^>]*id="info"/);
    expect(h).toContain('기본 정보');
    expect(h).toContain('border-fill');
    expect(h).not.toContain('truncate');
    expect(h).not.toContain('var(--color-');
    expect(r(createElement(PharmacyInfo, { pharmacy: { id: BigInt(1), name: '', address: '' } as unknown as PharmacyRecord }))).toBe('');
  });
  it('neighborhood: 타일 border-fill, 각주 13px / 타일 0개면 null', () => {
    const h = r(createElement(PharmacyNeighborhood, { years: 11, openedYear: 2015, dong: { dong: '잠실동', count: 9, openedRank: 3 } as never, sundayClinics: 4 }));
    expect(h).toMatch(/<section[^>]*id="neighborhood"/);
    expect(h).toContain('rounded-card border border-fill');
    expect(h).toContain('text-[13px]');
    expect(h).not.toContain('var(--color-');
    expect(r(createElement(PharmacyNeighborhood, { years: null, openedYear: null, dong: null, sundayClinics: 0 }))).toBe('');
  });
  it('hero: eyebrow 약국 · 2015년 개설, 💊 없음', () => {
    const h = r(createElement(PharmacyHero, { pharmacy, breadcrumb: crumbs }));
    expect(h).toContain('약국');
    expect(h).toContain('2015년 개설');
    expect(h).not.toContain('💊');
    expect(h).toContain('lucide-map-pin'); expect(h).toContain('>서울특别시 송파구 중대로 1, 1층<'.replace('别','별')); expect(h).toContain('lucide-phone');
    for (const bad of ['📍', '📞']) expect(h).not.toContain(bad);
    expect(h).toContain('text-brand');
    expect(h).not.toContain('var(--color-');
  });
  it('sidebar: 같은 지역 약국 목록, 비면 null', () => {
    const h = r(createElement(PharmacySidebar, { pharmacies: [{ id: BigInt(8), name: '이웃약국', address: '서울 송파구 1' }] as never, sigunguCode: '11710' }));
    expect(h).toContain('같은 지역 약국');
    expect(h).toContain('이웃약국');
    expect(h).toContain('이 지역 약국 더보기 →');
    expect(r(createElement(PharmacySidebar, { pharmacies: [], sigunguCode: '11710' }))).toBe('');
  });
  it('TodayBadge 소스: Badge brand 톤 + data-today', () => {
    const s = readFileSync(join(process.cwd(), 'app/(public)/medical/pharmacy/[sigunguCode]/[id]/_components/today-badge.tsx'), 'utf8');
    expect(s).toContain('tone="brand"'); expect(s).toContain('data-today'); expect(s).not.toContain('var(--color-');
  });
});
