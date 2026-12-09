import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/cn';
import { formatBillion, formatDate, formatAreaTypes } from '@/lib/format';
import { typeToSlug } from '@/lib/property';
import type { DealFilter } from '@/lib/property';
import type { Property, Region } from '@prisma/client';

interface Props {
  property: Property & { region: Region };
  deal?: DealFilter;
}

export function PropertyCard({ property: p, deal }: Props) {
  const slug = typeToSlug(p.propertyType);
  const href = `/${slug}/${p.id}`;

  const isHighlighted = (type: 'sale' | 'jeonse' | 'wolse') =>
    !deal || deal === 'all' || deal === type;

  return (
    <Link prefetch={false} href={href} className="block md:h-full">
      {/* md 이상만 카드(h-full: 같은 줄 카드와 높이 일치. min-h-[186px]: 매매·전세·월세 3줄 표준 카드(≈184px) 기준 floor로, 거래유형 적은 카드도 균등 높이). 모바일은 꽉 찬 행. */}
      <div className="flex flex-col gap-3.5 border-t border-fill px-4 py-4 transition md:h-full md:min-h-[186px] md:rounded-card md:border md:border-line md:bg-surface md:p-5 md:hover:border-brand">
        <div className="flex items-start justify-between gap-2.5">
          <div className="min-w-0">
            <p className="break-words text-base font-bold text-ink">{p.name}</p>
            <p className="mt-0.5 break-words text-[13px] text-muted tabular-nums">
              {p.region.fullName} · {p.builtYear ? `${p.builtYear}년 준공` : '준공년도 미상'}
              {p.areaTypes.length > 0 ? ` · ${formatAreaTypes(p.areaTypes)}` : ''}
              {p.households ? ` · ${p.households.toLocaleString('ko-KR')}세대` : ''}
            </p>
          </div>
          <Badge tone="brand" className="shrink-0 tabular-nums">{p.txCount12m}건</Badge>
        </div>
        <div className="space-y-1.5 text-sm text-ink">
          {p.saleCount12m > 0 && (
            <p className={cn('flex items-baseline gap-2.5', !isHighlighted('sale') && 'opacity-40')}>
              <Badge tone="deal-sale" className="shrink-0">매매</Badge>
              <span className="min-w-0 break-words">
                평균 <b>{formatBillion(p.saleAvgPrice12m)}</b>
                <span className="ml-2 text-[13px] text-muted">최근 {formatBillion(p.saleLastPrice)} · {formatDate(p.saleLastAt)}</span>
              </span>
            </p>
          )}
          {p.jeonseCount12m > 0 && (
            <p className={cn('flex items-baseline gap-2.5', !isHighlighted('jeonse') && 'opacity-40')}>
              <Badge tone="deal-jeonse" className="shrink-0">전세</Badge>
              <span className="min-w-0 break-words">
                평균 <b>{formatBillion(p.jeonseAvgDeposit12m)}</b>
                <span className="ml-2 text-[13px] text-muted">최근 {formatBillion(p.jeonseLastDeposit)} · {formatDate(p.jeonseLastAt)}</span>
              </span>
            </p>
          )}
          {p.wolseCount12m > 0 && (
            <p className={cn('flex items-baseline gap-2.5', !isHighlighted('wolse') && 'opacity-40')}>
              <Badge tone="deal-monthly" className="shrink-0">월세</Badge>
              <span className="min-w-0 break-words">
                보 <b>{formatBillion(p.wolseAvgDeposit12m)}</b> / 월 <b>{p.wolseAvgRent12m?.toLocaleString('ko-KR')}만원</b>
              </span>
            </p>
          )}
        </div>
      </div>
    </Link>
  );
}
