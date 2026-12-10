// app/(public)/medical/hospital/[sigunguCode]/[id]/_components/hospital-summary.ts
// 'use client' 없음 — 서버 페이지(수치 띠 조건)와 클라이언트 카드가 함께 쓴다.
import type { HospitalFacility, HospitalDetail } from '@prisma/client';

export interface SummaryCard { label: string; value: string; sub?: string }

export function hospitalSummaryCards(
  p: { totalDoctors: number | null; facility: HospitalFacility | null; detail: HospitalDetail | null },
  todayHours: string | null,
): SummaryCard[] {
  const { totalDoctors, facility, detail } = p;
  const cards: SummaryCard[] = [];

  if (totalDoctors != null) {
    cards.push({ label: '의료진', value: `의사 ${totalDoctors}명` });
  }

  if (facility) {
    const beds = (facility.generalBedPremium ?? 0) + (facility.generalBedNormal ?? 0);
    if (beds > 0) {
      cards.push({ label: '병상', value: `${beds.toLocaleString()}개`, sub: '일반병상 기준' });
    }
  }

  if (detail) {
    if (detail.erDayOpen != null) {
      const hasEr = detail.erDayOpen === 'Y' || detail.erNightOpen === 'Y';
      cards.push({
        label: '응급실',
        value: hasEr ? '운영' : '미운영',
        sub: detail.erDayOpen === 'Y' && detail.erNightOpen === 'Y' ? '24시간' : undefined,
      });
    }
    if (detail.parkingCapacity != null) {
      cards.push({
        label: '주차', value: `${detail.parkingCapacity}대`,
        sub: detail.parkingFee === 'Y' ? '유료' : detail.parkingFee === 'N' ? '무료' : undefined,
      });
    }
  }

  // 시작·종료가 모두 유효하고 앞뒤가 맞을 때만 값이 있다(모순 값으로 오늘 진료시간을 안내하지 않는다).
  if (todayHours) {
    cards.push({ label: '오늘 진료', value: todayHours });
  }
  return cards;
}
