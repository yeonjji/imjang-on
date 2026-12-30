'use client';

import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import Link from 'next/link';
import { DetailSection } from '@/components/ui/detail-section';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { formatNearbyPrice, formatNearbyParts, type NearbyProperty, type NearbyTab } from '@/lib/nearby';
import type { AgeBaseline } from '@/lib/apt-region/compare';

const TABS: { key: NearbyTab; label: string }[] = [
  { key: 'ALL', label: '전체' },
  { key: 'SALE', label: '매매' },
  { key: 'JEONSE', label: '전세' },
  { key: 'WOLSE', label: '월세' },
];

export function NearbyPriceComparison({
  items,
  slug,
  id,
  baseline,
  limit,
}: {
  items: NearbyProperty[];
  slug: 'apt' | 'officetel' | 'villa';
  id?: string;
  /** 아파트만: 시군구 같은 면적대·같은 연식대 ㎡당 중간값 대비 이 단지 평형(lib/apt-region). */
  baseline?: AgeBaseline | null;
  /** 처음에 보일 단지 수. 넘기지 않으면 전부 표시. 나머지는 '더 보기'로 펼친다. */
  limit?: number;
}) {
  const [tab, setTab] = useState<NearbyTab>('ALL');
  const [expanded, setExpanded] = useState(false);
  const listRef = useRef<HTMLUListElement>(null);

  if (items.length === 0) return null;

  const shown = limit != null && !expanded ? items.slice(0, limit) : items;
  const hiddenCount = items.length - shown.length;

  return (
    <DetailSection
      id={id}
      titleId="nearby-h"
      title="주변 단지 실거래가 비교"
      action={<SegmentedControl options={TABS} value={tab} onChange={setTab} ariaLabel="거래유형" />}
    >
      {baseline && (
        <div className="mb-2">
          <p className="break-keep text-[13px] text-muted">
            같은 면적대 · 비슷한 연식({baseline.ageLabel}) {baseline.label} 아파트와 비교
          </p>
          <ul className="mt-1 flex flex-wrap gap-x-7 gap-y-1">
            {baseline.rows.map((r) => (
              <li key={r.pyeong}>
                <b className="text-[17px] font-bold text-ink tabular-nums md:text-lg">
                  {r.pyeong}평 {r.diffPct >= 0.5 ? '+' : r.diffPct <= -0.5 ? '−' : ''}
                  {Math.abs(Math.round(r.diffPct))}%
                </b>{' '}
                <span className="text-[13px] text-muted tabular-nums">
                  ㎡당 {Math.round(r.ppa).toLocaleString('ko-KR')}만원 · 지역 {Math.round(r.regionMedian).toLocaleString('ko-KR')}만원 ({r.regionCount.toLocaleString('ko-KR')}건)
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <ul ref={listRef}>
        {shown.map((it) => (
          <li key={it.id} className="border-t border-fill first:border-t-0">
            <Link prefetch={false} href={`/${slug}/${it.id}`} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="truncate text-[15px] font-bold text-ink">{it.name}</p>
                <p className="text-[13px] text-muted tabular-nums">
                  {it.region} · {it.distKm.toFixed(2)}km
                </p>
              </div>
              {tab === 'ALL' ? (
                <div className="shrink-0 text-right text-sm font-semibold text-ink tabular-nums">
                  {/* 한 벌: 모바일은 세로, sm 이상은 한 줄(구분점은 CSS) */}
                  <span className="flex flex-col items-end gap-0.5 sm:flex-row sm:items-baseline sm:gap-0">
                    {formatNearbyParts(it).map((p) => (
                      <span
                        key={p.label}
                        className="whitespace-nowrap sm:whitespace-pre sm:before:content-['_·_'] sm:first:before:content-none"
                      >
                        <span className="text-[13px] font-medium text-muted sm:text-sm sm:font-semibold sm:text-ink">
                          {p.label}{' '}
                        </span>
                        {p.value}
                      </span>
                    ))}
                  </span>
                </div>
              ) : (
                <p className="shrink-0 whitespace-nowrap text-right text-sm font-semibold text-ink tabular-nums">
                  {formatNearbyPrice(it, tab)}
                </p>
              )}
            </Link>
          </li>
        ))}
      </ul>
      {hiddenCount > 0 && (
        <button
          type="button"
          onClick={() => {
            // '더 보기'는 눌리면 사라져 포커스가 body로 떨어진다 — 새로 보이는 첫 단지 링크로 옮긴다.
            flushSync(() => setExpanded(true));
            listRef.current?.querySelectorAll('a')[shown.length]?.focus();
          }}
          className="mt-1 flex min-h-11 w-full items-center justify-center text-sm font-semibold text-brand"
        >
          주변 단지 {hiddenCount}곳 더 보기
        </button>
      )}
    </DetailSection>
  );
}
