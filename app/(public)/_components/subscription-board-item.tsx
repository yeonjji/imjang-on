import Link from 'next/link';
import { Badge, type BadgeProps } from '@/components/ui/badge';
import { cn } from '@/lib/cn';
import type { WeeklyBoardItem } from '@/lib/subscription';

// 청약 상태 톤(스펙 §2.1). 데이터 계층의 BoardTone은 그대로 두고 표현만 매핑한다.
export function boardBadgeTone(item: Pick<WeeklyBoardItem, 'tone' | 'badge'>): NonNullable<BadgeProps['tone']> {
  switch (item.tone) {
    case 'gray':
      return 'sub-closed';
    case 'blue':
      return 'sub-upcoming';
    case 'orange':
      return item.badge === 'D-1' ? 'sub-d1' : 'sub-today';
    default:
      return item.badge === '접수시작' ? 'sub-start' : 'sub-open';
  }
}

export function SubscriptionBoardItem({ item, className }: { item: WeeklyBoardItem; className?: string }) {
  return (
    <Link
      href={`/subscription/${item.id}`}
      className={cn(
        'block rounded-xl border border-line bg-white px-2.5 py-2 transition hover:border-brand',
        className,
      )}
    >
      <Badge tone={boardBadgeTone(item)} className="mb-1">{item.badge}</Badge>
      <p className="truncate text-sm font-bold text-ink">{item.name}</p>
      {item.regionShort && (
        <p className="truncate text-[13px] text-muted">{item.regionShort}</p>
      )}
    </Link>
  );
}
