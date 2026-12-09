import { notFound } from 'next/navigation';
import {
  getSubscriptionById,
  getSubscriptionLatLng,
  categoryLabel,
} from '@/lib/subscription';
import { getNearbyApartments, getNearbyInfra } from '@/lib/amenity/nearby';
import { getNearbySubwayStations } from '@/lib/subway/nearby';
import { DetailSection } from '@/components/ui/detail-section';
import { Block } from '@/components/ui/block';
import { LocationViewer } from '@/components/ui/location-viewer';
import { NearbyApartments } from '@/components/ui/nearby-apartments';
import { NearbyInfra } from '@/components/ui/nearby-infra';
import { NearbySubway } from '@/components/ui/nearby-subway';
import { SubscriptionHero } from './_components/subscription-hero';
import { ScheduleTimeline } from './_components/schedule-timeline';
import { UnitSupplyTable } from './_components/unit-supply-table';
import { PriceComparison } from './_components/price-comparison';
import { SubscriptionSidebar } from './_components/subscription-sidebar';
import { SubscriptionResultsSection } from './_components/subscription-results-section';
import { getSubscriptionResults } from '@/lib/subscription-results-query';
import { SourceCaption } from '@/components/ui/source-caption';
import { MainSourceBlock } from '@/components/ui/main-source-block';
import { subscriptionSource } from '@/lib/data-sources';
import { JsonLd, breadcrumbSchema, subscriptionPageSchema } from '@/lib/seo/json-ld';
import { SITE_URL } from '@/lib/site';
import type { Metadata } from 'next';
import { BoardBriefingSection } from '../../_components/board-briefing-section';
import { RelatedGuides } from '../../_components/related-guides';
import { Faq } from '../../_components/faq';
import { composeDetailFaq } from '@/lib/faq/compose';
import { buildSubscriptionFaq } from '@/lib/faq/builders/subscription';
import { subscriptionResultsFaq } from '@/lib/faq/builders/insight';
import { isRentalNotice } from '@/lib/subscription/rental';
import { isNewbuildEligible, readNewbuildSnapshot, newbuildView } from '@/lib/subscription/newbuild-compare';
import { readPeerCompetitionSnapshot } from '@/lib/subscription/peer-competition';
import { getSectionGuides } from '@/lib/apt-region/section-guides';
import { pricePerPyeong, specialSupplyBreakdown } from '@/lib/subscription/apt-detail';
import { findAmountCorrection, type AmountCorrection } from '@/lib/subscription/amount-corrections';
import { SpecialSupplyBreakdown } from './_components/special-supply-breakdown';

export const revalidate = 21_600;
// 동적 세그먼트는 generateStaticParams가 없으면 revalidate가 무시되고 매 요청 동적 렌더된다.
// 빈 배열 → 프리빌드 없이 첫 요청 시 렌더 후 revalidate 동안 ISR 캐시(dynamicParams 기본 true).
export function generateStaticParams() { return []; }

interface Params {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  if (!/^\d+$/.test(id)) return {};
  const notice = await getSubscriptionById(BigInt(id)).catch(() => null);
  if (!notice) return {};
  const region = notice.regionName ? `${notice.regionName} ` : '';
  const supply = notice.totalSupply ? `, ${notice.totalSupply.toLocaleString('ko-KR')}세대 공급` : '';
  // 공급 정보(주택형별 units 또는 총공급)가 있는 공고만 색인 — 정부 원본 공급표가 실질 콘텐츠.
  // 제목·지역만 있는 빈 공고는 near-duplicate thin이므로 noindex, 링크에쿼티는 follow로 전달. (AdSense P0-A)
  const indexable = notice.totalSupply != null || notice.units.length > 0;
  return {
    title: `${notice.name} 청약 · ${categoryLabel(notice.category)}`,
    description: `${region}${notice.name} 청약${supply}. 접수 일정·주택형별 ${isRentalNotice(notice.category, notice.rawJson) ? '공급금액과' : '분양가와'} 주변 단지 시세를 한눈에 확인하세요.`,
    alternates: { canonical: `/subscription/${notice.id}` },
    robots: indexable ? { index: true, follow: true } : { index: false, follow: true },
  };
}

