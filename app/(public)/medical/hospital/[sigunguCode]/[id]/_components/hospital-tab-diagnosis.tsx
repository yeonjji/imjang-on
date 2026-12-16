import type { HospitalWithRelations } from '@/lib/hospital';
import { Badge } from '@/components/ui/badge';
import { TAG } from '@/app/(public)/_components/facility-detail-ui';
import { hospitalDoctorRows, sortDeptsBySpecialists, type DoctorCounts } from '@/lib/hospital/display';

interface Props {
  depts: HospitalWithRelations['depts'];
  staff: HospitalWithRelations['staff'];
  specialties: HospitalWithRelations['specialties'];
  specialTreatments: HospitalWithRelations['specialTreatments'];
  nursingGrades: HospitalWithRelations['nursingGrades'];
  doctors: { med: DoctorCounts; dent: DoctorCounts; kor: DoctorCounts; midwife: number | null };
}

export function HospitalTabDiagnosis({ depts, staff, specialties, specialTreatments, nursingGrades, doctors }: Props) {
  const doctorRows = hospitalDoctorRows(doctors);
  const hasMidwife = (doctors.midwife ?? 0) > 0;

  if (!depts.length && !staff.length && !specialties.length && !specialTreatments.length && !nursingGrades.length && doctorRows.length === 0 && !hasMidwife) {
    return <p className="py-8 text-center text-sm text-muted">진료 정보가 등록되어 있지 않습니다.</p>;
  }
  return (
    <div className="flex flex-col gap-6">
      {(doctorRows.length > 0 || hasMidwife) && (
        <section>
          <h3 className="mb-2 text-[15px] font-bold text-ink">의사 인력 (자격별)</h3>
          <div className="flex flex-col">
            {doctorRows.map(r => (
              <div key={r.label} className="flex items-center justify-between gap-3 border-t border-fill py-2.5 text-sm first:border-t-0">
                <span className="min-w-0 break-words text-ink-sub">{r.label}</span>
                <span className="min-w-0 break-words text-right font-semibold text-ink">{r.parts}</span>
              </div>
            ))}
            {hasMidwife && (
              <div className="flex items-center justify-between gap-3 border-t border-fill py-2.5 text-sm first:border-t-0">
                <span className="min-w-0 break-words text-ink-sub">조산사</span>
                <span className="min-w-0 break-words text-right font-semibold text-ink">{doctors.midwife}명</span>
              </div>
            )}
          </div>
        </section>
      )}
      {depts.length > 0 && (
        <section>
          <h3 className="mb-2 text-[15px] font-bold text-ink">진료과목 ({depts.length}개)</h3>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {sortDeptsBySpecialists(depts).map(d => (
              <div key={String(d.id)} className="flex min-w-0 items-center justify-between gap-2 rounded-card border border-fill px-3.5 py-2.5 text-sm">
                <span className="min-w-0 break-words">{d.deptName}</span>
                {d.specialistCount != null && (
                  <span className="text-[13px] text-muted tabular-nums">
                    전문의 {d.specialistCount}명
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
      {staff.length > 0 && (
        <section>
          <h3 className="mb-2 text-[15px] font-bold text-ink">의료진 구성</h3>
          <div className="flex flex-wrap gap-2">
            {staff.map(s => (
              <span key={String(s.id)} className={TAG}>
                {s.staffName}{s.staffCount != null ? ` ${s.staffCount}명` : ''}
              </span>
            ))}
          </div>
        </section>
      )}
      {specialties.length > 0 && (
        <section>
          <h3 className="mb-2 text-[15px] font-bold text-ink">특수클리닉</h3>
          <div className="flex flex-wrap gap-2">
            {specialties.map(s => (
              <Badge key={String(s.id)} tone="neutral">{s.searchName}</Badge>
            ))}
          </div>
        </section>
      )}
      {specialTreatments.length > 0 && (
        <section>
          <h3 className="mb-2 text-[15px] font-bold text-ink">특수치료</h3>
          <div className="flex flex-wrap gap-2">
            {specialTreatments.map(s => (
              <Badge key={String(s.id)} tone="neutral">{s.searchName}</Badge>
            ))}
          </div>
        </section>
      )}
      {nursingGrades.length > 0 && (
        <section>
          <h3 className="mb-2 text-[15px] font-bold text-ink">간호등급</h3>
          <div className="flex flex-col">
            {nursingGrades.map(n => (
              <div key={String(n.id)} className="flex items-center justify-between gap-3 border-t border-fill py-2.5 text-sm first:border-t-0">
                <span className="min-w-0 break-words text-ink-sub">{n.typeName}</span>
                {n.nursingGrade && <span className="min-w-0 break-words text-right font-semibold text-ink">{n.nursingGrade}등급</span>}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
