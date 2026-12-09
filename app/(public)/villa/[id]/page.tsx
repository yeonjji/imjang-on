import { notFound, permanentRedirect } from 'next/navigation';
import { getRedirectPath } from '@/lib/redirect';
import {
  getMonthlyChartData,
  getAreaSummary,
  getLatestTransactionsByType,
  getUnifiedTransactions,
  getTransactionCounts,
  getCancelledTransactionCounts,
  getSameFloorComparison,
} from '@/lib/transaction';
import { getNearbyProperties } from '@/lib/nearby';
import { propertyAddress, metaRegionName, isPropertyIndexable } from '@/lib/property';
import type { getNearbyInfra } from '@/lib/amenity/nearby';
import { NearbyInfra } from '@/components/ui/nearby-infra';
import { NearbySubway } from '@/components/ui/nearby-subway';
import { LocationViewer } from '@/components/ui/location-viewer';
import { AddressLine } from '@/components/ui/address-line';
import { Card } from '@/components/ui/card';
import { MainSourceBlock } from '@/components/ui/main-source-block';
import { PropertyType } from '@prisma/client';
import { PropertyDetailHero } from '../../apt/[id]/_components/property-detail-hero';
import { DealSummarySection } from '../../apt/[id]/_components/deal-summary-section';
import { UnifiedTransactionTable } from '../../apt/[id]/_components/unified-transaction-table';
import { PriceCharts } from '../../apt/[id]/_components/price-charts';
import { AreaComparison } from '../../apt/[id]/_components/area-comparison';
import { ComplexInfoSection } from '../../apt/[id]/_components/complex-info-section';
import { SameFloorObservation } from '../../apt/[id]/_components/same-floor-observation';
import { FloorPremiumView } from '../../apt/[id]/_components/floor-premium';
import { TransactionFlagsView } from '../../apt/[id]/_components/transaction-flags';
import { NearbyPriceComparison } from '../../apt/[id]/_components/nearby-price-comparison';
import { DongTransactionSection } from '../../apt/[id]/_components/dong-transaction-section';
import { DetailSidebar } from '../../apt/[id]/_components/detail-sidebar';
import { BuildingRegisterSection } from '../../apt/[id]/_components/building-register-section';
import { getBuildingRegisterView } from '@/lib/building-register-query';
import { getDongTransactions, umdOfProperty } from '@/lib/transaction/dong';
import { propertyMetaDescription } from '@/lib/seo/blurb';
import { JsonLd, residenceSchema, breadcrumbSchema, aptProvenanceNodes } from '@/lib/seo/json-ld';
import { InsightSection } from '@/components/ui/insight-section';
import {
  cachedPropertyById,
  cachedHasSingleJibun,
  cachedPropertyLatLng,
  cachedNearbySubway,
  cachedNearbyInfra,
  cachedFloorPremium,
  cachedTransactionFlags,
  loadAptInsight,
} from '@/lib/insights/apt-loader';
import { buildUnitMix, resolveBuiltYear, shouldRenderComplexInfo } from '@/lib/insights/apt-complex';
import { safe } from '@/lib/safe';
import { mapImageUrl } from '@/lib/seo/static-map';
import { robotsFor } from '@/lib/seo/indexable';
import { detailTitleLocality } from '@/lib/region';
import { SITE_URL } from '@/lib/site';
import type { Metadata } from 'next';
import { BoardBriefingSection } from '../../_components/board-briefing-section';
import { RelatedGuides } from '../../_components/related-guides';
import { Faq } from '../../_components/faq';
import { composeDetailFaq } from '@/lib/faq/compose';
import { buildAptFaq } from '@/lib/faq/builders/apt';
import { buildingFaq } from '@/lib/faq/builders/insight';

export const revalidate = 86_400;
// 동적 세그먼트는 generateStaticParams가 없으면 revalidate가 무시되고 매 요청 동적 렌더된다.
// 빈 배열 → 프리빌드 없이 첫 요청 시 렌더 후 revalidate 동안 ISR 캐시(dynamicParams 기본 true).
export function generateStaticParams() { return []; }

