'use client';

import { useState } from 'react';
import { cn } from '@/lib/cn';
import { DetailSection } from '@/components/ui/detail-section';
import {
  mergeUnitStatuses,
  type ChargerUnitPlain,
  type ChargerUnitStatus,
} from '@/lib/urban/ev-status-shared';

/** 충전 상태 점 색: 충전대기 2, 충전중 3, 통신이상·운영중지·점검중 1·4·5, 그 밖 회색. */
export function statDotClass(stat: string): string {
  if (stat === '2') return 'bg-deal-jeonse';
  if (stat === '3' || stat === '6') return 'bg-brand';
  if (stat === '1' || stat === '4' || stat === '5') return 'bg-danger';
  return 'bg-muted';
}

const CHGER_TYPE_LABELS: Record<string, string> = {
  '01': 'DC차데모',
  '02': 'AC완속',
  '03': 'DC차데모+AC3상',
  '04': 'DC콤보',
  '05': 'DC차데모+DC콤보',
  '06': 'DC차데모+AC3상+DC콤보',
  '07': 'AC3상',
};

type LoadState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'loaded'; statuses: ChargerUnitStatus[] }
  | { kind: 'error' };

interface Props {
  units: ChargerUnitPlain[];
  statId: string;
}

/**
 * 충전기 목록은 DB 값으로 바로 보여주고, 실시간 상태는 사용자가 버튼을 누를 때만 조회한다.
 * 렌더 시점 조회는 크롤러 방문마다 외부 API 일일 한도를 소모해 월간 수집을 막았다.
 */
export function ChargerStatusTable({ units, statId }: Props) {
  const [state, setState] = useState<LoadState>({ kind: 'idle' });

  async function load() {
    setState({ kind: 'loading' });
    try {
      const res = await fetch(`/api/ev-status?statId=${encodeURIComponent(statId)}`);
      if (!res.ok) throw new Error(String(res.status));
      const body = (await res.json()) as { statuses: ChargerUnitStatus[] };
      setState({ kind: 'loaded', statuses: body.statuses });
    } catch {
      setState({ kind: 'error' });
    }
  }

  const loaded = state.kind === 'loaded' && state.statuses.length > 0;
  const rows = mergeUnitStatuses(units, state.kind === 'loaded' ? state.statuses : []);
  const lastUpdated = state.kind === 'loaded' ? state.statuses.find((s) => s.lastTsdt)?.lastTsdt ?? null : null;
  const fast = units.filter((u) => u.isFast).length;

  return (
    <DetailSection
      id="status"
      titleId="status-h"
      title="충전기 현황"
      caption={loaded && lastUpdated ? `업데이트: ${lastUpdated}` : undefined}
    >
      <p className="mb-3 text-sm text-ink">
        충전기 {units.length}기 ({fast}급속 / {units.length - fast}완속)
      </p>

      <ul className="flex flex-col">
        {rows.map((r) => (
          <li key={r.chgerId} className="flex items-center justify-between gap-3 border-t border-fill py-2.5 text-sm first:border-t-0">
            <span className="font-medium">
              {r.chgerId}번 · {r.isFast ? '급속' : '완속'}
              <span className="ml-1 text-[13px] text-muted">({CHGER_TYPE_LABELS[r.chgerType] ?? r.chgerType})</span>
              {r.outputKw ? <span className="ml-1 text-[13px] text-muted">{r.outputKw}kW</span> : null}
            </span>
            {loaded && (
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden className={cn('size-2 shrink-0 rounded-full', statDotClass(r.stat))} />
                {r.statLabel}
              </span>
            )}
          </li>
        ))}
      </ul>

      <div className="mt-4">
        {state.kind !== 'loaded' && (
          <button
            type="button"
            onClick={load}
            disabled={state.kind === 'loading'}
            className="rounded-field bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-strong disabled:opacity-60"
          >
            {state.kind === 'loading' ? '불러오는 중…' : '현재 충전 상태 보기'}
          </button>
        )}
        {state.kind === 'error' && (
          <p className="mt-2 text-sm text-ink">환경부 충전소 서버에서 상태를 받아오지 못했습니다. 잠시 후 다시 시도해 주세요.</p>
        )}
        {state.kind === 'loaded' && state.statuses.length === 0 && (
          <p className="rounded-card bg-fill-subtle px-4 py-3 text-sm text-ink">
            환경부 충전소 정보에서 이 충전소의 현재 상태가 조회되지 않습니다. 운영이 중단되었거나 정보가 바뀌었을 수 있습니다.
          </p>
        )}
      </div>
    </DetailSection>
  );
}
