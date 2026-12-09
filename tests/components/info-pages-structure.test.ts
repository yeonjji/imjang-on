import { describe, it, expect, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const { statsMock } = vi.hoisted(() => {
  // 페이지 모듈이 import 시점에 JSX를 평가하므로 shim을 import보다 먼저 건다.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  (globalThis as unknown as { React: unknown }).React = require('react');
  return { statsMock: vi.fn() };
});
vi.mock('@/lib/faq/stats', () => ({ getFaqStats: () => statsMock() }));

import AboutPage from '@/app/(public)/about/page';
import ContactPage from '@/app/(public)/contact/page';
import DataSourcePage from '@/app/(public)/data-source/page';
import PrivacyPage from '@/app/(public)/privacy/page';
import TermsPage from '@/app/(public)/terms/page';
import SitemapPage from '@/app/(public)/sitemap/page';
import FaqPage from '@/app/(public)/faq/page';
import { FAQ_PAGE_ORDER } from '@/lib/faq/data';
import { LIFE_GROUPS } from '@/app/(public)/_components/life-menu';
import { updateCycles } from '@/lib/data-update-cycles';
import { isAmenityPublic } from '@/lib/amenity/visibility';
import { dataSourcesByCategory } from '@/lib/data-sources';

const r = renderToStaticMarkup;
const STATS = {
  apt: 12345, officetel: 2345, villa: 3456, maintenanceComplexes: 1111, subscriptionNotices: 222,
  subscriptionResults: 111, remnantNotices: 33, arbitraryNotices: 22, loanProducts: 85, jeonseProducts: 12,
  hospitals: 78901, pharmacies: 24567, schools: 12000, childcare: 28000, childcarePublic: 6000, parks: 23000,
  publicParkings: 17000, evStations: 60000, asOf: '2026-12-08',
};
const NO = ['var(--color-', 'font-black', 'bg-white', 'max-w-2xl'];

describe('about', () => {
  const h = r(createElement(AboutPage));
  it('띠 + 첫 블록 + 섹션 8개 순서', () => {
    expect(h).toContain('border-b border-line bg-surface');
    const ids = [...h.matchAll(/<section id="(about-[a-z]+)"/g)].map((m) => m[1]);
    expect(ids).toEqual([
      'about-services', 'about-operator', 'about-method', 'about-writing',
      'about-cycles', 'about-history', 'about-errors', 'about-funding',
    ]);
    expect(h.indexOf('공공데이터를 자체 수집·정제·결합해')).toBeLessThan(h.indexOf('id="about-services"'));
    for (const b of NO) expect(h).not.toContain(b);
  });
  it('갱신 주기 표는 updateCycles 행 그대로, 블록 안 구분선 fill', () => {
    for (const c of updateCycles(isAmenityPublic())) expect(h).toContain(`>${c.cycle}</td>`);
    expect(h).toContain('border-b border-fill last:border-b-0');
    expect(h).toContain('overflow-x-auto');
  });
});

describe('contact', () => {
  const h = r(createElement(ContactPage));
  it('띠 + 섹션 3개 순서 + 이메일 줄', () => {
    expect(h).toContain('border-b border-line bg-surface');
    const ids = [...h.matchAll(/<section id="(contact-[a-z]+)"/g)].map((m) => m[1]);
    expect(ids).toEqual(['contact-types', 'contact-steps', 'contact-operator']);
    expect(h).toContain('<p class="mt-3 text-lg font-bold text-ink">');
    expect(h.indexOf('mailto:')).toBeLessThan(h.indexOf('id="contact-types"'));
    for (const b of NO) expect(h).not.toContain(b);
  });
  it('표 머리선 line, 행 구분선 fill', () => {
    expect(h).toContain('<thead><tr class="border-b border-line">');
    expect(h).toContain('border-b border-fill last:border-b-0');
  });
});

describe('data-source', () => {
  it('설명은 띠, 분류마다 섹션, 행 구분선, 면책은 fill-subtle 블록', () => {
    const h = r(createElement(DataSourcePage));
    expect(h).toMatch(/<p class="mt-1 text-sm text-ink-sub[^"]*">임장ON은 아래 공공데이터/);
    expect(h.match(/<section id="source-\d+"/g)).toHaveLength(dataSourcesByCategory().length);
    expect(h).toContain('min-w-0 break-keep border-t border-fill py-3');
    expect(h).toMatch(/class="[^"]*bg-fill-subtle[^"]*"[^>]*><p>본 서비스는 공공누리/);
    for (const b of [...NO, 'uppercase']) expect(h).not.toContain(b);
  });
});

describe('privacy', () => {
  it('메타 줄, 조문 15개가 한 블록 안 fill 구분선', () => {
    const h = r(createElement(PrivacyPage));
    expect(h).toContain('<span class="block text-[13px] font-medium text-muted">시행일: 2026년 8월 7일 (제정: 2026년 6월 7일)</span>');
    expect(h.match(/<section class="border-t border-fill py-5 first:border-t-0"><h2 class="text-\[17px\] font-bold text-ink">/g)).toHaveLength(15);
    expect(h).toContain('min-w-[34rem]');
    expect(h).toContain('overflow-x-auto');
    for (const b of NO) expect(h).not.toContain(b);
  });
});

describe('terms', () => {
  it('조문 블록 → 개정 이력 섹션 → 문의 줄 순서', () => {
    const h = r(createElement(TermsPage));
    expect(h.indexOf('border-t border-fill py-5')).toBeLessThan(h.indexOf('id="terms-history"'));
    expect(h.indexOf('id="terms-history"')).toBeLessThan(h.indexOf('문의: '));
    for (const b of NO) expect(h).not.toContain(b);
  });
});

describe('sitemap', () => {
  it('그룹 섹션 + 행 링크 + 생활편의 live만', () => {
    const h = r(createElement(SitemapPage));
    expect(h).toMatch(/<a class="flex items-center justify-between gap-2 py-3[^"]*" href="\/list">통합 실거래가<svg/);
    expect(h).toContain('id="sitemap-life"');
    for (const g of LIFE_GROUPS) for (const it of g.items.filter((x) => !x.live)) expect(h).not.toContain(`href="${it.href}"`);
    for (const b of NO) expect(h).not.toContain(b);
  });
});

describe('faq', () => {
  it('섹션 14개 고유 앵커, 순서 = FAQ_PAGE_ORDER, 중복 faq-h 없음', async () => {
    statsMock.mockResolvedValue(STATS);
    const h = r(await FaqPage());
    const ids = [...h.matchAll(/<section id="(faq-[a-z-]+)" aria-labelledby="(faq-[a-z-]+)-h"/g)];
    expect(ids.map((m) => m[1])).toEqual(FAQ_PAGE_ORDER.map((c) => `faq-${c}`));
    for (const m of ids) expect(m[2]).toBe(m[1]);
    expect(h).not.toContain('id="faq-h"');
  });
  it('목차 둘(칩 줄·aside), 앵커만, 활성 표시 없음', async () => {
    statsMock.mockResolvedValue(STATS);
    const h = r(await FaqPage());
    expect(h.match(/<nav aria-label="주제"/g)).toHaveLength(2);
    const links = [...h.matchAll(/<a href="#(faq-[a-z-]+)"[^>]*>([^<]+)<\/a>/g)];
    expect(links.map((m) => m[1])).toEqual([...FAQ_PAGE_ORDER, ...FAQ_PAGE_ORDER].map((c) => `faq-${c}`));
    expect(links[0][2]).toBe('아파트 실거래가');
    for (const c of ['sticky top-[72px] z-10', 'lg:hidden', 'overflow-x-auto', 'sticky top-[96px] hidden w-[220px]', 'lg:block', 'max-h-[calc(100vh-112px)]']) expect(h).toContain(c);
    expect(h).toMatch(/<a href="#faq-[^"]+" class="[^"]*">/);
    const aside = h.match(/<aside class="([^"]*)"/)![1];
    expect(aside).toContain('mt-8'); expect(aside).not.toContain('pt-8');
    const toc = h.match(/<nav aria-label="주제"[\s\S]*?<\/nav>/g)!.join('');
    for (const bad of ['bg-brand-soft', 'aria-current', 'aria-pressed', '<button', 'shadow-']) expect(toc).not.toContain(bad);
  });
  it('기준일 메타 13px, 본문 열 760, 섹션 scroll-mt', async () => {
    statsMock.mockResolvedValue(STATS);
    const h = r(await FaqPage());
    expect(h).toContain('<span class="mt-1.5 block text-[13px] font-medium text-muted">답 속 숫자는 매일 새로 계산합니다 · 2026-12-08 기준</span>');
    expect(h).toContain('min-w-0 flex-1 md:max-w-[760px]'); expect(h).toContain('scroll-mt-[140px]');
    expect(h).toContain('"@type":"FAQPage"');
    for (const b of NO) expect(h).not.toContain(b);
  });
  it('stats null: 기준일 줄만 사라지고 섹션·목차는 그대로', async () => {
    statsMock.mockResolvedValue(null);
    const h = r(await FaqPage());
    expect(h).not.toContain('답 속 숫자는'); expect(h).not.toContain('text-[13px] font-medium text-muted');
    expect(h.match(/<section id="faq-/g)).toHaveLength(14);
    expect(h.match(/<a href="#faq-/g)).toHaveLength(28);
  });
});