interface Params {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  if (!/^\d+$/.test(id)) return {};
  const p = await cachedPropertyById(BigInt(id)).catch(() => null);
  // ID 공간 공유 → 유형 필터 필수(빌라=연립·다세대). 없으면 타 유형 메타를 방출한다.
  if (!p || (p.propertyType !== PropertyType.ROW_HOUSE && p.propertyType !== PropertyType.MULTIPLEX)) return {};
  const { narrative } = await safe(
    loadAptInsight(BigInt(id)),
    { narrative: null, complexFacts: null },
    'metadata:loadAptInsight',
  );
  // 사이트맵 등재 조건과 **같은 판정**을 쓴다(lib/property.ts). 종전에는 서사 발화 수로
  // 판정해 Property 컬럼만으로 재현할 수 없었고, 그래서 사이트맵이 매물을 통째로 뺐다.
  const indexable = isPropertyIndexable(p);
  const addr = propertyAddress(p, p.region);
  const jibunConfirmed =
    addr.street !== null
      ? await safe(cachedHasSingleJibun(BigInt(id)), false, 'metadata:cachedHasSingleJibun')
      : false;
  return {
    title: `${p.name} 실거래가 · ${detailTitleLocality(p.region, p.address)}`,
    description: narrative?.text.slice(0, 150) ?? propertyMetaDescription({
      name: p.name,
      typeLabel: '연립·다세대',
      regionFullName: metaRegionName(addr, p.region, jibunConfirmed),
      builtYear: p.builtYear,
      households: p.households,
      saleAvgPrice12m: p.saleAvgPrice12m ? Number(p.saleAvgPrice12m) : null,
      jeonseAvgDeposit12m: p.jeonseAvgDeposit12m ? Number(p.jeonseAvgDeposit12m) : null,
      txCount12m: p.txCount12m,
    }),
    robots: robotsFor(indexable),
    alternates: { canonical: `/villa/${p.id}` },
  };
}

