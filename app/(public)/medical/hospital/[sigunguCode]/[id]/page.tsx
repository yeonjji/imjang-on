import { notFound, permanentRedirect } from 'next/navigation';
import { getHospitalList } from '@/lib/hospital';
import type { NearbyApartment } from '@/lib/amenity/nearby';
import { loadHospitalInsight, cachedHospitalById, cachedHospitalLatLng, cachedNearbyApartmentsHosp, cachedNearbyInfraHosp, cachedNearbySubwayHosp } from '@/lib/insights/hospital-loader';
import { HospitalHero } from './_components/hospital-hero';
import { HospitalSummaryCards } from './_components/hospital-summary-cards';
import { hospitalSummaryCards } from './_components/hospital-summary';
import { HospitalTabs } from './_components/hospital-tabs';
import { HospitalSidebar } from './_components/hospital-sidebar';
import { HospitalSameDept } from './_components/hospital-same-dept';
import { HospitalCareEnv } from './_components/hospital-care-env';
import { readHospitalEnvSnapshot } from '@/lib/hospital-env/snapshot';
import { primaryDept, getSameDeptNearby } from '@/lib/hospital/context';
import { NearbyApartments } from '@/components/ui/nearby-apartments';
import { NearbyInfra } from '@/components/ui/nearby-infra';
import { NearbySubway } from '@/components/ui/nearby-subway';
import { LocationViewer } from '@/components/ui/location-viewer';
import { DetailSection } from '@/components/ui/detail-section';
import { FacilityDetailLayout } from '@/app/(public)/_components/facility-detail-layout';
import { SourceCaption } from '@/components/ui/source-caption';
import { MainSourceBlock } from '@/components/ui/main-source-block';
import { BoardBriefingSection } from '@/app/(public)/_components/board-briefing-section';
import { RelatedGuides } from '@/app/(public)/_components/related-guides';
import { Faq } from '@/app/(public)/_components/faq';
import { composeDetailFaq } from '@/lib/faq/compose';
import { buildHospitalFaq } from '@/lib/faq/builders/hospital';
import { effectiveHours } from '@/lib/hospital/hours';
import { JsonLd, placeSchema, breadcrumbSchema, provenanceNodes } from '@/lib/seo/json-ld';
import { mapImageUrl } from '@/lib/seo/static-map';
import { isNarrativeIndexable, robotsFor } from '@/lib/seo/indexable';
import { SITE_URL } from '@/lib/site';
import { qualifiedTitle } from '@/lib/seo/title';
import { hospitalDescriptor } from '@/lib/seo/facility-descriptor';
import { resolveSigunguLabelFromAddress } from '@/lib/region/from-address';
import type { Metadata } from 'next';
import { nameWithAddress } from '@/lib/seo/meta-description';

// 시설 정보는 거의 불변이라 7일 캐시 — 크롤러 재생성(ISR write·원본전송)을 대폭 절감.
export const revalidate = 604_800;
// 동적 세그먼트는 generateStaticParams가 없으면 revalidate가 무시되고 매 요청 동적 렌더된다.
// 빈 배열 → 프리빌드 없이 첫 요청 시 렌더 후 revalidate 동안 ISR 캐시(dynamicParams 기본 true).
export function generateStaticParams() { return []; }

interface Params { params: Promise<{ sigunguCode: string; id: string }>; }

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  if (!/^\d+$/.test(id)) return {};
  const hospital = await cachedHospitalById(BigInt(id)).catch(() => null);
  if (!hospital) return {};
  const { narrative } = await loadHospitalInsight(BigInt(id));
  const indexable = isNarrativeIndexable(narrative);
  const docs = hospital.totalDoctors ? `, 의사 ${hospital.totalDoctors.toLocaleString('ko-KR')}명` : '';
  const locality = await resolveSigunguLabelFromAddress(hospital.address);
  return {
    title: qualifiedTitle(hospital.name, locality, `— ${hospitalDescriptor(hospital.depts, hospital.typeName)}`),
    description: (narrative?.text || '').slice(0, 150) || `${nameWithAddress(hospital.name, hospital.address)} ${hospital.typeName}${docs}. 진료과·의료진·시설·진료시간을 공공데이터로 확인하세요.`,
    robots: robotsFor(indexable),
    alternates: { canonical: `/medical/hospital/${hospital.sigunguCode}/${id}` },
  };
}

