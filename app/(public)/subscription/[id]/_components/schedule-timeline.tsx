import { DetailSection } from '@/components/ui/detail-section';
import { cn } from '@/lib/cn';
import { formatDate, formatMoveInYm } from '@/lib/format';
import type { SubscriptionDetail } from '@/lib/subscription';
import { aptSchedule, type RankSchedule } from '@/lib/subscription/apt-detail';

type Step = { label: string; value: string; rank?: RankSchedule };

export function ScheduleTimeline({ notice }: { notice: SubscriptionDetail }) {
  // APT는 접수 시작/마감 두 줄 대신 특별공급·1순위·2순위로 나눠 보여준다(rawJson, lib/subscription/apt-detail.ts).
  // 다른 유형은 세부 일정 필드가 없어 기존 표시 그대로.
  const apt = aptSchedule(notice.category, notice.rawJson);
  const receipt: Step[] = apt
    ? [
        ...(apt.special ? [{ label: '특별공급 접수', value: apt.special }] : []),
        ...(apt.rank1 ? [{ label: '일반공급 1순위', value: apt.rank1.value ?? '', rank: apt.rank1 }] : []),
        ...(apt.rank2 ? [{ label: '일반공급 2순위', value: apt.rank2.value ?? '', rank: apt.rank2 }] : []),
      ]
    : [
        { label: '접수 시작', value: formatDate(notice.receiptBegin) },
        { label: '접수 마감', value: formatDate(notice.receiptEnd) },
      ];

  const steps: Step[] = [
    { label: '모집공고', value: formatDate(notice.noticeDate) },
    ...receipt,
    { label: '당첨자 발표', value: formatDate(notice.winnerDate) },
    {
      label: '계약',
      value:
        notice.contractBegin || notice.contractEnd
          ? `${formatDate(notice.contractBegin)} ~ ${formatDate(notice.contractEnd)}`
          : '-',
    },
    { label: '입주 예정', value: formatMoveInYm(notice.moveInYm) },
  ];

  const horizontal = steps.every((s) => !(s.rank && s.rank.value === null));

  return (
    <DetailSection id="schedule" titleId="schedule-h" title="청약 일정">
      <div className="relative">
        {horizontal && (
          <span
            aria-hidden
            className="absolute left-4 top-[5px] hidden h-0.5 bg-line xl:block"
            style={{ right: `calc(${100 / steps.length}% - 16px)` }}
          />
        )}
        <ol className={cn('relative', horizontal && 'xl:flex')}>
          {steps.map((s) => (
            <li
              key={s.label}
              className={cn(
                'grid grid-cols-[12px_minmax(0,1fr)_auto] items-center gap-x-2.5 border-t border-fill py-2.5 first:border-t-0',
                horizontal && 'xl:relative xl:flex xl:flex-1 xl:flex-col xl:items-start xl:gap-1 xl:border-t-0 xl:px-2.5 xl:py-0',
              )}
            >
              <span aria-hidden className="h-3 w-3 rounded-full border-2 border-line bg-surface" />
              <span className="text-sm font-semibold text-ink-sub xl:text-[13px] xl:font-medium xl:text-muted">{s.label}</span>
              {s.value && (
                <span className={cn('break-keep text-right text-sm font-bold text-ink tabular-nums xl:text-left', horizontal && 'xl:text-[13px]')}>
                  {s.value.includes(' ~ ') ? (
                    <>
                      <span className="xl:whitespace-nowrap">{s.value.split(' ~ ')[0]} ~</span>{' '}
                      <span className="xl:whitespace-nowrap">{s.value.split(' ~ ')[1]}</span>
                    </>
                  ) : (
                    s.value
                  )}
                </span>
              )}
              {/* 세부 지역 날짜가 서로 다를 때만 펼친다 — 같으면 위 한 줄로 충분하다. */}
              {s.rank && s.rank.value === null && (
                <ul className="col-span-3 mt-2 flex flex-col gap-1.5 rounded-card bg-fill px-4 py-2.5">
                  {s.rank.areas.map((a) => (
                    <li key={a.label} className="flex items-center justify-between gap-3 text-sm">
                      <span className="text-ink">{a.label}</span>
                      <span className="break-keep text-right font-semibold text-ink tabular-nums">{a.value}</span>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
      </div>
    </DetailSection>
  );
}
