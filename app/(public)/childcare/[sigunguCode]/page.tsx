import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Suspense } from 'react';
import { prisma } from '@/lib/db';
import { getSigunguByCode } from '@/lib/region';
import { getChildcareList, getChildcareTypeCounts, type ChildcareTypeSlug } from '@/lib/childcare';

async function resolveRegionDisplay(sigunguCode: string) {
  const region = await getSigunguByCode(sigunguCode).catch(() => null);
  if (region) return { fullName: region.fullName, sigungu: region.sigungu, sigunguCode };
  // Region 테이블에 매핑 없으면 Childcare row의 sido/sigungu로 fallback
  const cc = await prisma.childcare.findFirst({
    where: { sigunguCode },
    select: { sido: true, sigungu: true },
  });
  if (!cc) return null;
  const fullName = [cc.sido, cc.sigungu].filter(Boolean).join(' ') || sigunguCode;
  return { fullName, sigungu: cc.sigungu ?? '', sigunguCode };
}
import { ChildcareFilterPanel } from '../_components/childcare-filter-panel';
import { ChildcareMobileFilterSheet } from '../_components/childcare-mobile-filter-sheet';
import { ChildcareCard } from '../_components/childcare-card';
import { ChildcarePagination } from '../_components/childcare-pagination';
import { SourceCaption } from '@/components/ui/source-caption';
import { FacilityListLayout, ListBreadcrumb } from '@/app/(public)/_components/facility-list-layout';
import { PageHeader } from '@/components/ui/page-header';
import type { Metadata } from 'next';

export const revalidate = 21_600;

interface Params { params: Promise<{ sigunguCode: string }>; searchParams: Promise<Record<string, string>>; }

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { sigunguCode } = await params;
  const r = await resolveRegionDisplay(sigunguCode);
  if (!r) return {};
  return {
    title: `${r.fullName} 어린이집 — 국공립·민간·가정`,
    description: `${r.fullName}의 어린이집 목록과 위치, 주변 아파트 실거래가.`,
    alternates: { canonical: `/childcare/${sigunguCode}` },
  };
}

export default async function ChildcareSigunguListPage({ params, searchParams }: Params) {
  const { sigunguCode } = await params;
  const sp = await searchParams;
  const region = await resolveRegionDisplay(sigunguCode);
  if (!region) notFound();

  const basePath = `/childcare/${sigunguCode}`;
  const page = Math.max(1, Number(sp.page ?? '1'));
  const filter = {
    sigunguCode,
    type: (sp.type ?? 'all') as ChildcareTypeSlug,
    q: sp.q,
    includeInactive: sp.inactive,
  };
  const [{ rows, total, totalPages, perPage }, typeCounts] = await Promise.all([
    getChildcareList(filter, page),
    getChildcareTypeCounts(sigunguCode),
  ]);

  return (
    <FacilityListLayout
      header={
        <PageHeader
          breadcrumb={<ListBreadcrumb items={[{ label: '홈', href: '/' }, { label: '어린이집찾기', href: '/childcare' }, { label: region.fullName }]} />}
          eyebrow={`생활편의 · 학교찾기 · ${region.fullName}`}
          title={`${region.sigungu} 어린이집`}
          description={<>전체 <span className="tabular-nums">{typeCounts.total.toLocaleString('ko-KR')}</span>개 · <Link href="/childcare" className="font-semibold text-brand">전국에서 검색 →</Link></>}
        />
      }
      mobileFilter={<Suspense><ChildcareMobileFilterSheet basePath={basePath} /></Suspense>}
      filterPanel={<Suspense fallback={<div className="h-80 animate-pulse rounded-card bg-fill" />}><ChildcareFilterPanel basePath={basePath} /></Suspense>}
      countLabel={<><span className="tabular-nums">{total.toLocaleString('ko-KR')}</span>개 어린이집</>}
      isEmpty={rows.length === 0}
      emptyText="조건에 맞는 어린이집이 없습니다."
      pagination={totalPages > 1 ? <Suspense><ChildcarePagination basePath={basePath} current={page} totalPages={totalPages} totalItems={total} perPage={perPage} /></Suspense> : null}
      source={<SourceCaption ids={['childcare']} className="px-4 md:px-0" />}
    >
      {rows.map((c) => <ChildcareCard key={String(c.id)} item={c} />)}
    </FacilityListLayout>
  );
}
