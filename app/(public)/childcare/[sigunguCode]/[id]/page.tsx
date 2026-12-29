import { notFound, permanentRedirect } from 'next/navigation';
import { getChildcareList } from '@/lib/childcare';
import { getSigunguByCode } from '@/lib/region';
import { getNearbyChildcare } from '@/lib/amenity/nearby';
import { loadChildcareInsight, cachedChildcareById, cachedChildcareLatLng, cachedNearbyApartments, cachedNearbyInfraCC, cachedNearbySubwayCC } from '@/lib/insights/childcare-loader';
import { ChildcareHero } from './_components/childcare-hero';
import { ChildcareInfo } from './_components/childcare-info';
import { ChildcareFacility } from './_components/childcare-facility';
import { ChildcareAgeBreakdown } from './_components/childcare-age-breakdown';
import { ChildcareWaitList } from './_components/childcare-wait-list';
import { ChildcareStaff } from './_components/childcare-staff';
import { ChildcareCareEnv } from './_components/childcare-care-env';
import { readChildcareEnvSnapshot } from '@/lib/childcare-env/snapshot';
import { ChildcareDetailSidebar } from './_components/childcare-detail-sidebar';
import { NearbyChildcare } from './_components/nearby-childcare';
import { NearbyInfra } from '@/components/ui/nearby-infra';
import { NearbySubway } from '@/components/ui/nearby-subway';
import { NearbyApartments } from '@/components/ui/nearby-apartments';
import { LocationViewer } from '@/components/ui/location-viewer';
import { DetailSection } from '@/components/ui/detail-section';
import { FacilityDetailLayout } from '@/app/(public)/_components/facility-detail-layout';
import { SourceCaption } from '@/components/ui/source-caption';
import { MainSourceBlock } from '@/components/ui/main-source-block';
import { BoardBriefingSection } from '@/app/(public)/_components/board-briefing-section';
import { RelatedGuides } from '@/app/(public)/_components/related-guides';
import { Faq } from '@/app/(public)/_components/faq';
import { composeDetailFaq } from '@/lib/faq/compose';
import { buildChildcareFaq } from '@/lib/faq/builders/childcare';
import { JsonLd, placeSchema, breadcrumbSchema, provenanceNodes } from '@/lib/seo/json-ld';
import { mapImageUrl } from '@/lib/seo/static-map';
import { isNarrativeIndexable, robotsFor } from '@/lib/seo/indexable';
import { qualifiedTitle } from '@/lib/seo/title';
import { resolveSigunguLabelFromAddress } from '@/lib/region/from-address';
import { SITE_URL } from '@/lib/site';
import type { Metadata } from 'next';
import { nameWithAddress } from '@/lib/seo/meta-description';

// 시설 정보는 거의 불변이라 7일 캐시 — 크롤러 재생성(ISR write·원본전송)을 대폭 절감.
export const revalidate = 604_800;
// 동적 세그먼트는 generateStaticParams가 없으면 revalidate가 무시되고 매 요청 동적 렌더된다.
// 빈 배열 → 프리빌드 없이 첫 요청 시 렌더 후 revalidate 동안 ISR 캐시(dynamicParams 기본 true).
export function generateStaticParams() { return []; }

interface Params { params: Promise<{ sigunguCode: string; id: string }>; }

/** 숫자가 아닌 id(크롤러의 변형 URL 등)는 BigInt 변환에서 throw → 500. null로 흡수한다. */
function parseId(id: string): bigint | null {
  try { return BigInt(id); } catch { return null; }
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { sigunguCode, id } = await params;
  const itemId = parseId(id);
  const item = itemId == null ? null : await cachedChildcareById(itemId).catch(() => null);
  if (!item) return {};
  const { narrative } = itemId == null ? { narrative: null } : await loadChildcareInsight(itemId);
  const indexable = isNarrativeIndexable(narrative);
  const parts: string[] = [];
  if (item.capacity != null) parts.push(`정원 ${item.capacity.toLocaleString('ko-KR')}명`);
  if (item.currentCount != null) parts.push(`현원 ${item.currentCount.toLocaleString('ko-KR')}명`);
  if (item.staffCount != null) parts.push(`교직원 ${item.staffCount.toLocaleString('ko-KR')}명`);
  const stat = parts.length ? ` ${parts.join('·')}` : '';
  const type = item.crType ? `(${item.crType})` : '';
  const locality = await resolveSigunguLabelFromAddress(item.address);
  return {
    title: qualifiedTitle(item.name, locality, `— ${item.crType ?? '어린이집'} 정원 ${item.capacity ?? '-'}`),
    description: (narrative?.text || '').slice(0, 150) || `${nameWithAddress(item.name, item.address)}${type}${stat} — 정원·현원과 보육 정보를 공공데이터로 확인하세요.`,
    robots: robotsFor(indexable),
    alternates: { canonical: `/childcare/${sigunguCode}/${id}` },
  };
}

