import { Badge } from '@/components/ui/badge';
import { externalHref } from '@/lib/external-href';
import { FacilityDetailHero } from '@/app/(public)/_components/facility-detail-layout';
import type { BreadcrumbItem } from '@/app/(public)/_components/facility-list-layout';
import type { School } from '@prisma/client';
import { isHighSchool, schoolOpenYears } from '@/lib/school-display';

export function SchoolHero({ school, breadcrumb = [], nowYear = new Date().getUTCFullYear() }: { school: School; breadcrumb?: BreadcrumbItem[]; nowYear?: number }) {
  const openYears = schoolOpenYears(school.anniversaryAt, nowYear, school.foundedAt);
  return (
    <FacilityDetailHero
      breadcrumb={breadcrumb}
      title={school.name}
      badges={
        <>
          {school.schoolKind && <Badge tone="blue">{school.schoolKind}</Badge>}
          {school.foundType && <Badge tone="green">{school.foundType}</Badge>}
          {school.coeduType && <Badge tone="gray">{school.coeduType}</Badge>}
          {isHighSchool(school.schoolKind) && school.hsType && <Badge tone="blue">{school.hsType}</Badge>}
        </>
      }
      meta={[
        `📍 ${school.address}`,
        openYears !== null && (
          <span key="open" className="font-semibold text-ink">{openYears === 0 ? '올해 개교' : `개교 ${openYears}년`}</span>
        ),
        school.tel && `📞 ${school.tel}`,
        school.homepage && (
          <a key="home" href={externalHref(school.homepage)} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand hover:underline">🔗 홈페이지</a>
        ),
      ]}
    />
  );
}
