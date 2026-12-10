import { DetailSection } from '@/components/ui/detail-section';
import { TILE, TILE_LABEL, FOOT_NOTE } from '@/app/(public)/_components/facility-detail-ui';
import { normalizeFees } from '@/lib/urban/parking-fees';
import type { ParkingRaw } from '@/lib/urban/adapters/parking';

export function ParkingFeeGrid({ row }: { row: ParkingRaw }) {
  const fee = normalizeFees(row);

  if (fee.free) {
    return (
      <DetailSection id="fee" titleId="fee-h" title="요금">
        <div className="rounded-card bg-brand-soft p-6 text-center">
          <p className="text-3xl font-black text-brand-strong">무료</p>
          <p className="mt-1 text-sm text-ink-sub">무료 주차 — 별도 요금이 부과되지 않습니다</p>
        </div>
        {row.metpay && <p className={FOOT_NOTE}>결제수단: {row.metpay}</p>}
      </DetailSection>
    );
  }

  if (fee.items.length === 0) {
    return (
      <DetailSection id="fee" titleId="fee-h" title="요금">
        <p className="rounded-card border border-dashed border-line p-6 text-center text-sm text-muted">
          요금 정보가 등록되어 있지 않습니다.
        </p>
      </DetailSection>
    );
  }

  return (
    <DetailSection id="fee" titleId="fee-h" title="요금">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {fee.items.map((f) => (
          <div key={f.label} className={TILE}>
            <p className={TILE_LABEL}>{f.label}</p>
            <p className="text-lg font-bold text-ink">{f.value}</p>
          </div>
        ))}
      </div>
      {row.metpay && <p className={FOOT_NOTE}>결제수단: {row.metpay}</p>}
    </DetailSection>
  );
}
