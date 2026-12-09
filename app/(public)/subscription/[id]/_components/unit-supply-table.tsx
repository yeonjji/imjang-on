import { DetailSection } from '@/components/ui/detail-section';
import { formatBillion, formatPyeong } from '@/lib/format';
import { unitAreaBasis, areaBasisLabel } from '@/lib/subscription/unit-area-basis';
import type { SubscriptionUnit } from '@prisma/client';
import type { SpecialBreakdown } from '@/lib/subscription/apt-detail';
import type { AmountCorrection } from '@/lib/subscription/amount-corrections';

// area 컬럼은 어댑터가 SUPLY_AR(공급면적) ?? EXCLUSE_AR(전용면적)로 채워 행마다 기준이 다르다
// (실측: 공급 79.8% · 전용 12.3% · NULL 7.9%). 그래서 "전용면적"으로 일괄 표기하면 거짓이 되고,
// unitAreaBasis()로 판정한 기준을 셀마다 병기한다.
function areaCell(u: SubscriptionUnit): string {
  if (u.area == null) return '-';
  const label = areaBasisLabel(unitAreaBasis(u.rawJson));
  const pyeong = formatPyeong(Number(u.area));
  return label ? `${label} ${pyeong}` : pyeong;
}
function supply(n: number | null): string {
  return n != null && n > 0 ? `${n.toLocaleString('ko-KR')}세대` : '-';
}

