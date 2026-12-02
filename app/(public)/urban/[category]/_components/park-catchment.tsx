import { Card } from '@/components/ui/card';
import {
  parkCatchmentBlocks, logPos, areaWord, fmtArea, withGwa, CATCH_BASIS,
  type ParkCatchSnapshot, type ParkLike,
} from '@/lib/park-catchment/blocks';

export function ParkCatchment({ park, snap }: { park: ParkLike; snap: ParkCatchSnapshot | null }) {
  const r = parkCatchmentBlocks(park, snap);
  if (!r) return null;
  const { scope, groupN, blocks } = r;
  const has = (k: string) => blocks.some((b) => b.kind === k);
  const notes = [
    has('catchment') ? '유치거리는 공원 위치에서 잰 직선거리입니다. 실제 출입구까지 걷는 거리와 다를 수 있습니다. 최근 12개월 실거래가 있는 아파트 단지만 셉니다.' : null,
    has('area') ? '면적 막대는 공원 크기 차이가 커서 로그 눈금으로 그렸습니다.' : null,
    has('facility') ? '시설은 공공데이터에 기재된 항목 기준입니다. 기재가 없다고 시설이 없는 것은 아닙니다.' : null,
  ].filter((n): n is string => n !== null);

  return (
    <Card id="catchment">
      <h2 className="mb-1 text-lg font-bold text-[var(--color-blue-dark)]">{`생활권과 시설, ${withGwa(scope)} 비교`}</h2>
      {groupN && <p className="mb-4 text-sm text-[var(--color-muted)]">{`${park.name} · 같은 유형 ${groupN}곳`}</p>}
      <div className={`grid grid-cols-1 gap-3 sm:grid-cols-2 ${groupN ? '' : 'mt-3'}`}>
        {blocks.map((b) => {
          if (b.kind === 'catchment') {
            return (
              <div key="catchment" className="flex flex-col gap-1.5 rounded-2xl bg-[var(--color-soft)] p-4">
                <p className="text-xs font-bold text-[var(--color-text)]">법정 유치거리 안 아파트</p>
                <p className="text-xl font-extrabold tabular-nums text-[var(--color-blue-dark)]">
                  {`${b.count}개 단지`}
                  <span className="ml-1.5 text-sm font-semibold text-[var(--color-muted-on-soft)]">{`반경 ${b.distance}m`}</span>
                </p>
                {b.dist && <p className="text-sm tabular-nums text-[var(--color-text)]">{`${scope} ${b.dist.n}곳 중앙값 ${fmtArea(b.dist.median)}개 단지`}</p>}
                <p className="text-sm text-[var(--color-muted-on-soft)]">{`${CATCH_BASIS[park.parkType ?? ''] ?? park.parkType} 기준 유치거리 ${b.distance}m 이하(도시공원법 시행규칙)`}</p>
              </div>
            );
          }
          if (b.kind === 'area') {
            return (
              <div key="area" className="flex flex-col gap-1.5 rounded-2xl bg-[var(--color-soft)] p-4">
                <p className="text-xs font-bold text-[var(--color-text)]">면적</p>
                <p className="text-xl font-extrabold tabular-nums text-[var(--color-blue-dark)]">{`${fmtArea(b.area)}㎡`}</p>
                <p className="text-sm tabular-nums text-[var(--color-text)]">
                  {`${scope} ${b.dist.n}곳 중앙값 ${fmtArea(b.dist.median)}㎡ · ${areaWord(b.area, b.dist.median)}`}
                </p>
                <div data-range aria-hidden="true" className="relative mt-1 h-[22px]">
                  <span className="absolute inset-x-0 top-[9px] h-1 rounded bg-[var(--color-line)]" />
                  <span className="absolute top-1 h-3.5 w-0.5 -translate-x-px bg-[var(--color-blue-dark)]" style={{ left: `${logPos(b.dist.median, b.dist)}%` }} />
                  <span className="absolute top-1 h-3.5 w-3.5 -translate-x-[7px] rounded-full border-2 border-[var(--color-card)] bg-[var(--color-blue)]" style={{ left: `${logPos(b.area, b.dist)}%` }} />
                </div>
                <div className="flex justify-between text-xs tabular-nums text-[var(--color-muted-on-soft)]">
                  <span>{`${fmtArea(b.dist.min)}㎡`}</span><span>{`${fmtArea(b.dist.max)}㎡`}</span>
                </div>
              </div>
            );
          }
          return (
            <div key="facility" className="flex flex-col gap-1.5 rounded-2xl bg-[var(--color-soft)] p-4 sm:col-span-2">
              <p className="text-xs font-bold text-[var(--color-text)]">시설 구성</p>
              <p className="text-xl font-extrabold tabular-nums text-[var(--color-blue-dark)]">
                {`${b.kinds}종`}
                <span className="ml-1.5 text-sm font-semibold text-[var(--color-muted-on-soft)]">
                  {`시설이 기재된 ${scope} ${b.withFac}곳 중앙값 ${fmtArea(b.medianKinds)}종`}
                </span>
              </p>
              {b.rare.length > 0 && (
                <>
                  <p className="text-sm text-[var(--color-text)]">같은 유형에서 드문 시설</p>
                  <ul className="flex flex-wrap gap-2">
                    {b.rare.map((x) => (
                      <li key={x.name} className="rounded-full border border-[var(--color-line)] bg-[var(--color-card)] px-3 py-1 text-sm font-semibold text-[var(--color-blue-dark)]">
                        {x.name}
                        <span className="ml-1.5 font-normal tabular-nums text-[var(--color-muted-on-soft)]">{`${b.withFac}곳 중 ${x.count}곳`}</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          );
        })}
      </div>
      {notes.length > 0 && (
        <ul className="mt-3 flex flex-col gap-1 rounded-xl bg-[var(--color-soft)] px-4 py-3 text-sm text-[var(--color-muted-on-soft)]">
          {notes.map((n) => <li key={n}>{n}</li>)}
        </ul>
      )}
      <p className="mt-3 text-xs text-[var(--color-muted)]">
        출처: 전국도시공원정보표준데이터 · 아파트 위치: 국토교통부 실거래가 공개 단지 · 비교: 같은 시군구, 같은 공원 유형
      </p>
    </Card>
  );
}
