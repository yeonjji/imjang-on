import { Suspense } from 'react';
import { getSidoList } from '@/lib/region';
import { slugsToCategories, type SubscriptionStatus, type SubscriptionStatusTone } from '@/lib/subscription';
import { SubscriptionFilterPanel } from './_components/subscription-filter-panel';
import { SubscriptionMobileFilterSheet } from './_components/subscription-mobile-filter-sheet';
import { SubscriptionList } from './_components/subscription-list';
import { SourceCaption } from '@/components/ui/source-caption';
import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';
import { Badge } from '@/components/ui/badge';
import { ListBreadcrumb } from '../_components/facility-list-layout';
import { CategoryFaq } from '../_components/faq';

export const metadata: Metadata = {
  title: '청약·분양 정보',
  description: '아파트·오피스텔·공공임대·사전청약 분양 공고를 한 곳에서. 접수 일정·분양가·주변 시세까지.',
  alternates: { canonical: '/subscription' },
};

export const revalidate = 300;

interface SearchParams {
  category?: string;
  sido?: string;
  status?: string;
  sort?: string;
  page?: string;
}

const STATUS_MAP: Record<string, SubscriptionStatus> = {
  open: 'OPEN',
  upcoming: 'UPCOMING',
  closed: 'CLOSED',
};

const STATUS_LEGEND: { tone: SubscriptionStatusTone; label: string }[] = [
  { tone: 'sub-today', label: '오늘 마감' },
  { tone: 'sub-d1', label: 'D-1' },
  { tone: 'sub-open', label: '접수중 D-2 이상' },
  { tone: 'sub-upcoming', label: '예정' },
  { tone: 'sub-closed', label: '마감' },
];

export default async function SubscriptionPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const [sp, sidoList] = await Promise.all([
    searchParams,
    getSidoList(),
  ]);

  const categories = slugsToCategories((sp.category ?? '').split(',').filter(Boolean));
  const sido = sp.sido || undefined;
  const status = sp.status ? STATUS_MAP[sp.status] : undefined;
  const sort = (sp.sort === 'notice' ? 'notice' : 'recent') as 'recent' | 'notice';
  const page = Math.max(1, Number(sp.page ?? '1'));

  return (
    <>
      <PageHeader
        breadcrumb={<ListBreadcrumb items={[{ label: '홈', href: '/' }, { label: '청약 목록' }]} />}
        eyebrow="청약·분양 통합"
        title="청약 목록"
        description="아파트·오피스텔·공공/민간임대·사전청약 분양 공고를 접수 일정과 분양가로 한 번에 확인하세요."
      />

      <Suspense>
        <SubscriptionMobileFilterSheet sidoList={sidoList} />
      </Suspense>

      <div className="mx-auto max-w-[1180px] pb-16 md:flex md:items-start md:gap-5 md:px-6 md:pt-6">
        <aside className="sticky top-[88px] hidden w-[260px] shrink-0 md:block">
          <div className="max-h-[calc(100vh-104px)] overflow-y-auto rounded-section border border-line bg-surface px-5 pb-3.5 pt-1.5">
            <Suspense fallback={<div className="h-96 animate-pulse rounded-card bg-fill" />}>
              <SubscriptionFilterPanel sidoList={sidoList} showSort={false} />
            </Suspense>
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          <div className="mb-3 hidden flex-wrap items-center gap-1.5 md:flex">
            <span className="mr-1 text-[13px] font-medium text-muted">상태 색</span>
            {STATUS_LEGEND.map((l) => (
              <Badge key={l.tone} tone={l.tone}>
                {l.label}
              </Badge>
            ))}
          </div>
          <SubscriptionList
            categories={categories}
            sido={sido}
            status={status}
            sort={sort}
            page={page}
          />
          <SourceCaption ids={['applyhome', 'lh-presub']} className="px-4 md:px-0" />
          <CategoryFaq category="subscription" variant="block" />
        </main>
      </div>
    </>
  );
}
