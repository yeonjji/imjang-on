import { Badge } from '@/components/ui/badge';
import type { School } from '@prisma/client';
import { FacilityRow } from '../../_components/facility-row';

export function SchoolCard({ school }: { school: School }) {
  return (
    <FacilityRow
      href={`/school/${school.sigunguCode}/${school.id}`}
      title={school.name}
      tags={
        <>
          {school.schoolKind && <Badge tone="neutral">{school.schoolKind}</Badge>}
          {school.foundType && <Badge tone="neutral">{school.foundType}</Badge>}
          {school.coeduType && <Badge tone="neutral">{school.coeduType}</Badge>}
        </>
      }
      meta={school.address}
    />
  );
}
