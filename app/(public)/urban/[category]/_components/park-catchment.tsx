import { DetailSection } from '@/components/ui/detail-section';
import { TILE, TILE_LABEL, TILE_VALUE, TILE_TEXT, TAG, NOTE_LIST, FOOT_NOTE, RANGE_TRACK, RANGE_MEDIAN, RANGE_DOT } from '@/app/(public)/_components/facility-detail-ui';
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
    <DetailSection
      id="catchment"
      titleId="catchment-h"
      title={`생활권과 시설, ${withGwa(scope)} 비교`}
      caption={groupN ? `${park.name} · 같은 유형 ${groupN}곳` : undefined}
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {blocks.map((b) => {
          if (b.kind === 'catchment') {
            return (
              <div key="catchment" className={TILE}>
                <p className={TILE_LABEL}>법정 유치거리 안 아파트</p>
                <p className={TILE_VALUE}>
                  {`${b.count}개 단지`}
                  <span className="ml-1.5 text-sm font-semibold text-ink-sub">{`반경 ${b.distance}m`}</span>
                </p>
                {b.dist && <p className={TILE_TEXT}>{`${scope} ${b.dist.n}곳 중앙값 ${fmtArea(b.dist.median)}개 단지`}</p>}
                <p className="text-sm text-ink-sub">{`${CATCH_BASIS[park.parkType ?? ''] ?? park.parkType} 기준 유치거리 ${b.distance}m 이하(도시공원법 시행규칙)`}</p>
              </div>
            );
          }
          if (b.kind === 'area') {
            return (
              <div key="area" className={TILE}>
                <p className={TILE_LABEL}>면적</p>
                <p className={TILE_VALUE}>{`${fmtArea(b.area)}㎡`}</p>
                <p className={TILE_TEXT}>
                  {`${scope} ${b.dist.n}곳 중앙값 ${fmtArea(b.dist.median)}㎡ · ${areaWord(b.area, b.dist.median)}`}
                </p>
                <div data-range aria-hidden="true" className="relative mt-1 h-[22px]">
                  <span className={RANGE_TRACK} />
                  <span className={RANGE_MEDIAN} style={{ left: `${logPos(b.dist.median, b.dist)}%` }} />
                  <span className={RANGE_DOT} style={{ left: `${logPos(b.area, b.dist)}%` }} />
                </div>
                <div className="flex justify-between text-[13px] tabular-nums text-muted">
                  <span>{`${fmtArea(b.dist.min)}㎡`}</span><span>{`${fmtArea(b.dist.max)}㎡`}</span>
                </div>
              </div>
            );
          }
          return (
            <div key="facility" className={`${TILE} sm:col-span-2`}>
              <p className={TILE_LABEL}>시설 구성</p>
              <p className={TILE_VALUE}>
                {`${b.kinds}종`}
                <span className="ml-1.5 text-sm font-semibold text-ink-sub">
                  {`시설이 기재된 ${scope} ${b.withFac}곳 중앙값 ${fmtArea(b.medianKinds)}종`}
                </span>
              </p>
              {b.rare.length > 0 && (
                <>
                  <p className="text-sm text-ink">같은 유형에서 드문 시설</p>
                  <ul className="flex flex-wrap gap-2">
                    {b.rare.map((x) => (
                      <li key={x.name} className={TAG}>
                        {x.name}
                        <span className="ml-1.5 font-normal tabular-nums text-muted">{`${b.withFac}곳 중 ${x.count}곳`}</span>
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
        <ul className={NOTE_LIST}>
          {notes.map((n) => <li key={n}>{n}</li>)}
        </ul>
      )}
      <p className={FOOT_NOTE}>
        출처: 전국도시공원정보표준데이터 · 아파트 위치: 국토교통부 실거래가 공개 단지 · 비교: 같은 시군구, 같은 공원 유형
      </p>
    </DetailSection>
  );
}
