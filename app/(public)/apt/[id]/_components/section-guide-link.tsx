import Link from 'next/link';
import { cn } from '@/lib/cn';

/** 섹션 바로 아래 한 줄 '관련 분석' 링크. 항목이 없으면 그리지 않는다. */
export function SectionGuideLink({ items, className }: { items?: { slug: string; title: string }[]; className?: string }) {
  if (!items?.length) return null;
  return (
    <div className={cn('mt-2 flex flex-col gap-1 px-4 md:px-1', className)}>
      {items.map((g) => (
        <Link
          key={g.slug}
          href={`/guide/${g.slug}`}
          className="text-sm font-bold text-brand hover:underline"
        >
          관련 분석 · {g.title} →
        </Link>
      ))}
    </div>
  );
}
