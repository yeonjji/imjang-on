/**
 * 어린이집 상세 보육환경 카드 — 순수 판정. 카드(childcare-care-env.tsx)·스냅샷 SQL 조건(snapshot.ts)·
 * 목록 점수(content-score/childcare.ts)가 같은 판정을 쓴다. 조건을 바꾸면 snapshot.ts METRICS도 함께 바꿀 것.
 * 설계: docs/superpowers/specs/2026-12-02-childcare-care-environment-design.md
 */
import type { Childcare } from '@prisma/client';

export type CareEnvMetric = 'fill' | 'ratio' | 'room' | 'wait';
export type Dist = { n: number; min: number; median: number; max: number };
export type ChildcareEnvSnapshot = { label: string; byType: Record<string, Partial<Record<CareEnvMetric, Dist>>> };
export type CareEnvTile = { metric: CareEnvMetric; label: string; value: number; unit: '%' | '명' | '㎡' | '배'; detail: string };
export type CareEnvSource = Pick<
  Childcare,
  'status' | 'capacity' | 'currentCount' | 'childCntTot' | 'emRoleTeacher' | 'roomSize' | 'waitCntTot'
>;

export const MIN_COMPARE = 3;

const area = (v: number) => v.toLocaleString('ko-KR', { maximumFractionDigits: 1 });

export function fmt1(v: number): string {
  return (Math.round(v * 10) / 10).toLocaleString('ko-KR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

/** 지표별 표시 자릿수. 대기 배수는 0.03처럼 작아 1자리면 대기가 있는데 0.0배로 보인다 → 2자리. */
export function fmtMetric(v: number, metric: CareEnvMetric): string {
  if (metric !== 'wait') return fmt1(v);
  return (Math.round(v * 100) / 100).toLocaleString('ko-KR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function careEnvTiles(c: CareEnvSource): CareEnvTile[] {
  if (c.status !== '정상') return [];
  const out: CareEnvTile[] = [];
  if (c.capacity != null && c.capacity > 0 && c.currentCount != null) {
    out.push({ metric: 'fill', label: '정원 충족률', value: (c.currentCount * 100) / c.capacity, unit: '%',
      detail: `현원 ${c.currentCount} / 정원 ${c.capacity}명` });
  }
  if (c.emRoleTeacher != null && c.emRoleTeacher > 0 && c.childCntTot != null) {
    out.push({ metric: 'ratio', label: '교사 1명당 아동', value: c.childCntTot / c.emRoleTeacher, unit: '명',
      detail: `아동 ${c.childCntTot} / 보육교사 ${c.emRoleTeacher}명` });
  }
  if (c.roomSize != null && c.roomSize > 0 && c.currentCount != null && c.currentCount > 0) {
    out.push({ metric: 'room', label: '아동 1명당 보육실 면적', value: c.roomSize / c.currentCount, unit: '㎡',
      detail: `보육실 ${area(c.roomSize)}㎡` });
  }
  if (c.capacity != null && c.capacity > 0 && c.waitCntTot != null && c.waitCntTot > 0) {
    out.push({ metric: 'wait', label: '정원 대비 대기', value: c.waitCntTot / c.capacity, unit: '배',
      detail: `대기 ${c.waitCntTot}명` });
  }
  return out;
}

export function hasCareEnv(c: CareEnvSource): boolean {
  return careEnvTiles(c).length > 0;
}

export function compareWord(v: number, median: number): '중앙값보다 높음' | '중앙값보다 낮음' | '중앙값과 비슷' {
  if (v === median || Math.abs(v - median) < Math.abs(median) * 0.03) return '중앙값과 비슷';
  return v > median ? '중앙값보다 높음' : '중앙값보다 낮음';
}

export function rangePos(v: number, d: Dist): number {
  if (d.max === d.min) return 50;
  return Math.max(0, Math.min(100, ((v - d.min) / (d.max - d.min)) * 100));
}

export function comparable(d: Dist | undefined): d is Dist {
  return !!d && d.n >= MIN_COMPARE;
}

/** 연령별 표 "반당 아동". 반이 없거나 아동 결측이면 '-', 아동 0명 반은 0.0명. */
export function perClass(children: number | null, classes: number | null): string {
  if (!classes || children == null) return '-';
  return `${fmt1(children / classes)}명`;
}
