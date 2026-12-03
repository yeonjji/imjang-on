/** 학교알리미 → School 매칭. 학교명+시도교육청+학교급 정확 일치(공백 무시), 동명은 500m 안 유일 후보만. 유사 매칭 금지. */
import { KIND_NAME, type BasicRow } from './client';

export type SchoolCand = { id: bigint; name: string; eduOffice: string | null; schoolKind: string | null; lat: number | null; lng: number | null };

const n = (s: string | null) => (s ?? '').replace(/\s+/g, '');
const key = (name: string, edu: string | null, kind: string | null) => `${n(name)}|${n(edu)}|${kind ?? ''}`;
export const SAME_NAME_RADIUS_M = 500;

export function buildIndex(schools: SchoolCand[]): Map<string, SchoolCand[]> {
  const m = new Map<string, SchoolCand[]>();
  for (const s of schools) {
    const k = key(s.name, s.eduOffice, s.schoolKind);
    const list = m.get(k) ?? [];
    list.push(s);
    m.set(k, list);
  }
  return m;
}

function meters(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const R = 6371000, rad = Math.PI / 180;
  const dLat = (bLat - aLat) * rad, dLng = (bLng - aLng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(aLat * rad) * Math.cos(bLat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function matchSchool(b: BasicRow, index: Map<string, SchoolCand[]>): { schoolId: bigint } | { reason: 'none' | 'ambiguous' } {
  const cands = index.get(key(b.name, b.eduOffice, KIND_NAME[b.kind])) ?? [];
  if (cands.length === 0) return { reason: 'none' };
  if (cands.length === 1) return { schoolId: cands[0].id };
  if (b.lat == null || b.lng == null) return { reason: 'ambiguous' };
  const near = cands.filter((c) => c.lat != null && c.lng != null && meters(b.lat!, b.lng!, c.lat, c.lng) <= SAME_NAME_RADIUS_M);
  return near.length === 1 ? { schoolId: near[0].id } : { reason: 'ambiguous' };
}
