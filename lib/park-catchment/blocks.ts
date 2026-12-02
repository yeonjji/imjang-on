/**
 * 공원 상세 '생활권과 시설' 카드 — 순수 판정. 카드(park-catchment.tsx)·스냅샷(snapshot.ts)·목록 점수(content-score)가 공유.
 * 설계: docs/superpowers/specs/2026-12-02-park-catchment-design.md
 */
import type { Park } from '@prisma/client';
import { splitFacilities } from '@/lib/urban/park-display';

export type Dist = { n: number; min: number; median: number; max: number };
export type ParkGroupStats = {
  area?: Dist;
  catchment?: Dist;
  facility?: { withFac: number; medianKinds: number; freq: Record<string, number> };
};
export type ParkCatchSnapshot = { label: string; prefix: string; byType: Record<string, ParkGroupStats>; catchById: Record<string, number> };
type FacilityFields = Pick<Park, 'facilitySport' | 'facilityPlay' | 'facilityConvenience' | 'facilityCulture'>;
export type ParkLike = Pick<Park, 'id' | 'name' | 'address' | 'parkType' | 'area'> & FacilityFields;
export type ParkBlock =
  | { kind: 'catchment'; distance: number; count: number; dist: Dist | null }
  | { kind: 'area'; area: number; dist: Dist }
  | { kind: 'facility'; kinds: number; withFac: number; medianKinds: number; rare: { name: string; count: number }[] };

/** 도시공원법 시행규칙 유치거리(어린이공원 250m 이하, 근린생활권 근린공원 500m 이하). 그 외 유형은 기준 없음. */
export const CATCH_DISTANCE: Record<string, number> = { 어린이공원: 250, 근린공원: 500 };
export const MIN_GROUP = 3;
export const MIN_FAC_GROUP = 5;
export const RARE_SHARE = 0.2;
export const RARE_MAX = 3;

/** 괄호 안 내용, 끝의 수량 표기(10, 2개소 등), 공백을 지워 같은 시설을 같은 이름으로 센다. */
export function normalizeFacility(s: string): string {
  return s
    .replace(/\([^)]*\)/g, '')
    .replace(/\s+/g, '')
    .replace(/[0-9]+(개소|개|식|면|기|대|동)?$/, '');
}

export function parkFacilityKinds(p: FacilityFields): string[] {
  const all = [p.facilitySport, p.facilityPlay, p.facilityConvenience, p.facilityCulture]
    .flatMap((s) => splitFacilities(s))
    .map(normalizeFacility)
    .filter(Boolean);
  return Array.from(new Set(all));
}

export function parkCatchmentBlocks(
  p: ParkLike,
  snap: ParkCatchSnapshot | null,
): { scope: string; groupN: number | null; blocks: ParkBlock[] } | null {
  if (!snap?.prefix || !p.parkType || !p.address.startsWith(`${snap.prefix} `)) return null;
  const g: ParkGroupStats = snap.byType?.[p.parkType] ?? {};
  const blocks: ParkBlock[] = [];

  const distance = CATCH_DISTANCE[p.parkType];
  const count = snap.catchById?.[String(p.id)];
  if (distance && count != null) {
    blocks.push({ kind: 'catchment', distance, count, dist: g.catchment && g.catchment.n >= MIN_GROUP ? g.catchment : null });
  }
  if (p.area != null && p.area > 0 && g.area && g.area.n >= MIN_GROUP) {
    blocks.push({ kind: 'area', area: p.area, dist: g.area });
  }
  const kinds = parkFacilityKinds(p);
  const f = g.facility;
  if (kinds.length > 0 && f && f.withFac >= MIN_FAC_GROUP) {
    const rare = kinds
      .map((name) => ({ name, count: f.freq?.[name] ?? 0 }))
      .filter((x) => x.count > 0 && x.count / f.withFac <= RARE_SHARE)
      .sort((a, b) => a.count - b.count || a.name.localeCompare(b.name, 'ko'))
      .slice(0, RARE_MAX);
    blocks.push({ kind: 'facility', kinds: kinds.length, withFac: f.withFac, medianKinds: f.medianKinds, rare });
  }
  if (blocks.length === 0) return null;
  return { scope: `${snap.label} ${p.parkType}`, groupN: g.area?.n ?? null, blocks };
}

/** 면적은 수백~수십만㎡로 퍼져 있어 로그 눈금으로 막대 위치를 잡는다. */
export function logPos(v: number, d: Dist): number {
  if (d.max <= d.min || d.min <= 0 || v <= 0) return d.max <= d.min ? 50 : v <= 0 ? 0 : 50;
  const t = (Math.log(v) - Math.log(d.min)) / (Math.log(d.max) - Math.log(d.min));
  return Math.max(0, Math.min(100, t * 100));
}

export function areaWord(v: number, median: number): '중앙값보다 넓음' | '중앙값보다 좁음' | '중앙값과 비슷' {
  if (v === median || Math.abs(v - median) < Math.abs(median) * 0.03) return '중앙값과 비슷';
  return v > median ? '중앙값보다 넓음' : '중앙값보다 좁음';
}

export function fmtArea(v: number): string {
  return v.toLocaleString('ko-KR', { maximumFractionDigits: 1 });
}

/** 받침 있으면 '과', 없으면 '와'. 한글이 아니면 '과'. */
export function withGwa(word: string): string {
  const c = word.charCodeAt(word.length - 1);
  if (c < 0xac00 || c > 0xd7a3) return `${word}과`;
  return `${word}${(c - 0xac00) % 28 === 0 ? '와' : '과'}`;
}
