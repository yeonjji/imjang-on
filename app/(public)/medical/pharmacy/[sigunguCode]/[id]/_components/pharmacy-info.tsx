import { DetailSection } from '@/components/ui/detail-section';
import { INFO_GRID, INFO_ROW, INFO_LABEL, INFO_VALUE } from '@/app/(public)/_components/facility-detail-ui';
import { buildPharmacyInfoRows } from '@/lib/pharmacy/utils';
import type { PharmacyRecord } from '@/lib/pharmacy';

interface Props { pharmacy: PharmacyRecord; }

export function PharmacyInfo({ pharmacy }: Props) {
  const rows = buildPharmacyInfoRows(pharmacy);
  if (rows.length === 0) return null;
  return (
    <DetailSection id="info" titleId="info-h" title="기본 정보">
      <dl className={INFO_GRID}>
        {rows.map(r => (
          <div key={r.label} className={INFO_ROW}>
            <dt className={INFO_LABEL}>{r.label}</dt>
            <dd className={INFO_VALUE}>{r.value}</dd>
          </div>
        ))}
      </dl>
    </DetailSection>
  );
}
