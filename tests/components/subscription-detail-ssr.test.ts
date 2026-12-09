import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ScheduleTimeline } from '@/app/(public)/subscription/[id]/_components/schedule-timeline';
import { UnitSupplyTable } from '@/app/(public)/subscription/[id]/_components/unit-supply-table';
import { SpecialSupplyBreakdown } from '@/app/(public)/subscription/[id]/_components/special-supply-breakdown';
import { specialSupplyBreakdown } from '@/lib/subscription/apt-detail';
import { SubscriptionHero } from '@/app/(public)/subscription/[id]/_components/subscription-hero';
import { SubscriptionResultsSection } from '@/app/(public)/subscription/[id]/_components/subscription-results-section';
import { SubscriptionSidebar } from '@/app/(public)/subscription/[id]/_components/subscription-sidebar';
import { PriceComparisonView } from '@/app/(public)/subscription/[id]/_components/price-comparison';
import { buildResultsView } from '@/lib/insights/subscription-results';
import type { SubscriptionUnit } from '@prisma/client';
import type { SubscriptionDetail } from '@/lib/subscription';

(globalThis as unknown as { React: typeof React }).React = React;

const r = renderToStaticMarkup;

const unitRaw = {
  SUPLY_AR: '81.0969', SPSPLY_HSHLDCO: 205, NWBB_HSHLDCO: 49, LFE_FRST_HSHLDCO: 36, INSTT_RECOMEND_HSHLDCO: 36,
  MNYCH_HSHLDCO: 24, NWWDS_HSHLDCO: 24, OLD_PARNTS_SUPORT_HSHLDCO: 12, YGMN_HSHLDCO: 0,
  TRANSR_INSTT_ENFSN_HSHLDCO: 0, ETC_HSHLDCO: 24,
};
const unit = {
  id: BigInt(7), noticeId: BigInt(1), modelNo: '01', houseType: '059.7100A', area: 81.0969,
  generalSupply: 37, specialSupply: 205, topAmount: 61345, rawJson: unitRaw,
} as unknown as SubscriptionUnit;

const notice = (category: string, rawJson: Record<string, unknown>) =>
  ({
    id: BigInt(1), category, name: '테스트', regionName: '경기', developer: '주식회사 대광', rawJson,
    noticeDate: new Date('2026-11-12'), receiptBegin: new Date('2026-11-23'), receiptEnd: new Date('2026-11-25'),
    winnerDate: new Date('2026-12-15'), contractBegin: null, contractEnd: null, moveInYm: null,
    totalSupply: 592, units: [unit],
  }) as unknown as SubscriptionDetail;

const apt = {
  RENT_SECD_NM: '분양주택', HOUSE_DTL_SECD_NM: '민영', SPECLT_RDN_EARTH_AT: 'Y',
  SPSPLY_RCEPT_BGNDE: '2026-11-23', SPSPLY_RCEPT_ENDDE: '2026-11-23',
  GNRL_RNK1_CRSPAREA_RCPTDE: '2026-11-24', GNRL_RNK1_CRSPAREA_ENDDE: '2026-11-24',
  GNRL_RNK1_ETC_AREA_RCPTDE: '2026-11-25', GNRL_RNK1_ETC_AREA_ENDDE: '2026-11-25',
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-11-24T03:00:00Z'));
});
afterEach(() => {
  vi.useRealTimers();
});

