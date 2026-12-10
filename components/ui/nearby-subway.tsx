import { Card } from '@/components/ui/card';
import { DetailSection } from '@/components/ui/detail-section';
import { SourceCaption } from '@/components/ui/source-caption';
import { lineBadge } from '@/lib/subway/line-colors';
import type { NearbySubwayResult, NearbySubwayStation } from '@/lib/subway/nearby';
import { walkMinutes } from '@/lib/walk-minutes';

function formatDistance(m: number): string {
  return m < 1000 ? `${m}m` : `${(m / 1000).toFixed(1)}km`;
}

export function NearbySubway({ data, variant = 'card' }: { data: NearbySubwayResult; variant?: 'card' | 'section' }) {
  if (data.stations.length === 0) return null;
  const { stations, fallback } = data;
  const transferCount = stations.filter((s) => s.isTransfer).length;
  const lineCount = new Set(stations.flatMap((s) => s.lines)).size;

  const section = variant === 'section';
  const chip = section
    ? 'rounded-chip bg-fill px-[11px] py-[5px] text-sm font-semibold text-ink-sub'
    : 'rounded-tag border border-[var(--color-line)] bg-[var(--color-soft)] px-3 py-1.5 text-xs font-bold text-[var(--color-blue-dark)]';
  const accent = section ? 'text-brand' : 'text-[var(--color-blue)]';

  const body = (
    <>
      {!section && (
        <div className="mb-3.5 flex items-baseline justify-between gap-2">
          <h2 className="text-lg font-bold text-[var(--color-blue-dark)]">🚇 근처 지하철역</h2>
          <span className="text-xs text-[var(--color-muted)]">
            {fallback ? '가장 가까운 역' : '반경 800m · 가까운 순'}
          </span>
        </div>
      )}

      {fallback ? (
        <div className="mb-3 rounded-2xl border border-dashed border-[var(--color-line)] bg-[var(--color-soft)] px-3.5 py-3 text-sm text-[var(--color-muted)]">
          반경 800m 내 지하철역이 없습니다. <b className="text-[var(--color-blue-dark)]">가장 가까운 역</b>을 안내해 드려요.
        </div>
      ) : (
        <div className="mb-3 flex gap-2 overflow-x-auto border-b border-[var(--color-line)] pb-3.5">
          <span className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap ${chip}`}>
            🚇 {stations.length}개 역 <span className={accent}>· 최단 {formatDistance(stations[0].distanceMeters)}</span>
          </span>
          {transferCount > 0 && (
            <span className={`flex shrink-0 items-center ${chip}`}>환승역 {transferCount}곳</span>
          )}
          <span className={`flex shrink-0 items-center ${chip}`}>노선 {lineCount}개</span>
        </div>
      )}

      <ul>
        {stations.map((s) => (
          <StationRow key={s.id} station={s} />
        ))}
      </ul>

      <SourceCaption ids={['subway']} />
    </>
  );

  if (section) {
    return (
      <DetailSection id="subway" titleId="subway-h" title="🚇 근처 지하철역" caption={fallback ? '가장 가까운 역' : '반경 800m · 가까운 순'}>
        {body}
      </DetailSection>
    );
  }
  return <Card id="subway">{body}</Card>;
}

function StationRow({ station }: { station: NearbySubwayStation }) {
  return (
    <li className="flex items-center justify-between gap-3 border-b border-[var(--color-line)] py-3 last:border-0">
      <div className="flex min-w-0 items-center gap-2.5">
        <div className="flex shrink-0 gap-1">
          {station.lines.map((ln) => {
            const b = lineBadge(ln);
            return (
              <span
                key={ln}
                className="flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-[11px] font-bold text-white"
                style={{ backgroundColor: b.color }}
              >
                {b.label}
              </span>
            );
          })}
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-[var(--color-text)]">
            {station.name}
            {station.isTransfer && (
              <span className="ml-1.5 rounded-md bg-[#fde7f0] px-1.5 py-0.5 text-[11px] font-bold text-[#E6186C]">환승</span>
            )}
          </p>
          <p className="truncate text-xs text-[var(--color-muted)]">{station.lines.join(' · ')}</p>
        </div>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-0.5">
        <span className="rounded-tag bg-[var(--color-sky-soft)] px-2.5 py-0.5 text-xs font-bold text-[var(--color-blue)]">
          {formatDistance(station.distanceMeters)}
        </span>
        <span className="text-[11px] text-[var(--color-muted)]">도보 {walkMinutes(station.distanceMeters)}분</span>
      </div>
    </li>
  );
}
