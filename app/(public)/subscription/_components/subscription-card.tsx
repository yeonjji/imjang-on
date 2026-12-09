import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { formatDate } from '@/lib/format';
import {
  categoryLabel,
  deriveStatus,
  ddayLabel,
  STATUS_LABEL,
  subscriptionStatusTone,
  formatPriceRange,
  formatAreaRange,
  type SubscriptionListItem,
} from '@/lib/subscription';
import { supplyAmountLabel } from '@/lib/subscription/rental';

export function SubscriptionCard({ item }: { item: SubscriptionListItem }) {
  const st = deriveStatus(item.receiptBegin, item.receiptEnd);
  const dday = ddayLabel(st);
  const period =
    item.receiptBegin || item.receiptEnd
      ? `${formatDate(item.receiptBegin)} ~ ${formatDate(item.receiptEnd)}`
      : '일정 미정';

  return (
    <Link
      href={`/subscription/${item.id}`}
      className="block border-b border-fill transition last:border-b-0 hover:bg-fill-subtle"
    >
      <article className="flex flex-col gap-1 px-4 py-4 md:px-[22px] xl:grid xl:grid-cols-[minmax(0,1fr)_auto] xl:items-center xl:gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone={subscriptionStatusTone(st)} className="whitespace-nowrap">
              {STATUS_LABEL[st.status]}
              {dday ? ` · ${dday}` : ''}
            </Badge>
            <Badge tone="neutral">{categoryLabel(item.category)}</Badge>
          </div>
          <h3 className="mt-1 min-w-0 break-words text-base font-bold text-ink md:text-[17px]">
            {item.name}
          </h3>
          <p className="text-[13px] font-medium text-muted">
            {item.regionName ?? '지역 미정'}
            {item.unitCount > 0 ? ` · 주택형 ${item.unitCount}개` : ''}
          </p>
        </div>

        <dl className="mt-1.5 grid grid-cols-3 gap-2 xl:mt-0 xl:grid-cols-[212px_130px_90px] xl:gap-4">
          <div className="min-w-0">
            <dt className="text-[13px] text-muted">접수기간</dt>
            <dd className="min-w-0 break-words text-sm font-bold text-ink tabular-nums xl:whitespace-nowrap">{period}</dd>
          </div>
          <div className="min-w-0 xl:text-right">
            <dt className="text-[13px] text-muted">{supplyAmountLabel(item.isRental)}</dt>
            <dd className="min-w-0 break-words text-sm font-bold text-ink tabular-nums">
              {formatPriceRange(item.minPrice, item.maxPrice)}
            </dd>
          </div>
          <div className="min-w-0 xl:text-right">
            <dt className="text-[13px] text-muted">{item.totalSupply != null ? '총 공급' : '전용면적'}</dt>
            <dd className="min-w-0 break-words text-sm font-bold text-ink tabular-nums">
              {item.totalSupply != null
                ? `${item.totalSupply.toLocaleString('ko-KR')}세대`
                : formatAreaRange(item.minArea, item.maxArea)}
            </dd>
          </div>
        </dl>
      </article>
    </Link>
  );
}
