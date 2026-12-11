import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/cn';
import { guideCategoryLabel } from '@/lib/guide/labels';
import type { GuideListItem } from '@/lib/guide/queries';

export function guideChipClass(active: boolean): string {
  return (
    'rounded-chip px-3 py-1.5 text-sm font-semibold transition ' +
    (active ? 'bg-brand-soft text-brand-strong shadow-[inset_0_0_0_1px_var(--color-brand-line)]' : 'bg-fill text-ink-sub hover:text-ink')
  );
}

export function GuideRow({ slug, title, summary, category }: Pick<GuideListItem, 'slug' | 'title' | 'summary' | 'category'>) {
  return (
    <li className="relative grid grid-cols-[minmax(0,1fr)_16px] items-center gap-4 border-t border-fill py-4 transition first:border-t-0 hover:bg-fill-subtle md:px-6 md:py-5">
      <div className="min-w-0">
        <Badge tone="brand">{guideCategoryLabel(category)}</Badge>
        <Link href={`/guide/${slug}`} className="mt-1.5 block break-words text-[17px] font-bold leading-snug text-ink after:absolute after:inset-0 hover:text-brand">
          {title}
        </Link>
        <p className="mt-1 line-clamp-2 break-words text-sm leading-relaxed text-ink-sub">{summary}</p>
      </div>
      <span aria-hidden className="text-[13px] text-muted">›</span>
    </li>
  );
}

function pageNums(current: number, total: number): number[] {
  const lo = Math.max(1, current - 2);
  const hi = Math.min(total, current + 2);
  return Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
}

export function GuidePageLinks({ page, totalPages, hrefFor }: { page: number; totalPages: number; hrefFor: (p: number) => string }) {
  if (totalPages <= 1) return null;
  return (
    <nav aria-label="페이지" className="mt-6 flex flex-wrap justify-center gap-1.5 md:mt-8">
      {pageNums(page, totalPages).map((p) => (
        <Link
          key={p}
          href={hrefFor(p)}
          aria-current={p === page ? 'page' : undefined}
          className={cn(guideChipClass(p === page), 'min-w-9 text-center tabular-nums')}
        >
          {p}
        </Link>
      ))}
    </nav>
  );
}
