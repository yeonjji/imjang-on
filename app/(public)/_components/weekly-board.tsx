'use client';

import { useState } from 'react';
import { SubscriptionBoardItem } from './subscription-board-item';
import { cn } from '@/lib/cn';
import type { WeekModelDay } from '@/lib/subscription';

// 반응형 단일 셀: 모바일=150px 카드 가로 스크롤, PC(md↑)=한 블록 안 7열.
// PC/모바일 각각 렌더하던 두 컴포넌트를 하나로 합쳐 DOM 중복·이중 하이드레이션 제거.
function DayCell({ day, perDay }: { day: WeekModelDay; perDay: number }) {
  const [expanded, setExpanded] = useState(false);
  const overflow = Math.max(0, day.items.length - perDay);
  const visible = expanded ? day.items : day.items.slice(0, perDay);

  return (
    <div
      className={cn(
        'flex shrink-0 basis-[150px] snap-start flex-col gap-2 rounded-[12px] border border-line p-2.5 md:min-w-0 md:basis-auto md:rounded-none md:border-0 md:border-l md:border-fill md:px-2.5 md:py-3 md:first:border-l-0',
        day.isToday && 'border-2 border-brand md:border-0 md:border-l md:bg-brand-soft/50',
      )}
    >
      <div className="flex items-center gap-1.5">
        <strong className={cn('text-sm font-bold tabular-nums', day.isToday ? 'text-brand' : 'text-ink')}>
          {day.weekday} {day.md}
        </strong>
        {day.isToday && (
          <span className="rounded-tag bg-brand-soft px-1.5 py-0.5 text-xs font-bold text-brand-strong">
            TODAY
          </span>
        )}
      </div>
      <div className="min-w-0">
        {day.items.length === 0 ? (
          <p className="text-sm text-muted">청약 일정 없음</p>
        ) : (
          <div className="flex flex-col gap-1.5">
            {visible.map((item) => (
              <SubscriptionBoardItem
                key={item.id}
                item={item}
                className={day.isToday ? 'rounded-[8px] border-transparent bg-surface p-2' : 'rounded-[8px] border-transparent bg-fill-subtle p-2'}
              />
            ))}
            {overflow > 0 && (
              <button
                type="button"
                aria-expanded={expanded}
                onClick={() => setExpanded((v) => !v)}
                className="text-left text-sm font-bold text-muted hover:text-ink"
              >
                {expanded ? '접기 ↑' : `+${overflow}건 더보기 ↓`}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function WeeklyBoard({ days, perDay = 4 }: { days: WeekModelDay[]; perDay?: number }) {
  return (
    <div className="-mr-4 flex snap-x gap-2 overflow-x-auto pr-4 md:mr-0 md:grid md:grid-cols-7 md:gap-0 md:overflow-visible md:pr-0">
      {days.map((day, i) => (
        <DayCell key={i} day={day} perDay={perDay} />
      ))}
    </div>
  );
}
