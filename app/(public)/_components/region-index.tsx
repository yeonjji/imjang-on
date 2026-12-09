import Link from 'next/link';
import { Block } from '@/components/ui/block';
import { Section } from '@/components/ui/section';
import { cn } from '@/lib/cn';

export interface RegionIndexGroup {
  sido: string;
  items: { sigunguCode: string; sigungu: string; count: number }[];
}

export function RegionIndex({
  groups,
  hrefBase,
  gridClassName,
}: {
  groups: RegionIndexGroup[];
  hrefBase: '/childcare' | '/school';
  gridClassName: string;
}) {
  return (
    <>
      {groups.map((g, i) => (
        <Section key={g.sido} titleId={`region-sido-${i}`} title={g.sido} className="md:mt-8">
          <Block className="md:p-5">
            <div className={cn('grid grid-cols-2 gap-2', gridClassName)}>
              {g.items.map((it) => (
                <Link
                  key={it.sigunguCode}
                  href={`${hrefBase}/${it.sigunguCode}`}
                  className="flex min-w-0 items-center justify-between gap-2 rounded-card border border-fill px-3.5 py-3 text-sm transition hover:border-brand"
                >
                  <span className="min-w-0 break-keep font-semibold text-ink">{it.sigungu}</span>
                  <span className="shrink-0 text-[13px] text-muted tabular-nums">{it.count.toLocaleString('ko-KR')}</span>
                </Link>
              ))}
            </div>
          </Block>
        </Section>
      ))}
    </>
  );
}
