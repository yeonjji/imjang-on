import Link from 'next/link';
import { DetailSection } from '@/components/ui/detail-section';
import { Badge, type BadgeProps } from '@/components/ui/badge';
import { SourceCaption } from '@/components/ui/source-caption';
import {
  deriveStatus,
  ddayLabel,
  STATUS_LABEL,
  formatPriceRange,
  formatAreaRange,
  type DerivedStatus,
  type SubscriptionListItem,
} from '@/lib/subscription';
import { formatReceiptPeriodShort } from '@/lib/format';

// 홈 주간 보드(boardBadgeTone)와 같은 상태 톤. 이 목록에는 '접수시작' 배지가 없어 sub-start는 쓰지 않는다.
function statusTone(st: DerivedStatus): NonNullable<BadgeProps['tone']> {
  if (st.status === 'CLOSED') return 'sub-closed';
  if (st.status === 'UPCOMING') return 'sub-upcoming';
  if (st.dday === 0) return 'sub-today';
  if (st.dday === 1) return 'sub-d1';
  return 'sub-open';
}

interface NearbySubscriptionsProps {
  id?: string;
  items: SubscriptionListItem[];
  scopeLabel: string;
  sido: string;
}

export function NearbySubscriptions({ id, items, scopeLabel, sido }: NearbySubscriptionsProps) {
  if (items.length === 0) return null;

  return (
    <DetailSection id={id} titleId="subscriptions-nearby-h" title="이 지역 청약" caption={scopeLabel}>
      <ul>
        {items.map((item) => {
          const st = deriveStatus(item.receiptBegin, item.receiptEnd);
          const dday = ddayLabel(st);
          return (
            <li key={item.id} className="border-t border-fill first:border-t-0">
              <Link
                href={`/subscription/${item.id}`}
                className="flex flex-col gap-1 py-3 transition hover:opacity-80"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <Badge tone={statusTone(st)} className="whitespace-nowrap">
                    {STATUS_LABEL[st.status]}
                    {dday ? ` · ${dday}` : ''}
                  </Badge>
                  <span className="min-w-0 truncate font-bold text-ink">
                    {item.name}
                  </span>
                </div>
                <span className="text-[13px] text-muted tabular-nums">
                  {formatAreaRange(item.minArea, item.maxArea)} ·{' '}
                  {formatPriceRange(item.minPrice, item.maxPrice)} ·{' '}
                  {formatReceiptPeriodShort(item.receiptBegin, item.receiptEnd)}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <Link
        href={`/subscription?sido=${encodeURIComponent(sido)}`}
        className="mt-3 block text-right text-sm font-bold text-brand hover:underline"
      >
        {sido} 청약 더보기 →
      </Link>
      <SourceCaption ids={['applyhome', 'lh-presub']} />
    </DetailSection>
  );
}
