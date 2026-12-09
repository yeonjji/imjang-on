import { Badge } from '@/components/ui/badge';
import type { Pharmacy } from '@prisma/client';
import { FacilityRow } from '../../../_components/facility-row';

interface Props { pharmacy: Pharmacy; }

export function PharmacyCard({ pharmacy }: Props) {
  return (
    <FacilityRow
      href={`/medical/pharmacy/${pharmacy.sigunguCode}/${pharmacy.id}`}
      title={pharmacy.name}
      tags={<Badge tone="neutral">약국</Badge>}
      meta={`${pharmacy.address}${pharmacy.tel ? ` · ${pharmacy.tel}` : ''}`}
      sub={pharmacy.openedAt ? `개설 ${new Date(pharmacy.openedAt).getUTCFullYear()}년` : null}
    />
  );
}
