import { Card } from '@/components/ui/card';
import { SourceCaption } from '@/components/ui/source-caption';
import { pharmacyHoursRows, type HoursLike } from '@/lib/pharmacy/hours';
import { TodayBadge } from './today-badge';

interface Props { name: string; address: string; hours: (HoursLike & { note: string | null }) | null }

export function PharmacyHours({ name, address, hours }: Props) {
  const rows = pharmacyHoursRows(hours);
  if (rows.length === 0) return null;
  const addr = address.split(',')[0].trim();
  return (
    <Card id="hours">
      <h2 className="mb-1 text-lg font-bold text-[var(--color-blue-dark)]">요일별 영업시간</h2>
      <p className="mb-4 text-sm text-[var(--color-muted)]">{`${name} · ${addr}`}</p>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse tabular-nums">
          <tbody>
            {rows.map((r) => (
              <tr key={r.label} className="border-b border-[var(--color-line)] [&:has([data-today])]:bg-[var(--color-soft)]">
                <th scope="row" className="w-28 px-3 py-2 text-left text-sm font-bold text-[var(--color-text)]">
                  {r.label}
                  <TodayBadge from={r.from} to={r.to} />
                </th>
                <td className={`px-3 py-2 text-sm ${r.kind === 'none' ? 'text-[var(--color-muted-on-soft)]' : r.kind === 'bad' ? 'font-semibold text-[var(--color-text)]' : 'font-semibold text-[var(--color-blue-dark)]'}`}>
                  {/* 경고 빨강은 14px 글자 대비가 부족해 점으로만 쓰고 글자는 본문색(DESIGN.md Alert Red + WCAG AA) */}
                  {r.kind === 'bad' && <span aria-hidden="true" className="mr-1.5 inline-block h-2 w-2 rounded-full bg-[var(--color-red)] align-middle" />}
                  {r.text}
                  {r.raw && <span className="block text-xs text-[var(--color-muted-on-soft)]">{`공개값 ${r.raw}`}</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {hours?.note && (
        <p className="mt-3 rounded-xl bg-[var(--color-soft)] px-4 py-2.5 text-sm text-[var(--color-text)]">
          <span className="mr-1.5 font-bold">약국 안내</span>
          {hours.note}
        </p>
      )}
      <p className="mt-3 rounded-xl bg-[var(--color-soft)] px-4 py-3 text-sm text-[var(--color-muted-on-soft)]">공개된 시간표 기준입니다. 공휴일·명절에는 달라질 수 있으니 방문 전 전화로 확인하세요.</p>
      <SourceCaption ids={['nemc-pharmacy']} className="mt-3" />
    </Card>
  );
}
