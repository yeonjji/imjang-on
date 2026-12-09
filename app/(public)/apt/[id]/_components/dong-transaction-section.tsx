import Link from 'next/link';
import type { PropertyType } from '@prisma/client';
import { Badge, dealTypeTone } from '@/components/ui/badge';
import { DetailSection } from '@/components/ui/detail-section';
import { SourceCaption } from '@/components/ui/source-caption';
import type { DongTransaction } from '@/lib/transaction/dong';
import { formatDongDate, formatDongPrice } from '@/lib/transaction/dong-format';

const SLUG: Record<string, string> = {
  APARTMENT: 'apt',
  OFFICETEL: 'officetel',
  MULTIPLEX: 'villa',
  ROW_HOUSE: 'villa',
};

const DEAL_LABEL: Record<string, string> = { SALE: '매매', JEONSE: '전세', WOLSE: '월세' };

/**
 * 같은 동네의 최근 거래. 아래 「주변 단지 가격 비교」(반경 2km·거리순)와 다른 섹션이라
 * 제목에 정렬 기준을 밝혀 성격 차이를 드러낸다(스펙 §2).
 *
 * 5건 고정이고 「더 보기」를 두지 않는다. /list는 건물 목록이라 거기로 보내면 탐색의
 * 성격이 바뀐다(스펙 §6.8).
 */
export function DongTransactionSection({
  items,
  dongLabel,
  propertyType,
  id,
}: {
  items: DongTransaction[];
  dongLabel: string;
  propertyType: PropertyType;
  id?: string;
}) {
  if (items.length === 0) return null;

  const unitWord = propertyType === 'APARTMENT' ? '다른 단지' : '다른 건물';

  return (
    <DetailSection
      id={id}
      titleId="dong-h"
      title={`${dongLabel} 최근 거래`}
      caption={`같은 동네 ${unitWord}의 계약일순 내역입니다`}
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead>
            <tr className="border-b border-line text-left text-[13px] font-semibold text-muted">
              <th scope="col" className="py-2.5 font-semibold">계약일</th>
              <th scope="col" className="py-2.5 font-semibold">건물명</th>
              <th scope="col" className="py-2.5 font-semibold">전용면적</th>
              <th scope="col" className="py-2.5 font-semibold">거래유형</th>
              <th scope="col" className="py-2.5 text-right font-semibold">거래가</th>
              <th scope="col" className="py-2.5 text-right font-semibold">층</th>
            </tr>
          </thead>
          <tbody>
            {items.map((t) => (
              <tr key={t.id} className="border-b border-fill last:border-0">
                <td className="py-3 text-ink-sub tabular-nums">{formatDongDate(t.contractDate)}</td>
                <td className="py-3">
                  <Link prefetch={false}
                    href={`/${SLUG[t.propertyType] ?? 'apt'}/${t.propertyId}`}
                    className="break-words font-semibold text-ink hover:underline"
                  >
                    {t.propertyName}
                  </Link>
                </td>
                <td className="py-3 text-ink-sub tabular-nums">{Math.round(t.exclusiveArea)}㎡</td>
                <td className="py-3">
                  <Badge tone={dealTypeTone(t.dealType)}>{DEAL_LABEL[t.dealType]}</Badge>
                </td>
                <td className="py-3 text-right font-bold text-ink tabular-nums">
                  {formatDongPrice(t)}
                </td>
                <td className="py-3 text-right text-ink-sub tabular-nums">
                  {t.floor != null ? `${t.floor}층` : ''}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <SourceCaption ids={['molit-rtms']} />
    </DetailSection>
  );
}
