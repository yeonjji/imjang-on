import type { Metadata } from 'next';
import { getJeonseProducts, getRegionLimits, getJeonseDataAsOf } from '@/lib/jeonse/list';
import { formatAsOf } from '@/lib/jeonse/labels';
import { getSidoList, getSigunguList } from '@/lib/region';
import { PageHeader } from '@/components/ui/page-header';
import { ListBreadcrumb } from '@/app/(public)/_components/facility-list-layout';
import { SourceCaption } from '@/components/ui/source-caption';
import { JeonseFinder } from './_components/jeonse-finder';
import { FinanceTabs } from '../_components/finance-tabs';
import { CategoryFaq } from '../_components/faq';

export const metadata: Metadata = {
  title: '맞춤 전세보증 찾기 — 주거금융',
  description:
    '지역과 전세보증금 등 내 조건으로 한국주택금융공사(HF) 전세자금보증 상품을 찾아보세요. 신청 대상·예상 보증료율·한도 상한을 한눈에 비교합니다.',
  alternates: { canonical: '/jeonse-guarantee' },
};

export const revalidate = 86_400;

export default async function JeonseGuaranteePage() {
  const [products, regions, sidoList, sigungus, dataAsOf] = await Promise.all([
    getJeonseProducts(),
    getRegionLimits(),
    getSidoList(),
    getSigunguList(),
    getJeonseDataAsOf(),
  ]);

  return (
    <>
      <PageHeader
        breadcrumb={<ListBreadcrumb items={[{ label: '홈', href: '/' }, { label: '맞춤 전세보증 찾기' }]} />}
        eyebrow="주거금융"
        title="맞춤 전세보증 찾기"
        description={
          <>
            지역과 전세보증금 등 내 조건을 입력하면, 한국주택금융공사(HF) 전세자금보증 상품 중 신청 가능한 상품을 찾아드립니다.
            한도는 상품 기준 상한이며, 정확한 금액은 소득·부채 등에 따라 달라집니다.
            <span className="mt-1.5 block text-[13px] font-medium text-muted">
              {dataAsOf && <>데이터 기준일 {formatAsOf(dataAsOf)} · </>}상품 운영 여부와 세부 조건은 변경될 수 있어{' '}
              <strong className="font-semibold">실제와 다를 수 있습니다</strong>. 신청 전 한국주택금융공사(HF)에서 확인하세요.
            </span>
          </>
        }
        tabs={<FinanceTabs currentHref="/jeonse-guarantee" />}
      />
      <JeonseFinder products={products} regions={regions} sidoList={sidoList} sigungus={sigungus}>
        <div className="mt-4 px-4 md:mt-6 md:px-0">
          <SourceCaption ids={['hf-jeonse-guarantee']} />
        </div>
        <CategoryFaq category="jeonse-guarantee" variant="block" />
      </JeonseFinder>
    </>
  );
}
