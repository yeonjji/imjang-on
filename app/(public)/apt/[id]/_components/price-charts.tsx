'use client';

import { useState } from 'react';
import {
  ComposedChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import type { DealType } from '@prisma/client';
import { Badge } from '@/components/ui/badge';
import { DetailSection } from '@/components/ui/detail-section';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { formatBillion } from '@/lib/format';
import { deriveRangeStats, toChartRows } from '@/lib/price-chart';
import type { AreaSummaryItem, ChartData, LatestTransaction } from '@/lib/transaction';

const DEALS: { key: DealType; label: string; color: string }[] = [
  { key: 'SALE', label: '매매', color: 'var(--color-brand)' }, // brand
  { key: 'JEONSE', label: '전세', color: 'var(--color-deal-jeonse)' }, // deal-jeonse
  { key: 'WOLSE', label: '월세 보증금', color: 'var(--color-deal-monthly)' }, // deal-monthly
];

const DEAL_TONE = { SALE: 'deal-sale', JEONSE: 'deal-jeonse', WOLSE: 'deal-monthly' } as const;

/** 'YYYY-MM' → "'YY.MM" */
function fmtMonth(m: string): string {
  return `'${m.slice(2, 4)}.${m.slice(5, 7)}`;
}

interface Props {
  data: ChartData;
  /** 거래유형별 최근 실거래 1건. 헤드라인 수치는 평형이 섞인 월평균이 아니라 이걸 쓴다. */
  latest: Partial<Record<DealType, LatestTransaction>>;
  /** 평형이 일치하는 변동률(표본 2건 가드)의 출처. 매매에만 존재한다. */
  areaSummary: AreaSummaryItem[];
  id?: string;
}

export function PriceCharts({ data, latest, areaSummary, id }: Props) {
  const [deal, setDeal] = useState<DealType>('SALE');

  const hasData = !DEALS.every((d) => (data[d.key]?.length ?? 0) === 0);
  if (!hasData) {
    return (
      <DetailSection id={id} titleId="chart-h" title="가격 흐름 그래프">
        <p className="text-sm text-muted">실거래 데이터가 없습니다.</p>
      </DetailSection>
    );
  }

  const points = data[deal] ?? [];
  const stats = deriveRangeStats(points);
  const rows = toChartRows(points);
  const color = DEALS.find((d) => d.key === deal)!.color;
  const lastIdx = rows.length - 1;
  const last = latest[deal];
  // 평형 보정 변동률은 매매 기준으로만 계산돼 있다(getAreaSummary). 최근 실거래와 같은 평형일 때만 쓴다.
  const areaTrend =
    deal === 'SALE' && last ? areaSummary.find((a) => a.area === last.pyeong) ?? null : null;
  const trendPct = areaTrend?.changePct12m ?? null;

  return (
    <DetailSection
      id={id}
      titleId="chart-h"
      title="가격 흐름 그래프"
      action={<SegmentedControl options={DEALS} value={deal} onChange={setDeal} ariaLabel="거래유형" />}
    >
      {stats ? (
        <>
          {/* 헤더 숫자 — 평형이 섞인 월평균이 아니라 실제 거래 1건 */}
          <div className="flex flex-wrap items-end gap-x-7 gap-y-3">
            <div>
              <p className="text-[13px] text-muted">최근 실거래</p>
              <p className="text-[26px] font-extrabold tracking-[-0.02em] text-ink tabular-nums">
                {last ? formatBillion(last.amountManwon) : '-'}
              </p>
              {last && (
                <p className="text-[13px] text-muted tabular-nums">
                  {last.pyeong}평{last.floor != null && ` · ${last.floor}층`} · {last.contractDate.replace(/-/g, '.')}
                </p>
              )}
            </div>

            {/* 변동률은 평형이 일치하고 표본이 2건 이상일 때만 (getAreaSummary 기준) */}
            {trendPct !== null && areaTrend ? (
              <div>
                <p className="text-[13px] text-muted">{areaTrend.area}평 12개월 변동</p>
                <span
                  className={`inline-block rounded-tag px-2 py-0.5 text-xs font-extrabold tabular-nums ${
                    trendPct >= 0 ? 'bg-sub-today-bg text-sub-today' : 'bg-sub-start-bg text-sub-start'
                  }`}
                >
                  {trendPct >= 0 ? '▲' : '▼'} {Math.abs(trendPct).toFixed(1)}%
                </span>
                <p className="text-[13px] text-muted tabular-nums">
                  표본 {areaTrend.count12m}건 · 직전 12개월 평균 대비
                </p>
              </div>
            ) : (
              <p className="text-[13px] text-muted">같은 평형 표본이 부족해 변동률은 표시하지 않습니다.</p>
            )}

            <div className="grid grid-cols-4 gap-x-[22px] gap-y-0.5 md:ml-auto">
              <Stat k="최고가" v={formatBillion(stats.high)} />
              <Stat k="최저가" v={formatBillion(stats.low)} />
              <Stat k="거래건수" v={`${stats.count}건`} />
              <Stat k="최근 거래" v={points[points.length - 1].month.replace('-', '.')} />
            </div>
          </div>

          {/* 그래프 */}
          <div className="mt-4">
            <ResponsiveContainer width="100%" height={220}>
              <ComposedChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id={`avgGrad-${deal}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={color} stopOpacity={0.18} />
                    <stop offset="100%" stopColor={color} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="var(--color-fill)" />
                <XAxis
                  dataKey="month"
                  tickFormatter={fmtMonth}
                  interval="preserveStartEnd"
                  minTickGap={48}
                  tick={{ fontSize: 12, fill: 'var(--color-muted)' }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  tickFormatter={(v) => formatBillion(Number(v))}
                  width={60}
                  tick={{ fontSize: 12, fill: 'var(--color-muted)' }}
                  tickLine={false}
                  axisLine={false}
                  domain={['dataMin', 'dataMax']}
                />
                <Tooltip
                  labelFormatter={(m) => fmtMonth(String(m))}
                  formatter={(val: unknown, name) =>
                    name === 'avg' ? [formatBillion(Number(val)), '평균'] : [null, null]
                  }
                />
                <Area
                  dataKey="band"
                  stroke="none"
                  fill={color}
                  fillOpacity={0.08}
                  isAnimationActive={false}
                />
                <Area
                  dataKey="avg"
                  stroke={color}
                  strokeWidth={2.5}
                  fill={`url(#avgGrad-${deal})`}
                  isAnimationActive={false}
                  dot={({ key, ...props }) => (
                    <EndDot key={key} {...props} color={color} lastIdx={lastIdx} />
                  )}
                  activeDot={{ r: 4 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
            <p className="mt-1.5 text-[13px] text-muted">
              진한 선 = 월평균(전 평형) · 옅은 음영 = 그 달의 최고~최저 거래 범위.
              평형을 구분하지 않은 평균이라 평형 구성이 달라지면 선도 함께 움직입니다.
            </p>
          </div>
        </>
      ) : (
        <p className="py-10 text-center text-sm text-muted">
          해당 유형의 거래 데이터가 없습니다.
        </p>
      )}

      {/* 비교 스트립 — 유형별 최근 실거래 1건(평형 병기). 여기서도 월평균을 쓰지 않는다. */}
      <div className="mt-4 grid grid-cols-3 gap-2 border-t border-fill pt-3">
        {DEALS.map((d) => {
          const l = latest[d.key];
          const on = d.key === deal;
          return (
            <button
              key={d.key}
              type="button"
              aria-pressed={on}
              onClick={() => setDeal(d.key)}
              className={`min-w-0 rounded-card p-2.5 text-left ${
                on ? 'bg-brand-soft shadow-[inset_0_0_0_1px_var(--color-brand-line)]' : 'bg-fill'
              }`}
            >
              <Badge tone={DEAL_TONE[d.key]}>{d.label}</Badge>
              <p className="mt-1.5">
                <span className="text-sm font-bold text-ink tabular-nums">
                  {l ? formatBillion(l.amountManwon) : '-'}
                </span>
                {l && <span className="ml-1 text-[13px] text-muted tabular-nums">{l.pyeong}평</span>}
              </p>
            </button>
          );
        })}
      </div>
    </DetailSection>
  );
}

function Stat({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <span className="block text-[13px] text-muted">{k}</span>
      <span className="text-sm font-bold text-ink tabular-nums">{v}</span>
    </div>
  );
}

function EndDot(props: { cx?: number; cy?: number; index?: number; color: string; lastIdx: number }) {
  const { cx, cy, index, color, lastIdx } = props;
  if (index !== lastIdx || cx == null || cy == null) return null;
  return <circle cx={cx} cy={cy} r={4.5} fill={color} stroke="var(--color-surface)" strokeWidth={2} />;
}
