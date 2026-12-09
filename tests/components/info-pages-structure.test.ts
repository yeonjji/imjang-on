import { describe, it, expect, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

vi.hoisted(() => {
  // 페이지 모듈이 import 시점에 JSX를 평가하므로 shim을 import보다 먼저 건다.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  (globalThis as unknown as { React: unknown }).React = require('react');
});

import AboutPage from '@/app/(public)/about/page';
import ContactPage from '@/app/(public)/contact/page';
import DataSourcePage from '@/app/(public)/data-source/page';
import PrivacyPage from '@/app/(public)/privacy/page';
import TermsPage from '@/app/(public)/terms/page';
import SitemapPage from '@/app/(public)/sitemap/page';
import { LIFE_GROUPS } from '@/app/(public)/_components/life-menu';
import { updateCycles } from '@/lib/data-update-cycles';
import { isAmenityPublic } from '@/lib/amenity/visibility';
import { dataSourcesByCategory } from '@/lib/data-sources';

const r = renderToStaticMarkup;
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
    expect(h).toContain('border-b border-line');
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
