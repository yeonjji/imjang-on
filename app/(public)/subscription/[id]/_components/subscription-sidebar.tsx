import { Badge } from '@/components/ui/badge';
import { formatDate, formatMoveInYm } from '@/lib/format';
import { externalHref } from '@/lib/external-href';
import type { SubscriptionDetail } from '@/lib/subscription';

const SIDEBAR_BLOCK = 'border-y border-line bg-surface md:rounded-section md:border';
const BLOCK_PAD = 'px-4 py-4 md:p-[18px]';
const ROW = 'flex items-start justify-between gap-3 border-t border-fill py-3 text-sm first:border-t-0';

export function SubscriptionSidebar({ notice }: { notice: SubscriptionDetail }) {
  const info: { label: string; value: string }[] = [
    { label: '총 공급', value: notice.totalSupply ? `${notice.totalSupply.toLocaleString('ko-KR')}세대` : '-' },
    {
      label: '접수기간',
      value:
        notice.receiptBegin || notice.receiptEnd
          ? `${formatDate(notice.receiptBegin)} ~ ${formatDate(notice.receiptEnd)}`
          : '-',
    },
    { label: '당첨발표', value: formatDate(notice.winnerDate) },
    { label: '입주예정', value: formatMoveInYm(notice.moveInYm) },
  ];
  if (notice.tel) info.push({ label: '문의', value: notice.tel });

  return (
    <div className="sticky top-24 mt-2.5 flex flex-col gap-2.5 lg:mt-0 lg:gap-3">
      <div className={`${SIDEBAR_BLOCK} ${BLOCK_PAD}`}>
        <div className="flex items-center justify-between">
          <h3 className="text-[15px] font-bold text-ink">청약 정보</h3>
          <Badge tone="neutral">{notice.source === 'LH_PRESUB' ? 'LH' : '청약홈'}</Badge>
        </div>
        <ul className="mt-2">
          {info.map((i) => (
            <li key={i.label} className={ROW}>
              <span className="shrink-0 text-[13px] text-muted">{i.label}</span>
              <span className="break-keep text-right font-bold text-ink tabular-nums">{i.value}</span>
            </li>
          ))}
        </ul>
      </div>

      {(notice.noticeUrl || notice.homepage) && (
        <div className={`${SIDEBAR_BLOCK} ${BLOCK_PAD}`}>
          <h3 className="text-[15px] font-bold text-ink">공고 바로가기</h3>
          <div className="mt-2.5 flex flex-col gap-2">
            {notice.noticeUrl && (
              <a
                href={externalHref(notice.noticeUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="block rounded-field bg-brand px-4 py-3 text-center text-sm font-bold text-white transition-colors hover:bg-brand-strong"
              >
                공고문 원문 보기
              </a>
            )}
            {notice.homepage && (
              <a
                href={externalHref(notice.homepage)}
                target="_blank"
                rel="noopener noreferrer"
                className="block rounded-field border border-line bg-surface px-4 py-3 text-center text-sm font-bold text-ink transition-colors hover:bg-fill"
              >
                분양 홈페이지
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
