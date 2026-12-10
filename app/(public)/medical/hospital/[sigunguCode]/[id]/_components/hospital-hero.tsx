// app/(public)/medical/hospital/[sigunguCode]/[id]/_components/hospital-hero.tsx
import type * as React from 'react';
import { Globe, MapPin, Phone } from 'lucide-react';
import { externalHref } from '@/lib/external-href';
import type { HospitalWithRelations } from '@/lib/hospital';
import { FacilityDetailHero, MetaItem } from '@/app/(public)/_components/facility-detail-layout';
import type { BreadcrumbItem } from '@/app/(public)/_components/facility-list-layout';

interface Props { hospital: HospitalWithRelations; breadcrumb: BreadcrumbItem[]; stats?: React.ReactNode; }

export function HospitalHero({ hospital, breadcrumb, stats }: Props) {
  return (
    <FacilityDetailHero
      breadcrumb={breadcrumb}
      eyebrow={
        <>
          {hospital.typeName}
          {hospital.openedAt && ` · ${new Date(hospital.openedAt).getFullYear()}년 개원`}
        </>
      }
      title={hospital.name}
      meta={[
        <MetaItem key="addr" icon={MapPin}>{hospital.address}</MetaItem>,
        hospital.tel && (
          <a key="tel" href={`tel:${hospital.tel}`} className="group/meta font-semibold text-brand hover:underline"><MetaItem icon={Phone}>{hospital.tel}</MetaItem></a>
        ),
        hospital.homepage && (
          <a key="hp" href={externalHref(hospital.homepage)} target="_blank" rel="noopener noreferrer" className="group/meta font-semibold text-brand hover:underline">
            <MetaItem icon={Globe}>홈페이지</MetaItem>
          </a>
        ),
      ]}
      stats={stats}
    />
  );
}
