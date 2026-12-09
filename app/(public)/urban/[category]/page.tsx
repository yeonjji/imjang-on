import { notFound, redirect } from 'next/navigation';
import { Suspense } from 'react';
import type { Metadata } from 'next';
import { getSidoList, getSigunguByCode, sidoFromPrefix } from '@/lib/region';
import { getUrbanCategoryDef, toUrbanCategoryView, urbanListPath, URBAN_SLUGS, URBAN_SOURCE } from '@/lib/urban/category';
import { getUrbanList, normalizePage } from '@/lib/urban/list';
import { UrbanFilterPanel } from './_components/urban-filter-panel';
import { UrbanMobileFilterSheet } from './_components/urban-mobile-filter-sheet';
import { UrbanCard } from './_components/urban-card';
import { UrbanPagination } from './_components/urban-pagination';
import { SiblingTabs } from '../../_components/sibling-tabs';
import { CategoryFaq } from '../../_components/faq';
import { SourceCaption } from '@/components/ui/source-caption';
import { FacilityListLayout, ListBreadcrumb } from '@/app/(public)/_components/facility-list-layout';
import { PageHeader } from '@/components/ui/page-header';

export const revalidate = 21_600;

interface Params {
  params: Promise<{ category: string }>;
  searchParams: Promise<Record<string, string>>;
}

export async function generateStaticParams() {
  return URBAN_SLUGS.map((category) => ({ category }));
}

export async function generateMetadata({ params, searchParams }: Params): Promise<Metadata> {
  const { category } = await params;
  const sp = await searchParams;
  const def = getUrbanCategoryDef(category);
  if (!def) return {};
  const region = sp.region ? await getSigunguByCode(sp.region).catch(() => null) : null;
  const scope = region?.fullName ?? sp.sido ?? '전국';
  return {
    title: `${scope} ${def.label}`,
    description: `${scope}에 등록된 ${def.label} 현황을 지역별 분포와 함께 정리했습니다. 주변 아파트 실거래가도 함께 확인하세요.`,
    // amenity와 동일 — 지역 파라미터 조합을 정본 하나로 접는다.
    alternates: { canonical: urbanListPath(def) },
  };
}

export default async function UrbanListPage({ params, searchParams }: Params) {
  const { category } = await params;
  const sp = await searchParams;
  const def = getUrbanCategoryDef(category);
  if (!def) notFound();

  if (def.requiresSidoScope !== false && !sp.sido && !sp.region) {
    redirect(urbanListPath(def));
  }

  const effectiveSido = sp.sido ?? (sp.region ? sidoFromPrefix(sp.region.slice(0, 2)) : undefined);

  const page = normalizePage(sp.page);
  const subKey = def.subFilters?.paramKey ?? 'sub';
  const basePath = `/urban/${def.slug}`;

  const [{ rows, total, totalPages, perPage }, sidoList] = await Promise.all([
    getUrbanList(def.slug, {
      sigunguCode: sp.region,
      sido: effectiveSido,
      q: sp.q,
      sub: sp[subKey],
      charge: sp.charge,
      type: sp.type,
      pwd: sp.pwd,
      open24: sp.open24,
      // 빌드 프리렌더 시 DB 블립에도 배포 통과; ISR이 다음 사이클에 채움
    }, page).catch(() => ({ rows: [], total: 0, page, perPage: 20, totalPages: 0 })),
    getSidoList().catch(() => []),
  ]);

  const defView = toUrbanCategoryView(def);

  return (
    <FacilityListLayout
      header={
        <PageHeader
          breadcrumb={<ListBreadcrumb items={[{ label: '홈', href: '/' }, { label: '도시인프라', href: '/urban/parking' }, { label: def.breadcrumbLabel }]} />}
          eyebrow={`도시인프라 · ${def.breadcrumbLabel}`}
          title={def.label}
          description={<>{def.label} <b className="font-bold text-ink tabular-nums">{total.toLocaleString('ko-KR')}</b>곳의 위치를 지역별로 찾고, 주변 아파트 실거래가까지 함께 확인하세요.</>}
          tabs={<SiblingTabs currentHref={`/urban/${category}`} />}
        />
      }
      mobileFilter={<Suspense><UrbanMobileFilterSheet def={defView} basePath={basePath} sidoList={sidoList} /></Suspense>}
      filterPanel={<Suspense fallback={<div className="h-80 animate-pulse rounded-card bg-fill" />}><UrbanFilterPanel def={defView} basePath={basePath} sidoList={sidoList} /></Suspense>}
      countLabel={<><span className="tabular-nums">{total.toLocaleString('ko-KR')}</span>개 {def.label}</>}
      isEmpty={rows.length === 0}
      emptyText={<>조건에 맞는 {def.label}이 없습니다.</>}
      pagination={totalPages > 1 ? <Suspense><UrbanPagination basePath={basePath} current={page} totalPages={totalPages} totalItems={total} perPage={perPage} /></Suspense> : null}
      source={<SourceCaption ids={[URBAN_SOURCE[def.slug]]} className="px-4 md:px-0" />}
      faq={<CategoryFaq category={def.slug} variant="block" />}
    >
      {rows.map((it) => <UrbanCard key={String(it.id)} item={it} def={def} />)}
    </FacilityListLayout>
  );
}
