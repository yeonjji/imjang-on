import type * as React from 'react';
import { cn } from '@/lib/cn';

export interface SectionProps {
  titleId: string;
  title: React.ReactNode;
  caption?: React.ReactNode;
  action?: React.ReactNode;
  id?: string;
  className?: string;
  ref?: React.Ref<HTMLElement>;
  actionClassName?: string;
  children: React.ReactNode;
}

export function Section({ titleId, title, caption, action, id, className, ref, actionClassName, children }: SectionProps) {
  return (
    <section
      ref={ref}
      id={id}
      aria-labelledby={titleId}
      className={cn(
        'scroll-mt-24 mt-2.5 border-y border-line bg-surface px-4 py-5 md:mt-12 md:border-0 md:bg-transparent md:p-0',
        className,
      )}
    >
      <div className="mb-3 flex flex-wrap items-baseline gap-x-2.5 gap-y-1 md:mb-3.5">
        <h2 id={titleId} className="text-[19px] font-bold tracking-[-0.01em] text-ink md:text-xl">
          {title}
        </h2>
        {caption ? <p className="text-sm text-muted">{caption}</p> : null}
        {action ? <div className={cn('ml-auto flex items-center gap-1.5', actionClassName)}>{action}</div> : null}
      </div>
      {children}
    </section>
  );
}
