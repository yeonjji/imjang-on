import type * as React from 'react';
import { cn } from '@/lib/cn';

export interface SegmentedOption<K extends string> {
  key: K;
  label: React.ReactNode;
}

export interface SegmentedControlProps<K extends string> {
  options: ReadonlyArray<SegmentedOption<K>>;
  value: K;
  onChange: (key: K) => void;
  ariaLabel: string;
  disabled?: boolean;
  className?: string;
}

export function SegmentedControl<K extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  disabled,
  className,
}: SegmentedControlProps<K>) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={cn('flex w-full rounded-field bg-fill p-[3px] md:inline-flex md:w-auto', className)}
    >
      {options.map((o) => (
        <button
          key={o.key}
          type="button"
          aria-pressed={o.key === value}
          disabled={disabled}
          onClick={() => onChange(o.key)}
          className={cn(
            'flex-1 whitespace-nowrap rounded-chip px-3.5 py-[7px] text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand disabled:cursor-not-allowed md:flex-none md:py-[5px]',
            o.key === value
              ? 'bg-surface text-ink shadow-[0_1px_0_var(--color-line)]'
              : 'text-ink-sub hover:text-ink',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
