import Link from 'next/link';
import { Suspense } from 'react';
import { getSidoList } from '@/lib/region';
import { getSchoolList, type SchoolKindSlug, type FoundSlug, type CoeduSlug } from '@/lib/school';
import { SchoolFilterPanel } from './_components/school-filter-panel';
import { SchoolMobileFilterSheet } from './_components/school-mobile-filter-sheet';
import { SchoolCard } from './_components/school-card';
import { SchoolPagination } from './_components/school-pagination';
import { SiblingTabs } from '../_components/sibling-tabs';
import type { Metadata } from 'next';
import { CategoryFaq } from '../_components/faq';
import { FacilityListLayout, ListBreadcrumb } from '@/app/(public)/_components/facility-list-layout';
import { PageHeader } from '@/components/ui/page-header';

export const metadata: Metadata = {
  title: '학교찾기 — 전국 초·중·고·특수학교',
  description: '지역·학교급·설립유형으로 학교를 찾고, 학교 주변 아파트 실거래가까지 확인하세요.',
  alternates: { canonical: '/school' },
};

export const revalidate = 21_600;

interface Props { searchParams: Promise<Record<string, string>>; }

export default async function SchoolListPage({ searchParams }: Props) {
  const sp = await searchParams;
  const sidoList = await getSidoList().catch(() => []);
  const basePath = '/school';
  const page = Math.max(1, Number(sp.page ?? '1'));
  const sidoFull = sidoList.find(s => s.sido === sp.sido)?.fullName;
  const filter = {
    sido: sidoFull,
    sigunguCode: sp.region,
    kind: (sp.kind ?? 'all') as SchoolKindSlug,
    found: (sp.found ?? 'all') as FoundSlug,
    coedu: (sp.coedu ?? 'all') as CoeduSlug,
    q: sp.q,
  };
  const { rows, total, totalPages, perPage } = await getSchoolList(filter, page);

  return (
    <FacilityListLayout
      header={
        <PageHeader
          breadcrumb={<ListBreadcrumb items={[{ label: '홈', href: '/' }, { label: '학교찾기' }]} />}
          eyebrow="생활편의 · 학교찾기"
          title="학교찾기"
          description="지역·학교급으로 좁혀보세요. 학교를 누르면 주변 아파트 실거래가까지 확인할 수 있어요."
          actions={
            <Link href="/school/regions" className="inline-flex items-center gap-1 rounded-chip border border-line bg-surface px-3 py-2 text-sm font-semibold text-brand hover:bg-fill-subtle">
              📍 지역별 학교 찾기 →
            </Link>
          }
          tabs={<SiblingTabs currentHref="/school" />}
        />
      }
      mobileFilter={<Suspense><SchoolMobileFilterSheet basePath={basePath} sidoList={sidoList} /></Suspense>}
      filterPanel={<Suspense fallback={<div className="h-80 animate-pulse rounded-card bg-fill" />}><SchoolFilterPanel basePath={basePath} sidoList={sidoList} /></Suspense>}
      countLabel={<><span className="tabular-nums">{total.toLocaleString('ko-KR')}</span>개 학교</>}
      isEmpty={rows.length === 0}
      emptyText="조건에 맞는 학교가 없습니다."
      pagination={totalPages > 1 ? <Suspense><SchoolPagination basePath={basePath} current={page} totalPages={totalPages} totalItems={total} perPage={perPage} /></Suspense> : null}
      faq={<CategoryFaq category="school" variant="block" />}
    >
      {rows.map((s) => <SchoolCard key={String(s.id)} school={s} />)}
    </FacilityListLayout>
  );
}