// rental: 임대 공고는 금액을 '분양가'가 아니라 청약홈 원문 표기 '공급금액'으로 부른다(lib/subscription/rental.ts).
// perPyeong: 단위 id → 3.3㎡당 만원(APT 분양주택만, lib/subscription/apt-detail.ts). 하나라도 있으면 열을 연다.
// special: 모바일은 특공 유형별을 주택형 카드 안에 접어 둔다(데스크톱은 SpecialSupplyBreakdown 섹션).
// corrections: 공고문 기준으로 보정한 금액이 있으면 그 사실을 밝힌다.
export function UnitSupplyTable({
  units,
  rental = false,
  perPyeong = {},
  special = null,
  corrections = [],
}: {
  units: SubscriptionUnit[];
  rental?: boolean;
  perPyeong?: Record<string, number | null>;
  special?: SpecialBreakdown | null;
  corrections?: AmountCorrection[];
}) {
  if (units.length === 0) return null;
  const hasPerPyeong = units.some((u) => perPyeong[String(u.id)] != null);
  const ppText = (u: SubscriptionUnit) => {
    const v = perPyeong[String(u.id)];
    return v != null ? `${v.toLocaleString('ko-KR')}만원` : '-';
  };
  const specialRow = (u: SubscriptionUnit) => special?.rows.find((r) => r.houseType === (u.houseType ?? '-'));

  return (
    <DetailSection id="units" titleId="units-h" title="주택형별 공급">
      {/* 데스크톱: 테이블 */}
      <table className="hidden w-full text-sm sm:table">
        <thead>
          <tr className="border-b border-line text-left text-[13px] text-muted">
            <th className="px-2 py-2.5 font-semibold first:pl-0 last:pr-0">주택형</th>
            <th className="px-2 py-2.5 font-semibold first:pl-0 last:pr-0">면적</th>
            <th className="px-2 py-2.5 font-semibold first:pl-0 last:pr-0">일반공급</th>
            <th className="px-2 py-2.5 font-semibold first:pl-0 last:pr-0">특별공급</th>
            <th className="px-2 py-2.5 text-right font-semibold first:pl-0 last:pr-0">
              {rental ? '공급금액(최고)' : '분양가'}
            </th>
            {hasPerPyeong && <th className="px-2 py-2.5 text-right font-semibold first:pl-0 last:pr-0">3.3㎡당</th>}
          </tr>
        </thead>
        <tbody>
          {units.map((u) => (
            <tr key={String(u.id)} className="border-b border-fill last:border-0">
              <td className="whitespace-nowrap px-2 py-3 font-semibold text-ink tabular-nums first:pl-0 last:pr-0">
                {u.houseType ?? '-'}
              </td>
              <td className="whitespace-nowrap px-2 py-3 tabular-nums first:pl-0 last:pr-0">{areaCell(u)}</td>
              <td className="whitespace-nowrap px-2 py-3 tabular-nums first:pl-0 last:pr-0">{supply(u.generalSupply)}</td>
              <td className="whitespace-nowrap px-2 py-3 tabular-nums first:pl-0 last:pr-0">{supply(u.specialSupply)}</td>
              <td className="whitespace-nowrap px-2 py-3 text-right font-bold text-ink tabular-nums first:pl-0 last:pr-0">
                {formatBillion(u.topAmount)}
              </td>
              {hasPerPyeong && (
                <td className="whitespace-nowrap px-2 py-3 text-right font-semibold tabular-nums first:pl-0 last:pr-0">{ppText(u)}</td>
              )}
            </tr>
          ))}
        </tbody>
      </table>

      {/* 모바일: 카드 리스트 */}
      <ul className="sm:hidden">
        {units.map((u) => (
          <li key={String(u.id)} className="border-t border-fill py-3 first:border-t-0">
            <div className="flex items-center justify-between gap-2">
              <span className="break-keep font-semibold text-ink">
                {u.houseType ?? '-'}
              </span>
              <span className="whitespace-nowrap font-bold text-ink tabular-nums">
                {formatBillion(u.topAmount)}
              </span>
            </div>
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted tabular-nums">
              <span>{areaCell(u)}</span>
              <span>일반 {supply(u.generalSupply)}</span>
              <span>특별 {supply(u.specialSupply)}</span>
              {perPyeong[String(u.id)] != null && <span>3.3㎡당 {ppText(u)}</span>}
            </div>
            {special && specialRow(u) && (
              <details className="mt-2">
                <summary className="cursor-pointer py-1.5 text-[13px] font-bold text-brand">
                  특별공급 유형별 보기
                </summary>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-1 rounded-card bg-fill px-4 py-2.5 text-sm">
                  {special.columns.map((c, i) => (
                    <div key={c} className="flex justify-between gap-2">
                      <dt className="text-ink">{c}</dt>
                      <dd className="font-semibold text-ink tabular-nums">{specialRow(u)!.counts[i]}</dd>
                    </div>
                  ))}
                </dl>
              </details>
            )}
          </li>
        ))}
      </ul>

      {rental && (
        <p className="mt-4 rounded-card bg-fill px-4 py-2.5 text-sm text-ink">
          임대주택입니다. 공급금액은 청약홈에 실린 주택형별 최고 금액이며, 임대보증금·월 임대료·분양전환
          가격은 입주자모집 공고문에서 확인하세요.
        </p>
      )}

      {corrections.length > 0 && (
        <p className="mt-4 rounded-card bg-fill px-4 py-2.5 text-sm text-ink">
          {corrections.map((c) => c.houseType).join(', ')} 금액은 청약홈 원자료에{' '}
          {corrections.map((c) => c.sourceAmount.toLocaleString('ko-KR')).join(', ')}만원으로 실려 있으나,
          입주자모집 공고문을 확인해 바로잡은 값입니다.
        </p>
      )}

      {hasPerPyeong ? (
        // APT 분양주택은 면적이 전부 공급면적(SUPLY_AR 100%)이라 단가 기준이 하나로 맞는다.
        <p className="mt-3 text-[13px] text-muted">
          분양가는 주택형별 최고 공급금액입니다. 3.3㎡당은 최고 분양가를 공급면적(주거전용+주거공용)으로
          나눈 값이고, 층·호수별 실제 금액은 공고문에서 확인하세요.
        </p>
      ) : (
        // 면적 기준(공급/전용)이 주택형마다 달라 셀마다 병기했다는 걸 밝힌다.
        // 분양가·실거래 비교 시 면적당 단가를 내지 않는 이유이기도 하다(price-comparison.tsx 참고).
        <p className="mt-3 text-[13px] text-muted">
          면적은 공고 원자료에 실린 기준(공급 또는 전용)을 그대로 표기합니다. 주택형마다 기준이
          다를 수 있어, {rental ? '공급금액과' : '분양가와'} 실거래를 비교할 때 면적당 단가는 따로 계산하지 않았습니다.
        </p>
      )}
    </DetailSection>
  );
}
