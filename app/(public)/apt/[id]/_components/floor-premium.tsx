import { DetailSection } from '@/components/ui/detail-section';
import type { FloorPremium } from '@/lib/transaction';

export function FloorPremiumView({ data, id }: { data: FloorPremium | null; id?: string }) {
  if (!data) return null;
  const pct = Math.round(data.pctPerFloor * 10) / 10;
  const up = pct >= 0;

  return (
    <DetailSection id={id} titleId="floor-premium-h" title="층별 프리미엄">
      <p className="text-sm leading-relaxed text-ink md:text-[15px]">
        이 단지 <b className="text-brand-strong tabular-nums">{data.pyeong}평</b>은 한 층 높아질수록 ㎡당 실거래가가 평균{' '}
        <b className="text-brand-strong tabular-nums">
          <span aria-hidden="true">{up ? '▲' : '▼'}</span>{' '}
          <span className="sr-only">{up ? '상승 ' : '하락 '}</span>
          {Math.abs(pct).toFixed(1)}%
        </b>{' '}
        {up ? '높습니다' : '낮습니다'}.
      </p>
      <p className="mt-2 text-[13px] text-muted tabular-nums">
        매매 {data.n}건 선형회귀 · 설명력 R²={data.r2.toFixed(2)}
      </p>
    </DetailSection>
  );
}
