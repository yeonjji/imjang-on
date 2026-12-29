import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getUrbanCategoryDef, URBAN_SOURCE } from '@/lib/urban/category';
import type { UrbanItem } from '@/lib/urban/category';
import { getUrbanById, getUrbanLatLng } from '@/lib/urban/detail';
import { getUrbanList } from '@/lib/urban/list';
import { resolveSigunguFromAddress, resolveSigunguLabelFromAddress } from '@/lib/region/from-address';
import { qualifiedTitle } from '@/lib/seo/title';
import { urbanParkDescriptor, urbanParkingDescriptor } from '@/lib/seo/facility-descriptor';
import { getNearbyApartments, getNearbyInfra } from '@/lib/amenity/nearby';
import { getNearbySubwayStations } from '@/lib/subway/nearby';
import { getSigunguByCode } from '@/lib/region';
import { UrbanHero } from '../_components/urban-hero';
import { UrbanInfo } from '../_components/urban-info';
import { ParkingHoursTable } from '../_components/parking-hours-table';
import { ParkingFeeGrid } from '../_components/parking-fee-grid';
import { ParkingExtras } from '../_components/parking-extras';
import { UrbanDetailSidebar } from '../_components/urban-detail-sidebar';
import { NearbyApartments } from '@/components/ui/nearby-apartments';
import { LocationViewer } from '@/components/ui/location-viewer';
import { DetailSection } from '@/components/ui/detail-section';
import { Block } from '@/components/ui/block';
import { FacilityDetailLayout } from '@/app/(public)/_components/facility-detail-layout';
import { NearbyInfra } from '@/components/ui/nearby-infra';
import { NearbySubway } from '@/components/ui/nearby-subway';
import { SourceCaption } from '@/components/ui/source-caption';
import { MainSourceBlock } from '@/components/ui/main-source-block';
import { BoardBriefingSection } from '@/app/(public)/_components/board-briefing-section';
import { RelatedGuides } from '@/app/(public)/_components/related-guides';
import type { ParkingRaw } from '@/lib/urban/adapters/parking';
import type { NearbyApartment } from '@/lib/amenity/nearby';
import { ParkInfo } from '../_components/park-info';
import { ParkFacilities } from '../_components/park-facilities';
import { ParkCatchment } from '../_components/park-catchment';
import { readParkCatchSnapshot } from '@/lib/park-catchment/snapshot';
import { getParkAreaRank } from '@/lib/urban/park-context';
import { getParkingFeeComparison } from '@/lib/urban/parking-context';
import { ParkingFeeCompare } from '../_components/parking-fee-compare';
import { resolveAddrPrefix } from '@/lib/urban/_shared';
import { buildParkHeroLine } from '@/lib/urban/park-display';
import type { ParkRaw } from '@/lib/urban/adapters/park';
import { JsonLd, placeSchema, breadcrumbSchema, provenanceNodes } from '@/lib/seo/json-ld';
import { mapImageUrl } from '@/lib/seo/static-map';
import { isNarrativeIndexable, robotsFor } from '@/lib/seo/indexable';
import { SITE_URL } from '@/lib/site';
import {
  loadParkInsight,
  cachedParkLatLng,
  cachedNearbyAptsPark,
  cachedNearbyInfraPark,
  cachedNearbySubwayPark,
} from '@/lib/insights/park-loader';
import { nameWithAddress } from '@/lib/seo/meta-description';
import { Faq } from '@/app/(public)/_components/faq';
import { composeDetailFaq } from '@/lib/faq/compose';
import { buildParkFaq, buildParkingFaq } from '@/lib/faq/builders/urban';

export const revalidate = 86_400;
// 동적 세그먼트는 generateStaticParams가 없으면 revalidate가 무시되고 매 요청 동적 렌더된다.
// 빈 배열 → 프리빌드 없이 첫 요청 시 렌더 후 revalidate 동안 ISR 캐시(dynamicParams 기본 true).
export function generateStaticParams() { return []; }