export default async function ChildcareDetailPage({ params }: Params) {
  const { sigunguCode, id } = await params;
  const itemId = parseId(id);
  if (itemId == null) notFound();
  const [item, region] = await Promise.all([
    cachedChildcareById(itemId),
    getSigunguByCode(sigunguCode),
  ]);
  if (!item) notFound();
  // sigunguCode가 일반구→시 정규화 등으로 바뀌면 옛 URL이 mismatch된다.
  // 404 대신 정식 URL로 308 영구 리다이렉트해 색인·링크 자산을 보존한다.
  if (item.sigunguCode !== sigunguCode) permanentRedirect(`/childcare/${item.sigunguCode}/${item.id}`);
  // Region 테이블에 sigunguCode가 없는 경우(cpmsapi030 arcode와 Region 매핑 불일치)
  // Childcare row의 sido/sigungu로 fallback해서 페이지를 그대로 노출한다.
  const regionDisplay = region ?? {
    fullName: [item.sido, item.sigungu].filter(Boolean).join(' ') || sigunguCode,
    sigungu: item.sigungu ?? '',
    sigunguCode,
  };

  const basePath = `/childcare/${sigunguCode}`;
  const coord = await cachedChildcareLatLng(itemId);

  const [apts, infra, nearbyChildren, otherList, subway, careEnvSnap] = await Promise.all([
    coord ? cachedNearbyApartments(coord.lat, coord.lng) : Promise.resolve([] as Awaited<ReturnType<typeof cachedNearbyApartments>>),
    coord ? cachedNearbyInfraCC(coord.lat, coord.lng) : Promise.resolve([] as Awaited<ReturnType<typeof cachedNearbyInfraCC>>),
    coord ? getNearbyChildcare(coord.lat, coord.lng, 1000, 5, itemId) : Promise.resolve([]),
    getChildcareList({ sigunguCode }, 1),
    coord
      ? cachedNearbySubwayCC(coord.lat, coord.lng)
      : Promise.resolve({ stations: [], fallback: false }),
    readChildcareEnvSnapshot(item.sigunguCode),
  ]);
  const others = otherList.rows
    .filter((o) => o.id !== item.id)
    .slice(0, 4)
    .map((o) => ({ id: o.id, name: o.name }));

  const { dateModified } = await loadChildcareInsight(itemId);

  const childcareFaq = composeDetailFaq(
    buildChildcareFaq({
      name: item.name,
      crType: item.crType,
      capacity: item.capacity,
      currentCount: item.currentCount,
      waitCntTot: item.waitCntTot,
      staffCount: item.staffCount,
      regionFullName: regionDisplay.fullName,
    }),
  );

  const breadcrumb = [
    { label: '홈', href: '/' },
    { label: '어린이집찾기', href: '/childcare' },
    { label: regionDisplay.fullName, href: basePath },
    { label: item.name },
  ];

  return (
    <>
      <JsonLd
        data={[
          placeSchema({
            type: 'ChildCare',
            name: item.name,
            address: item.address,
            lat: coord?.lat,
            lng: coord?.lng,
            url: `${SITE_URL}/childcare/${sigunguCode}/${id}`,
            image: coord ? mapImageUrl('childcare', item.id) : undefined,
            telephone: item.tel,
            id: `${SITE_URL}/childcare/${sigunguCode}/${id}#childcare`,
            mainEntityOfPageId: `${SITE_URL}/childcare/${sigunguCode}/${id}#webpage`,
          }),
          breadcrumbSchema([
            { name: '홈', url: `${SITE_URL}/` },
            { name: '어린이집찾기', url: `${SITE_URL}/childcare` },
            // URL에 박혀 있는 시군구 세그먼트를 계층 선언에도 넣는다(3단 평면 → 4단).
            { name: regionDisplay.fullName, url: `${SITE_URL}/childcare/${sigunguCode}` },
            { name: item.name, url: `${SITE_URL}/childcare/${sigunguCode}/${id}` },
          ]),
          ...provenanceNodes({
            url: `${SITE_URL}/childcare/${sigunguCode}/${id}`,
            name: item.name,
            sourceId: 'childcare',
            entityId: `${SITE_URL}/childcare/${sigunguCode}/${id}#childcare`,
            dateModified,
          }),
        ]}
      />
      <FacilityDetailLayout
        hero={<ChildcareHero item={item} breadcrumb={breadcrumb} />}
        sidebar={<ChildcareDetailSidebar basePath={basePath} others={others} />}
      >
        <ChildcareInfo item={item} regionFullName={regionDisplay.fullName} />
        <ChildcareFacility item={item} />
        <ChildcareCareEnv item={item} snap={careEnvSnap} />
        <ChildcareAgeBreakdown item={item} />
        <ChildcareWaitList item={item} />
        <ChildcareStaff item={item} />
        <SourceCaption className="px-4 md:px-1" ids={['childcare']} />
        {coord && (
          <DetailSection id="map" titleId="map-h" title="위치">
            <LocationViewer
              lat={coord.lat}
              lng={coord.lng}
              mapKind="childcare"
              mapId={item.id}
              name={item.name}
            />
          </DetailSection>
        )}
        <NearbyApartments items={apts} variant="section" />
        {coord && <NearbyChildcare items={nearbyChildren} />}
        {coord && <NearbySubway data={subway} variant="section" />}
        {coord && <NearbyInfra categories={infra} variant="section" />}
        <BoardBriefingSection />
        <RelatedGuides pageKey="childcare" variant="section" />
        {childcareFaq && <Faq items={childcareFaq} variant="block" />}
        <MainSourceBlock id="childcare" variant="section" />
      </FacilityDetailLayout>
    </>
  );
}
