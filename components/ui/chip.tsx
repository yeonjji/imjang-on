import { cn } from '@/lib/cn';
import { forwardRef, type ButtonHTMLAttributes } from 'react';

export interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
}

export const Chip = forwardRef<HTMLButtonElement, ChipProps>(
  ({ className, active = false, ...props }, ref) => (
    <button
      ref={ref}
      type="button"
      aria-pressed={active}
      className={cn(
        'rounded-chip px-3 py-1.5 text-sm font-semibold transition',
        active
          ? 'bg-brand-soft text-brand-strong shadow-[inset_0_0_0_1px_var(--color-brand-line)]'
          : 'bg-fill text-ink-sub hover:text-ink',
        className,
      )}
      {...props}
    />
  ),
);
Chip.displayName = 'Chip';
