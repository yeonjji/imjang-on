import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Suspense } from 'react';
import { prisma } from '@/lib/db';
import { getSigunguByCode } from '@/lib/region';
import { getSchoolList, getSchoolKindCounts, type SchoolKindSlug, type FoundSlug, type CoeduSlug } from '@/lib/school';
import { SchoolFilterPanel } from '../_components/school-filter-panel';
import { SchoolMobileFilterSheet } from '../_components/school-mobile-filter-sheet';
import { SchoolCard } from '../_components/school-card';
import { SchoolPagination } from '../_components/school-pagination';
import { SourceCaption } from '@/components/ui/source-caption';
import { FacilityListLayout, ListBreadcrumb } from '@/app/(public)/_components/facility-list-layout';
import { PageHeader } from '@/components/ui/page-header';
import type { Metadata } from 'next';

export const revalidate = 21_600;

interface Params { params: Promise<{ sigunguCode: string }>; searchParams: Promise<Record<string, string>>; }

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { sigunguCode } = await params;
  const r = await getSigunguByCode(sigunguCode).catch(() => null);
  if (!r) return {};
  return {
    title: `${r.fullName} 학교 — 초·중·고·특수`,
    description: `${r.fullName}의 학교 목록과 위치, 주변 아파트 실거래가.`,
    alternates: { canonical: `/school/${sigunguCode}` },
  };
}

export default async function SchoolSigunguListPage({ params, searchParams }: Params) {
  const { sigunguCode } = await params;
  const sp = await searchParams;
  const [region, anySchool] = await Promise.all([
    getSigunguByCode(sigunguCode),
    prisma.school.findFirst({ where: { sigunguCode }, select: { region: true } }),
  ]);
  if (!region && !anySchool) notFound();
  // Region 매핑 없으면 School.region(sido)으로 fallback.
  const regionDisplay = region ?? {
    fullName: anySchool?.region ? `${anySchool.region} (${sigunguCode})` : sigunguCode,
    sigungu: sigunguCode,
    sigunguCode,
  };

  const basePath = `/school/${sigunguCode}`;
  const page = Math.max(1, Number(sp.page ?? '1'));
  const filter = {
    sigunguCode,
    kind: (sp.kind ?? 'all') as SchoolKindSlug,
    found: (sp.found ?? 'all') as FoundSlug,
    coedu: (sp.coedu ?? 'all') as CoeduSlug,
    q: sp.q,
  };

  const [{ rows, total, totalPages, perPage }, kindCounts] = await Promise.all([
    getSchoolList(filter, page),
    getSchoolKindCounts(sigunguCode),
  ]);

  return (
    <FacilityListLayout
      header={
        <PageHeader
          breadcrumb={<ListBreadcrumb items={[{ label: '홈', href: '/' }, { label: '학교찾기', href: '/school' }, { label: regionDisplay.fullName }]} />}
          eyebrow={`생활편의 · 학교찾기 · ${regionDisplay.fullName}`}
          title={`${regionDisplay.sigungu} 학교`}
          description={<>전체 <span className="tabular-nums">{kindCounts.total.toLocaleString('ko-KR')}</span>개 · <Link href="/school" className="font-semibold text-brand">전국에서 검색 →</Link></>}
        />
      }
      mobileFilter={<Suspense><SchoolMobileFilterSheet basePath={basePath} /></Suspense>}
      filterPanel={<Suspense fallback={<div className="h-80 animate-pulse rounded-card bg-fill" />}><SchoolFilterPanel basePath={basePath} /></Suspense>}
      countLabel={<><span className="tabular-nums">{total.toLocaleString('ko-KR')}</span>개 학교</>}
      isEmpty={rows.length === 0}
      emptyText="조건에 맞는 학교이 없습니다."
      pagination={totalPages > 1 ? <Suspense><SchoolPagination basePath={basePath} current={page} totalPages={totalPages} totalItems={total} perPage={perPage} /></Suspense> : null}
      source={<SourceCaption ids={['neis']} className="px-4 md:px-0" />}
    >
      {rows.map((s) => <SchoolCard key={String(s.id)} school={s} />)}
    </FacilityListLayout>
  );
}