export default async function HospitalDetailPage({ params }: Params) {
  const { sigunguCode, id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const hospitalId = BigInt(id);

  const hospital = await cachedHospitalById(hospitalId);
  if (!hospital) notFound();
  // sigunguCode 정규화로 옛 URL이 mismatch되면 404 대신 정식 URL로 308 영구 리다이렉트.
  if (hospital.sigunguCode !== sigunguCode) permanentRedirect(`/medical/hospital/${hospital.sigunguCode}/${hospital.id}`);

  const coord = await cachedHospitalLatLng(hospitalId);
  const dept = primaryDept(hospital.name, hospital.depts.map((d) => d.deptName));
  const sameDept = coord && dept ? await getSameDeptNearby(hospital, dept, coord.lat, coord.lng) : null;

  const [apts, infra, otherList, subway, envSnap] = await Promise.all([
    coord ? cachedNearbyApartmentsHosp(coord.lat, coord.lng) : Promise.resolve([] as NearbyApartment[]),
    coord
      ? cachedNearbyInfraHosp(coord.lat, coord.lng, hospital.id)
      : Promise.resolve([] as Awaited<ReturnType<typeof cachedNearbyInfraHosp>>),
    getHospitalList({ sigunguCode }, 1, 5),
    coord
      ? cachedNearbySubwayHosp(coord.lat, coord.lng)
      : Promise.resolve({ stations: [], fallback: false }),
    readHospitalEnvSnapshot(hospital.sigunguCode),
  ]);

  const others = otherList.rows.filter(h => h.id !== hospital.id).slice(0, 4);
  // 진료시간: 심평원 우선, 없으면 국립중앙의료원. 탭·카드·FAQ가 같은 값을 쓴다.
  const hours = effectiveHours(hospital.detail, hospital.nemcHours);
  const weekHours = hours ? [0, 1, 2, 3, 4, 5, 6].map((d) => hours.at(d)) : null;
  const hoursView = hours
    ? { source: hours.source, days: hours.days, monday: hours.monday, note: hours.note, fetchedAt: hours.fetchedAt }
    : null;

  const hospitalFaq = composeDetailFaq(
    buildHospitalFaq({
      name: hospital.name,
      typeName: hospital.typeName,
      sigungu: hospital.sigungu,
      sido: hospital.sido,
      depts: hospital.depts,
      totalDoctors: hospital.totalDoctors,
      hours: hours ? { monday: hours.monday, source: hours.source } : null,
      detail: hospital.detail
        ? {
            erDayOpen: hospital.detail.erDayOpen,
            erNightOpen: hospital.detail.erNightOpen,
          }
        : null,
    }),
  );

  const hasStats = hospitalSummaryCards(hospital, null).length > 0 || (weekHours?.some(Boolean) ?? false);
  const breadcrumb = [
    { label: '홈', href: '/' },
    { label: '의료시설', href: '/medical/hospital' },
    { label: '병원·의원', href: '/medical/hospital' },
    ...(hospital.sigunguCode
      ? [{ label: hospital.sigungu ?? hospital.sido, href: `/medical/hospital?region=${hospital.sigunguCode}` }]
      : []),
    { label: hospital.name },
  ];

  return (
    <>
      <JsonLd
        data={[
          placeSchema({
            type: 'Hospital',
            name: hospital.name,
            address: hospital.address,
            lat: coord?.lat,
            lng: coord?.lng,
            url: `${SITE_URL}/medical/hospital/${hospital.sigunguCode}/${id}`,
            image: coord ? mapImageUrl('hospital', hospital.id) : undefined,
            telephone: hospital.tel,
            id: `${SITE_URL}/medical/hospital/${hospital.sigunguCode}/${id}#hospital`,
            mainEntityOfPageId: `${SITE_URL}/medical/hospital/${hospital.sigunguCode}/${id}#webpage`,
          }),
          breadcrumbSchema([
            { name: '홈', url: `${SITE_URL}/` },
            { name: '병원·의원', url: `${SITE_URL}/medical/hospital` },
            { name: hospital.name, url: `${SITE_URL}/medical/hospital/${hospital.sigunguCode}/${id}` },
          ]),
          ...provenanceNodes({
            url: `${SITE_URL}/medical/hospital/${hospital.sigunguCode}/${id}`,
            name: hospital.name,
            sourceId: 'hira',
            entityId: `${SITE_URL}/medical/hospital/${hospital.sigunguCode}/${id}#hospital`,
          }),
        ]}
      />
      <FacilityDetailLayout
        hero={
          <HospitalHero
            hospital={hospital}
            breadcrumb={breadcrumb}
            stats={
              hasStats ? (
                <HospitalSummaryCards
                  totalDoctors={hospital.totalDoctors}
                  facility={hospital.facility}
                  detail={hospital.detail}
                  weekHours={weekHours}
                />
              ) : undefined
            }
          />
        }
        sidebar={<HospitalSidebar hospitals={others} sigunguCode={sigunguCode} />}
      >
        <HospitalTabs hospital={hospital} hours={hoursView} />
        <SourceCaption ids={hours?.source === 'nemc' ? ['hira', 'nemc'] : ['hira']} className="px-4 md:px-1" />
        <HospitalCareEnv hospital={hospital} snap={envSnap} nowYear={new Date().getUTCFullYear()} />
        {sameDept && <HospitalSameDept data={sameDept} />}
        {coord && (
          <DetailSection id="map" titleId="map-h" title="위치">
            <LocationViewer
              lat={coord.lat}
              lng={coord.lng}
              mapKind="hospital"
              mapId={hospital.id}
              name={hospital.name}
            />
          </DetailSection>
        )}
        <NearbyApartments items={apts} variant="section" />
        {coord && <NearbySubway data={subway} variant="section" />}
        {coord && <NearbyInfra categories={infra} variant="section" />}
        <BoardBriefingSection />
        <RelatedGuides pageKey="medical/hospital" variant="section" />
        {hospitalFaq && <Faq items={hospitalFaq} variant="block" />}
        <MainSourceBlock id="hira" variant="section" />
      </FacilityDetailLayout>
    </>
  );
}
