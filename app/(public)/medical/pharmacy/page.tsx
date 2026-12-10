import { Suspense } from 'react';
import { getPharmacyList, getPharmacyRegions } from '@/lib/pharmacy';
import { PharmacyCard } from './_components/pharmacy-card';
import { PharmacyFilterPanel } from './_components/pharmacy-filter-panel';
import { PharmacyMobileFilterSheet } from './_components/pharmacy-mobile-filter-sheet';
import { SiblingTabs } from '../../_components/sibling-tabs';
import { SourceCaption } from '@/components/ui/source-caption';
import type { Metadata } from 'next';
import { CategoryFaq } from '../../_components/faq';
import { MedicalPageLinks } from '../_components/medical-page-links';
import { FacilityListLayout, ListBreadcrumb } from '@/app/(public)/_components/facility-list-layout';
import { PageHeader } from '@/components/ui/page-header';

export const revalidate = 86_400;

export const metadata: Metadata = {
  title: '약국 찾기 — 우리 동네 의료시설',
  description: '전국 시·군·구별 약국 위치·연락처를 찾고, 주변 아파트 실거래가까지 함께 확인하세요.',
  alternates: { canonical: '/medical/pharmacy' },
};

interface Props { searchParams: Promise<{ region?: string; q?: string; page?: string }>; }

export default async function PharmacyListPage({ searchParams }: Props) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page ?? 1));
  const sigunguCode = sp.region;

  const [{ rows, total, totalPages }, regions] = await Promise.all([
    getPharmacyList({ sigunguCode, q: sp.q }, page),
    getPharmacyRegions(),
  ]);

  return (
    <FacilityListLayout
      header={
        <PageHeader
          breadcrumb={<ListBreadcrumb items={[{ label: '홈', href: '/' }, { label: '의료시설', href: '/medical/hospital' }, { label: '약국' }]} />}
          eyebrow="의료시설 · 약국"
          title="약국"
          description={<>약국 <b className="font-bold text-ink tabular-nums">{total.toLocaleString('ko-KR')}</b>곳의 위치·연락처를 찾고, 주변 아파트 실거래가까지 함께 확인하세요.</>}
          tabs={<SiblingTabs currentHref="/medical/pharmacy" />}
        />
      }
      mobileFilter={<Suspense><PharmacyMobileFilterSheet regions={regions} /></Suspense>}
      filterPanel={<Suspense fallback={<div className="h-60 animate-pulse rounded-card bg-fill" />}><PharmacyFilterPanel regions={regions} /></Suspense>}
      countLabel={<><span className="tabular-nums">{total.toLocaleString('ko-KR')}</span>개 약국</>}
      isEmpty={rows.length === 0}
      emptyText="조건에 맞는 약국이 없습니다."
      pagination={totalPages > 1 ? <MedicalPageLinks basePath="/medical/pharmacy" current={page} totalPages={totalPages} query={{ region: sigunguCode }} /> : null}
      source={<SourceCaption ids={['hira']} className="px-4 md:px-0" />}
      faq={<CategoryFaq category="pharmacy" variant="block" />}
    >
      {rows.map((p) => <PharmacyCard key={String(p.id)} pharmacy={p} />)}
    </FacilityListLayout>
  );
}