describe('SubscriptionHero', () => {
  it('PageHeader 띠: 상태(sub-d1) → 유형 배지, h1, 설명, 공고 배지, 수치 4칸', () => {
    const h = r(createElement(SubscriptionHero, { notice: notice('APT', apt) }));
    expect(h).toContain('border-b border-line bg-surface');
    expect(h).toMatch(/bg-sub-d1-bg text-sub-d1[^>]*>접수중 · D-1<\/span><span class="[^"]*bg-fill text-ink-sub[^"]*">아파트</);
    expect(h).toMatch(/<h1 [^>]*>테스트<\/h1>/);
    expect(h).toContain('경기 · 시행 주식회사 대광');
    for (const t of ['민영주택', '투기과열지구', '청약홈 공고 기준']) expect(h).toContain(t);
    const dts = [...h.matchAll(/<dt[^>]*>([^<]+)<\/dt><dd[^>]*>([^<]+)<\/dd>/g)].map((m) => [m[1], m[2]]);
    expect(dts).toEqual([['총 공급', '592세대'], ['분양가', '6.13억'], ['접수기간', '11.23~11.25'], ['당첨발표', '2026-12-15']]);
    for (const c of ['md:border-l md:border-fill', 'min-w-0', 'break-words', 'tabular-nums']) expect(h).toContain(c);
    for (const bad of ['📋', 'rounded-card', 'var(--color-', 'tone="blue"', 'bg-brand-soft text-brand-strong">아파트']) expect(h).not.toContain(bad);
  });
  it('임대·값 없음: 공급금액 라벨, -, 일정 미정, 공고 배지 줄 없음', () => {
    const n = { ...notice('PUB_PRIV_RENT', {}), totalSupply: null, winnerDate: null, receiptBegin: null, receiptEnd: null, units: [] } as unknown as SubscriptionDetail;
    const h = r(createElement(SubscriptionHero, { notice: n }));
    const dts = [...h.matchAll(/<dt[^>]*>([^<]+)<\/dt><dd[^>]*>([^<]+)<\/dd>/g)].map((m) => [m[1], m[2]]);
    expect(dts).toEqual([['총 공급', '-'], ['공급금액', '-'], ['접수기간', '일정 미정'], ['당첨발표', '-']]);
    expect(h).not.toContain('청약홈 공고 기준');
    expect(h).toContain('bg-sub-closed-bg');
  });
  it('히어로에 "오늘" 진행 표시를 새로 만들지 않는다(상태 배지 문구 외)', () => {
    const h = r(createElement(SubscriptionHero, { notice: notice('APT', apt) }));
    expect(h.replace('오늘 마감', '')).not.toContain('오늘');
  });
});

describe('ScheduleTimeline', () => {
  it('지역 날짜가 다르면(APT 펼침) 세로만: xl:flex 없음, 펼침 상자 rounded-card bg-fill', () => {
    const h = r(createElement(ScheduleTimeline, { notice: notice('APT', apt) }));
    expect(h).toContain('id="schedule"'); expect(h).toContain('aria-labelledby="schedule-h"');
    for (const t of ['특별공급 접수', '일반공급 1순위', '해당지역', '기타지역', '당첨자 발표', '입주 예정']) expect(h).toContain(t);
    expect(h).not.toContain('xl:flex'); expect(h).toContain('rounded-card bg-fill');
    expect(h).not.toMatch(/xl:text-left xl:text-\[13px\]/);
  });
  it('날짜 범위는 xl에서 `시작 ~` / `끝` 두 덩어리로 줄바꿈(텍스트는 그대로)', () => {
    const n = { ...notice('REMNANT', {}), contractBegin: new Date('2026-12-28'), contractEnd: new Date('2026-12-30') } as SubscriptionDetail;
    const h = r(createElement(ScheduleTimeline, { notice: n }));
    expect(h).toContain('<span class="xl:whitespace-nowrap">2026-12-28 ~</span> <span class="xl:whitespace-nowrap">2026-12-30</span>');
    expect(h.replace(/<[^>]+>/g, '')).toContain('2026-12-28 ~ 2026-12-30');
  });
  it('비APT: 가로 단계(xl) + 연결선, 점은 장식', () => {
    const h = r(createElement(ScheduleTimeline, { notice: notice('REMNANT', {}) }));
    for (const t of ['모집공고', '접수 시작', '접수 마감', '2026-11-12']) expect(h).toContain(t);
    expect(h).toContain('xl:flex'); expect(h).toMatch(/<span aria-hidden="true" class="absolute left-4 top-\[5px\] hidden h-0\.5 bg-line xl:block" style="right:calc\(16\.6\d*% - 16px\)"><\/span>/);
    expect(h).toContain('xl:text-left xl:text-[13px]');
    for (const bad of ['var(--color-', 'rounded-xl', 'rounded-card border border-line', '오늘']) expect(h).not.toContain(bad);
  });
});
describe('UnitSupplyTable / SpecialSupplyBreakdown', () => {
  it('DetailSection + 표 토큰, 문구 그대로', () => {
    const h = r(createElement(UnitSupplyTable, { units: [unit], perPyeong: { '7': 2501 }, special: specialSupplyBreakdown([unit]) }));
    expect(h).toContain('id="units"'); expect(h).toContain('>주택형별 공급</h2>');
    for (const c of ['border-b border-line text-left text-[13px] text-muted', 'border-b border-fill', 'tabular-nums', 'text-[13px] font-bold text-brand']) expect(h).toContain(c);
    for (const bad of ['!p-0', 'var(--color-', 'rounded-xl', 'text-xs', 'h-2"']) expect(h).not.toContain(bad);
  });
  it('특별공급: 데스크톱 래퍼에 md:mt-9, 합계 caption, 없으면 빈 문자열', () => {
    const h = r(createElement(SpecialSupplyBreakdown, { data: specialSupplyBreakdown([unit]) }));
    expect(h).toMatch(/^<div class="hidden sm:block md:mt-9"><section id="special-supply"/);
    expect(h).toContain('특별공급 합계 205세대'); expect(h).toContain('bg-fill-subtle font-bold text-ink');
    expect(h).toContain('<th class="py-2.5 pl-2 pr-2.5 text-left font-semibold">'); expect(h).toContain('py-2.5 pl-2 pr-2.5 font-semibold text-ink">'); expect(h).toContain('<td class="py-2.5 pl-2 pr-2.5">합계</td>');
    expect(r(createElement(SpecialSupplyBreakdown, { data: null }))).toBe('');
  });
});
const cmpRow = (ty: string, rank: number, secd: string, rate: string, req: string, supply: number) => ({
  HOUSE_TY: ty, SUBSCRPT_RANK_CODE: rank, RESIDE_SECD: secd, CMPET_RATE: rate, REQ_CNT: req, SUPLY_HSHLDCO: supply,
});
const RESULTS_APT = buildResultsView(
  'APT',
  [cmpRow('059.9800 ', 1, '01', '1692.33', '10154', 6), cmpRow('059.9800 ', 1, '02', '-', '0', 6)],
  [{ HOUSE_TY: '059.9800 ', RESIDE_SENM: '해당지역', LWET_SCORE: '70', AVRG_SCORE: '70', TOP_SCORE: '70' }],
  [{ HOUSE_TY: '059.9800 ', LFE_FRST_HSHLDCO: 1, CRSPAREA_LFE_FRST_CNT: 3431 }],
);
const PEERS = {
  sido: '부산', lo: 872.6, hi: 1308.9, n: 27, med: 0.39, own: null,
  top: [{ id: '2977', name: '가야역 롯데캐슬 스카이엘', ym: '2025.07', ppa: 1094.9, rate: 0.24 }],
};

