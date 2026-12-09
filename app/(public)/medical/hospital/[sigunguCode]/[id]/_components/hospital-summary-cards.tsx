// app/(public)/medical/hospital/[sigunguCode]/[id]/_components/hospital-summary-cards.tsx
'use client';
import type { HospitalFacility, HospitalDetail } from '@prisma/client';
import { hospitalSummaryCards } from './hospital-summary';

interface Props {
  totalDoctors: number | null;
  facility: HospitalFacility | null;
  detail: HospitalDetail | null;
  /** 요일별 진료시간(인덱스 = Date#getDay, 0=일). effectiveHours에서 만든다 — 탭과 같은 값. */
  weekHours: (string | null)[] | null;
}

export function HospitalSummaryCards({ totalDoctors, facility, detail, weekHours }: Props) {
  const cards = hospitalSummaryCards({ totalDoctors, facility, detail }, weekHours?.[new Date().getDay()] ?? null);
  if (cards.length === 0) return null;

  return (
    <dl className="grid grid-cols-2 gap-x-2.5 gap-y-3.5 md:flex md:gap-0">
      {cards.map((c) => (
        <div key={c.label} className="min-w-0 md:flex-1 md:border-l md:border-fill md:pl-5 md:first:border-l-0 md:first:pl-0 max-md:[&:last-child:nth-child(odd)]:col-span-2">
          <dt className="text-[13px] font-medium text-muted">{c.label}</dt>
          <dd className="mt-1 break-keep text-xl font-extrabold leading-tight tracking-[-0.02em] text-ink tabular-nums lg:text-2xl">{c.value}</dd>
          {c.sub && <dd className="mt-0.5 text-[13px] text-muted">{c.sub}</dd>}
        </div>
      ))}
    </dl>
  );
}
