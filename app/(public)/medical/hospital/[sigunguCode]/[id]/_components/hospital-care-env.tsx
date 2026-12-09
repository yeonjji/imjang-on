import { DetailSection } from '@/components/ui/detail-section';
import { TILE, TILE_LABEL, TILE_VALUE, TILE_TEXT, TAG, NOTE_LIST, FOOT_NOTE, RANGE_TRACK, RANGE_MEDIAN, RANGE_DOT, BAR_TRACK } from '@/app/(public)/_components/facility-detail-ui';
import { withGwa } from '@/lib/park-catchment/blocks';
import {
  hospitalEnvBlocks, cmpWord, fmtH, pct,
  type HospitalEnvInput, type HospitalEnvSnapshot,
} from '@/lib/hospital-env/blocks';

const pos = (v: number, min: number, max: number) => (max <= min ? 50 : Math.max(0, Math.min(100, ((v - min) / (max - min)) * 100)));

export function HospitalCareEnv({ hospital, snap, nowYear }: { hospital: HospitalEnvInput; snap: HospitalEnvSnapshot | null; nowYear: number }) {
  const r = hospitalEnvBlocks(hospital, snap, nowYear);
  if (!r) return null;
  const { label, n, blocks } = r;
  const has = (k: string) => blocks.some((b) => b.kind === k);
  const notes = [
    has('hours') ? '진료시간은 공개된 요일별 시작·종료 시각으로 계산했고 점심시간이 포함돼 있습니다. "없음"은 공개 시간표에 없다는 뜻이니 방문 전 전화로 확인하세요.' : null,
    has('tenure') ? '개설 연차는 개설일 기준입니다. 이전·대표자 변경 시 개설일이 새로 잡힐 수 있습니다.' : null,
    '진료시간·연차·장비는 진료의 질을 뜻하지 않습니다.',
  ].filter((x): x is string => x !== null);

  return (
    <DetailSection id="care-env" titleId="care-env-h" title={`진료환경, ${withGwa(label)} 비교`} caption={`${hospital.name} · 같은 그룹 ${n}곳`}>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {blocks.map((b) => {
          if (b.kind === 'hours') {
            const rows: [string, number, boolean][] = [
              ['그룹 최저', b.dist.min, false], ['이곳', b.stats.hours, true], ['그룹 중앙값', b.dist.median, false], ['그룹 최고', b.dist.max, false],
            ];
            const chips: [string, boolean, number][] = [
              ['토요일', b.stats.sat, b.share.sat], ['일요일', b.stats.sun, b.share.sun], ['평일 20시 이후', b.stats.night, b.share.night],
            ];
            return (
              <div key="hours" className={`${TILE} sm:col-span-2`}>
                <p className={TILE_LABEL}>주간 진료시간</p>
                <p className={TILE_VALUE}>{`주 ${fmtH(b.stats.hours)}시간`}</p>
                <p className={TILE_TEXT}>
                  {`${label} ${b.dist.n}곳 중앙값 ${fmtH(b.dist.median)}시간 · ${cmpWord(b.stats.hours, b.dist.median, '중앙값보다 김', '중앙값보다 짧음')}`}
                </p>
                <div className="mt-1 flex flex-col gap-2">
                  {rows.map(([name, v, me]) => (
                    <div key={name} className="grid grid-cols-[7em_1fr_4.5em] items-center gap-2.5 text-sm">
                      <span className={me ? 'font-bold text-ink' : 'text-ink-sub'}>{name}</span>
                      <span className={`h-2.5 ${BAR_TRACK}`}>
                        <span className={`block h-full rounded ${me ? 'bg-brand' : 'bg-muted'}`} style={{ width: `${b.dist.max > 0 ? Math.min(100, (v / b.dist.max) * 100) : 0}%` }} />
                      </span>
                      <span className="text-right font-bold tabular-nums text-ink">{`${fmtH(v)}시간`}</span>
                    </div>
                  ))}
                </div>
                <ul className="mt-1 flex flex-wrap gap-2">
                  {chips.map(([name, on, share]) => (
                    <li key={name} className={`rounded-tag bg-fill px-2.5 py-1 text-sm ${on ? 'font-semibold text-ink' : 'text-ink-sub'}`}>
                      {`${name} ${on ? '진료' : '없음'}`}
                      <span className="ml-1.5 font-normal tabular-nums text-ink-sub">{`시간 공개 ${b.dist.n}곳 중 ${pct(share)}`}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          }
          if (b.kind === 'tenure') {
            return (
              <div key="tenure" className={TILE}>
                <p className={TILE_LABEL}>개설 연차</p>
                <p className={TILE_VALUE}>
                  {`${b.years}년차`}
                  <span className="ml-1.5 text-sm font-semibold text-ink-sub">{`${b.openedYear}년 개설`}</span>
                </p>
                <p className={TILE_TEXT}>
                  {`${label} ${b.dist.n}곳 중앙값 ${fmtH(b.dist.median)}년차 · ${cmpWord(b.years, b.dist.median, '중앙값보다 오래됨', '중앙값보다 최근')}`}
                </p>
                <div data-range aria-hidden="true" className="relative mt-1 h-[22px]">
                  <span className={RANGE_TRACK} />
                  <span className={RANGE_MEDIAN} style={{ left: `${pos(b.dist.median, b.dist.min, b.dist.max)}%` }} />
                  <span className={RANGE_DOT} style={{ left: `${pos(b.years, b.dist.min, b.dist.max)}%` }} />
                </div>
                <div className="flex justify-between text-[13px] tabular-nums text-muted">
                  <span>{`${fmtH(b.dist.min)}년차`}</span><span>{`${fmtH(b.dist.max)}년차`}</span>
                </div>
              </div>
            );
          }
          return (
            <div key="equip" className={TILE}>
              <p className={TILE_LABEL}>같은 그룹에서 드문 장비</p>
              <ul className="flex flex-wrap gap-2">
                {b.rare.map((x) => (
                  <li key={x.name} className={TAG}>
                    {x.name}
                    <span className="ml-1.5 font-normal tabular-nums text-ink-sub">{`${b.n}곳 중 ${x.count}곳 보유`}</span>
                  </li>
                ))}
              </ul>
              <p className="text-sm text-ink-sub">심평원에 신고된 의료장비 기준</p>
            </div>
          );
        })}
      </div>
      <ul className={NOTE_LIST}>
        {notes.map((x) => <li key={x}>{x}</li>)}
      </ul>
      <p className={FOOT_NOTE}>
        출처: 건강보험심사평가원 병원정보서비스 · 국립중앙의료원 병·의원 진료시간 · 비교: 같은 시군구, 같은 종별(의원은 이름에 든 진료과까지)
      </p>
    </DetailSection>
  );
}
