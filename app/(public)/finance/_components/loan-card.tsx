import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { targetLabels } from '@/lib/loan/categories';
import { usageTagTone } from '@/lib/loan/usage-tone';
import { formatLoanRate } from '@/lib/loan/rate';
import type { LoanSummary } from '@/lib/loan/list';

export function LoanCard({ item }: { item: LoanSummary }) {
  const targets = targetLabels(item.targetTags);
  const regions = item.regionTags.filter((r) => r !== '전국');
  const hasSub = targets.length > 0 || regions.length > 0;
  return (
    <Link href={`/finance/${item.seq}`} className="block border-t border-fill first:border-t-0 hover:bg-fill-subtle">
      <article className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 py-4 md:gap-5 md:px-6 md:py-[18px]">
        <div className="min-w-0">
          <h3 className="break-keep break-words text-base font-bold text-ink md:text-[17px]">{item.finprdnm}</h3>
          <p className="mt-0.5 break-words text-[13px] font-medium text-muted">
            {item.ofrinstnm ?? '—'}
            {item.instCtg ? ` · ${item.instCtg}` : ''}
            {item.irt ? ` · 금리 ${formatLoanRate(item.irt)}` : ''}
          </p>
          {hasSub && (
            <p className="mt-0.5 text-sm text-ink-sub">
              {targets.length > 0 && (
                <>
                  <span className="font-semibold">대상</span> {targets.slice(0, 2).join('·')}
                  {targets.length > 2 ? ' 외' : ''}
                </>
              )}
              {targets.length > 0 && regions.length > 0 ? ' · ' : ''}
              {regions.length > 0
                ? `${regions.slice(0, 2).join('·')}${regions.length > 2 ? ' 외' : ''}`
                : ''}
            </p>
          )}
          {item.operPeriod && (
            <p className="text-sm text-ink-sub">
              <span className="font-semibold">운영기간</span> · {item.operPeriod}
            </p>
          )}
          {item.usageTags.length > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {item.usageTags.map((t) => (
                <Badge key={t} tone={usageTagTone(t)}>
                  {t}
                </Badge>
              ))}
            </div>
          )}
        </div>
        {item.lnlmt != null && (
          <p className="text-right">
            <span className="block text-[13px] font-medium text-muted">한도</span>
            <b className="whitespace-nowrap text-base font-bold tabular-nums text-ink md:text-lg">
              {item.lnlmt.toLocaleString()}만원
            </b>
          </p>
        )}
      </article>
    </Link>
  );
}
