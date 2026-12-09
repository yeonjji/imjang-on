import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/ui/page-header';
import { formatDate, formatReceiptPeriodShort } from '@/lib/format';
import {
  categoryLabel,
  deriveStatus,
  ddayLabel,
  formatPriceRange,
  STATUS_LABEL,
  subscriptionStatusTone,
  type SubscriptionDetail,
} from '@/lib/subscription';
import { aptNoticeBadges } from '@/lib/subscription/apt-detail';
import { isRentalNotice, supplyAmountLabel } from '@/lib/subscription/rental';

export function SubscriptionHero({ notice }: { notice: SubscriptionDetail }) {
  const st = deriveStatus(notice.receiptBegin, notice.receiptEnd);
  const dday = ddayLabel(st);
  const facts = aptNoticeBadges(notice.category, notice.rawJson);
  const amounts = notice.units.map((u) => u.topAmount).filter((a): a is number => a != null);
  const hasAmounts = amounts.length > 0;
  const boxes = [
    { label: '총 공급', value: notice.totalSupply ? `${notice.totalSupply.toLocaleString('ko-KR')}세대` : '-' },
    {
      label: supplyAmountLabel(isRentalNotice(notice.category, notice.rawJson)),
      value: formatPriceRange(
        hasAmounts ? Math.min(...amounts) : null,
        hasAmounts ? Math.max(...amounts) : null,
      ),
    },
    { label: '접수기간', value: formatReceiptPeriodShort(notice.receiptBegin, notice.receiptEnd) },
    { label: '당첨발표', value: formatDate(notice.winnerDate) },
  ];

  return (
    <PageHeader
      eyebrow={
        <span className="flex flex-wrap gap-1.5">
          <Badge tone={subscriptionStatusTone(st)} className="whitespace-nowrap">
            {STATUS_LABEL[st.status]}
            {dday ? ` · ${dday}` : ''}
          </Badge>
          <Badge tone="neutral" className="whitespace-nowrap">
            {categoryLabel(notice.category)}
          </Badge>
        </span>
      }
      title={notice.name}
      description={`${notice.regionName ?? '지역 미정'}${notice.developer ? ` · 시행 ${notice.developer}` : ''}`}
      actions={
        facts.length > 0 ? (
          <>
            {facts.map((f) => (
              <Badge key={f} tone="neutral" className="whitespace-nowrap">
                {f}
              </Badge>
            ))}
            <span className="self-center text-[13px] text-muted">청약홈 공고 기준</span>
          </>
        ) : undefined
      }
      stats={
        <dl className="grid grid-cols-2 gap-x-2.5 gap-y-3.5 md:flex md:gap-0">
          {boxes.map((box) => (
            <div
              key={box.label}
              className="min-w-0 md:flex-1 md:border-l md:border-fill md:pl-[22px] md:first:border-l-0 md:first:pl-0"
            >
              <dt className="text-[13px] font-medium text-muted">{box.label}</dt>
              <dd className="break-words text-[20px] font-extrabold leading-tight tracking-[-0.02em] text-ink tabular-nums md:text-2xl">
                {box.value}
              </dd>
            </div>
          ))}
        </dl>
      }
    />
  );
}
