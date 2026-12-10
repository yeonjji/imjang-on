import { notFound, permanentRedirect } from 'next/navigation';
import { getCategoryDef, AMENITY_SOURCE } from '@/lib/amenity/category';
import { getAmenityById, getAmenityLatLng, resolveStoreSlugRedirect } from '@/lib/amenity/detail';
import { getAmenityList } from '@/lib/amenity/list';
import { getSigunguByCode } from '@/lib/region';
import {
  getNearbyApartments,
  getNearbyInfra,
} from '@/lib/amenity/nearby';
import { getNearbySubwayStations } from '@/lib/subway/nearby';
import { AmenityHero } from '../_components/amenity-hero';
import { AmenityInfo } from '../_components/amenity-info';
import { AmenityDetailSidebar } from '../_components/amenity-detail-sidebar';
import { MarketOverview } from '../_components/market-overview';
import { MarketProducts } from '../_components/market-products';
import { buildMarketHeroLine } from '@/lib/amenity/market-display';
import { NearbyApartments } from '@/components/ui/nearby-apartments';
import { NearbyInfra } from '@/components/ui/nearby-infra';
import { NearbySubway } from '@/components/ui/nearby-subway';
import { LocationViewer } from '@/components/ui/location-viewer';
import { DetailSection } from '@/components/ui/detail-section';
import { Block } from '@/components/ui/block';
import { FacilityDetailLayout } from '@/app/(public)/_components/facility-detail-layout';
import { SourceCaption } from '@/components/ui/source-caption';
import { MainSourceBlock } from '@/components/ui/main-source-block';
import { BoardBriefingSection } from '@/app/(public)/_components/board-briefing-section';
import { RelatedGuides } from '@/app/(public)/_components/related-guides';
import { JsonLd, placeSchema, breadcrumbSchema, type PlaceType } from '@/lib/seo/json-ld';
import { robotsFor } from '@/lib/seo/indexable';
import { qualifiedTitle } from '@/lib/seo/title';
import { amenityDescriptor } from '@/lib/seo/facility-descriptor';
import { resolveSigunguLabelFromAddress } from '@/lib/region/from-address';
import { SITE_URL } from '@/lib/site';
import { displayAmenityName } from '@/lib/amenity/store-name';
import type { Metadata } from 'next';
import type { NearbyApartment } from '@/lib/amenity/nearby';
import { nameWithAddress } from '@/lib/seo/meta-description';

const AMENITY_PLACE_TYPE: Record<string, PlaceType> = {
  convenience: 'ConvenienceStore',
  mart: 'GroceryStore',
  cafe: 'CafeOrCoffeeShop',
  market: 'Store',
};

export const revalidate = 86_400;
// 동적 세그먼트는 generateStaticParams가 없으면 revalidate가 무시되고 매 요청 동적 렌더된다.
// 빈 배열 → 프리빌드 없이 첫 요청 시 렌더 후 revalidate 동안 ISR 캐시(dynamicParams 기본 true).
export function generateStaticParams() { return []; }

interface Params { params: Promise<{ category: string; id: string }>; }

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { category, id } = await params;
  if (!/^\d+$/.test(id)) return {};
  const def = getCategoryDef(category);
  if (!def) return {};
  const item = await getAmenityById(def.slug, BigInt(id)).catch(() => null);
  if (!item) return {};
  const locality = await resolveSigunguLabelFromAddress(item.address).catch(() => null);
  const displayName = displayAmenityName(item, def);
  return {
    title: qualifiedTitle(displayName, locality, `— ${amenityDescriptor(def.slug, item, def.label)}`),
    description: `${nameWithAddress(displayName, item.address)} ${def.label} 정보와 도보권 아파트 실거래가. 주변 시세를 공공데이터로 확인하세요.`,
    robots: robotsFor(false),
    alternates: { canonical: `/amenity/${def.slug}/${id}` },
  };
}