interface Params { params: Promise<{ category: string; id: string }>; }

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { category, id } = await params;
  if (!/^\d+$/.test(id)) return {};
  const def = getUrbanCategoryDef(category);
  if (!def) return {};
  const item = await getUrbanById(def.slug, BigInt(id)).catch(() => null);
  if (!item) return {};
  const locality = await resolveSigunguLabelFromAddress(item.address).catch(() => null);
  if (def.slug === 'park') {
    const { narrative } = await loadParkInsight(BigInt(id));
    const indexable = isNarrativeIndexable(narrative, 2);
    return {
      title: qualifiedTitle(item.name, locality, `— ${urbanParkDescriptor((item.raw as ParkRaw).parkType)}`),
      description:
        (narrative?.text || '').slice(0, 150) ||
        `${nameWithAddress(item.name, item.address)} ${(item.raw as ParkRaw).parkType ?? '도시공원'} 정보 — 면적·시설·관리기관을 공공데이터로 확인하세요.`,
      robots: robotsFor(indexable),
      alternates: { canonical: `/urban/park/${id}` },
    };
  }
  const parkingRaw = def.slug === 'parking' ? (item.raw as ParkingRaw) : null;
  return {
    title: qualifiedTitle(
      item.name,
      locality,
      `— ${parkingRaw ? urbanParkingDescriptor(parkingRaw.chargeInfo, parkingRaw.prkplceSe) : def.label}`,
    ),
    description: `${nameWithAddress(item.name, item.address)} ${def.label} 정보 — 운영시간·요금을 공공데이터로 확인하세요.`,
    robots: robotsFor(false),
    alternates: { canonical: `/urban/${def.slug}/${id}` },
  };
}

