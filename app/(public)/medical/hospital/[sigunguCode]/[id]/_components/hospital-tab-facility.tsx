import type { HospitalWithRelations } from '@/lib/hospital';
import { hospitalVisibleBeds } from '@/lib/hospital/display';


interface Props {
  facility: HospitalWithRelations['facility'];
  equipment: HospitalWithRelations['equipment'];
  mealSurcharges: HospitalWithRelations['mealSurcharges'];
}

export function HospitalTabFacility({ facility, equipment, mealSurcharges }: Props) {
  if (!facility && !equipment.length && !mealSurcharges.length) {
    return <p className="py-8 text-center text-sm text-muted">시설·장비 정보가 등록되어 있지 않습니다.</p>;
  }
  return (
    <div className="flex flex-col gap-6">
      {facility && (
        <section>
          {facility.foundTypeName && (
            <p className="mb-3 text-sm text-muted">
              설립구분: <span className="font-semibold text-ink">{facility.foundTypeName}</span>
            </p>
          )}
          <h3 className="mb-2 text-[15px] font-bold text-ink">병상 현황</h3>
          <div>
            {hospitalVisibleBeds(facility).map(r => (
              <div key={r.key} className="flex items-center justify-between gap-3 border-t border-fill py-2.5 text-sm first:border-t-0">
                <span className="min-w-0 break-words text-ink-sub">{r.label}</span>
                <span className="shrink-0 text-right font-semibold text-ink">{(facility[r.key] as number).toLocaleString()}개</span>
              </div>
            ))}
          </div>
        </section>
      )}
      {equipment.length > 0 && (
        <section>
          <h3 className="mb-2 text-[15px] font-bold text-ink">의료장비 ({equipment.length}종)</h3>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {equipment.map(e => (
              <div key={String(e.id)} className="flex min-w-0 items-center justify-between gap-2 rounded-card border border-fill px-3.5 py-2.5 text-sm">
                <span className="min-w-0 break-words">{e.equipName}</span>
                {e.equipCount != null && <span className="text-[13px] text-muted tabular-nums">{e.equipCount}대</span>}
              </div>
            ))}
          </div>
        </section>
      )}
      {mealSurcharges.length > 0 && (
        <section>
          <h3 className="mb-2 text-[15px] font-bold text-ink">식대가산</h3>
          <div className="flex flex-col">
            {mealSurcharges.map(m => (
              <div key={String(m.id)} className="flex items-center justify-between gap-3 border-t border-fill py-2.5 text-sm first:border-t-0">
                <span className="min-w-0 break-words text-ink-sub">{m.typeName}</span>
                {m.treatmentGrade && <span className="min-w-0 break-words text-right font-semibold text-ink">{m.treatmentGrade}</span>}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