export default async function VillaDetailPage({ params }: Params) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const propId = BigInt(id);
  const property = await cachedPropertyById(propId);
  if (!property) {
    // 폐지지역 삭제된 구 매물(B1) → 신 매물 301
    const to = await safe(getRedirectPath('property', propId), null, 'redirect:getRedirectPath');
    if (to) permanentRedirect(to);
    notFound();
  }
  if (
    property.propertyType !== PropertyType.ROW_HOUSE &&
    property.propertyType !== PropertyType.MULTIPLEX
  )
    notFound();
  // 삭제 전 구 매물(redirectToId) → 신 매물 301. 삭제 후엔 위 getRedirectPath가 커버.
  if (property.redirectToId) permanentRedirect(`/villa/${property.redirectToId}`);

  const coord = await safe(cachedPropertyLatLng(propId), null, 'cachedPropertyLatLng');
  // property는 이미 위에서 await됐으니 dongUmd는 순수 계산이고, getDongTransactions는
  // 아래 Promise.all의 다른 결과에 기대지 않는다 — 같이 병렬로 보낸다. 직렬로 남겨두면
  // 콜드 ISR 렌더마다 DB 왕복 1회가 그대로 TTFB에 더해진다.
  const dongUmd = umdOfProperty(property.address);

  const [unified, counts, cancelledCounts, chart, areaSummary, latestTx, nearby, sameFloor, floorPremium, flags, infra, subway, dongTx] = await Promise.all([
    safe(getUnifiedTransactions(propId, { page: 1, perPage: 15 }), { rows: [], totalCount: 0 }, 'getUnifiedTransactions'),
    safe(getTransactionCounts(propId), { SALE: 0, JEONSE: 0, WOLSE: 0 }, 'getTransactionCounts'),
    safe(getCancelledTransactionCounts(propId), { SALE: 0, JEONSE: 0, WOLSE: 0 }, 'getCancelledTransactionCounts'),
    safe(getMonthlyChartData(propId), { SALE: [], JEONSE: [], WOLSE: [] }, 'getMonthlyChartData'),
    safe(getAreaSummary(propId), [], 'getAreaSummary'),
    safe(getLatestTransactionsByType(propId), {}, 'getLatestTransactionsByType'),
    safe(
      getNearbyProperties({ propertyId: propId, propertyType: property.propertyType }),
      [],
      'getNearbyProperties',
    ),
    safe(getSameFloorComparison(propId), null, 'getSameFloorComparison'),
    safe(cachedFloorPremium(propId), null, 'cachedFloorPremium'),
    safe(cachedTransactionFlags(propId), null, 'cachedTransactionFlags'),
    safe(
      coord
        ? cachedNearbyInfra(coord.lat, coord.lng)
        : Promise.resolve([] as Awaited<ReturnType<typeof getNearbyInfra>>),
      [] as Awaited<ReturnType<typeof getNearbyInfra>>,
      'cachedNearbyInfra',
    ),
    safe(
      coord
        ? cachedNearbySubway(coord.lat, coord.lng)
        : Promise.resolve({ stations: [], fallback: false }),
      { stations: [], fallback: false },
      'cachedNearbySubway',
    ),
    safe(
      property.sigunguCode
        ? getDongTransactions({
            sigunguCode: property.sigunguCode,
            umd: dongUmd,
            propertyType: property.propertyType,
            excludePropertyId: property.id,
            limit: 5,
          })
        : Promise.resolve([] as Awaited<ReturnType<typeof getDongTransactions>>),
      [] as Awaited<ReturnType<typeof getDongTransactions>>,
      'getDongTransactions',
    ),
  ]);

  const { narrative, dateModified, complexFacts } = await safe(
    loadAptInsight(propId),
    { narrative: null, complexFacts: null },
    'loadAptInsight',
  );
  // 렌더 시점 기준. ISR 캐시에 박제되므로 연 단위만 쓴다(apt-complex.ts 참조).
  const now = new Date();
  const unitMix = complexFacts ? buildUnitMix(complexFacts) : null;
  const showComplex = shouldRenderComplexInfo(complexFacts, now);
  const building = await safe(getBuildingRegisterView(propId, property.propertyType === PropertyType.ROW_HOUSE ? 'ROW_HOUSE' : 'MULTIPLEX', now), null, 'getBuildingRegisterView');

  const villaFaq = composeDetailFaq(
    [
      ...buildAptFaq({ property, areaSummary, unifiedTotalCount: unified.totalCount }),
      buildingFaq(property.name, building),
    ],
  );

  const addr = propertyAddress(property, property.region);
  // 게이트 실패는 페이지를 죽일 이유가 없다 — 보수적으로 '대표 지번' 표기로 낮춘다.
  const jibunConfirmed =
    addr.street !== null ? await cachedHasSingleJibun(propId).catch(() => false) : false;

  return (
    <>
      <JsonLd
        data={[
          residenceSchema({
            name: property.name,
            address: jibunConfirmed && addr.street ? addr.street : undefined,
            addressRegion: property.region.sido,
            addressLocality: property.region.sigungu ?? undefined,
            lat: coord?.lat,
            lng: coord?.lng,
            url: `${SITE_URL}/villa/${property.id}`,
            image: coord ? mapImageUrl('property', property.id) : undefined,
            id: `${SITE_URL}/villa/${property.id}#residence`,
            mainEntityOfPageId: `${SITE_URL}/villa/${property.id}#webpage`,
          }),
          breadcrumbSchema([
            { name: '홈', url: `${SITE_URL}/` },
            { name: '빌라', url: `${SITE_URL}/villa` },
            { name: property.name, url: `${SITE_URL}/villa/${property.id}` },
          ]),
          ...aptProvenanceNodes({
            url: `${SITE_URL}/villa/${property.id}`,
            name: property.name,
            dateModified,
          }),
        ]}
      />
      <PropertyDetailHero
        property={property}
        region={property.region}
        confirmed={jibunConfirmed}
        builtYear={resolveBuiltYear(property.builtYear, complexFacts?.usedate ?? null)}
      />
      <div className="mx-auto max-w-[1180px] pb-16 md:px-6 md:pt-7 lg:grid lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-5">
        <main className="flex min-w-0 flex-col">
          {narrative && <InsightSection sentences={narrative.sentences} />}
          <DealSummarySection id="summary" property={property} />
          {coord && (
            <Card id="map">
              <h2 className="mb-4 text-lg font-bold text-[var(--color-blue-dark)]">
                위치 · 로드뷰
              </h2>
              {/* 지도/로드뷰 바로 위. 좌표 없는 단지(414개, 0.2%)는 이 카드 자체가 없어 주소·출처가 노출되지 않는다 */}
              {addr.street && <AddressLine display={addr.display} confirmed={jibunConfirmed} />}
              <LocationViewer
                lat={coord.lat}
                lng={coord.lng}
                mapKind="property"
                mapId={property.id}
                name={property.name}
              />
            </Card>
          )}
          <UnifiedTransactionTable
            id="transactions"
            propertyId={String(propId)}
            initialRows={unified.rows}
            counts={counts}
            cancelledCounts={cancelledCounts}
          />
          <section id="chart">
            <h2 className="mb-4 text-xl font-bold text-[var(--color-blue-dark)]">
              가격 흐름 그래프
            </h2>
            <PriceCharts data={chart} latest={latestTx} areaSummary={areaSummary} />
          </section>
          <DongTransactionSection
            id="dong"
            items={dongTx}
            dongLabel={dongUmd}
            propertyType={property.propertyType}
          />
          <AreaComparison id="area" areas={areaSummary} />
          <ComplexInfoSection id="complex" facts={complexFacts} unitMix={unitMix} now={now} />
          <BuildingRegisterSection id="building-register" view={building} />
          <SameFloorObservation id="same-floor" pair={sameFloor} />
          <FloorPremiumView id="floor-premium" data={floorPremium} />
          <TransactionFlagsView id="data-notes" data={flags} />
          <NearbyPriceComparison id="nearby" items={nearby} slug="villa" />
          <NearbySubway data={subway} />
          <NearbyInfra categories={infra} />
          <BoardBriefingSection />
          <RelatedGuides pageKey="villa" />
          {villaFaq && <Faq items={villaFaq} />}
          <MainSourceBlock id="molit-rtms" />
        </main>
        <aside className="mt-2.5 md:mt-9 lg:mt-0">
          <DetailSidebar property={property} showComplex={showComplex} showDong={dongTx.length > 0} showBuilding={building !== null} />
        </aside>
      </div>
    </>
  );
}
