'use client';

import { useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';
import {
  regionRowFor,
  estimateLoanCap,
  targetMatches,
  type JeonseProductLite,
  type RegionLimitLite,
} from '@/lib/jeonse/match';
import { reqTargetLabel, prodKindLabel, formatWon } from '@/lib/jeonse/labels';
import { cn } from '@/lib/cn';
import { Badge } from '@/components/ui/badge';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Block } from '@/components/ui/block';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import {
  FILTER_FIELD_CLASS,
  FILTER_GROUP_CLASS,
  FILTER_TITLE_CLASS,
  MOBILE_FILTER_BAR_CLASS,
  MobileFilterButton,
} from '@/app/(public)/_components/facility-filter';
import { FinanceListShell } from '../../finance/_components/finance-list-shell';

interface SidoItem {
  code: string;
  sido: string;
  fullName: string;
}
interface SigunguItem {
  sido: string;
  sigungu: string | null;
  sigunguCode: string | null;
}

interface Row {
  product: JeonseProductLite;
  regionMaxDeposit: number | null;
  within: boolean | null; // 보증금이 지역 한도 이내인가(지역·보증금 모두 입력 시에만)
  estMaxLoanAmt: number | null; // 한도 상한(보증금 입력 시)
}

const TARGETS = [
  { value: 'all', label: '전체' },
  { value: 'youth', label: '청년' },
  { value: 'newlywed', label: '신혼부부' },
] as const;

