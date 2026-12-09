import type * as React from 'react';

export function KeyFigures({ items }: { items: { label: string; value: string }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-2.5 gap-y-3.5 md:flex md:gap-0">
      {items.map((it) => (
        <div key={it.label} className="min-w-0 md:flex-1 md:border-l md:border-fill md:pl-5 md:first:border-l-0 md:first:pl-0">
          <dt className="text-[13px] font-medium text-muted">{it.label}</dt>
          <dd className="break-keep break-words text-xl font-extrabold leading-tight tracking-[-0.02em] text-ink tabular-nums md:text-2xl">{it.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function KeyValueList({ items }: { items: { label: React.ReactNode; value: React.ReactNode }[] }) {
  return (
    <dl>
      {items.map((it, i) => (
        <div key={i} className="border-t border-fill py-3 first:border-t-0 md:grid md:grid-cols-[180px_minmax(0,1fr)] md:gap-4">
          <dt className="text-[13px] font-medium text-muted md:text-sm">{it.label}</dt>
          <dd className="mt-0.5 min-w-0 break-words text-sm text-ink md:mt-0 md:text-[15px]">{it.value}</dd>
        </div>
      ))}
    </dl>
  );
}
