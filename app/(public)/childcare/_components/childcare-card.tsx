import { Badge } from '@/components/ui/badge';
import { FacilityRow } from '../../_components/facility-row';

interface ChildcareCardItem {
  id: bigint;
  name: string;
  address: string;
  sigunguCode: string | null;
  crType: string | null;
  status: string | null;
  capacity: number | null;
  currentCount: number | null;
  waitCntTot?: number | null;
  cctvCount?: number | null;
  vehicleOp?: string | null;
  emRoleTeacher?: number | null;
  tel?: string | null;
}

/** 통학차량 운영 여부. 원본이 'Y'/'N' 또는 '운영'/'미운영'으로 들어와 둘 다 받는다. */
function operatesVehicle(v: string | null | undefined): boolean {
  return v === 'Y' || v === '운영';
}

export function ChildcareCard({ item }: { item: ChildcareCardItem }) {
  const fillPct =
    item.capacity && item.capacity > 0 && item.currentCount != null
      ? Math.round((item.currentCount / item.capacity) * 100)
      : null;
  return (
    <FacilityRow
      href={`/childcare/${item.sigunguCode}/${item.id}`}
      title={item.name}
      tags={
        <>
          {item.crType && <Badge tone="neutral">{item.crType}</Badge>}
          {item.status === '휴지' && <Badge tone="sub-d1">휴지</Badge>}
          {item.status === '재개' && <Badge tone="green">재개</Badge>}
        </>
      }
      meta={`${item.address}${item.tel ? ` · ${item.tel}` : ''}`}
      stats={[
        item.capacity != null && (
          <>정원 <b className="font-bold text-ink">{item.capacity}</b>{fillPct != null ? <> · <b className="font-bold text-ink">{fillPct}%</b></> : null}</>
        ),
        item.waitCntTot != null && item.waitCntTot > 0 && <>대기 <b className="font-bold text-ink">{item.waitCntTot}</b>명</>,
        item.emRoleTeacher != null && item.emRoleTeacher > 0 && <>보육교사 <b className="font-bold text-ink">{item.emRoleTeacher}</b>명</>,
        item.cctvCount != null && item.cctvCount > 0 && <>CCTV <b className="font-bold text-ink">{item.cctvCount}</b>대</>,
        operatesVehicle(item.vehicleOp) && '통학차량',
      ]}
    />
  );
}
