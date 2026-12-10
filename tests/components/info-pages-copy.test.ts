import { describe, it, expect, vi } from 'vitest';
import * as React from 'react';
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
import NotFound from '@/app/not-found';
import ErrorPage from '@/app/error';

const STATS = {
  apt: 12345, officetel: 2345, villa: 3456, maintenanceComplexes: 1111, subscriptionNotices: 222,
  subscriptionResults: 111, remnantNotices: 33, arbitraryNotices: 22, loanProducts: 85, jeonseProducts: 12,
  hospitals: 78901, pharmacies: 24567, schools: 12000, childcare: 28000, childcarePublic: 6000, parks: 23000,
  publicParkings: 17000, evStations: 60000, asOf: '2026-12-08',
};

const stripToc = (h: string) => h.replace(/<nav aria-label="주제"[\s\S]*?<\/nav>/g, '');
const text = (h: string) => stripToc(h).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const hrefs = (h: string) => [...stripToc(h).matchAll(/href="([^"]*)"/g)].map((m) => m[1]);

const PAGES: [string, () => Promise<React.ReactElement> | React.ReactElement][] = [
  ['about', () => createElement(AboutPage)],
  ['contact', () => createElement(ContactPage)],
  ['data-source', () => createElement(DataSourcePage)],
  ['privacy', () => createElement(PrivacyPage)],
  ['terms', () => createElement(TermsPage)],
  ['sitemap', () => createElement(SitemapPage)],
  ['faq', async () => { statsMock.mockResolvedValue(STATS); return (await FaqPage()) as React.ReactElement; }],
  ['not-found', () => createElement(NotFound)],
  ['error', () => createElement(ErrorPage, { error: Object.assign(new Error('x'), { digest: 'd1' }), reset: () => {} })],
];

describe('정보 화면 문구·링크 base', () => {
  it.each(PAGES)('%s: 보이는 글자와 링크 순서가 base와 같다', async (_, el) => {
    const h = renderToStaticMarkup(await el());
    expect({ text: text(h), hrefs: hrefs(h) }).toMatchSnapshot();
  });
});