export function JeonseFinder({
  products,
  regions,
  sidoList,
  sigungus,
  children,
}: {
  products: JeonseProductLite[];
  regions: RegionLimitLite[];
  sidoList: SidoItem[];
  sigungus: SigunguItem[];
  children?: ReactNode;
}) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sidoCode, setSidoCode] = useState('');
  const [sigunguCode, setSigunguCode] = useState('');
  const [depositMan, setDepositMan] = useState('');
  const [target, setTarget] = useState<'all' | 'youth' | 'newlywed'>('all');
  const [query, setQuery] = useState('');

  const sidoFullName = useMemo(() => sidoList.find((s) => s.code === sidoCode)?.fullName ?? '', [sidoList, sidoCode]);
  const sigunguOptions = useMemo(
    () => sigungus.filter((g) => g.sido === sidoFullName && g.sigunguCode),
    [sigungus, sidoFullName],
  );

  const lawdCd = sigunguCode ? `${sigunguCode}00000` : sidoCode;
  const depositWon = (Number(depositMan) || 0) * 10_000;

  const rows = useMemo<Row[]>(() => {
    const q = query.trim();
    let list = products;
    if (q) list = list.filter((p) => p.rcmdProdNm.includes(q));
    if (target !== 'all') list = list.filter((p) => targetMatches(p.grntReqTrgtDvcd, target));

    let out: Row[];
    if (lawdCd) {
      out = [];
      for (const p of list) {
        const row = regionRowFor(regions, p.grntDvcd, lawdCd);
        if (!row) continue; // 선택 지역에서 제공 안 하는 상품 제외
        out.push({
          product: p,
          regionMaxDeposit: row.maxRentGrntAmt,
          within: depositWon > 0 ? depositWon <= row.maxRentGrntAmt : null,
          estMaxLoanAmt: depositWon > 0 ? estimateLoanCap(depositWon, p) : null,
        });
      }
    } else {
      out = list.map((p) => ({
        product: p,
        regionMaxDeposit: null,
        within: null,
        estMaxLoanAmt: depositWon > 0 ? estimateLoanCap(depositWon, p) : null,
      }));
    }

    const amt = (r: Row) => r.estMaxLoanAmt ?? r.product.maxLoanLmtAmt ?? 0;
    out.sort((a, b) => Number(b.within ?? false) - Number(a.within ?? false) || amt(b) - amt(a));
    return out;
  }, [products, regions, query, target, lawdCd, depositWon]);

  const eligibleCount = rows.filter((r) => r.within === true).length;
  const showRegionDepositHint = lawdCd !== '' && depositWon > 0;

  const fields = (
    <JeonseFilterFields
      sidoList={sidoList}
      sigunguOptions={sigunguOptions}
      sidoCode={sidoCode}
      sigunguCode={sigunguCode}
      depositMan={depositMan}
      depositWon={depositWon}
      target={target}
      query={query}
      onSido={(v) => {
        setSidoCode(v);
        setSigunguCode('');
      }}
      onSigungu={setSigunguCode}
      onDeposit={setDepositMan}
      onTarget={setTarget}
      onQuery={setQuery}
    />
  );
  const activeCount =
    [sidoCode, sigunguCode, depositMan, query.trim()].filter(Boolean).length + (target !== 'all' ? 1 : 0);

  return (
    <FinanceListShell
      mobileFilter={
        <div className={MOBILE_FILTER_BAR_CLASS}>
          <MobileFilterButton activeCount={activeCount} onClick={() => setSheetOpen(true)} />
          <BottomSheet
            open={sheetOpen}
            onOpenChange={setSheetOpen}
            title="필터"
            footer={
              <Button onClick={() => setSheetOpen(false)} className="w-full">
                조회
              </Button>
            }
          >
            {fields}
          </BottomSheet>
        </div>
      }
      filterPanel={fields}
    >
      <p className="px-4 pb-2 pt-3 text-sm text-ink-sub md:px-0 md:pb-3 md:pt-0 md:text-base">
        {showRegionDepositHint ? (
          <>
            신청 가능 <strong className="font-bold text-ink tabular-nums">{eligibleCount}</strong>개
            {rows.length - eligibleCount > 0 && <> · 보증금 한도 초과 {rows.length - eligibleCount}개</>}
          </>
        ) : (
          <>
            전체 <strong className="font-bold text-ink tabular-nums">{rows.length}</strong>개 상품
            {lawdCd && ' (선택 지역 제공)'}
          </>
        )}
      </p>

      {rows.length === 0 ? (
        <Block className="border-y border-line bg-surface px-4 py-12 text-center text-sm text-muted">
          조건에 맞는 보증상품이 없습니다. 지역·대상 조건을 넓혀 보세요.
        </Block>
      ) : (
        <Block className="border-y border-line bg-surface md:overflow-hidden">
          {rows.map((r) => (
            <ResultRow key={r.product.grntDvcd} row={r} />
          ))}
        </Block>
      )}

      <p className="mx-4 mt-3 rounded-field bg-fill-subtle px-4 py-3 text-[13px] leading-relaxed text-muted md:mx-0">
        한도 상한은 ‘임차보증금 × 상품별 한도비율’로 계산한 <strong>상품 기준 최대치</strong>입니다. 실제 보증·대출
        한도는 소득·부채 등 개인 상황에 따라 낮아질 수 있으며, 정확한 금액은 각 상품 안내(HF)에서 확인하세요.
      </p>
      {children}
    </FinanceListShell>
  );
}