describe('결과·시세 섹션', () => {
  it('SubscriptionResultsSection: DetailSection #results, caption, 토큰 표, 문구 그대로', () => {
    const h = r(createElement(SubscriptionResultsSection, { data: { view: RESULTS_APT!, fetchedLabel: '2026-10-20' }, category: 'APT' }));
    expect(h).toContain('<section id="results" aria-labelledby="results-h"');
    expect(h).toContain('>일반공급 기준</p>');
    for (const c of ['text-[13px] font-medium text-muted', 'border-b border-fill', 'rounded-card bg-fill']) expect(h).toContain(c);
    for (const bad of ['var(--color-', 'text-[12.5px]', 'text-xs', 'rounded-2xl']) expect(h).not.toContain(bad);
  });
  it('PriceComparisonView: DetailSection 제목, 경쟁률은 블록 안 구분선 + h3, 상자 없음', () => {
    const h = r(createElement(PriceComparisonView, { local: { median: 61100, count: 5338, label: '연수구' }, peers: PEERS, guide: { slug: 'g', title: '분양가는 주변 시세보다 정말 쌀까' } }));
    expect(h).toContain('aria-labelledby="price-compare-h"');
    expect(h).toContain('>같은 연수구 실거래 시세</h2>');
    expect(h).toMatch(/mt-5 border-t border-fill pt-5"><h3[^>]*>같은 가격대 공고 경쟁률</);
    for (const bad of ['rounded-2xl', 'my-8', 'var(--color-', 'text-xs']) expect(h).not.toContain(bad);
  });
  it('PriceComparisonView: 피어만 있을 때 안내 p는 first:mt-0, 중위가 p 끝 공백 없음', () => {
    const h = r(createElement(PriceComparisonView, { local: null, peers: PEERS, guide: null }));
    expect(h).toContain('mt-3 text-[13px] text-muted first:mt-0');
    const l = r(createElement(PriceComparisonView, { local: { median: 61100, count: 5338, label: '연수구' }, peers: null, guide: null }));
    expect(l).toContain('class="text-sm text-ink"');
  });
  it('빈 결과는 렌더하지 않음', () => expect(r(createElement(SubscriptionResultsSection, { data: null, category: 'APT' }))).toBe(''));
});
describe('상세 페이지 셸(소스)', () => {
  const s = readFileSync(join(process.cwd(), 'app/(public)/subscription/[id]/page.tsx'), 'utf8');
  it('PR4 셸, items-start 없음, 섹션 순서 그대로', () => {
    expect(s).toContain('lg:grid lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-5');
    expect(s).toContain('<main className="flex min-w-0 flex-col">');
    expect(s).not.toMatch(/items-start|max-w-\[1180px\] px-6 py-12|_320px/);
    const order = ['<ScheduleTimeline', '<UnitSupplyTable', '<SpecialSupplyBreakdown', '<SubscriptionResultsSection', '<PriceComparison', '<SourceCaption', 'id="map"', '<NearbyApartments', '<NearbySubway', '<NearbyInfra', '<BoardBriefingSection', '<RelatedGuides', '<Faq', '<MainSourceBlock', '<SubscriptionSidebar'].map((m) => s.indexOf(m));
    expect(order.every((v) => v >= 0)).toBe(true); expect(order).toEqual([...order].sort((a, b) => a - b));
    for (const m of ['export const revalidate = 21_600;', 'generateStaticParams', 'notFound()', 'subscriptionPageSchema', "{ name: '청약·분양', url: `${SITE_URL}/subscription` }"]) expect(s).toContain(m);
  });
  it('페이지: 공용 섹션은 section variant, FAQ block, 좌표 없음 Block standalone', () => {
    for (const m of ['<NearbyApartments items={nearbyApts} variant="section" />', '<NearbySubway data={subway} variant="section" />', '<NearbyInfra categories={infra} variant="section" />', '<RelatedGuides pageKey="subscription" variant="section" />', '<Faq items={subscriptionFaq} variant="block" />', '<MainSourceBlock id={subscriptionSource(notice.category)} variant="section" />', 'id="map" titleId="map-h" title="위치"', '<Block standalone', '위치 정보가 없어 주변 실거래가·편의시설 정보를 제공하지 않습니다.']) expect(s).toContain(m);
    expect(s).not.toContain('var(--color-');
  });
});

describe('SubscriptionSidebar', () => {
  const n = {
    ...notice('APT', {}), source: 'APPLYHOME', totalSupply: 592, tel: '15513300', moveInYm: '203001',
    noticeUrl: 'https://www.applyhome.co.kr/x', homepage: 'example.com',
  } as unknown as SubscriptionDetail;
  it('흰 블록 2개, 행 문구·값 그대로, 1차/2차 버튼', () => {
    const h = r(createElement(SubscriptionSidebar, { notice: n }));
    expect(h).toContain('sticky top-24');
    expect(h.match(/md:rounded-section md:border/g)).toHaveLength(2);
    for (const t of ['>청약 정보</h3>', '>청약홈<', '>총 공급<', '>592세대<', '>접수기간<', '>2026-11-23 ~ 2026-11-25<', '>당첨발표<', '>입주예정<', '>2030.01<', '>문의<', '>15513300<', '>공고 바로가기</h3>']) {
      expect(h).toContain(t);
    }
    expect(h).toMatch(/class="[^"]*bg-brand[^"]*text-white[^"]*hover:bg-brand-strong[^"]*"[^>]*>공고문 원문 보기</);
    expect(h).toMatch(/href="https:\/\/example\.com"[^>]*class="[^"]*border border-line bg-surface[^"]*"[^>]*>분양 홈페이지</);
    for (const bad of ['var(--color-', 'rounded-xl', 'rounded-card']) expect(h).not.toContain(bad);
  });
  it('링크가 없으면 바로가기 블록 없음', () => {
    const h = r(createElement(SubscriptionSidebar, { notice: { ...n, noticeUrl: null, homepage: null } as SubscriptionDetail }));
    expect(h).not.toContain('공고 바로가기');
    expect(h.match(/md:rounded-section md:border/g)).toHaveLength(1);
  });
});
