import { Globe, MapPin, Phone } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { externalHref } from '@/lib/external-href';
import { FacilityDetailHero, MetaItem } from '@/app/(public)/_components/facility-detail-layout';
import type { BreadcrumbItem } from '@/app/(public)/_components/facility-list-layout';
import type { School } from '@prisma/client';
import { isHighSchool, schoolOpenYears } from '@/lib/school-display';

export function SchoolHero({ school, breadcrumb = [], nowYear = new Date().getUTCFullYear() }: { school: School; breadcrumb?: BreadcrumbItem[]; nowYear?: number }) {
  const openYears = schoolOpenYears(school.anniversaryAt, nowYear, school.foundedAt);
  return (
    <FacilityDetailHero
      breadcrumb={breadcrumb}
      title={school.name}
      badges={[
        school.schoolKind && <Badge key="0" tone="blue">{school.schoolKind}</Badge>,
        school.foundType && <Badge key="1" tone="green">{school.foundType}</Badge>,
        school.coeduType && <Badge key="2" tone="gray">{school.coeduType}</Badge>,
        isHighSchool(school.schoolKind) && school.hsType && <Badge key="3" tone="blue">{school.hsType}</Badge>,
      ]}
      meta={[
        <MetaItem key="addr" icon={MapPin}>{school.address}</MetaItem>,
        openYears !== null && (
          <span key="open" className="font-semibold text-ink">{openYears === 0 ? '올해 개교' : `개교 ${openYears}년`}</span>
        ),
        school.tel && <MetaItem key="tel" icon={Phone}>{school.tel}</MetaItem>,
        school.homepage && (
          <a key="home" href={externalHref(school.homepage)} target="_blank" rel="noopener noreferrer" className="group/meta font-semibold text-brand hover:underline"><MetaItem icon={Globe}>홈페이지</MetaItem></a>
        ),
      ]}
    />
  );
}
