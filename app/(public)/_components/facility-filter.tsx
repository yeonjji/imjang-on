import { SlidersHorizontal } from 'lucide-react';

export const FILTER_FIELD_CLASS =
  'h-11 w-full rounded-field border border-line bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-soft md:h-[42px]';
export const FILTER_GROUP_CLASS = 'border-t border-fill py-3 first:border-t-0 md:py-4';
export const FILTER_TITLE_CLASS = 'text-sm font-bold text-ink';
export const MOBILE_FILTER_BAR_CLASS =
  'flex items-center gap-1.5 border-b border-line bg-surface px-4 py-2.5 md:hidden';

export function MobileFilterButton({
  activeCount,
  onClick,
}: {
  activeCount: number;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-1 rounded-chip border border-line bg-surface px-3 py-2 text-sm font-semibold text-ink"
    >
      <SlidersHorizontal size={14} aria-hidden />
      필터
      {activeCount > 0 && (
        <span className="rounded-tag bg-brand-soft px-1.5 py-0.5 text-xs font-bold leading-none text-brand-strong tabular-nums">
          {activeCount}
        </span>
      )}
    </button>
  );
}
