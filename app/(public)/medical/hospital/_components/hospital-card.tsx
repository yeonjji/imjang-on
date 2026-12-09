import { Badge } from '@/components/ui/badge';
import type { HospitalListRow } from '@/lib/hospital';
import { FacilityRow } from '../../../_components/facility-row';

interface Props { hospital: HospitalListRow; }

const num = (n: number | string) => <b className="font-bold text-ink">{n}</b>;

export function HospitalCard({ hospital }: Props) {
  const href = `/medical/hospital/${hospital.sigunguCode}/${hospital.id}`;
  const er = hospital.detail?.erDayOpen === 'Y' || hospital.detail?.erNightOpen === 'Y';
  const parking = hospital.detail?.parkingCapacity ?? null;
  const deptCount = hospital._count?.depts ?? 0;
  const beds =
    (hospital.facility?.generalBedPremium ?? 0) + (hospital.facility?.generalBedNormal ?? 0);
  return (
    <FacilityRow
      href={href}
      title={hospital.name}
      tags={
        <>
          <Badge tone="neutral">{hospital.typeName}</Badge>
          {er && <Badge tone="brand">응급실 운영</Badge>}
        </>
      }
      meta={`${hospital.address}${hospital.tel ? ` · ${hospital.tel}` : ''}`}
      sub={
        hospital.totalDoctors || hospital.openedAt ? (
          <>
            {hospital.totalDoctors ? `의사 ${hospital.totalDoctors}명` : ''}
            {hospital.totalDoctors && hospital.openedAt ? ' · ' : ''}
            {hospital.openedAt ? `${new Date(hospital.openedAt).getUTCFullYear()}년 개원` : ''}
          </>
        ) : null
      }
      stats={[
        deptCount > 0 && <>진료과 {num(deptCount)}개</>,
        beds > 0 && <>일반병상 {num(beds)}개</>,
        parking != null && <>주차 {num(parking)}면</>,
      ]}
    />
  );
}
