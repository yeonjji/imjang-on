import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getUrbanById, getUrbanLatLng } from '@/lib/urban/detail';
import { getUrbanList } from '@/lib/urban/list';
import { resolveSigunguFromAddress, resolveSigunguLabelFromAddress } from '@/lib/region/from-address';
import { qualifiedTitle } from '@/lib/seo/title';
import { urbanChargerDescriptor } from '@/lib/seo/facility-descriptor';
import { getNearbyApartments, getNearbyInfra } from '@/lib/amenity/nearby';
import { getNearbySubwayStations } from '@/lib/subway/nearby';
import { getSigunguByCode } from '@/lib/region';
import { chargerDef } from '@/lib/urban/adapters/charger';
import type { ChargerRaw } from '@/lib/urban/adapters/charger';
import type { UrbanItem } from '@/lib/urban/category';
import { robotsFor } from '@/lib/seo/indexable';
import { ChargerHero } from './_components/charger-hero';
import { ChargerStatusTable } from './_components/charger-status-table';
import { ChargerAccessNotice } from './_components/charger-access-notice';
import { ChargerGuide } from './_components/charger-guide';
import { UrbanInfo } from '@/app/(public)/urban/[category]/_components/urban-info';
import { UrbanDetailSidebar } from '@/app/(public)/urban/[category]/_components/urban-detail-sidebar';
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
import type { NearbyApartment } from '@/lib/amenity/nearby';
import { nameWithAddress } from '@/lib/seo/meta-description';
import { Faq } from '@/app/(public)/_components/faq';
import { composeDetailFaq } from '@/lib/faq/compose';
import { buildChargerFaq } from '@/lib/faq/builders/urban';

export const revalidate = 86_400; // 실시간 상태를 렌더에서 뺐으므로 다른 상세와 같은 1일 ISR
// 동적 세그먼트는 generateStaticParams가 없으면 revalidate가 무시되고 매 요청 동적 렌더된다.
// 빈 배열 → 프리빌드 없이 첫 요청 시 렌더 후 revalidate 동안 ISR 캐시(dynamicParams 기본 true).
export function generateStaticParams() { return []; }

const CHARGER_ANCHORS = [
  { href: '#status', label: '충전기 현황' },
  { href: '#info',   label: '기본 정보' },
  { href: '#map',    label: '위치' },
  { href: '#apt',    label: '주변 아파트' },
  { href: '#poi',    label: '주변 생활 인프라' },
];

interface Params { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  if (!/^\d+$/.test(id)) return {};
  const item = await getUrbanById('charger', BigInt(id)).catch(() => null);
  if (!item) return {};
  const locality = await resolveSigunguLabelFromAddress(item.address).catch(() => null);
  const raw = item.raw as ChargerRaw;
  // 한 단지가 동·출입구별 충전소로 따로 등록돼 이름·주소가 같은 경우가 많아 설치 위치·속도·대수로 가른다.
  const spot = raw.locationDetail?.trim() ? ` ${raw.locationDetail.trim()}` : '';
  return {
    title: qualifiedTitle(item.name, locality, `— ${urbanChargerDescriptor(raw.chargeSpeed)}`),
    description: `${nameWithAddress(item.name, item.address)}${spot} 전기차충전소(${raw.chargeSpeed} ${raw.chargerCount}기) 실시간 충전기 현황과 도보권 아파트 실거래가. 주변 시세를 공공데이터로 확인하세요.`,
    robots: robotsFor(false),
    alternates: { canonical: `/urban/charger/${id}` },
  };
}

export default async function ChargerDetailPage({ params }: Params) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const itemId = BigInt(id);

  const rawItem = await getUrbanById('charger', itemId);
  if (!rawItem) notFound();

  const item = rawItem as UrbanItem<ChargerRaw>;
  const r = item.raw;
  const sigunguCode = await resolveSigunguFromAddress(r.address);

  // 실시간 충전 상태는 렌더에서 조회하지 않는다(크롤러 방문마다 외부 API 일일 한도 소모).
  // ChargerStatusTable이 사용자 클릭 시 /api/ev-status로 조회한다.
  const [region, coord] = await Promise.all([
    sigunguCode ? getSigunguByCode(sigunguCode).catch(() => null) : Promise.resolve(null),
    getUrbanLatLng('charger', itemId),
  ]);

  const emptyList = { rows: [], total: 0, page: 1, perPage: 0, totalPages: 0 };

  const [apts, infra, otherList, subway] = await Promise.all([
    coord ? getNearbyApartments(coord.lat, coord.lng) : Promise.resolve([] as NearbyApartment[]),
    coord
      ? getNearbyInfra(coord.lat, coord.lng, { excludeChargerId: itemId, includeChildcare: true })
      : Promise.resolve([] as Awaited<ReturnType<typeof getNearbyInfra>>),
    sigunguCode ? getUrbanList('charger', { sigunguCode }, 1) : Promise.resolve(emptyList),
    coord
      ? getNearbySubwayStations(coord.lat, coord.lng)
      : Promise.resolve({ stations: [], fallback: false }),
  ]);

  const others = otherList.rows.filter((s) => s.id !== item.id).slice(0, 4);
  const chargerFaq = composeDetailFaq(buildChargerFaq({ ...r, name: item.name }));

  const breadcrumb = [
    { label: '홈', href: '/' },
    { label: '도시인프라', href: '/urban/parking' },
    { label: '전기차충전소', href: '/urban/charger' },
    ...(region ? [{ label: region.fullName, href: `/urban/charger?region=${sigunguCode}` }] : []),
    { label: item.name },
  ];

  return (
    <FacilityDetailLayout
      hero={<ChargerHero item={item} breadcrumb={breadcrumb} />}
      sidebar={<UrbanDetailSidebar others={others} def={chargerDef} sigunguCode={sigunguCode} anchors={CHARGER_ANCHORS} />}
    >
      <ChargerAccessNotice accessLimited={r.accessLimited} limitDetail={r.limitDetail} />
      <ChargerStatusTable
        statId={r.sourceId}
        units={r.units.map((u) => ({ chgerId: u.chgerId, chgerType: u.chgerType, isFast: u.isFast, outputKw: u.outputKw }))}
      />
      <ChargerGuide raw={r} units={r.units} />
      <UrbanInfo item={item} def={chargerDef} regionFullName={region?.fullName ?? ''} />
      <SourceCaption className="px-4 md:px-1" ids={['kepco-ev']} />
      {coord ? (
        <DetailSection id="map" titleId="map-h" title="위치">
          <LocationViewer
            lat={coord.lat}
            lng={coord.lng}
            mapKind="charger"
            mapId={item.id}
            name={item.name}
          />
        </DetailSection>
      ) : (
        <Block standalone className="md:mt-9 md:p-6">
          <p className="py-6 text-center text-sm text-muted">
            위치 정보가 등록되어 있지 않아 지도와 주변 정보를 표시할 수 없습니다.
          </p>
        </Block>
      )}
      {coord && <NearbyApartments items={apts} variant="section" />}
      {coord && <NearbySubway data={subway} variant="section" />}
      {coord && <NearbyInfra categories={infra} variant="section" />}
      <BoardBriefingSection />
      <RelatedGuides pageKey="urban" variant="section" />
      {chargerFaq && <Faq items={chargerFaq} variant="block" />}
      <MainSourceBlock id="kepco-ev" variant="section" />
    </FacilityDetailLayout>
  );
}
