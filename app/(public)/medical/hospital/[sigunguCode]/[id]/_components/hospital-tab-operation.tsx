import type { HospitalWithRelations } from '@/lib/hospital';
import type { HoursView } from '@/lib/hospital/hours';
import { hospitalHasHourInfo } from '@/lib/hospital/display';

interface Props {
  detail: HospitalWithRelations['detail'];
  transits: HospitalWithRelations['transits'];
  /** 진료시간 표시 우선순위(심평원 우선, 없으면 국립중앙의료원) — lib/hospital/hours.ts */
  hours: HoursView | null;
  tel: string | null;
}

// 조회일은 한국 날짜로(수집은 토 19:00 UTC = 일 04:00 KST).
const ymd = (d: Date) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date(d));

export function HospitalTabOperation({ detail, transits, hours, tel }: Props) {
  if (!detail && !transits.length && !hours) {
    return <p className="py-8 text-center text-sm text-muted">운영·교통 정보가 등록되어 있지 않습니다.</p>;
  }
  // 국립중앙의료원 출처가 아니면 심평원 문구를 그대로 둔다(시간이 아예 없어도 점심·휴진 문구는 기존처럼).
  const hira = hours?.source !== 'nemc';
  const days = hours?.days ?? [];
  // 점심·일요일·공휴일 휴진 문구는 심평원 값이라 심평원 출처일 때만 보인다(출처를 섞지 않는다).
  const hiraLines = hira && detail
    ? [
        { label: '점심(평일)', value: detail.lunchWeekday, mt: 'mt-2' },
        { label: '점심(토요일)', value: detail.lunchSaturday, mt: 'mt-1' },
        { label: '일요일', value: detail.closedSunday, mt: 'mt-1' },
        { label: '공휴일', value: detail.closedHoliday, mt: 'mt-1' },
      ].filter(l => l.value)
    : [];
  const hasHourInfo = hospitalHasHourInfo(detail, hours);
  return (
    <div className="flex flex-col gap-6">
      {hasHourInfo && (
        <section>
          <h3 className="mb-2 text-[15px] font-bold text-ink">진료시간</h3>
          {days.length > 0 && (
            <dl>
              {days.map(d => (
                <div key={d.label} className="flex items-center justify-between gap-3 border-t border-fill py-2.5 text-sm first:border-t-0">
                  <dt className="min-w-0 break-words font-semibold text-ink">{d.label}</dt>
                  <dd className="m-0 min-w-0 break-words text-right text-ink-sub tabular-nums">{d.hours}</dd>
                </div>
              ))}
            </dl>
          )}
          {hiraLines.length > 0 && (
            <dl>
              {hiraLines.map(l => (
                <div key={l.label} className={`${l.mt} text-[13px] text-muted`}>
                  <dt className="inline">{l.label}:</dt>{' '}
                  <dd className="m-0 inline">{l.value}</dd>
                </div>
              ))}
            </dl>
          )}
          {hours?.source === 'nemc' && (
            <>
              {hours.note && <p className="mt-2 text-sm">안내: {hours.note}</p>}
              <p className="mt-2 break-keep text-[13px] leading-relaxed text-muted">
                출처: 국립중앙의료원 전국 병·의원 찾기{hours.fetchedAt ? ` · ${ymd(hours.fetchedAt)} 조회` : ''}
                <br />
                진료시간은 바뀔 수 있으니 방문 전 {tel ? `전화(${tel})로` : '전화로'} 확인하세요.
              </p>
            </>
          )}
        </section>
      )}

      {detail && (
        <>
          {(detail.erDayOpen != null || detail.erNightOpen != null) && (
            <section>
              <h3 className="mb-2 text-[15px] font-bold text-ink">응급실</h3>
              <dl className="flex flex-col gap-2 text-sm">
                {detail.erDayOpen != null && (
                  <div className="flex items-center gap-3">
                    <dt className="w-8 text-ink-sub">주간</dt>
                    <dd className={`m-0 ${detail.erDayOpen === 'Y' ? 'font-semibold text-deal-jeonse' : 'text-danger'}`}>
                      {detail.erDayOpen === 'Y' ? '운영' : '미운영'}
                    </dd>
                    {detail.erDayTel1 && <dd className="m-0 text-muted">{detail.erDayTel1}</dd>}
                  </div>
                )}
                {detail.erNightOpen != null && (
                  <div className="flex items-center gap-3">
                    <dt className="w-8 text-ink-sub">야간</dt>
                    <dd className={`m-0 ${detail.erNightOpen === 'Y' ? 'font-semibold text-deal-jeonse' : 'text-danger'}`}>
                      {detail.erNightOpen === 'Y' ? '운영' : '미운영'}
                    </dd>
                    {detail.erNightTel1 && <dd className="m-0 text-muted">{detail.erNightTel1}</dd>}
                  </div>
                )}
              </dl>
            </section>
          )}

          {(detail.parkingCapacity != null || detail.parkingNote) && (
            <section>
              <h3 className="mb-2 text-[15px] font-bold text-ink">주차</h3>
              {detail.parkingCapacity != null && (
                <p className="text-sm">
                  {detail.parkingCapacity.toLocaleString()}대
                  {detail.parkingFee != null && ` · ${detail.parkingFee === 'Y' ? '유료' : '무료'}`}
                </p>
              )}
              {detail.parkingNote && (
                <p className="mt-1 text-[13px] text-muted">{detail.parkingNote}</p>
              )}
            </section>
          )}
        </>
      )}

      {transits.length > 0 && (
        <section>
          <h3 className="mb-2 text-[15px] font-bold text-ink">교통편</h3>
          <ul>
            {transits.map(t => (
              <li key={String(t.id)} className="border-t border-fill py-2.5 text-sm first:border-t-0">
                <p className="font-semibold text-ink">
                  {t.transitName}{t.routeNumber ? ` (${t.routeNumber})` : ''}
                </p>
                <p className="text-ink-sub">
                  {[t.stopPoint, t.direction, t.distance].filter(Boolean).join(' · ')}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
