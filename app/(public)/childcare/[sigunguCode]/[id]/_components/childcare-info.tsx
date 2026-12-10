import { DetailSection } from '@/components/ui/detail-section';
import { INFO_GRID, INFO_ROW, INFO_LABEL, INFO_VALUE } from '@/app/(public)/_components/facility-detail-ui';
import type { Childcare } from '@prisma/client';
import { childcareInfoRows } from '@/lib/childcare';

export function ChildcareInfo({ item, regionFullName }: { item: Childcare; regionFullName: string }) {
  const rows = childcareInfoRows(item, regionFullName);
  return (
    <DetailSection id="info" titleId="info-h" title="기본 정보">
      <dl className={INFO_GRID}>
        {rows.map(([k, v]) => (
          <div key={k} className={INFO_ROW}>
            <dt className={INFO_LABEL}>{k}</dt>
            <dd className={INFO_VALUE}>{v ?? '-'}</dd>
          </div>
        ))}
      </dl>
    </DetailSection>
  );
}
