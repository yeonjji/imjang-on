import { MapPin, Phone } from 'lucide-react';
import type { PharmacyRecord } from '@/lib/pharmacy';
import { FacilityDetailHero, MetaItem } from '@/app/(public)/_components/facility-detail-layout';
import type { BreadcrumbItem } from '@/app/(public)/_components/facility-list-layout';

interface Props { pharmacy: PharmacyRecord; breadcrumb: BreadcrumbItem[]; }

export function PharmacyHero({ pharmacy, breadcrumb }: Props) {
  return (
    <FacilityDetailHero
      breadcrumb={breadcrumb}
      eyebrow={
        <>
          약국
          {pharmacy.openedAt && ` · ${new Date(pharmacy.openedAt).getUTCFullYear()}년 개설`}
        </>
      }
      title={pharmacy.name}
      meta={[
        <MetaItem key="addr" icon={MapPin}>{pharmacy.address}</MetaItem>,
        pharmacy.tel && (
          <a key="tel" href={`tel:${pharmacy.tel}`} className="group/meta font-semibold text-brand hover:underline"><MetaItem icon={Phone}>{pharmacy.tel}</MetaItem></a>
        ),
      ]}
    />
  );
}