export default async function UrbanDetailPage({ params }: Params) {
  const { category, id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const def = getUrbanCategoryDef(category);
  if (!def) notFound();

  const itemId = BigInt(id);
  const item = await getUrbanById(def.slug, itemId);
  if (!item) notFound();

  const r = item.raw as ParkingRaw;
  const sigunguCode = await resolveSigunguFromAddress(r.rdnmadr ?? r.lnmadr ?? r.address);

  const [region, coord] = await Promise.all([
    sigunguCode ? getSigunguByCode(sigunguCode).catch(() => null) : Promise.resolve(null),
    def.slug === 'park' ? cachedParkLatLng(itemId) : getUrbanLatLng(def.slug, itemId),
  ]);

  const emptyList = { rows: [], total: 0, page: 1, perPage: 0, totalPages: 0 };

  const exclude =
    def.slug === 'park' ? { excludeParkId: itemId } : { excludeParkingId: itemId };

  const isPark = def.slug === 'park';
  const [apts, infra, otherList, subway] = await Promise.all([
    coord
      ? (isPark ? cachedNearbyAptsPark(coord.lat, coord.lng) : getNearbyApartments(coord.lat, coord.lng))
      : Promise.resolve([] as NearbyApartment[]),
    coord
      ? (isPark
          ? cachedNearbyInfraPark(coord.lat, coord.lng, itemId)
          : getNearbyInfra(coord.lat, coord.lng, { ...exclude, includeChildcare: true }))
      : Promise.resolve([] as Awaited<ReturnType<typeof getNearbyInfra>>),
    sigunguCode ? getUrbanList(def.slug, { sigunguCode }, 1) : Promise.resolve(emptyList),
    coord
      ? (isPark ? cachedNearbySubwayPark(coord.lat, coord.lng) : getNearbySubwayStations(coord.lat, coord.lng))
      : Promise.resolve({ stations: [], fallback: false }),
  ]);

  const { dateModified } = isPark
    ? await loadParkInsight(itemId)
    : { dateModified: undefined as string | undefined };

  const parkRaw = isPark ? (item as UrbanItem<ParkRaw>).raw : null;
  const addrPrefix = sigunguCode ? await resolveAddrPrefix({ sigunguCode }) : null;
  const areaRank = parkRaw ? await getParkAreaRank(parkRaw, addrPrefix) : null;
  const parkCatch = parkRaw ? await readParkCatchSnapshot(sigunguCode) : null;
  const feeCmp = def.slug === 'parking' ? await getParkingFeeComparison(r, addrPrefix) : null;
  // 범위 이름은 실제로 비교한 접두어에서 뽑는다(region.fullName과 다를 수 있음).
  const scopeName = addrPrefix && addrPrefix !== '__NO_MATCH__' ? addrPrefix.split(' ').pop() ?? '' : '';
  const areaRankProp =
    areaRank && scopeName && parkRaw?.parkType
      ? { ...areaRank, scope: `${scopeName} ${parkRaw.parkType}` }
      : null;

  const others = otherList.rows.filter((s) => s.id !== item.id).slice(0, 4);
  const urbanFaq = composeDetailFaq(
    parkRaw
      ? buildParkFaq({ ...parkRaw, name: item.name, areaRank: areaRankProp })
      : def.slug === 'parking'
        ? buildParkingFaq({ ...r, name: item.name })
        : [],
  );

  const PARK_ANCHORS = [
    { href: '#info', label: '공원 정보' },
    { href: '#map',  label: '위치' },
    { href: '#apt',  label: '주변 아파트' },
    { href: '#poi',  label: '주변 생활 인프라' },
  ];

  const breadcrumb = [
    { label: '홈', href: '/' },
    { label: '도시인프라', href: '/urban/parking' },
    { label: def.breadcrumbLabel, href: `/urban/${def.slug}` },
    ...(region ? [{ label: region.fullName, href: `/urban/${def.slug}?region=${sigunguCode}` }] : []),
    { label: item.name },
  ];

  return (
    <>
      {isPark && (
        <JsonLd
          data={[
            placeSchema({
              type: 'Park',
              name: item.name,
              address: item.address,
              lat: coord?.lat,
              lng: coord?.lng,
              url: `${SITE_URL}/urban/park/${id}`,
              image: coord ? mapImageUrl('park', item.id) : undefined,
              id: `${SITE_URL}/urban/park/${id}#park`,
              mainEntityOfPageId: `${SITE_URL}/urban/park/${id}#webpage`,
            }),
            breadcrumbSchema([
              { name: '홈', url: `${SITE_URL}/` },
              { name: '도시인프라', url: `${SITE_URL}/urban/parking` },
              { name: '공원', url: `${SITE_URL}/urban/park` },
              { name: item.name, url: `${SITE_URL}/urban/park/${id}` },
            ]),
            ...provenanceNodes({
              url: `${SITE_URL}/urban/park/${id}`,
              name: item.name,
              sourceId: 'mois-park',
              entityId: `${SITE_URL}/urban/park/${id}#park`,
              dateModified,
            }),
          ]}
        />
      )}
      <FacilityDetailLayout
        hero={
          <UrbanHero
            item={item}
            def={def}
            summaryLine={isPark ? buildParkHeroLine((item as UrbanItem<ParkRaw>).raw) : null}
            breadcrumb={breadcrumb}
          />
        }
        sidebar={<UrbanDetailSidebar others={others} def={def} sigunguCode={sigunguCode} anchors={def.slug === 'park' ? PARK_ANCHORS : undefined} />}
      >
        {def.slug === 'park' ? (
          <>
            <ParkInfo item={item as UrbanItem<ParkRaw>} areaRank={areaRankProp} />
            {parkRaw && <ParkCatchment park={parkRaw} snap={parkCatch} />}
            <ParkFacilities item={item as UrbanItem<ParkRaw>} />
          </>
        ) : (
          <>
            <UrbanInfo item={item} def={def} regionFullName={region?.fullName ?? ''} />
            <ParkingHoursTable row={r} />
            <ParkingFeeGrid row={r} />
            {feeCmp && scopeName && <ParkingFeeCompare cmp={feeCmp} scope={scopeName} />}
            <ParkingExtras row={r} />
          </>
        )}
        <SourceCaption className="px-4 md:px-1" ids={[URBAN_SOURCE[def.slug]]} />
        {coord ? (
          <DetailSection id="map" titleId="map-h" title="위치">
            <LocationViewer
              lat={coord.lat}
              lng={coord.lng}
              mapKind={def.slug === 'park' ? 'park' : def.slug === 'charger' ? 'charger' : 'parking'}
              mapId={item.id}
              name={item.name}
            />
          </DetailSection>
        ) : (
          <Block standalone className="md:mt-9 md:p-6">
            <p className="py-6 text-center text-sm text-muted">위치 정보가 등록되어 있지 않아 지도와 주변 정보를 표시할 수 없습니다.</p>
          </Block>
        )}
        {coord && <NearbyApartments items={apts} variant="section" />}
        {coord && <NearbySubway data={subway} variant="section" />}
        {coord && <NearbyInfra categories={infra} variant="section" />}
        <BoardBriefingSection />
        <RelatedGuides pageKey="urban" variant="section" />
        {urbanFaq && <Faq items={urbanFaq} variant="block" />}
        <MainSourceBlock id={URBAN_SOURCE[def.slug]} variant="section" />
      </FacilityDetailLayout>
    </>
  );
}
