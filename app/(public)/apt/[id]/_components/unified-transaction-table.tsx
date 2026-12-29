'use client';

import { useState, useTransition, useRef } from 'react';
import { DetailSection } from '@/components/ui/detail-section';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Pagination } from '@/components/ui/pagination';
import { SourceCaption } from '@/components/ui/source-caption';
import { formatBillion, formatPyeong } from '@/lib/format';
import { fetchUnifiedTxPage } from '../actions';
import type { UnifiedTxRow } from '@/lib/transaction';
import type { DealType } from '@prisma/client';

const PER_PAGE = 15;

const DEAL_LABEL: Record<DealType, string> = { SALE: '매매', JEONSE: '전세', WOLSE: '월세' };
const DEAL_COLOR: Record<DealType, string> = {
  SALE: 'bg-deal-sale-bg text-deal-sale',
  JEONSE: 'bg-deal-jeonse-bg text-deal-jeonse',
  WOLSE: 'bg-deal-monthly-bg text-deal-monthly',
};

function dealBadgeClass(dealType: DealType): string {
  return `inline-block whitespace-nowrap rounded-tag px-2 py-0.5 text-xs font-bold ${DEAL_COLOR[dealType]}`;
}

// 해제 거래: 회색 테두리 배지로 거래유형 배지(색)와 구분한다. 행 글자는 흐리게 하지 않고 금액만 취소선.
const CANCELLED_BADGE =
  'ml-1 inline-block whitespace-nowrap rounded-tag border border-line bg-fill px-2 py-0.5 text-xs font-bold text-ink-sub';
const CANCELLED_NOTE = '계약 후 해제 신고된 거래예요. 시세·평균·거래 건수 통계에는 넣지 않아요.';
const NO_CANCELLED: Record<DealType, number> = { SALE: 0, JEONSE: 0, WOLSE: 0 };

function CancelledBadge() {
  return <span data-cancelled-badge className={CANCELLED_BADGE}>해제</span>;
}

function Price({ row }: { row: UnifiedTxRow }) {
  const text = formatPrice(row);
  return row.cancelled ? <s className="text-muted">{text}</s> : <>{text}</>;
}

function formatPrice(row: UnifiedTxRow): string {
  if (row.dealType === 'SALE') return formatBillion(row.dealAmount);
  if (row.dealType === 'JEONSE') return formatBillion(row.deposit);
  if (row.deposit != null)
    return `보 ${formatBillion(row.deposit)} / 월 ${Number(row.monthlyRent ?? 0).toLocaleString('ko-KR')}만`;
  return '-';
}

type DealTab = 'ALL' | DealType;

const TABS: { key: DealTab; label: string }[] = [
  { key: 'ALL', label: '전체' },
  { key: 'SALE', label: '매매' },
  { key: 'JEONSE', label: '전세' },
  { key: 'WOLSE', label: '월세' },
];

