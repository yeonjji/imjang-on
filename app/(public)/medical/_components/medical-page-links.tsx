import Link from 'next/link';
import { cn } from '@/lib/cn';

function pageNums(current: number, total: number): number[] {
  const lo = Math.max(1, current - 2);
  const hi = Math.min(total, current + 2);
  return Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
}

export function MedicalPageLinks({
  basePath,
  current,
  totalPages,
  query,
}: {
  basePath: '/medical/hospital' | '/medical/pharmacy';
  current: number;
  totalPages: number;
  query: Record<string, string | undefined>;
}) {
  if (totalPages <= 1) return null;
  return (
    <nav aria-label="페이지네이션" className="flex flex-wrap justify-center gap-1">
      {pageNums(current, totalPages).map((p) => {
        const params = new URLSearchParams();
        for (const [k, v] of Object.entries(query)) if (v) params.set(k, v);
        params.set('page', String(p));
        const active = p === current;
        return (
          <Link
            key={p}
            href={`${basePath}?${params.toString()}`}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'inline-flex h-11 min-w-[44px] items-center justify-center rounded-chip px-2 text-sm font-bold tabular-nums',
              active
                ? 'bg-brand-soft text-brand-strong shadow-[inset_0_0_0_1px_var(--color-brand-line)]'
                : 'bg-fill text-ink-sub hover:text-ink',
            )}
          >
            {p}
          </Link>
        );
      })}
    </nav>
  );
}
