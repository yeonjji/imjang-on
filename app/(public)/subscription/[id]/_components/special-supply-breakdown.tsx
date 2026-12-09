import { DetailSection } from '@/components/ui/detail-section';
import { SourceCaption } from '@/components/ui/source-caption';
import type { SpecialBreakdown } from '@/lib/subscription/apt-detail';

/**
 * 특별공급 유형별 배정 세대수(청약홈 APT 주택형 정보). 데스크톱 전용 —
 * 모바일은 UnitSupplyTable 카드 안에 주택형마다 접어 둔다.
 */
export function SpecialSupplyBreakdown({ data }: { data: SpecialBreakdown | null }) {
  if (!data) return null;
  const cell = 'whitespace-nowrap px-2.5 py-2.5 text-right tabular-nums';

  return (
    <div className="hidden sm:block md:mt-9">
      <DetailSection
        id="special-supply"
        titleId="special-supply-h"
        title="특별공급 유형별 세대수"
        caption={`특별공급 합계 ${data.total.toLocaleString('ko-KR')}세대`}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-[13px] text-muted">
                <th className="py-2.5 pl-2 pr-2.5 text-left font-semibold">주택형</th>
                {data.columns.map((c) => (
                  <th key={c} className={`${cell} font-semibold`}>
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.rows.map((r) => (
                <tr key={r.houseType} className="border-b border-fill">
                  <td className="whitespace-nowrap py-2.5 pl-2 pr-2.5 font-semibold text-ink">{r.houseType}</td>
                  {r.counts.map((n, i) => (
                    <td key={data.columns[i]} className={cell}>
                      {n.toLocaleString('ko-KR')}
                    </td>
                  ))}
                </tr>
              ))}
              <tr className="bg-fill-subtle font-bold text-ink">
                <td className="py-2.5 pl-2 pr-2.5">합계</td>
                {data.totals.map((n, i) => (
                  <td key={data.columns[i]} className={cell}>
                    {n.toLocaleString('ko-KR')}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[13px] text-muted">
          청약홈이 공개한 유형별 배정 세대수입니다. 세대수가 0인 유형은 뺐습니다. 미달 물량은 다른 유형이나
          일반공급으로 넘어갈 수 있어, 최종 배정은 공고문을 확인하세요.
        </p>
        <SourceCaption ids={['applyhome']} />
      </DetailSection>
    </div>
  );
}
