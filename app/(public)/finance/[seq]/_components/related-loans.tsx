import { Section } from '@/components/ui/section';
import { SourceCaption } from '@/components/ui/source-caption';
import type { RelatedLoan } from '@/lib/loan/related';
import { RelatedLoanCard } from './related-loan-card';

export function RelatedLoans({ items }: { items: RelatedLoan[] }) {
  if (items.length === 0) return null;
  return (
    <Section
      titleId="related-loans-h"
      title="함께 비교할 만한 상품"
      caption="추천 순서는 임장ON이 공개 태그(목적·대상·지역)로 산정했습니다."
      className="md:mt-9"
    >
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {items.map((item) => (
          <RelatedLoanCard key={item.seq} item={item} />
        ))}
      </div>
      <div className="mt-3">
        <SourceCaption ids={['kinfa-loan']} />
      </div>
    </Section>
  );
}
