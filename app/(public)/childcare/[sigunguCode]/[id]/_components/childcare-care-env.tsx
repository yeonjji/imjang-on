import type { Childcare } from '@prisma/client';
import { Card } from '@/components/ui/card';
import { SourceCaption } from '@/components/ui/source-caption';
import {
  careEnvTiles, compareWord, rangePos, comparable, fmtMetric,
  type CareEnvMetric, type ChildcareEnvSnapshot, type Dist,
} from '@/lib/childcare-env/tiles';

const NOTES = {
  fill: '정원과 현원의 차이는 실제 입소 가능 인원이 아닙니다.',
  ratio: '교사 1명당 아동 수는 연령 구성에 따라 법정 기준이 달라 보육 품질을 뜻하지 않습니다.',
  wait: '대기 아동에는 여러 어린이집에 함께 신청한 경우가 포함됩니다.',
} as const;

function RangeBar({ v, d, unit, metric }: { v: number; d: Dist; unit: string; metric: CareEnvMetric }) {
  return (
    <div data-range aria-hidden="true" className="mt-1">
      <div className="relative h-[22px]">
        <span className="absolute inset-x-0 top-[9px] h-1 rounded bg-[var(--color-line)]" />
        <span className="absolute top-1 h-3.5 w-0.5 -translate-x-px bg-[var(--color-blue-dark)]" style={{ left: `${rangePos(d.median, d)}%` }} />
        <span className="absolute top-1 h-3.5 w-3.5 -translate-x-[7px] rounded-full border-2 border-[var(--color-card)] bg-[var(--color-blue)]" style={{ left: `${rangePos(v, d)}%` }} />
      </div>
      <div className="flex justify-between text-xs text-[var(--color-muted-on-soft)]">
        <span>{`${fmtMetric(d.min, metric)}${unit}`}</span><span>{`${fmtMetric(d.max, metric)}${unit}`}</span>
      </div>
    </div>
  );
}

export function ChildcareCareEnv({ item, snap }: { item: Childcare; snap: ChildcareEnvSnapshot | null }) {
  const tiles = careEnvTiles(item);
  if (tiles.length === 0) return null;
  const type = item.crType;
  const dists = (type && snap?.byType?.[type]) || {};
  const scope = snap?.label && type ? `${snap.label} ${type}` : null;
  const ns = tiles.map((t) => dists[t.metric]).filter(comparable).map((d) => d.n);
  const groupN = scope && ns.length > 0 ? Math.max(...ns) : null;
  const notes: string[] = tiles.flatMap((t) => (t.metric in NOTES ? [NOTES[t.metric as keyof typeof NOTES]] : []));
  const std = item.dataStdDate ? item.dataStdDate.toISOString().slice(0, 10) : null;

  return (
    <Card id="care-env">
      <h2 className="mb-1 text-lg font-bold text-[var(--color-blue-dark)]">
        {groupN ? `보육환경, ${scope} 어린이집과 비교` : '보육환경'}
      </h2>
      {groupN && <p className="mb-4 text-sm text-[var(--color-muted)]">{`${item.name} · 같은 유형 ${groupN}곳과 비교`}</p>}
      <div className={`grid grid-cols-1 gap-3 sm:grid-cols-2 ${groupN ? '' : 'mt-3'}`}>
        {tiles.map((t) => {
          const d = dists[t.metric];
          const ok = scope && comparable(d);
          return (
            <div key={t.metric} className="flex flex-col gap-1.5 rounded-2xl bg-[var(--color-soft)] p-4">
              <p className="text-xs font-bold text-[var(--color-text)]">{t.label}</p>
              <p className="text-xl font-extrabold tabular-nums text-[var(--color-blue-dark)]">
                {`${fmtMetric(t.value, t.metric)}${t.unit}`}
                <span className="ml-1.5 text-sm font-semibold text-[var(--color-muted-on-soft)]">{t.detail}</span>
              </p>
              {ok && (
                <>
                  <p className="text-sm tabular-nums text-[var(--color-text)]">
                    {`${scope} ${d.n}곳 중앙값 ${fmtMetric(d.median, t.metric)}${t.unit} · ${compareWord(t.value, d.median)}`}
                  </p>
                  <RangeBar v={t.value} d={d} unit={t.unit} metric={t.metric} />
                </>
              )}
            </div>
          );
        })}
      </div>
      {groupN && (
        <p className="mt-3 text-xs text-[var(--color-muted)]">
          ● 이 어린이집 · ┃ 중앙값 · 막대 양 끝은 같은 유형의 최솟값·최댓값
        </p>
      )}
      {notes.length > 0 && (
        <ul className="mt-3 flex flex-col gap-1 rounded-xl bg-[var(--color-soft)] px-4 py-3 text-sm text-[var(--color-muted-on-soft)]">
          {notes.map((n) => <li key={n}>{n}</li>)}
        </ul>
      )}
      <p className="mt-3 text-xs text-[var(--color-muted)]">
        {[std ? `기준일 ${std}` : null, groupN ? '비교: 같은 시군구, 같은 유형, 운영 중인 곳' : null].filter(Boolean).join(' · ')}
      </p>
      <SourceCaption ids={['childcare']} className="mt-1" />
    </Card>
  );
}
