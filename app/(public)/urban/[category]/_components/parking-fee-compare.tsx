import { DetailSection } from '@/components/ui/detail-section';
import { TILE, TILE_LABEL, TILE_VALUE, TILE_TEXT, FOOT_NOTE } from '@/app/(public)/_components/facility-detail-ui';
import type { ParkingFeeComparison } from '@/lib/urban/parking-context';

const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;

export function ParkingFeeCompare({ cmp, scope }: { cmp: ParkingFeeComparison; scope: string }) {
  const tiles: { label: string; value: string; sub: string }[] = [];
  if (cmp.own30 !== null && cmp.median30 !== null) {
    tiles.push({ label: '30분 요금(환산)', value: won(cmp.own30), sub: `${scope} 유료 공영주차장 ${cmp.count30}곳 중앙값 ${won(cmp.median30)}` });
  }
  if (cmp.ownMonthly !== null && cmp.medianMonthly !== null) {
    tiles.push({ label: '월 정기권', value: won(cmp.ownMonthly), sub: `${scope} 공영주차장 ${cmp.countMonthly}곳 중앙값 ${won(cmp.medianMonthly)}` });
  }
  if (tiles.length === 0) return null;
  return (
    <DetailSection id="fee-compare" titleId="fee-compare-h" title="요금, 주변과 비교하면">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {tiles.map((t) => (
          <div key={t.label} className={TILE}>
            <p className={TILE_LABEL}>{t.label}</p>
            <p className={TILE_VALUE}>{t.value}</p>
            <p className={TILE_TEXT}>{t.sub}</p>
          </div>
        ))}
      </div>
      <p className={FOOT_NOTE}>
        기본시간 5~120분인 유료 공영주차장의 기본요금을 30분 기준으로 환산해 비교했습니다. 무료 주차장 제외, 1일 요금 제외.
      </p>
    </DetailSection>
  );
}