export default async function AmenityDetailPage({ params }: Params) {
  const { category, id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const def = getCategoryDef(category);
  if (!def) notFound();

  const itemId = BigInt(id);
  const item = await getAmenityById(def.slug, itemId);
  if (!item) {
    // 업종 게이트 이전에 200이던 교차 카테고리 URL은 404 대신 정본으로 영구 이동시킨다.
    const canonicalPath = await resolveStoreSlugRedirect(def.slug, itemId).catch(() => null);
    if (canonicalPath) permanentRedirect(canonicalPath);
    notFound();
  }
  const displayName = displayAmenityName(item, def);
  const isMarket = def.slug === 'market';

  const region = item.sigunguCode
    ? await getSigunguByCode(item.sigunguCode).catch(() => null)
    : null;

  const coord = await getAmenityLatLng(def.slug, itemId);

  // 'convenience' | 'mart' | 'cafe'는 Store 행, 'market'은 TraditionalMarket 행.
  const exclude =
    def.slug === 'market' ? { excludeMarketId: itemId } : { excludeStoreId: itemId };
  const [apts, infra, otherList, subway] = await Promise.all([
    coord ? getNearbyApartments(coord.lat, coord.lng) : Promise.resolve([] as NearbyApartment[]),
    coord
      ? getNearbyInfra(coord.lat, coord.lng, { ...exclude, includeChildcare: true })
      : Promise.resolve([] as Awaited<ReturnType<typeof getNearbyInfra>>),
    item.sigunguCode
      ? getAmenityList(def.slug, { sigunguCode: item.sigunguCode }, 1)
      : Promise.resolve({ rows: [], total: 0, page: 1, perPage: 0, totalPages: 0 }),
    coord
      ? getNearbySubwayStations(coord.lat, coord.lng)
      : Promise.resolve({ stations: [], fallback: false }),
  ]);

  const others = otherList.rows.filter((s) => s.id !== item.id).slice(0, 4);
  const regionListPath = item.sigunguCode
    ? `/amenity/${def.slug}?region=${item.sigunguCode}`
    : `/amenity/${def.slug}`;

  const breadcrumb = [
    { label: '홈', href: '/' },
    { label: '상권·편의', href: '/amenity/convenience' },
    { label: def.breadcrumbLabel, href: `/amenity/${def.slug}` },
    ...(region ? [{ label: region.fullName, href: regionListPath }] : []),
    { label: displayName },
  ];

  return (
    <>
      <JsonLd
        data={[
          placeSchema({
            type: AMENITY_PLACE_TYPE[def.slug] ?? 'Store',
            name: displayName,
            address: item.address,
            lat: coord?.lat,
            lng: coord?.lng,
            url: `${SITE_URL}/amenity/${def.slug}/${id}`,
          }),
          breadcrumbSchema([
            { name: '홈', url: `${SITE_URL}/` },
            { name: def.breadcrumbLabel, url: `${SITE_URL}/amenity/${def.slug}` },
            { name: displayName, url: `${SITE_URL}/amenity/${def.slug}/${id}` },
          ]),
        ]}
      />
      <FacilityDetailLayout
        hero={<AmenityHero item={item} def={def} summaryLine={isMarket ? buildMarketHeroLine(item) : null} breadcrumb={breadcrumb} />}
        sidebar={<AmenityDetailSidebar others={others} def={def} sigunguCode={item.sigunguCode} />}
      >
        {isMarket && <MarketOverview item={item} nowYear={new Date().getFullYear()} />}
        <AmenityInfo item={item} def={def} regionFullName={region?.fullName ?? ''} />
        <SourceCaption className="px-4 md:px-1" ids={[AMENITY_SOURCE[def.slug]]} />
        {isMarket && <MarketProducts item={item} />}
        {coord ? (
          <DetailSection id="map" titleId="map-h" title="위치">
            <LocationViewer
              lat={coord.lat}
              lng={coord.lng}
              mapKind={def.slug === 'market' ? 'market' : 'store'}
              mapId={item.id}
              name={displayName}
            />
          </DetailSection>
        ) : (
          <Block standalone className="md:mt-9 md:p-6">
            <p className="py-6 text-center text-sm text-muted">위치 정보가 등록되어 있지 않아 지도와 주변 정보를 표시할 수 없습니다.</p>
          </Block>
        )}
        <NearbyApartments items={apts} variant="section" />
        {coord && <NearbySubway data={subway} variant="section" />}
        {coord && <NearbyInfra categories={infra} variant="section" />}
        <BoardBriefingSection />
        <RelatedGuides pageKey="amenity" variant="section" />
        <MainSourceBlock id={AMENITY_SOURCE[def.slug]} variant="section" />
      </FacilityDetailLayout>
    </>
  );
}
