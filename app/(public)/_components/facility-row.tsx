import Link from 'next/link';

export interface FacilityRowProps {
  href: string;
  title: React.ReactNode;
  tags?: React.ReactNode;
  meta?: React.ReactNode;
  sub?: React.ReactNode;
  stats?: React.ReactNode[];
}

/** 시설 목록 한 행. 1280px 미만은 세로 쌓기, xl부터 오른쪽 300px 수치 열. */
export function FacilityRow({ href, title, tags, meta, sub, stats = [] }: FacilityRowProps) {
  return (
    <Link prefetch={false} href={href} className="block border-b border-fill transition last:border-b-0 hover:bg-fill-subtle">
      <article className="flex flex-col gap-0.5 px-4 py-4 md:px-6 md:py-[18px] xl:grid xl:grid-cols-[minmax(0,1fr)_300px] xl:items-center xl:gap-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <h3 className="min-w-0 break-words text-base font-bold text-ink md:text-[17px]">{title}</h3>
            {tags}
          </div>
          {meta ? <p className="mt-0.5 break-words text-[13px] font-medium text-muted">{meta}</p> : null}
          {sub ? <p className="mt-0.5 text-sm text-ink-sub">{sub}</p> : null}
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[13px] text-ink-sub tabular-nums xl:mt-0 xl:justify-end xl:gap-x-[18px] xl:text-sm">
          {stats.filter(Boolean).map((s, i) => (
            <span key={i} className="whitespace-nowrap">{s}</span>
          ))}
          <span className="ml-auto whitespace-nowrap text-[13px] text-muted xl:ml-0 xl:basis-full xl:text-right">상세 →</span>
        </div>
      </article>
    </Link>
  );
}
