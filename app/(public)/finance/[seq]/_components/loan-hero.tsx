import { decodeEntities, type VisibleField } from '@/lib/loan/detail';
import { usageTagTone } from '@/lib/loan/usage-tone';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/ui/page-header';
import { KeyFigures } from '../../_components/detail-parts';
import type { LoanProduct } from '@prisma/client';

export function LoanHero({ product, headline }: { product: LoanProduct; headline: VisibleField[] }) {
  return (
    <PageHeader
      eyebrow="주거금융 · 대출상품"
      title={decodeEntities(product.finprdnm)}
      description={
        <>
          {product.ofrinstnm ? decodeEntities(product.ofrinstnm) : '—'}
          {product.instCtg ? ` · ${decodeEntities(product.instCtg)}` : ''}
          {product.usageTags.length > 0 && (
            <span className="ml-1.5 inline-flex flex-wrap gap-1 align-middle">
              {product.usageTags.map((t) => (
                <Badge key={t} tone={usageTagTone(t)}>{t}</Badge>
              ))}
            </span>
          )}
        </>
      }
      stats={headline.length > 0 ? <KeyFigures items={headline} /> : undefined}
    />
  );
}
