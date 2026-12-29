import Link from 'next/link';
import type { InfraItem } from '@/lib/amenity/infra';

export function InfraRow({ item: it }: { item: InfraItem }) {
  const inner = (
    <>
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-ink">{it.name}</p>
        {it.sub && <p className="truncate text-xs text-[var(--color-muted)]">{it.sub}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <span className="rounded-tag bg-brand-soft px-2 py-0.5 text-xs font-bold text-brand">
          {it.distanceMeters}m
        </span>
        {it.href && <span aria-hidden className="text-[var(--color-muted)]">›</span>}
      </div>
    </>
  );
  return (
    <li className="border-b border-[var(--color-line)] last:border-0">
      {it.href ? (
        <Link prefetch={false}
          href={it.href}
          className="-mx-1.5 flex items-center justify-between gap-2.5 rounded-lg px-1.5 py-2 transition-colors hover:bg-brand-soft"
        >
          {inner}
        </Link>
      ) : (
        <div className="flex items-center justify-between gap-2.5 py-2">{inner}</div>
      )}
    </li>
  );
}
