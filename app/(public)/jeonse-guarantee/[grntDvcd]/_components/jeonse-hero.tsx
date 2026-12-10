import type { JeonseGuaranteeProduct } from '@prisma/client';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/ui/page-header';
import { ListBreadcrumb } from '@/app/(public)/_components/facility-list-layout';
import { KeyFigures } from '@/app/(public)/finance/_components/detail-parts';
import { formatWon, prodKindLabel, reqTargetLabel } from '@/lib/jeonse/labels';

export function JeonseHero({ product }: { product: JeonseGuaranteeProduct }) {
  const kind = prodKindLabel(product.rcmdGrntProdDvcd);
  const target = reqTargetLabel(product.grntReqTrgtDvcd);
  const showTarget = target && target !== '전체';

  return (
    <PageHeader
      breadcrumb={
        <ListBreadcrumb
          items={[
            { label: '홈', href: '/' },
            { label: '맞춤 전세보증 찾기', href: '/jeonse-guarantee' },
            { label: product.rcmdProdNm },
          ]}
        />
      }
      title={product.rcmdProdNm}
      description={
        kind || showTarget ? (
          <span className="inline-flex flex-wrap items-center gap-1.5 align-middle">
            {kind && <Badge tone="neutral">{kind}</Badge>}
            {showTarget && <Badge tone="neutral">{target}</Badge>}
          </span>
        ) : undefined
      }
      stats={
        <KeyFigures
          items={[
            { label: '상품 최대한도', value: product.maxLoanLmtAmt != null ? formatWon(product.maxLoanLmtAmt) : '—' },
            {
              label: '임차보증금 대비 한도비율',
              value: product.rentGrntMaxLoanLmtRate != null ? `${product.rentGrntMaxLoanLmtRate}%` : '—',
            },
            { label: '예상 보증료율', value: product.exptGrfeRateCont ?? '—' },
          ]}
        />
      }
    />
  );
}
