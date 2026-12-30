import { SourceCaption } from '@/components/ui/source-caption';
import { nearestStationLine } from '@/lib/subway/format';
import type { NearbySubwayResult } from '@/lib/subway/nearby';

// app/(public)/_components/facility-detail-ui.ts 의 INFO_* 와 같은 값(components/ui는 app/을 import하지 않는다)
const INFO_GRID = 'grid grid-cols-1 sm:grid-cols-2 sm:gap-x-8';
const INFO_ROW = 'flex min-w-0 items-baseline justify-between gap-3 border-t border-fill py-3 text-sm first:border-t-0 sm:[&:nth-child(2)]:border-t-0';
const INFO_LABEL = 'shrink-0 text-ink-sub';
const INFO_VALUE = 'min-w-0 break-words text-right font-semibold text-ink';

export function LocationFacts({
  address,
  subway,
  showAddress = true,
}: {
  address: string;
  subway: NearbySubwayResult | null;
  showAddress?: boolean;
}) {
  const station = subway ? nearestStationLine(subway) : null;
  if (!showAddress && !station) return null;
  return (
    <div className="mt-4">
      <dl className={INFO_GRID}>
        {showAddress && (
          <div className={INFO_ROW}>
            <dt className={INFO_LABEL}>주소</dt>
            <dd className={INFO_VALUE}>{address}</dd>
          </div>
        )}
        {station && (
          <div className={INFO_ROW}>
            <dt className={INFO_LABEL}>가까운 역</dt>
            <dd className={INFO_VALUE}>{station}</dd>
          </div>
        )}
      </dl>
      {station && <SourceCaption ids={['subway']} />}
    </div>
  );
}
