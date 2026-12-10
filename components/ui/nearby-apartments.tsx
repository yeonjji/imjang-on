import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { DetailSection } from '@/components/ui/detail-section';
import { SourceCaption } from '@/components/ui/source-caption';
import { formatBillion } from '@/lib/format';
import type { NearbyApartment } from '@/lib/amenity/nearby';

export function NearbyApartments({ items, variant = 'card' }: { items: NearbyApartment[]; variant?: 'card' | 'section' }) {
  if (items.length === 0) return null;
  if (variant === 'section') {
    return (
      <DetailSection id="apt" titleId="apt-h" title="🏠 주변 아파트 실거래가" caption="반경 1km" bodyClassName="md:px-6 md:pt-1 md:pb-4">
        <ul>
          {items.map((a) => (
            <li key={String(a.id)} className="border-t border-fill first:border-t-0">
              <Link prefetch={false} href={`/apt/${a.id}`} className="flex items-center justify-between gap-3 py-3 hover:text-brand">
                <div className="min-w-0">
                  <p>
                    <span className="break-words text-[15px] font-semibold text-ink">{a.name}</span>
                    <span className="ml-2 text-[13px] font-medium text-muted tabular-nums">{a.distanceMeters}m</span>
                  </p>
                  <p className="mt-0.5 text-[13px] text-muted">{a.region}{a.builtYear ? ` · ${a.builtYear}년` : ''}{a.households ? ` · ${a.households.toLocaleString('ko-KR')}세대` : ''}</p>
                </div>
                <div className="shrink-0 text-right tabular-nums">
                  <p className="text-[15px] font-bold text-ink">{formatBillion(a.saleLastPrice)}</p>
                  {a.jeonseLastDeposit != null && <p className="text-[13px] text-muted">전세 {formatBillion(a.jeonseLastDeposit)}</p>}
                </div>
              </Link>
            </li>
          ))}
        </ul>
        <SourceCaption ids={['molit-rtms']} />
      </DetailSection>
    );
  }
  return (
    <Card id="apt">
      <h2 className="mb-4 text-lg font-bold text-[var(--color-blue-dark)]">🏠 주변 아파트 실거래가 <span className="text-sm font-normal text-[var(--color-muted)]">· 반경 1km</span></h2>
      <ul className="divide-y divide-[var(--color-line)]">
        {items.map((a) => (
          <li key={String(a.id)}>
            <Link prefetch={false} href={`/apt/${a.id}`} className="flex items-center justify-between py-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[var(--color-blue-dark)]">
                  {a.name}
                  <span className="ml-2 rounded-md bg-[var(--color-sky-soft)] px-1.5 py-0.5 text-xs font-bold text-[var(--color-blue)]">{a.distanceMeters}m</span>
                </p>
                <p className="mt-0.5 text-xs text-[var(--color-muted)]">{a.region}{a.builtYear ? ` · ${a.builtYear}년` : ''}{a.households ? ` · ${a.households.toLocaleString('ko-KR')}세대` : ''}</p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-sm font-bold text-[var(--color-blue-dark)]">{formatBillion(a.saleLastPrice)}</p>
                {a.jeonseLastDeposit != null && <p className="text-xs text-[var(--color-muted)]">전세 {formatBillion(a.jeonseLastDeposit)}</p>}
              </div>
            </Link>
          </li>
        ))}
      </ul>
      <SourceCaption ids={['molit-rtms']} />
    </Card>
  );
}
