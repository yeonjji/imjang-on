import Link from 'next/link';
import { Badge, propertyTypeTone } from '@/components/ui/badge';
import { cn } from '@/lib/cn';
import { formatBillion, formatAreaTypes } from '@/lib/format';
import { typeToSlug } from '@/lib/property';
import type { DealFilter, PropertyListItem } from '@/lib/property';

const TYPE_LABEL: Record<string, string> = {
  APARTMENT: '아파트',
  OFFICETEL: '오피스텔',
  ROW_HOUSE: '다세대',
  MULTIPLEX: '다세대',
};

// 데스크톱(xl 이상) 표 열(머리 행과 공유). 마지막 열은 "12개월 거래 173건"과 건수 줄 폭에 맞춘 140
export const LIST_ROW_GRID =
  'xl:grid xl:grid-cols-[minmax(0,1fr)_96px_96px_132px_140px] xl:items-center xl:gap-3.5';

interface Props {
  property: PropertyListItem;
  deal?: DealFilter;
}

function PriceCell({
  label,
  count,
  dim,
  children,
}: {
  label: string;
  count: number;
  dim: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={cn('flex min-w-0 flex-col', dim && 'opacity-40')}>
      <span className="text-[13px] font-bold text-muted xl:sr-only">{label}</span>
      {count > 0 ? (
        <strong className="break-keep text-sm font-bold leading-tight text-ink tabular-nums xl:text-[15px]">
          {children}
        </strong>
      ) : (
        <span aria-hidden className="text-[13px] text-muted">-</span>
      )}
    </div>
  );
}

export function PropertyListCard({ property: p, deal }: Props) {
  const slug = typeToSlug(p.propertyType);
  const href = `/${slug}/${p.id}`;

  const isHighlighted = (type: 'sale' | 'jeonse' | 'wolse') =>
    !deal || deal === 'all' || deal === type;

  return (
    <Link
      prefetch={false}
      href={href}
      className="block border-b border-fill transition last:border-b-0 hover:bg-fill-subtle"
    >
      <article className={cn('flex flex-col gap-0.5 px-4 py-4 md:px-[22px]', LIST_ROW_GRID)}>
        {/* 단지 */}
        <div className="min-w-0">
          <div className="flex items-start justify-between gap-2 xl:items-center xl:justify-start xl:gap-1.5">
            <Badge tone={propertyTypeTone(p.propertyType)} className="order-last shrink-0 xl:order-first">
              {TYPE_LABEL[p.propertyType]}
            </Badge>
            <h3 className="min-w-0 text-base font-bold text-ink">{p.name}</h3>
          </div>
          <p className="text-[13px] font-medium text-muted tabular-nums">
            {p.region.fullName}
            {p.builtYear ? ` · ${p.builtYear}년` : ''}
            {p.areaTypes.length > 0 ? ` · ${formatAreaTypes(p.areaTypes)}` : ''}
            {p.households ? ` · ${p.households.toLocaleString('ko-KR')}세대` : ''}
          </p>
        </div>

        {/* xl 미만 3열(min-w-0)·xl 이상 표 열(xl:contents). 월세는 <wbr>에서만 줄바꿈 */}
        <div className="mt-2 grid grid-cols-3 gap-1 xl:mt-0 xl:contents">
          <PriceCell label="매매" count={p.saleCount12m} dim={!isHighlighted('sale')}>
            {formatBillion(p.saleLastPrice ?? p.saleAvgPrice12m)}
          </PriceCell>
          <PriceCell label="전세" count={p.jeonseCount12m} dim={!isHighlighted('jeonse')}>
            {formatBillion(p.jeonseLastDeposit ?? p.jeonseAvgDeposit12m)}
          </PriceCell>
          <PriceCell label="월세" count={p.wolseCount12m} dim={!isHighlighted('wolse')}>
            <span className="whitespace-nowrap">{formatBillion(p.wolseLastDeposit)}</span>
            {p.wolseLastRent ? (
              <>
                <wbr />
                <span className="whitespace-nowrap">/{p.wolseLastRent.toLocaleString('ko-KR')}만</span>
              </>
            ) : null}
          </PriceCell>
        </div>

        {/* 거래 건수 */}
        <div className="mt-1.5 text-[13px] text-muted tabular-nums xl:mt-0 xl:text-right">
          <p className="font-semibold text-ink-sub xl:text-[15px] xl:font-bold xl:text-ink">
            <span className="xl:sr-only">12개월 거래 </span>
            {p.txCount12m}건
          </p>
          <p className="flex flex-wrap gap-x-2 xl:justify-end">
            {p.saleCount12m > 0 && <span>매매 {p.saleCount12m}건</span>}
            {p.jeonseCount12m > 0 && <span>전세 {p.jeonseCount12m}건</span>}
            {p.wolseCount12m > 0 && <span>월세 {p.wolseCount12m}건</span>}
          </p>
        </div>
      </article>
    </Link>
  );
}
