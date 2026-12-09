import { DetailSection } from '@/components/ui/detail-section';
import { INFO_GRID, INFO_ROW, INFO_LABEL, INFO_VALUE } from '@/app/(public)/_components/facility-detail-ui';
import type { School } from '@prisma/client';
import { schoolInfoRows } from '@/lib/school-display';

export function SchoolInfo({ school, regionFullName }: { school: School; regionFullName: string }) {
  const rows = schoolInfoRows(school);
  return (
    <DetailSection id="info" titleId="info-h" title="학교 정보">
      <dl className={INFO_GRID}>
        {rows
          .filter((row): row is [string, string] => !!row[1])
          .map(([k, v]) => (
            <div key={k} className={INFO_ROW}>
              <dt className={INFO_LABEL}>{k}</dt>
              <dd className={INFO_VALUE}>{v}</dd>
            </div>
          ))}
        <div className={INFO_ROW}>
          <dt className={INFO_LABEL}>지역</dt>
          <dd className={INFO_VALUE}>{regionFullName || '-'}</dd>
        </div>
      </dl>
    </DetailSection>
  );
}
