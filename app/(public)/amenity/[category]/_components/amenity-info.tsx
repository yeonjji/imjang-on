import { DetailSection } from '@/components/ui/detail-section';
import { INFO_GRID, INFO_ROW, INFO_LABEL, INFO_VALUE } from '@/app/(public)/_components/facility-detail-ui';
import type { AmenityCategoryDef, AmenityItem } from '@/lib/amenity/category';

export function AmenityInfo({ item, def, regionFullName }: { item: AmenityItem; def: AmenityCategoryDef; regionFullName: string }) {
  const rows = [...def.detailFields(item), { label: '지역', value: regionFullName }];
  return (
    <DetailSection id="info" titleId="info-h" title={`${def.label} 정보`}>
      <dl className={INFO_GRID}>
        {rows.map((r) => (
          <div key={r.label} className={INFO_ROW}>
            <dt className={INFO_LABEL}>{r.label}</dt>
            <dd className={INFO_VALUE}>
              {'href' in r && r.href ? (
                <a
                  href={r.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-brand hover:underline break-words"
                >
                  {r.value}
                </a>
              ) : (
                r.value || '-'
              )}
            </dd>
          </div>
        ))}
      </dl>
    </DetailSection>
  );
}