export default async function SubscriptionDetailPage({ params }: Params) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const noticeId = BigInt(id);
  const notice = await getSubscriptionById(noticeId);
  if (!notice) notFound();

  const rental = isRentalNotice(notice.category, notice.rawJson);
  // 분양가 ÷ 주변 신축 시세(야간 스냅샷 1행). 대상 밖이거나 표본 부족이면 기존 시군구 중위가 줄만.
  const eligibleNb = isNewbuildEligible(notice);
  const [nbSnap, peers, guides] = await Promise.all([
    eligibleNb ? readNewbuildSnapshot(noticeId).catch(() => null) : Promise.resolve(null),
    eligibleNb ? readPeerCompetitionSnapshot(noticeId).catch(() => null) : Promise.resolve(null),
    eligibleNb ? getSectionGuides().catch(() => ({})) : Promise.resolve({}),
  ]);
  const newbuild = newbuildView(notice.units, nbSnap);
  // APT 보강(lib/subscription/apt-detail.ts): 비APT·임대는 빈 값이라 화면이 그대로다.
  const perPyeong = Object.fromEntries(notice.units.map((u) => [String(u.id), pricePerPyeong(notice, u)]));
  const special = notice.category === 'APT' ? specialSupplyBreakdown(notice.units) : null;
  // 어댑터가 이미 보정값을 저장한다 — 저장값이 보정값과 같은 주택형만 "보정함"을 밝힌다.
  const corrections = notice.units.flatMap((u): AmountCorrection[] => {
    const c = findAmountCorrection(notice.houseManageNo, u.houseType);
    return c && u.topAmount === c.amount ? [c] : [];
  });
  const coord = await getSubscriptionLatLng(noticeId);
  const [nearbyApts, infra, subway, results] = await Promise.all([
    coord ? getNearbyApartments(coord.lat, coord.lng) : Promise.resolve([]),
    coord
      ? getNearbyInfra(coord.lat, coord.lng, { includeChildcare: true })
      : Promise.resolve([] as Awaited<ReturnType<typeof getNearbyInfra>>),
    coord
      ? getNearbySubwayStations(coord.lat, coord.lng)
      : Promise.resolve({ stations: [], fallback: false }),
    getSubscriptionResults(noticeId, notice.category).catch(() => null),
  ]);

  const subscriptionFaq = composeDetailFaq([
    ...buildSubscriptionFaq({
      name: notice.name,
      regionName: notice.regionName,
      totalSupply: notice.totalSupply,
      receiptBegin: notice.receiptBegin,
      receiptEnd: notice.receiptEnd,
      category: notice.category,
      moveInYm: notice.moveInYm,
      unitCount: notice.units.length,
    }),
    subscriptionResultsFaq(notice.name, results),
  ]);

  return (
    <>
      <JsonLd
        data={[
          subscriptionPageSchema({ id: notice.id, name: notice.name, regionName: notice.regionName }),
          breadcrumbSchema([
            { name: '홈', url: `${SITE_URL}/` },
            { name: '청약·분양', url: `${SITE_URL}/subscription` },
            { name: notice.name, url: `${SITE_URL}/subscription/${notice.id}` },
          ]),
        ]}
      />
      <SubscriptionHero notice={notice} />
      <div className="mx-auto max-w-[1180px] pb-16 md:px-6 md:pt-7 lg:grid lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-5">
        <main className="flex min-w-0 flex-col">
          <ScheduleTimeline notice={notice} />
          <UnitSupplyTable
            units={notice.units}
            rental={rental}
            perPyeong={perPyeong}
            special={special}
            corrections={corrections}
          />
          <SpecialSupplyBreakdown data={special} />
          <SubscriptionResultsSection data={results} category={notice.category} />
          <PriceComparison address={notice.address} rental={rental} newbuild={newbuild} peers={peers} guide={(guides as Awaited<ReturnType<typeof getSectionGuides>>).subscriptions?.[0] ?? null} />
          <SourceCaption ids={['applyhome', 'lh-presub']} className="px-4 md:px-1" />

          {coord ? (
            <>
              <DetailSection id="map" titleId="map-h" title="위치">
                <LocationViewer
                  lat={coord.lat}
                  lng={coord.lng}
                  mapKind="subscription"
                  mapId={notice.id}
                  name={notice.name}
                />
              </DetailSection>
              <NearbyApartments items={nearbyApts} variant="section" />
              <NearbySubway data={subway} variant="section" />
              <NearbyInfra categories={infra} variant="section" />
            </>
          ) : (
            <Block standalone className="py-8 text-center text-sm text-muted md:mt-9">
              위치 정보가 없어 주변 실거래가·편의시설 정보를 제공하지 않습니다.
            </Block>
          )}
          <BoardBriefingSection />
          <RelatedGuides pageKey="subscription" variant="section" />
          {subscriptionFaq && <Faq items={subscriptionFaq} variant="block" />}
          <MainSourceBlock id={subscriptionSource(notice.category)} variant="section" />
        </main>
        <aside className="min-w-0">
          <SubscriptionSidebar notice={notice} />
        </aside>
      </div>
    </>
  );
}
