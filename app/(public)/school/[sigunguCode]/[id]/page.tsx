import { notFound, permanentRedirect } from 'next/navigation';
import { getRedirectPath } from '@/lib/redirect';
import { getSchoolList } from '@/lib/school';
import { getSigunguByCode } from '@/lib/region';
import { getNearbyChildcare } from '@/lib/amenity/nearby';
import { NearbyChildcare } from '../../../childcare/[sigunguCode]/[id]/_components/nearby-childcare';
import { SchoolHero } from './_components/school-hero';
import { SchoolInfo } from './_components/school-info';
import { SchoolEduEnv } from './_components/school-edu-env';
import { readSchoolEduSnapshot } from '@/lib/school-edu/snapshot';
import { prisma } from '@/lib/db';
import { NearbyApartments } from '@/components/ui/nearby-apartments';
import { NearbyInfra } from '@/components/ui/nearby-infra';
import { NearbySubway } from '@/components/ui/nearby-subway';
import { SchoolDetailSidebar } from './_components/school-detail-sidebar';
import { LocationViewer } from '@/components/ui/location-viewer';
import { DetailSection } from '@/components/ui/detail-section';
import { FacilityDetailLayout } from '@/app/(public)/_components/facility-detail-layout';
import { SourceCaption } from '@/components/ui/source-caption';
import { MainSourceBlock } from '@/components/ui/main-source-block';
import { BoardBriefingSection } from '@/app/(public)/_components/board-briefing-section';
import { RelatedGuides } from '@/app/(public)/_components/related-guides';
import { Faq } from '@/app/(public)/_components/faq';
import { composeDetailFaq } from '@/lib/faq/compose';
import { buildSchoolFaq } from '@/lib/faq/builders/school';
import { JsonLd, placeSchema, breadcrumbSchema, provenanceNodes } from '@/lib/seo/json-ld';
import { mapImageUrl } from '@/lib/seo/static-map';
import { isNarrativeIndexable, robotsFor } from '@/lib/seo/indexable';
import { qualifiedTitle } from '@/lib/seo/title';
import { schoolDescriptor } from '@/lib/seo/facility-descriptor';
import { resolveSigunguLabelFromAddress } from '@/lib/region/from-address';
import { SITE_URL } from '@/lib/site';
import type { Metadata } from 'next';
import type { NearbyApartment } from '@/lib/amenity/nearby';
import {
  loadSchoolInsight,
  cachedSchoolById,
  cachedSchoolLatLng,
  cachedNearbyAptsSchool,
  cachedNearbyInfraSchool,
  cachedNearbySubwaySchool,
} from '@/lib/insights/school-loader';

// 시설 정보는 거의 불변이라 7일 캐시 — 크롤러 재생성(ISR write·원본전송)을 대폭 절감.
export const revalidate = 604_800;
// 동적 세그먼트는 generateStaticParams가 없으면 revalidate가 무시되고 매 요청 동적 렌더된다.
// 빈 배열 → 프리빌드 없이 첫 요청 시 렌더 후 revalidate 동안 ISR 캐시(dynamicParams 기본 true).
export function generateStaticParams() { return []; }

interface Params { params: Promise<{ sigunguCode: string; id: string }>; }

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { sigunguCode, id } = await params;
  if (!/^\d+$/.test(id)) return {};
  const school = await cachedSchoolById(BigInt(id)).catch(() => null);
  if (!school) return {};
  const { narrative } = await loadSchoolInsight(BigInt(id));
  const indexable = isNarrativeIndexable(narrative);
  const tags = [school.foundType, school.coeduType].filter(Boolean).join('·');
  const tagPart = tags ? `(${tags})` : '';
  const regionPart = school.region ? `${school.region} ` : '';
  const locality = await resolveSigunguLabelFromAddress(school.address);
  return {
    title: qualifiedTitle(school.name, locality, `— ${schoolDescriptor(school.foundType, school.coeduType, school.schoolKind)}`),
    description: (narrative?.text || '').slice(0, 150) || `${school.name}${tagPart} ${school.schoolKind ?? '학교'} 정보. ${regionPart}학교 기본정보와 교육환경을 공공데이터로 확인하세요.`,
    robots: robotsFor(indexable),
    alternates: { canonical: `/school/${sigunguCode}/${id}` },
  };
}

