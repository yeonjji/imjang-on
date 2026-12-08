import Link from 'next/link';
import type { WeekModel } from '@/lib/subscription';
import { WeeklyBoard } from './weekly-board';
import { SourceCaption } from '@/components/ui/source-caption';
import { Badge } from '@/components/ui/badge';
import { Block } from '@/components/ui/block';
import { Section } from '@/components/ui/section';

function SummaryBadges({ summary }: { summary: WeekModel['summary'] }) {
  const cards = [
    { n: summary.open, label: '진행중', tone: 'sub-open' },
    { n: summary.upcoming, label: '예정', tone: 'sub-upcoming' },
    { n: summary.closed, label: '마감', tone: 'sub-closed' },
  ] as const;
  return (
    <>
      {cards.map((c) => (
        <Badge key={c.label} tone={c.tone}>
          <strong className="tabular-nums">{c.n}</strong>
          {c.label}
        </Badge>
      ))}
    </>
  );
}

export function WeeklySubscriptionBoard({ board }: { board: WeekModel }) {
  return (
    <Section
      titleId="home-subscription-h"
      title="청약 일정을 한눈에"
      caption="오늘 기준 전후 3일 · 진행중·예정·마감 일정"
      action={
        <>
          <SummaryBadges summary={board.summary} />
          <Link href="/subscription" className="ml-2 text-sm font-semibold text-ink-sub hover:text-ink">
            전체 보기 →
          </Link>
        </>
      }
    >
      {board.total === 0 ? (
        <Block className="text-center md:px-5 md:py-8">
          <p className="text-sm font-medium text-muted">표시할 청약 일정이 없습니다.</p>
          <Link href="/subscription" className="mt-2 inline-block text-sm font-bold text-brand">
            전체 청약 일정 보기 →
          </Link>
        </Block>
      ) : (
        <Block className="md:overflow-hidden">
          <WeeklyBoard days={board.days} />
        </Block>
      )}

      <SourceCaption ids={['applyhome', 'lh-presub']} />
    </Section>
  );
}
