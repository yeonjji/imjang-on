import { notFound, redirect } from 'next/navigation';
import { Suspense } from 'react';
import { getSidoList, getSigunguByCode, sidoFromPrefix } from '@/lib/region';
import { getCategoryDef, toAmenityCategoryView, amenityListPath, AMENITY_SLUGS, AMENITY_SOURCE } from '@/lib/amenity/category';
import { getAmenityList, normalizePage } from '@/lib/amenity/list';
import { AmenityFilterPanel } from './_components/amenity-filter-panel';
import { AmenityMobileFilterSheet } from './_components/amenity-mobile-filter-sheet';
import { AmenityCard } from './_components/amenity-card';
import { AmenityPagination } from './_components/amenity-pagination';
import { SiblingTabs } from '../../_components/sibling-tabs';
import { SourceCaption } from '@/components/ui/source-caption';
import { FacilityListLayout, ListBreadcrumb } from '@/app/(public)/_components/facility-list-layout';
import { PageHeader } from '@/components/ui/page-header';
import type { Metadata } from 'next';

export const revalidate = 21_600;

interface Params {
  params: Promise<{ category: string }>;
  searchParams: Promise<Record<string, string>>;
}

export async function generateStaticParams() {
  return AMENITY_SLUGS.map((category) => ({ category }));
}

export async function generateMetadata({ params, searchParams }: Params): Promise<Metadata> {
  const { category } = await params;
  const sp = await searchParams;
  const def = getCategoryDef(category);
  if (!def) return {};
  const region = sp.region ? await getSigunguByCode(sp.region).catch(() => null) : null;
  const scope = region?.fullName ?? sp.sido ?? '전국';
  return {
    title: `${scope} ${def.label}`,
    description: `${scope}에 등록된 ${def.label} 현황을 지역별 분포와 함께 정리했습니다. 주변 아파트 실거래가도 함께 확인하세요.`,
    // 지역·페이지 파라미터 조합은 템플릿이 같은 근접중복이라 정본 하나로 접는다
    // (시군구 250 × 카테고리 4 ≈ 1,000개 → 4개). 제목·설명은 스코프별로 유지한다.
    alternates: { canonical: amenityListPath(def) },
  };
}

export default async function AmenityListPage({ params, searchParams }: Params) {
  const { category } = await params;
  const sp = await searchParams;
  const def = getCategoryDef(category);
  if (!def) notFound();

  if (def.requiresSidoScope !== false && !sp.sido && !sp.region) {
    // 한글 sido는 location 헤더 인코딩 필수 (Node http 모듈이 non-ASCII 거부)
    redirect(amenityListPath(def));
  }

  const effectiveSido = sp.sido ?? (sp.region ? sidoFromPrefix(sp.region.slice(0, 2)) : undefined);

  const page = normalizePage(sp.page);
  const subKey = def.subFilters?.paramKey ?? 'sub';
  const basePath = `/amenity/${def.slug}`;

  const [{ rows, total, totalPages, perPage }, sidoList] = await Promise.all([
    getAmenityList(def.slug, {
      sigunguCode: sp.region,
      sido: effectiveSido,
      q: sp.q,
      sub: sp[subKey],
      // 빌드 프리렌더 시 DB 블립에도 배포 통과; ISR이 다음 사이클에 채움
    }, page).catch(() => ({ rows: [], total: 0, page, perPage: 20, totalPages: 0 })),
    getSidoList().catch(() => []),
  ]);

  const defView = toAmenityCategoryView(def);

  return (
    <FacilityListLayout
      header={
        <PageHeader
          breadcrumb={<ListBreadcrumb items={[{ label: '홈', href: '/' }, { label: '상권·편의', href: '/amenity/convenience' }, { label: def.breadcrumbLabel }]} />}
          eyebrow={`상권·편의 · ${def.breadcrumbLabel}`}
          title={def.label}
          description={<>{def.label} <b className="font-bold text-ink tabular-nums">{total.toLocaleString('ko-KR')}</b>곳의 위치를 지역별로 찾고, 주변 아파트 실거래가까지 함께 확인하세요.</>}
          tabs={<SiblingTabs currentHref={`/amenity/${category}`} />}
        />
      }
      mobileFilter={<Suspense><AmenityMobileFilterSheet def={defView} basePath={basePath} sidoList={sidoList} /></Suspense>}
      filterPanel={<Suspense fallback={<div className="h-80 animate-pulse rounded-card bg-fill" />}><AmenityFilterPanel def={defView} basePath={basePath} sidoList={sidoList} /></Suspense>}
      countLabel={<><span className="tabular-nums">{total.toLocaleString('ko-KR')}</span>개 {def.label}</>}
      isEmpty={rows.length === 0}
      emptyText={<>조건에 맞는 {def.label}이 없습니다.</>}
      pagination={totalPages > 1 ? <Suspense><AmenityPagination basePath={basePath} current={page} totalPages={totalPages} totalItems={total} perPage={perPage} /></Suspense> : null}
      source={<SourceCaption ids={[AMENITY_SOURCE[def.slug]]} className="px-4 md:px-0" />}
    >
      {rows.map((it) => <AmenityCard key={String(it.id)} item={it} def={def} />)}
    </FacilityListLayout>
  );
}