export default async function SchoolDetailPage({ params }: Params) {
  const { sigunguCode, id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const schoolId = BigInt(id);
  const [school, region] = await Promise.all([
    cachedSchoolById(schoolId),
    getSigunguByCode(sigunguCode),
  ]);
  if (!school) {
    // 폐지지역 삭제된 구 학교(B1) → 신 학교 301
    const to = await getRedirectPath('school', BigInt(id));
    if (to) permanentRedirect(to);
    notFound();
  }
  // 시군구 코드가 없는 학교는 정식 URL이 없다 — 리다이렉트하면 /school/null/<id>로 무한 반복되므로 404.
  if (!school.sigunguCode) notFound();
  // sigunguCode 정규화로 옛 URL이 mismatch되면 404 대신 정식 URL로 308 영구 리다이렉트.
  if (school.sigunguCode !== sigunguCode) permanentRedirect(`/school/${school.sigunguCode}/${school.id}`);
  // Region 테이블에 sigunguCode가 없을 경우 School.region(sido)으로 fallback.
  const regionDisplay = region ?? {
    fullName: school.region ? `${school.region} (${sigunguCode})` : sigunguCode,
    sigungu: '',
    sigunguCode,
  };

  const basePath = `/school/${sigunguCode}`;
  const coord = await cachedSchoolLatLng(schoolId);

  const [apts, infra, nearbyChildren, otherList, subway, eduStats, eduSnap] = await Promise.all([
    coord ? cachedNearbyAptsSchool(coord.lat, coord.lng) : Promise.resolve([] as NearbyApartment[]),
    coord ? cachedNearbyInfraSchool(coord.lat, coord.lng) : Promise.resolve([] as Awaited<ReturnType<typeof cachedNearbyInfraSchool>>),
    coord ? getNearbyChildcare(coord.lat, coord.lng, 1000, 5) : Promise.resolve([]),
    getSchoolList({ sigunguCode }, 1),
    coord
      ? cachedNearbySubwaySchool(coord.lat, coord.lng)
      : Promise.resolve({ stations: [], fallback: false }),
    prisma.schoolInfoStat.findMany({ where: { schoolId: school.id }, select: { year: true, students: true, perClass: true, perTeacher: true, grades: true } }),
    readSchoolEduSnapshot(school.sigunguCode),
  ]);

  const others = otherList.rows.filter((s) => s.id !== school.id).slice(0, 4);

  const schoolFaq = composeDetailFaq(
    buildSchoolFaq({
      name: school.name,
      schoolKind: school.schoolKind,
      foundType: school.foundType,
      coeduType: school.coeduType,
      regionFullName: regionDisplay.fullName,
      eduOffice: school.eduOffice,
      address: school.address,
    }),
  );

  const breadcrumb = [
    { label: '홈', href: '/' },
    { label: '학교찾기', href: '/school' },
    { label: regionDisplay.fullName, href: basePath },
    { label: school.name },
  ];

  return (
    <>
      <JsonLd
        data={[
          placeSchema({
            type: 'School',
            name: school.name,
            address: school.address,
            lat: coord?.lat,
            lng: coord?.lng,
            url: `${SITE_URL}/school/${sigunguCode}/${id}`,
            image: coord ? mapImageUrl('school', school.id) : undefined,
            telephone: school.tel,
            id: `${SITE_URL}/school/${sigunguCode}/${id}#school`,
            mainEntityOfPageId: `${SITE_URL}/school/${sigunguCode}/${id}#webpage`,
          }),
          breadcrumbSchema([
            { name: '홈', url: `${SITE_URL}/` },
            { name: '학교찾기', url: `${SITE_URL}/school` },
            // URL에 박혀 있는 시군구 세그먼트를 계층 선언에도 넣는다(3단 평면 → 4단).
            { name: regionDisplay.fullName, url: `${SITE_URL}/school/${sigunguCode}` },
            { name: school.name, url: `${SITE_URL}/school/${sigunguCode}/${id}` },
          ]),
          ...provenanceNodes({
            url: `${SITE_URL}/school/${sigunguCode}/${id}`,
            name: school.name,
            sourceId: 'neis',
            entityId: `${SITE_URL}/school/${sigunguCode}/${id}#school`,
          }),
        ]}
      />
      <FacilityDetailLayout
        hero={<SchoolHero school={school} breadcrumb={breadcrumb} />}
        sidebar={<SchoolDetailSidebar basePath={basePath} others={others} />}
      >
        <SchoolInfo school={school} regionFullName={regionDisplay.fullName} />
        <SchoolEduEnv school={school} stats={eduStats} snap={eduSnap} />
        <SourceCaption className="px-4 md:px-1" ids={['neis']} />
        {coord && (
          <DetailSection id="map" titleId="map-h" title="위치">
            <LocationViewer
              lat={coord.lat}
              lng={coord.lng}
              mapKind="school"
              mapId={school.id}
              name={school.name}
            />
          </DetailSection>
        )}
        <NearbyApartments items={apts} variant="section" />
        {coord && <NearbyChildcare items={nearbyChildren} />}
        {coord && <NearbySubway data={subway} variant="section" />}
        {coord && <NearbyInfra categories={infra} variant="section" />}
        <BoardBriefingSection />
        <RelatedGuides pageKey="school" variant="section" />
        {schoolFaq && <Faq items={schoolFaq} variant="block" />}
        <MainSourceBlock id="neis" variant="section" />
      </FacilityDetailLayout>
    </>
  );
}
