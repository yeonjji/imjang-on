import type * as React from 'react';
import { cn } from '@/lib/cn';

export interface BlockProps extends React.HTMLAttributes<HTMLElement> {
  as?: 'div' | 'section';
  standalone?: boolean;
  tone?: 'surface' | 'subtle';
}

export function Block({ as, standalone = false, tone = 'surface', className, ...rest }: BlockProps) {
  const Tag = as ?? 'div';
  return (
    <Tag
      className={cn(
        'md:rounded-section md:border md:border-line',
        tone === 'surface' ? 'md:bg-surface' : 'bg-fill-subtle',
        standalone && 'mt-2.5 border-y border-line px-4 py-5 md:mt-12',
        standalone && tone === 'surface' && 'bg-surface',
        className,
      )}
      {...rest}
    />
  );
}

export const rowClass = 'flex items-center justify-between gap-2.5 border-t border-fill py-3 first:border-t-0';

export function Row({ className, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn(rowClass, className)} {...rest} />;
}
