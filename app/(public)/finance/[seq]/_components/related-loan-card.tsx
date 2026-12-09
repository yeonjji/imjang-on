import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import type { RelatedLoan } from '@/lib/loan/related';
import { formatLoanRate } from '@/lib/loan/rate';

export function RelatedLoanCard({ item }: { item: RelatedLoan }) {
  return (
    <Link href={`/finance/${item.seq}`} className="block h-full">
      <article className="flex h-full flex-col gap-1 rounded-card border border-line bg-surface p-4 transition hover:border-brand">
        <h3 className="min-w-0 break-words text-[15px] font-bold text-ink md:text-base">{item.finprdnm}</h3>
        {item.lnlmt != null && (
          <span className="text-sm font-semibold tabular-nums text-ink">한도 {item.lnlmt.toLocaleString()}만원</span>
        )}
        <p className="text-[13px] text-muted">{item.summaryLine}</p>
        {item.irt && <p className="text-sm text-ink-sub">금리 {formatLoanRate(item.irt)}</p>}
        {item.reasons.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {item.reasons.map((r) => (
              <Badge key={r.label} tone="neutral">
                {r.label}
              </Badge>
            ))}
          </div>
        )}
      </article>
    </Link>
  );
}
