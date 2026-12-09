import { DetailSection } from '@/components/ui/detail-section';
import { INFO_GRID, INFO_ROW, INFO_LABEL, INFO_VALUE } from '@/app/(public)/_components/facility-detail-ui';
import type { UrbanCategoryDef, UrbanItem } from '@/lib/urban/category';

export function UrbanInfo({ item, def, regionFullName }: { item: UrbanItem; def: UrbanCategoryDef; regionFullName: string }) {
  const fields = def.detailFields(item, { regionFullName });
  const rows = [...fields, { label: '지역', value: regionFullName || '-' }];
  return (
    <DetailSection id="info" titleId="info-h" title={`${def.label} 기본정보`}>
      <dl className={INFO_GRID}>
        {rows.map((r) => (
          <div key={r.label} className={INFO_ROW}>
            <dt className={INFO_LABEL}>{r.label}</dt>
            <dd className={INFO_VALUE}>{r.value || '-'}</dd>
          </div>
        ))}
      </dl>
    </DetailSection>
  );
}
