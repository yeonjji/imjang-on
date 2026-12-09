import { DetailSection } from '@/components/ui/detail-section';
import { Badge } from '@/components/ui/badge';
import { formatHourRange, hasAnyHours } from '@/lib/urban/parking-hours';
import type { ParkingRaw } from '@/lib/urban/adapters/parking';
import { parkingHourBlocks } from '@/lib/urban/parking-display';

export function ParkingHoursTable({ row }: { row: ParkingRaw }) {
  const hours = parkingHourBlocks(row);
  if (!hasAnyHours(hours)) return null;

  const rows = [
    { label: '평일',   value: formatHourRange(row.weekdayOpenHhmm, row.weekdayCloseHhmm) ?? '운영 안 함' },
    { label: '토요일', value: formatHourRange(row.satOpenHhmm, row.satCloseHhmm) ?? '운영 안 함' },
    { label: '공휴일', value: formatHourRange(row.holidayOpenHhmm, row.holidayCloseHhmm) ?? '운영 안 함' },
  ];

  return (
    <DetailSection id="hours" titleId="hours-h" title="운영시간">
      {row.operDay && <Badge tone="brand" className="mb-3">운영 요일: {row.operDay}</Badge>}
      <table className="w-full text-sm">
        <tbody>
          {rows.map((r) => (
            <tr key={r.label} className="border-b border-fill last:border-b-0">
              <th className="w-20 py-2.5 text-left font-normal text-ink-sub">{r.label}</th>
              <td className="py-2.5 font-semibold text-ink">{r.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </DetailSection>
  );
}