function JeonseFilterFields({
  sidoList,
  sigunguOptions,
  sidoCode,
  sigunguCode,
  depositMan,
  depositWon,
  target,
  query,
  onSido,
  onSigungu,
  onDeposit,
  onTarget,
  onQuery,
}: {
  sidoList: SidoItem[];
  sigunguOptions: SigunguItem[];
  sidoCode: string;
  sigunguCode: string;
  depositMan: string;
  depositWon: number;
  target: 'all' | 'youth' | 'newlywed';
  query: string;
  onSido: (v: string) => void;
  onSigungu: (v: string) => void;
  onDeposit: (v: string) => void;
  onTarget: (v: 'all' | 'youth' | 'newlywed') => void;
  onQuery: (v: string) => void;
}) {
  return (
    <div>
      <div className={FILTER_GROUP_CLASS}>
        <input
          type="text"
          aria-label="상품명 검색"
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          placeholder="상품명 검색 (예: 청년, 신혼)"
          className={cn(FILTER_FIELD_CLASS, 'placeholder:text-muted')}
        />
      </div>

      <label className={cn(FILTER_GROUP_CLASS, 'block')}>
        <span className={FILTER_TITLE_CLASS}>지역(시도)</span>
        <select value={sidoCode} onChange={(e) => onSido(e.target.value)} className={cn(FILTER_FIELD_CLASS, 'mt-2')}>
          <option value="">시도 전체</option>
          {sidoList.map((s) => (
            <option key={s.code} value={s.code}>
              {s.fullName}
            </option>
          ))}
        </select>
      </label>

      <label className={cn(FILTER_GROUP_CLASS, 'block')}>
        <span className={FILTER_TITLE_CLASS}>시군구(선택)</span>
        <select
          value={sigunguCode}
          onChange={(e) => onSigungu(e.target.value)}
          disabled={!sidoCode}
          className={cn(FILTER_FIELD_CLASS, 'mt-2 disabled:opacity-50')}
        >
          <option value="">시군구 전체</option>
          {sigunguOptions.map((g) => (
            <option key={g.sigunguCode!} value={g.sigunguCode!}>
              {g.sigungu}
            </option>
          ))}
        </select>
      </label>

      <label className={cn(FILTER_GROUP_CLASS, 'block')}>
        <span className={FILTER_TITLE_CLASS}>전세보증금(만원)</span>
        <input
          type="number"
          inputMode="numeric"
          value={depositMan}
          onChange={(e) => onDeposit(e.target.value)}
          placeholder="예: 20000"
          className={cn(FILTER_FIELD_CLASS, 'mt-2')}
        />
        <span className="mt-1.5 block text-[13px] text-muted tabular-nums">
          {depositWon > 0 ? formatWon(depositWon) : ' '}
        </span>
      </label>

      <div className={FILTER_GROUP_CLASS}>
        <h3 className={FILTER_TITLE_CLASS}>대상</h3>
        <div role="group" aria-label="대상" className="mt-2 flex flex-wrap gap-1.5">
          {TARGETS.map((t) => (
            <Chip key={t.value} active={target === t.value} onClick={() => onTarget(t.value)}>
              {t.label}
            </Chip>
          ))}
        </div>
      </div>
    </div>
  );
}

function ResultRow({ row }: { row: Row }) {
  const p = row.product;
  const target = reqTargetLabel(p.grntReqTrgtDvcd);
  const kind = prodKindLabel(p.rcmdGrntProdDvcd);
  const limitLabel = row.estMaxLoanAmt != null ? '한도 상한(상품 기준)' : '상품 최대한도';
  const limitVal =
    row.estMaxLoanAmt != null
      ? formatWon(row.estMaxLoanAmt)
      : p.maxLoanLmtAmt != null
        ? formatWon(p.maxLoanLmtAmt)
        : '—';
  const metrics: { label: string; value: string }[] = [{ label: limitLabel, value: limitVal }];
  if (row.regionMaxDeposit != null) metrics.push({ label: '지역 최대 보증금', value: formatWon(row.regionMaxDeposit) });
  metrics.push({ label: '예상 보증료율', value: p.exptGrfeRateCont ?? '—' });

  return (
    <Link
      href={`/jeonse-guarantee/${p.grntDvcd}`}
      className="block border-t border-fill px-4 py-4 first:border-t-0 hover:bg-fill-subtle md:px-6 md:py-[18px]"
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <h3 className="min-w-0 break-words text-base font-bold text-ink md:text-[17px]">{p.rcmdProdNm}</h3>
        {kind && <Badge tone="neutral">{kind}</Badge>}
        {target && target !== '전체' && <Badge tone="neutral">{target}</Badge>}
        {row.within === true && (
          <Badge tone="sub-start" className="ml-auto">
            신청 가능
          </Badge>
        )}
        {row.within === false && (
          <Badge tone="sub-d1" className="ml-auto">
            지역 한도 초과
          </Badge>
        )}
      </div>
      <dl className="mt-2 flex flex-wrap gap-x-6 gap-y-1.5">
        {metrics.map((m) => (
          <div key={m.label}>
            <dt className="text-[13px] font-medium text-muted">{m.label}</dt>
            <dd className="break-keep text-[15px] font-bold text-ink tabular-nums">{m.value}</dd>
          </div>
        ))}
      </dl>
    </Link>
  );
}
