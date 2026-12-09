import type * as React from 'react';
import { cn } from '@/lib/cn';

export interface PageHeaderProps {
  breadcrumb?: React.ReactNode;
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  stats?: React.ReactNode;
  className?: string;
}

export function PageHeader({ breadcrumb, eyebrow, title, description, stats, className }: PageHeaderProps) {
  return (
    <div className={cn('border-b border-line bg-surface', className)}>
      <div className="mx-auto max-w-[1180px] px-4 pb-5 pt-1.5 md:px-6 md:pb-7 md:pt-6">
        {breadcrumb}
        {eyebrow ? <p className="mt-2 text-[13px] font-bold text-brand first:mt-0">{eyebrow}</p> : null}
        <h1 className="mt-0.5 text-[25px] font-extrabold leading-tight tracking-[-0.03em] text-ink md:text-[32px] break-keep break-words">
          {title}
        </h1>
        {description ? <p className="mt-1 text-sm text-ink-sub md:text-[15px]">{description}</p> : null}
        {stats ? <div className="mt-4 border-t border-fill pt-4 md:mt-[22px] md:pt-[18px]">{stats}</div> : null}
      </div>
    </div>
  );
}
