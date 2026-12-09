import { Suspense } from 'react';
import { getHospitalList, getHospitalRegions, getHospitalTypeCodes } from '@/lib/hospital';
import { HospitalCard } from './_components/hospital-card';
import { HospitalFilterPanel } from './_components/hospital-filter-panel';
import { HospitalMobileFilterSheet } from './_components/hospital-mobile-filter-sheet';
import { SiblingTabs } from '../../_components/sibling-tabs';
import { SourceCaption } from '@/components/ui/source-caption';
import type { Metadata } from 'next';
import { CategoryFaq } from '../../_components/faq';
import { MedicalPageLinks } from '../_components/medical-page-links';
import { FacilityListLayout, ListBreadcrumb } from '@/app/(public)/_components/facility-list-layout';
import { PageHeader } from '@/components/ui/page-header';

export const revalidate = 86_400;

export const metadata: Metadata = {
  title: '병원·의원 찾기 — 우리 동네 의료시설',
  description: '전국 시·군·구별 병원·의원·종합병원 진료·위치 정보와 주변 아파트 실거래가를 한눈에.',
  alternates: { canonical: '/medical/hospital' },
};

interface Props { searchParams: Promise<{ region?: string; type?: string; q?: string; page?: string }>; }

export default async function HospitalListPage({ searchParams }: Props) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page ?? 1));
  const sigunguCode = sp.region;
  const typeCode = sp.type;

  const [{ rows, total, totalPages }, regions, typeCodes] = await Promise.all([
    getHospitalList({ sigunguCode, typeCode, q: sp.q }, page),
    getHospitalRegions(),
    getHospitalTypeCodes(),
  ]);

  return (
    <FacilityListLayout
      header={
        <PageHeader
          breadcrumb={<ListBreadcrumb items={[{ label: '홈', href: '/' }, { label: '의료시설', href: '/medical/hospital' }, { label: '병원·의원' }]} />}
          eyebrow="의료시설 · 병원·의원"
          title="병원·의원"
          description={<>병원·의원 <b className="font-bold text-ink tabular-nums">{total.toLocaleString('ko-KR')}</b>곳의 진료 정보·위치를 찾고, 주변 아파트 실거래가까지 함께 확인하세요.</>}
          tabs={<SiblingTabs currentHref="/medical/hospital" />}
        />
      }
      mobileFilter={<Suspense><HospitalMobileFilterSheet regions={regions} typeCodes={typeCodes} /></Suspense>}
      filterPanel={<Suspense fallback={<div className="h-60 animate-pulse rounded-card bg-fill" />}><HospitalFilterPanel regions={regions} typeCodes={typeCodes} /></Suspense>}
      countLabel={<><span className="tabular-nums">{total.toLocaleString('ko-KR')}</span>개 병원·의원</>}
      isEmpty={rows.length === 0}
      emptyText="조건에 맞는 병원·의원이 없습니다."
      pagination={totalPages > 1 ? <MedicalPageLinks basePath="/medical/hospital" current={page} totalPages={totalPages} query={{ region: sigunguCode, type: typeCode }} /> : null}
      source={<SourceCaption ids={['hira']} className="px-4 md:px-0" />}
      faq={<CategoryFaq category="hospital" variant="block" />}
    >
      {rows.map((h) => <HospitalCard key={String(h.id)} hospital={h} />)}
    </FacilityListLayout>
  );
}
