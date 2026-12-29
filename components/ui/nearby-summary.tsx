'use client';
import { useState } from 'react';
import Link from 'next/link';
import { DetailSection } from '@/components/ui/detail-section';
import { InfraRow } from '@/components/ui/infra-row';
import { Modal } from '@/components/ui/modal';
import { SourceCaption } from '@/components/ui/source-caption';
import { INFRA_SOURCE } from '@/components/ui/nearby-infra';
import type { InfraCategory, InfraCategoryKey } from '@/lib/amenity/infra';
import type { NearbySummaryApartment } from '@/lib/amenity/nearby-summary';
import type { DataSourceId } from '@/lib/data-sources';
import { formatBillion } from '@/lib/format';

const APARTMENT_LIMIT = 10;

const TILE =
  'flex min-h-[44px] w-full flex-col items-start justify-center rounded-card border border-line bg-surface px-3.5 py-2.5 text-left transition-colors hover:bg-brand-soft';

function Tile({ label, value, onClick }: { label: string; value: string; onClick: () => void }) {
  return (
    <button type="button" aria-haspopup="dialog" onClick={onClick} className={TILE}>
      <span className="text-[13px] text-muted">{label}</span>
      <span className="text-[15px] font-bold text-ink">
        {value}
        <span aria-hidden className="ml-1">→</span>
      </span>
    </button>
  );
}

export function NearbySummary({
  kind,
  infra,
  apartments = [],
}: {
  kind: string;
  infra: InfraCategory[];
  apartments?: NearbySummaryApartment[];
}) {
  const [open, setOpen] = useState<InfraCategoryKey | 'apt' | null>(null);
  // etc(기타 생활편의)는 가까운 12곳 중 남은 것이라 실제 개수가 아니다 — 칸으로 보이지 않는다.
  const cats = infra.filter((c) => c.key !== 'etc');
  if (cats.length === 0 && apartments.length === 0) return null;

  const sourceIds: DataSourceId[] = Array.from(new Set(cats.map((c) => INFRA_SOURCE[c.key])));
  if (apartments.length > 0) sourceIds.push('molit-rtms');

  const openCat = cats.find((c) => c.key === open) ?? null;
  const countText = (c: InfraCategory) => `${c.items.length}${c.capped ? '곳 이상' : '곳'}`;
  const aptCount = apartments.length;
  const aptCountText = `${aptCount}${aptCount >= APARTMENT_LIMIT ? '곳 이상' : '곳'}`;

  return (
    <>
      <DetailSection id="near" titleId="near-h" title={`이 ${kind} 주변`}>
        <p className="mb-3 text-sm text-ink-sub">반경 500m~1km 안의 시설 수예요. 눌러서 목록을 볼 수 있어요.</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {cats.map((c) => (
            <Tile key={c.key} label={c.label} value={countText(c)} onClick={() => setOpen(c.key)} />
          ))}
          {aptCount > 0 && (
            <Tile
              label="아파트 실거래가"
              value={`반경 1km ${aptCountText}`}
              onClick={() => setOpen('apt')}
            />
          )}
        </div>
        <SourceCaption ids={sourceIds} />
      </DetailSection>

      <Modal
        open={open !== null}
        onOpenChange={(o) => { if (!o) setOpen(null); }}
        title={
          open === 'apt'
            ? `반경 1km 아파트 ${aptCountText}`
            : openCat ? `${openCat.label} ${countText(openCat)}` : ''
        }
      >
        <ul className="max-h-[60vh] overflow-y-auto">
          {open === 'apt'
            ? apartments.map((a) => (
                <li key={a.id} className="border-b border-line last:border-0">
                  <Link
                    prefetch={false}
                    href={`/apt/${a.id}`}
                    className="-mx-1.5 flex items-center justify-between gap-2.5 rounded-lg px-1.5 py-2 transition-colors hover:bg-brand-soft"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{a.name}</p>
                      <p className="truncate text-xs text-muted">
                        {`${formatBillion(a.saleLastPrice)} · 전세 ${formatBillion(a.jeonseLastDeposit)}`}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-tag bg-brand-soft px-2 py-0.5 text-xs font-bold text-brand">
                      {`${a.distanceMeters}m`}
                    </span>
                  </Link>
                </li>
              ))
            : openCat?.items.map((it) => <InfraRow key={it.id} item={it} />)}
        </ul>
      </Modal>
    </>
  );
}
