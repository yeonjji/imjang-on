import { Block } from '@/components/ui/block';

export function ListSkeleton() {
  return (
    <Block className="border-y border-line bg-surface">
      {Array.from({ length: 5 }).map((_, i) => (
        <div
          key={i}
          className="animate-pulse border-b border-fill px-4 py-4 last:border-b-0 md:px-[22px]"
        >
          <div className="h-6 w-48 rounded-tag bg-fill" />
          <div className="mt-1 h-4 w-64 max-w-full rounded-tag bg-fill" />
          <div className="mt-2 grid grid-cols-3 gap-1">
            <div className="h-10 rounded-tag bg-fill" />
            <div className="h-10 rounded-tag bg-fill" />
            <div className="h-10 rounded-tag bg-fill" />
          </div>
        </div>
      ))}
    </Block>
  );
}
