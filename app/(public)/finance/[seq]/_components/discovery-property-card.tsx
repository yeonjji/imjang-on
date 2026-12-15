import Link from 'next/link';
import { Badge, propertyTypeTone } from '@/components/ui/badge';
import { formatBillion } from '@/lib/format';
import { typeToSlug } from '@/lib/property';
import type { DiscoveryProperty } from '@/lib/loan/discovery';

const TYPE_LABEL: Record<string, string> = {
  APARTMENT: '아파트',
  OFFICETEL: '오피스텔',
  ROW_HOUSE: '다세대',
  MULTIPLEX: '다세대',
};

/** 디스커버리 섹션 전용 단지 행. 위 블록 안에서 border-fill 구분선으로 이어진다. */
export function DiscoveryPropertyCard({ property: p }: { property: DiscoveryProperty }) {
  const href = `/${typeToSlug(p.propertyType)}/${p.id}`;
  return (
    <Link
      prefetch={false}
      href={href}
      className="flex flex-col gap-1 border-t border-fill py-3 first:border-t-0 hover:text-brand sm:flex-row sm:items-center sm:justify-between sm:gap-3"
    >
      <span className="min-w-0">
        <span className="flex flex-wrap items-center gap-1.5">
          <Badge tone={propertyTypeTone(p.propertyType)}>{TYPE_LABEL[p.propertyType]}</Badge>
          <b className="break-words text-[15px] font-bold text-ink">{p.name}</b>
        </span>
        <span className="block text-[13px] text-muted">
          {p.region.fullName} · 거래 {p.txCount12m}건
        </span>
      </span>
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm tabular-nums">
        {p.saleCount12m > 0 && (
          <>
            <Badge tone="deal-sale">매매</Badge>
            <b className="text-ink">{formatBillion(p.saleAvgPrice12m)}</b>
          </>
        )}
        {p.jeonseCount12m > 0 && (
          <>
            <Badge tone="deal-jeonse">전세</Badge>
            <b className="text-ink">{formatBillion(p.jeonseAvgDeposit12m)}</b>
          </>
        )}
        {p.wolseCount12m > 0 && (
          <>
            <Badge tone="deal-monthly">월세</Badge>
            <b className="text-ink">
              {formatBillion(p.wolseAvgDeposit12m)}
              {p.wolseAvgRent12m ? `/${p.wolseAvgRent12m.toLocaleString('ko-KR')}만` : ''}
            </b>
          </>
        )}
      </span>
    </Link>
  );
}
