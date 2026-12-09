import type { Metadata } from 'next';
import { getLoanSummaries, collectFacets, getLoanDataAsOf } from '@/lib/loan/list';
import { formatAsOf } from '@/lib/format';
import { PageHeader } from '@/components/ui/page-header';
import { ListBreadcrumb } from '@/app/(public)/_components/facility-list-layout';
import { SourceCaption } from '@/components/ui/source-caption';
import { LoanExplorer } from './_components/loan-explorer';
import { FinanceTabs } from '../_components/finance-tabs';
import { CategoryFaq } from '../_components/faq';

export const metadata: Metadata = {
  title: '서민금융 대출상품 — 주거금융',
  description: '정부·정책·지자체·민간이 제공하는 서민금융 대출상품을 자금용도·대상·지역으로 비교해 보세요.',
  alternates: { canonical: '/finance' },
};

export const revalidate = 86_400;

export default async function FinancePage() {
  const [rows, dataAsOf] = await Promise.all([getLoanSummaries(), getLoanDataAsOf()]);
  const facets = collectFacets(rows);

  return (
    <>
      <PageHeader
        breadcrumb={<ListBreadcrumb items={[{ label: '홈', href: '/' }, { label: '대출상품' }]} />}
        eyebrow="주거금융"
        title="서민금융 대출상품"
        description={
          <>
            서민금융진흥원이 모은 정부·정책·지자체·민간 대출상품입니다. 자금용도·대상·지역으로 좁혀 보세요. 운영기간은 상품
            안내 기준이며, 실제 신청 가능 여부·잔여 한도는 취급기관에 확인하세요.
            {dataAsOf && (
              <span className="mt-1.5 block text-[13px] font-medium text-muted tabular-nums">
                데이터 기준일 {formatAsOf(dataAsOf)}
              </span>
            )}
          </>
        }
        tabs={<FinanceTabs currentHref="/finance" />}
      />
      <LoanExplorer rows={rows} facets={facets}>
        <div className="mt-4 px-4 md:mt-6 md:px-0">
          <SourceCaption ids={['kinfa-loan']} />
        </div>
        <CategoryFaq category="finance" variant="block" />
      </LoanExplorer>
    </>
  );
}
