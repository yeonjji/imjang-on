import Link from 'next/link';
import { DetailSection } from '@/components/ui/detail-section';
import { SourceCaption } from '@/components/ui/source-caption';
import { SubscriptionBoardItem } from '@/app/(public)/_components/subscription-board-item';
import { DiscoveryPropertyCard } from './discovery-property-card';
import { LifeGroupCards } from '@/app/(public)/_components/life-group-cards';
import type { LoanDiscovery } from '@/lib/loan/discovery';

export function LoanDiscoverySection({ discovery }: { discovery: LoanDiscovery }) {
  const { regionScope, properties, weeklySubscriptions } = discovery;
  const hasProperties = properties.length > 0;
  const hasSubs = weeklySubscriptions.length > 0;

  const moreHref = regionScope.sido ? `/list?sido=${encodeURIComponent(regionScope.sido)}` : '/list';

  return (
    <DetailSection titleId="loan-discovery-h" title="임장ON에서 더 살펴보기">
      {hasProperties && (
        <div>
          <div className="mb-2 flex items-center justify-between gap-3">
            <h3 className="text-[15px] font-bold text-ink">{regionScope.label} 실거래가</h3>
            <Link href={moreHref} className="shrink-0 text-sm font-bold text-brand">
              실거래가 더 보기 →
            </Link>
          </div>
          <div>
            {properties.map((p) => (
              <DiscoveryPropertyCard key={String(p.id)} property={p} />
            ))}
          </div>
        </div>
      )}

      {hasProperties && <div className="my-5 border-t border-fill" />}

      <div>
        <div className="mb-2 flex items-center justify-between gap-3">
          <h3 className="text-[15px] font-bold text-ink">이번 주 청약</h3>
          <Link href="/subscription" className="shrink-0 text-sm font-bold text-brand">
            전체 청약 →
          </Link>
        </div>
        {hasSubs ? (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {weeklySubscriptions.map((item) => (
              <SubscriptionBoardItem key={item.id} item={item} />
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted">이번 주 예정된 청약이 없습니다.</p>
        )}
      </div>

      <div className="my-5 border-t border-fill" />

      <div>
        <div className="mb-2 flex items-center justify-between gap-3">
          <h3 className="text-[15px] font-bold text-ink">생활편의 둘러보기</h3>
        </div>
        <LifeGroupCards />
      </div>

      <div className="mt-5">
        <SourceCaption ids={['molit-rtms', 'applyhome', 'lh-presub']} />
      </div>
    </DetailSection>
  );
}
