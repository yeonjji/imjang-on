'use client';
import { useState } from 'react';
import { Block } from '@/components/ui/block';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { HospitalTabDiagnosis } from './hospital-tab-diagnosis';
import { HospitalTabFacility } from './hospital-tab-facility';
import { HospitalTabOperation } from './hospital-tab-operation';
import type { HospitalWithRelations } from '@/lib/hospital';
import type { HoursView } from '@/lib/hospital/hours';

type TabKey = 'diagnosis' | 'facility' | 'operation';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'diagnosis', label: '🩺 진료정보' },
  { key: 'facility', label: '🏥 시설·장비' },
  { key: 'operation', label: '🕐 운영·교통' },
];

interface Props { hospital: HospitalWithRelations; hours: HoursView | null; }

export function HospitalTabs({ hospital, hours }: Props) {
  const [active, setActive] = useState<TabKey>('diagnosis');
  return (
    <Block standalone className="md:mt-9 md:first:mt-0 md:p-6">
      <SegmentedControl ariaLabel="병원 정보" options={TABS} value={active} onChange={setActive} className="mb-4" />
      <div hidden={active !== 'diagnosis'}>
        <HospitalTabDiagnosis
          depts={hospital.depts}
          staff={hospital.staff}
          specialties={hospital.specialties}
          specialTreatments={hospital.specialTreatments}
          nursingGrades={hospital.nursingGrades}
          doctors={{
            med: { general: hospital.drMedGeneral, intern: hospital.drMedIntern, resident: hospital.drMedResident, specialist: hospital.drMedSpecialist },
            dent: { general: hospital.drDentGeneral, intern: hospital.drDentIntern, resident: hospital.drDentResident, specialist: hospital.drDentSpecialist },
            kor: { general: hospital.drKorGeneral, intern: hospital.drKorIntern, resident: hospital.drKorResident, specialist: hospital.drKorSpecialist },
            midwife: hospital.midwifeCount,
          }}
        />
      </div>
      <div hidden={active !== 'facility'}>
        <HospitalTabFacility
          facility={hospital.facility}
          equipment={hospital.equipment}
          mealSurcharges={hospital.mealSurcharges}
        />
      </div>
      <div hidden={active !== 'operation'}>
        <HospitalTabOperation detail={hospital.detail} transits={hospital.transits} hours={hours} tel={hospital.tel} />
      </div>
    </Block>
  );
}
