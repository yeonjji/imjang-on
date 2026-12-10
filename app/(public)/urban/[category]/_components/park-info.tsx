import { DetailSection } from '@/components/ui/detail-section';
import { INFO_GRID, INFO_ROW, INFO_LABEL, INFO_VALUE } from '@/app/(public)/_components/facility-detail-ui';
import type { UrbanItem } from '@/lib/urban/category';
import type { ParkRaw } from '@/lib/urban/adapters/park';
import { parkInfoRows } from '@/lib/urban/park-display';

export function ParkInfo({
  item,
  areaRank,
}: {
  item: UrbanItem<ParkRaw>;
  areaRank?: { rank: number; total: number; scope: string } | null;
}) {
  const r = item.raw;
  const rows = parkInfoRows(r, areaRank);
  return (
    <DetailSection id="info" titleId="info-h" title="공원 기본정보">
      <dl className={INFO_GRID}>
        {rows
          .filter((row): row is [string, string] => !!row[1])
          .map(([label, value]) => (
            <div key={label} className={INFO_ROW}>
              <dt className={INFO_LABEL}>{label}</dt>
              <dd className={INFO_VALUE}>{value}</dd>
            </div>
          ))}
        <div className={`${INFO_ROW} sm:col-span-2`}>
          <dt className={INFO_LABEL}>주소</dt>
          <dd className={INFO_VALUE}>{r.address}</dd>
        </div>
      </dl>
    </DetailSection>
  );
}
