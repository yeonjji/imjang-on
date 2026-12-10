import Link from 'next/link';
import { Suspense } from 'react';
import { getSidoList } from '@/lib/region';
import { getChildcareList, type ChildcareTypeSlug } from '@/lib/childcare';
import { ChildcareFilterPanel } from './_components/childcare-filter-panel';
import { ChildcareMobileFilterSheet } from './_components/childcare-mobile-filter-sheet';
import { ChildcareCard } from './_components/childcare-card';
import { ChildcarePagination } from './_components/childcare-pagination';
import { SiblingTabs } from '../_components/sibling-tabs';
import type { Metadata } from 'next';
import { CategoryFaq } from '../_components/faq';
import { FacilityListLayout, ListBreadcrumb } from '@/app/(public)/_components/facility-list-layout';
import { PageHeader } from '@/components/ui/page-header';

export const metadata: Metadata = {
  title: '어린이집찾기 — 전국 국공립·민간·가정',
  description: '지역·유형으로 어린이집을 찾고, 주변 아파트 실거래가까지 확인하세요.',
  alternates: { canonical: '/childcare' },
};

export const revalidate = 21_600;

interface Props { searchParams: Promise<Record<string, string>>; }

export default async function ChildcareListPage({ searchParams }: Props) {
  const sp = await searchParams;
  const sidoList = await getSidoList().catch(() => []);
  const basePath = '/childcare';
  const page = Math.max(1, Number(sp.page ?? '1'));
  const sidoFull = sidoList.find(s => s.sido === sp.sido)?.fullName;
  const filter = {
    sido: sidoFull,
    sigunguCode: sp.region,
    type: (sp.type ?? 'all') as ChildcareTypeSlug,
    q: sp.q,
    includeInactive: sp.inactive,
  };
  const { rows, total, totalPages, perPage } = await getChildcareList(filter, page);

  return (
    <FacilityListLayout
      header={
        <PageHeader
          breadcrumb={<ListBreadcrumb items={[{ label: '홈', href: '/' }, { label: '어린이집찾기' }]} />}
          eyebrow="생활편의 · 어린이집찾기"
          title="어린이집찾기"
          description="지역·운영유형으로 좁혀보세요. 어린이집을 누르면 정원·연령별 현황과 주변 아파트 실거래가까지 확인할 수 있어요."
          actions={
            <Link href="/childcare/regions" className="inline-flex items-center gap-1 rounded-chip border border-line bg-surface px-3 py-2 text-sm font-semibold text-brand hover:bg-fill-subtle">
              📍 지역별 어린이집 찾기 →
            </Link>
          }
          tabs={<SiblingTabs currentHref="/childcare" />}
        />
      }
      mobileFilter={<Suspense><ChildcareMobileFilterSheet basePath={basePath} sidoList={sidoList} /></Suspense>}
      filterPanel={<Suspense fallback={<div className="h-80 animate-pulse rounded-card bg-fill" />}><ChildcareFilterPanel basePath={basePath} sidoList={sidoList} /></Suspense>}
      countLabel={<><span className="tabular-nums">{total.toLocaleString('ko-KR')}</span>개 어린이집</>}
      isEmpty={rows.length === 0}
      emptyText="조건에 맞는 어린이집이 없습니다."
      pagination={totalPages > 1 ? <Suspense><ChildcarePagination basePath={basePath} current={page} totalPages={totalPages} totalItems={total} perPage={perPage} /></Suspense> : null}
      faq={<CategoryFaq category="childcare" variant="block" />}
    >
      {rows.map((c) => <ChildcareCard key={String(c.id)} item={c} />)}
    </FacilityListLayout>
  );
}
