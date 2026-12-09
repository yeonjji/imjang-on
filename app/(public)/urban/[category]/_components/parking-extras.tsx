'use client';
import { useState } from 'react';
import { DetailSection } from '@/components/ui/detail-section';
import { Badge } from '@/components/ui/badge';
import type { ParkingRaw } from '@/lib/urban/adapters/parking';
import { parkingExtrasFlags } from '@/lib/urban/parking-display';

const SPCMNT_THRESHOLD = 120;

export function ParkingExtras({ row }: { row: ParkingRaw }) {
  const [expanded, setExpanded] = useState(false);
  const { hasBadges, hasNote } = parkingExtrasFlags(row);
  if (!hasBadges && !hasNote) return null;

  const spcmnt = row.spcmnt ?? '';
  const truncated = spcmnt.length > SPCMNT_THRESHOLD && !expanded
    ? spcmnt.slice(0, SPCMNT_THRESHOLD) + '…'
    : spcmnt;

  return (
    <DetailSection id="extras" titleId="extras-h" title="부대정보">
      <div className="mb-3 flex flex-wrap gap-2">
        {row.pwdbsPpkZoneYn && <Badge tone="orange">♿ 장애인전용 구획</Badge>}
        {row.enforceSe && <Badge tone="gray">단속 {row.enforceSe}</Badge>}
        {row.feedingSe && <Badge tone={row.feedingSe === '무료' ? 'green' : 'gray'}>{row.feedingSe}</Badge>}
      </div>
      {hasNote && (
        <div className="rounded-card bg-fill-subtle p-4 text-sm text-ink">
          <p className="mb-1 text-[13px] font-bold text-muted">특기사항</p>
          <p className="whitespace-pre-wrap">{truncated}</p>
          {spcmnt.length > SPCMNT_THRESHOLD && (
            <button onClick={() => setExpanded((v) => !v)} className="mt-2 text-sm font-semibold text-brand">
              {expanded ? '접기' : '더 보기'}
            </button>
          )}
        </div>
      )}
    </DetailSection>
  );
}