export function UnifiedTransactionTable({
  propertyId,
  initialRows,
  counts,
  cancelledCounts = NO_CANCELLED,
  id,
}: {
  propertyId: string;
  initialRows: UnifiedTxRow[];
  /** 거래유형별 전체 건수(해제 포함 — 표에 보이는 행과 같은 기준). */
  counts: Record<DealType, number>;
  /** 거래유형별 해제 건수. 0이면 정상·해제 구분 표시를 하지 않는다. */
  cancelledCounts?: Record<DealType, number>;
  id?: string;
}) {
  const [tab, setTab] = useState<DealTab>('ALL');
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<UnifiedTxRow[]>(initialRows);
  const [pending, startTransition] = useTransition();
  const ref = useRef<HTMLElement>(null);

  const totalCount = tab === 'ALL' ? counts.SALE + counts.JEONSE + counts.WOLSE : counts[tab];
  const cancelledCount =
    tab === 'ALL' ? cancelledCounts.SALE + cancelledCounts.JEONSE + cancelledCounts.WOLSE : cancelledCounts[tab];
  const activeLabel = TABS.find((t) => t.key === tab)!.label;
  // 범례는 지금 보이는 행에 해제 거래가 있을 때만.
  const showNote = rows.some((r) => r.cancelled);

  function changeTab(next: DealTab) {
    if (next === tab) return;
    setTab(next);
    startTransition(async () => {
      const data = await fetchUnifiedTxPage(BigInt(propertyId), 1, next === 'ALL' ? undefined : next);
      setRows(data.rows);
      setPage(1);
    });
  }

  async function goTo(newPage: number) {
    startTransition(async () => {
      const data = await fetchUnifiedTxPage(
        BigInt(propertyId),
        newPage,
        tab === 'ALL' ? undefined : tab,
      );
      setRows(data.rows);
      setPage(newPage);
      ref.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    });
  }

  return (
    <DetailSection
      ref={ref}
      id={id}
      titleId="transactions-h"
      title="최근 실거래 내역"
      caption={
        <span className="tabular-nums">
          ({activeLabel} {totalCount}건
          {cancelledCount > 0 && ` · 정상 ${totalCount - cancelledCount}건 · 해제 ${cancelledCount}건`})
        </span>
      }
      action={<SegmentedControl options={TABS} value={tab} onChange={changeTab} ariaLabel="거래유형" disabled={pending} />}
    >
      {totalCount === 0 ? (
        <p className="text-sm text-muted">거래 내역이 없습니다.</p>
      ) : (
        <>
          {/* 한 벌 마크업: 태블릿 이상은 표, 모바일은 CSS로 카드(1줄 유형·계약일 / 2줄 평형·층 / 3줄 거래가) */}
          <table role="table" className="w-full tabular-nums sm:text-sm max-sm:block">
            <thead role="rowgroup" className="max-sm:sr-only">
              <tr role="row">
                <th role="columnheader" className="border-b border-line px-1.5 py-[9px] text-left text-[13px] font-semibold text-muted">유형</th>
                <th role="columnheader" className="border-b border-line px-1.5 py-[9px] text-left text-[13px] font-semibold text-muted">계약일</th>
                <th role="columnheader" className="border-b border-line px-1.5 py-[9px] text-left text-[13px] font-semibold text-muted">평형</th>
                <th role="columnheader" className="border-b border-line px-1.5 py-[9px] text-left text-[13px] font-semibold text-muted">층</th>
                <th role="columnheader" className="border-b border-line px-1.5 py-[9px] text-right text-[13px] font-semibold text-muted">거래가</th>
              </tr>
            </thead>
            <tbody role="rowgroup" className="max-sm:block">
              {rows.map((r) => (
                <tr
                  key={r.id}
                  role="row"
                  className="max-sm:grid max-sm:grid-cols-[auto_1fr_auto] max-sm:border-b max-sm:border-fill max-sm:py-3 max-sm:first:pt-0 max-sm:last:border-b-0"
                >
                  <td role="cell" className="whitespace-nowrap sm:border-b sm:border-fill sm:px-1.5 sm:py-2.5 max-sm:col-span-2">
                    <span className={dealBadgeClass(r.dealType)}>{DEAL_LABEL[r.dealType]}</span>
                    {r.cancelled && <CancelledBadge />}
                  </td>
                  <td role="cell" className="whitespace-nowrap sm:border-b sm:border-fill sm:px-1.5 sm:py-2.5 max-sm:col-start-3 max-sm:self-center max-sm:justify-self-end max-sm:text-[13px] max-sm:text-muted">{r.contractDate}</td>
                  <td role="cell" className="whitespace-nowrap sm:border-b sm:border-fill sm:px-1.5 sm:py-2.5 max-sm:col-start-1 max-sm:mt-1.5 max-sm:text-[13px] max-sm:text-muted">{formatPyeong(r.exclusiveArea)}</td>
                  <td role="cell" className="whitespace-nowrap sm:border-b sm:border-fill sm:px-1.5 sm:py-2.5 max-sm:col-span-2 max-sm:col-start-2 max-sm:mt-1.5 max-sm:whitespace-pre max-sm:text-[13px] max-sm:text-muted max-sm:before:content-['_·_']">{r.floor ? `${r.floor}층` : '-'}</td>
                  <td role="cell" className="sm:border-b sm:border-fill sm:px-1.5 sm:py-2.5 text-right font-bold text-ink max-sm:col-span-3 max-sm:mt-0.5 max-sm:text-left"><Price row={r} /></td>
                </tr>
              ))}
            </tbody>
          </table>

          {showNote && (
            <p className="flex items-start gap-1.5 border-t border-fill pt-2.5 text-sm text-muted">
              <span className={`${CANCELLED_BADGE} ml-0 shrink-0`}>해제</span>
              <span>{CANCELLED_NOTE}</span>
            </p>
          )}
          <div className="mt-1 border-t border-fill">
            <Pagination
              current={page}
              totalPages={Math.ceil(totalCount / PER_PAGE)}
              totalItems={totalCount}
              perPage={PER_PAGE}
              onChange={goTo}
              disabled={pending}
            />
          </div>
        </>
      )}
      <SourceCaption ids={['molit-rtms']} />
    </DetailSection>
  );
}
