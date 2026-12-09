import { DetailSection } from '@/components/ui/detail-section';
import { TILE, TILE_LABEL, TILE_VALUE, TILE_TEXT, FOOT_NOTE } from '@/app/(public)/_components/facility-detail-ui';
import type { PharmacyDong } from '@/lib/pharmacy/context';

interface Props {
  years: number | null;
  openedYear: number | null;
  dong: PharmacyDong | null;
  sundayClinics: number;
}

export function PharmacyNeighborhood({ years, openedYear, dong, sundayClinics }: Props) {
  const tiles: { label: string; value: string; sub?: string }[] = [];
  if (years !== null && openedYear !== null) tiles.push({ label: '영업 연차', value: `${years}년차`, sub: `${openedYear}년 개설` });
  if (dong) tiles.push({ label: '같은 동 약국', value: `${dong.dong} 약국 ${dong.count}곳`, sub: `개설 순 ${dong.openedRank}번째` });
  if (sundayClinics > 0) tiles.push({ label: '도보권 일요일 진료', value: `${sundayClinics}곳`, sub: '반경 500m 병·의원' });
  if (tiles.length === 0) return null;
  return (
    <DetailSection id="neighborhood" titleId="neighborhood-h" title="동네 속 이 약국">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {tiles.map((t) => (
          <div key={t.label} className={TILE}>
            <p className={TILE_LABEL}>{t.label}</p>
            <p className={`${TILE_VALUE} break-words`}>{t.value}</p>
            {t.sub && <p className={TILE_TEXT}>{t.sub}</p>}
          </div>
        ))}
      </div>
      {sundayClinics > 0 && (
        <p className={FOOT_NOTE}>일요일 진료 수는 진료시간을 공개한 병·의원 기준입니다.</p>
      )}
    </DetailSection>
  );
}
