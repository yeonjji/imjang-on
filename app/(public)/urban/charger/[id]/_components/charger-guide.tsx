import { DetailSection } from '@/components/ui/detail-section';
import { INFO_ROW, INFO_LABEL, INFO_VALUE, TILE, TILE_LABEL } from '@/app/(public)/_components/facility-detail-ui';
import { chargerGuideItems, type ChargerGuideRaw } from '@/lib/urban/charger-display';


export function ChargerGuide({
  raw,
  units,
}: {
  raw: ChargerGuideRaw;
  units: { outputKw?: number | null; installYear?: number | null }[];
}) {
  const { tiles, rows: shownRows } = chargerGuideItems(raw, units);
  if (tiles.length === 0 && shownRows.length === 0) return null;

  return (
    <DetailSection id="guide" titleId="guide-h" title="이용 안내">
      {tiles.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {tiles.map((t) => (
            <div key={t.label} className={TILE}>
              <p className={TILE_LABEL}>{t.label}</p>
              <p className="text-base font-extrabold text-ink">{t.value}</p>
            </div>
          ))}
        </div>
      )}
      {shownRows.length > 0 && (
        <dl className="mt-4 grid grid-cols-1 sm:grid-cols-2 sm:gap-x-8">
          {shownRows.map(([k, v]) => (
            <div key={k} className={INFO_ROW}>
              <dt className={INFO_LABEL}>{k}</dt>
              <dd className={INFO_VALUE}>{v}</dd>
            </div>
          ))}
        </dl>
      )}
    </DetailSection>
  );
}
